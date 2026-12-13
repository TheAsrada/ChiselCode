import type { BrowserPage } from "./page.js";

export type Marker = {
  operation: string;
  tab: string;
  revision: number;
  time: number;
  bounds?: { x: number; y: number; width: number; height: number };
};
export type Frame = {
  bytes: Buffer;
  tab: string;
  revision: number;
  time: number;
  width: number;
  height: number;
  marker?: Marker;
};

// A pull loop per visible surface. Never publish a capture after an action,
// navigation, resize or owner change. This channel never crosses the SDK.
export class LiveView {
  private timer?: ReturnType<typeof setTimeout>;
  private generation = 0;
  private running = false;
  private flight?: Promise<void>;
  private resizing = false;
  private lastAction = 0;
  private marker?: Marker;
  private consumer?: (frame?: Frame) => void;
  private previous?: Frame;
  private idle = 0;
  constructor(
    private source: () => BrowserPage | undefined,
    private slow: () => boolean,
  ) {}
  watch(consumer: (frame?: Frame) => void) {
    this.consumer = consumer;
    this.refresh();
    return () => {
      if (this.consumer === consumer) {
        this.consumer = undefined;
        this.clear();
      }
    };
  }
  clear() {
    this.generation++;
    clearTimeout(this.timer);
    this.marker = undefined;
    this.previous = undefined;
    this.consumer?.();
  }
  // Playwright may still be capturing the old layout. Do not let a
  // screenshot or its temporary masks straddle a viewport change.
  async resize(change: () => Promise<void>) {
    this.resizing = true;
    this.clear();
    try {
      await this.flight;
      await change();
    } finally {
      this.resizing = false;
      this.refresh();
    }
  }
  refresh(marker?: Marker) {
    this.generation++;
    this.lastAction = Date.now();
    if (marker) {
      this.marker = marker;
      if (
        this.previous?.tab === marker.tab &&
        this.previous.revision === marker.revision
      )
        this.consumer?.({ ...this.previous, marker });
    }
    if (!this.running) this.schedule(0);
  }
  private schedule(delay: number) {
    clearTimeout(this.timer);
    if (!this.resizing && this.consumer && this.source())
      this.timer = setTimeout(() => {
        this.flight = this.next();
      }, delay);
  }
  private async next() {
    const page = this.source();
    if (!page || !this.consumer || this.running) return;
    this.running = true;
    const start = Date.now(),
      generation = this.generation,
      revision = page.revision;
    const size = page.page.viewportSize();
    try {
      const bytes = await page.frame();
      if (
        !size ||
        bytes.length > 2 * 1024 * 1024 ||
        generation !== this.generation ||
        page !== this.source() ||
        revision !== page.revision
      )
        return;
      const prior = this.previous;
      const same =
        prior &&
        prior.tab === page.id &&
        prior.revision === revision &&
        prior.bytes.equals(bytes);
      this.idle = same ? Math.min(5, this.idle + 1) : 0;
      this.previous = {
        bytes: same ? prior.bytes : bytes,
        tab: page.id,
        revision,
        time: Date.now(),
        ...size,
      };
      const marker = this.marker;
      this.consumer?.({
        ...this.previous,
        marker:
          marker?.tab === page.id &&
          marker.revision === revision &&
          Date.now() - marker.time < 1500
            ? marker
            : undefined,
      });
    } catch {
      this.idle = 5;
    } finally {
      this.running = false;
      const spent = Date.now() - start;
      const cadence = this.slow()
        ? 1250
        : Date.now() - this.lastAction < 1800
          ? 180
          : 300 + this.idle * 170;
      this.schedule(
        generation !== this.generation
          ? 0
          : Math.max(cadence - spent, spent, 60),
      );
    }
  }
}
