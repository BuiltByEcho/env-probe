# env-probe

Detect your dev environment in one command before starting work.

## When to Use

At the start of any coding session, agent loop, or CI step — before you run `which`, `node --version`, or `python3 --version`. One `env-probe` call replaces 20+ version-check commands.

## Instructions

1. Run `npx @builtbyecho/env-probe --json` to get a full structured probe of the current environment.
2. Use `npx @builtbyecho/env-probe --compact` when you just need a single-line summary for context.
3. Use `npx @builtbyecho/env-probe -p /path/to/project` to detect project type and package manager.
4. Key fields agents should check:
   - `runtimes.node.version` — ensures compatible Node version
   - `containers.inCI` — adjust behavior for CI environments
   - `containers.inDocker` — be aware of container limitations
   - `project.type` — tailor commands to the project language
   - `project.packageManager` — use the right install command
   - `cloudCLIs.docker.version` — before docker commands
   - `cloudCLIs.gh.version` — before GitHub CLI commands
5. Do **not** run separate `which` or `--version` commands for tools already detected by env-probe. Use the probe data instead.
6. Cache probe results in session context — re-probe only when the environment might have changed (e.g., after installing new tools).

## Output Formats

- `--json` — Full structured JSON object (programmatic use)
- `--markdown` or default — Human/agent-readable markdown summary
- `--compact` — Single-line `key:value` summary for tight context windows