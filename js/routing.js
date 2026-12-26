

window.ExploreRouting = (function () {
  'use strict';

  var OSRM_BASE = 'https://router.project-osrm.org/route/v1/driving/';
  var mapInstance = null;
  var routeLayer = null;
  var startMarker = null;
  var endMarker = null;
  var currentRequestId = 0;

  var els = {};

  function cacheElements() {
    els.panel = document.getElementById('routePanel');
    els.loading = document.getElementById('routeLoading');
    els.loadingText = document.getElementById('routeLoadingText');
    els.error = document.getElementById('routeError');
    els.details = document.getElementById('routeDetails');
    els.origin = document.getElementById('routeOrigin');
    els.destination = document.getElementById('routeDestination');
    els.distance = document.getElementById('routeDistance');
    els.duration = document.getElementById('routeDuration');
    els.gmapsFallback = document.getElementById('routeGmapsFallback');
    els.clearBtn = document.getElementById('clearRouteBtn');
  }

  function init(map) {
    mapInstance = map;
    cacheElements();
    if (els.clearBtn) {
      els.clearBtn.addEventListener('click', clearRoute);
    }
  }

  function buildGoogleMapsUrl(destLat, destLon, userLat, userLon) {
    var base = 'https://www.google.com/maps/dir/?api=1';
    var url = base + '&destination=' + encodeURIComponent(destLat + ',' + destLon) + '&travelmode=driving';
    if (typeof userLat === 'number' && typeof userLon === 'number') {
      url += '&origin=' + encodeURIComponent(userLat + ',' + userLon);
    }
    return url;
  }

  function clearRoute() {
    currentRequestId += 1;
    if (mapInstance) {
      if (routeLayer) {
        mapInstance.removeLayer(routeLayer);
        routeLayer = null;
      }
      if (startMarker) {
        mapInstance.removeLayer(startMarker);
        startMarker = null;
      }
      if (endMarker) {
        mapInstance.removeLayer(endMarker);
        endMarker = null;
      }
    }
    if (els.panel) els.panel.hidden = true;
    if (els.loading) els.loading.hidden = true;
    if (els.error) {
      els.error.hidden = true;
      els.error.textContent = '';
    }
    if (els.details) els.details.hidden = true;
  }

  function showLoading(message) {
    if (!els.panel) return;
    els.panel.hidden = false;
    els.loading.hidden = false;
    els.loadingText.textContent = message;
    els.error.hidden = true;
    els.details.hidden = true;
  }

  function showError(message, destLat, destLon) {
    if (!els.panel) return;
    els.panel.hidden = false;
    els.loading.hidden = true;
    els.details.hidden = true;
    els.error.hidden = false;
    els.error.innerHTML = '';

    var msgNode = document.createElement('p');
    msgNode.textContent = message;
    els.error.appendChild(msgNode);

    if (typeof destLat === 'number' && typeof destLon === 'number') {
      var link = document.createElement('a');
      link.href = buildGoogleMapsUrl(destLat, destLon);
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.className = 'btn btn--outline-sm';
      link.style.marginTop = '0.6rem';
      link.style.width = '100%';
      link.innerHTML = '<i class="fa-solid fa-diamond-turn-right" aria-hidden="true"></i> Navigasi via Google Maps';
      els.error.appendChild(link);
    }
  }

  function formatDuration(totalSeconds) {
    var totalMinutes = Math.round(totalSeconds / 60);
    if (totalMinutes < 1) return '< 1 menit';
    if (totalMinutes < 60) return totalMinutes + ' menit';
    var hours = Math.floor(totalMinutes / 60);
    var mins = totalMinutes % 60;
    return mins > 0 ? hours + ' jam ' + mins + ' mnt' : hours + ' jam';
  }

  function createUserIcon() {
    return L.divIcon({
      className: 'custom-marker',
      html: '<div class="marker-pin marker-pin--user" title="Lokasi Anda"><i class="fa-solid fa-location-crosshairs" aria-hidden="true"></i></div>',
      iconSize: [24, 24],
      iconAnchor: [12, 12],
      popupAnchor: [0, -12]
    });
  }

  function createDestinationIcon() {
    return L.divIcon({
      className: 'custom-marker',
      html: '<div class="marker-pin marker-pin--wisata is-highlighted" title="Tujuan Rute"><i class="fa-solid fa-flag-checkered" aria-hidden="true"></i></div>',
      iconSize: [34, 34],
      iconAnchor: [17, 34],
      popupAnchor: [0, -30]
    });
  }

  function requestUserPosition() {
    return new Promise(function (resolve, reject) {
      if (!('geolocation' in navigator)) {
        reject({ code: 'UNSUPPORTED' });
        return;
      }
      navigator.geolocation.getCurrentPosition(
        function (pos) {
          resolve({
            lat: pos.coords.latitude,
            lon: pos.coords.longitude,
            accuracy: pos.coords.accuracy
          });
        },
        function (err) {
          reject(err);
        },
        {
          enableHighAccuracy: true,
          timeout: 12000,
          maximumAge: 30000
        }
      );
    });
  }

  function routeTo(destination) {
    if (!mapInstance) return;
    var destLat = Number(destination.lat);
    var destLon = Number(destination.lon);
    var destName = destination.nama || 'Lokasi Tujuan';

    // Hapus rute sebelumnya sebelum memulai permintaan baru
    clearRoute();
    var reqId = currentRequestId;

    // Gulir halus ke panel rute jika di perangkat mobile
    if (window.innerWidth <= 880 && els.panel) {
      els.panel.hidden = false;
      els.panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }

    showLoading('Meminta izin lokasi Anda melalui browser…');

    requestUserPosition()
      .then(function (userPos) {
        if (reqId !== currentRequestId) return;

        showLoading('Menghitung rute jalan raya melalui OSRM…');

        // Format OSRM wajib: {lon_awal},{lat_awal};{lon_tujuan},{lat_tujuan}
        var url =
          OSRM_BASE +
          userPos.lon + ',' + userPos.lat + ';' +
          destLon + ',' + destLat +
          '?overview=full&geometries=geojson';

        return fetch(url)
          .then(function (res) {
            if (!res.ok) {
              throw new Error('HTTP ' + res.status);
            }
            return res.json();
          })
          .then(function (data) {
            if (reqId !== currentRequestId) return;

            if (!data || data.code !== 'Ok' || !Array.isArray(data.routes) || data.routes.length === 0) {
              throw new Error('Rute jalan tidak ditemukan oleh OSRM.');
            }

            var route = data.routes[0];
            if (!route.geometry || route.geometry.type !== 'LineString' || !Array.isArray(route.geometry.coordinates)) {
              throw new Error('Geometri rute OSRM tidak valid.');
            }

            // Simpan posisi pengguna untuk peningkatan tautan Google Maps
            window.ExploreState = window.ExploreState || {};
            window.ExploreState.lastUserLocation = userPos;

            // Tampilkan garis rute asli berdasarkan geometri jalan dari OSRM
            routeLayer = L.geoJSON(route.geometry, {
              style: {
                color: '#0d9488',
                weight: 5,
                opacity: 0.9,
                lineJoin: 'round',
                lineCap: 'round'
              }
            }).addTo(mapInstance);

            startMarker = L.marker([userPos.lat, userPos.lon], {
              icon: createUserIcon(),
              zIndexOffset: 900
            })
              .bindPopup(
                '<div class="popup-card"><div class="popup-card__header"><span class="popup-card__cat">Titik Awal</span><h4 class="popup-card__title">Lokasi Anda</h4></div>' +
                '<div class="popup-card__body"><div class="popup-coords"><div><span>Latitude</span>' + userPos.lat.toFixed(6) + '</div><div><span>Longitude</span>' + userPos.lon.toFixed(6) + '</div></div></div></div>'
              )
              .addTo(mapInstance);

            endMarker = L.marker([destLat, destLon], {
              icon: createDestinationIcon(),
              zIndexOffset: 950
            })
              .bindPopup(
                '<div class="popup-card"><div class="popup-card__header"><span class="popup-card__cat">Tujuan Rute</span><h4 class="popup-card__title">' + escapeHtml(destName) + '</h4></div>' +
                '<div class="popup-card__body"><div class="popup-coords"><div><span>Latitude</span>' + destLat.toFixed(6) + '</div><div><span>Longitude</span>' + destLon.toFixed(6) + '</div></div></div></div>'
              )
              .addTo(mapInstance);

            // Zoom agar seluruh rute terlihat jelas
            var bounds = routeLayer.getBounds();
            bounds.extend([userPos.lat, userPos.lon]);
            bounds.extend([destLat, destLon]);
            mapInstance.fitBounds(bounds, { padding: [48, 48] });

            // Tampilkan panel informasi rute berdasarkan data OSRM yang valid
            var distanceKm = (route.distance / 1000).toFixed(2) + ' km';
            var durationText = formatDuration(route.duration);

            els.loading.hidden = true;
            els.error.hidden = true;
            els.details.hidden = false;
            els.origin.textContent = 'Lokasi Anda (' + userPos.lat.toFixed(4) + ', ' + userPos.lon.toFixed(4) + ')';
            els.destination.textContent = destName;
            els.distance.textContent = distanceKm;
            els.duration.textContent = durationText;
            els.gmapsFallback.href = buildGoogleMapsUrl(destLat, destLon, userPos.lat, userPos.lon);
          });
      })
      .catch(function (err) {
        if (reqId !== currentRequestId) return;

        // Jangan tampilkan estimasi jarak/waktu jika gagal
        var msg = 'Gagal menghitung rute melalui OSRM. Silakan periksa koneksi internet Anda atau gunakan navigasi Google Maps.';
        if (err && err.code === 'UNSUPPORTED') {
          msg = 'Browser Anda tidak mendukung Geolocation API untuk mengambil lokasi saat ini. Anda tetap dapat menggunakan tombol Google Maps.';
        } else if (err && err.code === 1) {
          msg = 'Izin lokasi ditolak. Aktifkan izin lokasi di browser Anda untuk melihat rute internal OSRM, atau gunakan navigasi Google Maps.';
        } else if (err && err.code === 2) {
          msg = 'Lokasi Anda tidak dapat dideteksi oleh perangkat saat ini. Anda tetap dapat membuka tujuan melalui Google Maps.';
        } else if (err && err.code === 3) {
          msg = 'Permintaan lokasi melebihi batas waktu (timeout). Silakan coba lagi atau gunakan Google Maps.';
        }
        showError(msg, destLat, destLon);
      });
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  return {
    init: init,
    routeTo: routeTo,
    clearRoute: clearRoute,
    buildGoogleMapsUrl: buildGoogleMapsUrl
  };
})();
