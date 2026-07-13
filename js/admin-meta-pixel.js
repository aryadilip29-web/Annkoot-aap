/* Admin-side Meta Pixel manager UI. */
(function () {
  var panel = document.getElementById('panel-meta-pixel');
  if (!panel) return;

  var $ = function (id) { return document.getElementById(id); };
  function escapeHtml(v) {
    return String(v == null ? '' : v)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function setMsg(el, text, isError) {
    if (!el) return;
    el.textContent = text || '';
    el.style.color = isError ? '#dc2626' : 'var(--gray-600)';
  }

  async function api(url, opts) {
    var options = opts || {};
    var res = await fetch(url, Object.assign({
      headers: { 'Content-Type': 'application/json' },
    }, options));
    var data = await res.json().catch(function () { return {}; });
    if (!res.ok || data.ok === false) throw new Error(data.error || ('Request failed: ' + url));
    return data;
  }

  // ---------- Tab switching ----------
  panel.querySelectorAll('.mpx-tab').forEach(function (tab) {
    tab.addEventListener('click', function () {
      panel.querySelectorAll('.mpx-tab').forEach(function (t) { t.classList.remove('active'); });
      panel.querySelectorAll('.mpx-tab-panel').forEach(function (p) { p.classList.remove('active'); });
      tab.classList.add('active');
      var target = document.getElementById(tab.dataset.mpxTab);
      if (target) target.classList.add('active');
      if (tab.dataset.mpxTab === 'mpx-tab-events' || tab.dataset.mpxTab === 'mpx-tab-analytics') refreshEvents();
    });
  });

  // ---------- Pixels ----------
  async function loadPixels() {
    try {
      var data = await api('/api/admin/meta-pixel');
      renderPixelsTable(data.pixels || []);
    } catch (err) {
      setMsg($('mpxPixelsMessage'), err.message, true);
    }
  }

  function renderPixelsTable(pixels) {
    var tbody = $('mpxPixelsTableBody');
    if (!tbody) return;
    if (!pixels.length) {
      tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;color:var(--gray-500);padding:16px;">No pixels yet. Add one above.</td></tr>';
      return;
    }
    tbody.innerHTML = pixels.map(function (p) {
      return '<tr>'
        + '<td>' + escapeHtml(p.pixelName) + '</td>'
        + '<td><code>' + escapeHtml(p.pixelId) + '</code></td>'
        + '<td>' + escapeHtml(p.businessName || '—') + '</td>'
        + '<td><span class="status-pill status-' + (p.status === 'active' ? 'published' : 'draft') + '">' + escapeHtml(p.status) + '</span></td>'
        + '<td>' + Number(p.priority || 0) + '</td>'
        + '<td>' + (p.updatedAt ? new Date(p.updatedAt).toLocaleString() : '—') + '</td>'
        + '<td>'
        +   '<button type="button" class="btn-call mpx-toggle-pixel" data-id="' + escapeHtml(p.id) + '">' + (p.status === 'active' ? 'Deactivate' : 'Activate') + '</button> '
        +   '<button type="button" class="btn-call mpx-delete-pixel" data-id="' + escapeHtml(p.id) + '">Delete</button>'
        + '</td>'
        + '</tr>';
    }).join('');
    tbody.querySelectorAll('.mpx-toggle-pixel').forEach(function (btn) {
      btn.addEventListener('click', function () { togglePixel(btn.dataset.id, pixels); });
    });
    tbody.querySelectorAll('.mpx-delete-pixel').forEach(function (btn) {
      btn.addEventListener('click', function () { deletePixel(btn.dataset.id); });
    });
  }

  async function togglePixel(id, pixels) {
    var p = pixels.find(function (x) { return x.id === id; });
    if (!p) return;
    try {
      await api('/api/admin/meta-pixel/' + encodeURIComponent(id), {
        method: 'PUT',
        body: JSON.stringify(Object.assign({}, p, { status: p.status === 'active' ? 'inactive' : 'active' })),
      });
      setMsg($('mpxPixelsMessage'), 'Pixel updated.');
      loadPixels();
    } catch (err) { setMsg($('mpxPixelsMessage'), err.message, true); }
  }

  async function deletePixel(id) {
    if (!window.confirm('Delete this pixel? Snippets will stop loading on the site.')) return;
    try {
      await api('/api/admin/meta-pixel/' + encodeURIComponent(id), { method: 'DELETE' });
      setMsg($('mpxPixelsMessage'), 'Pixel deleted.');
      loadPixels();
    } catch (err) { setMsg($('mpxPixelsMessage'), err.message, true); }
  }

  $('mpxAddPixelButton').addEventListener('click', async function () {
    var payload = {
      pixelName: $('mpxPixelName').value.trim(),
      pixelId: $('mpxPixelId').value.trim(),
      businessName: $('mpxBusinessName').value.trim(),
      priority: Number($('mpxPriority').value || 0),
      status: $('mpxStatus').value,
      notes: $('mpxNotes').value.trim(),
    };
    if (!payload.pixelName || !payload.pixelId) {
      setMsg($('mpxPixelsMessage'), 'Pixel Name and Pixel ID are required.', true);
      return;
    }
    try {
      await api('/api/admin/meta-pixel', { method: 'POST', body: JSON.stringify(payload) });
      $('mpxPixelName').value = ''; $('mpxPixelId').value = ''; $('mpxBusinessName').value = ''; $('mpxNotes').value = '';
      setMsg($('mpxPixelsMessage'), 'Pixel added.');
      loadPixels();
    } catch (err) { setMsg($('mpxPixelsMessage'), err.message, true); }
  });

  // ---------- Settings ----------
  async function loadSettings() {
    try {
      var data = await api('/api/admin/meta-pixel/settings');
      var s = data.settings || {};
      $('mpxEnabled').checked = Boolean(s.enabled);
      $('mpxAutoStandardEvents').checked = s.autoStandardEvents !== false;
      $('mpxTrackScrollDepth').checked = s.trackScrollDepth !== false;
      $('mpxTrackTimeOnPage').checked = s.trackTimeOnPage !== false;
      $('mpxTrackWhatsApp').checked = s.trackWhatsApp !== false;
      $('mpxTrackPhoneCalls').checked = s.trackPhoneCalls !== false;
      $('mpxRequireConsent').checked = Boolean(s.requireConsent);
      $('mpxTestMode').checked = Boolean(s.testMode);
      $('mpxDebugMode').checked = Boolean(s.debugMode);
      $('mpxCapiToken').value = s.capiAccessToken || '';
      $('mpxCapiTestCode').value = s.capiTestEventCode || '';
      setMsg($('mpxSettingsMessage'), s.updatedAt ? ('Last saved ' + new Date(s.updatedAt).toLocaleString()) : '');
    } catch (err) { setMsg($('mpxSettingsMessage'), err.message, true); }
  }

  $('mpxSaveSettingsButton').addEventListener('click', async function () {
    var payload = {
      enabled: $('mpxEnabled').checked,
      autoStandardEvents: $('mpxAutoStandardEvents').checked,
      trackScrollDepth: $('mpxTrackScrollDepth').checked,
      trackTimeOnPage: $('mpxTrackTimeOnPage').checked,
      trackWhatsApp: $('mpxTrackWhatsApp').checked,
      trackPhoneCalls: $('mpxTrackPhoneCalls').checked,
      requireConsent: $('mpxRequireConsent').checked,
      testMode: $('mpxTestMode').checked,
      debugMode: $('mpxDebugMode').checked,
      capiAccessToken: $('mpxCapiToken').value.trim(),
      capiTestEventCode: $('mpxCapiTestCode').value.trim(),
    };
    try {
      var data = await api('/api/admin/meta-pixel/settings', { method: 'PUT', body: JSON.stringify(payload) });
      setMsg($('mpxSettingsMessage'), 'Saved ' + new Date(data.settings.updatedAt).toLocaleString());
    } catch (err) { setMsg($('mpxSettingsMessage'), err.message, true); }
  });

  // ---------- Custom Events ----------
  async function loadCustomEvents() {
    try {
      var data = await api('/api/admin/meta-pixel/custom-events');
      renderCustomEvents(data.customEvents || []);
    } catch (err) { setMsg($('mpxCustomMessage'), err.message, true); }
  }

  function renderCustomEvents(list) {
    var tbody = $('mpxCustomEventsTableBody');
    if (!tbody) return;
    if (!list.length) {
      tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;color:var(--gray-500);padding:16px;">No custom events yet.</td></tr>';
      return;
    }
    tbody.innerHTML = list.map(function (e) {
      var detail = e.trigger === 'scroll_depth' ? (e.scrollPercent + '% scroll') : (e.cssSelector || e.urlRule || '—');
      return '<tr>'
        + '<td>' + escapeHtml(e.eventName) + '</td>'
        + '<td>' + escapeHtml(e.trigger) + '</td>'
        + '<td><code>' + escapeHtml(detail) + '</code>' + (e.urlRule ? ' <small>URL: ' + escapeHtml(e.urlRule) + '</small>' : '') + '</td>'
        + '<td>' + (e.enabled !== false ? 'Yes' : 'No') + '</td>'
        + '<td>' + (e.updatedAt ? new Date(e.updatedAt).toLocaleString() : '—') + '</td>'
        + '<td><button type="button" class="btn-call mpx-delete-ce" data-id="' + escapeHtml(e.id) + '">Delete</button></td>'
        + '</tr>';
    }).join('');
    tbody.querySelectorAll('.mpx-delete-ce').forEach(function (btn) {
      btn.addEventListener('click', async function () {
        if (!window.confirm('Delete this custom event?')) return;
        try {
          await api('/api/admin/meta-pixel/custom-events/' + encodeURIComponent(btn.dataset.id), { method: 'DELETE' });
          loadCustomEvents();
        } catch (err) { setMsg($('mpxCustomMessage'), err.message, true); }
      });
    });
  }

  $('mpxAddCustomEventButton').addEventListener('click', async function () {
    var payload = {
      eventName: $('mpxCeName').value.trim(),
      trigger: $('mpxCeTrigger').value,
      cssSelector: $('mpxCeSelector').value.trim(),
      urlRule: $('mpxCeUrlRule').value.trim(),
      scrollPercent: Number($('mpxCeScrollPct').value || 0),
      enabled: $('mpxCeEnabled').checked,
    };
    if (!payload.eventName) { setMsg($('mpxCustomMessage'), 'Event name is required.', true); return; }
    try {
      await api('/api/admin/meta-pixel/custom-events', { method: 'POST', body: JSON.stringify(payload) });
      $('mpxCeName').value = ''; $('mpxCeSelector').value = ''; $('mpxCeUrlRule').value = ''; $('mpxCeScrollPct').value = '';
      setMsg($('mpxCustomMessage'), 'Custom event added.');
      loadCustomEvents();
    } catch (err) { setMsg($('mpxCustomMessage'), err.message, true); }
  });

  // ---------- Event Log / Analytics ----------
  async function refreshEvents() {
    var range = $('mpxEventsRange').value || 'last_7';
    try {
      var data = await api('/api/admin/meta-pixel/events?range=' + encodeURIComponent(range));
      renderEvents(data.analytics || {});
      renderAnalytics(data.analytics || {});
    } catch (err) { console.error(err); }
  }

  function renderEvents(a) {
    var tbody = $('mpxEventsTableBody');
    if (!tbody) return;
    var rows = a.recent || [];
    if (!rows.length) {
      tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;color:var(--gray-500);padding:16px;">No events in this range yet.</td></tr>';
      return;
    }
    tbody.innerHTML = rows.map(function (r) {
      return '<tr>'
        + '<td>' + new Date(r.createdAt).toLocaleString() + '</td>'
        + '<td><strong>' + escapeHtml(r.eventName) + '</strong></td>'
        + '<td>' + escapeHtml(r.eventType || '') + '</td>'
        + '<td><small>' + escapeHtml((r.url || '').slice(0, 80)) + '</small></td>'
        + '<td><small>' + escapeHtml((r.pixelIds || []).join(', ')) + '</small></td>'
        + '</tr>';
    }).join('');
  }

  function renderAnalytics(a) {
    var cards = $('mpxAnalyticsCards');
    if (!cards) return;
    var by = a.byEvent || {};
    var counters = [
      ['Total events', a.total || 0],
      ['PageView', by.PageView || 0],
      ['ViewContent', by.ViewContent || 0],
      ['Lead', by.Lead || 0],
      ['Contact', by.Contact || 0],
      ['Search', by.Search || 0],
      ['ReadArticle', by.ReadArticle || 0],
      ['ScrollDepth', by.ScrollDepth || 0],
      ['TimeOnPage', by.TimeOnPage || 0],
    ];
    cards.innerHTML = counters.map(function (c) {
      return '<div class="pages-summary-card"><strong>' + c[1] + '</strong><span>' + escapeHtml(c[0]) + '</span></div>';
    }).join('');
    var body = $('mpxAnalyticsBreakdownBody');
    if (body) {
      var keys = Object.keys(by).sort(function (a2, b2) { return by[b2] - by[a2]; });
      body.innerHTML = keys.length
        ? keys.map(function (k) { return '<tr><td>' + escapeHtml(k) + '</td><td>' + by[k] + '</td></tr>'; }).join('')
        : '<tr><td colspan="2" style="text-align:center;color:var(--gray-500);padding:16px;">No events yet.</td></tr>';
    }
  }

  $('mpxRefreshEventsButton').addEventListener('click', refreshEvents);
  $('mpxEventsRange').addEventListener('change', refreshEvents);
  $('mpxExportCsvButton').addEventListener('click', function () {
    window.open('/api/admin/meta-pixel/events/export?format=csv&range=' + encodeURIComponent($('mpxEventsRange').value || 'last_7'), '_blank');
  });
  $('mpxExportJsonButton').addEventListener('click', function () {
    window.open('/api/admin/meta-pixel/events/export?format=json&range=' + encodeURIComponent($('mpxEventsRange').value || 'last_7'), '_blank');
  });

  // ---------- Pixel Helper ----------
  $('mpxTestEventButton').addEventListener('click', async function () {
    try {
      var data = await api('/api/admin/meta-pixel/test', {
        method: 'POST',
        body: JSON.stringify({ eventName: 'TestEvent', url: location.origin, params: { source: 'admin' } }),
      });
      $('mpxHelperOutput').textContent = 'Test event sent.\n' + JSON.stringify(data.event, null, 2);
    } catch (err) { $('mpxHelperOutput').textContent = 'Failed: ' + err.message; }
  });

  $('mpxVerifyInstallButton').addEventListener('click', async function () {
    try {
      var conf = await api('/api/meta-pixel');
      var out = ['/api/meta-pixel returned:\n' + JSON.stringify(conf.config, null, 2)];
      // Fetch the homepage HTML and check for the pixel snippet
      var res = await fetch('/');
      var html = await res.text();
      var ids = (conf.config.pixels || []).map(function (p) { return p.pixelId; });
      out.push('\nHomepage checks:');
      out.push('  <!-- MPX Head --> present: ' + (html.indexOf('<!-- MPX Head -->') !== -1));
      out.push('  fbevents.js reference:   ' + (html.indexOf('connect.facebook.net/en_US/fbevents.js') !== -1));
      ids.forEach(function (id) {
        out.push("  fbq('init', '" + id + "') present: " + (html.indexOf("fbq('init', '" + id + "')") !== -1));
        out.push('  <noscript> tr?id=' + id + ' present: ' + (html.indexOf('tr?id=' + id) !== -1));
      });
      if (ids.length > new Set(ids).size) out.push('WARNING: duplicate Pixel IDs configured.');
      $('mpxHelperOutput').textContent = out.join('\n');
    } catch (err) { $('mpxHelperOutput').textContent = 'Failed: ' + err.message; }
  });

  // ---------- Boot ----------
  function boot() {
    loadPixels();
    loadSettings();
    loadCustomEvents();
    refreshEvents();
  }

  // Load lazily when the panel becomes visible.
  var loaded = false;
  document.querySelectorAll('[data-panel="panel-meta-pixel"]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      if (loaded) { refreshEvents(); return; }
      loaded = true;
      boot();
    });
  });
})();
