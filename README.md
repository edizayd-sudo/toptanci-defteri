# Toptancı Defteri

Kuyumcu Defteri'nin altın toptancısı sürümü. Tek dosya (`index.html`), vanilla JS, Supabase `kv_store`.

## Kurulum
1. Yeni Supabase projesinde `supabase/kv_store.sql` dosyasını SQL Editor'da çalıştırın.
2. `index.html` içinde `SUPABASE_URL` ve `SUPABASE_KEY` alanlarını yeni projenin bilgileriyle doldurun.
3. `APP_ACCESS_PASSWORD` değerini değiştirin.
4. Fiyat için `/api/harem` aracısı gerekiyorsa `api/harem.js` dosyasını bu depoya ekleyin (Vercel).

## Deneme
Yerel dosyayı `index.html?demo=1` ile açın: uydurma verilerle çalışır, hiçbir yere yazmaz.

## Toptancıya özel
- Müşteri tipi: Kuyumcu / Atölye / Toptancı / Diğer (Cariler'de filtre)
- İşlem bazında vade + Vade Takibi (FIFO kapanış, gecikme uyarısı)
- Ürün kartında satış işçiliği (milyem): has fiyatı = (milyem + işçilik) / 1000
- Raporlar: Günlük Has Kasası, Ayar Bazlı Stok, tarih aralıklı Cari Ekstre
