Spec: [2026-12-06-diffwright](../../2026-12-06-diffwright.md) · Parent work item: —

# 04 — Özel ayar ekranı (`src/settingsPanel.ts`)

settings.json'a girmeden tüm ayarları düzenleyen webview form. Alt+tık ve "..." menüsünden açılır.

## Kapsam
- Tek örnek panel; 10 ayarın hepsi; kural tablosu (ekle/sil); `maxLength` boş = `null`.
- Kullanıcı / Workspace kapsam seçimi (klasör yoksa Workspace disabled); değer yükleme ve kaydetme kuralları plan Task 3'te.
- VS Code tema değişkenleri, CSP + nonce. Metinler `vscode.l10n.t`.

## Kabul kriterleri
- `npm run compile` hatasız.
- Manuel: kaydedilen değer `settings.json`'da doğru kapsamda görünür; varsayılana dönen değer dosyadan silinir.
- TR çeviriler raporda verilir.

Blocked by: 01 (yalnız derleme için)

Status: done (2026-12-07)
