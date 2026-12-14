/** @jsxImportSource @opentui/react */
import { expect, test } from "bun:test";
import { testRender } from "@opentui/react/test-utils";
import { act } from "react";
import { OpenTuiSpike } from "../../src/ui/opentui-spike.js";
import { TuiWorkspace } from "../../src/ui/tui-workspace.js";

for (const [width, height, encoding] of [
  [80, 24, "legacy"],
  [120, 36, "legacy"],
  [80, 24, "kitty-ru"],
] as const) {
  test(`tab switching displays only the selected approval and Ctrl+C cancels its owner at ${width}x${height} (${encoding})`, async () => {
    const workspace = new TuiWorkspace(process.cwd());
    const first = workspace.newTab();
    first.setSessionTitle("First tab");
    first.startRequest();
    const second = workspace.newTab();
    second.setSessionTitle("Second tab");
    second.startRequest();
    const a = workspace.execution(first);
    const b = workspace.execution(second);
    a.abort = new AbortController();
    b.abort = new AbortController();
    const setup = await testRender(
      <OpenTuiSpike
        workspace={workspace}
        onExit={() => {}}
        onCancel={() => workspace.execution().cancel()}
      />,
      { width, height, exitOnCtrlC: false },
    );
    async function frame() {
      await act(async () => {
        await setup.renderOnce();
      });
      await act(async () => {
        await setup.renderOnce();
      });
    }
    const firstRequest = { tool: "write_file", preview: "FIRST ONLY" };
    const secondRequest = { tool: "run_shell", preview: "SECOND ONLY" };
    let firstPending!: ReturnType<typeof a.approvalResolver.requestApproval>;
    let secondPending!: typeof firstPending;
    try {
      await frame();
      await act(async () => {
        firstPending = a.approvalResolver.requestApproval(firstRequest);
        secondPending = b.approvalResolver.requestApproval(secondRequest);
      });
      await frame();
      expect(setup.captureCharFrame()).toContain("SECOND ONLY");
      expect(setup.captureCharFrame()).not.toContain("FIRST ONLY");
      await act(async () =>
        setup.mockInput.pressKey("ARROW_LEFT", { meta: true }),
      );
      await frame();
      expect(workspace.controller).toBe(first);
      expect(setup.captureCharFrame()).toContain("FIRST ONLY");
      expect(setup.captureCharFrame()).not.toContain("SECOND ONLY");
      await act(async () => setup.mockInput.pressKey("y", { ctrl: true }));
      expect(first.snapshot.awaitingApproval).toBe(true);
      await act(async () => setup.mockInput.pressKey("y"));
      expect(await firstPending).toBe("approved");
      expect(second.snapshot.awaitingApproval).toBe(true);
      await act(async () =>
        setup.mockInput.pressKey("ARROW_RIGHT", { meta: true }),
      );
      await frame();
      expect(setup.captureCharFrame()).toContain("SECOND ONLY");
      await act(async () => {
        if (encoding === "kitty-ru")
          await setup.mockInput.pressKeys(["\u001b[1089::99;5u"]);
        else setup.mockInput.pressCtrlC();
      });
      expect(b.abort.signal.aborted).toBe(true);
      expect(await secondPending).toBe("unavailable");
      expect(a.abort.signal.aborted).toBe(false);
      await frame();
      expect(
        setup.renderer.root.findDescendantById("approval-popup"),
      ).toBeFalsy();
      let nextPending!: typeof firstPending;
      await act(async () => {
        nextPending = b.approvalResolver.requestApproval(secondRequest);
      });
      await frame();
      await act(async () => {
        setup.mockInput.pressEscape();
        await Bun.sleep(120);
      });
      expect(second.snapshot.awaitingApproval).toBe(false);
      expect(await nextPending).toBe("denied");
      expect(first.snapshot.awaitingApproval).toBe(false);
      expect(second.snapshot.awaitingApproval).toBe(false);
    } finally {
      act(() => {
        setup.renderer.destroy();
        workspace.dispose();
      });
    }
  });
}

test("вопросы и подтверждения разделяют очередь вкладки и не принимают ответы друг друга", async () => {
  const workspace = new TuiWorkspace(process.cwd());
  const first = workspace.newTab();
  const peer = workspace.newTab();
  const a = workspace.execution(first).approvalResolver;
  const b = workspace.execution(peer).approvalResolver;
  const ui = await testRender(
    <OpenTuiSpike workspace={workspace} onExit={() => {}} />,
    { width: 72, height: 21, exitOnCtrlC: false },
  );
  const request = (id: string) => ({
    question: { id, question: id, options: ["CSV", "XML"] },
  });
  const visible = async (text: string) => {
    const deadline = Date.now() + 2500;
    do {
      await act(async () => {
        await ui.renderOnce();
      });
      if (ui.captureCharFrame().includes(text)) return;
      await Bun.sleep(5);
    } while (Date.now() < deadline);
    throw new Error(ui.captureCharFrame());
  };
  const key = async (name: string) =>
    act(async () => {
      ui.mockInput.pressKey(name);
    });
  try {
    const ask = request("Первая вкладка");
    const answer = a.requestQuestion(ask);
    const approval = a.requestApproval({
      tool: "run_shell",
      preview: "npm test",
    });
    const next = a.requestQuestion(request("Следующий вопрос"));
    const last = a.requestApproval({
      tool: "write_file",
      preview: "Итоговый файл",
    });
    const other = b.requestQuestion(request("Вторая вкладка"));
    await visible("Вторая вкладка");
    expect(ui.captureCharFrame()).not.toContain("Первая вкладка");
    await act(async () => workspace.cycle(-1));
    await visible("Первая вкладка");
    a.resolve("approved");
    await key("y");
    await key("RETURN");
    expect(await answer).toBe("y");
    await visible("npm test");
    a.answer(ask, "подмена");
    await key("n");
    expect(await approval).toBe("denied");
    await visible("Следующий вопрос");
    await act(async () => ui.mockInput.pressCtrlC());
    expect(await next).toBeNull();
    await visible("Итоговый файл");
    await key("n");
    expect(await last).toBe("denied");
    await act(async () => workspace.cycle(1));
    await visible("Вторая вкладка");
    await act(async () => ui.mockInput.pressEscape());
    expect(await other).toBeNull();
  } finally {
    act(() => {
      workspace.dispose();
      ui.renderer.destroy();
    });
  }
});
