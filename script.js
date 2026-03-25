const RSS_URL = "https://www.usom.gov.tr/rss/zararli-baglanti.rss";
    const TXT_URL = "https://www.usom.gov.tr/url-list.txt";
    const PRIMARY_PROXY = "https://corsproxy.io/?url=";
    const FALLBACK_PROXY = "https://api.allorigins.win/raw?url=";

    const state = { 
      txtData: new Set(), rssData: [], isDataReady: false, currentPage: 1, itemsPerPage: 10, 
      history: [], urlscanApiKey: '', usTimer: null,
      refreshInterval: 5, sourceRss: true, sourceUrlscan: false, fetchTimer: null
    };
    const els = {
      clock: document.getElementById('live-clock'), syncStatus: document.getElementById('sync-status'), lastUpdate: document.getElementById('last-update'),
      errorBanner: document.getElementById('error-banner'), statTotal: document.getElementById('stat-total'), statRss: document.getElementById('stat-rss'),
      statUpdate: document.getElementById('stat-update'), searchInput: document.getElementById('search-input'), searchBtn: document.getElementById('search-btn'),
      loadingArea: document.getElementById('search-loading'), progressBar: document.getElementById('progress-bar'), resultArea: document.getElementById('result-area'),
      resultCard: document.getElementById('result-card'), resHeader: document.getElementById('res-header'), resBody: document.getElementById('res-body'),
      tableBody: document.getElementById('table-body'), pagination: document.getElementById('pagination'), historyChips: document.getElementById('history-chips'),
      year: document.getElementById('year'),
      settingsBtn: document.getElementById('settings-btn'),
      settingsModal: document.getElementById('settings-modal'), settingsClose: document.getElementById('settings-close'),
      apiKeyInput: document.getElementById('api-key-input'), saveKeyBtn: document.getElementById('save-key-btn'), toast: document.getElementById('toast'),
      urlscanPanel: document.getElementById('urlscan-panel'), usTimer: document.getElementById('us-timer'), usScreenshotArea: document.getElementById('us-screenshot-area'),
      usSkel: document.getElementById('us-skel'), usImg: document.getElementById('us-img'), usOverlay: document.getElementById('us-overlay'),
      usBody: document.getElementById('us-body'), usLoadingTexts: document.getElementById('us-loading-texts'), usContent: document.getElementById('us-content'),
      usVerdict: document.getElementById('us-verdict'), usChips: document.getElementById('us-chips'), usStats: document.getElementById('us-stats'), usLink: document.getElementById('us-link'),
      lightboxModal: document.getElementById('lightbox-modal'), lightboxImg: document.getElementById('lightbox-img'), lightboxLink: document.getElementById('lightbox-link')
    };

    function init() {
      els.year.textContent = new Date().getFullYear();
      startClock(); loadHistory(); 
      els.searchBtn.addEventListener('click', () => performSearch());
      els.searchInput.addEventListener('keypress', (e) => { if (e.key === 'Enter') performSearch(); });

      initSettings();
      fetchAllData();
      state.fetchTimer = setInterval(fetchAllData, state.refreshInterval * 60 * 1000);

      els.settingsBtn.onclick = () => { 
        els.apiKeyInput.value = state.urlscanApiKey; 
        els.settingsModal.style.display = 'flex'; 
        document.querySelector('.container').style.display = 'none';
        document.querySelector('.titlebar').style.display = 'none';
      };
      els.settingsClose.onclick = closeSettings;
      els.settingsModal.onclick = (e) => { if(e.target === els.settingsModal) closeSettings(); };
      
      els.saveKeyBtn.onclick = () => {
        state.urlscanApiKey = els.apiKeyInput.value.trim(); 
        localStorage.setItem('urlscan_api_key', state.urlscanApiKey);
        if (state.urlscanApiKey) {
            state.sourceUrlscan = true;
            localStorage.setItem('source_urlscan', 'true');
            syncToggles();
        }
        updateApiDot(); 
        showToast('API Key kaydedildi.');
      };
      els.usScreenshotArea.onclick = () => { if (els.usImg.src && els.usImg.style.display !== 'none') openLightbox(els.usImg.src, els.usLink.href); };
      els.lightboxModal.onclick = (e) => { if (e.target === els.lightboxModal) els.lightboxModal.style.display = 'none'; };
      window.addEventListener('keydown', (e) => { 
        if (e.key === 'Escape') { 
          els.lightboxModal.style.display = 'none'; 
          if(els.settingsModal.style.display === 'flex') closeSettings();
        } 
      });
    }

    function startClock() { setInterval(() => els.clock.textContent = new Date().toLocaleTimeString('tr-TR'), 1000); }

    async function fetchWithProxy(url, localApiRoute) {
      try {
        // Önce eğer varsa lokal sunucudaki proxy'i deniyoruz
        const localRes = await fetch(localApiRoute);
        if (localRes.ok) return await localRes.text();
      } catch (e) {
        // Lokal sunucu yoksa public proxylere geç
      }

      try {
        const res = await fetch(PRIMARY_PROXY + encodeURIComponent(url));
        if (!res.ok) throw new Error("Primary proxy failed: " + res.status);
        return await res.text();
      } catch (err) {
        console.warn("Falling back to secondary...", err);
        const res2 = await fetch(FALLBACK_PROXY + encodeURIComponent(url));
        if (!res2.ok) throw new Error("Secondary proxy failed: " + res2.status);
        return await res2.text();
      }
    }

    async function fetchAllData() {
      try {
        els.syncStatus.classList.add('syncing'); els.lastUpdate.textContent = "Senkronize ediliyor..."; els.errorBanner.style.display = 'none';
        const promises = [fetchWithProxy(TXT_URL, '/api/txt')];
        if(state.sourceRss) promises.push(fetchWithProxy(RSS_URL, '/api/rss'));
        const results = await Promise.all(promises);
        
        processTXT(results[0]); 
        if(state.sourceRss && results[1]) {
           processRSS(results[1]);
        } else { 
           state.rssData = []; 
           els.statRss.textContent = "0"; 
        }
        
        state.isDataReady = true; updateUI();
      } catch (error) {
        console.error("Data fetch error:", error);
        els.errorBanner.style.display = 'flex'; els.lastUpdate.textContent = "Bağlantı hatası";
      } finally { els.syncStatus.classList.remove('syncing'); }
    }

    function processTXT(text) {
      const lines = text.split(/\r?\n/); state.txtData.clear(); let count = 0;
      for (const line of lines) {
        const trimmed = line.trim();
        if (trimmed && !trimmed.startsWith('#')) { state.txtData.add(trimmed.toLowerCase()); count++; }
      }
      animateCount(els.statTotal, count);
    }

    function processRSS(xmlText) {
      const parser = new DOMParser(); const xml = parser.parseFromString(xmlText, 'text/xml');
      const items = xml.querySelectorAll('item'); state.rssData = []; let count = 0;
      items.forEach(item => {
        if (count >= 50) return;
        const getVal = tag => { const el = item.querySelector(tag); return el ? el.textContent : ''; };
        state.rssData.push({ url: getVal('title'), date: new Date(getVal('pubDate')).toLocaleString('tr-TR'), category: getVal('category'), description: getVal('description') });
        count++;
      });
      animateCount(els.statRss, state.rssData.length);
    }

    function updateUI() {
      renderTable(); els.searchInput.disabled = false; els.searchBtn.disabled = false;
      const timeStr = new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
      els.lastUpdate.textContent = `Son güncelleme: ${timeStr}`; els.statUpdate.textContent = timeStr;
    }

    function animateCount(el, target) {
      el.classList.remove('loading-text'); let current = 0; const steps = 75; const stepTime = 20; const inc = target / steps;
      const timer = setInterval(() => {
        current += inc;
        if (current >= target) { el.textContent = target.toLocaleString('tr-TR'); clearInterval(timer); }
        else el.textContent = Math.floor(current).toLocaleString('tr-TR');
      }, stepTime);
    }

    function normalizeURL(input) { let cleaned = input.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, ''); if (cleaned.endsWith('/') && cleaned.split('/').length === 2 && cleaned.split('/')[1] === '') cleaned = cleaned.replace(/\/$/, ""); return cleaned; }

    function performSearch(urlOverride = null) {
      if (!state.isDataReady) return;
      const rawInput = urlOverride || els.searchInput.value; if (!rawInput.trim()) return;
      const query = normalizeURL(rawInput); els.searchInput.value = rawInput;
      els.resultArea.style.display = 'none'; els.loadingArea.style.display = 'block'; els.progressBar.style.width = '0%';
      els.searchInput.disabled = true; els.searchBtn.disabled = true;
      let progress = 0;
      const timer = setInterval(() => {
        progress += 3.33; els.progressBar.style.width = `${progress}%`;
        if (progress >= 100) {
          clearInterval(timer); els.loadingArea.style.display = 'none';
          evaluateSearch(query); els.searchInput.disabled = false; els.searchBtn.disabled = false; els.searchInput.focus();
        }
      }, 50);
    }

    function evaluateSearch(query) {
      let isDangerous = false; let matchedUrl = query;
      if (state.txtData.has(query)) { isDangerous = true; }
      else {
        for (const url of state.txtData) {
          if (query.includes(url) || url.includes(query)) { isDangerous = true; matchedUrl = url; break; }
        }
      }
      let rssDetails = null;
      if (isDangerous) rssDetails = state.rssData.find(item => { const norm = normalizeURL(item.url); return norm === matchedUrl || norm.includes(query) || query.includes(norm); });
      showResult(isDangerous, query, matchedUrl, rssDetails); saveToHistory(query);

      // Start URLScan flow instantly if enabled
      if(state.sourceUrlscan) {
        runURLScanFlow(query, isDangerous);
      } else {
        els.urlscanPanel.style.display = 'none';
      }
    }

    function closeSettings() {
      els.settingsModal.style.display = 'none';
      document.querySelector('.container').style.display = 'block';
      document.querySelector('.titlebar').style.display = 'flex';
    }

    function syncToggles() {
      document.getElementById('sw-rss').className = 'switch ' + (state.sourceRss ? 'active' : '');
      document.getElementById('sw-urlscan').className = 'switch ' + (state.sourceUrlscan ? 'active' : '');
    }

    function updateRefreshTimer() {
        if(state.fetchTimer) clearInterval(state.fetchTimer);
        state.fetchTimer = setInterval(fetchAllData, state.refreshInterval * 60 * 1000);
    }

    function initSettings() {
      state.urlscanApiKey = localStorage.getItem('urlscan_api_key') || '';
      state.refreshInterval = parseInt(localStorage.getItem('refresh_interval')) || 5;
      state.sourceRss = localStorage.getItem('source_rss') !== 'false';
      state.sourceUrlscan = localStorage.getItem('source_urlscan') === 'true';
      
      if(state.urlscanApiKey && localStorage.getItem('source_urlscan') === null) {
          state.sourceUrlscan = true;
      }
      
      updateApiDot();
      syncToggles();

      document.querySelectorAll('#refresh-group .tgl-btn').forEach(btn => {
        if(parseInt(btn.dataset.val) === state.refreshInterval) {
          document.querySelectorAll('#refresh-group .tgl-btn').forEach(b => b.classList.remove('active'));
          btn.classList.add('active');
        }
        btn.onclick = (e) => {
          document.querySelectorAll('#refresh-group .tgl-btn').forEach(b => b.classList.remove('active'));
          e.target.classList.add('active');
          state.refreshInterval = parseInt(e.target.dataset.val);
          localStorage.setItem('refresh_interval', state.refreshInterval);
          updateRefreshTimer();
        };
      });

      document.getElementById('clear-history-btn').onclick = () => {
        state.history = [];
        localStorage.removeItem('threatcheck_history');
        renderHistory();
        const btn = document.getElementById('clear-history-btn');
        btn.textContent = '[ GEÇMİŞ TEMİZLENDİ ]';
        setTimeout(() => btn.textContent = '[ GEÇMİŞİ TEMİZLE ]', 2000);
      };

      document.getElementById('sw-rss').onclick = () => {
        state.sourceRss = !state.sourceRss;
        localStorage.setItem('source_rss', state.sourceRss);
        syncToggles();
        if(state.sourceRss) fetchAllData();
        else { state.rssData = []; els.statRss.textContent = "0"; updateUI(); }
      };
      
      document.getElementById('sw-urlscan').onclick = () => {
        if(!state.urlscanApiKey && !state.sourceUrlscan) { showToast('URLScan kullanmak için API Key gereklidir!'); return; }
        state.sourceUrlscan = !state.sourceUrlscan;
        localStorage.setItem('source_urlscan', state.sourceUrlscan);
        syncToggles();
      };
    }

    function updateApiDot() { 
      const h = document.getElementById('api-status-header');
      const st = document.getElementById('api-status-text');
      if (state.urlscanApiKey) {
        if(h) { h.textContent = '● URLScan: Aktif'; h.style.color = '#00dc78'; }
        if(st) { st.textContent = '● API key kayıtlı — URLScan aktif'; st.className = 'status-ind active'; }
      } else {
        if(h) { h.textContent = '● URLScan: Key Gerekli'; h.style.color = '#f0b43c'; }
        if(st) { st.textContent = '● API key girilmedi — sadece USOM sorgusu çalışır'; st.className = 'status-ind passive'; }
      }
    }
    function showToast(msg) { els.toast.textContent = msg; els.toast.className = 'toast show'; setTimeout(() => { if (els.toast.className.includes('show')) els.toast.className = 'toast'; }, 3000); }
    function openLightbox(imgSrc, linkHref) { els.lightboxImg.src = imgSrc; els.lightboxLink.href = linkHref; els.lightboxModal.style.display = 'flex'; }

    async function runURLScanFlow(query, isUsomDangerous) {
      if (state.usTimer) clearTimeout(state.usTimer);
      state.usTimer = null;
      els.urlscanPanel.style.display = 'flex'; els.usSkel.style.display = 'block'; els.usImg.style.display = 'none'; els.usOverlay.style.display = 'none';
      els.usLoadingTexts.style.display = 'block'; els.usContent.style.display = 'none'; els.usLoadingTexts.textContent = 'Önceki taramalar aranıyor...'; els.usTimer.textContent = '';
      els.resultCard.className = 'result-card result-layout ' + (isUsomDangerous ? 'result-dangerous' : 'result-safe');
      els.resultCard.style.borderColor = ''; els.resultCard.style.boxShadow = ''; // Reset combined verdict overrides

      const apiHeaders = state.urlscanApiKey ? { 'api-key': state.urlscanApiKey, 'Content-Type': 'application/json' } : { 'Content-Type': 'application/json' };
      try {
        const sRes = await fetch(`/api/urlscan/search/?q=page.domain:${query}&size=1`, { headers: apiHeaders });
        if (sRes.status === 429) { showToast('URLScan.io istek limiti doldu.'); return renderURLScanError('İstek Limiti Doldu (HTTP 429)'); }
        const sData = await sRes.json();
        if (sData.results && sData.results.length > 0) return displayURLScanResult(sData.results[0].task.uuid, sData.results[0], isUsomDangerous, true);

        els.usLoadingTexts.textContent = 'Yeni tarama başlatılıyor...';
        const scanRes = await fetch('/api/urlscan/scan/', { method: 'POST', headers: apiHeaders, body: JSON.stringify({ url: "http://" + query, visibility: 'public' }) });
        if (scanRes.status === 429) { showToast('URLScan.io istek limiti doldu.'); return renderURLScanError('İstek Limiti Doldu (HTTP 429)'); }
        if (scanRes.status === 400 || scanRes.status === 401) { return renderURLScanError(state.urlscanApiKey ? 'Tarama başlatılamadı.' : 'URLScan.io API Key Gerekli'); }

        const scanData = await scanRes.json(); const uuid = scanData.uuid;
        if (!uuid) return renderURLScanError('Geçersiz Yanıt');

        els.usLoadingTexts.textContent = 'URLScan.io taranıyor... (tahmini ~15sn)';
        let seconds = 0; const startTime = Date.now();

        const poll = async () => {
          seconds = Math.floor((Date.now() - startTime) / 1000); els.usTimer.textContent = `⏱ ${seconds}sn`;
          if (seconds > 60) return renderURLScanError('Tarama zaman aşımına uğradı');
          try {
            const pRes = await fetch(`/api/urlscan/result/${uuid}/`, { headers: apiHeaders });
            if (pRes.status === 200) { const pData = await pRes.json(); displayURLScanResult(uuid, pData, isUsomDangerous, false); }
            else state.usTimer = setTimeout(poll, 5000);
          } catch (e) { state.usTimer = setTimeout(poll, 5000); }
        };
        state.usTimer = setTimeout(poll, 10000);
      } catch (e) { console.error("URLScan Error:", e); renderURLScanError('Bağlantı Hatası veya Hatalı URL Formatı'); }
    }

    function renderURLScanError(msg) { els.usLoadingTexts.textContent = msg; els.usTimer.textContent = ''; els.usSkel.style.display = 'none'; els.usScreenshotArea.style.background = 'rgba(255,255,255,0.05)'; }

    function displayURLScanResult(uuid, data, isUsomDangerous, isSearch) {
      els.usTimer.textContent = ''; els.usLoadingTexts.style.display = 'none'; els.usContent.style.display = 'flex';
      els.usImg.src = `https://urlscan.io/screenshots/${uuid}.png`;
      els.usImg.onload = () => { els.usSkel.style.display = 'none'; els.usImg.style.display = 'block'; };

      const isMalicious = isSearch ? (data.target?.verdicts?.overall?.malicious || data.verdicts?.overall?.malicious || false) : (data.verdicts?.overall?.malicious || false);
      const score = isSearch ? (data.target?.verdicts?.overall?.score || data.verdicts?.overall?.score || 0) : (data.verdicts?.overall?.score || 0);
      els.usLink.href = `https://urlscan.io/result/${uuid}/`;

      if (isMalicious) { els.usVerdict.innerHTML = `<div class="us-badge malicious">URLScan: ZARARLI 🔴 Skor: ${score}</div>`; els.usScreenshotArea.classList.add('malicious'); }
      else { els.usVerdict.innerHTML = `<div class="us-badge clean">URLScan: TEMİZ 🟢 Skor: ${score}</div>`; els.usScreenshotArea.classList.remove('malicious'); }

      if (isUsomDangerous && isMalicious) {
        els.resultIcon.textContent = '⛔'; els.resultStatus.textContent = 'YÜKSEK RİSK — Her iki veritabanında da tespit edildi'; els.resultStatus.style.color = 'var(--accent-red)'; els.usOverlay.style.display = 'flex';
      } else if (isUsomDangerous && !isMalicious) {
        els.resultIcon.textContent = '⚠'; els.resultStatus.textContent = "ORTA RİSK — USOM'da zararlı, URLScan temiz"; els.resultStatus.style.color = '#f97316'; els.resultCard.style.borderColor = '#f97316'; els.resultCard.style.boxShadow = 'inset 0 0 20px rgba(249, 115, 22, 0.2)';
      } else if (!isUsomDangerous && isMalicious) {
        els.resultIcon.textContent = '⚠'; els.resultStatus.textContent = "ORTA RİSK — URLScan zararlı tespit etti, USOM'da yok"; els.resultStatus.style.color = '#f97316'; els.resultCard.className = 'result-card result-layout'; els.resultCard.style.borderColor = '#f97316'; els.resultCard.style.boxShadow = 'inset 0 0 20px rgba(249, 115, 22, 0.2)';
      } else {
        els.resultIcon.textContent = '✓'; els.resultStatus.textContent = '🟢 TEMİZ — Her iki veritabanında tehdit bulunamadı'; els.resultStatus.style.color = 'var(--accent-green)'; els.resultCard.style.borderColor = ''; els.resultCard.style.boxShadow = '';
      }

      const pageData = isSearch ? (data.page || {}) : (data.page || {});
      const c = pageData.country || ''; const ip = pageData.ip || ''; const s = pageData.server || '';
      let cHtml = ''; if (c) cHtml += `<span class="us-chip">🗺 ${c}</span>`; if (ip) cHtml += `<span class="us-chip">🔌 ${ip}</span>`; if (s) cHtml += `<span class="us-chip">⚙️ ${s.substring(0, 18)}</span>`;
      els.usChips.innerHTML = cHtml;

      const sData = isSearch ? (data.stats || {}) : (data.stats || {});
      els.usStats.innerHTML = `<span>🔒 ${sData.securePercentage || 0}% TLS</span><span>🌍 ${sData.uniqCountries || 0} Ülke</span><span>🐛 ${sData.malicious || 0} Tehdit</span>`;
    }

    function showResult(isDangerous, query, matchedUrl, rssDetails) {
      els.resultArea.style.display = 'block';
      els.resultCard.className = 'result-card result-layout ' + (isDangerous ? 'result-dangerous' : 'result-safe');

      if (isDangerous) {
        els.resHeader.textContent = '⚠ ZARARLI BİLDİRİLMİŞ';
        let html = `<div class="res-row"><span class="res-key">Hedef Arg:</span><span class="res-val">${query}</span></div>`;
        html += `<div class="res-row"><span class="res-key">Eşleşen:</span><span class="res-val danger">${matchedUrl}</span></div>`;
        if (rssDetails) {
          html += `<div class="res-row"><span class="res-key">Tarih:</span><span class="res-val">${rssDetails.date || '-'}</span></div>`;
          html += `<div class="res-row"><span class="res-key">Kategori:</span><span class="res-val">${rssDetails.category || '-'}</span></div>`;
          html += `<div class="res-row"><span class="res-key">Açıklama:</span><span class="res-val">${rssDetails.description || '-'}</span></div>`;
        } else {
          html += `<div class="res-row"><span class="res-key">Açıklama:</span><span class="res-val">USOM statik text listesinde doğrudan tespit edildi.</span></div>`;
        }
        els.resBody.innerHTML = html;
      } else {
        els.resHeader.textContent = '✓ TEMİZ — LİSTEDE BULUNAMADI';
        els.resBody.innerHTML = `
          <div class="res-row"><span class="res-key">Hedef Arg:</span><span class="res-val">${query}</span></div>
          <div class="res-row"><span class="res-key">Durum:</span><span class="res-val safe">USOM listelerinde bağlantıya rastlanmadı.</span></div>
          <div class="res-row" style="margin-top:8px; color:var(--text-muted)"><span class="res-val">> Bu sonuç yalnız USOM veritabanı kapsamındadır.</span></div>
        `;
      }
    }

    function saveToHistory(query) {
      let h = state.history.filter(q => q !== query); h.unshift(query); if (h.length > 10) h = h.slice(0, 10);
      state.history = h; localStorage.setItem('threatcheck_history', JSON.stringify(h)); renderHistory();
    }
    function loadHistory() { try { const s = localStorage.getItem('threatcheck_history'); if (s) { state.history = JSON.parse(s); renderHistory(); } } catch (e) { } }
    function renderHistory() {
      els.historyChips.innerHTML = '';
      state.history.forEach(q => { const chip = document.createElement('div'); chip.className = 'history-chip'; chip.textContent = q; chip.onclick = () => { els.searchInput.value = q; performSearch(); }; els.historyChips.appendChild(chip); });
    }

    function renderTable() {
      const start = (state.currentPage - 1) * state.itemsPerPage; const pageItems = state.rssData.slice(start, start + state.itemsPerPage); els.tableBody.innerHTML = '';
      if (!pageItems.length) { els.tableBody.innerHTML = '<tr><td colspan="3" style="text-align: center; color: var(--text-muted); font-size:11px;">Kayıt bulunamadı.</td></tr>'; return; }
      pageItems.forEach((item, index) => {
        const tr = document.createElement('tr'); tr.style.animationDelay = `${index * 0.05}s`; tr.className = 'stagger-1';
        let cat = item.category || 'Tehdit'; let bc = 'category-badge';
        if (cat.toLowerCase().includes('malware') || cat.toLowerCase().includes('zararlı')) bc += ' cat-malware';
        else if (cat.toLowerCase().includes('phishing') || cat.toLowerCase().includes('oltalama')) bc += ' cat-phishing';
        else if (cat.toLowerCase().includes('spam')) bc += ' cat-spam';
        else bc += ' cat-tehdit';
        tr.innerHTML = `<td class="col-url">${item.url}</td><td class="col-date">${item.date.split(' ')[0]}</td><td class="col-category"><span class="${bc}">${cat}</span></td>`;
        tr.onclick = () => { window.scrollTo({ top: 0, behavior: 'smooth' }); performSearch(item.url); };
        els.tableBody.appendChild(tr);
      });
      renderPagination();
    }

    function changePage(page) {
      if (page < 1 || page > Math.ceil(state.rssData.length / state.itemsPerPage)) return;
      state.currentPage = page; renderTable();
    }

    function renderPagination() {
      const total = Math.ceil(state.rssData.length / state.itemsPerPage); els.pagination.innerHTML = ''; if (total <= 1) return;
      let pagHtml = `<button class="page-btn" ${state.currentPage === 1 ? 'disabled' : ''} onclick="changePage(${state.currentPage - 1})">[ ← ]</button>`;
      pagHtml += `<span class="page-text">[ ${state.currentPage} / ${total} ]</span>`;
      pagHtml += `<button class="page-btn" ${state.currentPage === total ? 'disabled' : ''} onclick="changePage(${state.currentPage + 1})">[ → ]</button>`;
      els.pagination.innerHTML = pagHtml;
    }

    window.addEventListener('DOMContentLoaded', init);
