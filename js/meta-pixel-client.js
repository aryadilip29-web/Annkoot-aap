/* Meta Pixel client-side runtime.
 * Reads config from window.__MPX_CONFIG__ (injected by server).
 * Fires standard + form + WhatsApp + call + button + scroll + time + custom events.
 * All events go through fbq('trackSingle', pixelId, ...) so multi-pixel setups
 * don't double-fire. Server-side logging (for the admin dashboard) is fire-and-forget.
 */
(function () {
  var CFG = window.__MPX_CONFIG__ || null;
  if (!CFG || !Array.isArray(CFG.pixels) || !CFG.pixels.length) return;

  var CONSENT_KEY = 'annkoot_mpx_consent';
  var pixelIds = CFG.pixels.map(function (p) { return p.pixelId; });

  function log(name, params, type) {
    if (CFG.debugMode) {
      try { console.log('[MPX]', name, params || {}, '(type=', type || 'standard', ')'); } catch (_) {}
    }
    // Fire to all active pixels via fbq if available.
    if (typeof window.fbq === 'function') {
      pixelIds.forEach(function (pid) {
        try { window.fbq('trackSingle', pid, name, params || {}); } catch (_) {}
      });
    }
    // Send to our own event log (fire and forget).
    try {
      var body = JSON.stringify({
        eventName: name,
        eventType: type || 'standard',
        pixelIds: pixelIds,
        url: location.href,
        referrer: document.referrer,
        params: params || {},
      });
      if (navigator.sendBeacon) {
        navigator.sendBeacon('/api/meta-pixel/log', new Blob([body], { type: 'application/json' }));
      } else {
        fetch('/api/meta-pixel/log', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: body, keepalive: true });
      }
    } catch (_) {}
  }

  function hasConsent() {
    if (!CFG.requireConsent) return true;
    try { return localStorage.getItem(CONSENT_KEY) === 'granted'; } catch (_) { return false; }
  }

  function grantConsent() {
    try { localStorage.setItem(CONSENT_KEY, 'granted'); } catch (_) {}
    if (typeof window.fbq === 'function') { try { window.fbq('consent', 'grant'); } catch (_) {} }
    hideBanner();
    // Re-fire PageView now that consent is granted, once.
    if (CFG.autoStandardEvents) log('PageView', {}, 'auto');
    initTracking();
  }

  function denyConsent() {
    try { localStorage.setItem(CONSENT_KEY, 'denied'); } catch (_) {}
    hideBanner();
  }

  function showConsentBanner() {
    if (document.getElementById('mpxConsentBanner')) return;
    var d = document.createElement('div');
    d.id = 'mpxConsentBanner';
    d.setAttribute('data-testid', 'mpx-consent-banner');
    d.style.cssText = 'position:fixed;left:16px;right:16px;bottom:16px;z-index:9999;background:#0f172a;color:#f8fafc;padding:16px 20px;border-radius:14px;font-family:system-ui,sans-serif;font-size:14px;line-height:1.45;box-shadow:0 12px 32px rgba(0,0,0,0.35);display:flex;flex-wrap:wrap;gap:12px;align-items:center;justify-content:space-between;';
    d.innerHTML = '<span style="flex:1;min-width:220px;">We use cookies and Meta Pixel to improve your experience and measure marketing performance. See our privacy policy for details.</span>'
      + '<span style="display:flex;gap:8px;flex-wrap:wrap;">'
      + '<button data-testid="mpx-consent-accept" style="background:#22c55e;color:#0f172a;font-weight:700;border:0;padding:9px 16px;border-radius:999px;cursor:pointer;">Accept all</button>'
      + '<button data-testid="mpx-consent-reject" style="background:transparent;color:#f8fafc;border:1px solid rgba(255,255,255,0.4);padding:9px 16px;border-radius:999px;cursor:pointer;">Reject</button>'
      + '</span>';
    document.body.appendChild(d);
    d.querySelector('[data-testid="mpx-consent-accept"]').addEventListener('click', grantConsent);
    d.querySelector('[data-testid="mpx-consent-reject"]').addEventListener('click', denyConsent);
  }

  function hideBanner() {
    var el = document.getElementById('mpxConsentBanner');
    if (el) el.parentNode.removeChild(el);
  }

  function initTracking() {
    if (!hasConsent()) return;

    // Standard PageView already fires from the base snippet; we still log
    // it to our own event log for the analytics dashboard.
    if (CFG.autoStandardEvents) log('PageView', { title: document.title }, 'auto');

    // ViewContent for product pages
    if (/^\/products\/[^/]+/.test(location.pathname)) {
      var name = (document.querySelector('h1') || {}).textContent || document.title;
      log('ViewContent', {
        content_type: 'product',
        content_name: (name || '').trim().slice(0, 200),
        content_category: 'cattle-feed',
        content_ids: [location.pathname.split('/').filter(Boolean).pop()],
        currency: 'INR',
      }, 'auto');
    }

    // ReadArticle for blog pages (any `/blog/*` or `.blog-post` marker)
    if (/^\/blog\//.test(location.pathname) || document.querySelector('.blog-post, [data-mpx-blog]')) {
      log('ViewContent', { content_type: 'article', content_name: document.title }, 'auto');
      log('ReadArticle', { content_name: document.title }, 'custom');
    }

    // Search event
    var q = new URLSearchParams(location.search).get('q') || new URLSearchParams(location.search).get('search');
    if (q) log('Search', { search_string: q.slice(0, 200) }, 'auto');

    // Form submissions -> Lead
    document.addEventListener('submit', function (ev) {
      var form = ev.target;
      if (!form || !form.matches || !form.matches('form')) return;
      // Skip login/admin forms
      if (form.closest && form.closest('.admin-shell, #adminMessage')) return;
      var formName = form.getAttribute('data-mpx-form') || form.name || form.id || form.className || 'unknown-form';
      var event = form.getAttribute('data-mpx-event') || 'Lead';
      var content = form.getAttribute('data-mpx-content') || '';
      var fd;
      try { fd = new FormData(form); } catch (_) { fd = null; }
      var params = { form_name: formName };
      if (content) params.content_name = content;
      // Common lead fields
      if (fd) {
        var email = fd.get('email');
        var phone = fd.get('phone') || fd.get('mobile') || fd.get('whatsapp');
        var name = fd.get('name');
        if (email) params.email = String(email).slice(0, 200);
        if (phone) params.phone = String(phone).slice(0, 40);
        if (name) params.name = String(name).slice(0, 200);
        var it = fd.get('inquiryType');
        if (it) params.inquiry_type = String(it).slice(0, 80);
      }
      log(event, params, 'auto');
      // Emit the more specific Contact event too for dealership/contact forms.
      var lower = String(formName).toLowerCase();
      if (/(contact|dealership|distributor|dealer)/.test(lower)) log('Contact', params, 'auto');
    }, true);

    // Delegated click handling for WhatsApp, tel, and button events
    document.addEventListener('click', function (ev) {
      var el = ev.target;
      if (!el || !el.closest) return;
      var link = el.closest('a');
      if (link) {
        var href = link.getAttribute('href') || '';
        if (CFG.trackWhatsApp && /^https?:\/\/(wa\.me|api\.whatsapp\.com)/i.test(href)) {
          log('Contact', { channel: 'whatsapp', href: href, location: link.getAttribute('data-mpx-source') || 'link' }, 'auto');
        } else if (CFG.trackPhoneCalls && /^tel:/i.test(href)) {
          log('Contact', { channel: 'phone', href: href, location: link.getAttribute('data-mpx-source') || 'link' }, 'auto');
        }
      }
      // Buttons or links with data-mpx-event attribute -> fire custom event
      var trigger = el.closest('[data-mpx-event]');
      if (trigger) {
        var eventName = trigger.getAttribute('data-mpx-event');
        if (eventName) {
          var params = {};
          try {
            var raw = trigger.getAttribute('data-mpx-params');
            if (raw) params = JSON.parse(raw);
          } catch (_) {}
          log(eventName, params, 'custom');
        }
      }
    }, true);

    // Scroll depth 25/50/75/100
    if (CFG.trackScrollDepth) {
      var fired = {};
      var checkScroll = function () {
        var scrolled = window.scrollY + window.innerHeight;
        var height = document.documentElement.scrollHeight;
        if (height <= 0) return;
        var pct = Math.min(100, Math.round((scrolled / height) * 100));
        [25, 50, 75, 100].forEach(function (mark) {
          if (pct >= mark && !fired[mark]) {
            fired[mark] = true;
            log('ScrollDepth', { percent: mark, url: location.pathname }, 'auto');
          }
        });
      };
      window.addEventListener('scroll', throttle(checkScroll, 300), { passive: true });
    }

    // Time on page 30/60/120
    if (CFG.trackTimeOnPage) {
      [30, 60, 120].forEach(function (sec) {
        setTimeout(function () {
          if (document.visibilityState !== 'hidden') {
            log('TimeOnPage', { seconds: sec, url: location.pathname }, 'auto');
          }
        }, sec * 1000);
      });
    }

    // Admin-defined custom events
    (CFG.customEvents || []).forEach(function (ce) {
      wireCustomEvent(ce);
    });
  }

  function wireCustomEvent(ce) {
    if (!ce || !ce.eventName) return;
    // URL rule check
    if (ce.urlRule) {
      var matched = false;
      try {
        if (ce.urlRule.indexOf('*') !== -1) {
          var re = new RegExp('^' + ce.urlRule.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*') + '$');
          matched = re.test(location.pathname);
        } else {
          matched = location.pathname.indexOf(ce.urlRule) !== -1;
        }
      } catch (_) { matched = false; }
      if (!matched) return;
    }
    var params = Object.assign({}, ce.params || {});
    if (ce.trigger === 'page_load') {
      setTimeout(function () { log(ce.eventName, params, 'custom'); }, 100);
    } else if (ce.trigger === 'url_visit') {
      log(ce.eventName, params, 'custom');
    } else if (ce.trigger === 'click' && ce.cssSelector) {
      document.addEventListener('click', function (ev) {
        try {
          if (ev.target.closest && ev.target.closest(ce.cssSelector)) log(ce.eventName, params, 'custom');
        } catch (_) {}
      }, true);
    } else if (ce.trigger === 'form_submit' && ce.cssSelector) {
      document.addEventListener('submit', function (ev) {
        try {
          if (ev.target.closest && ev.target.closest(ce.cssSelector)) log(ce.eventName, params, 'custom');
        } catch (_) {}
      }, true);
    } else if (ce.trigger === 'scroll_depth' && ce.scrollPercent) {
      var fired = false;
      window.addEventListener('scroll', throttle(function () {
        if (fired) return;
        var scrolled = window.scrollY + window.innerHeight;
        var height = document.documentElement.scrollHeight;
        if (height && (scrolled / height) * 100 >= ce.scrollPercent) {
          fired = true;
          log(ce.eventName, params, 'custom');
        }
      }, 300), { passive: true });
    }
  }

  function throttle(fn, wait) {
    var last = 0;
    return function () {
      var now = Date.now();
      if (now - last >= wait) { last = now; fn.apply(this, arguments); }
    };
  }

  function boot() {
    if (CFG.requireConsent && !hasConsent()) {
      showConsentBanner();
    } else {
      initTracking();
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
