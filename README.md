# pi-global-agents-md

A small Pi package that adds `~/.agents/AGENTS.md` to the context files of every main agent run.

Pi loads context files only from its agent directory and the working directory tree, never from `~/.agents`, so this package prepends the file to `systemPromptOptions.contextFiles` on each `before_agent_start`.

It reads the file on every run, so edits take effect on the next prompt. It skips runs started with `--no-context-files` (`-nc`), Pi subsessions, missing or empty files, and runs where Pi already loaded the same file or identical contents.

## Install

Managed by [pi-suite](../pi-packages/pi-suite) via `extensions.json` (personal profile), or directly:

```sh
pi install git:github.com/ssweens/pi-global-agents-md
```

## Test

```sh
npm test
```
