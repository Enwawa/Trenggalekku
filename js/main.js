/* ==========================================================================
   Trenggalekku — Inisialisasi Utama UI & Aplikasi
   ========================================================================== */

(function () {
  'use strict';

  window.ExploreState = {
    lastUserLocation: null
  };

  var scrollRafId = null;

  function slowScrollTo(targetEl) {
  if (!targetEl) return;

  var navbar = document.getElementById('navMenu');
  var offset = navbar ? navbar.offsetHeight : 0;

  var startY = window.pageYOffset;
  var rectTop = targetEl.getBoundingClientRect().top;

  var maxScroll = Math.max(
    0,
    document.documentElement.scrollHeight - window.innerHeight
  );

  var targetY = targetEl.id === 'beranda'
    ? 0
    : Math.min(
        maxScroll,
        Math.max(0, startY + rectTop - offset)
      );

  var reduceMotion = window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  window.scrollTo({
    top: targetY,
    behavior: reduceMotion ? 'auto' : 'smooth'
  });

  // Memperbarui URL tanpa menyebabkan halaman melompat
  if (window.history && window.history.replaceState && targetEl.id) {
    window.history.replaceState(null, '', '#' + targetEl.id);
  }
}

  function setupSmoothAnchorLinks() {
    var anchors = Array.prototype.slice.call(
      document.querySelectorAll('.navbar a[href^="#"]')
    );
    anchors.forEach(function (anchor) {
      anchor.addEventListener('click', function (evt) {
        var href = anchor.getAttribute('href');
        if (!href || href === '#') return;
        var target = document.querySelector(href);
        if (!target) return;
        evt.preventDefault();
        slowScrollTo(target);
      });
    });
  }

  function setupNavbar() {
    var navbar = document.getElementById('navbar');
    var toggle = document.getElementById('navToggle');
    var menu = document.getElementById('navMenu');
    var links = Array.prototype.slice.call(document.querySelectorAll('.nav__link'));

    if (navbar) {
      window.addEventListener('scroll', function () {
        navbar.classList.toggle('scrolled', window.scrollY > 12);
      }, { passive: true });
    }

    if (toggle && menu) {
      toggle.addEventListener('click', function () {
        var isOpen = menu.classList.toggle('open');
        toggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
        var icon = toggle.querySelector('i');
        if (icon) {
          icon.className = isOpen ? 'fa-solid fa-xmark' : 'fa-solid fa-bars';
        }
      });

      menu.querySelectorAll('a').forEach(function (link) {
        link.addEventListener('click', function () {
          menu.classList.remove('open');
          toggle.setAttribute('aria-expanded', 'false');
          var icon = toggle.querySelector('i');
          if (icon) icon.className = 'fa-solid fa-bars';
        });
      });
    }

    // Active nav highlight saat scroll
    var sections = links
      .map(function (link) {
        var id = link.getAttribute('href');
        return id && id.charAt(0) === '#' ? document.querySelector(id) : null;
      })
      .filter(Boolean);

    if ('IntersectionObserver' in window && sections.length > 0) {
      var observer = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (!entry.isIntersecting) return;
            var targetId = '#' + entry.target.id;
            links.forEach(function (l) {
              l.classList.toggle('active', l.getAttribute('href') === targetId);
            });
          });
        },
        { rootMargin: '-40% 0px -50% 0px', threshold: 0 }
      );
      sections.forEach(function (sec) { observer.observe(sec); });
    }
  }

  function setupDrawer() {
    var drawer = document.getElementById('mapDrawer');
    var toggleBtn = document.getElementById('drawerToggleBtn');
    var closeBtn = document.getElementById('drawerCloseBtn');
    var backdrop = document.getElementById('drawerBackdrop');
    if (!drawer) return;

    var isMobile = function () {
      return window.innerWidth <= 880;
    };

    function refreshMapSize() {
      window.setTimeout(function () {
        if (window.ExploreMap && typeof window.ExploreMap.invalidateSize === 'function') {
          window.ExploreMap.invalidateSize();
        }
      }, 280);
    }

    function setOpen(open) {
      document.body.classList.toggle('drawer-collapsed', !open && !isMobile());
      drawer.classList.toggle('is-open', open && isMobile());
      if (backdrop) {
        backdrop.hidden = !(open && isMobile());
      }
      if (toggleBtn) {
        toggleBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      }
      refreshMapSize();
    }

    // State awal: terbuka di desktop, tertutup di mobile agar peta langsung lega
    setOpen(!isMobile());

    if (toggleBtn) {
      toggleBtn.addEventListener('click', function () {
        var currentlyOpen = isMobile()
          ? drawer.classList.contains('is-open')
          : !document.body.classList.contains('drawer-collapsed');
        setOpen(!currentlyOpen);
      });
    }

    if (closeBtn) {
      closeBtn.addEventListener('click', function () {
        setOpen(false);
      });
    }

    if (backdrop) {
      backdrop.addEventListener('click', function () {
        setOpen(false);
      });
    }

    window.addEventListener('resize', function () {
      if (isMobile()) {
        document.body.classList.remove('drawer-collapsed');
        if (backdrop) backdrop.hidden = !drawer.classList.contains('is-open');
      } else {
        drawer.classList.remove('is-open');
        if (backdrop) backdrop.hidden = true;
      }
      refreshMapSize();
    }, { passive: true });
  }

  function setupFooterYear() {
    var yearEl = document.getElementById('footerYear');
    if (yearEl) {
      yearEl.textContent = String(new Date().getFullYear());
    }
  }

  document.addEventListener('DOMContentLoaded', function () {
    setupNavbar();
    setupSmoothAnchorLinks();
    setupDrawer();
    setupFooterYear();

    // Hanya inisialisasi peta jika elemen #map tersedia (halaman peta.html)
    if (document.getElementById('map') && window.ExploreMap) {
      window.ExploreMap.init();
    }
  });
})();
