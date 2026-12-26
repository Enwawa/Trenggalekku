/* ==========================================================================
   Trenggalekku — Destinasi Unggulan (6 kartu foto)
   ========================================================================== */

(function () {
  'use strict';

  var GEOJSON_URL = 'data/wisata.geojson';

  // Daftar 6 foto yang tersedia di folder assets/images/ (nama & ekstensi persis)
  var FEATURED_ITEMS = [
    { nama: 'Hutan Mangrove', aliases: ['Hutan Mangrove', 'Hutan Mangrove Pancer Cengkrong'], image: 'assets/images/HutanMangrove.jpg' },
    { nama: 'Jurug Waru', aliases: ['Jurug Waru', 'Air Terjun Jurug Waru'], image: 'assets/images/JurugWaru.jpg' },
    { nama: 'Pantai Kebo', aliases: ['Pantai Kebo'], image: 'assets/images/PantaiKebo.jpg' },
    { nama: 'Pantai Kuyon', aliases: ['Pantai Kuyon'], image: 'assets/images/PantaiKuyon.jpeg' },
    { nama: 'Pantai Rajaan', aliases: ['Pantai Rajaan'], image: 'assets/images/PantaiRajaan.jpg' },
    { nama: 'Tebing Lingga', aliases: ['Tebing Lingga', 'Wisata Tebing Lingga'], image: 'assets/images/TebingLingga.jpg' }
  ];

  function getFirstSentence(text) {
    if (!text) return 'Data belum tersedia';
    var trimmed = String(text).trim();
    var match = trimmed.match(/^.*?[.!?](?:\s|$)/);
    return match ? match[0].trim() : trimmed;
  }

  function normalizeName(value) {
    return String(value || '')
      .toLowerCase()
      .replace(/\s+/g, ' ')
      .trim();
  }

  function findFeatureByItem(features, item) {
    var candidates = (item.aliases && item.aliases.length ? item.aliases : [item.nama]).map(normalizeName);
    return (
      features.find(function (feat) {
        var name = feat && feat.properties && feat.properties.nama;
        return candidates.indexOf(normalizeName(name)) !== -1;
      }) || null
    );
  }

  function createCard(item, matchedFeature) {
    var hasGeoData = Boolean(matchedFeature && matchedFeature.properties);
    var props = hasGeoData ? matchedFeature.properties : {};
    var nama = hasGeoData && props.nama ? props.nama : item.nama;
    var kecamatanText = hasGeoData && props.kecamatan ? 'Kec. ' + props.kecamatan : 'Data belum tersedia';
    var deskripsiText = hasGeoData && props.deskripsi ? getFirstSentence(props.deskripsi) : 'Data belum tersedia di GeoJSON.';

    var card = document.createElement('article');
    card.className = 'featured-card';

    // Foto rasio 4:3 + placeholder fallback jika gagal dimuat
    var media = document.createElement('div');
    media.className = 'featured-card__media';

    var placeholder = document.createElement('div');
    placeholder.className = 'featured-card__placeholder';
    placeholder.setAttribute('aria-hidden', 'true');
    placeholder.innerHTML =
      '<i class="fa-solid fa-image"></i>' +
      '<span>' + item.image.replace('assets/images/', '') + '</span>';

    var img = document.createElement('img');
    img.className = 'featured-card__img';
    img.src = item.image;
    img.alt = nama;
    img.loading = 'lazy';
    img.tabIndex = 0;
    img.setAttribute('role', 'button');
    img.setAttribute('aria-label', 'Perbesar foto ' + nama);
    img.title = 'Klik untuk memperbesar foto';
    img.addEventListener('error', function () {
      img.hidden = true;
      media.classList.add('is-placeholder');
    });

    media.appendChild(placeholder);
    media.appendChild(img);

    // Isi kartu
    var body = document.createElement('div');
    body.className = 'featured-card__body';

    var loc = document.createElement('p');
    loc.className = 'featured-card__loc' + (hasGeoData ? '' : ' is-missing');
    loc.innerHTML = '<i class="fa-solid fa-location-dot" aria-hidden="true"></i> ';
    loc.appendChild(document.createTextNode(kecamatanText));

    var title = document.createElement('h3');
    title.className = 'featured-card__title';
    title.textContent = nama;

    var desc = document.createElement('p');
    desc.className = 'featured-card__desc' + (hasGeoData ? '' : ' is-missing');
    desc.textContent = deskripsiText;

    var action;
    if (hasGeoData && props.id != null) {
      action = document.createElement('a');
      action.className = 'btn btn--primary btn--sm featured-card__btn';
      action.href = 'peta.html?fokus=wisata-' + encodeURIComponent(props.id);
      action.innerHTML = '<i class="fa-solid fa-map-location-dot" aria-hidden="true"></i> <span>Lihat di Peta</span>';
    } else {
      action = document.createElement('button');
      action.type = 'button';
      action.className = 'btn btn--sm featured-card__btn featured-card__btn--disabled';
      action.disabled = true;
      action.title = 'Lokasi belum tersedia di data/wisata.geojson';
      action.innerHTML = '<i class="fa-solid fa-map-location-dot" aria-hidden="true"></i> <span>Lihat di Peta</span>';
    }

    body.appendChild(loc);
    body.appendChild(title);
    body.appendChild(desc);
    body.appendChild(action);

    card.appendChild(media);
    card.appendChild(body);
    return card;
  }

  function loadFeatured() {
    var grid = document.getElementById('featuredGrid');
    if (!grid) return;

    fetch(GEOJSON_URL)
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
      .then(function (data) {
        var features =
          data && data.type === 'FeatureCollection' && Array.isArray(data.features)
            ? data.features
            : [];

        grid.innerHTML = '';
        FEATURED_ITEMS.forEach(function (item) {
          var match = findFeatureByItem(features, item);
          grid.appendChild(createCard(item, match));
        });
      })
      .catch(function () {
        // Tetap tampilkan ke-6 foto tanpa mengarang atribut GeoJSON
        grid.innerHTML = '';
        FEATURED_ITEMS.forEach(function (item) {
          grid.appendChild(createCard(item, null));
        });
      });
  }

  document.addEventListener('DOMContentLoaded', loadFeatured);
})();
