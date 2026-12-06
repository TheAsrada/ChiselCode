<a name="стандартный-typescriptjavascript-backend"></a>

# Standard TypeScript/JavaScript backend

`typescript.json.gz` - playable gzip JSON with official files
`typescript-language-server@6.0.1` and `typescript@6.0.3`. JS server included
TypeScript runtime/standard declarations, package metadata and source LICENSE /
ThirdPartyNoticeText. The sources have not been changed. Both distributions use Apache-2.0;
additional notices are stored inside payload.

The update is performed by the maintainer, not the user runtime:

```sh
npm install --prefix /tmp/chisel-lsp-vendor --ignore-scripts typescript-language-server@6.0.1 typescript@6.0.3
bun scripts/vendor-lsp-backend.ts /tmp/chisel-lsp-vendor/node_modules
```

The script checks the versions and creates `version.ts` with SHA-256. Payload falls into normal
npm build and compiled binary via Bun file loader. Auto unpacks it lazily
in private versioned `chiselHomeDir()/lsp`, checking the contents before running.
Bundled Bun runtime serves the language server and child tsserver (compiled
executable uses `BUN_BE_BUN=1`); external Node and workspace TypeScript are not needed.
