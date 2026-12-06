# Diffwright

[![Version](https://img.shields.io/visual-studio-marketplace/v/FatihSglm.diffwright?label=VS%20Code%20Marketplace)](https://marketplace.visualstudio.com/items?itemName=FatihSglm.diffwright)
[![Installs](https://img.shields.io/visual-studio-marketplace/i/FatihSglm.diffwright)](https://marketplace.visualstudio.com/items?itemName=FatihSglm.diffwright)

**[Install from the VS Code Marketplace](https://marketplace.visualstudio.com/items?itemName=FatihSglm.diffwright)**, or open the Extensions view in VS Code and search for `Diffwright`.

**Commit messages written by Claude, in your team's format.**

Diffwright adds a ✨ button to the Source Control view. Click it, and the changes you have staged are sent to [Claude Code](https://claude.com/claude-code) on your machine. The commit message it writes lands straight in the commit box. You don't need an API key, because Diffwright uses the Claude subscription you already have.

## Features

- **One click:** stage your files, press ✨, and review the message.
- **Your format:** Conventional Commits out of the box. You can replace it with any instructions you like.
- **Work items from the branch name:** on `feature/21394-order-cancel`, Diffwright adds `(#21394)` to the message. Both the pattern and the output format can be changed.
- **File rules:** give Claude extra instructions that apply only when certain files change, for example *"`**/*.sql` → mention the affected tables"*.
- **Your draft as a hint:** type a few words in the commit box first, and Claude takes them into account.
- **A real settings screen:** every option is on one page, so you never have to edit `settings.json`. Save settings for yourself, or for the workspace so the whole team shares them.
- **English and Turkish:** the interface follows your VS Code display language.

## Getting started

1. Install [Claude Code](https://claude.com/claude-code) and sign in, so that running `claude` in a terminal works.
2. Install Diffwright.
3. Stage some changes and click ✨ in the Source Control title bar.

## Usage

| Action | What happens |
|---|---|
| Click ✨ | Writes a commit message from your staged changes |
| Alt + click ✨ | Opens the Diffwright settings screen |
| `...` menu → **Diffwright: Settings** | Opens the settings screen |

- If nothing is staged, Diffwright warns you. You can also set it to use all changed files instead.
- While the message is being written, you can cancel from the progress bar in the Source Control view.

## Examples

**Write messages in Turkish**

In the settings screen, set **Extra prompt** to `Write the commit message in Turkish.`

**Use Azure Boards style work items**

Set **Template** to `AB#{id}`. On `feature/21394-x`, the message ends with `(AB#21394)`.

**Add rules for specific files**

| Glob | Instruction |
|---|---|
| `**/*.sql` | Mention which tables are affected |
| `src/api/**` | Use `api` as the scope |

**Keep messages short**

Set **Max length** to `72`.

## Settings

| Setting | Default | Description |
|---|---|---|
| `diffwright.format` | Conventional Commits | How the message should look |
| `diffwright.prompt` | *(empty)* | Extra instructions, such as the message language |
| `diffwright.maxLength` | *(no limit)* | Maximum length of the whole message |
| `diffwright.workItem.source` | `branch` | `branch`: read from the branch name, `ask`: ask every time, `none`: off |
| `diffwright.workItem.branchPattern` | `(\d{3,})` | Pattern that finds the work item number in the branch name |
| `diffwright.workItem.template` | `#{id}` | How the work item is written in the message |
| `diffwright.rules` | *(none)* | File pattern → extra instruction |
| `diffwright.model` | *(CLI default)* | Claude model to use, e.g. `sonnet` |
| `diffwright.claudePath` | `claude` | Path to the Claude Code CLI (user settings only) |
| `diffwright.onEmptyStage` | `warn` | `warn` or `allChanges` when nothing is staged |

## Privacy

Your diff goes to the Claude Code CLI running on your machine, and from there to Anthropic, exactly as when you use Claude Code yourself. Diffwright has no server of its own and collects nothing.
