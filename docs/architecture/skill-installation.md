<a name="установка-внешних-навыков"></a>

# Installing External Skills

[Architecture](../architecture.md) [User skills](../skills.md)

Status: accepted, included in [CLI 0.6.42](../contributors/reports/release-0.6.42.md). A skill is a package of instructions and files in the existing ChiselCode library. The installation does not create a second runtime of plugins and does not execute an external installer.

<a name="границы-компонентов"></a>

## Component Boundaries

| Component | Responsibility |
| --- | --- |
| `skills/source.ts` | Parse URL, `owner/repo` and limited format `npx skills add` into source data; refusal of shell operators and unknown flags |
| `skills/selection.ts` | Choosing a specific path, a standard directory, and appropriate options when there is ambiguity |
| `skills/github.ts` | Limited diagnostics of GitHub responses API without expansion of arbitrary body of error HTTP |
| `skills/remote.ts` | Allowing public GitHub snapshot or direct Markdown; loading only the selected subtree |
| `skills/package.ts` | Checking portable paths, composition, sizes and metadata; calculation of SHA-256 package |
| `skills/library.ts` | Shared library lock, conflict checking, hidden staging and atomic publishing of the finished folder |
| `tools/local/skill-sources.ts` | Thin handlers `inspect_skills` and `install_skill` in general ToolExecutor |
| `skills/references.ts` | Reading a restricted UTF-8 file inside a skill directory without executing scripts |

`RemoteSkills` gets the shared `SafeWebHttpClient` from the composition root. The transport takes into account proxy, CA, TLS, URL/DNS/IP verification, redirects, cancellation and user Web limits. All calls require an issued executor network capability; the permission is not created inside the installer. GitHub commit/tree/blob are read through a single domain `api.github.com`, so committing one host does not translate into committing to other hosts. GitHub credentials from the environment are not automatically connected.

<a name="порядок-операции"></a>

## Order of operation

`parse` validates arguments before permission checks and network access. `prepare` resolves the source and produces a preview of the source, selected skill, and central library. HTTP requests wait for network and write approval. The effect for `inspect_skills` is `external_read`, and the effect for `install_skill` is `library_write`. Plan mode allows inspection and blocks installation. Accept edits still requires approval for global writes. Both tools have the `skill` source and are unavailable to subagents. Subagents can use the built-in `search_skills` and `load_skill` to find and read available skills. See the [trust and guidance contract](system-prompt.md#tool-instructions-and-trust).

For GitHub, the SHA commit is first determined, then the tree and paths `SKILL.md`. An explicit folder is resolved through shallow trees, after which only its subtree is read recursively. Ambiguity returns the list without setting. `revision` allows you to install the same commit that was reviewed. The contents of each file are checked against the Git blob SHA from the tree; up to four downloads are carried out in parallel; if an error occurs, the rest are canceled and completed before returning the result. GitHub API quotas continue to apply, there is no mass automatic retry.

Package review is completed before publication. Lock `.library.lock` is shared with `create_skill` and is held only for the duration of a local library change. Network native handlers are recognized by their identity in WeakSet and do not hold the project write lease during downloading; a fake instrument name does not provide this benefit. Own hidden staging is removed on error or cancellation. Interprocess lock coordinates ChiselCode staff writers; before rename, the absence of an assignment is checked again. This is not a system sandbox against another process randomly changing the file system.

The installer saves the receipt with the source, revision, path `SKILL.md`, digest and the composition of the package. Idempotency is checked against actual files, not just receipts. Edits, links, extra files, or name conflicts keep the existing folder and stop the installation. Auto-update, rewrite and garbage collection of user skills are not included in this contract.

<a name="входные-аргументы-и-выбор-источника-в-0643"></a>

## Input arguments and source selection in 0.6.43

Changes to this section are included in the 0.6.43 sources. `revision` and `skill` accept no value or `null`. A null SHA is rejected during parsing with instructions to correct the field; the real SHA is normalized to lower case. The first call usually skips `revision`, then uses the actual commit from the view result. The commit to URL and the individual `revision` must match if both are specified explicitly. An error specific to SHA does not automatically switch to HEAD.

The choice is made into a pure function. The explicit path takes precedence; for a common name, if there are multiple matches, the default `skills/<имя>/SKILL.md` in the requested source is selected. Another package of the same skill is not advertised as an identical package: the files in the selected directory are installed. The reason for the automatic selection, the actual path, and the limited list of alternatives are returned to `selection`. If there is no standard option, `selection_required` contains only the matched paths, the reason and the real `revision`; another skill is not selected to replace the missing one. The full path in the `skill` argument can qualify the `--skill` of the same name from the inserted command, but not replace it with another name.

`SafeWebHttpClient` provides internal opt-in `captureErrorJson` together with `acceptHttpErrors`. For the JSON error, up to 8 KiB is saved, taking into account more stringent wire/decompressed limits and a separate deadline of no more than a second; exceeding the limit or incomplete body leaves the original HTTP status. Redirects and non-JSON errors are not read. Regular Web tools do not include this opt-in. GitHub helper only fetches the cleared field `message` up to 400 characters, adds a request step, and saves `Retry-After`; HTML and other response fields are not included in the message. An inappropriate explicitly submitted SHA receives a `INVALID_TOOL_INPUT` with a correction prompt, without version substitution or automatic retry.

<a name="видимость-и-инструкции"></a>

## Visibility and instructions

In production, `load_skill` gets the function of reading the current directory. The installation result contains the actual name from frontmatter, so that the next call in the same AgentRuntime can load instructions and relative help. The new request reassembles the system prompt directory. An open library supports the Update Catalog action; installation does not change the fastening.

External metadata and files do not give permissions. Frontmatter `allowed-tools` does not become allowlist installation; `user-invocable` and `disable-model-invocation` are saved. Installation itself does not load instructions into the model context. The system rule requires a standard installer and prohibits bypassing an unsupported source or network failure through the shell. An additional source in the future should implement the same snapshot resolution and `SkillPackage` provisioning, while maintaining a common validator, publisher and permission flow.

<a name="проверки"></a>

## Checks

`skill-source.test.ts` enters the fast profile and checks untrusted input parsing, nullable SHA, packaging selection and package boundaries. `skill-install-runtime.test.ts` checks the real executor with the local HTTP fixture: permissions to network, snapshot, select, conflicts, binary data, cancel, SSRF redirect and the install → load → reference sequence in AgentRuntime. The file also runs in the platform subset Windows/macOS. `skill-install-cli.ts` checks the installed and compiled distribution through the usual HTTPS, TLS and proxy with an isolated library; This is a short smoke, without repeating the entire source set. It starts with the null SHA, checks for the absence of a network request, then corrects the call through the real SDK, installs the standard option if there is a plugin copy, and reads the help in the same task. Source scripts additionally check real HTTP 422, `Retry-After`, JSON diagnostic restrictions and explicit version saving.
