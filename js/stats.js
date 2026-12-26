

(function () {
  'use strict';

  var SOURCES = [
    { url: 'data/wisata.geojson', valueId: 'statWisata', metaId: 'statusWisata' },
    { url: 'data/rth.geojson', valueId: 'statRth', metaId: 'statusRth' },
    { url: 'data/transportasi.geojson', valueId: 'statTransportasi', metaId: 'statusTransportasi' }
  ];

  function countValidPointFeatures(data) {
    if (!data || data.type !== 'FeatureCollection' || !Array.isArray(data.features)) {
      throw new Error('Format GeoJSON tidak valid');
    }
    return data.features.filter(function (f) {
      return (
        f &&
        f.type === 'Feature' &&
        f.geometry &&
        f.geometry.type === 'Point' &&
        Array.isArray(f.geometry.coordinates) &&
        f.geometry.coordinates.length >= 2 &&
        typeof f.geometry.coordinates[0] === 'number' &&
        typeof f.geometry.coordinates[1] === 'number'
      );
    }).length;
  }

  function loadStats() {
    SOURCES.forEach(function (src) {
      var valEl = document.getElementById(src.valueId);
      var metaEl = document.getElementById(src.metaId);
      if (!valEl || !metaEl) return;

      fetch(src.url)
        .then(function (res) {
          if (!res.ok) throw new Error('HTTP ' + res.status);
          return res.json();
        })
        .then(function (data) {
          var count = countValidPointFeatures(data);
          valEl.textContent = String(count);
          metaEl.textContent = 'Klik untuk lihat di peta';
          metaEl.classList.remove('is-error');
          metaEl.classList.add('is-ok');
        })
        .catch(function () {
          valEl.textContent = '—';
          metaEl.textContent = 'Buka via Live Server untuk memuat';
          metaEl.classList.remove('is-ok');
          metaEl.classList.add('is-error');
        });
    });
  }

  document.addEventListener('DOMContentLoaded', loadStats);
})();
