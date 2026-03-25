# ThreatCheck - USOM & URLScan.io Threat Intelligence Dashboard

##### Proje Hedefleri
- Kullanıcıların şüpheli bağlantıları tek bir ekrandan hızlıca taramasını sağlamak.
- USOM (Ulusal Siber Olaylara Müdahale Merkezi) verilerini anlık olarak sorgulatmak.
- URLScan.io hizmeti ile sitelerin ekran görüntülerini ve detaylı sunucu risk analizlerini güvenli bir şekilde sunmak.

##### Kullanılan Teknolojiler
- **HTML, CSS, Vanilla JavaScript:** Hızlı ve modern kullanıcı arayüzü (Ekstra framework kullanılmadı).
- **Node.js:** Dış API'lara bağlanırken yaşanan tarayıcı güvenlik (CORS) engellerini aşmak için aracı (proxy) sunucu görevinde kullanıldı.
- **USOM API & RSS:** Zararlı bağlantıların resmi kaynak kontrolü için kullanıldı.
- **URLScan API:** Bağlantıların derinlemesine taraması için kullanıldı.
