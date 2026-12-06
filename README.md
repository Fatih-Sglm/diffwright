# Diffwright

A sparkle button in the Source Control view that sends your staged diff to the [Claude Code](https://claude.com/claude-code) CLI and writes the resulting commit message into the commit box.

## Usage
- **Click** the sparkle button in the Source Control title bar to generate a message.
- **Alt+click** it to open the settings screen (also in the `...` menu as "Diffwright: Settings", and in the Command Palette).
- Text already in the commit box is passed to Claude as a draft/hint and replaced by the result.
- If nothing is staged, a warning is shown (or all changes are used, see `onEmptyStage`).

## Requirements
- [Claude Code CLI](https://claude.com/claude-code) installed and logged in (`claude` on your PATH, or set `diffwright.claudePath`).
- No API key needed; your existing Claude subscription is used.

## Settings
| Setting | Default | Description |
|---|---|---|
| `diffwright.format` | Conventional Commits, English | Format instructions |
| `diffwright.workItem.source` | `branch` | `branch`, `ask` or `none` |
| `diffwright.workItem.branchPattern` | `(\d{3,})` | Regex run on the branch name |
| `diffwright.workItem.template` | `#{id}` | How the id is written, e.g. `AB#{id}` |
| `diffwright.rules` | `{}` | Glob to instruction, applied when a changed file matches |
| `diffwright.prompt` | `""` | Extra instructions (e.g. message language) |
| `diffwright.maxLength` | `null` | Max length of the whole message |
| `diffwright.model` | `""` | Model for `--model`; empty = CLI default |
| `diffwright.claudePath` | `claude` | Claude CLI executable |
| `diffwright.onEmptyStage` | `warn` | `warn` or `allChanges` |

The diff is truncated at 200,000 characters. The UI follows the VS Code display language (English / Turkish).

## Publishing
Publishing runs from GitHub Actions with Marketplace trusted publishing (no PAT): bump `version` in `package.json`, then push a matching tag.

```
git tag v0.0.2
git push origin v0.0.2
```

Local package only: `pnpm install && pnpm run package`.
