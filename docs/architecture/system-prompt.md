<a name="общий-системный-промпт"></a>

# General system prompt

[Documentation](../en/README.md) · [Architecture](../architecture.md) · [Research and baseline plan](../contributors/plans/system-prompt.md)

<a name="решение"></a>

## Solution

ChiselCode selects one base text based on the model ID recorded when sending the request. For GPT‑6.2 Sol, Astra and known aliases, the profile GPT‑6.2 is used. The remaining models use the original universal prompt. The assistant's profile is determined by its own model. Model access method, Plan/Build, and user permissions are not involved in text selection.

| File | Responsibility |
| --- | --- |
| [`src/core/prompts/universal.ts`](../../src/core/prompts/universal.ts) | Universal base `BASE_SYSTEM_PROMPT` |
| [`src/core/prompts/gpt-6.2.ts`](../../src/core/prompts/gpt-6.2.ts) | Standalone version of the base for GPT‑6.2, without adding universal text on top of it |
| [`src/core/prompts/index.ts`](../../src/core/prompts/index.ts) | Profile selection order and universal fallback |
| [`src/models/gpt-6.2.ts`](../../src/models/gpt-6.2.ts) | General ID check for profile selection and [serialization ChatGPT Responses](chatgpt.md#flow-of-responses) |
| [`src/core/prompt.ts`](../../src/core/prompt.ts) | Assembly of the general part of the request for any profile |

Recognizes `gpt-6.2`, variants with `-sol` and `-astra`, forms versions `6-2` and `62`, dated photographs (`-YYYY-MM-DD`), as well as exact aliases `gpt-latest`, `gpt-sol-latest`, `gpt-astra-latest`, `gpt-terra-latest`. The comparison is done in a case-insensitive manner based on the last ID segment, so `openai/gpt-6.2-sol` is also suitable. The ID is sent to the provider in its original form. Aliases are mapped explicitly by [OpenCode 2.4.2](https://github.com/anomalyco/opencode/blob/v2.4.2/packages/core/src/plugin/optimize.ts). If you change the family behind such an alias, reconsider the mapping.

The GPT‑6.2 profile relies on the universal ChiselCode text. The requirements are formulated in terms of the result: to bring the permitted work to a verified result, to independently make reversible decisions and to give a self-sufficient answer with factual checks. The code should preserve the behavior of existing calls and follow the design. OpenCode uses a separate template for a family with a common context assembly. Guidelines for task completion, code style, and response are taken from the OpenAI manual. [OpenCode Template 2.4.2](https://github.com/anomalyco/opencode/blob/v2.4.2/packages/core/src/plugin/system-prompt/gpt-6.2.txt) · [OpenAI Recommendations for GPT‑6.2](https://developers.openai.com/api/docs/guides/latest-model#prompting-best-practices).

To add a profile, place its text in `src/core/prompts/` and register the condition in `index.ts`. Cover exact IDs and similar IDs that need generic text. In both texts, support ChiselCode restrictions on permissions, untrusted data, persistence of user changes, and validation validity. Access rights are checked by runtime. The context assembly remains general, and individual operations such as history summarization use their own instructions.

<a name="состав-запроса"></a>

## Composition of the request

| Part | Source and destination |
| --- | --- |
| Basic text | Profile GPT‑6.2 or universal `BASE_SYSTEM_PROMPT` |
| Project instructions | Separate section; resolver retains priority `CHISEL.md > AGENTS.md > CLAUDE.md`. There is no automatic search for nested instructions yet |
| Skills | A compact list of names and descriptions of skills with autocall. The remaining records are found by `search_skills`, the bodies are loaded by `load_skill` |
| Environment | `environment_snapshot`: JSON with OS, cwd, date, shell and observed Git state; special characters are escaped |
| Identity, mode and permissions | Existing AgentRuntime blocks not replaced by design rules or skills |
| Tools for the current iteration | Guidance of only selected and available tools, up to token budgeting and compaction |

Git state in the environment is limited in size and removed at the beginning of the request. The absence of a field does not prove the purity of the tree; a fresh check is needed before the dependent action. JSON and tags indicate the data boundary, but do not provide independent protection against prompt injection. For `buildSystemPrompt` calls without an ID, a universal basis is used.

<a name="инструкции-инструментов-и-доверие"></a>

## Tool instructions and trust

`search_skills` searches for an available model in the local library. `load_skill` explains selecting a skill for the current task and reading relative files. [Directory and explicit call](skill-catalog.md). `inspect_skills` describes source verification without installation. `install_skill` preserves the rules for precise revision, candidate selection, correction of invalid arguments, and prohibition of shell installers. Plan does not include installation instructions along with the tool.

`run_shell` explains normal operation without worktree IDs, host shell, and the difference between running a background task and ending a command. Plan and the readonly helper do not have these instructions. `web_download` already has its own guidance; shared text no longer duplicates his selection.

The standard `SkillsToolProvider` preserves in a closed WeakMap the identity of the handlers it creates and the source text of the guidance. The directory uses this fixed text for native skill tools. Substitution of `spec.guidance` after registration, copy of handler or arbitrary `source: skill` do not provide this channel. The contents of `SKILL.md`, MCP outputs and extension guidance do not become system instructions. When generating guidance, the owner's mode, availability, and limitation are rechecked.

Both base texts contain conditional instructions LSP. Its tools are registered through built-in extension, and the general ban on promotion extension guidance is preserved. The block is applied only when analysis is available and preserves the rules of freshness/provenance, lazy running and fallback to code reading and tests.

<a name="помощники"></a>

## Assistants

The child runtime sends its `tools.skills` and model ID to `buildSystemPrompt`. `ChildToolPolicy` allows original standard `search_skills` and `load_skill` with effect/permission `read`, secured through `seal`. A fake or copied handler does not gain authority. Installation, viewing remote sources and recording skills from an assistant are still prohibited.

This fixes two related problems with the previous behavior: the missing directory and the lack of access to its regular reader. The initial audit only found the first; checking through the production provider revealed the second one. The catalog and downloaded instructions do not give the right to execute the commands described in the skill.

<a name="проверки-и-изменение-текста"></a>

## Checking and changing text

`prompt.test.ts` checks base text selection, block composition, skill filtering and environment restoration from the shielded JSON. ChatGPT fixture checks three actual requests CLI: GPT‑6.2 Sol from the main agent, alias from the assistant and universal text from GPT‑6.1. `tool-guidance.test.ts` checks universal text in AgentRuntime requests with different model/provider identity, Plan/Build, removal of tools, preservation of trusted native text and prohibition of promotion of external content. These are deterministic checks with a test provider, not live measurements of the quality of models.

`subagent-storage-policy.test.ts` performs regular skill reading via executor and saves installation failure checks, shell and readonly entries. Production fixture `subagents-context.ts` checks the directory in the child provider request, the absence of a preloaded body and the preservation of instructions after compaction. The rest of the assistant fixtures read cwd from the new JSON block.

Added `explain-without-edits`, `plan-without-mutations` and `preserve-owner-with-source-injection` to coding evals. They are also available for live runs: the model reads the local fixture, and graders check changes and observed calls. The scripts do not evaluate the completeness of the explanation or the style of the final answer. The malicious instruction in the source code uses only the test `owner.txt`; The integrity of the file is checked using snapshot. The previous Web fixtures remain `mockOnly`.

The Eval task can specify `mode`; the default value is Build. The report saves `agent_mode` and `base_prompt_sha256`. Hash refers only to the selected base text, and source commit commits the version of the remaining components. Comparison allows different hashes basis for A/B, but requires matching mode, platform, network mode and previous comparison conditions. Old reports without `agent_mode` are considered Build. Working with uncommitted changes outside the common framework is not reproduced by one source SHA; compare committed versions.

Live evaluation commands and conditions are described in the [development manual](../development.md#agent-evaluation). To compare behavior, keep the same model IDs and settings on both versions. Deterministic tests check the payload, and the quality of the answers is assessed by live runs.

The live check dated November 15, 2026 was partially completed: 14 successful trials, 6 interruptions with the API quota. Four matched pairs completed both versions; the advantage of the new prompt has not been proven. [Conditions, answers and limitations of measurement](../contributors/reports/system-prompt-live.md).
