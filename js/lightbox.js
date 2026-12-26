/* ==========================================================================
   Trenggalekku — Lightbox Popup untuk Gambar (Destinasi & Popup Peta)
   ========================================================================== */

(function () {
  'use strict';

  var modal = null;
  var imgEl = null;
  var captionEl = null;
  var counterEl = null;
  var prevBtn = null;
  var nextBtn = null;
  var closeBtn = null;
  var gallery = [];
  var currentIndex = 0;

  function ensureModal() {
    if (modal) return;

    modal = document.createElement('div');
    modal.className = 'lightbox';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-label', 'Pratinjau gambar');
    modal.hidden = true;

    modal.innerHTML =
      '<div class="lightbox__backdrop" data-lightbox-close></div>' +
      '<div class="lightbox__dialog">' +
        '<button type="button" class="lightbox__close" data-lightbox-close aria-label="Tutup pratinjau gambar">' +
          '<i class="fa-solid fa-xmark" aria-hidden="true"></i>' +
        '</button>' +
        '<button type="button" class="lightbox__nav lightbox__nav--prev" data-lightbox-prev aria-label="Gambar sebelumnya">' +
          '<i class="fa-solid fa-chevron-left" aria-hidden="true"></i>' +
        '</button>' +
        '<figure class="lightbox__figure">' +
          '<img class="lightbox__img" src="" alt="" />' +
          '<figcaption class="lightbox__meta">' +
            '<span class="lightbox__caption"></span>' +
            '<span class="lightbox__counter"></span>' +
          '</figcaption>' +
        '</figure>' +
        '<button type="button" class="lightbox__nav lightbox__nav--next" data-lightbox-next aria-label="Gambar berikutnya">' +
          '<i class="fa-solid fa-chevron-right" aria-hidden="true"></i>' +
        '</button>' +
      '</div>';

    document.body.appendChild(modal);

    imgEl = modal.querySelector('.lightbox__img');
    captionEl = modal.querySelector('.lightbox__caption');
    counterEl = modal.querySelector('.lightbox__counter');
    prevBtn = modal.querySelector('[data-lightbox-prev]');
    nextBtn = modal.querySelector('[data-lightbox-next]');
    closeBtn = modal.querySelector('.lightbox__close');

    modal.querySelectorAll('[data-lightbox-close]').forEach(function (el) {
      el.addEventListener('click', close);
    });

    prevBtn.addEventListener('click', function () {
      step(-1);
    });

    nextBtn.addEventListener('click', function () {
      step(1);
    });

    document.addEventListener('keydown', function (evt) {
      if (!modal || modal.hidden) return;
      if (evt.key === 'Escape') {
        close();
      } else if (evt.key === 'ArrowLeft' && gallery.length > 1) {
        step(-1);
      } else if (evt.key === 'ArrowRight' && gallery.length > 1) {
        step(1);
      }
    });
  }

  function render() {
    var item = gallery[currentIndex];
    if (!item) return;

    imgEl.src = item.src;
    imgEl.alt = item.alt;
    captionEl.textContent = item.caption || item.alt || '';
    counterEl.textContent = gallery.length > 1 ? currentIndex + 1 + ' / ' + gallery.length : '';

    var showNav = gallery.length > 1;
    prevBtn.hidden = !showNav;
    nextBtn.hidden = !showNav;
  }

  function openFromImage(clickedImg) {
    ensureModal();

    var isFeatured = clickedImg.classList.contains('featured-card__img');
    if (isFeatured) {
      var imgs = Array.prototype.slice.call(
        document.querySelectorAll('.featured-card__img:not([hidden])')
      );
      gallery = imgs.map(function (el) {
        var card = el.closest('.featured-card');
        var locEl = card ? card.querySelector('.featured-card__loc') : null;
        var titleEl = card ? card.querySelector('.featured-card__title') : null;
        var title = titleEl ? titleEl.textContent.trim() : el.alt;
        var loc = locEl ? locEl.textContent.trim() : '';
        var caption = loc && loc !== 'Data belum tersedia' ? title + ' — ' + loc : title;
        return {
          src: el.currentSrc || el.src,
          alt: el.alt || title,
          caption: caption
        };
      });
      currentIndex = Math.max(0, imgs.indexOf(clickedImg));
    } else {
      gallery = [
        {
          src: clickedImg.currentSrc || clickedImg.src,
          alt: clickedImg.alt || 'Foto lokasi',
          caption: clickedImg.alt || 'Foto lokasi'
        }
      ];
      currentIndex = 0;
    }

    render();
    modal.hidden = false;
    document.body.classList.add('lightbox-open');
    window.requestAnimationFrame(function () {
      modal.classList.add('is-open');
      if (closeBtn) closeBtn.focus();
    });
  }

  function step(delta) {
    if (gallery.length <= 1) return;
    currentIndex = (currentIndex + delta + gallery.length) % gallery.length;
    render();
  }

  function close() {
    if (!modal || modal.hidden) return;
    modal.classList.remove('is-open');
    document.body.classList.remove('lightbox-open');
    window.setTimeout(function () {
      if (modal && !modal.classList.contains('is-open')) {
        modal.hidden = true;
        imgEl.src = '';
      }
    }, 180);
  }

  // Event delegation agar gambar dinamis (kartu GeoJSON & popup Leaflet) otomatis aktif
  document.addEventListener('click', function (evt) {
    var img = evt.target && evt.target.closest
      ? evt.target.closest('.featured-card__img, .popup-card__img')
      : null;
    if (!img || img.hidden) return;
    evt.preventDefault();
    openFromImage(img);
  });

  // Dukungan aksesibilitas keyboard (Enter/Spasi pada gambar kartu)
  document.addEventListener('keydown', function (evt) {
    if (evt.key !== 'Enter' && evt.key !== ' ') return;
    var img = evt.target && evt.target.closest
      ? evt.target.closest('.featured-card__img, .popup-card__img')
      : null;
    if (!img || img.hidden) return;
    evt.preventDefault();
    openFromImage(img);
  });

  window.ExploreLightbox = {
    open: openFromImage,
    close: close
  };
})();
