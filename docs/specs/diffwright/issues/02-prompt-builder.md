Spec: [2026-12-06-diffwright](../../2026-12-06-diffwright.md) · Parent work item: —

# 02 — Prompt oluşturma ve çıktı temizleme (`src/prompt.ts`)

VS Code'dan bağımsız saf modül: work item çıkarma, prompt kurma, model çıktısını temizleme.

## Kapsam
- `extractWorkItem`, `formatWorkItem`, `buildPrompt`, `cleanOutput`, `MAX_DIFF_CHARS` — imzalar plan Task 1'de.
- Prompt İngilizce; format, work item, kurallar (glob eşleşmesi modele bırakılır), serbest prompt, kutudaki taslak, `maxLength`, dosya listesi, diff (200.000 karakterde kesilir).

## Kabul kriterleri
- `src/prompt.test.ts` plan Task 1'deki tüm assert'lerle `npm test` → `ok`.
- Geçersiz regex çökme yapmaz; code fence ve `maxLength` taşması temizlenir.

Blocked by: 01 (yalnız derleme/test çalıştırmak için)

Status: done (2026-12-07)
