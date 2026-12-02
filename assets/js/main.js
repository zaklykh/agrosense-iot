(function () {
  // Cegah teks ligature ikon (mis. "water_drop") sempat terlihat sebelum font siap.
  const root = document.documentElement;
  const ready = function () { root.classList.add('icons-ready'); };
  if (document.fonts && document.fonts.load) {
    Promise.race([
      document.fonts.load('20px "Material Symbols Outlined"'),
      new Promise(function (r) { setTimeout(r, 1500); })
    ]).then(ready, ready);
  } else {
    ready();
  }
})();

(function () {
  const toggleBtn = document.getElementById('irrigation-toggle');
  const knob = document.getElementById('irrigation-knob');
  const badge = document.getElementById('irrigation-badge');
  const dot = document.getElementById('irrigation-dot');
  const statusText = document.getElementById('irrigation-status-text');
  const valveText = document.getElementById('irrigation-valve-text');

  if (toggleBtn) {
    toggleBtn.addEventListener('click', function () {
      const isChecked = toggleBtn.getAttribute('aria-checked') === 'true';
      const nextState = !isChecked;
      toggleBtn.setAttribute('aria-checked', String(nextState));

      if (nextState) {
        toggleBtn.classList.remove('bg-surface-container-high');
        toggleBtn.classList.add('bg-primary');
        knob.classList.remove('translate-x-0');
        knob.classList.add('translate-x-5');
        badge.classList.remove('bg-surface-container', 'text-on-surface-variant');
        badge.classList.add('bg-primary-fixed', 'text-on-primary-fixed');
        dot.classList.remove('bg-outline');
        dot.classList.add('bg-primary');
        statusText.textContent = 'Aktif';
        valveText.textContent = 'Terbuka (12 L/mnt)';
      } else {
        toggleBtn.classList.remove('bg-primary');
        toggleBtn.classList.add('bg-surface-container-high');
        knob.classList.remove('translate-x-5');
        knob.classList.add('translate-x-0');
        badge.classList.remove('bg-primary-fixed', 'text-on-primary-fixed');
        badge.classList.add('bg-surface-container', 'text-on-surface-variant');
        dot.classList.remove('bg-primary');
        dot.classList.add('bg-outline');
        statusText.textContent = 'Siaga';
        valveText.textContent = 'Tertutup';
      }
    });
  }

  const pills = document.querySelectorAll('.time-pill');
  const moistureLine = document.getElementById('moisture-line');
  const moistureArea = document.getElementById('moisture-area');
  const phLine = document.getElementById('ph-line');
  const phArea = document.getElementById('ph-area');

  const chartPresets = {
    '1J': {
      mLine: 'M40 82 C 130 80, 200 76, 280 74 C 360 72, 440 70, 520 68 C 600 67, 650 66, 700 66',
      pLine: 'M40 94 C 130 93, 200 95, 280 93 C 360 92, 440 93, 520 92 C 600 92, 650 92, 700 92'
    },
    '24J': {
      mLine: 'M40 120 C 110 115, 160 95, 220 100 C 280 105, 330 82, 390 85 C 450 88, 510 72, 570 78 C 630 84, 670 68, 700 66',
      pLine: 'M40 108 C 110 104, 160 112, 220 106 C 280 100, 330 104, 390 98 C 450 92, 510 96, 570 94 C 630 92, 670 95, 700 92'
    },
    '7H': {
      mLine: 'M40 135 C 120 110, 190 125, 260 95 C 340 75, 410 105, 490 82 C 560 65, 630 74, 700 66',
      pLine: 'M40 102 C 120 108, 190 98, 260 102 C 340 96, 410 100, 490 94 C 560 90, 630 93, 700 92'
    },
    '30H': {
      mLine: 'M40 142 C 120 130, 200 108, 280 116 C 360 124, 440 88, 520 92 C 600 96, 650 74, 700 66',
      pLine: 'M40 114 C 120 110, 200 104, 280 108 C 360 102, 440 96, 520 98 C 600 94, 650 93, 700 92'
    }
  };

  pills.forEach(function (pill) {
    pill.addEventListener('click', function () {
      pills.forEach(function (item) {
        item.classList.remove('bg-primary', 'text-on-primary', 'shadow-sm');
        item.classList.add('text-on-surface-variant');
      });
      pill.classList.add('bg-primary', 'text-on-primary', 'shadow-sm');
      pill.classList.remove('text-on-surface-variant');

      const preset = chartPresets[pill.getAttribute('data-range')];
      if (preset && moistureLine && moistureArea && phLine && phArea) {
        moistureLine.setAttribute('d', preset.mLine);
        moistureArea.setAttribute('d', preset.mLine + ' L 700 195 L 40 195 Z');
        phLine.setAttribute('d', preset.pLine);
        phArea.setAttribute('d', preset.pLine + ' L 700 195 L 40 195 Z');
      }
    });
  });
})();

(function () {
  const sidebar = document.querySelector('aside');
  const nav = sidebar && sidebar.querySelector('nav');
  const links = nav ? Array.from(nav.querySelectorAll('a[data-path]')) : [];
  const main = document.querySelector('main');

  if (!sidebar || !nav || !links.length || !main) return;

  sidebar.id = 'agrosense-sidebar';
  const indicator = document.createElement('span');
  indicator.className = 'nav-indicator';
  indicator.setAttribute('aria-hidden', 'true');
  nav.prepend(indicator);

  links.forEach(function (link) {
    const icon = link.querySelector('.material-symbols-outlined');
    const label = Array.from(link.childNodes)
      .filter(function (node) { return node !== icon; })
      .map(function (node) { return node.textContent; })
      .join('')
      .trim();
    if (icon) icon.setAttribute('aria-hidden', 'true');
    link.replaceChildren(
      ...(icon ? [icon] : []),
      Object.assign(document.createElement('span'), {
        className: 'nav-label',
        textContent: label
      })
    );
    link.setAttribute('aria-label', label);
    link.title = label;
  });

  const mobileQuery = window.matchMedia('(max-width: 767px)');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const STORE_KEY = 'agrosense:navIndex';

  // Tempatkan indikator di salah satu link. Kalau instant=true, tanpa transisi.
  function placeIndicator(index, instant) {
    const link = links[index];
    if (!link) return;
    if (instant) indicator.style.transition = 'none';
    if (mobileQuery.matches) {
      indicator.style.transform = 'translateX(' + index * 100 + '%)';
      indicator.style.height = '';
    } else {
      indicator.style.transform = 'translateY(' + link.offsetTop + 'px)';
      indicator.style.height = link.offsetHeight + 'px';
    }
    if (instant) {
      void indicator.offsetWidth; // paksa reflow supaya posisi "terkunci"
      indicator.style.transition = '';
    }
  }

  function readPrevIndex() {
    try {
      const v = parseInt(sessionStorage.getItem(STORE_KEY), 10);
      return Number.isInteger(v) && v >= 0 && v < links.length ? v : -1;
    } catch (e) { return -1; }
  }

  function activateRoute(isPageLoad) {
    const filename = decodeURIComponent(window.location.pathname.split('/').pop() || '').toLowerCase();
    const activeLink = links.find(function (link) {
      return decodeURIComponent(link.getAttribute('href') || '').toLowerCase() === filename;
    }) || links[0];
    const index = links.indexOf(activeLink);

    links.forEach(function (link) {
      if (link === activeLink) {
        link.setAttribute('aria-current', 'page');
      } else {
        link.removeAttribute('aria-current');
      }
    });

    if (isPageLoad) {
      // Halaman baru = DOM baru, jadi indikator selalu mulai dari posisi 0 (atas).
      // Itu penyebab animasi "turun dari atas". Solusi: mulai dari posisi menu
      // di halaman sebelumnya (disimpan di sessionStorage), lalu geser ke menu aktif.
      const prev = readPrevIndex();
      if (prev >= 0 && prev !== index && !reduceMotion.matches) {
        placeIndicator(prev, true);
        requestAnimationFrame(function () {
          requestAnimationFrame(function () { placeIndicator(index, false); });
        });
      } else {
        placeIndicator(index, true);
      }
      try { sessionStorage.setItem(STORE_KEY, String(index)); } catch (e) {}
    } else {
      placeIndicator(index, true); // resize: langsung, tanpa animasi
    }
  }

  window.addEventListener('resize', function () {
    activateRoute(false);
  });
  activateRoute(true);
})();
