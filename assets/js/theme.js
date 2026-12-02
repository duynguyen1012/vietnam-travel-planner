document.addEventListener('DOMContentLoaded', () => {
  // 0. Register Offline-First PWA Service Worker when served over HTTP(S)
  if ('serviceWorker' in navigator && window.location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }

  // 1. GPU-Accelerated Top Reading / Scroll Progress Bar
  const progressBar = document.createElement('div');
  progressBar.id = 'scroll-progress-bar';
  progressBar.className = 'scroll-progress-bar';
  progressBar.setAttribute('aria-hidden', 'true');
  document.body.prepend(progressBar);

  // 2. Smooth Back-to-Top Floating Button
  const topBtn = document.createElement('button');
  topBtn.type = 'button';
  topBtn.id = 'scroll-top-btn';
  topBtn.className = 'scroll-top-btn';
  topBtn.innerHTML = '<i class="fas fa-arrow-up"></i>';
  topBtn.setAttribute('aria-label', 'Cuộn mượt lên đầu trang');
  topBtn.title = 'Lên đầu trang';
  document.body.appendChild(topBtn);

  topBtn.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  let ticking = false;
  function onScrollFrame() {
    const docEl = document.documentElement;
    const maxScroll = docEl.scrollHeight - docEl.clientHeight;
    const ratio = maxScroll > 0 ? Math.min(1, Math.max(0, window.scrollY / maxScroll)) : 0;
    progressBar.style.transform = `scaleX(${ratio})`;
    if (window.scrollY > 360) {
      topBtn.classList.add('visible');
    } else {
      topBtn.classList.remove('visible');
    }
    ticking = false;
  }

  window.addEventListener(
    'scroll',
    () => {
      if (!ticking) {
        window.requestAnimationFrame(onScrollFrame);
        ticking = true;
      }
    },
    { passive: true }
  );
  onScrollFrame();

  // 3. Persistent Dark / Light Theme Toggle + Broadcast to Charts & Widgets
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'theme-toggle-btn';
  btn.innerHTML = '<i class="fas fa-moon"></i>';
  btn.setAttribute('aria-label', 'Chuyển đổi chế độ Sáng / Tối');
  btn.title = 'Chế độ Sáng / Tối';
  document.body.appendChild(btn);

  const currentTheme = localStorage.getItem('theme');
  if (currentTheme === 'dark') {
    document.body.classList.add('dark-mode');
    btn.innerHTML = '<i class="fas fa-sun"></i>';
  }

  btn.addEventListener('click', () => {
    document.body.classList.toggle('dark-mode');
    const isDark = document.body.classList.contains('dark-mode');
    btn.innerHTML = isDark ? '<i class="fas fa-sun"></i>' : '<i class="fas fa-moon"></i>';
    localStorage.setItem('theme', isDark ? 'dark' : 'light');
    window.dispatchEvent(new CustomEvent('themechange', { detail: { theme: isDark ? 'dark' : 'light' } }));
  });
});
