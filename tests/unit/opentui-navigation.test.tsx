/** @jsxImportSource @opentui/react */
import { expect, test } from "bun:test";
import { BoxRenderable, ImageRenderable, RGBA } from "@opentui/core";
import { testRender } from "@opentui/react/test-utils";
import { act } from "react";
import { createSession } from "../../src/sessions/store.js";
import { buildFileDiff } from "../../src/tools/file-diff.js";
import { THEME_NAMES, THEMES } from "../../src/ui/appearance.js";
import { createHomeScene } from "../../src/ui/home-scene.js";
import {
  LOGO_TERM_ROWS,
  LOGO_WIDTH,
  renderLogoRows,
} from "../../src/ui/logo.js";
import { MotionClock } from "../../src/ui/motion.js";
import { OpenTuiMotion, useMotion } from "../../src/ui/opentui-motion.js";
import { OpenTuiHome } from "../../src/ui/opentui-navigation.js";
import { OpenTuiSpike } from "../../src/ui/opentui-spike.js";
import { createTuiApprovalResolver } from "../../src/ui/tui-contract.js";
import { TuiWorkspace } from "../../src/ui/tui-workspace.js";

type Setup = Awaited<ReturnType<typeof testRender>>;
async function frame(setup: Setup) {
  await act(async () => {
    await setup.renderOnce();
  });
}
async function click(setup: Setup, id: string) {
  const target = setup.renderer.root.findDescendantById(id);
  if (!target) throw new Error(`Missing ${id}`);
  await act(async () => {
    await setup.mockMouse.click(
      target.x + Math.floor(target.width / 2),
      target.y + 1,
    );
  });
  await frame(setup);
}

for (const [width, height] of [
  [40, 12],
  [80, 24],
  [120, 36],
]) {
  test(`Shift+Tab and mode badge preserve draft, model and focus at ${width}×${height}`, async () => {
    const workspace = new TuiWorkspace(process.cwd());
    let submitted = false;
    const setup = await testRender(
      <OpenTuiSpike
        workspace={workspace}
        onExit={() => {}}
        onSubmit={async () => {
          submitted = true;
        }}
        getDefaultModel={() => "test-model"}
      />,
      { width, height },
    );
    try {
      await frame(setup);
      expect(setup.captureCharFrame()).toContain("Shift+Tab режим");
      expect(setup.captureCharFrame()).toContain("F4");
      await act(async () => {
        await setup.mockInput.pasteBracketedText("/bu");
        setup.mockInput.pressTab({ shift: true });
      });
      await frame(setup);
      expect(workspace.controller.snapshot.agentMode).toBe("plan");
      await act(async () => setup.mockInput.pressKey("F4"));
      await frame(setup);
      expect(workspace.controller.snapshot.approvalMode).toBe("acceptEdits");
      expect(workspace.controller.snapshot.agentMode).toBe("plan");
      const confirm =
        setup.renderer.root.findDescendantById("prompt-permissions");
      if (!confirm) throw new Error("Permission selector is missing");
      await act(async () => setup.mockMouse.click(confirm.x + 2, confirm.y));
      await frame(setup);
      expect(
        setup.renderer.root.findDescendantById("permissions-popup"),
      ).toBeTruthy();
      const manual = setup.renderer.root.findDescendantById(
        "permissions-mode-default",
      );
      if (!manual) throw new Error("Manual option is missing");
      await act(async () => setup.mockMouse.click(manual.x + 2, manual.y));
      await frame(setup);
      expect(workspace.controller.snapshot.approvalMode).toBe("default");
      expect(setup.renderer.currentFocusedEditor?.plainText).toBe("/bu");
      const automatic =
        setup.renderer.root.findDescendantById("prompt-permissions");
      if (!automatic) throw new Error("Auto option is missing");
      await act(async () =>
        setup.mockMouse.click(automatic.x + 2, automatic.y),
      );
      await frame(setup);
      const edits = setup.renderer.root.findDescendantById(
        "permissions-mode-acceptEdits",
      );
      if (!edits) throw new Error("Accept edits option is missing");
      await act(async () => setup.mockMouse.click(edits.x + 2, edits.y));
      await frame(setup);
      expect(workspace.controller.snapshot.approvalMode).toBe("acceptEdits");
      expect(setup.renderer.currentFocusedEditor?.plainText).toBe("/bu");
      expect(setup.captureCharFrame()).toContain("test-model");
      expect(submitted).toBe(false);
      const badge = setup.renderer.root.findDescendantById("prompt-agent-mode");
      if (!badge) throw new Error("Mode badge is missing");
      await act(async () => {
        await setup.mockMouse.click(badge.x + 2, badge.y);
      });
      await frame(setup);
      expect(workspace.controller.snapshot.agentMode).toBe("build");
      expect(setup.renderer.currentFocusedEditor?.plainText).toBe("/bu");
      expect(workspace.tabs).toHaveLength(0);
    } finally {
      act(() => {
        setup.renderer.destroy();
        workspace.dispose();
      });
    }
  });
}

test("mode commands stay local; modes belong to tabs, resume restores them and a new draft inherits the selection", async () => {
  const workspace = new TuiWorkspace(process.cwd());
  const submitted: string[] = [];
  const setup = await testRender(
    <OpenTuiSpike
      workspace={workspace}
      onExit={() => {}}
      onSubmit={async (input) => {
        submitted.push(input);
      }}
    />,
    { width: 80, height: 24 },
  );
  try {
    await frame(setup);
    for (const [command, expected] of [
      ["/plan", "plan"],
      ["/build", "build"],
      ["/plan", "plan"],
    ]) {
      await act(async () => {
        await setup.mockInput.pasteBracketedText(command ?? "");
        setup.mockInput.pressEnter();
      });
      await frame(setup);
      expect(workspace.controller.snapshot.agentMode).toBe(expected);
      expect(setup.renderer.currentFocusedEditor?.plainText).toBe("");
    }
    expect(submitted).toEqual([]);
    expect(workspace.tabs).toHaveLength(0);
    for (const [command, expected] of [
      ["/permissions acceptEdits", "acceptEdits"],
      ["/permissions default", "default"],
      ["/permissions auto", "acceptEdits"],
    ]) {
      await act(async () => {
        await setup.mockInput.pasteBracketedText(command ?? "");
        setup.mockInput.pressEnter();
      });
      await frame(setup);
      expect(workspace.controller.snapshot.approvalMode).toBe(expected);
      expect(workspace.controller.snapshot.agentMode).toBe("plan");
    }
    expect(submitted).toEqual([]);
    expect(workspace.tabs).toHaveLength(0);
    let firstKey: string | undefined;
    act(() => {
      workspace.newTab();
      firstKey = workspace.activeKey;
      workspace.controller.setAgentMode("build");
      workspace.newDraft();
    });
    await frame(setup);
    expect(workspace.home.snapshot.agentMode).toBe("build");
    expect(workspace.home.snapshot.approvalMode).toBe("acceptEdits");
    const session = createSession(process.cwd(), "anthropic", "test-model");
    session.mode = "plan";
    session.approvalMode = "default";
    act(() => {
      workspace.openSession(session);
    });
    await frame(setup);
    expect(workspace.controller.snapshot.agentMode).toBe("plan");
    expect(workspace.controller.snapshot.approvalMode).toBe("default");
    act(() => {
      workspace.select(firstKey);
    });
    await frame(setup);
    expect(workspace.controller.snapshot.agentMode).toBe("build");
    expect(workspace.controller.snapshot.approvalMode).toBe("acceptEdits");
    const legacy = createSession(process.cwd(), "anthropic", "test-model");
    act(() => {
      workspace.openSession(legacy);
    });
    await frame(setup);
    expect(workspace.controller.snapshot.agentMode).toBe("build");
  } finally {
    act(() => {
      setup.renderer.destroy();
      workspace.dispose();
    });
  }
});

test("Shift+Tab belongs to the open popup and does not change the agent mode", async () => {
  const workspace = new TuiWorkspace(process.cwd());
  const setup = await testRender(
    <OpenTuiSpike
      workspace={workspace}
      onExit={() => {}}
      skillsActions={{
        load: () => [],
        activeNames: () => [],
        toggle: () => {},
      }}
      settingsActions={{
        load: async () => ({
          values: { provider: "anthropic", model: "test-model" },
          hasKey: true,
        }),
        hasKey: async () => true,
        save: async () => "saved",
        check: async () => "ok",
        models: async () => ({ ok: true, models: [] }),
      }}
    />,
    { width: 80, height: 24 },
  );
  try {
    await frame(setup);
    await act(async () => {
      await setup.mockInput.pasteBracketedText("Keep my draft");
    });
    for (const shortcut of ["s", "t"]) {
      await act(async () => {
        setup.mockInput.pressKey(shortcut, { ctrl: true });
      });
      await frame(setup);
      expect(workspace.controller.snapshot.focus).toBe("modal");
      await act(async () => {
        setup.mockInput.pressTab({ shift: true });
        setup.mockInput.pressKey("F4");
      });
      await frame(setup);
      expect(workspace.controller.snapshot.agentMode).toBe("build");
      expect(workspace.controller.snapshot.approvalMode).toBe("default");
      await act(async () => {
        setup.mockInput.pressEscape();
        await Bun.sleep(120);
      });
      await frame(setup);
      expect(setup.renderer.currentFocusedEditor?.plainText).toBe(
        "Keep my draft",
      );
    }
  } finally {
    act(() => {
      setup.renderer.destroy();
      workspace.dispose();
    });
  }
});

test("a pending approval survives a screen remount and a second request cannot replace its decision", async () => {
  const workspace = new TuiWorkspace(process.cwd());
  const resolver = createTuiApprovalResolver();
  const setup = await testRender(
    <OpenTuiSpike
      workspace={workspace}
      onExit={() => {}}
      approvalResolver={resolver}
    />,
    { width: 80, height: 24 },
  );
  try {
    await frame(setup);
    let pending: Promise<string> | undefined;
    await act(async () => {
      pending = resolver.requestApproval({
        tool: "write_file",
        preview: "Original pending action",
      });
    });
    await frame(setup);
    // An asynchronous resume can complete after a background action asks for permission.
    act(() => workspace.newTab());
    await frame(setup);
    expect(
      setup.renderer.root.findDescendantById("approval-popup"),
    ).toBeTruthy();
    expect(setup.captureCharFrame()).toContain("Original pending action");
    expect(
      await resolver.requestApproval({
        tool: "run_shell",
        preview: "Second action",
      }),
    ).toBe("unavailable");
    expect(setup.captureCharFrame()).not.toContain("Second action");
    await act(async () => {
      setup.mockInput.pressEscape();
      await Bun.sleep(120);
    });
    expect(await pending).toBe("denied");
    await frame(setup);
    expect(
      setup.renderer.root.findDescendantById("approval-popup"),
    ).toBeFalsy();
  } finally {
    act(() => {
      resolver.dispose();
      setup.renderer.destroy();
      workspace.dispose();
    });
  }
});

test("approval shows every file in an atomic patch and scrolls beyond 200 lines", async () => {
  const resolver = createTuiApprovalResolver();
  const setup = await testRender(
    <OpenTuiSpike onExit={() => {}} approvalResolver={resolver} />,
    { width: 80, height: 24 },
  );
  try {
    await frame(setup);
    const diffs = [
      buildFileDiff("first.txt", null, "first change\n"),
      buildFileDiff(
        "second.txt",
        null,
        Array.from({ length: 230 }, (_, i) => `change ${i}`).join("\n"),
      ),
    ];
    let pending: Promise<string> | undefined;
    await act(async () => {
      pending = resolver.requestApproval({
        tool: "apply_patch",
        preview: diffs.map((diff) => diff.patch).join("\n"),
        fileDiff: diffs[0],
        diffs,
      });
    });
    await frame(setup);
    expect(setup.captureCharFrame()).toContain("файлов: 2");
    expect(setup.captureCharFrame()).toContain("first.txt");
    expect(setup.captureCharFrame()).toContain("second.txt");
    await act(async () => setup.mockInput.pressKey("END"));
    await frame(setup);
    expect(setup.captureCharFrame()).toContain("change 229");
    await act(async () => {
      setup.mockInput.pressEscape();
      await Bun.sleep(120);
    });
    expect(await pending).toBe("denied");
  } finally {
    act(() => {
      resolver.dispose();
      setup.renderer.destroy();
    });
  }
});

test("approval takes priority over skills, settings and session picker; Escape cannot approve a background action", async () => {
  const workspace = new TuiWorkspace(process.cwd());
  const resolver = createTuiApprovalResolver();
  const setup = await testRender(
    <OpenTuiSpike
      workspace={workspace}
      onExit={() => {}}
      approvalResolver={resolver}
      skillsActions={{
        load: () => [],
        activeNames: () => [],
        toggle: () => {},
      }}
      settingsActions={{
        load: async () => ({
          values: { provider: "anthropic", model: "test-model" },
          hasKey: true,
        }),
        hasKey: async () => true,
        save: async () => "saved",
        check: async () => "ok",
        models: async () => ({ ok: true, models: [] }),
      }}
      sessionPicker={{
        load: async () => [],
        preview: async () =>
          createSession(process.cwd(), "anthropic", "test-model"),
        resume: async () => {},
        rename: async () => {},
        delete: async () => {},
        activeId: () => undefined,
      }}
    />,
    { width: 80, height: 24 },
  );
  try {
    await frame(setup);
    for (const command of ["/skills", "/settings", "/resume"]) {
      await act(async () => {
        await setup.mockInput.pasteBracketedText(command);
        setup.mockInput.pressEnter();
      });
      await frame(setup);
      expect(workspace.controller.snapshot.focus).toBe("modal");
      let pending: Promise<string> | undefined;
      await act(async () => {
        pending = resolver.requestApproval({
          tool: "run_shell",
          preview: "Background command",
        });
      });
      await frame(setup);
      expect(
        setup.renderer.root.findDescendantById("approval-popup"),
      ).toBeTruthy();
      expect(setup.captureCharFrame()).toContain("Background command");
      expect(!!setup.renderer.root.findDescendantById("settings-popup")).toBe(
        command === "/settings",
      );
      // Settings stays mounted behind approval to preserve its drafts; it has no keyboard ownership.
      expect(setup.renderer.currentFocusedEditor?.id).not.toBe(
        "settings-secret",
      );
      expect(
        setup.renderer.root.findDescendantById("skills-popup"),
      ).toBeFalsy();
      await act(async () => {
        setup.mockInput.pressEscape();
        await Bun.sleep(120);
      });
      expect(await pending).toBe("denied");
      await frame(setup);
      expect(workspace.controller.snapshot.focus).toBe("modal");
      await act(async () => {
        setup.mockInput.pressEscape();
        await Bun.sleep(120);
      });
      await frame(setup);
      expect(workspace.controller.snapshot.focus).toBe("composer");
    }
  } finally {
    act(() => {
      resolver.dispose();
      setup.renderer.destroy();
      workspace.dispose();
    });
  }
});

for (const [width, height] of [
  [40, 12],
  [60, 15],
  [80, 24],
  [120, 36],
]) {
  test(`welcome, first prompt, plus and existing tabs at ${width}×${height}`, async () => {
    const workspace = new TuiWorkspace(process.cwd());
    const submitted: string[] = [];
    const setup = await testRender(
      <OpenTuiSpike
        workspace={workspace}
        onExit={() => {}}
        onSubmit={async (input) => {
          submitted.push(input);
          const controller = workspace.activeKey
            ? workspace.controller
            : workspace.newTab();
          controller.setSessionTitle(input);
          controller.append(input, "user");
        }}
      />,
      { width, height },
    );
    try {
      await frame(setup);
      expect(workspace.tabs).toHaveLength(0);
      expect(
        setup.renderer.root.findDescendantById("session-tabs"),
      ).toBeFalsy();
      expect(setup.renderer.root.findDescendantById("welcome")).toBeTruthy();
      for (const removed of [
        "Главная",
        "Недавние сессии",
        "Настройки /settings",
        "Тема",
        "История /resume",
        "Скиллы /skills",
      ])
        expect(setup.captureCharFrame()).not.toContain(removed);
      const logo = setup.renderer.root.findDescendantById("welcome-logo");
      const prompt = setup.renderer.root.findDescendantById("prompt");
      expect(prompt?.y).toBe((logo?.y ?? 0) + (logo?.height ?? 0) + 1);
      if (width >= LOGO_WIDTH + 4 && height >= 18)
        expect(logo?.height).toBe(LOGO_TERM_ROWS);
      else expect(setup.captureCharFrame()).toContain("<i> ChiselCode");
      await act(async () => {
        await setup.mockInput.pasteBracketedText("Первая задача");
        setup.mockInput.pressEnter();
      });
      await frame(setup);
      expect(submitted).toEqual(["Первая задача"]);
      expect(workspace.tabs).toHaveLength(1);
      expect(workspace.activeKey).toBeDefined();
      expect(setup.renderer.root.findDescendantById("welcome")).toBeFalsy();
      const first = workspace.controller,
        firstKey = workspace.activeKey;
      const tab = setup.renderer.root.findDescendantById(`session-${firstKey}`);
      const plus = setup.renderer.root.findDescendantById("new-session");
      expect(plus?.x).toBe((tab?.x ?? 0) + (tab?.width ?? 0));
      await act(async () => {
        await setup.mockInput.pasteBracketedText("черновик\nвторой строки");
      });
      await click(setup, "new-session");
      expect(workspace.tabs).toHaveLength(1);
      expect(workspace.activeKey).toBeUndefined();
      expect(setup.renderer.currentFocusedEditor?.plainText).toBe("");
      expect(setup.renderer.root.findDescendantById("welcome")).toBeTruthy();
      act(() => first.appendToLast("фоновый ответ"));
      await frame(setup);
      expect(setup.captureCharFrame()).not.toContain("фоновый ответ");
      await click(setup, `session-${firstKey}`);
      expect(setup.renderer.currentFocusedEditor?.plainText).toBe(
        "черновик\nвторой строки",
      );
      expect(setup.captureCharFrame()).toContain("фоновый ответ");
      await act(async () => {
        setup.mockInput.pressKey("w", { ctrl: true });
      });
      await frame(setup);
      expect(workspace.tabs).toHaveLength(0);
      expect(setup.renderer.root.findDescendantById("welcome")).toBeTruthy();
      expect(
        setup.renderer.root.findDescendantById("session-tabs"),
      ).toBeFalsy();
    } finally {
      act(() => setup.renderer.destroy());
      workspace.dispose();
    }
  });
}

test("native multiline input survives resize and clicking send creates only one conversation", async () => {
  const workspace = new TuiWorkspace(process.cwd());
  const submitted: string[] = [];
  const setup = await testRender(
    <OpenTuiSpike
      workspace={workspace}
      onExit={() => {}}
      onSubmit={async (input) => {
        submitted.push(input);
        workspace.newTab().append(input, "user");
      }}
    />,
    { width: 120, height: 36 },
  );
  try {
    await frame(setup);
    await act(async () => {
      await setup.mockInput.pasteBracketedText(
        "Проверь API\nи обработку ошибок",
      );
      setup.resize(40, 12);
    });
    await frame(setup);
    expect(setup.renderer.currentFocusedEditor?.plainText).toBe(
      "Проверь API\nи обработку ошибок",
    );
    const prompt = setup.renderer.root.findDescendantById("prompt");
    expect((prompt?.y ?? 0) + (prompt?.height ?? 0)).toBeLessThanOrEqual(12);
    const send = setup.renderer.root.findDescendantById("prompt-send");
    if (!send) throw new Error("Send action is missing");
    expect(send.x + send.width).toBeLessThanOrEqual(40);
    expect(send.y + send.height).toBeLessThanOrEqual(12);
    await act(async () => {
      await setup.mockMouse.click(send.x + 1, send.y);
    });
    await frame(setup);
    expect(submitted).toEqual(["Проверь API\nи обработку ошибок"]);
    expect(workspace.tabs).toHaveLength(1);
  } finally {
    act(() => setup.renderer.destroy());
    workspace.dispose();
  }
});

test("overflow keeps the active tab and plus visible; close buttons belong to their tab", async () => {
  const workspace = new TuiWorkspace(process.cwd());
  for (let i = 0; i < 9; i++) {
    const tab = workspace.newTab();
    tab.setSessionTitle(`Разговор ${i}`);
  }
  const setup = await testRender(
    <OpenTuiSpike workspace={workspace} onExit={() => {}} />,
    { width: 40, height: 12 },
  );
  try {
    await frame(setup);
    expect(setup.captureCharFrame()).toContain("Разговор 8");
    const key = workspace.activeKey;
    const tab = setup.renderer.root.findDescendantById(`session-${key}`);
    const plus = setup.renderer.root.findDescendantById("new-session");
    if (!tab || !plus) throw new Error("Tab controls are missing");
    expect(plus.x).toBe(tab.x + tab.width);
    expect(plus.x + plus.width).toBeLessThanOrEqual(40);
    act(() => workspace.controller.setBusy(true));
    await frame(setup);
    await act(async () => {
      await setup.mockMouse.click(tab.x + tab.width - 3, tab.y + 1);
    });
    expect(workspace.tabs).toHaveLength(9);
    act(() => workspace.controller.setBusy(false));
    await frame(setup);
    await act(async () => {
      await setup.mockMouse.click(tab.x + tab.width - 3, tab.y + 1);
    });
    await frame(setup);
    expect(workspace.tabs).toHaveLength(8);
    expect(setup.captureCharFrame()).toContain("Разговор 7");
  } finally {
    act(() => setup.renderer.destroy());
    workspace.dispose();
  }
});

test("home command feedback is dismissible, owns input and never becomes a transcript", async () => {
  const workspace = new TuiWorkspace(process.cwd());
  let cancellations = 0;
  let submissions = 0;
  const setup = await testRender(
    <OpenTuiSpike
      workspace={workspace}
      onExit={() => {}}
      onCancel={() => {
        cancellations++;
      }}
      onSubmit={async (input) => {
        submissions++;
        workspace.home.append(`Ошибка ${input}`, "error");
      }}
    />,
    { width: 80, height: 24, exitOnCtrlC: false },
  );
  try {
    await frame(setup);
    await act(async () => {
      await setup.mockInput.typeText("/unknown-feedback");
      setup.mockInput.pressEnter();
    });
    await frame(setup);
    expect(
      setup.renderer.root.findDescendantById("command-feedback-popup"),
    ).toBeTruthy();
    expect(setup.captureCharFrame()).toContain("Ошибка /unknown-feedback");
    expect(workspace.home.snapshot.transcript).toHaveLength(0);
    expect(workspace.tabs).toHaveLength(0);
    expect(setup.renderer.currentFocusedEditor).toBeFalsy();
    await act(async () => setup.resize(24, 8));
    await frame(setup);
    const close = setup.renderer.root.findDescendantById(
      "command-feedback-close",
    );
    expect(close).toBeTruthy();
    if (!close) throw new Error("Missing feedback close button");
    expect(close.y + close.height).toBeLessThanOrEqual(8);
    await act(async () => setup.mockInput.pressKey("c", { ctrl: true }));
    await frame(setup);
    expect(cancellations).toBe(0);
    expect(
      setup.renderer.root.findDescendantById("command-feedback-popup"),
    ).toBeUndefined();
    expect(setup.captureCharFrame()).not.toContain("Ошибка /unknown-feedback");
    expect(workspace.home.snapshot.draft).toBe("");
    expect(
      setup.renderer.root.findDescendantById("compact-terminal"),
    ).toBeUndefined();
    expect(
      setup.renderer.root.findDescendantById("prompt-editor"),
    ).toBeTruthy();
    await act(async () => setup.resize(80, 24));
    await frame(setup);
    expect(setup.renderer.currentFocusedEditor).toBeTruthy();
    await act(async () => {
      await setup.mockInput.typeText("/cwd");
      setup.mockInput.pressEnter();
    });
    await frame(setup);
    expect(setup.renderer.currentFocusedEditor?.plainText).toBe("/cwd ");
    expect(setup.renderer.currentFocusedEditor?.cursorOffset).toBe(5);
    expect(submissions).toBe(1);
    expect(workspace.home.snapshot.commandFeedback).toBeUndefined();
  } finally {
    act(() => setup.renderer.destroy());
    workspace.dispose();
  }
});

for (const [width, height] of [
  [40, 12],
  [80, 24],
]) {
  test(`approval popup supports mouse, preview scrolling and fail-closed dismissal at ${width}×${height}`, async () => {
    const workspace = new TuiWorkspace(process.cwd());
    const resolver = createTuiApprovalResolver();
    const setup = await testRender(
      <OpenTuiSpike
        workspace={workspace}
        onExit={() => {}}
        approvalResolver={resolver}
        getDefaultModel={() => "test-model"}
      />,
      { width, height },
    );
    try {
      await frame(setup);
      await act(async () =>
        setup.mockInput.pasteBracketedText("Keep my draft"),
      );
      for (const action of ["approve", "deny", "escape", "backdrop"] as const) {
        let pending: Promise<string> | undefined;
        await act(async () => {
          pending = resolver.requestApproval({
            tool: "write_file",
            preview: Array.from(
              { length: 60 },
              (_, i) => `preview line ${i}`,
            ).join("\n"),
          });
        });
        await frame(setup);
        const popup = setup.renderer.root.findDescendantById("approval-popup");
        expect(popup).toBeTruthy();
        expect((popup?.y ?? 0) + (popup?.height ?? 0)).toBeLessThanOrEqual(
          height,
        );
        await act(async () => {
          setup.mockInput.pressKey("F4");
          setup.mockInput.pressTab({ shift: true });
          setup.mockInput.pressKey("END");
        });
        await frame(setup);
        expect(workspace.controller.snapshot.approvalMode).toBe("default");
        expect(workspace.controller.snapshot.agentMode).toBe("build");
        expect(setup.captureCharFrame()).toContain("preview line 59");
        await act(async () => {
          if (action === "escape") {
            setup.mockInput.pressEscape();
            await Bun.sleep(120);
          } else if (action === "backdrop") await setup.mockMouse.click(0, 0);
          else {
            const button = setup.renderer.root.findDescendantById(
              `approval-${action}`,
            );
            if (!button) throw new Error("Approval button is missing");
            await setup.mockMouse.click(button.x + 2, button.y);
          }
        });
        expect(await pending).toBe(
          action === "approve" ? "approved" : "denied",
        );
        await frame(setup);
        expect(setup.renderer.currentFocusedEditor?.plainText).toBe(
          "Keep my draft",
        );
      }
    } finally {
      act(() => {
        resolver.dispose();
        setup.renderer.destroy();
        workspace.dispose();
      });
    }
  });
}

test("built-in themes have distinct moving backdrops even with identical colors", () => {
  const frames = THEME_NAMES.map((theme) => {
    const scene = createHomeScene(
      120,
      34,
      { ...THEMES.monochrome, appearance: THEMES[theme].appearance },
      theme,
    );
    const frame = (time: number) =>
      scene
        .backdrop(time, 22, 9)
        .chunks.map((chunk) => chunk.text)
        .join("");
    const start = frame(0.5);
    expect(start).toMatch(/[\u2801-\u28ff]/u);
    expect(frame(1.7)).not.toBe(start);
    return start;
  });
  expect(new Set(frames).size).toBe(THEME_NAMES.length);
});

test("New Year keeps the colored garland moving below or beside the live editor", async () => {
  const workspace = new TuiWorkspace(process.cwd());
  const clock = new MotionClock(() => 0, true);
  const setup = await testRender(
    <OpenTuiSpike
      workspace={workspace}
      onExit={() => {}}
      initialTheme="new-year"
      backdropColors={{
        "new-year": { ruby: "#ff00ff", ice: "#ff00ff", gold: "#ff00ff" },
      }}
      frameClock={clock}
    />,
    { width: 160, height: 50 },
  );
  try {
    await frame(setup);
    await act(async () => setup.mockInput.pasteBracketedText("черновик"));
    const editor = setup.renderer.currentFocusedEditor;
    const lights = () => {
      const content = setup.renderer.root.findDescendantById("home-content");
      if (!content) throw new Error("Missing editor bounds");
      const levels: number[] = [];
      for (const [row, line] of setup.captureSpans().lines.entries()) {
        let col = 0;
        for (const span of line.spans) {
          const { r, g, b } = span.fg;
          if (col < content.x + content.width / 2 && r > 4 * g && b > 4 * g) {
            expect(
              col + span.width <= content.x ||
                row >= content.y + content.height,
            ).toBe(true);
            levels.push(r);
          }
          col += span.width;
        }
      }
      expect(levels.length).toBeGreaterThan(0);
      return levels;
    };
    const start = lights();
    await act(async () => clock.step(800));
    await frame(setup);
    expect(lights()).not.toEqual(start);
    await act(async () => setup.resize(80, 24));
    await frame(setup);
    lights();
    expect(setup.renderer.currentFocusedEditor).toBe(editor);
    expect(editor?.plainText).toBe("черновик");
  } finally {
    act(() => setup.renderer.destroy());
    workspace.dispose();
  }
});

for (const [theme, palette] of Object.entries(THEMES)) {
  test(`reduced motion keeps the ${theme} wordmark and prompt in the selected palette`, async () => {
    const workspace = new TuiWorkspace(process.cwd());
    const setup = await testRender(
      <OpenTuiSpike
        workspace={workspace}
        onExit={() => {}}
        motion="reduced"
        initialTheme={theme as keyof typeof THEMES}
      />,
      { width: 100, height: 30 },
    );
    try {
      await frame(setup);
      const root = setup.renderer.root;
      const logo = root.findDescendantById("welcome-logo");
      const prompt = root.findDescendantById("prompt");
      if (
        !(logo instanceof ImageRenderable) ||
        !(prompt instanceof BoxRenderable)
      )
        throw new Error("Missing home wordmark or prompt");
      await logo.loadPromise;
      if (!logo.image) throw new Error("Missing home wordmark image");
      expect(logo.width).toBe(LOGO_WIDTH);
      expect(logo.height).toBe(LOGO_TERM_ROWS);
      expect(logo.x).toBe(Math.floor((100 - LOGO_WIDTH) / 2));
      expect(prompt.backgroundColor.toInts()).toEqual(
        RGBA.fromHex(palette.surface).toInts(),
      );
      expect(root.findDescendantById("home-backdrop")).toBeUndefined();

      const { data, stride, width, height } = logo.image.raw();
      expect(width).toBe(LOGO_WIDTH);
      expect(height).toBe(LOGO_TERM_ROWS * 2);
      const accent = RGBA.fromHex(palette.accent).toInts();
      const ink = RGBA.fromHex(palette.text).toInts();
      const paper = RGBA.fromHex(palette.bg).toInts();
      for (const [y, row] of renderLogoRows().entries()) {
        for (let x = 0; x < width; x++) {
          const glyph = row[x];
          const color = x < 15 ? accent : ink;
          const offset = y * 2 * stride + x * 4;
          expect([...data.subarray(offset, offset + 4)]).toEqual(
            glyph === "█" || glyph === "▀" ? color : paper,
          );
          expect([
            ...data.subarray(offset + stride, offset + stride + 4),
          ]).toEqual(glyph === "█" || glyph === "▄" ? color : paper);
        }
      }
      expect(setup.renderer.currentFocusedEditor?.plainText).toBe("");
    } finally {
      act(() => setup.renderer.destroy());
      workspace.dispose();
    }
  });
}

test("the native home wordmark animates the ink while keeping the pixel mask", async () => {
  let clock: MotionClock | undefined;
  function Home() {
    clock = useMotion().clock;
    return (
      <OpenTuiHome
        width={100}
        height={30}
        palette={THEMES.monochrome}
        theme="monochrome"
        paused={false}
      >
        <text>Prompt</text>
      </OpenTuiHome>
    );
  }
  const setup = await testRender(
    <OpenTuiMotion>
      <Home />
    </OpenTuiMotion>,
    { width: 100, height: 30 },
  );
  try {
    await frame(setup);
    const logo = setup.renderer.root.findDescendantById("welcome-logo");
    if (!(logo instanceof ImageRenderable) || !clock)
      throw new Error("Missing animated home wordmark");

    await logo.loadPromise;
    const before = logo.image?.raw().data.slice();
    if (!before) throw new Error("Missing initial wordmark frame");

    clock.step(performance.now() + 1000);
    await logo.loadPromise;
    const after = logo.image?.raw().data;
    if (!after) throw new Error("Missing animated wordmark frame");
    expect(after).not.toEqual(before);
    const background = RGBA.fromHex(THEMES.monochrome.bg).toInts()[0];
    const mask = (pixels: Uint8Array) =>
      pixels
        .filter((_, offset) => offset % 4 === 0)
        .map((red) => Number(red !== background));
    expect(mask(after)).toEqual(mask(before));
  } finally {
    act(() => setup.renderer.destroy());
  }
});

test("home logo switches at its width and height boundaries without losing the draft", async () => {
  const workspace = new TuiWorkspace(process.cwd());
  const setup = await testRender(
    <OpenTuiSpike workspace={workspace} onExit={() => {}} />,
    { width: LOGO_WIDTH + 4, height: 24 },
  );
  try {
    await frame(setup);
    await act(async () => setup.mockInput.pasteBracketedText("черновик"));
    for (const [width, height, full] of [
      [LOGO_WIDTH + 4, 24, true],
      [LOGO_WIDTH + 3, 24, false],
      [LOGO_WIDTH + 4, 24, true],
      [LOGO_WIDTH + 4, 17, false],
      [LOGO_WIDTH + 4, 18, true],
    ] as const) {
      await act(async () => setup.resize(width, height));
      await frame(setup);
      const logo = setup.renderer.root.findDescendantById("welcome-logo");
      if (!logo) throw new Error("Missing home logo");
      expect(logo.height).toBe(full ? LOGO_TERM_ROWS : 1);
      expect(logo.x).toBe(Math.floor((width - logo.width) / 2));
      expect(setup.captureCharFrame().includes("<i> ChiselCode")).toBe(!full);
      expect(setup.renderer.currentFocusedEditor?.plainText).toBe("черновик");
    }
  } finally {
    act(() => setup.renderer.destroy());
    workspace.dispose();
  }
});

test("multiline backgrounds clip at cell boundaries, follow the interval and keep content clear", async () => {
  const grids = ["abcdef\nghijkl\nmnopqr", "ABCDEF\nGHIJKL\nMNOPQR"];
  const backdrop = { frames: grids, ascii: grids, intervalMs: 200 };
  const palette = { ...THEMES.monochrome, appearance: { backdrop } };
  const theme = "extension:example.aurora:north";
  const scene = createHomeScene(4, 3, palette, theme);
  const draw = (seconds: number) =>
    scene
      .backdrop(seconds, 0, 3, { top: 2, bottom: 3, left: 1, right: 3 })
      .chunks.map((chunk) => chunk.text)
      .join("");
  expect(draw(0.199)).toBe("bcde\nh  k\nn  q");
  expect(draw(0.2)).toBe("BCDE\nH  K\nN  Q");
  expect(draw(0.4)).toBe(draw(0));
  const setup = await testRender(
    <OpenTuiMotion preference="reduced">
      <OpenTuiHome
        width={100}
        height={30}
        palette={palette}
        theme={theme}
        paused={false}
      >
        <text>Поле ввода</text>
      </OpenTuiHome>
    </OpenTuiMotion>,
    { width: 100, height: 30 },
  );
  try {
    await frame(setup);
    expect(
      setup.renderer.root.findDescendantById("home-backdrop"),
    ).toBeUndefined();
    expect(setup.captureCharFrame()).toContain("Поле ввода");
  } finally {
    act(() => setup.renderer.destroy());
  }
});

test("a monochrome interface can color an orbit without recoloring the logo or changing the drawing", () => {
  const mono = THEMES.monochrome;
  const colored = {
    ...mono,
    appearance: { backdrop: { preset: "orbit" as const, colors: ["#00ff00"] } },
  };
  const paint = (scene: ReturnType<typeof createHomeScene>) =>
    scene.backdrop(1.25, 22, 10).chunks;
  const plain = createHomeScene(120, 34, mono, "monochrome");
  const scene = createHomeScene(120, 34, colored, "monochrome");
  const overridden = createHomeScene(
    120,
    34,
    { ...colored, accent: "#ff0000" },
    "monochrome",
  );
  const native = paint(plain),
    green = paint(scene);
  expect(green.map((chunk) => chunk.text).join("")).toBe(
    native.map((chunk) => chunk.text).join(""),
  );
  expect(
    green.some((chunk) => {
      const fg = chunk.fg?.toInts();
      return fg && fg[1] > fg[0] && fg[1] > fg[2];
    }),
  ).toBe(true);
  expect(paint(overridden).map((c) => c.fg?.toInts())).toEqual(
    green.map((c) => c.fg?.toInts()),
  );
  const first = plain.wordmark(1.25, true),
    second = scene.wordmark(1.25, true);
  try {
    expect(second.raw().data).toEqual(first.raw().data);
  } finally {
    first.dispose();
    second.dispose();
  }
  const legacy = createHomeScene(
    120,
    34,
    { ...mono, appearance: { backdrop: "orbit" } },
    "monochrome",
  );
  expect(paint(legacy)).toEqual(native);
});

test("a single multiline frame supports gradients, brightness and an independent smooth cycle", () => {
  const backdrop = {
    frames: ["xxxxx\nxxxxx"],
    ascii: ["xxxxx\nxxxxx"],
    intervalMs: 5000,
    colors: ["#ff0000", "#00ff00", "#0000ff"],
    brightness: 1,
    cycleMs: 4000,
  };
  const sample = (seconds: number, brightness = 1) => {
    const scene = createHomeScene(
      5,
      2,
      {
        ...THEMES.monochrome,
        appearance: { backdrop: { ...backdrop, brightness } },
      },
      "monochrome",
    );
    return scene
      .backdrop(seconds, 0, 4)
      .chunks.flatMap((c) => (c.fg ? [c.fg.toInts().slice(0, 3)] : []))
      .slice(0, 5);
  };
  const initial = sample(0);
  expect(initial).toEqual([
    [255, 0, 0],
    [128, 128, 0],
    [0, 255, 0],
    [0, 128, 128],
    [0, 0, 255],
  ]);
  expect(sample(1)).toEqual([...initial.slice(2), initial[3], initial[2]]);
  expect(sample(2)).toEqual(initial.slice().reverse());
  expect(sample(4)).toEqual(initial);
  expect(sample(0, 0.5)[0]).toEqual([132, 4, 4]);
});

test("user colors override named objects without mutating theme defaults", () => {
  for (const key of ["monochrome", "extension:example.orbit:stars"] as const) {
    const palette = {
      ...THEMES.monochrome,
      appearance: {
        backdrop: {
          preset: "orbit" as const,
          colors: ["#0000ff"],
          objectColors: { sun: "#ff0000" },
        },
      },
    };
    const sample = (overrides?: Record<string, string>) =>
      createHomeScene(140, 46, palette, key, overrides).backdrop(0, 32, 14)
        .chunks;
    const updated = sample({ sun: "#00ff00" });
    expect(
      updated.some((c) => c.fg && c.fg.g > c.fg.r && c.fg.g > c.fg.b),
    ).toBe(true);
    expect(updated.some((c) => c.fg && c.fg.r > c.fg.g)).toBe(false);
    expect(sample().some((c) => c.fg && c.fg.r > c.fg.g)).toBe(true);
  }
});

test("each preset routes named objects independently of position, gradient and UI accent", () => {
  for (const [preset, keys] of [
    [
      "orbit",
      [
        "stars",
        "sun",
        "orbits",
        "planet1",
        "planet2",
        "planet3",
        "planet4",
        "planet5",
        "rings",
        "dust",
      ],
    ],
    ["signals", ["signals", "tracks"]],
    ["sparks", ["sparks", "trails"]],
    ["waves", ["waves", "crests"]],
    ["ink", ["arcs", "drops"]],
    [
      "new-year",
      Object.keys(THEMES["new-year"].appearance.backdrop.objectColors),
    ],
  ] as const) {
    const sample = (object?: string) => {
      const backdrop = {
        preset,
        colors: ["#0000ff"],
        objectColors: object ? { [object]: "#ff0000" } : undefined,
      };
      const scene = createHomeScene(
        140,
        46,
        { ...THEMES.monochrome, appearance: { backdrop } },
        "monochrome",
      );
      return [0, 1, 3, 6].map((t) => scene.backdrop(t, 32, 14).chunks);
    };
    const baseline = sample().map((chunks) =>
      chunks.map((c) => c.text).join(""),
    );
    for (const key of keys) {
      const samples = sample(key);
      expect(
        samples.map((chunks) => chunks.map((c) => c.text).join("")),
      ).toEqual(baseline);
      expect(
        samples.flat().some((c) => c.fg && c.fg.r > c.fg.b),
        key,
      ).toBe(true);
      expect(
        samples.flat().some((c) => c.fg && c.fg.b > c.fg.r),
        key,
      ).toBe(true);
    }
  }
});

test("indexed frame masks follow the same glyph through cropping and a loop", () => {
  const backdrop = {
    frames: ["....", "...."],
    ascii: ["....", "...."],
    colorFrames: ["rgbr", "rbgr"],
    intervalMs: 200,
    brightness: 1,
    objectColors: { r: "#ff0000", g: "#00ff00", b: "#0000ff" },
  };
  const scene = createHomeScene(
    2,
    1,
    { ...THEMES.paper, appearance: { backdrop } },
    "extension:sample.scene:test",
  );
  const colors = (t: number) =>
    scene.backdrop(t, 0, 4).chunks.map((c) => c.fg?.toInts().slice(0, 3));
  expect(colors(0)).toEqual([
    [0, 255, 0],
    [0, 0, 255],
  ]);
  expect(colors(0.2)).toEqual(colors(0).reverse());
  expect(colors(0.4)).toEqual(colors(0));
});

test("scene layers follow the free area, keep controls clear, and animate color with stable geometry", () => {
  const shape = {
    kind: "polygon",
    points: [
      [0, 0],
      [10, 0],
      [10, 8],
      [0, 8],
    ],
    color: "a",
    motion: { periodMs: 2000, pulse: 0.75 },
  } as const;
  const above = {
    area: "above",
    size: [10, 8],
    fit: "stretch",
    shapes: [shape],
  } as const;
  for (const raster of ["blocks", "braille"] as const) {
    const backdrop = {
      raster,
      objectColors: { a: "#ff0000", b: "#00ff00" },
      layers: [
        above,
        {
          ...above,
          area: "below" as const,
          shapes: [{ ...shape, color: "b", motion: undefined }],
        },
      ],
    };
    const scene = createHomeScene(
      10,
      8,
      { ...THEMES.monochrome, appearance: { backdrop } },
      "extension:sample.scene:test",
    );
    const render = (seconds: number, top = 3) =>
      scene.backdrop(seconds, 0, 3, { left: 0, right: 10, top, bottom: 6 })
        .chunks;
    const rows = (top: number) =>
      render(0, top)
        .map((c) => c.text)
        .join("")
        .split("\n")
        .map((row) => !!row.trim());
    expect(rows(3)).toEqual([
      true,
      true,
      false,
      false,
      false,
      false,
      true,
      true,
    ]);
    expect(rows(2)).toEqual([
      true,
      false,
      false,
      false,
      false,
      false,
      true,
      true,
    ]);
    const ink = (t: number) =>
      render(t).flatMap((c) => (c.fg ? [c.fg.toInts()] : []));
    expect(ink(0)[0]).toEqual([255, 0, 0, 255]);
    expect(ink(1)[0]![0]).toBeLessThan(80);
    expect(ink(1).at(-1)).toEqual([0, 255, 0, 255]);
    expect(ink(2)).toEqual(ink(0));
  }
});
