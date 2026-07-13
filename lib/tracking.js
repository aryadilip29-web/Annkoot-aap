const fs = require('fs');
const path = require('path');

// Google Tag / tracking config manager.
// Stores GA4 Measurement ID (G-XXXX) and GTM Container ID (GTM-XXXX) in
// data/tracking-config.json and produces the exact HTML snippets that must be
// injected in every rendered page (custom pages + static HTML files).

function createTrackingManager(options) {
  const dataDir = options.dataDir;
  const configFile = path.join(dataDir, 'tracking-config.json');

  function readConfig() {
    try {
      const raw = fs.readFileSync(configFile, 'utf8').trim();
      if (!raw) return defaults();
      const parsed = JSON.parse(raw);
      return sanitize(parsed);
    } catch (_error) {
      return defaults();
    }
  }

  function writeConfig(next) {
    const clean = sanitize(next);
    fs.mkdirSync(dataDir, { recursive: true });
    fs.writeFileSync(configFile, `${JSON.stringify(clean, null, 2)}\n`, 'utf8');
    return clean;
  }

  function defaults() {
    return {
      ga4Id: '',
      gtmId: '',
      enabled: false,
      anonymizeIp: true,
      updatedAt: '',
    };
  }

  // Whitelist: GA4 IDs look like G-XXXXXXXXXX, AW-XXXX (Ads),
  // UA-XXXXXX-Y (legacy). GTM IDs look like GTM-XXXXXX.
  function sanitizeMeasurementId(value) {
    const raw = String(value == null ? '' : value).trim().toUpperCase().slice(0, 40);
    if (!raw) return '';
    if (/^(G|AW)-[A-Z0-9]{4,20}$/.test(raw)) return raw;
    if (/^UA-\d{4,10}-\d{1,3}$/.test(raw)) return raw;
    return '';
  }

  function sanitizeGtmId(value) {
    const raw = String(value == null ? '' : value).trim().toUpperCase().slice(0, 20);
    if (!raw) return '';
    return /^GTM-[A-Z0-9]{4,10}$/.test(raw) ? raw : '';
  }

  function sanitize(input) {
    const raw = input && typeof input === 'object' ? input : {};
    const clean = defaults();
    clean.ga4Id = sanitizeMeasurementId(raw.ga4Id);
    clean.gtmId = sanitizeGtmId(raw.gtmId);
    clean.enabled = Boolean(raw.enabled);
    clean.anonymizeIp = raw.anonymizeIp !== false;
    clean.updatedAt = new Date().toISOString();
    return clean;
  }

  // Return the HTML string to inject inside <head>. Empty string when nothing
  // to inject so callers do not paint an empty <script>.
  function buildHeadSnippet(config) {
    const cfg = config || readConfig();
    if (!cfg.enabled) return '';
    const parts = [];
    if (cfg.gtmId) {
      parts.push(
        `<!-- Google Tag Manager -->\n` +
          `<script>(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':\n` +
          `new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],\n` +
          `j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=\n` +
          `'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);\n` +
          `})(window,document,'script','dataLayer','${cfg.gtmId}');</script>\n` +
          `<!-- End Google Tag Manager -->`
      );
    }
    if (cfg.ga4Id) {
      const extraConfig = cfg.anonymizeIp ? `, { anonymize_ip: true }` : '';
      parts.push(
        `<!-- Google tag (gtag.js) -->\n` +
          `<script async src="https://www.googletagmanager.com/gtag/js?id=${cfg.ga4Id}"></script>\n` +
          `<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}` +
          `gtag('js', new Date());gtag('config', '${cfg.ga4Id}'${extraConfig});</script>`
      );
    }
    return parts.join('\n');
  }

  // Return the HTML string to inject immediately after <body>. GTM requires
  // a <noscript> iframe fallback here. GA4 alone needs nothing.
  function buildBodyOpenSnippet(config) {
    const cfg = config || readConfig();
    if (!cfg.enabled || !cfg.gtmId) return '';
    return `<!-- Google Tag Manager (noscript) -->\n` +
      `<noscript><iframe src="https://www.googletagmanager.com/ns.html?id=${cfg.gtmId}"\n` +
      `height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>\n` +
      `<!-- End Google Tag Manager (noscript) -->`;
  }

  // Given raw HTML for a static page, inject tracking snippets in the right
  // places. Idempotent: if the snippet is already present (by marker comment)
  // it is not injected twice.
  function injectIntoHtml(html) {
    const cfg = readConfig();
    if (!cfg.enabled || (!cfg.ga4Id && !cfg.gtmId)) return html;
    let out = String(html);

    const headSnippet = buildHeadSnippet(cfg);
    if (headSnippet) {
      const marker = '<!-- Annkoot Tracking Head -->';
      if (out.indexOf(marker) === -1) {
        const injected = `${marker}\n${headSnippet}\n<!-- /Annkoot Tracking Head -->`;
        if (/<\/head\s*>/i.test(out)) {
          out = out.replace(/<\/head\s*>/i, `${injected}\n</head>`);
        } else {
          // No </head>? prepend to document.
          out = `${injected}\n${out}`;
        }
      }
    }

    const bodySnippet = buildBodyOpenSnippet(cfg);
    if (bodySnippet) {
      const marker = '<!-- Annkoot Tracking Body -->';
      if (out.indexOf(marker) === -1) {
        const injected = `${marker}\n${bodySnippet}\n<!-- /Annkoot Tracking Body -->`;
        if (/<body\b[^>]*>/i.test(out)) {
          out = out.replace(/(<body\b[^>]*>)/i, `$1\n${injected}`);
        }
      }
    }

    return out;
  }

  function registerRoutes(app, requireAdmin) {
    app.get('/api/admin/tracking', (req, res) => {
      if (!requireAdmin(req, res)) return;
      return res.json({ ok: true, config: readConfig() });
    });

    app.put('/api/admin/tracking', (req, res) => {
      if (!requireAdmin(req, res)) return;
      try {
        const clean = writeConfig(req.body || {});
        return res.json({ ok: true, config: clean });
      } catch (error) {
        return res.status(400).json({ ok: false, error: error.message || 'Unable to save tracking config.' });
      }
    });

    // Small public endpoint returning ONLY the effective public IDs. Useful if
    // frontend JS ever wants to fire custom events. Never exposes anything
    // that is not already in the emitted HTML.
    app.get('/api/tracking', (_req, res) => {
      const cfg = readConfig();
      res.json({
        ok: true,
        config: {
          ga4Id: cfg.enabled ? cfg.ga4Id : '',
          gtmId: cfg.enabled ? cfg.gtmId : '',
          enabled: Boolean(cfg.enabled),
        },
      });
    });
  }

  return {
    readConfig,
    writeConfig,
    buildHeadSnippet,
    buildBodyOpenSnippet,
    injectIntoHtml,
    registerRoutes,
  };
}

module.exports = { createTrackingManager };
