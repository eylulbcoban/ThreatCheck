# ThreatCheck - USOM & URLScan.io Threat Intelligence Dashboard

[English](#-english) | [Türkçe](#-türkçe)

---

## 🇹🇷 Türkçe

**ThreatCheck**, USOM (Ulusal Siber Olaylara Müdahale Merkezi) veritabanlarını ve URLScan.io servislerini kullanarak domain ve bağlantıların (URL) güvenlik durumunu analiz eden modern bir web arayüzüdür.

### ✨ Neler Yaptık?
Bu projede sıfırdan güvenilir bir tehdit analiz aracı oluşturuldu:
1. **USOM Entegrasyonu:** USOM'un canlı `url-list.txt` ve yetkisiz bağlantı RSS bildirimleri sisteme entegre edildi. Güncel zararlı bağlantılar düzenli olarak çekilir.
2. **URLScan.io Entegrasyonu:** Arama sonuçlarına ekstra katman olarak URLScan.io eklendi. Kullanıcılar kendi API Key'lerini ekleyerek (Local Storage üzerinden güvenli bir şekilde) derin bağlantı taraması (screenshot, sunucu bilgileri, ip vb.) yapabilir.
3. **Gerçek Zamanlı Proxy Sunucusu:** API isteklerinde yaşanan CORS sorunlarını ve engellemeleri aşmak için `server.js` içerisinde bir Node.js proxy yapısı kuruldu. İstemci (tarayıcı) doğrudan proxy üzerinden API'larla iletişim kurar.
4. **Modern, "Hacker-stili" Arayüz:** JetBrains Mono fontu temel alınarak karanlık mod ağırlıklı, terminal hissiyatına sahip dinamik bir UI tasarlandı.
5. **Akıllı Ayarlar ve Önbellekleme:** Arama geçmişi, yenileme süreleri, API anahtarı ve tercih edilen tarama kaynakları tarayıcıda (`localStorage` ile) saklanarak kullanıcı deneyimi iyileştirildi.

### 🚀 Nasıl Çalıştırılır?
1. Repo'yu klonlayın: `git clone https://github.com/eylulbcoban/ThreatCheck.git`
2. Proje dizinine girin: `cd ThreatCheck`
3. Node.js sunucusunu başlatın (Ekstra paket kurulumu gerektirmez): `node server.js`
4. Tarayıcınızda `http://localhost:3000/` adresine giderek aracı kullanmaya başlayın.

### 🛠 Kullanılan Teknolojiler
- **Frontend:** HTML5, CSS3, Vanilla JavaScript (Frameworksüz)
- **Backend/Proxy Sunucusu:** Node.js (Sadece dahili `http` ve `https` kütüphaneleri)
- **Veri Kaynakları:**
  - USOM `url-list.txt` ve `zararli-baglanti.rss`
  - URLScan.io Search ve Scan API'ları

---

## 🇬🇧 English

**ThreatCheck** is a modern web interface that analyzes the security of domains and URLs using USOM (National Center for Cyber Incidents Response) databases and URLScan.io services.

### ✨ Features & What We Built
1. **USOM Integration:** Real-time fetching of malicious links from USOM's dynamic `.txt` and RSS lists.
2. **URLScan.io Integration:** Users can perform deep scans by entering their URLScan.io API Key (stored securely in Local Storage). It provides website screenshots and server analysis.
3. **Real-time API Proxy:** A custom back-end proxy is implemented in `server.js` using Node.js to bypass CORS issues securely.
4. **Modern UI:** A fast, dynamic, dark-mode focused, terminal-like aesthetic interface utilizing JetBrains Mono.
5. **Local Storage Support:** Search histories, caching intervals, and API settings are saved natively in the browser's `localStorage`.

### 🚀 How to Run
1. Clone the repo: `git clone https://github.com/eylulbcoban/ThreatCheck.git`
2. Go to the directory: `cd ThreatCheck`
3. Start the node server: `node server.js` (No `npm install` required)
4. Visit `http://localhost:3000/` in your browser.

### 🛠 Tech Stack
- **Frontend:** HTML5, CSS3, Vanilla JS
- **Backend/Proxy:** Node.js (Native `http`, `https` modules)
- **Data Sources:** USOM Database, URLScan.io API
