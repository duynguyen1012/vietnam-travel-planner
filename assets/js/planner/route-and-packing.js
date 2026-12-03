/**
 * Leaflet chronological route visualization (km) and Smart Packing checklist renderer.
 */

import {
  escapeHtml,
  computeItineraryRoute,
  generateSmartPackingList,
} from '../planner-core.mjs';

let routeMap = null;
let routeLayerGroup = null;

export function renderRouteMapView({
  plans,
  formatCurrency,
  routeSummaryEl,
  routeLegsEl,
  mapEl,
}) {
  const route = computeItineraryRoute(plans);
  if (routeSummaryEl) {
    routeSummaryEl.textContent = `${route.stops.length} điểm dừng • Tổng cung đường ~${route.totalDistanceKm.toLocaleString('vi-VN')} km`;
  }

  if (routeLegsEl) {
    if (route.stops.length === 0) {
      routeLegsEl.innerHTML = '<em>Chưa có điểm đến trong danh mục địa lý để nối tuyến lộ trình.</em>';
    } else if (route.legs.length === 0) {
      const s = route.stops[0];
      routeLegsEl.innerHTML = `<strong>Chặng cố định:</strong> ${escapeHtml(s.name)} (${s.activities.length} hoạt động • ${escapeHtml(formatCurrency(s.stopBudgetVnd))})`;
    } else {
      routeLegsEl.innerHTML =
        '<strong>Tuyến thứ tự thời gian:</strong> ' +
        route.legs
          .map((l) => `${escapeHtml(l.from)} → ${escapeHtml(l.to)} (<strong>${l.distanceKm} km</strong>)`)
          .join(' • ');
    }
  }

  if (!mapEl) return;

  if (typeof L === 'undefined') {
    mapEl.innerHTML = `
      <div style="height:100%;display:flex;align-items:center;justify-content:center;padding:1.5rem;text-align:center;color:var(--text-muted);">
        Bản đồ ngoại tuyến • Đang hiển thị số liệu khoảng cách địa lý Haversine phía dưới.
      </div>`;
    return;
  }

  if (!routeMap) {
    routeMap = L.map(mapEl, { scrollWheelZoom: false }).setView([16.2, 106.4], 5);
    L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}', {
      attribution: 'Tiles &copy; Esri &amp; OpenStreetMap contributors',
      maxZoom: 18,
    }).addTo(routeMap);
    routeLayerGroup = L.layerGroup().addTo(routeMap);
  }

  routeLayerGroup.clearLayers();
  if (route.stops.length === 0) {
    routeMap.setView([16.2, 106.4], 5);
    return;
  }

  const latlngs = [];
  route.stops.forEach((stop) => {
    latlngs.push([stop.lat, stop.lng]);
    const icon = L.divIcon({
      className: 'custom-div-pin',
      html: `<div class="map-pin-badge">${stop.stopOrder}</div>`,
      iconSize: [30, 30],
      iconAnchor: [15, 15],
    });
    const marker = L.marker([stop.lat, stop.lng], { icon }).addTo(routeLayerGroup);
    marker.bindPopup(
      `<strong>Chặng #${stop.stopOrder}: ${escapeHtml(stop.name)}</strong><br/>` +
        `${stop.activities.length} hoạt động • ${escapeHtml(formatCurrency(stop.stopBudgetVnd))}`
    );
  });

  if (latlngs.length > 1) {
    L.polyline(latlngs, { color: '#0f766e', weight: 3.5, opacity: 0.85, dashArray: '8, 6' }).addTo(routeLayerGroup);
    routeMap.fitBounds(latlngs, { padding: [36, 36] });
  } else {
    routeMap.setView(latlngs[0], 9);
  }
}

export function renderSmartPackingView({
  plans,
  packedIds,
  packingContainerEl,
  packingProgressEl,
}) {
  if (!packingContainerEl) return;
  const items = generateSmartPackingList(plans);
  const doneCount = items.filter((it) => packedIds.has(it.id)).length;

  if (packingProgressEl) {
    packingProgressEl.textContent = `${doneCount} / ${items.length} đã xếp`;
  }

  packingContainerEl.innerHTML = items
    .map((it) => {
      const isChecked = packedIds.has(it.id);
      return `
        <label class="packing-check-item ${isChecked ? 'checked' : ''}">
          <input type="checkbox" data-pack-id="${escapeHtml(it.id)}" ${isChecked ? 'checked' : ''} style="width:17px;height:17px;accent-color:#0a5c36;">
          <div style="flex:1;">
            <span style="font-weight:600;">${escapeHtml(it.label)}</span>
            <small style="display:block;font-size:0.74rem;color:var(--text-muted);">${escapeHtml(it.group)}</small>
          </div>
        </label>
      `;
    })
    .join('');
}
