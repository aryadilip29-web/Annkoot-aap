const fs = require('fs');
const path = require('path');
const https = require('https');
const crypto = require('crypto');

// Meta Pixel (Facebook Pixel) management module.
//
// Persists:
//   data/meta-pixels-config.json     -> array of pixels (multi-pixel support)
//   data/meta-pixel-settings.json    -> global settings (consent, CAPI, test mode)
//   data/meta-pixel-custom-events.json -> admin-defined custom events
//   data/meta-pixel-events.json      -> append-only event log (capped at 5000)
//
// Exposes admin CRUD + public config + client event ingestion + Conversion API.

function createMetaPixelManager(options) {
  const dataDir = options.dataDir;
  const pixelsFile = path.join(dataDir, 'meta-pixels-config.json');
  const settingsFile = path.join(dataDir, 'meta-pixel-settings.json');
  const customEventsFile = path.join(dataDir, 'meta-pixel-custom-events.json');
  const eventLogFile = path.join(dataDir, 'meta-pixel-events.json');
  const LOG_CAP = 5000;

  ensureStorage();

  function ensureStorage() {
    fs.mkdirSync(dataDir, { recursive: true });
    [pixelsFile, customEventsFile, eventLogFile].forEach((f) => {
      if (!fs.existsSync(f)) fs.writeFileSync(f, '[]\n', 'utf8');
    });
    if (!fs.existsSync(settingsFile)) fs.writeFileSync(settingsFile, JSON.stringify(defaultSettings(), null, 2), 'utf8');
  }

  function readArray(file) {
    try {
      const raw = fs.readFileSync(file, 'utf8').trim();
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (_e) { return []; }
  }

  function writeArray(file, arr) {
    fs.writeFileSync(file, `${JSON.stringify(arr, null, 2)}\n`, 'utf8');
  }

  function readSettings() {
    try {
      const raw = fs.readFileSync(settingsFile, 'utf8').trim();
      const parsed = raw ? JSON.parse(raw) : {};
      return sanitizeSettings(parsed);
    } catch (_e) { return defaultSettings(); }
  }

  function writeSettings(next) {
    const clean = sanitizeSettings(next);
    fs.writeFileSync(settingsFile, `${JSON.stringify(clean, null, 2)}\n`, 'utf8');
    return clean;
  }

  function defaultSettings() {
    return {
      enabled: false,
      testMode: false,
      debugMode: false,
      requireConsent: false,
      autoStandardEvents: true,
      trackScrollDepth: true,
      trackTimeOnPage: true,
      trackWhatsApp: true,
      trackPhoneCalls: true,
      capiAccessToken: '',
      capiTestEventCode: '',
      updatedAt: '',
    };
  }

  function sanitizeSettings(input) {
    const raw = input && typeof input === 'object' ? input : {};
    const clean = defaultSettings();
    clean.enabled = Boolean(raw.enabled);
    clean.testMode = Boolean(raw.testMode);
    clean.debugMode = Boolean(raw.debugMode);
    clean.requireConsent = Boolean(raw.requireConsent);
    clean.autoStandardEvents = raw.autoStandardEvents !== false;
    clean.trackScrollDepth = raw.trackScrollDepth !== false;
    clean.trackTimeOnPage = raw.trackTimeOnPage !== false;
    clean.trackWhatsApp = raw.trackWhatsApp !== false;
    clean.trackPhoneCalls = raw.trackPhoneCalls !== false;
    clean.capiAccessToken = safeText(raw.capiAccessToken, 400);
    clean.capiTestEventCode = safeText(raw.capiTestEventCode, 40);
    clean.updatedAt = new Date().toISOString();
    return clean;
  }

  function safeText(v, max) {
    return String(v == null ? '' : v).replace(/\0/g, '').trim().slice(0, max);
  }

  function uid(prefix) {
    return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  }

  function sanitizePixelId(v) {
    // Meta Pixel IDs are 15-16 digit numbers
    const raw = String(v == null ? '' : v).trim();
    return /^\d{10,20}$/.test(raw) ? raw : '';
  }

  function sanitizePixel(input, existing) {
    const raw = input && typeof input === 'object' ? input : {};
    return {
      id: existing?.id || safeText(raw.id, 80) || uid('pxl'),
      pixelName: safeText(raw.pixelName, 120) || 'Untitled Pixel',
      pixelId: sanitizePixelId(raw.pixelId),
      businessName: safeText(raw.businessName, 120),
      status: raw.status === 'inactive' ? 'inactive' : 'active',
      priority: Math.max(0, Math.min(100, Number(raw.priority) || 0)),
      notes: safeText(raw.notes, 500),
      createdAt: existing?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  }

  function sanitizeCustomEvent(input, existing) {
    const raw = input && typeof input === 'object' ? input : {};
    const trigger = ['click', 'form_submit', 'page_load', 'scroll_depth', 'url_visit'].includes(raw.trigger) ? raw.trigger : 'click';
    return {
      id: existing?.id || safeText(raw.id, 80) || uid('cev'),
      eventName: safeText(raw.eventName, 120) || 'CustomEvent',
      trigger,
      cssSelector: safeText(raw.cssSelector, 400),
      urlRule: safeText(raw.urlRule, 400),
      scrollPercent: Math.max(0, Math.min(100, Number(raw.scrollPercent) || 0)),
      enabled: raw.enabled !== false,
      params: (input && typeof raw.params === 'object' && !Array.isArray(raw.params)) ? raw.params : {},
      createdAt: existing?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  }

  function activePixels() {
    return readArray(pixelsFile)
      .filter((p) => p.status === 'active' && p.pixelId)
      .sort((a, b) => (b.priority || 0) - (a.priority || 0));
  }

  // -------- Snippet builders --------

  function buildHeadSnippet() {
    const settings = readSettings();
    if (!settings.enabled) return '';
    const pixels = activePixels();
    if (!pixels.length) return '';
    const ids = pixels.map((p) => p.pixelId);
    const consentLine = settings.requireConsent
      ? `fbq('consent', 'revoke');`
      : `fbq('consent', 'grant');`;
    const autoPageView = settings.autoStandardEvents ? ids.map((id) => `fbq('trackSingle', '${id}', 'PageView');`).join('\n') : '';
    return `<!-- Meta Pixel Code -->
<script>
!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');
${consentLine}
${ids.map((id) => `fbq('init', '${id}');`).join('\n')}
${autoPageView}
</script>
<!-- End Meta Pixel Code -->`;
  }

  function buildBodyOpenSnippet() {
    const settings = readSettings();
    if (!settings.enabled) return '';
    const pixels = activePixels();
    if (!pixels.length) return '';
    return pixels.map((p) =>
      `<noscript><img height="1" width="1" style="display:none" src="https://www.facebook.com/tr?id=${p.pixelId}&ev=PageView&noscript=1" alt=""/></noscript>`
    ).join('\n');
  }

  // Client-side runtime script tag (loaded on every page). Injects a small
  // config JSON into window.__MPX_CONFIG__ and pulls the runtime file.
  function buildRuntimeSnippet() {
    const settings = readSettings();
    if (!settings.enabled) return '';
    const pixels = activePixels();
    if (!pixels.length) return '';
    const customEvents = readArray(customEventsFile).filter((e) => e.enabled !== false);
    const publicConfig = {
      pixels: pixels.map((p) => ({ pixelId: p.pixelId, pixelName: p.pixelName })),
      requireConsent: settings.requireConsent,
      autoStandardEvents: settings.autoStandardEvents,
      trackScrollDepth: settings.trackScrollDepth,
      trackTimeOnPage: settings.trackTimeOnPage,
      trackWhatsApp: settings.trackWhatsApp,
      trackPhoneCalls: settings.trackPhoneCalls,
      debugMode: settings.debugMode,
      testMode: settings.testMode,
      customEvents,
    };
    const json = JSON.stringify(publicConfig).replace(/</g, '\\u003c');
    return `<script>window.__MPX_CONFIG__=${json};</script>
<script src="/js/meta-pixel-client.js" async></script>`;
  }

  // Idempotent injection into a raw HTML string (used for static pages).
  function injectIntoHtml(html) {
    const settings = readSettings();
    if (!settings.enabled) return html;
    if (!activePixels().length) return html;
    let out = String(html);
    const head = buildHeadSnippet();
    const body = buildBodyOpenSnippet();
    const runtime = buildRuntimeSnippet();
    const headMarker = '<!-- MPX Head -->';
    const bodyMarker = '<!-- MPX Body -->';
    if (head && out.indexOf(headMarker) === -1 && /<\/head\s*>/i.test(out)) {
      out = out.replace(/<\/head\s*>/i, `${headMarker}\n${head}\n${runtime}\n<!-- /MPX Head -->\n</head>`);
    }
    if (body && out.indexOf(bodyMarker) === -1 && /<body\b[^>]*>/i.test(out)) {
      out = out.replace(/(<body\b[^>]*>)/i, `$1\n${bodyMarker}\n${body}\n<!-- /MPX Body -->`);
    }
    return out;
  }

  // -------- Event logging --------

  function appendEvent(entry) {
    const log = readArray(eventLogFile);
    log.push(entry);
    // Cap the log at LOG_CAP to keep JSON reads fast.
    const trimmed = log.length > LOG_CAP ? log.slice(-LOG_CAP) : log;
    writeArray(eventLogFile, trimmed);
  }

  function logEvent(req, body) {
    const raw = body && typeof body === 'object' ? body : {};
    const eventName = safeText(raw.eventName, 80);
    if (!eventName) return null;
    const entry = {
      id: uid('evt'),
      eventName,
      eventType: ['standard', 'custom', 'auto'].includes(raw.eventType) ? raw.eventType : 'standard',
      pixelIds: Array.isArray(raw.pixelIds) ? raw.pixelIds.map((x) => safeText(x, 40)).filter(Boolean) : [],
      url: safeText(raw.url, 500),
      referrer: safeText(raw.referrer, 500),
      params: raw.params && typeof raw.params === 'object' ? raw.params : {},
      userAgent: safeText(req.get('user-agent') || '', 300),
      ip: String(req.ip || req.headers['x-forwarded-for'] || '').split(',')[0].slice(0, 80),
      createdAt: new Date().toISOString(),
    };
    appendEvent(entry);

    // If Conversion API is configured, forward server-side. Fire-and-forget.
    const settings = readSettings();
    if (settings.capiAccessToken && Array.isArray(entry.pixelIds) && entry.pixelIds.length) {
      entry.pixelIds.forEach((pid) => sendConversionApi(pid, entry, settings).catch(() => {}));
    }
    return entry;
  }

  // -------- Conversion API (server-side) --------

  function sha256(v) { return crypto.createHash('sha256').update(String(v).trim().toLowerCase()).digest('hex'); }

  function sendConversionApi(pixelId, entry, settings) {
    return new Promise((resolve, reject) => {
      if (!pixelId || !settings.capiAccessToken) return resolve(null);
      const payload = {
        data: [{
          event_name: entry.eventName,
          event_time: Math.floor(new Date(entry.createdAt || Date.now()).getTime() / 1000),
          action_source: 'website',
          event_source_url: entry.url || '',
          user_data: {
            client_ip_address: entry.ip || undefined,
            client_user_agent: entry.userAgent || undefined,
            em: entry.params?.email ? [sha256(entry.params.email)] : undefined,
            ph: entry.params?.phone ? [sha256(String(entry.params.phone).replace(/\D/g, ''))] : undefined,
          },
          custom_data: entry.params || {},
        }],
      };
      if (settings.capiTestEventCode) payload.test_event_code = settings.capiTestEventCode;
      const body = JSON.stringify(payload);
      const req = https.request({
        method: 'POST',
        hostname: 'graph.facebook.com',
        path: `/v18.0/${encodeURIComponent(pixelId)}/events?access_token=${encodeURIComponent(settings.capiAccessToken)}`,
        headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) },
        timeout: 8000,
      }, (res) => {
        let chunks = '';
        res.on('data', (c) => { chunks += c; });
        res.on('end', () => resolve({ statusCode: res.statusCode, body: chunks }));
      });
      req.on('error', reject);
      req.on('timeout', () => { req.destroy(new Error('timeout')); });
      req.write(body);
      req.end();
    });
  }

  // -------- Analytics helpers --------

  function inRange(iso, from, to) {
    const t = new Date(iso).getTime();
    if (!Number.isFinite(t)) return false;
    if (from && t < from) return false;
    if (to && t > to) return false;
    return true;
  }

  function analytics(query) {
    const range = String(query.range || 'last_7').toLowerCase();
    const now = Date.now();
    const DAY = 86400 * 1000;
    let from = null;
    let to = now;
    if (range === 'today') from = new Date().setHours(0, 0, 0, 0);
    else if (range === 'yesterday') { from = new Date(now - DAY).setHours(0, 0, 0, 0); to = new Date(now - DAY).setHours(23, 59, 59, 999); }
    else if (range === 'last_7') from = now - 7 * DAY;
    else if (range === 'last_30') from = now - 30 * DAY;
    else if (range === 'custom') {
      if (query.from) from = new Date(query.from).getTime();
      if (query.to) to = new Date(query.to).getTime();
    } else from = now - 7 * DAY;
    const log = readArray(eventLogFile).filter((e) => inRange(e.createdAt, from, to));
    const byName = {};
    log.forEach((e) => { byName[e.eventName] = (byName[e.eventName] || 0) + 1; });
    return {
      range, from: from ? new Date(from).toISOString() : null, to: new Date(to).toISOString(),
      total: log.length,
      byEvent: byName,
      recent: log.slice(-100).reverse(),
    };
  }

  function toCsv(rows) {
    if (!rows.length) return 'id,eventName,eventType,url,createdAt\n';
    const cols = ['id', 'eventName', 'eventType', 'url', 'referrer', 'createdAt', 'pixelIds'];
    const esc = (v) => `"${String(v == null ? '' : v).replace(/"/g, '""')}"`;
    const header = cols.join(',');
    const body = rows.map((r) => cols.map((c) => esc(Array.isArray(r[c]) ? r[c].join('|') : r[c])).join(',')).join('\n');
    return `${header}\n${body}\n`;
  }

  // -------- Route registration --------

  function registerRoutes(app, requireAdmin) {
    // --- Public endpoints (must come first so nothing shadows them) ---
    app.get('/api/meta-pixel', (_req, res) => {
      const settings = readSettings();
      res.json({
        ok: true,
        config: {
          enabled: settings.enabled,
          pixels: activePixels().map((p) => ({ pixelId: p.pixelId, pixelName: p.pixelName })),
          requireConsent: settings.requireConsent,
          autoStandardEvents: settings.autoStandardEvents,
          trackScrollDepth: settings.trackScrollDepth,
          trackTimeOnPage: settings.trackTimeOnPage,
          trackWhatsApp: settings.trackWhatsApp,
          trackPhoneCalls: settings.trackPhoneCalls,
          debugMode: settings.debugMode,
          customEvents: readArray(customEventsFile).filter((e) => e.enabled !== false),
        },
      });
    });

    app.post('/api/meta-pixel/log', (req, res) => {
      const entry = logEvent(req, req.body || {});
      res.json({ ok: Boolean(entry) });
    });

    // --- Admin endpoints: specific sub-paths BEFORE `/:id` catch-all ---

    // Settings
    app.get('/api/admin/meta-pixel/settings', (req, res) => {
      if (!requireAdmin(req, res)) return;
      res.json({ ok: true, settings: readSettings() });
    });

    app.put('/api/admin/meta-pixel/settings', (req, res) => {
      if (!requireAdmin(req, res)) return;
      const clean = writeSettings(req.body || {});
      res.json({ ok: true, settings: clean });
    });

    // Custom events CRUD
    app.get('/api/admin/meta-pixel/custom-events', (req, res) => {
      if (!requireAdmin(req, res)) return;
      res.json({ ok: true, customEvents: readArray(customEventsFile) });
    });

    app.post('/api/admin/meta-pixel/custom-events', (req, res) => {
      if (!requireAdmin(req, res)) return;
      const clean = sanitizeCustomEvent(req.body || {});
      const list = readArray(customEventsFile);
      list.push(clean);
      writeArray(customEventsFile, list);
      res.json({ ok: true, customEvent: clean });
    });

    app.put('/api/admin/meta-pixel/custom-events/:id', (req, res) => {
      if (!requireAdmin(req, res)) return;
      const list = readArray(customEventsFile);
      const idx = list.findIndex((e) => e.id === req.params.id);
      if (idx === -1) return res.status(404).json({ ok: false, error: 'Event not found.' });
      list[idx] = sanitizeCustomEvent(req.body || {}, list[idx]);
      writeArray(customEventsFile, list);
      res.json({ ok: true, customEvent: list[idx] });
    });

    app.delete('/api/admin/meta-pixel/custom-events/:id', (req, res) => {
      if (!requireAdmin(req, res)) return;
      writeArray(customEventsFile, readArray(customEventsFile).filter((e) => e.id !== req.params.id));
      res.json({ ok: true });
    });

    // Event log + analytics + export
    app.get('/api/admin/meta-pixel/events/export', (req, res) => {
      if (!requireAdmin(req, res)) return;
      const format = String(req.query.format || 'json').toLowerCase();
      const rows = analytics(req.query || {}).recent;
      if (format === 'csv') {
        res.setHeader('Content-Type', 'text/csv; charset=utf-8');
        res.setHeader('Content-Disposition', 'attachment; filename="meta-pixel-events.csv"');
        return res.send(toCsv(rows));
      }
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Content-Disposition', 'attachment; filename="meta-pixel-events.json"');
      res.send(JSON.stringify(rows, null, 2));
    });

    app.get('/api/admin/meta-pixel/events', (req, res) => {
      if (!requireAdmin(req, res)) return;
      res.json({ ok: true, analytics: analytics(req.query || {}) });
    });

    // Test event (via CAPI when configured, otherwise logs only)
    app.post('/api/admin/meta-pixel/test', (req, res) => {
      if (!requireAdmin(req, res)) return;
      const entry = logEvent(req, {
        eventName: safeText(req.body?.eventName, 80) || 'TestEvent',
        eventType: 'custom',
        pixelIds: activePixels().map((p) => p.pixelId),
        url: safeText(req.body?.url, 500),
        params: req.body?.params || { test: true },
      });
      res.json({ ok: true, event: entry });
    });

    // Pixel CRUD (must be LAST because `/:id` matches any trailing segment)
    app.get('/api/admin/meta-pixel', (req, res) => {
      if (!requireAdmin(req, res)) return;
      res.json({ ok: true, pixels: readArray(pixelsFile), settings: readSettings() });
    });

    app.post('/api/admin/meta-pixel', (req, res) => {
      if (!requireAdmin(req, res)) return;
      const clean = sanitizePixel(req.body || {});
      if (!clean.pixelId) return res.status(400).json({ ok: false, error: 'Invalid Meta Pixel ID (must be 10-20 digits).' });
      const list = readArray(pixelsFile);
      list.push(clean);
      writeArray(pixelsFile, list);
      res.json({ ok: true, pixel: clean });
    });

    app.put('/api/admin/meta-pixel/:id', (req, res) => {
      if (!requireAdmin(req, res)) return;
      const list = readArray(pixelsFile);
      const idx = list.findIndex((p) => p.id === req.params.id);
      if (idx === -1) return res.status(404).json({ ok: false, error: 'Pixel not found.' });
      const clean = sanitizePixel(req.body || {}, list[idx]);
      if (!clean.pixelId) return res.status(400).json({ ok: false, error: 'Invalid Meta Pixel ID.' });
      list[idx] = clean;
      writeArray(pixelsFile, list);
      res.json({ ok: true, pixel: clean });
    });

    app.delete('/api/admin/meta-pixel/:id', (req, res) => {
      if (!requireAdmin(req, res)) return;
      const list = readArray(pixelsFile).filter((p) => p.id !== req.params.id);
      writeArray(pixelsFile, list);
      res.json({ ok: true });
    });
  }

  return {
    buildHeadSnippet,
    buildBodyOpenSnippet,
    buildRuntimeSnippet,
    injectIntoHtml,
    registerRoutes,
    readSettings,
    activePixels,
  };
}

module.exports = { createMetaPixelManager };
