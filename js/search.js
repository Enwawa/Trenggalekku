
window.ExploreSearch = (function () {
  'use strict';

  var allEntries = [];
  var activeFilter = 'all';
  var onSelectCallback = null;
  var onFilterCallback = null;

  var els = {};

  function cacheElements() {
    els.input = document.getElementById('searchInput');
    els.clearBtn = document.getElementById('clearSearchBtn');
    els.results = document.getElementById('searchResults');
    els.filterButtons = Array.prototype.slice.call(document.querySelectorAll('.filter-chip'));
    els.resetFilterBtn = document.getElementById('resetFilterBtn');
    els.countAll = document.getElementById('countAll');
    els.countWisata = document.getElementById('countWisata');
    els.countRth = document.getElementById('countRth');
    els.countTransportasi = document.getElementById('countTransportasi');
  }

  function init(options) {
    cacheElements();
    onSelectCallback = options.onSelect;
    onFilterCallback = options.onFilter;

    if (els.input) {
      els.input.addEventListener('input', handleSearchInput);
      els.input.addEventListener('focus', function () {
        if (els.input.value.trim().length > 0) {
          renderResults(els.input.value.trim());
        }
      });
    }

    if (els.clearBtn) {
      els.clearBtn.addEventListener('click', function () {
        els.input.value = '';
        els.clearBtn.hidden = true;
        els.results.hidden = true;
        els.results.innerHTML = '';
        els.input.focus();
      });
    }

    els.filterButtons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        setFilter(btn.getAttribute('data-filter') || 'all');
      });
    });

    if (els.resetFilterBtn) {
      els.resetFilterBtn.addEventListener('click', function () {
        setFilter('all');
        if (els.input) {
          els.input.value = '';
          els.clearBtn.hidden = true;
          els.results.hidden = true;
          els.results.innerHTML = '';
        }
      });
    }
  }

  function setEntries(entries) {
    allEntries = Array.isArray(entries) ? entries.slice() : [];
    updateFilterCounts();
    if (els.input && els.input.value.trim().length > 0) {
      renderResults(els.input.value.trim());
    }
  }

  function updateFilterCounts() {
    var wisata = 0;
    var rth = 0;
    var trans = 0;
    allEntries.forEach(function (item) {
      if (item.layerKey === 'wisata') wisata += 1;
      else if (item.layerKey === 'rth') rth += 1;
      else if (item.layerKey === 'transportasi') trans += 1;
    });
    if (els.countAll) els.countAll.textContent = String(allEntries.length);
    if (els.countWisata) els.countWisata.textContent = String(wisata);
    if (els.countRth) els.countRth.textContent = String(rth);
    if (els.countTransportasi) els.countTransportasi.textContent = String(trans);
  }

  function setFilter(filterKey) {
    activeFilter = filterKey;
    els.filterButtons.forEach(function (btn) {
      var isActive = btn.getAttribute('data-filter') === filterKey;
      btn.classList.toggle('active', isActive);
      btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
    });
    if (typeof onFilterCallback === 'function') {
      onFilterCallback(filterKey);
    }
    if (els.input && els.input.value.trim().length > 0) {
      renderResults(els.input.value.trim());
    }
  }

  function handleSearchInput() {
    var query = els.input.value.trim();
    if (els.clearBtn) {
      els.clearBtn.hidden = query.length === 0;
    }
    if (query.length === 0) {
      els.results.hidden = true;
      els.results.innerHTML = '';
      return;
    }
    renderResults(query);
  }

  function getBadgeClass(layerKey) {
    if (layerKey === 'rth') return 'badge badge--rth';
    if (layerKey === 'transportasi') return 'badge badge--transportasi';
    return 'badge badge--wisata';
  }

  function renderResults(rawQuery) {
    var q = rawQuery.toLowerCase();
    var matches = allEntries.filter(function (item) {
      var nama = (item.props.nama || '').toLowerCase();
      var kec = (item.props.kecamatan || '').toLowerCase();
      return nama.indexOf(q) !== -1 || kec.indexOf(q) !== -1;
    });

    els.results.innerHTML = '';
    els.results.hidden = false;

    if (matches.length === 0) {
      var empty = document.createElement('div');
      empty.className = 'search-empty';
      empty.textContent = 'Lokasi tidak ditemukan';
      els.results.appendChild(empty);
      return;
    }

    matches.forEach(function (item) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'search-item';
      btn.setAttribute('role', 'option');

      var info = document.createElement('div');
      var nameEl = document.createElement('span');
      nameEl.className = 'search-item__name';
      nameEl.textContent = item.props.nama || 'Tanpa Nama';

      var subEl = document.createElement('span');
      subEl.className = 'search-item__sub';
      subEl.textContent = 'Kec. ' + (item.props.kecamatan || 'Data belum tersedia');

      info.appendChild(nameEl);
      info.appendChild(subEl);

      var badge = document.createElement('span');
      badge.className = getBadgeClass(item.layerKey);
      badge.textContent = item.props.kategori || item.layerKey;

      btn.appendChild(info);
      btn.appendChild(badge);

      btn.addEventListener('click', function () {
        if (typeof onSelectCallback === 'function') {
          // Jika layer kategori sedang tersembunyi, aktifkan otomatis saat hasil dipilih
          if (activeFilter !== 'all' && activeFilter !== item.layerKey) {
            setFilter('all');
          }
          onSelectCallback(item);
        }
        els.results.hidden = true;
      });

      els.results.appendChild(btn);
    });
  }

  return {
    init: init,
    setEntries: setEntries,
    setFilter: setFilter,
    getActiveFilter: function () {
      return activeFilter;
    }
  };
})();
