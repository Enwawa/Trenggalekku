
window.ExploreMap = (function () {
  'use strict';

  var DEFAULT_CENTER = [-8.165, 111.64];
  var DEFAULT_ZOOM = 11;

  var DATA_SOURCES = [
    {
      key: 'wisata',
      label: 'Wisata',
      url: 'data/wisata.geojson',
      iconClass: 'fa-solid fa-umbrella-beach',
      pinClass: 'marker-pin--wisata',
      headerClass: 'popup-card__header--wisata',
      statValueEl: 'statWisata',
      statMetaEl: 'statusWisata'
    },
    {
      key: 'rth',
      label: 'Ruang Terbuka Hijau',
      url: 'data/rth.geojson',
      iconClass: 'fa-solid fa-tree',
      pinClass: 'marker-pin--rth',
      headerClass: 'popup-card__header--rth',
      statValueEl: 'statRth',
      statMetaEl: 'statusRth'
    },
    {
      key: 'transportasi',
      label: 'Transportasi Publik',
      url: 'data/transportasi.geojson',
      iconClass: 'fa-solid fa-bus',
      pinClass: 'marker-pin--transportasi',
      headerClass: 'popup-card__header--transportasi',
      statValueEl: 'statTransportasi',
      statMetaEl: 'statusTransportasi'
    }
  ];

  var BOUNDARY_URL = 'data/Kabupaten_Trenggalek-KAB_KOTA.geojson';

  var map = null;
  var batasWilayahLayer = null;
  var wisataLayer = null;
  var rthLayer = null;
  var transportasiLayer = null;
  var layerMap = {};
  var layerControl = null;
  var allEntries = [];
  var highlightedEl = null;
  var loadStates = {};
  var boundsFitted = false;

  function init() {
    map = L.map('map', {
      center: DEFAULT_CENTER,
      zoom: DEFAULT_ZOOM,
      zoomControl: true,
      scrollWheelZoom: true
    });

    // Basemap OpenStreetMap
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors'
    }).addTo(map);

    // Scale control (metrik)
    L.control.scale({ metric: true, imperial: false, position: 'bottomleft' }).addTo(map);

    // Legend / Legenda Peta
    addLegendControl();

    // Inisialisasi modul Routing dengan instance map
    if (window.ExploreRouting) {
      window.ExploreRouting.init(map);
    }

    // Inisialisasi modul Pencarian & Filter
    if (window.ExploreSearch) {
      window.ExploreSearch.init({
        onSelect: focusLocation,
        onFilter: applyCategoryFilter
      });
    }

    // Tombol Reset Posisi Peta
    var resetBtn = document.getElementById('resetViewBtn');
    if (resetBtn) {
      resetBtn.addEventListener('click', resetMapView);
    }

    // Pastikan Leaflet.ajax.js tersedia
    if (typeof L.geoJson.ajax !== 'function') {
      updateGlobalStatus('error', 'Plugin Leaflet.ajax.js gagal dimuat. Pastikan file js/L.GeoJSON.AJAX.js tersedia.');
      return;
    }

    // Pane khusus agar poligon batas selalu di bawah marker & popup
    map.createPane('batasPane');
    map.getPane('batasPane').style.zIndex = 350;

    // Muat batas wilayah Kabupaten Trenggalek menggunakan Leaflet.ajax.js
    batasWilayahLayer = L.geoJson.ajax(BOUNDARY_URL, {
      dataType: 'json',
      pane: 'batasPane',
      interactive: false,
      style: {
        color: '#14532d',
        weight: 2.5,
        opacity: 0.9,
        dashArray: '8, 5',
        fillColor: '#2ea05a',
        fillOpacity: 0.06
      }
    });
    batasWilayahLayer.on('data:progress', function (evt) {
      if (evt && evt.error) {
        console.error('[Trenggalekku] Gagal memuat batas wilayah:', evt.error);
      }
    });
    batasWilayahLayer.on('data:loaded', function () {
      if (batasWilayahLayer.getLayers().length > 0 && !boundsFitted) {
        // Jika belum ada marker yang difokuskan via ?fokus=, bingkai ke wilayah Trenggalek
        if (!hasFocusParamInUrl() && getInitialCategoryFromUrl() === 'all') {
          var b = batasWilayahLayer.getBounds();
          if (b.isValid()) {
            map.fitBounds(b, { padding: [24, 24] });
          }
        }
      }
    });
    batasWilayahLayer.addTo(map);

    // Muat ketiga file GeoJSON secara dinamis menggunakan Leaflet.ajax.js
    DATA_SOURCES.forEach(function (src) {
      loadStates[src.key] = { status: 'loading', count: 0, error: null };
      var layer = createAjaxLayer(src);
      layerMap[src.key] = layer;
      layer.addTo(map);
    });

    wisataLayer = layerMap.wisata;
    rthLayer = layerMap.rth;
    transportasiLayer = layerMap.transportasi;

    // Layer Control bawaan Leaflet untuk mengaktifkan / menonaktifkan masing-masing layer
    var overlays = {
      '<span style="color:#000000;font-weight:700;">&#8213;</span> Batas Kab. Trenggalek': batasWilayahLayer,
      '<span style="color:#16a34a;font-weight:600;">&#9679;</span> Wisata': wisataLayer,
      '<span style="color:#0284c7;font-weight:600;">&#9679;</span> Ruang Terbuka Hijau': rthLayer,
      '<span style="color:#ea580c;font-weight:600;">&#9679;</span> Transportasi Publik': transportasiLayer
    };
    layerControl = L.control.layers(null, overlays, { collapsed: false, position: 'topright' }).addTo(map);

    // Dukungan filter awal dari query string URL, misal: peta.html?kategori=wisata
    var initialKategori = getInitialCategoryFromUrl();
    if (initialKategori !== 'all' && window.ExploreSearch) {
      window.ExploreSearch.setFilter(initialKategori);
    }

    // Sinkronkan statistik & fitBounds
    updateGlobalStatus('loading', 'Memuat ketiga layer GeoJSON melalui Leaflet.ajax.js…');

    return map;
  }

  function getInitialCategoryFromUrl() {
    try {
      var params = new URLSearchParams(window.location.search);
      var k = (params.get('kategori') || '').toLowerCase();
      if (k === 'wisata' || k === 'rth' || k === 'transportasi') {
        return k;
      }
    } catch (e) {
      // Abaikan jika browser tidak mendukung URLSearchParams
    }
    return 'all';
  }

  function validateGeoJSON(data, sourceLabel) {
    if (!data || typeof data !== 'object') {
      throw new Error('Data GeoJSON ' + sourceLabel + ' kosong atau tidak berbentuk objek JSON.');
    }
    if (data.type !== 'FeatureCollection' || !Array.isArray(data.features)) {
      throw new Error('Format GeoJSON ' + sourceLabel + ' tidak valid (harus FeatureCollection).');
    }

    var validFeatures = [];
    var invalidCount = 0;

    data.features.forEach(function (feat) {
      var isValid =
        feat &&
        feat.type === 'Feature' &&
        feat.geometry &&
        feat.geometry.type === 'Point' &&
        Array.isArray(feat.geometry.coordinates) &&
        feat.geometry.coordinates.length >= 2 &&
        typeof feat.geometry.coordinates[0] === 'number' &&
        typeof feat.geometry.coordinates[1] === 'number' &&
        isFinite(feat.geometry.coordinates[0]) &&
        isFinite(feat.geometry.coordinates[1]) &&
        Math.abs(feat.geometry.coordinates[0]) <= 180 &&
        Math.abs(feat.geometry.coordinates[1]) <= 90;

      if (isValid) {
        validFeatures.push(feat);
      } else {
        invalidCount += 1;
      }
    });

    if (data.features.length > 0 && validFeatures.length === 0) {
      throw new Error('Seluruh fitur dalam ' + sourceLabel + ' memiliki geometri tidak valid.');
    }

    return {
      type: 'FeatureCollection',
      features: validFeatures,
      _invalidCount: invalidCount
    };
  }

  function createCategoryIcon(src) {
    return L.divIcon({
      className: 'custom-marker',
      html: '<div class="marker-pin ' + src.pinClass + '"><i class="' + src.iconClass + '" aria-hidden="true"></i></div>',
      iconSize: [34, 34],
      iconAnchor: [17, 34],
      popupAnchor: [0, -30]
    });
  }

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function buildPopupNode(feature, latlng, src) {
    var p = feature.properties || {};
    var nama = p.nama || 'Data belum tersedia';
    var kategori = p.kategori || src.label;
    var kecamatan = p.kecamatan || 'Data belum tersedia';
    var alamat = p.alamat || 'Data belum tersedia';
    var deskripsi = p.deskripsi || 'Data belum tersedia';
    var sumber = p.sumber || 'Data belum tersedia';
    var lat = latlng.lat;
    var lon = latlng.lng;

    var fasilitasHtml = '';
    if (Array.isArray(p.fasilitas) && p.fasilitas.length > 0) {
      fasilitasHtml = p.fasilitas
        .map(function (f) {
          return '<span class="facility-tag">' + escapeHtml(f) + '</span>';
        })
        .join('');
    } else if (typeof p.fasilitas === 'string' && p.fasilitas.trim() !== '') {
      fasilitasHtml = '<span class="facility-tag">' + escapeHtml(p.fasilitas) + '</span>';
    } else {
      fasilitasHtml = '<span class="facility-tag">Data belum tersedia</span>';
    }

    var imgHtml = '';
    if (typeof p.foto === 'string' && p.foto.trim() !== '') {
      imgHtml =
        '<img class="popup-card__img" src="' + escapeHtml(p.foto) + '" alt="Foto ' + escapeHtml(nama) + '" loading="lazy" />';
    }

    var gmapsUrl = window.ExploreRouting
      ? window.ExploreRouting.buildGoogleMapsUrl(
          lat,
          lon,
          window.ExploreState && window.ExploreState.lastUserLocation ? window.ExploreState.lastUserLocation.lat : undefined,
          window.ExploreState && window.ExploreState.lastUserLocation ? window.ExploreState.lastUserLocation.lon : undefined
        )
      : 'https://www.google.com/maps/dir/?api=1&destination=' + lat + ',' + lon + '&travelmode=driving';

    var extraMetaHtml = '';
    if (p.luas || p.status_tanah || p.jenis_rth) {
      var metaItems = [];
      if (p.jenis_rth) metaItems.push('<span class="facility-tag">Jenis: ' + escapeHtml(p.jenis_rth) + '</span>');
      if (p.luas) metaItems.push('<span class="facility-tag">Luas: ' + escapeHtml(p.luas) + '</span>');
      if (p.status_tanah) metaItems.push('<span class="facility-tag">Status: ' + escapeHtml(p.status_tanah) + '</span>');
      if (p.tahun_data) metaItems.push('<span class="facility-tag">Tahun: ' + escapeHtml(p.tahun_data) + '</span>');
      extraMetaHtml = '<div><strong style="font-size:0.74rem;color:#075985;display:block;margin-bottom:0.25rem;">Data Resmi DLH:</strong><div class="popup-facilities">' + metaItems.join('') + '</div></div>';
    }

    var container = document.createElement('div');
    container.className = 'popup-card';
    container.innerHTML =
      '<div class="popup-card__header ' + src.headerClass + '">' +
        '<span class="popup-card__cat"><i class="' + src.iconClass + '" aria-hidden="true"></i> ' + escapeHtml(kategori) + '</span>' +
        '<h4 class="popup-card__title">' + escapeHtml(nama) + '</h4>' +
      '</div>' +
      imgHtml +
      '<div class="popup-card__body">' +
        '<div class="popup-row"><i class="fa-solid fa-location-dot" aria-hidden="true"></i><span><strong>Kec. ' + escapeHtml(kecamatan) + '</strong><br>' + escapeHtml(alamat) + '</span></div>' +
        '<p class="popup-desc">' + escapeHtml(deskripsi) + '</p>' +
        extraMetaHtml +
        '<div><strong style="font-size:0.74rem;color:#0f3d28;display:block;margin-bottom:0.25rem;">Fasilitas:</strong><div class="popup-facilities">' + fasilitasHtml + '</div></div>' +
        '<div class="popup-coords">' +
          '<div><span>Latitude</span>' + lat.toFixed(6) + '</div>' +
          '<div><span>Longitude</span>' + lon.toFixed(6) + '</div>' +
        '</div>' +
        '<p class="popup-source"><strong>Sumber:</strong> ' + escapeHtml(sumber) + '</p>' +
        '<div class="popup-actions">' +
          '<button type="button" class="popup-btn popup-btn--route" data-action="route">' +
            '<i class="fa-solid fa-route" aria-hidden="true"></i> Lihat Rute' +
          '</button>' +
          '<a class="popup-btn popup-btn--gmaps" href="' + escapeHtml(gmapsUrl) + '" target="_blank" rel="noopener noreferrer" data-action="gmaps">' +
            '<i class="fa-solid fa-diamond-turn-right" aria-hidden="true"></i> Google Maps' +
          '</a>' +
        '</div>' +
      '</div>';

    var routeBtn = container.querySelector('[data-action="route"]');
    if (routeBtn) {
      routeBtn.addEventListener('click', function () {
        if (window.ExploreRouting) {
          window.ExploreRouting.routeTo({
            nama: nama,
            lat: lat,
            lon: lon
          });
        }
      });
    }

    var gmapsLink = container.querySelector('[data-action="gmaps"]');
    if (gmapsLink) {
      gmapsLink.addEventListener('click', function () {
        if (window.ExploreRouting && window.ExploreState && window.ExploreState.lastUserLocation) {
          var u = window.ExploreState.lastUserLocation;
          gmapsLink.href = window.ExploreRouting.buildGoogleMapsUrl(lat, lon, u.lat, u.lon);
        }
      });
    }

    return container;
  }

  function createAjaxLayer(src) {
    var ajaxLayer = L.geoJson.ajax(src.url, {
      dataType: 'json',
      middleware: function (rawData) {
        try {
          var validated = validateGeoJSON(rawData, src.label);
          if (validated._invalidCount > 0) {
            console.warn('[Trenggalekku] ' + validated._invalidCount + ' fitur tidak valid dilewati di ' + src.url);
          }
          loadStates[src.key].invalidSkipped = validated._invalidCount;
          return validated;
        } catch (err) {
          loadStates[src.key].status = 'error';
          loadStates[src.key].error = err.message;
          console.error('[Trenggalekku] Validasi GeoJSON gagal:', err);
          return { type: 'FeatureCollection', features: [] };
        }
      },
      pointToLayer: function (feature, latlng) {
        return L.marker(latlng, {
          icon: createCategoryIcon(src),
          title: (feature.properties && feature.properties.nama) || src.label
        });
      },
      onEachFeature: function (feature, marker) {
        var latlng = marker.getLatLng();
        marker.bindPopup(function () {
          return buildPopupNode(feature, latlng, src);
        }, { maxWidth: 310, closeButton: true });

        allEntries.push({
          id: src.key + '-' + ((feature.properties && feature.properties.id) || allEntries.length),
          layerKey: src.key,
          props: feature.properties || {},
          latlng: latlng,
          marker: marker
        });
      }
    });

    ajaxLayer.on('data:loading', function () {
      updateStatCard(src, null, 'Memuat data GeoJSON…', '');
    });

    ajaxLayer.on('data:progress', function (evt) {
      if (evt && evt.error) {
        loadStates[src.key].status = 'error';
        loadStates[src.key].error = 'Gagal memuat file ' + src.url;
        console.error('[Trenggalekku] AJAX error pada ' + src.url, evt.error);
      }
    });

    ajaxLayer.on('data:loaded', function () {
      if (loadStates[src.key].status === 'error') {
        updateStatCard(src, 0, loadStates[src.key].error || 'Gagal memuat data', 'is-error');
      } else {
        var count = ajaxLayer.getLayers().length;
        loadStates[src.key].status = 'loaded';
        loadStates[src.key].count = count;
        var note = loadStates[src.key].invalidSkipped
          ? count + ' titik valid (' + loadStates[src.key].invalidSkipped + ' dilewati)'
          : 'Dimuat dari ' + src.url;
        updateStatCard(src, count, note, 'is-ok');
      }

      // Perbarui daftar pencarian dan jumlah filter setiap kali layer selesai dimuat
      if (window.ExploreSearch) {
        window.ExploreSearch.setEntries(allEntries);
      }

      checkAllLayersLoaded();
    });

    return ajaxLayer;
  }

  function updateStatCard(src, value, metaText, metaClass) {
    var valEl = document.getElementById(src.statValueEl);
    var metaEl = document.getElementById(src.statMetaEl);
    if (valEl && value !== null) {
      valEl.textContent = String(value);
    }
    if (metaEl) {
      metaEl.textContent = metaText;
      metaEl.classList.remove('is-ok', 'is-error');
      if (metaClass) metaEl.classList.add(metaClass);
    }
  }

  function checkAllLayersLoaded() {
    var keys = DATA_SOURCES.map(function (s) { return s.key; });
    var allDone = keys.every(function (k) {
      return loadStates[k] && loadStates[k].status !== 'loading';
    });
    if (!allDone) return;

    var failed = keys.filter(function (k) { return loadStates[k].status === 'error'; });
    var total = allEntries.length;

    if (failed.length === keys.length) {
      updateGlobalStatus(
        'error',
        'Seluruh file GeoJSON gagal dimuat. Pastikan website dibuka melalui VS Code Live Server (bukan file://).'
      );
    } else if (failed.length > 0) {
      updateGlobalStatus(
        'warning',
        'Sebagian data gagal dimuat (' + failed.join(', ') + '). ' + total + ' lokasi berhasil ditampilkan.'
      );
    } else {
      updateGlobalStatus(
        'success',
        'Berhasil memuat ' + total + ' lokasi dari 3 file GeoJSON menggunakan Leaflet.ajax.js.'
      );
    }

    if (!boundsFitted && total > 0) {
      boundsFitted = true;
      var focused = tryFocusFromUrl();
      if (!focused) {
        resetMapView();
      }
    }
  }

  function hasFocusParamInUrl() {
    try {
      return Boolean(new URLSearchParams(window.location.search).get('fokus'));
    } catch (e) {
      return false;
    }
  }

  function tryFocusFromUrl() {
    try {
      var params = new URLSearchParams(window.location.search);
      var focusId = params.get('fokus');
      if (!focusId) return false;
      var target = allEntries.find(function (item) {
        return item.id === focusId;
      });
      if (!target) return false;
      focusLocation(target);
      return true;
    } catch (e) {
      return false;
    }
  }

  function updateGlobalStatus(type, message) {
    var box = document.getElementById('mapStatus');
    var text = document.getElementById('mapStatusText');
    if (!box || !text) return;

    box.classList.remove('is-success', 'is-warning', 'is-error');
    var icon = box.querySelector('i');
    if (icon) {
      icon.className = 'fa-solid';
      if (type === 'loading') icon.classList.add('fa-spinner', 'fa-spin');
      else if (type === 'success') icon.classList.add('fa-circle-check');
      else if (type === 'warning') icon.classList.add('fa-triangle-exclamation');
      else icon.classList.add('fa-circle-exclamation');
    }

    if (type !== 'loading') {
      box.classList.add('is-' + type);
    }
    text.textContent = message;
  }

  function applyCategoryFilter(filterKey) {
    if (!map) return;
    DATA_SOURCES.forEach(function (src) {
      var layer = layerMap[src.key];
      if (!layer) return;
      var shouldShow = filterKey === 'all' || filterKey === src.key;
      if (shouldShow && !map.hasLayer(layer)) {
        map.addLayer(layer);
      } else if (!shouldShow && map.hasLayer(layer)) {
        map.removeLayer(layer);
      }
    });
  }

  function clearHighlight() {
    if (highlightedEl) {
      highlightedEl.classList.remove('is-highlighted');
      highlightedEl = null;
    }
  }

  function focusLocation(entry) {
    if (!map || !entry || !entry.marker) return;

    // Pastikan layer lokasi tersebut aktif
    var layer = layerMap[entry.layerKey];
    if (layer && !map.hasLayer(layer)) {
      map.addLayer(layer);
    }

    map.flyTo(entry.latlng, 15, { duration: 0.9 });

    clearHighlight();
    map.once('moveend', function () {
      var markerEl = entry.marker.getElement && entry.marker.getElement();
      if (markerEl) {
        var pin = markerEl.querySelector('.marker-pin');
        if (pin) {
          pin.classList.add('is-highlighted');
          highlightedEl = pin;
        }
      }
      entry.marker.openPopup();
    });

    // Jika pada mobile, gulir ke area peta
    if (window.innerWidth <= 880) {
      var mapEl = document.getElementById('map');
      if (mapEl) mapEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }

  function resetMapView() {
    if (!map) return;
    clearHighlight();

    var bounds = L.latLngBounds([]);
    DATA_SOURCES.forEach(function (src) {
      var layer = layerMap[src.key];
      if (layer && map.hasLayer(layer) && layer.getLayers().length > 0) {
        bounds.extend(layer.getBounds());
      }
    });

    if (batasWilayahLayer && map.hasLayer(batasWilayahLayer) && batasWilayahLayer.getLayers().length > 0) {
      var activeFilter = window.ExploreSearch ? window.ExploreSearch.getActiveFilter() : 'all';
      if (activeFilter === 'all') {
        bounds.extend(batasWilayahLayer.getBounds());
      }
    }

    if (bounds.isValid()) {
      map.fitBounds(bounds, { padding: [36, 36], maxZoom: 13 });
    } else {
      map.setView(DEFAULT_CENTER, DEFAULT_ZOOM);
    }
  }

  function addLegendControl() {
    var legend = L.control({ position: 'bottomright' });
    legend.onAdd = function () {
      var div = L.DomUtil.create('div', 'map-legend');
      div.setAttribute('aria-label', 'Legenda Peta');
      div.innerHTML =
        '<div class="map-legend__title">Legenda Peta</div>' +
        '<div class="map-legend__item"><span class="legend-dot legend-dot--wisata"></span><span>Objek Wisata</span></div>' +
        '<div class="map-legend__item"><span class="legend-dot legend-dot--rth"></span><span>Ruang Terbuka Hijau</span></div>' +
        '<div class="map-legend__item"><span class="legend-dot legend-dot--transport"></span><span>Transportasi Publik</span></div>' +
        '<div class="map-legend__item"><span class="legend-dot legend-dot--user"></span><span>Lokasi Pengguna</span></div>' +
        '<div class="map-legend__item"><span class="legend-line"></span><span>Rute Perjalanan (OSRM)</span></div>' +
        '<div class="map-legend__item"><span class="legend-boundary"></span><span>Batas Kab. Trenggalek</span></div>';
      L.DomEvent.disableClickPropagation(div);
      return div;
    };
    legend.addTo(map);
  }

  return {
    init: init,
    resetMapView: resetMapView,
    focusLocation: focusLocation,
    applyCategoryFilter: applyCategoryFilter,
    invalidateSize: function () {
      if (map) map.invalidateSize();
    },
    getLayers: function () {
      return {
        batasWilayahLayer: batasWilayahLayer,
        wisataLayer: wisataLayer,
        rthLayer: rthLayer,
        transportasiLayer: transportasiLayer
      };
    }
  };
})();
