Spec: [2026-12-06-diffwright](../../2026-12-06-diffwright.md) · Parent work item: —

# 03 — Mesaj üretme komutu (`src/generate.ts`)

✨ butonuna basınca diff'i toplayıp `claude -p`'yi çalıştıran ve sonucu commit kutusuna yazan komut.

## Kapsam
- `src/git.d.ts`: VS Code Git API tiplerinden yalnız kullanılanlar (`GitExtension.getAPI(1)`, `API.repositories`, `Repository.rootUri / inputBox / state.HEAD.name / state.indexChanges / state.workingTreeChanges / diff(cached)`).
- Repo seçimi (buton argümanı / ilk repo), stage diff, `onEmptyStage` (`warn` / `allChanges`).
- Work item: `branch` / `ask` (Esc = iptal) / `none`.
- Kutudaki yazı taslak olarak prompt'a girer.
- `claude -p --tools "" --no-session-persistence [--model X]`, stdin; ilerleme SCM view'da, iptal edilebilir.
- Hata (bulunamadı / exit ≠ 0) → stderr'li mesaj, kutu değişmez. Runtime metinleri `vscode.l10n.t`.

## Kabul kriterleri
- `npm run compile` hatasız.
- Manuel: örnek repoda stage → ✨ → mesaj kutuya dolar; yanlış `claudePath` → hata mesajı; iptal → kutu aynı kalır.
- TR çeviriler raporda verilir.

Blocked by: 01, 02 (arayüz sabit; paralel yazılabilir)

Status: done (2026-12-07)
