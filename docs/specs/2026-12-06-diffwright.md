---
title: Diffwright — AI commit message button for VS Code
work-item: —
branch: —
labels: [vscode-extension, ai, git]
status: implemented
---

# Diffwright

VS Code eklentisi (Marketplace'e yayınlanacak). Source Control başlığındaki ✨ butonu stage'deki diff'i `claude -p`'ye gönderir, dönen commit mesajını commit kutusuna yazar.

## Neden
Commit mesajı yazmayı hızlandırmak; her kullanıcı/ekip format, work item ve dosya kurallarını kendisi tanımlasın.

## Hedefler / hedef olmayanlar
- Hedef: tek tıkla kullanıcının formatına uyan mesaj; ayarlar JSON'a girmeden özel bir ekrandan.
- Hedef değil (v1): Codex/Copilot/provider seçimi, kurulu agent algılama, Open VSX, commit/push atmak, hazır dosya kuralı.

## Yaklaşımlar
- **Seçilen:** TypeScript eklenti + VS Code Git API + `claude -p` (stdin). API key yok, mevcut Claude aboneliği.
- Anthropic API doğrudan: API key ister. Git hook: buton yok.

## Davranış
- Buton `scm/title`, `scmProvider == git`. **Tık** = üret, **Alt+tık** = ayar ekranı. "..." menüsünde "Diffwright: Ayarlar". Komut paletinde ikisi de var.
- Diff: stage (`repo.diff(true)`). Stage boşsa `onEmptyStage`: `warn` uyarı / `allChanges` working tree diff'i.
- Commit kutusunda yazı varsa kullanıcının taslağı/ipucu olarak prompt'a girer; sonuç kutuyu değiştirir.
- Claude çağrısı: `claude -p --tools "" --no-session-persistence [--model X]`, prompt+diff stdin. İlerleme SCM view'da, iptal edilebilir. Hata → stderr'li mesaj, kutuya dokunulmaz.
- Diff 200.000 karakterde kesilir (`[diff truncated]`).
- Arayüz dili VS Code görüntü diline göre TR/EN (`package.nls*.json`, `vscode.l10n`). Mesaj dili varsayılan İngilizce; `prompt` ile değişir.

## Ayarlar (`diffwright.*`)
| Ayar | Varsayılan |
|---|---|
| `format` | Conventional commits talimatı, İngilizce, work item başlık sonunda `(#21394)` |
| `workItem.source` | `branch` (`ask` / `none`) |
| `workItem.branchPattern` | `(\d{3,})` |
| `workItem.template` | `#{id}` |
| `rules` | `{}` — glob → talimat |
| `prompt` | `""` |
| `maxLength` | `null` — mesajın tamamı; prompt'a talimat + kodda kesme |
| `model` | `""` — CLI varsayılanı |
| `claudePath` | `claude` |
| `onEmptyStage` | `warn` (`allChanges`) |

- Kurallar kodda glob ile filtrelenmez; dosya listesiyle Claude'a verilir.

## Ayar ekranı
Webview form: tüm ayarlar, açıklamalar, kural tablosu (ekle/sil), Kullanıcı / Workspace seçimi. Kaydet seçilen kapsama yazar; değeri alttaki kapsamdan geleni (User için default, Workspace için user/default) aynı olan anahtar silinir (`undefined`). VS Code tema renkleri, CSP + nonce.

## Yayın
`publisher: FatihSglm`, repo `github.com/Fatih-Sglm/diffwright`, MIT LICENSE, README (EN), CHANGELOG, 128px icon. `pnpm run package` → `.vsix`. Yayın: `v*` tag push → GitHub Actions `publish.yml` → `vsce publish --oidc` (Marketplace trusted publishing, PAT yok).
