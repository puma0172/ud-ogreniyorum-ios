# Ud Öğreniyorum: iPhone uygulaması

Ud öğrenmek için hazırlanmış [web uygulamasının](https://puma0172.github.io/ud-ogreniyorum/) iPhone ve iPad sürümü. Web uygulaması [Capacitor](https://capacitorjs.com/) ile yerel bir iOS uygulamasına sarılmıştır; içerik `www/` klasöründedir.

## Klasörler

| Yol | İçerik |
|---|---|
| `www/` | Uygulamanın kendisi (HTML, JS, CSS). `npm run www` ile `../app` klasöründen kopyalanır. |
| `ios/App/` | Xcode projesi. Mikrofon izni ve arka planda ses ayarları `ios/App/App/Info.plist` dosyasında. |
| `scripts/make-icons.js` | Uygulama simgesini ve açılış ekranını çizer (`npm run icons`). |
| `.github/workflows/ios.yml` | Her gönderimde projeyi GitHub'ın Mac makinesinde derler. |

## Güncelleme

1. `../app` klasöründe değişiklik yapın.
2. `npm run sync` çalıştırın. Windows'ta `cap sync` adımı sembolik bağlantı hatası verebilir; bu adım Mac'te derlenirken yeniden yapılır.
3. Değişiklikleri gönderin; GitHub Actions projeyi derler.

## Henüz yapılmayanlar

İmzalı derleme, TestFlight ve App Store gönderimi için bir Apple Developer hesabı gerekir.

## Lisanslar

- Eser notaları: SymbTr (Karaosmanoğlu, 2012; MTG, Universitat Pompeu Fabra), CC BY-NC-SA 4.0. Ticari amaçla kullanılamaz; uygulama ücretsiz dağıtılmalıdır.
- Three.js: MIT (`www/three-LICENSE.txt`).
- El modelleri: `www/hands-LICENSE.txt`.
- Capacitor: MIT.
