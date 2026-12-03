/**
 * Vietnam destination metadata, geo-routing (Haversine km), weather advice,
 * destination scoring, and curated itinerary templates.
 */

export const VALID_PRIORITIES = ['high', 'medium', 'low'];
export const VALID_CATEGORIES = ['sightseeing', 'food', 'stay', 'transport', 'activity'];
export const VALID_DESTINATIONS = ['halong', 'hoian', 'sapa', 'phuquoc', 'danang', 'ninhbinh', 'other'];

export const DESTINATION_LABELS = {
  halong: 'Vịnh Hạ Long',
  hoian: 'Phố cổ Hội An',
  sapa: 'Sa Pa',
  phuquoc: 'Phú Quốc',
  danang: 'Đà Nẵng',
  ninhbinh: 'Ninh Bình',
  other: 'Điểm đến khác',
};

export const CATEGORY_LABELS = {
  sightseeing: '📸 Tham quan',
  food: '🍜 Ẩm thực',
  stay: '🏨 Lưu trú',
  transport: '✈️ Di chuyển',
  activity: '🛶 Trải nghiệm',
};

export const PRIORITY_LABELS = {
  high: 'Must Go',
  medium: 'Should Go',
  low: 'Chill',
};

export const DESTINATION_CATALOG = {
  halong: {
    slug: 'halong',
    name: 'Vịnh Hạ Long',
    region: 'north',
    regionLabel: 'Miền Bắc',
    lat: 20.9101,
    lng: 107.1839,
    minBudgetVnd: 2_500_000,
    idealDays: [2, 4],
    styles: ['beach', 'heritage', 'resort'],
    bestSeason: 'Tháng 4–6 & 9–11',
    pageUrl: 'halong.html',
    fallbackWeather: { tempC: 26, wmoCode: 1, rainProb: 15 },
  },
  hoian: {
    slug: 'hoian',
    name: 'Phố cổ Hội An',
    region: 'central',
    regionLabel: 'Miền Trung',
    lat: 15.8801,
    lng: 108.338,
    minBudgetVnd: 2_200_000,
    idealDays: [2, 4],
    styles: ['heritage', 'beach'],
    bestSeason: 'Tháng 2–8',
    pageUrl: 'hoian.html',
    fallbackWeather: { tempC: 29, wmoCode: 0, rainProb: 10 },
  },
  sapa: {
    slug: 'sapa',
    name: 'Sa Pa',
    region: 'north',
    regionLabel: 'Miền Bắc',
    lat: 22.3364,
    lng: 103.8438,
    minBudgetVnd: 2_400_000,
    idealDays: [2, 4],
    styles: ['mountain', 'heritage'],
    bestSeason: 'Tháng 3–5 & 9–11',
    pageUrl: 'sapa.html',
    fallbackWeather: { tempC: 17, wmoCode: 2, rainProb: 25 },
  },
  phuquoc: {
    slug: 'phuquoc',
    name: 'Phú Quốc',
    region: 'south',
    regionLabel: 'Miền Nam',
    lat: 10.227,
    lng: 103.9632,
    minBudgetVnd: 3_800_000,
    idealDays: [3, 5],
    styles: ['beach', 'resort'],
    bestSeason: 'Tháng 11–4',
    pageUrl: 'phuquoc.html',
    fallbackWeather: { tempC: 30, wmoCode: 1, rainProb: 20 },
  },
  danang: {
    slug: 'danang',
    name: 'Đà Nẵng',
    region: 'central',
    regionLabel: 'Miền Trung',
    lat: 16.0544,
    lng: 108.2022,
    minBudgetVnd: 2_900_000,
    idealDays: [3, 4],
    styles: ['beach', 'resort', 'heritage'],
    bestSeason: 'Tháng 3–8',
    pageUrl: 'danang.html',
    fallbackWeather: { tempC: 29, wmoCode: 1, rainProb: 15 },
  },
  ninhbinh: {
    slug: 'ninhbinh',
    name: 'Ninh Bình',
    region: 'north',
    regionLabel: 'Miền Bắc',
    lat: 20.2506,
    lng: 105.9745,
    minBudgetVnd: 1_600_000,
    idealDays: [2, 3],
    styles: ['heritage', 'mountain'],
    bestSeason: 'Tháng 3–6 & 9–10',
    pageUrl: 'ninhbinh.html',
    fallbackWeather: { tempC: 25, wmoCode: 2, rainProb: 20 },
  },
};

export const CURATED_TEMPLATES_META = {
  central_heritage: {
    key: 'central_heritage',
    name: '🏛️ Đà Nẵng – Hội An 4N3Đ',
    budgetCapVnd: 6_500_000,
    summary: 'Biển Mỹ Khê, Bán đảo Sơn Trà, Phố cổ Hội An & Rừng dừa Bảy Mẫu',
  },
  north_wonders: {
    key: 'north_wonders',
    name: '🚢 Hạ Long – Ninh Bình 3N2Đ',
    budgetCapVnd: 5_800_000,
    summary: 'Du thuyền Di sản Vịnh Hạ Long, Hang Sửng Sốt, Tràng An & Hang Múa',
  },
  northwest_clouds: {
    key: 'northwest_clouds',
    name: '🏔️ Sa Pa Săn Mây 3N2Đ',
    budgetCapVnd: 4_900_000,
    summary: 'Đỉnh Fansipan 3.143m, Bản Cát Cát, Đèo Ô Quy Hồ & Lẩu cá tầm',
  },
  pearl_island: {
    key: 'pearl_island',
    name: '🏝️ Phú Quốc Đảo Ngọc 4N3Đ',
    budgetCapVnd: 8_500_000,
    summary: 'Bãi Sao, Cáp treo Hòn Thơm, Lặn san hô Nam Đảo & Sunset Town',
  },
  cross_vietnam: {
    key: 'cross_vietnam',
    name: '🇻🇳 Xuyên Việt Tinh Hoa',
    budgetCapVnd: 10_000_000,
    summary: 'Hành trình 5 điểm đến biểu tượng Bắc – Trung – Nam',
  },
};

const TEMPLATE_ITEM_SPECS = {
  cross_vietnam: [
    ['demo_hl_1', 'Du thuyền ngắm hoàng hôn & chèo Kayak Hang Luồn', 'halong', 'activity', '04-18T15:30', 'high', 2450000, 'Check-in cảng Tuần Châu, mang túi chống nước cho điện thoại.', 'done'],
    ['demo_ha_2', 'Thả đèn hoa đăng sông Hoài & thưởng thức Cao Lầu Hội An', 'hoian', 'food', '04-20T18:30', 'high', 420000, 'Ghé quán Cao Lầu Thanh trên đường Thái Phiên trước khi dạo phố cổ.', 'done'],
    ['demo_dn_3', 'Tham quan Bán đảo Sơn Trà & ngắm Cầu Rồng phun lửa', 'danang', 'sightseeing', '04-21T20:30', 'medium', 350000, 'Có mặt tại đầu cầu phía đường Trần Hưng Đạo trước 20:45 tối cuối tuần.', 'pending'],
    ['demo_sp_4', 'Cáp treo đỉnh Fansipan & săn mây đèo Ô Quy Hồ', 'sapa', 'sightseeing', '05-02T07:30', 'high', 1150000, 'Chuẩn bị áo khoác giữ nhiệt, giày thể thao bám tốt.', 'pending'],
    ['demo_pq_5', 'Nghỉ dưỡng Resort Bãi Sao & ngắm hoàng hôn Sunset Town', 'phuquoc', 'stay', '05-15T14:00', 'low', 3200000, 'Đặt xe đón sân bay Phú Quốc trước 24h.', 'pending'],
  ],
  central_heritage: [
    ['tpl_ch_1', 'Đón bình minh Biển Mỹ Khê & thưởng thức Mì Quảng ếch', 'danang', 'food', '06-10T07:30', 'high', 180000, 'Tắm biển sớm và ăn sáng đặc sản miền Trung.', 'done'],
    ['tpl_ch_2', 'Viếng Chùa Linh Ứng Bán đảo Sơn Trà & ngắm Cầu Rồng', 'danang', 'sightseeing', '06-10T16:00', 'high', 350000, 'Di chuyển xe máy ven biển Hoàng Sa.', 'pending'],
    ['tpl_ch_3', 'Cáp treo Bà Nà Hills & check-in Cầu Vàng săn mây', 'danang', 'activity', '06-11T08:00', 'high', 1250000, 'Bao gồm vé cáp treo khứ hồi + buffet trưa.', 'pending'],
    ['tpl_ch_4', 'Nhận phòng Boutique Homestay Phố cổ Hội An (2 đêm)', 'hoian', 'stay', '06-11T15:30', 'medium', 1900000, 'Có xe đạp miễn phí dạo phố cổ.', 'pending'],
    ['tpl_ch_5', 'Thuyền thúng Rừng dừa Bảy Mẫu & thả hoa đăng sông Hoài', 'hoian', 'activity', '06-12T15:30', 'high', 650000, 'Ăn tối Cao Lầu & Bánh mì Phượng.', 'pending'],
  ],
  north_wonders: [
    ['tpl_nw_1', 'Xe Limousine Hà Nội – Cảng Tuần Châu khứ hồi', 'halong', 'transport', '05-14T08:00', 'high', 650000, 'Đón tận nơi khu Phố Cổ.', 'done'],
    ['tpl_nw_2', 'Du thuyền Vịnh Hạ Long – Hang Sửng Sốt & Kayak Hang Luồn', 'halong', 'stay', '05-14T12:00', 'high', 2650000, 'Trọn gói phòng cabin vịnh + 3 bữa hải sản.', 'pending'],
    ['tpl_nw_3', 'Tham quan Bảo tàng Quảng Ninh & ăn Chả mực giã tay', 'halong', 'food', '05-15T11:30', 'medium', 420000, 'Check-in kiến trúc kính đen bên bờ vịnh.', 'pending'],
    ['tpl_nw_4', 'Đò chèo Quần thể Di sản Tràng An tuyến 3 hang động', 'ninhbinh', 'sightseeing', '05-16T08:30', 'high', 500000, 'Mang nón lá và nước uống.', 'pending'],
    ['tpl_nw_5', 'Chinh phục 486 bậc đá Đỉnh Ngọa Long Hang Múa & Dê núi', 'ninhbinh', 'activity', '05-16T15:30', 'high', 580000, 'Ngắm hoàng hôn xuống cánh đồng Tam Cốc.', 'pending'],
  ],
  northwest_clouds: [
    ['tpl_sp_1', 'Xe cabin đôi Hà Nội – Thị trấn Sa Pa khứ hồi', 'sapa', 'transport', '10-08T06:30', 'high', 750000, 'Chạy cao tốc Nội Bài – Lào Cai êm ái.', 'done'],
    ['tpl_sp_2', 'Bản cổ Cát Cát & thuê trang phục thổ cẩm H’Mông', 'sapa', 'sightseeing', '10-08T14:30', 'medium', 380000, 'Đi giày thể thao đế mềm dễ leo dốc.', 'pending'],
    ['tpl_sp_3', 'Cáp treo Chinh phục Đỉnh Fansipan 3.143m – Nóc nhà Đông Dương', 'sapa', 'activity', '10-09T08:00', 'high', 1150000, 'Mặc áo giữ nhiệt và mang găng tay ấm.', 'pending'],
    ['tpl_sp_4', 'Săn hoàng hôn Đèo Ô Quy Hồ & thưởng thức Lẩu cá tầm', 'sapa', 'food', '10-09T16:30', 'high', 680000, 'Ngắm biển mây Tứ đại đỉnh đèo.', 'pending'],
    ['tpl_sp_5', 'Homestay view thung lũng ruộng bậc thang Tả Van (2 đêm)', 'sapa', 'stay', '10-08T13:00', 'medium', 1450000, 'Bao gồm tắm lá thuốc người Dao Đỏ.', 'pending'],
  ],
  pearl_island: [
    ['tpl_pq_1', 'Vé máy bay khứ hồi & xe đón Sân bay Quốc tế Phú Quốc', 'phuquoc', 'transport', '12-04T09:00', 'high', 2400000, 'Check-in online trước 24h.', 'done'],
    ['tpl_pq_2', 'Resort ven biển Dương Đông / Bãi Sao (3 đêm)', 'phuquoc', 'stay', '12-04T14:00', 'high', 3100000, 'Bao gồm buffet sáng hướng biển.', 'pending'],
    ['tpl_pq_3', 'Tour Cano 3 đảo Nam Đảo & lặn ngắm san hô Hòn Gầm Ghì', 'phuquoc', 'activity', '12-05T08:30', 'high', 950000, 'Chụp ảnh SUP & ăn trưa hải sản trên đảo.', 'pending'],
    ['tpl_pq_4', 'Cáp treo vượt biển Hòn Thơm & ngắm hoàng hôn Cầu Hôn', 'phuquoc', 'sightseeing', '12-06T14:30', 'high', 850000, 'Canh mặt trời lặn lúc 17:15 tại Sunset Town.', 'pending'],
    ['tpl_pq_5', 'Bún quậy Kiến Xây & chợ đêm hải sản Dương Đông', 'phuquoc', 'food', '12-06T19:30', 'medium', 550000, 'Thử nhum biển nướng mỡ hành và gỏi cá trích.', 'pending'],
  ],
};

function hydrateTemplateItems(rows, anchorYear) {
  return rows.map(([id, title, destination, category, monthDayTime, priority, estimatedCost, description, status]) => ({
    id,
    title,
    destination,
    category,
    deadline: `${anchorYear}-${monthDayTime}`,
    priority,
    estimatedCost,
    description,
    status,
  }));
}

export function getDefaultDemoPlans(anchorYear = new Date().getFullYear() + 1) {
  return hydrateTemplateItems(TEMPLATE_ITEM_SPECS.cross_vietnam, anchorYear);
}

export function getCuratedTemplatePlans(templateKey, anchorYear = new Date().getFullYear() + 1) {
  const meta = CURATED_TEMPLATES_META[templateKey] || CURATED_TEMPLATES_META.cross_vietnam;
  const rows = TEMPLATE_ITEM_SPECS[meta.key] || TEMPLATE_ITEM_SPECS.cross_vietnam;
  return {
    budgetCapVnd: meta.budgetCapVnd,
    plans: hydrateTemplateItems(rows, anchorYear),
  };
}

/**
 * BR-12: Computes great-circle Haversine distance (km) and chronological route legs across destinations.
 */
export function haversineKm(lat1, lng1, lat2, lng2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)) * 10) / 10;
}

export function computeItineraryRoute(plans) {
  const safePlans = Array.isArray(plans) ? plans : [];
  const chronological = [...safePlans]
    .filter((p) => p && DESTINATION_CATALOG[p.destination])
    .sort((a, b) => (new Date(a.deadline || 0).getTime() || 0) - (new Date(b.deadline || 0).getTime() || 0));

  const stops = [];
  for (const p of chronological) {
    const meta = DESTINATION_CATALOG[p.destination];
    const prev = stops.at(-1);
    const cost = Math.max(0, Number(p.estimatedCost) || 0);
    if (prev && prev.slug === meta.slug) {
      prev.activities.push(p.title);
      prev.stopBudgetVnd += cost;
    } else {
      stops.push({
        stopOrder: stops.length + 1,
        slug: meta.slug,
        name: meta.name,
        lat: meta.lat,
        lng: meta.lng,
        activities: [p.title],
        stopBudgetVnd: cost,
      });
    }
  }

  let totalDistanceKm = 0;
  const legs = [];
  for (let i = 1; i < stops.length; i += 1) {
    const from = stops[i - 1];
    const to = stops[i];
    const km = haversineKm(from.lat, from.lng, to.lat, to.lng);
    totalDistanceKm += km;
    legs.push({ from: from.name, to: to.name, distanceKm: km });
  }

  return {
    stops,
    legs,
    totalDistanceKm: Math.round(totalDistanceKm * 10) / 10,
  };
}

/**
 * BR-16: Multi-Criteria Smart Destination Recommender & Open-Meteo Weather Interpreter.
 */
export function recommendDestinations({ maxBudgetVnd = 10_000_000, days = 3, style = 'all' } = {}) {
  const budget = Math.max(0, Number(maxBudgetVnd) || 0);
  const numDays = Math.max(1, Number(days) || 3);

  return Object.values(DESTINATION_CATALOG)
    .filter((d) => {
      if (d.minBudgetVnd > budget) return false;
      if (style !== 'all' && !d.styles.includes(style)) return false;
      return true;
    })
    .map((d) => {
      const [minD, maxD] = d.idealDays;
      const dayScore = numDays >= minD && numDays <= maxD ? 30 : 15;
      const budgetHeadroom = Math.min(25, Math.round(((budget - d.minBudgetVnd) / Math.max(1, d.minBudgetVnd)) * 20));
      return {
        ...d,
        matchScore: Math.min(99, 45 + dayScore + budgetHeadroom),
      };
    })
    .sort((a, b) => b.matchScore - a.matchScore);
}

export function interpretWeatherCode(wmoCode, tempC = 26, rainProb = 15) {
  const code = Number(wmoCode) || 0;
  const temp = Math.round(Number(tempC) || 26);
  const rain = Math.round(Number(rainProb) || 0);

  let label = 'Nắng đẹp';
  let icon = '☀️';
  if (code >= 1 && code <= 3) {
    label = 'Ít mây, dịu mát';
    icon = '⛅';
  } else if (code >= 45 && code <= 48) {
    label = 'Sương mù nhẹ';
    icon = '🌫️';
  } else if (code >= 51 && code <= 67) {
    label = 'Mưa nhỏ rải rác';
    icon = '🌦️';
  } else if (code >= 71) {
    label = 'Mưa rào / Dông';
    icon = '⛈️';
  }

  let advice = '✨ Thời tiết thuận lợi cho lịch trình tham quan ngoài trời.';
  if (rain >= 55 || code >= 61) {
    advice = '☔ Xác suất mưa cao — nên mang ô/áo mưa và ưu tiên điểm trong nhà.';
  } else if (temp <= 18) {
    advice = '🧥 Trời se lạnh — nhớ chuẩn bị áo khoác giữ nhiệt khi đi sáng sớm/tối.';
  } else if (temp >= 32) {
    advice = '🕶️ Nắng gắt — nhớ thoa kem chống nắng SPF50+ và mang nước điện giải.';
  }

  return { tempC: temp, rainProb: rain, label, icon, advice };
}
