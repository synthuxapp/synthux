# synthux — Development Log & Technical Notes

Bu dosya, **synthux** projesinin geliştirme geçmişini, mimari kararlarını ve yapılan teknik iyileştirmeleri takip etmek için tutulmaktadır.

---

## 2 Ocak 2027 — `synthux.app` Cloudflare Edge WAF Koruması (AI Ajanları & ARD/MCP Muafiyeti + Çin/Veri Merkezi ve Zafiyet Botu Engeli)

- **Sorun & Teşhis (`synthux.app` 30 Günlük Cloudflare Trafik Analizi):**
  - Son 30 günde `61.480` isteğin `%92,8`'inin doğrudan Firebase Hosting'e ulaştığı; haftalık trafiğin `%41,4`'ünün (`4.770` istek) tanımsız `Unknown/Others` botlardan, `Curl` (`234`), Çin (`497`) ve `Baidu` (`86`) taramalarından geldiği; ayrıca `ChatGPT-User` isteklerinin yarısının (`29` başarılı / `29` başarısız) kesintiye uğradığı tespit edildi.
- **Devreye Alınan 3 Sıralı Cloudflare Custom WAF Kuralı (`synthux.app`):**
  1. **`1-Allow-AI-Agents-Search-And-MCP` (`Action: Skip` — Custom Rules + All Super Bot Fight Mode Rules):** Doğrulanmış arama botlarına (`cf.client.bot`: Googlebot, Bingbot, Applebot), AI ajanlarına (`Claude`, `Anthropic`, `Gemini`, `Google-Extended`, `GoogleOther`, `Google-InspectionTool`, `ChatGPT`, `GPTBot`, `OAI-SearchBot`, `Perplexity`), sosyal medya önizlemelerine ve `/api/*`, `/.well-known/*` (`ard.json`, `ai-catalog.json`, `mcp-server-card.json`), `/app-ads.txt`, `*llms.txt`, `*.xml`, `/robots.txt` uçlarına tam geçiş muafiyeti tanımlandı.
  2. **`2-Block-Junk-Scrapers-And-WP-Scanners` (`Action: Block`):** `100.25.55.212` (`river.ai`), `Bytespider`, `PetalBot`, `Baiduspider`, `Sogou`, `YisouSpider`, `360Spider`, `MirendilBot`, `SemrushBot`, `AhrefsBot`, `MJ12bot`, `DotBot`, `BLEXBot` kazıyıcıları ile `/wp-admin*`, `/wp-content*`, `/wp-includes*`, `/wp-json*`, `/wp-login.php`, `/xmlrpc.php`, `/.env*`, `/.git*` zafiyet taramaları Cloudflare sınırında `0 bayt` ile engellendi.
  3. **`3-Challenge-CN-SG-And-Datacenter-Headless` (`Action: Managed Challenge`):** Kural 1'den muaf olmayan Çin (`CN`), Singapur (`SG`) ve bulut veri merkezi ASN'lerinden (`45102`, `37963`, `132203`, `45090`, `136907`, `14061`, `24940`, `16276`, `20473`, `51167`, `9009`) gelen otomatik `Curl` / `Headless` taramalarına görünmez *Managed Challenge* uygulandı.

---

## 29 Aralık 2026 — Website (`synthux.app`) Tüm Alt Sayfalara (`solutions/*.html` & `privacy.html`) Google Analytics 4 (`G-LPKF75CVD1`) Yaygınlaştırılması

- **Tam Kapsamlı GA4 Takibi (`website/solutions/*.html`, `website/privacy.html`):** Yalnızca ana sayfada (`website/index.html`) yer alan `G-LPKF75CVD1` (`gtag.js`) takip kodu, 8 Solutions SEO açılış sayfasının tamamına ve `privacy.html` sayfasına eklendi; Firebase Hosting (`synthux-app` / `https://synthux.app`) üzerinde canlı doğrulaması yapıldı.
- **Kalıcı Test & Yayın Kuralı (`mcp/test-suite.js`, `.agents/skills/synthux-release-seo/SKILL.md`):** Gelecekte eklenecek tüm web sayfalarında `G-LPKF75CVD1` etiketinin zorunlu olması hem `synthux-release-seo` becerisine hem de `npm run test:mcp` (`21/21`) otomatik doğrulama paketine eklendi.

---

## 28 Aralık 2026 — Website (`synthux.app`) PageSpeed Insights `Agentic Browsing 4/4` (Resmi ARD 1.0 Manifest), `Accessibility 100` & `0.9 s` Mobil LCP Optimizasyonu

### 1. Resmi ARD 1.0 (`ArdManifest`) Şema Uyumu & Çift `.well-known` Uçları (`Agentic Browsing: 4/4`)
- **Resmi Şema Geçişi (`website/ai-catalog.json`, `website/mcp-server-card.json`):**
  - Lighthouse 13.9.0 `Agentic Browsing` kategorisindeki `"ARD manifest is invalid"` (`Missing required 'entries' array` & `Missing 'specVersion'`) uyarısını gidermek üzere `website/ai-catalog.json` resmi `ards-project/ard-spec` (`ArdManifest` 1.0) spesifikasyonuna taşındı (`"specVersion": "1.0"`, `"host"` ve `urn:air:synthux.app:synthux-mcp:mcp` ile `urn:air:synthux.app:synthux-audit:skill` kayıtlarını içeren `"entries"` dizisi; resmi `conformance-test` aracıyla `0 error / 0 warning` doğrulandı).
  - MCP sunucu kartı referansı için `website/mcp-server-card.json` eklendi ve `firebase.json` üzerinde hem `/.well-known/ai-catalog.json` hem de `/.well-known/ard.json` yolları `application/json` + `Access-Control-Allow-Origin: *` başlıklarıyla yönlendirildi.

### 2. Erişilebilirlik (`97 → 100`) & Core Web Vitals LCP (`2.9 s → 0.9 s`) İyileştirmesi
- **WCAG 2.2 AA Kontrast Düzeltmesi (`website/style.css`, `website/index.html`):** Açık/koyu temalardaki `--sx-text-tertiary` ve açık tema `--sx-success` (`#15803d`) değişkenleri `>= 4.5:1` kontrast oranına yükseltilerek 18 kontrast uyarısının tamamı sıfırlandı.
- **Render-Engelsiz Font & Hero LCP (`website/style.css`, `website/index.html`, `website/solutions/*.html`, `website/privacy.html`):** CSS `@import` font zinciri kaldırılıp HTML `<head>` içine `preconnect` + engelsiz `display=optional` font yüklemesi taşındı; üst/alt logolara `width`/`height` + `fetchpriority="high"` eklendi ve ekran üstü Hero `.fade-in` öğelerinde ilk boyama (`opacity: 1`) gecikmesi kaldırıldı.
- **Canlı Doğrulama (`Lighthouse 13.9.0`):** Mobil **`99 / 100 / 100 / 100 · Agentic Browsing 4/4`** (`0.9 s` LCP) ve Masaüstü **`100 / 100 / 100 / 100 · Agentic Browsing 4/4`** (`0.2 s` LCP) skorları canlıda teyit edildi.

---

## 27 Aralık 2026 — v2.3.2 Sürümü (Chrome Web Store ASO Mağaza Başlığı & 6 Yüzeyli Sürüm Eşitlemesi)

- **Chrome Web Store ASO Başlığı & `short_name` (`extension/manifest.json`, `extension/_locales/{en,tr}/messages.json`):**
  - Eklenti mağaza başlığı arama görünürlüğü (ASO) için İngilizce'de **`synthux: AI UX, WCAG & Agent Experience (AX) Audit`** (`50/75` karakter), Türkçe'de **`synthux: AI UX, WCAG ve Ajan Deneyimi (AX) Denetimi`** (`51/75` karakter) olarak güncellendi; araç çubuğunda kısa görünüm için `"short_name": "synthux"` eklendi.
  - Mağaza girişinde Ana Sayfa URL'si `https://synthux.app`, Destek URL'si `https://github.com/synthuxapp/synthux/issues` olarak düzeltildi; EN/TR açıklamalar `v2.3.2` ile güncellenip `synthux-v2.3.2.zip` incelemeye gönderildi (`İncelenmeyi bekliyor`).
- **Tam `v2.3.2` Senkronu (`mcp/`, `website/`, GitHub & npm):**
  - Chrome Uzantısı (`2.3.2`), npm paketi (`synthux-mcp@2.3.2`), GitHub Release (`v2.3.2`), `synthux.app` JSON-LD / WebMCP / LLM dosyaları ve Google Search Console `sitemap.xml` (`27 Ara 2026`, `13` keşfedilen sayfa) tek sürümde eşitlendi; 6 yüzey sürüm ve karakter limiti kontrolü `mcp/test-suite.js` (`21/21`) içine kalıcı test olarak eklendi.

---

## 20 Aralık 2026 — v2.3.0 / synthux-mcp@2.3.1 Sürümü (AX — Agent Experience 6 Metrikli Test Motoru, Agent Vision X-Ray, 17 Araçlı MCP Sunucusu, Solutions SEO/GEO & 6 Yüzeyli Dağıtım)

### 1. AX (Agent Experience) 6 Mühendislik Metrikli Test Motoru (`extension/core/ax-engine.js`)
- **Chrome Web Store %100 Uyumlu Sıfır-Yeni-İzin Mimarisi (`content-script.js` + `service-worker.js` `MAIN` World Probe):**
  - Chrome Web Store'da `<all_urls>` ile birlikte `"debugger"` izni kullanmanın yol açabileceği güvenlik incelemesi/otomatik güncelleme durdurma riskini tamamen ortadan kaldırmak için tüm enstrümantasyon mevcut `"scripting"` izniyle (`MAIN` world statik React/Vue dinleyici & WebMCP probu + `ISOLATED` world W3C AccName/ARIA ağacı + `elementsFromPoint` z-stack hit-test) kurgulandı.
  - Başsız (headless) / CI tarayıcıları için Node.js MCP tarafına ayrıca sıfır bağımlılıklı doğrudan loopback CDP istemcisi (`mcp/ax-cdp.js` — `Accessibility.getFullAXTree`) eklendi.
- **Sektörel Kalibrasyonlu 6 Somut Mühendislik Metriği (`General`, `SaaS`, `E-Commerce`, `Fintech`):**
  1. **AX-1:** Semantik Topraklama ve Konumlandırıcı Tekilliği (`<div onClick>` tuzakları, isimsiz ikon butonlar, mükerrer `rol + isim` çakışmaları).
  2. **AX-2:** AXTree Sinyal/Gürültü Oranı (`SNR`), Snapshot Token Boyutu, `aria-hidden` eksik SVG gürültüsü ve adım başı USD ajan maliyeti simülasyonu.
  3. **AX-3:** Koordinat Hit-Test Bütünlüğü, Üst Üste Binen Hayalet Katmanlar (`Click Interception`), `<24×24px` VLM yanlış tıklama hedefleri ve sıkışık kontroller.
  4. **AX-4:** Hidrasyon Hazırlığı, Asenkron Durum Tuzakları, CLS koordinat kayması ve `aria-busy` / `progressbar` eksik yükleme iskeletleri.
  5. **AX-5:** Deterministik Aksiyon/Durum Geri Bildirimi (`aria-expanded`, `aria-selected`, `aria-checked`), programatik form etiketleri, sentetik input tuzakları ve canlı hata bölgeleri (`role="alert"` / `role="status"`).
  6. **AX-6:** Ajan Protokolleri (**W3C WebMCP `navigator.modelContext`**, `/llms.txt`, `Schema.org` JSON-LD eylemleri) ve otonom akış engelleyicileri (modal duvarları, kapalı iframe'ler).

### 2. Canlı Agent Vision (AX X-Ray) Katmanı, Side Panel UI & v2.3 Raporlama
- **Canlı Sayfa X-Ray Katmanı (`extension/content/overlay-manager.js`):** `requestAnimationFrame` batch'li yeşil Set-of-Marks (`@e1`), mor kör noktalar (`BLIND`), kırmızı taralı hayalet katman çakışmaları (`OCCLUDED`) ve filtreli HUD eklendi.
- **Side Panel & Raporlar (`synthux-scanner.js`, `synthux-report.js`, `analyzer.js`, `report-generator.js`, `pdf-export.js`, `business-context.js`):**
  - Scan sekmesine 1 saniyelik **`Instant AX`** butonu, Report sekmesine **`AX Score`** KPI kartı, **`Agent X-Ray`** canlı anahtarı, 6 metrik kırılım kartı ve kopyalanabilir **`AXTree Agent Snapshot`** önizlemesi eklendi.
  - Markdown, Vektörel PDF, Öncesi/Sonrası Rapor Farkı (`Compare`) ve `Fix Prompt` çıktılarına tam AX puan kartı entegre edildi.

### 3. 17 Araçlı MCP Sunucusu (`synthux-mcp@2.3.1`) & Ajan Uyumlu `synthux.app` (`website/`)
- **Yeni MCP Aracı & Aksiyonlar (`mcp/server.js`, `extension/core/mcp-bridge.js`):** `synthux_run_ax_audit` (Eklenti Köprüsü, Doğrudan CDP `cdpUrl` ve Bağımsız Motor) ve `synthux_visual_overlay` (`ax_xray` / `clear_ax_xray`) eklendi; 21 senaryolu `npm run test:mcp` paketi `21/21` doğrulandı.
- **Ajan Uyumlu Website (`website/`):** `synthux.app` üzerinde `navigator.modelContext` (W3C WebMCP) ile 4 çağrılabilir istemci aracı (`get_synthux_install_config`, `list_ax_engineering_metrics`, `recommend_rule_pack`, `set_page_preferences`) kaydedildi; tüm sayfalara `<main id="main-content">`, `.skip-link`, `<link rel="llms-txt">`, `<link rel="ai-catalog">`, otomatik dekoratif SVG `aria-hidden` temizliği ve 6 dilde `v2.3` AX dokümantasyonu eklendi (`A+` AX skoru doğrulandı).

### 4. Solutions SEO Açılış Sayfası, LLM / AI-Search (GEO) Dosyaları & Google Search Console
- **8. Solutions SEO Açılış Sayfası (`website/solutions/agent-experience-ax-audit.html` & `website/assets/solutions/agent-experience-ax.svg`):**
  - Otonom tarayıcı ajanları (`Claude Computer Use`, `OpenAI Operator`, `Playwright MCP`, `Browser-Use`, `WebMCP`, `AXTree token cost`) aramaları ve AI yanıt atıfları için özel açılış sayfası (`https://synthux.app/solutions/agent-experience-ax-audit`) oluşturuldu.
  - `@graph` JSON-LD (`TechArticle`, `SoftwareApplication`, `BreadcrumbList`), 6 dil (`en`, `tr`, `de`, `zh`, `fr`, `it`) `website/i18n.js` çevirileri, ana sayfa `#solutions` 8'li kart ızgarası ve diğer 7 çözüm sayfasının tamamında (`navbar` + `#other-solutions`) karşılıklı iç linkleme tamamlandı.
- **Makine Tarafından Okunabilir LLM & Ajan Keşif Katmanı (`website/` & `firebase.json`):**
  - `website/llms.txt` (özet indeks), `website/llms-full.txt` (tek istekte tam teknik ürün/AX/MCP referansı), `website/SKILL.md` (dış kodlama ajanları için açık kurulum/kullanım becerisi) ve `website/ai-catalog.json` (`firebase.json` rewrite ile `https://synthux.app/.well-known/ai-catalog.json` üzerinden servis edilir) yayına alındı.
- **XML Sitemap & Google Search Console (`website/sitemap.xml`):**
  - 13 kanonik temiz URL (`cleanUrls: true`) içeren `sitemap.xml` Firebase Hosting (`synthux-app` -> `https://synthux.app`) üzerine deploy edildi ve Google Search Console (`sc-domain:synthux.app`) üzerinden gönderilerek `Başarılı` (`13` keşfedilen sayfa) durumu doğrulandı.

### 5. GitHub & npm Vitrinleri, Chrome Web Store Gönderimi ve Kalıcı Yayın Otomasyonu
- **GitHub Vitrini & Release (`README.md`, `CHANGELOG.md`, `v2.3.0` Tag):** Ana `README.md` dosyasına müstakil 6 metrikli AX tablosu, Agent Vision X-Ray, 3 MCP değerlendirme modu, güncel mimari ağaç ve `v2.3.0 / v2.3.1 (Current)` Roadmap eklendi; GitHub repo `About` açıklaması, `https://synthux.app` bağlantısı ve 12 konu etiketi güncellendi; `synthux-v2.3.0.zip` ekli `v2.3.0` GitHub Release yayınlandı.
- **npm Vitrini (`mcp/README.md`, `synthux-mcp@2.3.1`):** npm paket vitrin sayfasının üst katmanına v2.3 AX 6-Metrik tablosu, Direct CDP kullanımı ve hazır MCP çağrı örnekleri eklenerek `synthux-mcp@2.3.1` npm kayıt defterinde yayınlandı.
- **Chrome Web Store (`cgldigellmojaejmnhjhpbfccncbmnhm`):** `synthux-v2.3.0.zip` paketi yüklendi, İngilizce (`en`) ve Türkçe (`tr`) mağaza açıklamaları güncellendi ve otomatik yayınlama açık olarak incelemeye gönderildi (`İncelenmeyi bekliyor`).
- **Kalıcı 6 Yüzeyli Yayın & SEO Kuralı (`AGENTS.md`, `.agents/product-marketing.md`, `.agents/skills/synthux-release-seo/SKILL.md`):** Gelecekteki her özellik sürümünde Uzantı, GitHub, npm, Solutions SEO, LLM dosyaları ve Sitemap/Search Console adımlarının hatırlatmaya gerek kalmadan otomatik yürütülmesi için proje kuralları ve global SEO/AI-SEO becerileri (`ai-seo`, `schema`, `site-architecture`, `programmatic-seo`) tanımlandı.

---

## 9 Aralık 2026 — Website (`synthux.app`) Hero MCP Quick-Start Kopyalama Modülü & `v2.2` MCP Çözüm Sayfası Güncellemesi

### 1. Ana Sayfa Hero MCP Quick-Start Modülü (`website/index.html`, `website/style.css`, `website/script.js`, `website/i18n.js`)
- **4 Sekmeli Panoya Kopyalama (`Copy-to-Clipboard`) Barı:**
  - Ana sayfa Hero alanındaki birincil CTA butonlarının (`Add to Chrome`, `View on GitHub`) hemen altına geliştiricilerin AI kodlama ajanlarıyla anında başlayabilmesini sağlayan kompakt terminal modülü eklendi:
    1. **`CLI / npx`:** `npx -y synthux-mcp`
    2. **`Claude Code`:** `claude mcp add synthux -- npx -y synthux-mcp`
    3. **`Antigravity / Cursor JSON`:** Girintili (`pretty-printed`) `mcpServers` JSON yapılandırmasını tek tıkla panoya kopyalar
    4. **`First Prompt` (`İlk Komut`):** Seçili dile göre (`en`, `tr`, `de`, `zh`, `fr`, `it`) aktif Chrome sekmesini `synthux-mcp` ile denetleyip düzeltme başlatan hazır ajan istemini kopyalar
  - Klavye ok tuşları (`ArrowLeft` / `ArrowRight` / `Home` / `End`), `hidden="until-found"` sekme panelleri, Invoker Commands (`command="--copy"`) + `navigator.clipboard` fallback ve ekran okuyucu canlı durum (`role="status"`) desteğiyle **Light / Dark** temaya tam uyumlu hale getirildi (`?v=2.2.6`).

### 2. MCP Çözüm Sayfası `v2.2 · 16 Tools` Hizalaması (`website/solutions/mcp-agentic-ux-audit.html`, `website/assets/solutions/mcp-agentic-ux.svg`)
- Tüm rozetler, metrik kartları, 6 dil çevirisi, araç referansları (`synthux_open_url`, `synthux_scan_page`, `synthux_run_wcag_audit`, `synthux_visual_overlay`, `synthux_manage_business_context`, `synthux_manage_flows`) ve mimari SVG diyagramı **`v2.2.0 · 16 Tools`** olarak güncellendi.
- `Quick Setup` yapılandırma kartı Light/Dark tema değişkenlerine taşındı; `mcp_config.json` kod bloğuna ve `claude mcp add synthux -- npx -y synthux-mcp` satırına tek tık **Copy / Kopyala** butonları eklendi.
- `website/sitemap.xml` güncellenerek Firebase Hosting (`synthux-app` / `https://synthux.app`) üzerine yayınlandı.

---

## 6 Aralık 2026 — DEV.to Resmi Organizasyon & Lansman Yayını ve GitHub Security / CodeQL v4 Modernizasyonu

### 1. DEV.to Resmi Organizasyon Kurulumu ve `#showdev` Lansmanı
- **Resmi Organizasyon Profili (`https://dev.to/synthux`):**
  - `synthux` kullanıcı adıyla resmi DEV Community organizasyonu oluşturuldu; marka renkleri (`#007eff` / `#09090b`), `512×512` organizasyon logosu, ürün özeti, `https://synthux.app` bağlantısı ve `synthuxapp` GitHub entegrasyonu tanımlandı.
- **`#showdev` Lansman Makalesi:**
  - `1000×420` özel kapak görseli, etkileşimli GitHub repo kartı (`{% github synthuxapp/synthux %}`), 65 saniyelik YouTube demo videosu (`{% youtube 1ZQ6gCrClHo %}`) ve `synthux-mcp` kurulum rehberiyle `#showdev #webdev #ai #opensource` etiketleri altında yayınlandı:
  - Canlı URL: `https://dev.to/synthux/open-sourcing-synthux-ai-ux-wcag-22-audits-in-chrome-local-ai-16-tool-mcp-server-1hci`

### 2. GitHub Actions Güvenlik İş Akışlarının Yenilenmesi (`.github/workflows/`)
- **Pasif İş Akışlarının Aktifleştirilmesi & PR Temizliği:**
  - 60+ günlük hareketsizlik nedeniyle `disabled_inactivity` durumuna düşen `CodeQL Analysis` ve `OpenSSF Scorecard` workflow'ları yeniden aktif edildi; güncellemelerle geçersiz kalan 5 eski GitHub Actions Dependabot PR'ı (`#3, #14, #20, #21, #22`) kapatıldı.
- **Workflow Sürüm Yükseltmeleri (Commit `2972c08`):**
  - `.github/workflows/codeql.yml`: Aralık 2026'da kullanımdan kalkan `@v3` yerine **`github/codeql-action@v4`** sürümüne yükseltildi; `build-mode: none`, manuel tetikleme (`workflow_dispatch`) ve derlenmiş bundle çıktıları için `paths-ignore` (`extension/sidepanel/app.js`, `extension/sidepanel/chunks/**`, `extension/flow/pdf-export.bundled.js`, `mcp/dist/**`) eklendi.
  - `.github/workflows/scorecard.yml`: OpenSSF `publish_results: true` tag doğrulama uyumluluğu korunarak `github/codeql-action/upload-sarif@v4` sürümüne yükseltildi (`Maintained` uyarısı yeni taramayla otomatik kapandı).
  - `.github/workflows/ci.yml`: EOL olan Node 20 yerine **Node 22 LTS**'e geçirildi ve `actions/checkout` `persist-credentials: false` ile sertleştirildi.

### 3. CodeQL Statik Analiz Uyarılarının Sıfırlanması (`0` Açık Uyarı — Commit `655aa40`, `fbb5dc4`)
- `extension/background/service-worker.js` & `mcp/server.js`: Oturum ve komut kimliklerinde `Math.random()` yerine `crypto.randomUUID()` kullanılarak `js/insecure-randomness` uyarısı giderildi.
- `extension/core/providers.js`: Ollama `/api/show` yetenek kontrolüne yerel host izin listesi (`localhost`, `127.0.0.1`, `[::1]`), protokol (`http:` / `https:`) ve port doğrulaması eklenerek `js/request-forgery` uyarısı kapatıldı.
- `extension/core/heuristics.js` & `extension/core/business-context.js`: Geri-izleme (ReDoS) üretebilen regex ifadeleri doğrusal zamanlı (`O(n)`) yardımcılarla (`toSafeSlug`, `stripThinkBlocks`, `extractJsonArrayBlock`) değiştirildi ve `positives` alanındaki `strippedText` tutarsızlığı düzeltildi (`js/polynomial-redos` kapatıldı).
- `extension/core/mcp-bridge.js`: Sekme yükleme beklemesindeki `timeoutMs` değeri `1000–120000 ms` aralığına sınırlandırılarak `js/resource-exhaustion` uyarısı kapatıldı.
- `extension/core/report-generator.js`: Markdown tablo hücrelerinde `|` kaçışından önce `\` kaçışı eklenerek `js/incomplete-sanitization` uyarıları kapatıldı.
- `extension/core/providers.js` & `extension/core/flow-manager.js`: Konsol log çağrılarından dinamik kullanıcı/model dizgileri çıkarılarak `js/tainted-format-string` ve `js/log-injection` uyarıları kapatıldı; `npm run build` ve 18 maddelik `npm run test:mcp` paketiyle doğrulandı.

---

## 25 Kasım 2026 — Website (`synthux.app`) Google Search Console `VideoObject` Yapılandırılmış Veri Düzeltmesi

- **`VideoObject` JSON-LD Güncellemesi (`website/index.html`):**
  - Google Search Console'da tespit edilen *"uploadDate için geçersiz datetime değeri"* ve *"uploadDate datetime özelliğinde zaman dilimi eksik"* uyarılarını gidermek için `uploadDate` alanı saat ve saat dilimi ofseti dahil tam ISO 8601 formatına (`"2026-11-23T21:15:00+03:00"`) güncellendi.
  - Doğrudan medya dosyası olmayan HTML izleme sayfası (`contentUrl`) kaldırılarak Google Search Central standardına uygun `embedUrl` (`https://www.youtube.com/embed/1ZQ6gCrClHo`) ve çoklu `thumbnailUrl` dizisi kullanıldı.
- **Sitemap & Yayın (`website/sitemap.xml`):**
  - Ana sayfa (`https://synthux.app/`) `<lastmod>` tarihi `2026-11-25` olarak güncellendi ve Firebase Hosting (`synthux-app`) üzerine yayınlandı.

---

## 23 Kasım 2026 — Website (`synthux.app`) Tanıtım Videosu & YouTube Kanal Entegrasyonu

### 1. "See It in Action" Alanının Privacy-First Video Oynatıcıya Dönüştürülmesi
- **Statik Görselin Kaldırılması (`website/assets/screenshot.png`):**
  - Ana sayfadaki `#screenshot` bölümünde yer alan 324 KB statik ekran görüntüsü kaldırıldı.
  - Yerine 16:9 yerel kapak görselleri (`website/assets/promo-poster.webp` — 51 KB, `website/assets/promo-poster.jpg` — 81 KB fallback) eklendi (`<picture>`, `width="1280" height="720"`, `loading="lazy"`, `fetchpriority="low"`).
- **Lite YouTube Facade (`website/index.html`, `website/style.css`, `website/script.js`):**
  - İlk sayfa yüklemesinde 3. parti YouTube script'i ve çerez yüklemeyen tıklamayla açılan (click-to-load) gizlilik odaklı oynatıcı eklendi.
  - Kullanıcı oynat butonuna (`<button type="button" class="video-facade">`) tıkladığında `https://www.youtube-nocookie.com/embed/1ZQ6gCrClHo?autoplay=1&rel=0&origin=...` iframe'i `referrerpolicy="strict-origin-when-cross-origin"` ile yüklenir; yerel `file://` önizlemesinde Hata 153'ü önlemek için YouTube bağlantısı yeni sekmede açılır.
  - Oynatıcı altına YouTube eğitim serisi bağlantısı (`https://www.youtube.com/@synthuxapp`) ve klavye/erişilebilirlik (`:focus-visible`, `prefers-reduced-motion`, `<noscript>` fallback) desteği eklendi.

### 2. Çoklu Dil (`i18n.js`), Footer & SEO Güncellemeleri
- **6 Dilli Çeviri (`website/i18n.js`):** `screenshotSubtitle`, `videoWatchTour`, `videoChannelCta` ve `footerYoutube` anahtarları `en`, `tr`, `de`, `zh`, `fr`, `it` dillerinde güncellendi.
- **Footer & SEO (`website/index.html`):** Footer `Community` sütununa resmi YouTube kanalı (`https://www.youtube.com/@synthuxapp`) eklendi, `<head>` bölümüne `VideoObject` JSON-LD yapılandırılmış verisi eklendi ve önbellek yenileme sürümleri güncellendi (`style.css?v=2.2.4`, `i18n.js?v=2.2.4`, `script.js?v=2.2.5`).
- **Yayın:** Firebase Hosting (`synthux-app` / `https://synthux.app`) güncellendi.

---

## 20 Kasım 2026 — v2.2.0 Sürümü (Firma/Hedef & Özel Departman Bağlamı, Flow Builder 2.0, Öncesi/Sonrası Rapor Farkı ve 16 Araçlı MCP Eşliği)

### 1. Firma, Ürün Hedefi, Olmazsa Olmazlar (`Must-Haves`) ve Özel Departman Motoru
- **Merkezi İş Bağlamı Modülü (`extension/core/business-context.js`):**
  - Kullanıcıların web sayfalarını ve çok sayfalı akışları ister bağımsız UX/WCAG kurallarıyla, ister firma ve ürün hedefleriyle birlikte değerlendirebilmesini sağlayan **isteğe bağlı (opt-in)** bağlam motoru geliştirildi.
  - **Desteklenen Veri Alanları:** Firma/Marka Adı (`companyName`), Ürün/Proje (`productName`), Sektör (`industry`), Birincil Dönüşüm Hedefi (`primaryGoal`), Değer Önerisi (`valueProposition`), Hedef Kitle (`targetAudience`), **Olmazsa Olmazlar (`mustHaves`)** ve **Pazarlama / Kullanım Metrikleri (`metrics`)**.
  - **5 Yerleşik + Kullanıcı Tanımlı Özel Departmanlar (`+ Add Department`):**
    - Yerleşik departman lensleri: `Product & UX Design` (`product-ux`), `Marketing & Growth (CRO)` (`marketing-cro`), `Sales & Revenue` (`sales-revenue`), `Legal, Privacy & Compliance` (`legal-compliance`), `Engineering & Frontend QA` (`engineering-qa`).
    - Kullanıcıların kendi özel departmanlarını ve denetim kriterlerini (`upsertCustomDepartment`, `deleteCustomDepartment`) ekleyip silebilmesi sağlandı.
  - **Uyumluluk ve Darboğaz Raporlaması (`extension/core/analyzer.js`, `extension/core/report-generator.js`, `extension/core/pdf-export.js`):**
    - Her bir *Must-Have* maddesi için sayfada/akışta **`PASS` / `PARTIAL` / `MISSING`** doğrulama tablosu, metrik darboğaz teşhisi (`metricInsights`) ve departman bazlı puanlama (`departmentFindings`) hem Side Panel arayüzüne hem de Markdown ve vektörel PDF raporlarına eklendi.

---

### 2. Chrome Extension Side Panel Arayüz Yenilemesi ve Yeni Denetim Araçları
- **SVG İkonografi ve Hizalama Standartları (`src/sidepanel/app.js`, `src/sidepanel/components/*`, `extension/core/providers.js`):**
  - Tüm sekmelerdeki ve açılır kutulardaki (`Provider`, `Business Context`, `Report`, `History`, `Settings`) emojiler kaldırılarak yerlerine çizgisel monokrom SVG ikonlar yerleştirildi.
  - `Report` alt aksiyon çubuğundaki 4 buton (`Copy MD`, `Fix Prompt`, `.MD`, `PDF`) 4 eşit sütunlu (`grid-template-columns: repeat(4, 1fr)`), sabit `34px` yükseklikte ve tek satır (`white-space: nowrap`) olarak hizalandı.
  - `Settings > Workspace Backup` kartındaki `Export Backup` ve `Import Backup` butonları `.backup-actions` (`1fr 1fr` grid, `margin: 0`, `height: 34px`) ile eşitlendi.
- **Scan Sekmesi (`src/sidepanel/components/synthux-scanner.js`):**
  - **`Instant WCAG` (1 Saniye Modu):** Yapay zeka yanıtı beklemeden 1 saniyede deterministik `axe-core` WCAG 2.2 AA ve DOM erişilebilirlik raporu üreten `wcag-only` analiz modu eklendi.
  - **`Business & Goal Context` Kartı:** Çoklu firma profili seçici/düzenleyici, Must-Haves, metrikler ve özel departman ekleme arayüzü eklendi.
  - **`Flow Builder` Başlatıcı Kartı:** Sol SVG ikon kutusu, ortada başlık + alt açıklama ve sağda yön oku bulunan tek satır kırılmasız kart düzenine geçirildi.
- **Report ve History Sekmeleri (`src/sidepanel/components/synthux-report.js`):**
  - **4'lü KPI Şeridi:** `UX Score`, `WCAG 2.2`, `Goal Fit` ve `Quick Wins`.
  - **İnteraktif 2×2 Öncelik Matrisi + Sorun Arama:** Matris hücrelerine (`Quick Wins`, `Major Projects`, `Fill-Ins`, `Backlog`) tıklayarak sorun filtreleme, metin/selektör arama kutusu ve `Expand All / Collapse` kontrolü eklendi.
  - **`Fix Prompt` (AI Kodlama Ajanı İstemi):** `generateAiFixPrompt()` ile rapordaki öncelikli UX, WCAG ve eksik Must-Have bulgularını AI kodlama ajanlarına doğrudan yapıştırılabilir mühendislik istemi olarak kopyalama özelliği eklendi.
  - **`Compare (Diff)` — Öncesi / Sonrası Rapor Karşılaştırma:** `compareReports()` motoru ile geçmişteki herhangi iki raporu seçerek skor değişimini (`overallScoreDelta`), çözülen sorunları (`resolvedIssues`) ve yeni oluşan sorunları (`newIssues`) karşılaştırma ve Markdown olarak kopyalama özelliği eklendi.
- **Settings Sekmesi (`src/sidepanel/components/synthux-settings.js`):**
  - **`Export / Import Workspace (.json)`:** Özel personaları, kural paketlerini, firma/departman profillerini, kayıtlı akışları ve rapor geçmişini (API anahtarları hariç) tek JSON dosyasıyla yedekleme ve geri yükleme özelliği eklendi.

---

### 3. Flow Builder 2.0 Penceresi Yeniden Tasarımı (`extension/flow/`)
- **Segmentli SVG İkon Araç Çubuğu (`extension/flow/index.html`, `extension/flow/style.css`):**
  - Üst bardaki yazılı buton kalabalığı kaldırıldı: `Add Page`, `Pin Tab` ve `Analyze Flow` ana aksiyonları dışında kalan tüm araçlar (`Open Tabs`, `Add Sticky Note`, `Auto-Layout`, `Clear Canvas`, `Save Flow`, `Saved Flows`, `Export JSON`, `Import JSON`, `Zoom/Fit`) gruplanmış (`tb-icon-group`) `28x28` SVG ikon butonlarına dönüştürüldü.
  - Alt konfigürasyon çubuğuna (`flow-config-bar`) Kural Paketi seçici, Persona çipleri ve tema uyumlu özel anahtarlı (`flow-biz-switch`) `Goal Context` seçici eklendi.
- **Akıllı Tuval ve Denetçi Özellikleri (`extension/flow/flow-canvas.js`, `extension/flow/flow-toolbar.js`, `extension/flow/flow-results-panel.js`, `extension/core/flow-manager.js`):**
  - Yeni eklenen adımların üst üste binmesini önleyen otomatik `+270px` yatay yerleşim, `Auto-Layout` hizalama ve `S1, S2...` adım numaralandırması eklendi.
  - **Açık Tarayıcı Sekmeleri Seçicisi (`Open Tabs`):** Chrome'da açık olan birden fazla sekmeyi seçip tek tıkla birbirine bağlı akış adımlarına dönüştürme modalı eklendi.
  - **Adım ve Geçiş Denetçisi (`Step & Transition Inspector`):** Her adım için beklenen hedef (`stepGoal`) ve terk oranı (`dropOffMetric`), her bağlantı oku için geçiş tetikleyicisi (`label`) tanımlama paneli eklendi.
  - **4 Sekmeli Sonuç Çekmecesi:** `Overview`, `Steps`, `Links` ve `Goals` sekmeleri + Flow JSON dışa/içe aktarma ve analiz durdurma (`Cancel`) desteği eklendi.

---

### 4. %100 MCP ↔ Kullanıcı Eşliği (16 MCP Aracı — `synthux-mcp@2.2.0`)
- **Yeni ve Güncellenen MCP Araçları (`mcp/server.js`, `extension/core/mcp-bridge.js`, `mcp/test-suite.js`):**
  1. `synthux_manage_business_context`: Firma/hedef profillerini okuma/kaydetme/silme, özel departman ekleme/silme (`add_department`, `delete_department`) ve bağlı AI ajanının kullanıcıya bağlam soruları yöneltmesini sağlayan `action: "discover_questions"` desteği.
  2. `synthux_manage_flows`: Canlı Flow Builder tuvalini iki yönlü okuma ve düzenleme (`get_canvas`, `add_node`, `update_node`, `remove_node`, `add_connector`, `add_note`, `auto_layout`, `clear_canvas`, `save_flow`, `load_flow`, `list_saved`, `submit_external_flow`).
  3. `synthux_get_reports`: Öncesi/Sonrası rapor karşılaştırma (`action: "compare"`), AI düzeltme istemi üretme (`action: "fix_prompt"`), Flow raporlarını okuma (`flows`, `flow_by_id`) ve çalışma alanı yedekleme (`export_workspace`, `import_workspace`).
- **Website (`synthux.app`) Özellik Kartlarının Sadeleştirilmesi (`website/index.html`, `website/style.css`, `website/i18n.js`, `firebase.json`):**
  - Ana sayfadaki `#features` bölümü 6 dilde (`en`, `tr`, `de`, `zh`, `fr`, `it`) 3x2 (6 temel kart) yapısına indirgendi; kartlardaki versiyon etiketleri kaldırıldı, başlıklar tek satıra ve açıklamalar 2 satırlık net metinlere sadeleştirildi.
  - `firebase.json` içindeki `.js` ve `.css` önbellek başlığı `public, max-age=0, must-revalidate` olarak güncellendi (`?v=2.2.3`).
- **Yayınlanan Paketler (`v2.2.0`):**
  - **npm Paketi:** `synthux-mcp@2.2.0` (`https://www.npmjs.com/package/synthux-mcp`)
  - **Chrome Web Store Paketi:** `synthux-v2.2.0.zip` (ana dizinde hazır)
  - **GitHub:** `main` dalına push edildi
  - **Firebase Hosting:** `https://synthux.app`

---

## 📅 9 Kasım 2026 — v2.1.1 Sürümü (Apple Intelligence macOS FoundationModels, Chrome Built-in AI & Website UX/SEO Yenilemesi)

### 1.  Apple Intelligence (`FoundationModels.framework` — macOS 26 / 27) Entegrasyonu
- **Native Swift Köprüsü (`mcp/apple-fm-bridge.swift`, `mcp/dist/apple-fm-bridge.swift`):**
  - macOS 26 ve macOS 27 (Apple Silicon Neural Engine) üzerindeki yerleşik `FoundationModels` çatısını (`SystemLanguageModel.default`, `LanguageModelSession`, `GenerationOptions` ve macOS 27'deki `PrivateCloudComputeLanguageModel`) doğrudan çağıran bağımsız Swift CLI köprüsü geliştirildi.
  - Desteklenen yerleşik modeller:
    1. `apple-on-device` — Apple Intelligence On-Device (`AFM 3 Core`, %100 cihaz içi, sıfır veri çıkışı)
    2. `apple-pcc` — Apple Private Cloud Compute (macOS 27.0+)
    3. `apple-content-tagging` — Apple Intelligence Content Tagging (`SystemLanguageModel(useCase: .contentTagging)`)
- **MCP Sunucusu Yerel HTTP Köprüsü (`mcp/server.js`):**
  - `http://127.0.0.1:17483` üzerinde çalışan `synthux-mcp` sunucusuna ilk çağrıda `apple-fm-bridge.swift` dosyasını otomatik derleyip `/tmp/synthux-apple-fm-cache/synthux-apple-fm` olarak önbelleğe alan `ensureAppleFmBinary()` mekanizması eklendi.
  - **Yeni Endpoint'ler:** `GET /apple-fm/status` ve `POST /apple-fm/generate`.
  - **Geriye Dönük Uyumluluk:** Mevcut `v2.1.0` eklentilerinin dahi doğrudan çalışabilmesi için `127.0.0.1:17483` üzerinde **Ollama uyumlu** (`/api/tags`, `/api/version`, `/api/show`, `/api/generate`) ve **OpenAI uyumlu** (`/v1/models`, `/v1/chat/completions`) endpoint'ler eklendi.

---

### 2. 🌐 Chrome Built-in AI (`window.LanguageModel` — Gemini Nano Prompt API) Entegrasyonu
- **Tarayıcı İçi Doğrudan Sağlayıcı (`extension/core/providers.js`, `extension/core/ai-client.js`, `extension/core/cost-calculator.js`):**
  - Chrome 138+ içindeki `globalThis.LanguageModel` (ve geriye dönük `globalThis.ai.languageModel`) Prompt API'sini kullanan `chromeai` sağlayıcısı eklendi; hiçbir harici sunucuya veya API anahtarına ihtiyaç duymadan doğrudan tarayıcı içinde UX denetimi çalıştırır.
  - Yerleşik modellerin (`apple` ve `chromeai`) context penceresi sınırlarını aşmamak için `checkVisionSupport` fonksiyonunda base64 ekran görüntüsü gönderimi otomatik devre dışı bırakıldı.
- **Sidepanel Ayarlar Arayüzü (`src/sidepanel/components/synthux-settings.js`):**
  - Sağlayıcı seçimine ** Apple Intelligence (macOS)** ve **🌐 Chrome Built-in AI** eklendi (`Free — On-Device`), tek tıkla bağlantı testi ve adım adım kurulum rehberleri eklendi.

---

### 3. Website (`synthux.app`) Görsel, Navigasyon, Karşılaştırma ve 6-Dil SEO Güncellemeleri
- **7 Çözüm Sayfası Hero Görsellerinin Yenilenmesi (`website/assets/solutions/*.svg`):**
  - Tüm çözüm sayfalarındaki hero SVG görselleri `520×320` native boyutta, yüksek kontrastlı (`13px–20px` okunaklı tipografi) ve minimal 2 kartlı düzende yeniden tasarlandı; `firebase.json` önbellek başlıkları (`max-age=3600, must-revalidate`) ve `?v=2.1.3` sorgusu ile tarayıcı önbelleği yenilendi.
- **Navigasyon Menüsü Hover İyileştirmesi (`website/style.css`, `website/script.js`):**
  - Solutions açılır menüsündeki görünmez hover köprüsü (`::before`) genişletildi ve fare geçişlerinde menünün aniden kapanmasını önleyen `180ms` gecikmeli `mouseenter`/`mouseleave` hover-intent mekanizması eklendi.
- **3 Sütunlu Karşılaştırma Tablosu (`Local AI` vs `Cloud API (BYOK)` vs `MCP Agent`):**
  - Ana sayfadaki karşılaştırma tablosu gerçekçi 2026 süreleri ve yeni **MCP Agent (`v2.1` Single-pass)** sütunu ile 6 dilde güncellendi.
- **6 Dil (`en`, `tr`, `de`, `zh`, `fr`, `it`), `llms.txt`, `sitemap.xml` ve `Schema.org`:**
  - 7 çözüm sayfasının tamamında 6 dil çevirileri tamamlandı; `website/llms.txt`, `website/sitemap.xml` ve JSON-LD `SoftwareApplication` / `FAQPage` şemaları `v2.1.1` sürümüyle senkronize edildi.
- **Yayınlanan Paketler (`v2.1.1`):**
  - **npm Paketi:** `synthux-mcp@2.1.1` (`https://www.npmjs.com/package/synthux-mcp`)
  - **Chrome Web Store Paketi:** `synthux-extension-v2.1.1.zip` (ana dizinde hazır)
  - **GitHub Release:** `https://github.com/synthuxapp/synthux/releases/tag/v2.1.1`
  - **Firebase Hosting:** `https://synthux.app`

---

## 📅 9 Kasım 2026 — v2.1.0 Sürümü (MCP Server & Chrome Extension Agent Bridge)

### 1. Model Context Protocol (MCP) Sunucusu (`mcp/` — `synthux-mcp@2.1.0`)
- **Çift Aktarım Katmanı (Stdio + Streamable HTTP) (`mcp/server.js`, `mcp/dist/cli.js`):**
  - Sıfır harici bağımlılıklı, JSON-RPC 2.0 uyumlu MCP sunucusu oluşturuldu.
  - **Stdio (`npx -y synthux-mcp`):** Google Antigravity (Gemini 4 Argon), Claude Desktop, Claude Code, Cursor ve Windsurf gibi masaüstü ajanlarla doğrudan `stdin`/`stdout` üzerinden haberleşir.
  - **Streamable HTTP (`http://127.0.0.1:17483/mcp`):** Yerel LLM sunucuları ve HTTP tabanlı MCP istemcileri için yerel endpoint sağlar.
  - **Çoklu Süreç Uyumluluğu (Multi-Instance Coexistence):** `17483` portu başka bir `synthux-mcp` süreci tarafından dinleniyorsa, yeni başlatılan `stdio` süreçleri hata vermek yerine araç çağrılarını mevcut yerel köprüye (`http://127.0.0.1:17483/mcp`) şeffaf biçimde yönlendirir.
- **14 MCP Aracı (Tool) ve 4 Kaynak (Resource):**
  - Tarayıcı ve sekme yönetimi: `get_extension_status`, `list_browser_tabs`, `open_and_audit_url`
  - Canlı sayfa tarama ve erişilebilirlik: `scan_page_ux_context`, `run_wcag_audit`
  - UX ve Heuristik denetim: `run_ux_audit` (`quick`, `deep`, `custom` modları, Sektörel Kural Paketleri ve Sentetik Personalar)
  - **Agent-Brain Modu (Ekstra API Anahtarsız Değerlendirme):** `prepare_external_audit` ve `submit_external_audit` araçlarıyla masaüstü AI ajanının (Antigravity / Gemini 4 Argon, Claude, Cursor, Codex) canlı DOM + WCAG + ekran görüntüsü verisini kendi LLM beyniyle değerlendirip ürettiği v2.0 raporunu Chrome Yan Paneline senkronize etmesi sağlandı.
  - Çok sayfalı akış ve canlı görsel katmanlar: `start_flow_analysis`, `toggle_heatmap`, `highlight_issue`, `capture_annotated_screenshot`
  - Yapılandırma ve geçmiş: `manage_rule_packs`, `manage_personas`, `configure_ai_provider`, `get_report_history`
- **Bağımsız npm Paketi (`mcp/package.json`, `esbuild.config.js`):**
  - `npm run build` sırasında `mcp/server.js` ve çekirdek modüller `mcp/dist/cli.js` olarak paketlenir, `extension/rules/*.json` kural paketleri `mcp/rules/` altına kopyalanır ve npm üzerinde `synthux-mcp@2.1.0` olarak yayınlanır.

---

### 2. Chrome Eklentisi MV3 WebSocket Köprüsü ve Uygulama İçi Ayarlar
- **MV3 Service Worker Köprüsü (`extension/core/mcp-bridge.js`, `extension/background/service-worker.js`):**
  - `ws://127.0.0.1:17483/ws` üzerinden yerel MCP sunucusuna otomatik bağlanan, kopma durumunda yeniden bağlanan ve heartbeat destekleyen `MCPBridge` sınıfı eklendi.
  - Harici ajanların ürettiği raporları Chrome Yan Paneline ve `synthux_reports` geçmişine kaydeden `saveCompletedReport` entegrasyonu yapıldı.
- **Uygulama İçi MCP Ayar Kartı (`src/sidepanel/components/synthux-settings.js`, `src/sidepanel/app.js`):**
  - **Settings → MCP Agent Bridge** kartı: Köprü açma/kapatma anahtarı (`mcpEnabled`), canlı bağlantı rozeti (`Connected · 127.0.0.1:17483` / `Standby`), opsiyonel eşleştirme tokenı (`SYNTHUX_MCP_TOKEN`) alanı ve tek tıkla kopyalanabilir `mcp_config.json` / Streamable HTTP kurulum rehberi eklendi.
  - Yan panel üst barına canlı `Connected · MCP` / `MCP Agent Ready` rozeti eklendi.

---

### 3. Gizlilik, Güvenlik Sıkılaştırması ve Otomatik E2E Test Paketi
- **Loopback ve Origin CSRF Koruması (`SECURITY.md`, `PRIVACY.md`):**
  - Sunucu ve eklenti köprüsü yalnızca `127.0.0.1` / `localhost` adreslerinde çalışır (`isLoopbackWsUrl` koruması).
  - `isAllowedOrigin` güvenlik duvarı ile `http://` ve `https://` web sayfalarından gelebilecek tüm Cross-Site WebSocket Hijacking (CSWSH) ve CSRF istekleri `403 Forbidden` ile engellenir.
  - Tarayıcıdaki BYOK API anahtarları (`gemini`, `openai`, `claude`) MCP yanıtlarında tamamen maskelenir ve dışarı aktarılmaz.
- **Otomatik Test Paketi (`mcp/test-suite.js` — `npm run test:mcp`):**
  - 16 uçtan uca test senaryosu (JSON-RPC 2.0 protokolü, Streamable HTTP, Origin/URL güvenlik duvarları, Sektörel Kural Paketleri, özel JSON kural paketi, personalar, WCAG, Antigravity Agent-Brain değerlendirme döngüsü, canlı WebSocket eklenti köprüsü ve `stdio` alt süreç testi) eklendi.

---

### 4. Website (`synthux.app`), Yayınlama ve Dağıtım Bilgileri (`v2.1.0`)
- **7. SEO Çözüm Sayfası (`website/solutions/mcp-agentic-ux-audit.html` & `website/assets/solutions/mcp-agentic-ux.svg`):**
  - 6 dilde (`en`, `tr`, `de`, `zh`, `fr`, `it`) yeni çözüm sayfası, navigasyon menüsü, ana sayfa özellik kartı (`feature13`) ve `website/sitemap.xml` / `website/llms.txt` güncellemeleri yapıldı ve `synthux.app` (Firebase Hosting) üzerine deploy edildi.
- **Yayınlanan Paketler:**
  - **npm Paketi:** `synthux-mcp@2.1.0` (`https://www.npmjs.com/package/synthux-mcp` — `npx -y synthux-mcp`)
  - **Chrome Web Store Paketi:** `synthux-v2.1.0.zip` ve `v2.1.0-release-notes.md` (EN & TR mağaza metinleri)
  - **GitHub Release:** `https://github.com/synthuxapp/synthux/releases/tag/v2.1.0`
  - **Firebase Hosting:** `https://synthux-app.web.app` / `https://synthux.app` (`ufuk@ufukaydin.com`)

---

## 📅 2 Kasım 2026 — v2.0.0 Sürümü

### 1. Kod Analizi ve Hata Düzeltmeleri (Bug Fixes)
- **Annotated Screenshot Yatay Kaydırma (ScrollX) Hatası (`extension/core/screenshot.js`):**
  - Sayfa yatay kaydırıldığında (`window.scrollX > 0`) element koordinatlarından `scrollX` çıkarıldığı için işaretçilerin (marker) kaymasına neden olan hesaplama düzeltildi (`captureVisibleTab` yalnızca görünür viewport'u yakaladığı için `rect.left` doğrudan viewport'a göredir).
  - Sayfa kenarlarına yakın elementlerin numara rozetlerinin (badge) canvas dışına taşmasını önlemek için `Math.max` / `Math.min` sınırlandırması (clamping) eklendi.
- **Akıl Yürütme (Reasoning) Modelleri `<think>` Bloğu Temizliği (`extension/core/heuristics.js`, `extension/core/flow-manager.js`):**
  - `deepseek-r1`, `qwen3.8` ve `gemma4` gibi 2026 modellerinin JSON çıktısı öncesinde ürettiği `<think>...</think>` bloklarını otomatik temizleyen sanitizer eklendi.
- **Flow Builder Sayfa Önizleme Görseli (`extension/core/flow-manager.js`):**
  - Açık sekmelerden Flow tuvaline sayfa eklendiğinde `scannedInfo.screenshot` verisinin `thumbnail` alanına atanmaması nedeniyle oluşan boş önizleme sorunu giderildi.
- **Flow Builder Maliyet Özeti (Receipt Modal) (`extension/flow/flow-toolbar.js`):**
  - `providerLabel` haritasında eksik olan `claude: 'Claude'` tanımı eklendi.
- **Ollama CORS Hata Bildirimi (`src/sidepanel/app.js`):**
  - Arka plan mesajlarında `message.errorType` yerine `message.payload?.errorType === 'cors'` kontrolü düzeltilerek CORS hata rehberinin doğru tetiklenmesi sağlandı.
- **Sağ Tık Menüsü (Context Menu) İzin ve Kaydı (`extension/manifest.json`, `extension/background/service-worker.js`):**
  - `"contextMenus"` izni `manifest.json`'a eklendi ve `"Analyze in synthux Flow"` sağ tık menüsü `service-worker.js` içinde güvenli şekilde kayıt altına alındı.
- **Build & Chunk Temizliği (`esbuild.config.js`):**
  - Her derleme öncesinde `extension/sidepanel/chunks` klasöründeki eski hash'li chunk dosyalarının (`fs.rmSync`) otomatik silinmesi sağlandı.

---

### 2. 2026 Lokal LLM Güncellemeleri (Ollama)
- Varsayılan lokal model **`gemma4`** (`ollama pull gemma4`) olarak güncellendi (`analyzer.js`, `ai-client.js`, `service-worker.js`, `synthux-settings.js`).
- Ayarlar paneli, Onboarding rehberi, Website (6 dil) ve `README.md` üzerindeki model önerileri 2026 ailesine güncellendi:
  - **`gemma4`** (Varsayılan — Vision + UX Analizi)
  - **`gemma4:e4b`** (Hafif / Düşük RAM cihazlar için)
  - **`qwen3.8`** & **`qwen3.5`** (Güçlü yapılandırılmış JSON ve çok dilli analiz)
  - **`llama4:scout`** (Çok modlu / Multimodal vizyon analizi)
  - **`deepseek-r1`** (Derin akıl yürütme / Reasoning)

---

### 3. Sektörel Kural Paketleri ve Özel JSON Eklenti Ekosistemi (#12)
- **Yerleşik Kural Paketleri (`extension/rules/`):**
  1. `nielsen-10.json` — **Nielsen's 10 Heuristics** (Evrensel kullanılabilirlik)
  2. `ecommerce.json` — **E-Commerce & Checkout UX** (Sepet, ödeme adımları, fiyat/kargo şeffaflığı, üyesiz ödeme, ürün galerisi, filtreleme ve güven sinyalleri)
  3. `saas.json` — **SaaS & Dashboard UX** (Boş durumlar & onboarding, veri yoğunluğu, toplu işlemler & kısayollar, rol/yetki netliği, yıkıcı işlem korumaları)
  4. `fintech.json` — **Fintech & Banking UX** (Komisyon/kur şeffaflığı, işlem onayı ve geri alınamazlık uyarıları, oturum güvenliği, sayısal girdi formatlama)
- **Özel JSON Kural Paketi Yükleyici (`extension/core/heuristics.js`, `src/sidepanel/components/synthux-scanner.js`):**
  - Kullanıcıların kendi `.json` kural paketlerini doğrulamayla (`validateRulePack`) içe aktarabilmesi (`chrome.storage.local` altında `synthux_custom_rule_packs`), silebilmesi ve tek tıkla örnek JSON şablonu indirebilmesi sağlandı.

---

### 4. Gelişmiş Raporlama — Enhanced Reporting v2.0 (PDF & Markdown)
- **Markdown Raporları (`extension/core/report-generator.js`, `extension/flow/flow-results-panel.js`):**
  - Yönetici Özeti (Executive Summary) ve kural paketi rozeti
  - Heuristik Kırılım Tablosu (skor, durum, kritik/orta/düşük dağılımı)
  - Önceliklendirilmiş Aksiyon Planı (`P0 Immediate`, `P1 High Priority`, `P2 Backlog`)
  - Flow Builder çoklu sayfa raporlarında Sayfa Skor Karşılaştırma Matrisi
- **PDF Raporları (`extension/core/pdf-export.js`):**
  - Kapak ve özet kartında kullanılan Kural Paketi bilgisi
  - **Executive Summary & Prioritized Action Plan (P0 / P1 / P2)** tablosu
  - **Annotated Visual Audit** sayfası (numaralı sorun işaretçilerini içeren tam ekran görüntüsünün PDF'e gömülmesi)
  - Flow PDF raporlarında **Page Score Comparison Matrix** ve **Prioritized Flow Action Plan** bölümleri

---

### 5. Website SEO Çözüm & Persona Sayfaları ve Navigasyon Yenilemesi (`website/`)
- **SEO Odaklı 6 Çözüm & Persona Sayfası (`website/solutions/*.html`):**
  - Sitenin 6 dil desteğine (`en`, `tr`, `de`, `zh`, `fr`, `it`) ve koyu/açık tema sistemine tam uyumlu, emojisiz, kurumsal ve teknik mimari diyagramlı (`website/assets/solutions/*.svg` — 16:9 vektörel illüstrasyonlar) 6 ayrı SEO açılış sayfası oluşturuldu:
    1. `website/solutions/defense-air-gapped-ux.html` — **Savunma Sanayii, Askeri Sistemler (C4ISR) & Banka İntranetleri** (Air-Gapped, %100 Offline Ollama yerel AI UX denetimi)
    2. `website/solutions/fintech-banking-ux.html` — **Fintech, Dijital Bankacılık & Ödeme Sistemleri** (`fintech.json` kural paketi, komisyon/kur şeffaflığı, geri alınamaz işlem onayları)
    3. `website/solutions/ecommerce-ux-audit.html` — **E-Ticaret & Checkout Dönüşüm Optimizasyonu** (`ecommerce.json` kural paketi, sepet terk nedenleri, üyesiz ödeme sürtünmesi)
    4. `website/solutions/saas-dashboard-ux.html` — **SaaS, B2B Dashboard & Kurumsal Web Uygulamaları** (`saas.json` kural paketi, yüksek yoğunluklu tablolar, boş durum onboarding)
    5. `website/solutions/accessibility-wcag-audit.html` — **WCAG 2.2 AA Erişilebilirlik & Uyumluluk Denetimi** (`axe-core` + AI Ekran Okuyucu / Klavye Personası simülasyonu, EAA & Section 508)
    6. `website/solutions/user-flow-personas.html` — **Çok Sayfalı Kullanıcı Akışları (Flow Builder) & Sentetik Personalar** (`First-Time Visitor`, `Power User`, `Accessibility User` + 5 özel persona)
  - Ana sayfaya (`website/index.html`) `#solutions` minimal modülü ve hedef rol/persona hapları eklendi; `website/sitemap.xml` (7 URL) ve `website/llms.txt` güncellendi.
- **Masaüstü & Mobil Web Navigasyon UX/UI Yenilemesi (`website/style.css`, `website/script.js`, `website/index.html`):**
  - **Masaüstü (`>= 901px`):** 3 bölgeli üst bar (`.nav-brand` logo + `v2.0` rozeti, `.nav-center` ortalanmış hap menü ve 2 sütunlu simetrik `Solutions` hover/click mega dropdown menüsü, `.nav-actions` SVG ikonlu tema seçici, dil seçici, `GitHub` ve `Add to Chrome` CTA).
  - **Mobil Web (`<= 900px`):** Uzun dil çevirilerinde taşmayı önleyen hamburger/kapat butonu (`.nav-mobile-toggle`) ve `backdrop-filter` sabit kapsayıcı kısıtlamasını aşan tam ekran (`calc(100dvh - 57px)`) kaydırılabilir mobil çekmece menüsü (`.nav-mobile-drawer`).
- **Temizlik & Kırık Bağlantı Düzeltmeleri:**
  - Ana sayfa ve tüm çözüm detay sayfalarından `#support` (ETH / SOL cüzdan bağış) modülü kaldırıldı.
  - Footer `Resources` sütununda ve `llms.txt` içinde 404 döndüren `docs/getting-started.md` (`Documentation` ve `Getting Started`) linkleri kaldırıldı.

---

### 6. Yayınlama, Paketleme ve Dağıtım Bilgileri
- **Chrome Web Store Paketi:** `synthux-v2.0.0.zip` (55 dosya, `manifest.json` v2.0.0) ve `v2.0.0-release-notes.md` oluşturuldu.
- **Firebase Hosting:**
  - Proje ID: `synthux-app` (`https://synthux-app.web.app` / `https://synthux.app`)
  - Yetkili Hesap: `ufuk@ufukaydin.com`
  - Dağıtım Komutu: `npx --offline firebase-tools deploy --only hosting`
- **GitHub:**
  - Repo: `https://github.com/synthuxapp/synthux.git` (`main` branch, commit `315d109`)

