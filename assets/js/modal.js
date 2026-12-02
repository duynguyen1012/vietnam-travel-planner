const HERO_FALLBACK_BY_SLUG = {
  halong: 'assets/img/halong.jpeg',
  hoian: 'assets/img/hoian.jpg',
  sapa: 'assets/img/sapa.jpg',
  phuquoc: 'assets/img/phuquoc.avif',
  danang: 'assets/img/danang.jpg',
  ninhbinh: 'assets/img/ninhbinh.jpg',
};

function inferPageDestinationSlug() {
  const path = (window.location.pathname || '').toLowerCase();
  for (const slug of ['halong', 'hoian', 'sapa', 'phuquoc', 'danang', 'ninhbinh']) {
    if (path.includes(slug)) return slug;
  }
  return 'other';
}

function createModalMarkup() {
  if (document.getElementById('tour-modal-container')) return;
  const modalHTML = `
    <div id="tour-modal-container" class="tour-modal" onclick="closeTourModal(event)" role="dialog" aria-modal="true" aria-labelledby="tm-title">
      <div class="tour-modal-content" onclick="event.stopPropagation()">
        <button class="tour-modal-close" type="button" aria-label="Đóng hộp thoại" onclick="closeTourModal(event)">&times;</button>
        <img id="tm-img" class="tour-modal-img" src="" alt="Hình ảnh địa danh">
        <div class="tour-modal-body">
          <h3 id="tm-title" class="tour-modal-title"></h3>
          <div class="tour-modal-highlight" id="tm-adv"></div>
          <p id="tm-desc" class="tour-modal-desc"></p>
          <div class="tour-modal-time">
            <i class="fas fa-clock"></i> <span id="tm-time"></span>
          </div>
          <div style="margin-top: 1.25rem; display: flex; justify-content: flex-end;">
            <a id="tm-plan-link" href="planner.html" class="btn-primary" style="padding: 10px 20px; font-size: 0.9rem; border-radius: 12px;">
              <i class="fas fa-calendar-plus" style="margin-right: 8px;"></i> Thêm điểm này vào Lịch trình
            </a>
          </div>
        </div>
      </div>
    </div>
  `;
  document.body.insertAdjacentHTML('beforeend', modalHTML);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeTourModal();
  });
}

function openTourModal(element) {
  createModalMarkup();

  const title = element.getAttribute('data-title') || 'Điểm tham quan';
  const img = element.getAttribute('data-img') || '';
  const desc = element.getAttribute('data-desc');
  const time = element.getAttribute('data-time');
  const adv = element.getAttribute('data-adv');
  const slug = inferPageDestinationSlug();

  document.getElementById('tm-title').textContent = title;
  const imgEl = document.getElementById('tm-img');
  const fallbackHero = HERO_FALLBACK_BY_SLUG[slug] || 'assets/img/halong.jpeg';
  imgEl.onerror = function () {
    this.onerror = null;
    this.src = fallbackHero;
  };
  imgEl.src = img || fallbackHero;
  document.getElementById('tm-desc').textContent = desc || 'Thông tin đang cập nhật...';
  document.getElementById('tm-time').textContent = time || 'Linh hoạt sáng hoặc chiều';

  const planLink = document.getElementById('tm-plan-link');
  if (planLink) {
    const params = new URLSearchParams({
      dest: slug,
      title: title,
      note: time || '',
    });
    planLink.href = `planner.html?${params.toString()}`;
  }

  const advEl = document.getElementById('tm-adv');
  if (adv) {
    advEl.textContent = adv;
    advEl.style.display = 'block';
  } else {
    advEl.style.display = 'none';
  }

  const modal = document.getElementById('tour-modal-container');
  modal.style.display = 'flex';
  setTimeout(() => modal.classList.add('show'), 10);
  document.body.style.overflow = 'hidden';
}

function closeTourModal(event) {
  if (event) event.stopPropagation();
  const modal = document.getElementById('tour-modal-container');
  if (modal) {
    modal.classList.remove('show');
    setTimeout(() => {
      modal.style.display = 'none';
      document.body.style.overflow = '';
    }, 300);
  }
}
