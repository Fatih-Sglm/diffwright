Spec: [2026-12-06-diffwright](../../2026-12-06-diffwright.md) · Parent work item: —

# 01 — Proje iskeleti, contributes, Marketplace hazırlığı

Eklentinin çatısı: diğer ticket'ların derlenip paketlenebileceği zemin.

## Kapsam
- `package.json`: ad `diffwright`, `publisher: your-publisher`, `engines.vscode ^1.90.0`, `extensionDependencies: ["vscode.git"]`, `main: ./out/extension.js`, `l10n: ./l10n`, scripts (`compile`, `test`, `package`).
- `contributes.commands`: `diffwright.generate` (`$(sparkle)`), `diffwright.openSettings` (`$(gear)`).
- `contributes.menus.scm/title` (`scmProvider == git`): `generate` navigation + `alt: openSettings`; `openSettings` "..." menüsünde.
- `contributes.configuration`: spec'teki 10 ayar; `format`/`prompt` `editPresentation: multilineText`; `rules` `additionalProperties: string`.
- `package.nls.json` (EN) + `package.nls.tr.json` (TR).
- `tsconfig.json`, `src/extension.ts` (iki komutu kaydeder; `generate` → `./generate`, `openSettings(context)` → `./settingsPanel`), `.vscodeignore`, `.gitignore`, `LICENSE` (MIT), `README.md` (EN), `CHANGELOG.md`, `icon.png` (128px).

## Kabul kriterleri
- `npm install` ve `npm run compile` hatasız. 02–04'ün dosyaları (`src/prompt.ts`, `src/prompt.test.ts`, `src/generate.ts`, `src/settingsPanel.ts`, `src/git.d.ts`) bu ticket'ta commit edilmez; derleme için geçici stub kullanılıp silinir.
- Ayar ekranında (native) 10 ayar TR/EN açıklamalarıyla görünür.

Blocked by: —

Status: done (2026-12-07)
