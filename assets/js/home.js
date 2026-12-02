import {
  DESTINATION_CATALOG,
  stripVietnameseAccents,
  escapeHtml,
  recommendDestinations,
  interpretWeatherCode,
} from './planner-core.mjs';

const WEATHER_CACHE_KEY = 'vnTravelLiveWeatherCache_v4';
const WEATHER_TTL_MS = 30 * 60 * 1000;

const TEMPLATE_BY_DEST = {
  halong: 'north_wonders',
  ninhbinh: 'north_wonders',
  danang: 'central_heritage',
  hoian: 'central_heritage',
  sapa: 'northwest_clouds',
  phuquoc: 'pearl_island',
};

const liveWeatherBySlug = {};
for (const [slug, meta] of Object.entries(DESTINATION_CATALOG)) {
  liveWeatherBySlug[slug] = interpretWeatherCode(
    meta.fallbackWeather.wmoCode,
    meta.fallbackWeather.tempC,
    meta.fallbackWeather.rainProb
  );
}

function updateCardWeatherBadges() {
  document.querySelectorAll('[data-weather-slug]').forEach((el) => {
    const slug = el.getAttribute('data-weather-slug');
    const w = liveWeatherBySlug[slug];
    if (w) {
      el.textContent = `${w.icon} ${w.tempC}°C • ${w.label}`;
      el.title = w.advice;
    }
  });
}

async function fetchLiveVietnamWeather() {
  try {
    const cachedRaw = sessionStorage.getItem(WEATHER_CACHE_KEY);
    if (cachedRaw) {
      const cached = JSON.parse(cachedRaw);
      if (cached && Date.now() - cached.ts < WEATHER_TTL_MS && cached.data) {
        Object.assign(liveWeatherBySlug, cached.data);
        updateCardWeatherBadges();
        renderSmartFinderResults();
        return;
      }
    }

    const slugs = Object.keys(DESTINATION_CATALOG);
    const lats = slugs.map((s) => DESTINATION_CATALOG[s].lat).join(',');
    const lngs = slugs.map((s) => DESTINATION_CATALOG[s].lng).join(',');
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lats}&longitude=${lngs}&current=temperature_2m,weather_code&daily=precipitation_probability_max&timezone=Asia%2FHo_Chi_Minh&forecast_days=1`;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4500);
    const resp = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);
    if (!resp.ok) return;

    const payload = await resp.json();
    const list = Array.isArray(payload) ? payload : [payload];
    list.forEach((entry, idx) => {
      const slug = slugs[idx];
      if (!slug || !entry?.current) return;
      const tempC = entry.current.temperature_2m;
      const code = entry.current.weather_code;
      const rainProb = entry.daily?.precipitation_probability_max?.[0] ?? 15;
      liveWeatherBySlug[slug] = interpretWeatherCode(code, tempC, rainProb);
    });

    sessionStorage.setItem(WEATHER_CACHE_KEY, JSON.stringify({ ts: Date.now(), data: liveWeatherBySlug }));
    updateCardWeatherBadges();
    renderSmartFinderResults();
  } catch (_) {
    // Graceful fallback to seasonal baseline already populated in liveWeatherBySlug
  }
}

let heritageMap = null;
const markerBySlug = {};

function initHeritageMap() {
  const mapEl = document.getElementById('heritage-map');
  if (!mapEl) return;

  if (typeof L === 'undefined') {
    mapEl.innerHTML = `
      <div style="height:100%;display:flex;align-items:center;justify-content:center;padding:2rem;text-align:center;color:var(--text-muted);">
        Chế độ ngoại tuyến: Sử dụng bộ lọc thông minh bên phải để khám phá 6 tọa độ di sản Việt Nam.
      </div>`;
    return;
  }

  heritageMap = L.map(mapEl, { scrollWheelZoom: false }).setView([16.2, 106.4], 5);
  L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}', {
    attribution: 'Tiles &copy; Esri &amp; OpenStreetMap contributors',
    maxZoom: 18,
  }).addTo(heritageMap);

  Object.values(DESTINATION_CATALOG).forEach((dest, idx) => {
    const icon = L.divIcon({
      className: 'custom-div-pin',
      html: `<div class="map-pin-badge">${idx + 1}</div>`,
      iconSize: [30, 30],
      iconAnchor: [15, 15],
    });
    const w = liveWeatherBySlug[dest.slug];
    const tplKey = TEMPLATE_BY_DEST[dest.slug] || 'cross_vietnam';
    const marker = L.marker([dest.lat, dest.lng], { icon }).addTo(heritageMap);
    marker.bindPopup(`
      <div style="min-width:205px;font-family:Inter,sans-serif;">
        <strong style="font-size:1rem;color:#0a5c36;">${escapeHtml(dest.name)}</strong>
        <div style="font-size:0.8rem;color:#475569;margin:4px 0;">
          ${escapeHtml(dest.regionLabel)} • Từ ${dest.minBudgetVnd.toLocaleString('vi-VN')}đ • ${w.icon} ${w.tempC}°C
        </div>
        <div style="display:flex;gap:8px;margin-top:8px;">
          <a href="${escapeHtml(dest.pageUrl)}" style="font-size:0.8rem;font-weight:700;color:#0284c7;">📖 Cẩm nang</a>
          <span>•</span>
          <a href="planner.html?template=${encodeURIComponent(tplKey)}" style="font-size:0.8rem;font-weight:700;color:#0a5c36;">⚡ Lên lịch ngay</a>
        </div>
      </div>
    `);
    markerBySlug[dest.slug] = marker;
  });
}

function renderSmartFinderResults() {
  const container = document.getElementById('finder-results');
  if (!container) return;

  const maxBudgetVnd = Number(document.getElementById('finder-budget')?.value || 10_000_000);
  const days = Number(document.getElementById('finder-days')?.value || 3);
  const style = document.getElementById('finder-style')?.value || 'all';

  const matches = recommendDestinations({ maxBudgetVnd, days, style });
  if (matches.length === 0) {
    container.innerHTML = `<p style="color:var(--text-muted);text-align:center;padding:1.5rem 0;">Chưa có điểm đến nào dưới mức ngân sách này — hãy thử nâng nhẹ hạn mức tìm kiếm nhé!</p>`;
    return;
  }

  container.innerHTML = matches
    .slice(0, 4)
    .map((m) => {
      const w = liveWeatherBySlug[m.slug];
      const tpl = TEMPLATE_BY_DEST[m.slug] || 'cross_vietnam';
      return `
        <div class="finder-result-item" data-focus-slug="${escapeHtml(m.slug)}">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
            <strong style="font-size:1rem;color:var(--secondary);">
              <i class="fas fa-location-arrow" style="color:var(--accent);"></i> ${escapeHtml(m.name)}
              <small style="font-weight:600;color:var(--text-muted);">(${escapeHtml(m.regionLabel)})</small>
            </strong>
            <span class="match-score-pill">${m.matchScore}% Phù hợp</span>
          </div>
          <div style="font-size:0.83rem;color:var(--text-muted);">
            <span>💰 Từ <strong>${m.minBudgetVnd.toLocaleString('vi-VN')}đ</strong></span> •
            <span>🗓️ Đẹp nhất: ${escapeHtml(m.bestSeason)}</span> •
            <span>${w.icon} ${w.tempC}°C (${escapeHtml(w.label)})</span>
          </div>
          <div style="font-size:0.8rem;color:var(--primary);font-weight:600;">${escapeHtml(w.advice)}</div>
          <div style="display:flex;gap:12px;margin-top:4px;flex-wrap:wrap;">
            <a href="${escapeHtml(m.pageUrl)}" style="font-size:0.83rem;font-weight:700;color:var(--accent);">Xem cẩm nang chi tiết &rarr;</a>
            <a href="planner.html?template=${encodeURIComponent(tpl)}" style="font-size:0.83rem;font-weight:700;color:var(--primary);">⚡ Áp dụng lịch trình mẫu</a>
          </div>
        </div>
      `;
    })
    .join('');

  container.querySelectorAll('[data-focus-slug]').forEach((row) => {
    row.addEventListener('mouseenter', () => {
      const slug = row.getAttribute('data-focus-slug');
      const meta = DESTINATION_CATALOG[slug];
      if (heritageMap && meta && markerBySlug[slug]) {
        heritageMap.flyTo([meta.lat, meta.lng], 7, { duration: 0.6 });
        markerBySlug[slug].openPopup();
      }
    });
  });
}

document.addEventListener('DOMContentLoaded', () => {
  // 1. Auth Header Sync
  const authBtn = document.getElementById('auth-btn');
  const rawUser = localStorage.getItem('currentUser') || localStorage.getItem('adminUser');
  if (authBtn && rawUser) {
    let label = 'Đăng xuất';
    try {
      const parsed = JSON.parse(rawUser);
      const name = parsed.name || parsed.admin || parsed.email;
      if (name) label = `Chào ${String(name).split('@')[0]} (Thoát)`;
    } catch (_) {}
    authBtn.textContent = label;
    authBtn.href = '#';
    authBtn.onclick = (e) => {
      e.preventDefault();
      localStorage.removeItem('currentUser');
      localStorage.removeItem('adminUser');
      window.location.reload();
    };
  }

  // 2. Region Filter Chips & Unaccented Destination Search
  const chips = document.querySelectorAll('.region-chips .chip-btn[data-region]');
  const cards = document.querySelectorAll('.dest-card');
  const searchBox = document.getElementById('dest-search');
  const emptyEl = document.getElementById('dest-empty-state');
  let activeRegion = 'all';

  function applyCardFilter() {
    const q = stripVietnameseAccents(searchBox?.value || '');
    let visible = 0;
    cards.forEach((card) => {
      const matchRegion = activeRegion === 'all' || card.dataset.region === activeRegion;
      const text = stripVietnameseAccents(`${card.textContent} ${card.dataset.keywords || ''}`);
      const matchQuery = !q || text.includes(q);
      const show = matchRegion && matchQuery;
      card.style.display = show ? '' : 'none';
      if (show) visible += 1;
    });
    if (emptyEl) emptyEl.style.display = visible === 0 ? 'block' : 'none';
  }

  chips.forEach((btn) => {
    btn.addEventListener('click', () => {
      chips.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      activeRegion = btn.dataset.region;
      applyCardFilter();
    });
  });
  searchBox?.addEventListener('input', applyCardFilter);

  // 3. Smart Finder & Interactive Heritage Map + Live Weather Hydration
  updateCardWeatherBadges();
  initHeritageMap();
  renderSmartFinderResults();
  fetchLiveVietnamWeather();

  ['finder-budget', 'finder-days', 'finder-style'].forEach((id) => {
    document.getElementById(id)?.addEventListener('change', renderSmartFinderResults);
  });

  // 4. Consultation Lead Form Validation
  const cForm = document.getElementById('contact-form');
  const feedback = document.getElementById('contact-feedback');
  function showFeedback(ok, text) {
    if (!feedback) return;
    feedback.style.display = 'block';
    feedback.style.background = ok ? '#dcfce7' : '#fee2e2';
    feedback.style.color = ok ? '#166534' : '#991b1b';
    feedback.textContent = text;
  }

  cForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('name').value.trim();
    const phone = document.getElementById('phone').value.trim();
    const email = document.getElementById('email').value.trim();
    const destination = document.getElementById('destination').value;
    const guests = Number(document.getElementById('guests').value);
    const dateVal = document.getElementById('date').value;
    const msg = document.getElementById('message').value.trim();

    if (!name || !/^[0-9+\s()-]{9,15}$/.test(phone)) {
      showFeedback(false, 'Vui lòng nhập họ tên và số điện thoại hợp lệ (9–12 chữ số).');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      showFeedback(false, 'Vui lòng nhập địa chỉ Email hợp lệ.');
      return;
    }
    if (!destination || Number.isNaN(guests) || guests < 1 || !dateVal || !msg) {
      showFeedback(false, 'Vui lòng điền đầy đủ điểm đến, số khách (>= 1), ngày khởi hành và yêu cầu.');
      return;
    }

    const existing = JSON.parse(localStorage.getItem('consultationLeads') || '[]');
    existing.unshift({ name, phone, email, destination, guests, date: dateVal, message: msg, createdAt: new Date().toISOString() });
    localStorage.setItem('consultationLeads', JSON.stringify(existing));
    showFeedback(true, `✅ Đã ghi nhận yêu cầu tư vấn của ${name}! Bạn cũng có thể áp dụng ngay lịch trình mẫu tại Smart Planner.`);
    cForm.reset();
  });
});
