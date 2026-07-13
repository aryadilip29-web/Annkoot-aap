const fs = require('fs');
const path = require('path');

const PAGE_STATUSES = new Set(['published', 'draft', 'scheduled', 'trash']);
const RESERVED_PREFIXES = [
  '/admin',
  '/api',
  '/products',
  '/blog',
  '/images',
  '/css',
  '/js',
  '/components',
  '/data',
  '/node_modules',
  '/uploads',
  
];
const RESERVED_EXACT = new Set([
  '/',
  '/index.html',
  '/products.html',
  '/product-detail.html',
  '/about',
  '/about.html',
  '/dealership',
  '/dealership.html',
  '/gallery',
  '/gallery.html',
  '/cattle-feed-dealership-in-india.html',
  '/sitemap.xml',
  '/robots.txt',
  '/favicon.ico',
  '/404.html'
]);

const ALLOWED_TAGS = new Set([
  'p', 'h2', 'h3', 'h4', 'h5', 'strong', 'b', 'em', 'i', 'u', 'ul', 'ol', 'li',
  'a', 'img', 'table', 'thead', 'tbody', 'tr', 'th', 'td', 'blockquote', 'br',
  'hr', 'span', 'div', 'pre', 'code', 'style'
]);
const VOID_TAGS = new Set(['br', 'hr', 'img']);
const ALLOWED_ATTRS = {
  a: new Set(['href', 'title', 'target', 'rel', 'class']),
  img: new Set(['src', 'alt', 'title', 'loading', 'width', 'height', 'class']),
  table: new Set(['class']),
  th: new Set(['colspan', 'rowspan']),
  td: new Set(['colspan', 'rowspan']),
  div: new Set(['class']),
  span: new Set(['class']),
  p: new Set(['class']),
  h2: new Set(['id', 'class']),
  h3: new Set(['id', 'class']),
  h4: new Set(['id', 'class']),
  h5: new Set(['id', 'class'])
};

function createCustomPagesManager(options) {
  const rootDir = options.rootDir;
  const dataDir = options.dataDir || path.join(rootDir, 'data');
  const pagesFile = path.join(dataDir, 'pages.json');
  const auditFile = path.join(dataDir, 'audit-log.json');
  const backupsDir = path.join(dataDir, 'backups');

  ensureStorage();

  function ensureStorage() {
    fs.mkdirSync(dataDir, { recursive: true });
    fs.mkdirSync(backupsDir, { recursive: true });
    if (!fs.existsSync(pagesFile)) {
      atomicWriteJson(pagesFile, []);
    }
    if (!fs.existsSync(auditFile)) {
      atomicWriteJson(auditFile, []);
    }
  }

  function atomicWriteJson(file, data) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    if (fs.existsSync(file)) {
      const backupName = `${path.basename(file, '.json')}-${Date.now()}.json`;
      fs.copyFileSync(file, path.join(backupsDir, backupName));
    }
    const tmp = `${file}.${process.pid}.${Date.now()}.tmp`;
    fs.writeFileSync(tmp, `${JSON.stringify(data, null, 2)}\n`, 'utf8');
    fs.renameSync(tmp, file);
  }

  function readJsonArray(file) {
    ensureStorage();
    try {
      const raw = fs.readFileSync(file, 'utf8').trim();
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (_error) {
      return [];
    }
  }

  function readPages(includeTrash = true) {
    const pages = readJsonArray(pagesFile);
    return includeTrash ? pages : pages.filter((page) => page.status !== 'trash');
  }

  function writePages(pages) {
    atomicWriteJson(pagesFile, pages);
  }

  function audit(req, action, page) {
    try {
      const rows = readJsonArray(auditFile);
      rows.push({
        id: createId('audit'),
        action,
        pageId: page?.id || '',
        pageTitle: page?.title || '',
        customPath: page?.customPath || '',
        createdAt: new Date().toISOString(),
        ip: String(req.ip || req.headers['x-forwarded-for'] || '').split(',')[0].slice(0, 80)
      });
      atomicWriteJson(auditFile, rows.slice(-1000));
    } catch (_error) {
      // Audit logging should never break page management.
    }
  }

  function createId(prefix = 'page') {
    return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  }

  function escapeHtml(value) {
    return String(value || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function stripTags(value) {
    return String(value || '').replace(/<[^>]*>/g, ' ');
  }

  function slugify(value) {
    return String(value || '')
      .trim()
      .toLowerCase()
      .replace(/&/g, ' and ')
      .replace(/[^a-z0-9/ -]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .replace(/\/+/g, '/')
      .replace(/^[-/]+|[-/]+$/g, '');
  }

  function normalizeCustomPath(input, titleFallback = '') {
    let value = String(input || '').trim();
    if (!value) value = slugify(titleFallback);
    value = value.replace(/^https?:\/\/[^/]+/i, '');
    value = value.split('#')[0].split('?')[0].trim();
    value = decodeURIComponentSafe(value);
    value = value.replace(/\\/g, '/').replace(/\/+/g, '/');
    value = value.startsWith('/') ? value : `/${value}`;
    value = value.replace(/\/+$/g, '');
    if (value === '') value = '/';
    return value;
  }

  function decodeURIComponentSafe(value) {
    try {
      return decodeURIComponent(value);
    } catch (_error) {
      return value;
    }
  }

  function validateCustomPath(customPath, existingId = '') {
    const normalized = normalizeCustomPath(customPath);
    if (!normalized || normalized === '/') {
      return { ok: false, error: 'Custom URL is required.' };
    }
    if (normalized.length > 220) {
      return { ok: false, error: 'Custom URL is too long.' };
    }
    if (normalized.includes('..') || normalized.includes('//') || /%2e|%2f|%5c/i.test(customPath)) {
      return { ok: false, error: 'Custom URL contains unsafe path traversal characters.' };
    }
    if (!/^\/[a-zA-Z0-9][a-zA-Z0-9/_-]*(?:[a-zA-Z0-9])?$/.test(normalized)) {
      return { ok: false, error: 'Use only letters, numbers, hyphens, underscores, and forward slashes.' };
    }
    const lowered = normalized.toLowerCase();
    if (RESERVED_EXACT.has(lowered)) {
      return { ok: false, error: 'This URL is reserved by the website.' };
    }
    const blockedPrefix = RESERVED_PREFIXES.find((prefix) => lowered === prefix || lowered.startsWith(`${prefix}/`));
    if (blockedPrefix) {
      return { ok: false, error: `URLs under ${blockedPrefix} are reserved.` };
    }
    const filePath = path.normalize(path.join(rootDir, normalized));
    if (filePath.startsWith(rootDir) && fs.existsSync(filePath)) {
      return { ok: false, error: 'This URL conflicts with an existing file or route.' };
    }
    const duplicate = readPages(true).find((page) =>
      page.id !== existingId && normalizeCustomPath(page.customPath || page.slug).toLowerCase() === lowered
    );
    if (duplicate) {
      return { ok: false, error: 'A custom page with this URL already exists.' };
    }
    return { ok: true, customPath: normalized };
  }

  function safeText(value, max = 5000) {
    return String(value || '').replace(/\0/g, '').trim().slice(0, max);
  }

  function safeUrl(value, allowHash = true) {
    const raw = safeText(value, 600);
    if (!raw) return '';
    if (allowHash && raw.startsWith('#')) return raw.replace(/[<>"']/g, '');
    if (raw.startsWith('/')) {
      if (raw.includes('..') || raw.startsWith('//')) return '';
      return raw.replace(/[<>"']/g, '');
    }
    try {
      const url = new URL(raw);
      if (!['http:', 'https:', 'tel:', 'mailto:'].includes(url.protocol)) return '';
      return url.toString();
    } catch (_error) {
      return '';
    }
  }

  function safeColor(value, fallback = '') {
    const color = safeText(value, 40);
    if (!color) return fallback;
    if (/^#[0-9a-fA-F]{3,8}$/.test(color)) return color;
    if (/^rgba?\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}(?:\s*,\s*(?:0|1|0?\.\d+))?\s*\)$/.test(color)) return color;
    if (/^[a-zA-Z]{3,24}$/.test(color)) return color;
    return fallback;
  }

  function sanitizeAttributes(tag, attrsText) {
    const allowed = ALLOWED_ATTRS[tag] || new Set();
    const attrs = [];
    String(attrsText || '').replace(/([a-zA-Z0-9:-]+)(?:\s*=\s*("([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g, (_m, name, _raw, v1, v2, v3) => {
      const attrName = String(name || '').toLowerCase();
      if (attrName.startsWith('on') || attrName === 'style' || attrName === 'srcset') return '';
      if (!allowed.has(attrName)) return '';
      let attrValue = safeText(v1 || v2 || v3 || '', 1200);
      if (['href', 'src'].includes(attrName)) {
        attrValue = safeUrl(attrValue);
        if (!attrValue) return '';
      }
      if (attrName === 'target' && attrValue !== '_blank') return '';
      if (attrName === 'class') {
        attrValue = attrValue.split(/\s+/).filter((part) => /^[-_a-zA-Z0-9]+$/.test(part)).slice(0, 8).join(' ');
      }
      if (['colspan', 'rowspan', 'width', 'height'].includes(attrName)) {
        attrValue = String(Math.max(1, Math.min(12, Number(attrValue) || 1)));
      }
      if (attrName === 'loading') attrValue = 'lazy';
      attrs.push(`${attrName}="${escapeHtml(attrValue)}"`);
      return '';
    });
    if (tag === 'a') {
      attrs.push('rel="noopener noreferrer"');
    }
    if (tag === 'img' && !attrs.some((attr) => attr.startsWith('alt='))) {
      attrs.push('alt=""');
    }
    if (tag === 'img' && !attrs.some((attr) => attr.startsWith('loading='))) {
      attrs.push('loading="lazy"');
    }
    return attrs.length ? ` ${Array.from(new Set(attrs)).join(' ')}` : '';
  }

  function sanitizeHtml(html) {
    let input = String(html || '').replace(/\0/g, '');
    input = input.replace(/<!--[\s\S]*?-->/g, '');
    input = input.replace(/<(script|iframe|object|embed|svg|math|template|form|input|button|textarea|select|link|meta)[\s\S]*?>[\s\S]*?<\/\1>/gi, '');
    input = input.replace(/<\/?(script|iframe|object|embed|svg|math|template|form|input|button|textarea|select|link|meta)[^>]*>/gi, '');
    return input.replace(/<\/?([a-zA-Z0-9]+)([^>]*)>/g, (match, rawTag, attrsText) => {
      const isClosing = /^<\//.test(match);
      const tag = String(rawTag || '').toLowerCase();
      if (!ALLOWED_TAGS.has(tag)) return '';
      if (isClosing) return VOID_TAGS.has(tag) ? '' : `</${tag}>`;
      return `<${tag}${sanitizeAttributes(tag, attrsText)}${VOID_TAGS.has(tag) ? '>' : '>'}`;
    });
  }

  function sanitizeCodeHtml(html) {
    let input = String(html || '').replace(/\0/g, '');
    input = input.replace(/<!--[\s\S]*?-->/g, '');
    input = input.replace(/<(script|iframe|object|embed|svg|math|template|form|input|button|textarea|select|link|meta)[\s\S]*?>[\s\S]*?<\/\1>/gi, '');
    input = input.replace(/<\/?(script|iframe|object|embed|svg|math|template|form|input|button|textarea|select|link|meta)[^>]*>/gi, '');
    return input.replace(/<\/?([a-zA-Z0-9]+)([^>]*)>/g, (match, rawTag, attrsText) => {
      const isClosing = /^<\//.test(match);
      const tag = String(rawTag || '').toLowerCase();
      if (!ALLOWED_TAGS.has(tag) && tag !== 'html' && tag !== 'head' && tag !== 'body' && tag !== 'title') return '';
      if (isClosing) return VOID_TAGS.has(tag) ? '' : `</${tag}>`;
      return `<${tag}${sanitizeAttributes(tag, attrsText)}${VOID_TAGS.has(tag) ? '>' : '>'}`;
    });
  }

  function sanitizeFaqItems(items) {
    return (Array.isArray(items) ? items : [])
      .map((item) => ({
        id: safeText(item.id || createId('faq'), 80),
        question: safeText(item.question, 500),
        answer: sanitizeHtml(item.answer || '')
      }))
      .filter((item) => item.question || item.answer);
  }

  function sanitizeHero(hero) {
    const raw = hero && typeof hero === 'object' ? hero : {};
    const slides = (Array.isArray(raw.slides) ? raw.slides : []).map((slide) => ({
      id: safeText(slide.id || createId('slide'), 80),
      enabled: slide.enabled !== false,
      desktopImage: safeUrl(slide.desktopImage || ''),
      mobileImage: safeUrl(slide.mobileImage || ''),
      imageAlt: safeText(slide.imageAlt, 300),
      badgeText: safeText(slide.badgeText, 150),
      heading: safeText(slide.heading, 300),
      highlight: safeText(slide.highlight, 200),
      description: safeText(slide.description, 1000),
      primaryText: safeText(slide.primaryText, 100),
      primaryUrl: safeUrl(slide.primaryUrl || '#contact'),
      secondaryText: safeText(slide.secondaryText, 100),
      secondaryUrl: safeUrl(slide.secondaryUrl || '#products'),
      textAlign: ['left', 'center', 'right'].includes(slide.textAlign) ? slide.textAlign : 'left',
      overlayColor: safeColor(slide.overlayColor, ''),
      overlayOpacity: Math.max(0, Math.min(0.9, Number(slide.overlayOpacity) || 0.25))
    }));
    return {
      enabled: raw.enabled !== false,
      type: raw.type === 'single' ? 'single' : 'slider',
      slides
    };
  }

  function sanitizeSettings(settings) {
    const raw = settings && typeof settings === 'object' ? settings : {};
    return {
      backgroundColor: safeColor(raw.backgroundColor, ''),
      textColor: safeColor(raw.textColor, ''),
      containerWidth: ['narrow', 'normal', 'wide'].includes(raw.containerWidth) ? raw.containerWidth : 'normal',
      layout: raw.layout === 'full' ? 'full' : 'boxed',
      topPadding: Math.max(0, Math.min(180, Number(raw.topPadding) || 60)),
      bottomPadding: Math.max(0, Math.min(180, Number(raw.bottomPadding) || 60)),
      cssClass: safeText(raw.cssClass, 120).replace(/[^a-zA-Z0-9 _-]/g, ''),
      sectionId: safeText(raw.sectionId, 80).replace(/[^a-zA-Z0-9_-]/g, ''),
      customCss: sanitizeCustomCss(raw.customCss)
    };
  }

  // Sanitize raw user CSS: strip HTML break-out sequences, JS urls, comments' script tags, and cap length.
  function sanitizeCustomCss(input) {
    let css = String(input == null ? '' : input);
    const originalLength = css.length;
    
    // Remove NULs
    css = css.replace(/\0/g, '');
    // Remove any HTML tags that could break out of the <style> block
    css = css.replace(/<\/?\s*(style|script|iframe|object|embed|link|meta)\b[^>]*>/gi, '');
    // Block javascript: and data: script URLs inside url(...) declarations
    css = css.replace(/url\(\s*(['"]?)\s*(javascript|vbscript|data\s*:\s*text\/html)[^)]*\)/gi, 'url()');
    // Block CSS `expression(...)` (legacy IE) and `behavior:` used for XSS
    css = css.replace(/expression\s*\(/gi, '');
    css = css.replace(/behavior\s*:/gi, '');
    
    // Cap length - increased from 20KB to 200KB for better support of complex pages
    // 200KB allows for rich animations, extensive media queries, and detailed styling
    const MAX_CSS_LENGTH = 200000; // 200KB per section
    
    css = css.trim();
    
    // Log warning if CSS is being truncated
    if (css.length > MAX_CSS_LENGTH) {
      console.warn(`[CSS Truncation Warning] Section CSS truncated from ${css.length} to ${MAX_CSS_LENGTH} characters (${(css.length / 1024).toFixed(1)}KB → ${(MAX_CSS_LENGTH / 1024).toFixed(1)}KB)`);
      css = css.slice(0, MAX_CSS_LENGTH);
    }
    
    // Log info for very large CSS blocks (but not truncated)
    if (css.length > 100000 && css.length <= MAX_CSS_LENGTH) {
      console.info(`[CSS Size Info] Large CSS block detected: ${(css.length / 1024).toFixed(1)}KB in section`);
    }
    
    return css;
  }

  // Scope raw user CSS to a wrapper `#section-<id>` so it cannot bleed into
  // other sections/pages. At-rules like @media / @supports are handled by
  // scoping selectors inside their bodies; @keyframes / @font-face / @import
  // are left untouched.
  function scopeCustomCss(css, sectionId) {
    const cleaned = sanitizeCustomCss(css);
    if (!cleaned) return '';
    const wrapperId = (function scopeIdFor(id) {
      const c = String(id || '').replace(/[^a-zA-Z0-9_-]/g, '') || 'anon';
      return /^section-/.test(c) ? c : `section-${c}`;
    })(sectionId);
    const scope = `#${wrapperId}`;

    // Strip CSS comments to simplify parsing (we keep them out of output for safety).
    const source = cleaned.replace(/\/\*[\s\S]*?\*\//g, '');

    const output = [];
    let i = 0;
    const n = source.length;

    function readBlock(start) {
      // start points at '{', return index of matching '}'
      let depth = 0;
      for (let j = start; j < n; j += 1) {
        const ch = source[j];
        if (ch === '{') depth += 1;
        else if (ch === '}') {
          depth -= 1;
          if (depth === 0) return j;
        }
      }
      return n - 1;
    }

    function scopeSelectorList(selectorText) {
      const parts = [];
      let depth = 0;
      let current = '';
      for (let k = 0; k < selectorText.length; k += 1) {
        const ch = selectorText[k];
        if (ch === '(' || ch === '[') depth += 1;
        else if (ch === ')' || ch === ']') depth -= 1;
        if (ch === ',' && depth === 0) {
          parts.push(current);
          current = '';
        } else {
          current += ch;
        }
      }
      if (current.trim()) parts.push(current);
      return parts
        .map((sel) => sel.trim())
        .filter(Boolean)
        .map((sel) => {
          // Already anchored to scope or contains the scope selector.
          if (sel === scope || sel.startsWith(scope)) return sel;
          // Special roots -> scope THEM to this wrapper (rewrites to just the scope).
          if (/^(:root|html|body)\b/i.test(sel)) {
            return sel.replace(/^(:root|html|body)/i, scope);
          }
          // Pseudo-selectors that apply to the wrapper itself.
          if (sel.startsWith('&')) return sel.replace('&', scope);
          return `${scope} ${sel}`;
        })
        .join(', ');
    }

    while (i < n) {
      // Skip whitespace
      while (i < n && /\s/.test(source[i])) i += 1;
      if (i >= n) break;

      // At-rule handling
      if (source[i] === '@') {
        // Find end of at-rule prelude (';' for @import/@charset etc., '{' for block)
        let end = i;
        while (end < n && source[end] !== ';' && source[end] !== '{') end += 1;
        const prelude = source.slice(i, end).trim();
        const nameMatch = /^@([-a-zA-Z]+)/.exec(prelude);
        const name = nameMatch ? nameMatch[1].toLowerCase() : '';
        if (source[end] === ';' || end >= n) {
          // @import / @charset / @namespace -> keep as-is
          output.push(`${prelude};`);
          i = end + 1;
          continue;
        }
        // Block at-rule
        const blockEnd = readBlock(end);
        const inner = source.slice(end + 1, blockEnd);
        if (['keyframes', '-webkit-keyframes', 'font-face', 'page', 'counter-style', 'property'].includes(name)) {
          // Leave inner body verbatim (no selector scoping).
          output.push(`${prelude} {${inner}}`);
        } else {
          // @media / @supports / @container / @layer -> scope selectors inside
          const scopedInner = scopeCustomCssBody(inner, scope);
          output.push(`${prelude} {${scopedInner}}`);
        }
        i = blockEnd + 1;
        continue;
      }

      // Regular rule: read selector until '{'
      let end = i;
      while (end < n && source[end] !== '{') end += 1;
      if (end >= n) break;
      const selectorText = source.slice(i, end);
      const blockEnd = readBlock(end);
      const body = source.slice(end + 1, blockEnd);
      const scoped = scopeSelectorList(selectorText);
      if (scoped) output.push(`${scoped} {${body}}`);
      i = blockEnd + 1;
    }

    return output.join('\n');
  }

  // Helper used to scope selectors inside an @media/@supports body.
  function scopeCustomCssBody(inner, scope) {
    const source = inner;
    const n = source.length;
    const out = [];
    let i = 0;
    while (i < n) {
      while (i < n && /\s/.test(source[i])) i += 1;
      if (i >= n) break;
      if (source[i] === '@') {
        let end = i;
        while (end < n && source[end] !== ';' && source[end] !== '{') end += 1;
        if (source[end] === ';' || end >= n) {
          out.push(`${source.slice(i, end)};`);
          i = end + 1;
          continue;
        }
        // Nested block: find matching brace
        let depth = 0;
        let j = end;
        for (; j < n; j += 1) {
          if (source[j] === '{') depth += 1;
          else if (source[j] === '}') {
            depth -= 1;
            if (depth === 0) break;
          }
        }
        out.push(source.slice(i, j + 1));
        i = j + 1;
        continue;
      }
      let end = i;
      while (end < n && source[end] !== '{') end += 1;
      if (end >= n) break;
      let depth = 0;
      let j = end;
      for (; j < n; j += 1) {
        if (source[j] === '{') depth += 1;
        else if (source[j] === '}') {
          depth -= 1;
          if (depth === 0) break;
        }
      }
      const selectorText = source.slice(i, end);
      const body = source.slice(end + 1, j);
      const parts = selectorText.split(',').map((s) => s.trim()).filter(Boolean).map((sel) => {
        if (sel === scope || sel.startsWith(scope)) return sel;
        if (/^(:root|html|body)\b/i.test(sel)) return sel.replace(/^(:root|html|body)/i, scope);
        if (sel.startsWith('&')) return sel.replace('&', scope);
        return `${scope} ${sel}`;
      }).join(', ');
      if (parts) out.push(`${parts} {${body}}`);
      i = j + 1;
    }
    return out.join('\n');
  }

  function sanitizeSections(sections) {
    return (Array.isArray(sections) ? sections : []).map((section) => {
      const type = ['richText', 'imageText', 'cta', 'faq', 'form'].includes(section.type) ? section.type : 'richText';
      const clean = {
        id: safeText(section.id || createId('section'), 80),
        type,
        name: safeText(section.name || section.heading || 'Content Section', 180),
        enabled: section.enabled !== false,
        heading: safeText(section.heading, 300),
        subheading: safeText(section.subheading, 600),
        headingAlignment: ['left', 'center', 'right'].includes(section.headingAlignment) ? section.headingAlignment : 'center',
        settings: sanitizeSettings(section.settings)
      };
      if (type === 'richText') {
        clean.content = sanitizeHtml(section.content || '');
      }
      if (type === 'imageText') {
        clean.layout = section.layout === 'contentLeft' ? 'contentLeft' : 'imageLeft';
        clean.image = safeUrl(section.image || '');
        clean.mobileImage = safeUrl(section.mobileImage || '');
        clean.altText = safeText(section.altText, 300);
        clean.content = sanitizeHtml(section.content || '');
        clean.buttonText = safeText(section.buttonText, 120);
        clean.buttonUrl = safeUrl(section.buttonUrl || '');
        clean.background = safeColor(section.background, '');
      }
      if (type === 'cta') {
        clean.description = sanitizeHtml(section.description || '');
        clean.primaryText = safeText(section.primaryText, 120);
        clean.primaryUrl = safeUrl(section.primaryUrl || '');
        clean.secondaryText = safeText(section.secondaryText, 120);
        clean.secondaryUrl = safeUrl(section.secondaryUrl || '');
        clean.phoneNumber = safeText(section.phoneNumber, 40).replace(/[^\d+ -]/g, '');
        clean.whatsappNumber = safeText(section.whatsappNumber, 40).replace(/[^\d+]/g, '');
        clean.backgroundImage = safeUrl(section.backgroundImage || '');
        clean.backgroundColor = safeColor(section.backgroundColor, '');
      }
      if (type === 'faq') {
        clean.faqs = sanitizeFaqItems(section.faqs);
      }
      if (type === 'form') {
        clean.formType = ['none', 'contact', 'dealership', 'lead'].includes(section.formType) ? section.formType : 'none';
      }
      return clean;
    });
  }

  function sanitizeSeo(seo, title, customPath, excerpt) {
    const raw = seo && typeof seo === 'object' ? seo : {};
    const robotsIndex = raw.robotsIndex === 'noindex' ? 'noindex' : 'index';
    const robotsFollow = raw.robotsFollow === 'nofollow' ? 'nofollow' : 'follow';
    const focusKeywords = parseSeoKeywords(raw.focusKeywords || raw.focusKeyword || '');
    const normalizedKeywords = focusKeywords
      .map((keyword) => safeText(keyword, 120).trim())
      .filter(Boolean)
      .slice(0, 8);
    return {
      title: safeText(raw.title || title, 70),
      metaDescription: safeText(raw.metaDescription || excerpt, 170),
      focusKeyword: safeText(raw.focusKeyword || normalizedKeywords[0] || '', 120),
      focusKeywords: normalizedKeywords,
      secondaryKeywords: safeText(raw.secondaryKeywords, 300),
      canonicalUrl: safeUrl(raw.canonicalUrl || customPath),
      robotsIndex,
      robotsFollow,
      ogTitle: safeText(raw.ogTitle || raw.title || title, 100),
      ogDescription: safeText(raw.ogDescription || raw.metaDescription || excerpt, 220),
      ogImage: safeUrl(raw.ogImage || ''),
      twitterTitle: safeText(raw.twitterTitle || raw.ogTitle || raw.title || title, 100),
      twitterDescription: safeText(raw.twitterDescription || raw.ogDescription || raw.metaDescription || excerpt, 220),
      twitterImage: safeUrl(raw.twitterImage || raw.ogImage || '')
    };
  }

  function sanitizeSchema(schema) {
    const raw = schema && typeof schema === 'object' ? schema : {};
    let customJsonLd = '';
    if (raw.customJsonLd) {
      const text = safeText(raw.customJsonLd, 25000);
      try {
        JSON.parse(text);
        customJsonLd = text;
      } catch (_error) {
        throw new Error('Custom JSON-LD is not valid JSON.');
      }
    }
    return {
      webPage: raw.webPage !== false,
      article: Boolean(raw.article),
      breadcrumb: raw.breadcrumb !== false,
      faqPage: raw.faqPage !== false,
      organization: raw.organization !== false,
      localBusiness: Boolean(raw.localBusiness),
      customJsonLd
    };
  }

  function sanitizeRelated(related) {
    const raw = related && typeof related === 'object' ? related : {};
    const arr = (value) => (Array.isArray(value) ? value.map((item) => safeText(item, 120)).filter(Boolean).slice(0, 24) : []);
    return {
      products: arr(raw.products),
      cities: arr(raw.cities),
      blogs: arr(raw.blogs),
      pages: arr(raw.pages),
      enabled: raw.enabled !== false
    };
  }

  function parseSeoKeywords(value) {
    if (Array.isArray(value)) return value;
    if (typeof value !== 'string') return [];
    return value
      .split(/[\n,;]+/)
      .map((keyword) => String(keyword || '').trim())
      .filter(Boolean);
  }

  // Merge focusKeywords[], focusKeyword and secondaryKeywords into a single,
  // de-duplicated, comma-separated string suitable for <meta name="keywords">.
  function buildKeywordsMeta(seo) {
    const raw = seo && typeof seo === 'object' ? seo : {};
    const collected = [];
    if (Array.isArray(raw.focusKeywords)) collected.push(...raw.focusKeywords);
    if (raw.focusKeyword) collected.push(raw.focusKeyword);
    if (raw.secondaryKeywords) collected.push(...parseSeoKeywords(raw.secondaryKeywords));
    const seen = new Set();
    const out = [];
    collected.forEach((keyword) => {
      const cleaned = String(keyword || '').trim();
      if (!cleaned) return;
      const key = cleaned.toLowerCase();
      if (seen.has(key)) return;
      seen.add(key);
      out.push(cleaned);
    });
    return out.slice(0, 25).join(', ');
  }

  function calculateSeoScore(page) {
    const allHtml = page.sections.map((section) => section.content || section.description || '').join(' ');
    const plain = stripTags(allHtml);
    const words = plain.trim() ? plain.trim().split(/\s+/).length : 0;
    const focusKeywords = Array.isArray(page.seo.focusKeywords)
      ? page.seo.focusKeywords
      : parseSeoKeywords(page.seo.focusKeyword || '');
    const hits = focusKeywords.map((keyword) => {
      const normalized = String(keyword || '').trim().toLowerCase();
      return normalized ? (plain.toLowerCase().match(new RegExp(escapeRegExp(normalized), 'g')) || []).length : 0;
    });
    const totalFocusUsage = hits.reduce((sum, count) => sum + count, 0);
    const internalLinks = (allHtml.match(/href="\//g) || []).length;
    const imageCount = (allHtml.match(/<img\b/gi) || []).length + page.hero.slides.filter((s) => s.desktopImage || s.mobileImage).length;
    const imageAltCount = (allHtml.match(/<img[^>]+alt="[^"]+"/gi) || []).length + page.hero.slides.filter((s) => (s.desktopImage || s.mobileImage) && s.imageAlt).length;
    const h2Count = (allHtml.match(/<h2\b/gi) || []).length + page.sections.filter((section) => section.heading).length;
    const warnings = [];
    let score = 0;
    if (page.seo.title.length >= 30 && page.seo.title.length <= 60) score += 15; else warnings.push('SEO title should usually be 30–60 characters.');
    if (page.seo.metaDescription.length >= 120 && page.seo.metaDescription.length <= 160) score += 15; else warnings.push('Meta description should usually be 120–160 characters.');
    if (words >= 600) score += 20; else warnings.push('Content is short for a landing page.');
    if (focusKeywords.length > 0) {
      if (totalFocusUsage > 0) score += 15; else warnings.push('None of the focus keywords were found in the content.');
    } else {
      warnings.push('Add at least one focus keyword.');
    }
    if (internalLinks > 0) score += 10; else warnings.push('Add at least one internal link.');
    if (imageCount === imageAltCount) score += 10; else warnings.push('Some images are missing alt text.');
    if (h2Count > 0) score += 10; else warnings.push('Add section headings to improve structure.');
    if (page.seo.canonicalUrl) score += 5;
    return {
      score: Math.min(100, score),
      wordCount: words,
      focusKeywordUsage: totalFocusUsage,
      internalLinkCount: internalLinks,
      imageAltWarnings: Math.max(0, imageCount - imageAltCount),
      headingWarnings: h2Count ? 0 : 1,
      warnings
    };
  }

  function escapeRegExp(value) {
    return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function sanitizePagePayload(payload, existingPage = null) {
    const raw = payload && typeof payload === 'object' ? payload : {};
    const title = safeText(raw.title || existingPage?.title || 'Untitled Page', 250);
    const normalized = validateCustomPath(raw.customPath || raw.slug || existingPage?.customPath || title, existingPage?.id || '');
    if (!normalized.ok) {
      const error = new Error(normalized.error);
      error.statusCode = 400;
      throw error;
    }
    const now = new Date().toISOString();
    const status = PAGE_STATUSES.has(raw.status) ? raw.status : (existingPage?.status || 'draft');
    const excerpt = safeText(raw.excerpt || '', 800);
    const schema = sanitizeSchema(raw.schema || existingPage?.schema || {});
    const page = {
      id: existingPage?.id || safeText(raw.id || createId('page'), 100),
      title,
      slug: normalized.customPath.slice(1),
      customPath: normalized.customPath,
      excerpt,
      status,
      author: safeText(raw.author || existingPage?.author || 'Admin', 120),
      publishDate: safeText(raw.publishDate || existingPage?.publishDate || '', 60),
      featured: Boolean(raw.featured),
      hero: sanitizeHero(raw.hero || existingPage?.hero || {}),
      sections: sanitizeSections(raw.sections || existingPage?.sections || []),
      seo: sanitizeSeo(raw.seo || existingPage?.seo || {}, title, normalized.customPath, excerpt),
      schema,
      relatedContent: sanitizeRelated(raw.relatedContent || existingPage?.relatedContent || {}),
      createdAt: existingPage?.createdAt || now,
      updatedAt: now,
      publishedAt: status === 'published' ? (existingPage?.publishedAt || now) : (existingPage?.publishedAt || ''),
      trashedAt: status === 'trash' ? (existingPage?.trashedAt || now) : ''
    };
    if (status !== 'trash') page.trashedAt = '';
    page.seoScore = calculateSeoScore(page);
    return page;
  }

  function pageSummary(page) {
    return {
      id: page.id,
      title: page.title,
      slug: page.slug,
      customPath: page.customPath,
      status: page.status,
      featured: Boolean(page.featured),
      createdAt: page.createdAt,
      updatedAt: page.updatedAt,
      publishedAt: page.publishedAt,
      seoScore: page.seoScore || calculateSeoScore(page),
      author: page.author
    };
  }

  function getStats(pages) {
    return {
      total: pages.filter((p) => p.status !== 'trash').length,
      published: pages.filter((p) => p.status === 'published').length,
      draft: pages.filter((p) => p.status === 'draft').length,
      scheduled: pages.filter((p) => p.status === 'scheduled').length,
      featured: pages.filter((p) => p.featured && p.status !== 'trash').length,
      trash: pages.filter((p) => p.status === 'trash').length
    };
  }

  function registerAdminRoutes(app) {
    app.get('/api/admin/pages', (req, res) => {
      if (!options.requireAdmin(req, res)) return;
      const pages = readPages(true);
      res.json({ ok: true, pages: pages.map(pageSummary), stats: getStats(pages) });
    });

    app.get('/api/admin/pages/:id', (req, res) => {
      if (!options.requireAdmin(req, res)) return;
      const page = readPages(true).find((item) => item.id === req.params.id);
      if (!page) return res.status(404).json({ ok: false, error: 'Page not found.' });
      return res.json({ ok: true, page });
    });

    app.post('/api/admin/pages', (req, res) => {
      if (!options.requireAdmin(req, res)) return;
      try {
        const pages = readPages(true);
        const page = sanitizePagePayload(req.body || null);
        pages.push(page);
        writePages(pages);
        audit(req, 'Page Created', page);
        if (page.status === 'published') audit(req, 'Page Published', page);
        return res.json({ ok: true, page });
      } catch (error) {
        return res.status(error.statusCode || 400).json({ ok: false, error: error.message || 'Unable to create page.' });
      }
    });

    app.put('/api/admin/pages/:id', (req, res) => {
      if (!options.requireAdmin(req, res)) return;
      try {
        const pages = readPages(true);
        const index = pages.findIndex((item) => item.id === req.params.id);
        if (index === -1) return res.status(404).json({ ok: false, error: 'Page not found.' });
        const before = pages[index];
        const page = sanitizePagePayload(req.body || {}, before);
        pages[index] = page;
        writePages(pages);
        audit(req, 'Page Updated', page);
        if (before.status !== 'published' && page.status === 'published') audit(req, 'Page Published', page);
        if (before.status === 'published' && page.status !== 'published') audit(req, 'Page Unpublished', page);
        return res.json({ ok: true, page });
      } catch (error) {
        return res.status(error.statusCode || 400).json({ ok: false, error: error.message || 'Unable to update page.' });
      }
    });

    app.post('/api/admin/pages/:id/duplicate', (req, res) => {
      if (!options.requireAdmin(req, res)) return;
      const pages = readPages(true);
      const source = pages.find((item) => item.id === req.params.id);
      if (!source) return res.status(404).json({ ok: false, error: 'Page not found.' });
      try {
        let copyPath = `${source.customPath}-copy`;
        let n = 2;
        while (!validateCustomPath(copyPath).ok) {
          copyPath = `${source.customPath}-copy-${n}`;
          n += 1;
        }
        const copy = sanitizePagePayload({
          ...source,
          id: createId('page'),
          title: `${source.title} Copy`,
          customPath: copyPath,
          status: 'draft',
          publishedAt: '',
          createdAt: undefined,
          updatedAt: undefined
        });
        pages.push(copy);
        writePages(pages);
        audit(req, 'Page Duplicated', copy);
        return res.json({ ok: true, page: copy });
      } catch (error) {
        return res.status(400).json({ ok: false, error: error.message || 'Unable to duplicate page.' });
      }
    });

    app.post('/api/admin/pages/:id/publish', (req, res) => changeStatus(req, res, 'published', 'Page Published'));
    app.post('/api/admin/pages/:id/unpublish', (req, res) => changeStatus(req, res, 'draft', 'Page Unpublished'));
    app.post('/api/admin/pages/:id/trash', (req, res) => changeStatus(req, res, 'trash', 'Page Trashed'));
    app.post('/api/admin/pages/:id/restore', (req, res) => changeStatus(req, res, 'draft', 'Page Restored'));

    app.delete('/api/admin/pages/:id', (req, res) => {
      if (!options.requireAdmin(req, res)) return;
      const pages = readPages(true);
      const index = pages.findIndex((item) => item.id === req.params.id);
      if (index === -1) return res.status(404).json({ ok: false, error: 'Page not found.' });
      const [deleted] = pages.splice(index, 1);
      writePages(pages);
      audit(req, 'Page Permanently Deleted', deleted);
      return res.json({ ok: true });
    });

    app.post('/api/admin/pages/bulk', (req, res) => {
      if (!options.requireAdmin(req, res)) return;
      const ids = Array.isArray(req.body?.ids) ? req.body.ids.map(String) : [];
      const action = String(req.body?.action || '');
      const nextStatus = action === 'publish' ? 'published' : action === 'draft' ? 'draft' : action === 'trash' ? 'trash' : '';
      if (!ids.length || !nextStatus) return res.status(400).json({ ok: false, error: 'Invalid bulk action.' });
      const now = new Date().toISOString();
      const pages = readPages(true);
      let count = 0;
      pages.forEach((page) => {
        if (!ids.includes(page.id)) return;
        page.status = nextStatus;
        page.updatedAt = now;
        if (nextStatus === 'published' && !page.publishedAt) page.publishedAt = now;
        if (nextStatus === 'trash') page.trashedAt = now;
        count += 1;
        audit(req, `Bulk ${action}`, page);
      });
      writePages(pages);
      return res.json({ ok: true, count });
    });

    app.get('/admin/pages/preview/:id', (req, res) => {
      if (!options.isAdminAuthorized(req)) return res.redirect('/admin/login');
      const page = readPages(true).find((item) => item.id === req.params.id);
      if (!page) return res.status(404).sendFile(path.join(rootDir, '404.html'));
      return renderPage(req, res, page, { preview: true });
    });
  }

  function changeStatus(req, res, status, auditAction) {
    if (!options.requireAdmin(req, res)) return;
    const pages = readPages(true);
    const index = pages.findIndex((item) => item.id === req.params.id);
    if (index === -1) return res.status(404).json({ ok: false, error: 'Page not found.' });
    const now = new Date().toISOString();
    pages[index].status = status;
    pages[index].updatedAt = now;
    if (status === 'published' && !pages[index].publishedAt) pages[index].publishedAt = now;
    if (status === 'trash') pages[index].trashedAt = now;
    if (status !== 'trash') pages[index].trashedAt = '';
    pages[index].seoScore = calculateSeoScore(pages[index]);
    writePages(pages);
    audit(req, auditAction, pages[index]);
    return res.json({ ok: true, page: pages[index] });
  }

  function getPublishedSitemapPages() {
    return readPages(false).filter((page) => {
      const noindex = page.seo?.robotsIndex === 'noindex' || /noindex/i.test(`${page.seo?.robots || ''}`);
      return page.status === 'published' && !noindex;
    });
  }

  function registerPublicRoutes(app) {
    app.get('*', (req, res, next) => {
      if (req.method !== 'GET') return next();
      const requestPath = normalizeCustomPath(req.path || req.url || '');
      const lowered = requestPath.toLowerCase();
      if (RESERVED_EXACT.has(lowered) || RESERVED_PREFIXES.some((prefix) => lowered === prefix || lowered.startsWith(`${prefix}/`))) {
        return next();
      }
      const page = readPages(false).find((item) => item.status === 'published' && normalizeCustomPath(item.customPath).toLowerCase() === lowered);
      if (!page) return next();
      return renderPage(req, res, page, { preview: false });
    });
  }

  function absoluteUrl(req, customPath = '') {
    const basePath = options.basePath || '';
    const baseUrl = `${req.protocol}://${req.get('host')}${basePath}`.replace(/\/\/$/, '');
    if (!customPath) return baseUrl;
    if (/^https?:\/\//i.test(customPath)) return customPath;
    return `${baseUrl}${customPath.startsWith('/') ? customPath : `/${customPath}`}`;
  }

  function buildSchema(req, page) {
    const url = absoluteUrl(req, page.customPath);
    const graph = [];
    if (page.schema?.organization) {
      graph.push({
        '@type': 'Organization',
        '@id': `${absoluteUrl(req)}/#organization`,
        name: 'Annkoot Pashu Aahar',
        url: absoluteUrl(req),
        logo: absoluteUrl(req, '/images/logo-footer.webp')
      });
    }
    if (page.schema?.webPage) {
      graph.push({
        '@type': page.schema.article ? 'Article' : 'WebPage',
        '@id': `${url}#webpage`,
        url,
        name: page.title,
        description: page.seo?.metaDescription || page.excerpt || '',
        isPartOf: { '@id': `${absoluteUrl(req)}/#website` },
        about: { '@id': `${absoluteUrl(req)}/#organization` }
      });
    }
    if (page.schema?.breadcrumb) {
      graph.push({
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: absoluteUrl(req, '/') },
          { '@type': 'ListItem', position: 2, name: page.title, item: url }
        ]
      });
    }
    const faqs = collectFaqs(page);
    if (page.schema?.faqPage && faqs.length) {
      graph.push({
        '@type': 'FAQPage',
        mainEntity: faqs.map((faq) => ({
          '@type': 'Question',
          name: faq.question,
          acceptedAnswer: { '@type': 'Answer', text: stripTags(faq.answer).trim() }
        }))
      });
    }
    if (page.schema?.localBusiness) {
      graph.push({
        '@type': 'LocalBusiness',
        '@id': `${absoluteUrl(req)}/#business`,
        name: 'Annkoot Pashu Aahar',
        telephone: '+91-9795988988',
        url: absoluteUrl(req),
        address: {
          '@type': 'PostalAddress',
          streetAddress: '50 Naseerabad, Sahabganj',
          addressLocality: 'Gorakhpur',
          addressRegion: 'Uttar Pradesh',
          postalCode: '273005',
          addressCountry: 'IN'
        }
      });
    }
    if (page.schema?.customJsonLd) {
      try {
        const custom = JSON.parse(page.schema.customJsonLd);
        if (Array.isArray(custom)) graph.push(...custom);
        else graph.push(custom);
      } catch (_error) {}
    }
    return {
      '@context': 'https://schema.org',
      '@graph': graph
    };
  }

  function collectFaqs(page) {
    return page.sections
      .filter((section) => section.enabled !== false && section.type === 'faq')
      .flatMap((section) => section.faqs || [])
      .filter((faq) => faq.question && faq.answer);
  }

  function renderPage(req, res, page, optionsRender = {}) {
    const seoTitle = page.seo?.title || page.title;
    const metaDescription = page.seo?.metaDescription || page.excerpt || '';
    const canonical = page.seo?.canonicalUrl ? absoluteUrl(req, page.seo.canonicalUrl) : absoluteUrl(req, page.customPath);
    const robots = `${page.seo?.robotsIndex || 'index'},${page.seo?.robotsFollow || 'follow'}`;
    const schema = JSON.stringify(buildSchema(req, page)).replace(/</g, '\\u003c');
    const metaKeywords = buildKeywordsMeta(page.seo || {});
    const trackingHead = typeof options.getTrackingHead === 'function' ? options.getTrackingHead() : '';
    const trackingBody = typeof options.getTrackingBody === 'function' ? options.getTrackingBody() : '';
    const body = `
      <div id="header-placeholder"></div>
      ${optionsRender.preview ? '<div class="custom-page-preview-bar">Preview mode: this draft is visible only to authenticated admins.</div>' : ''}
      <main class="custom-page-main">
        ${renderHero(page)}
        ${renderSections(page)}
        ${renderRelated(page)}
      </main>
      <div id="footer-placeholder"></div>
      <link rel="stylesheet" href="/css/dealership-form.css">
      <script src="/js/site-config.js"></script>
      <script src="/js/products-data.js"></script>
      <script src="/js/cities-data.js"></script>
      <script src="/js/custom-page.js"></script>
      <script src="/js/dealership-form.js"></script>`;

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(seoTitle)}</title>
  <meta name="description" content="${escapeHtml(metaDescription)}">
  ${metaKeywords ? `<meta name="keywords" content="${escapeHtml(metaKeywords)}">` : ''}
  <meta name="robots" content="${escapeHtml(robots)}">
  <link rel="canonical" href="${escapeHtml(canonical)}">
  <meta property="og:title" content="${escapeHtml(page.seo?.ogTitle || seoTitle)}">
  <meta property="og:description" content="${escapeHtml(page.seo?.ogDescription || metaDescription)}">
  <meta property="og:url" content="${escapeHtml(absoluteUrl(req, page.customPath))}">
  <meta property="og:type" content="website">
  ${page.seo?.ogImage ? `<meta property="og:image" content="${escapeHtml(absoluteUrl(req, page.seo.ogImage))}">` : ''}
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${escapeHtml(page.seo?.twitterTitle || seoTitle)}">
  <meta name="twitter:description" content="${escapeHtml(page.seo?.twitterDescription || metaDescription)}">
  ${page.seo?.twitterImage ? `<meta name="twitter:image" content="${escapeHtml(absoluteUrl(req, page.seo.twitterImage))}">` : ''}
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800&family=Playfair+Display:wght@600;700;800&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="/css/style.css">
  <link rel="stylesheet" href="/css/custom-pages.css">
  <script type="application/ld+json">${schema}</script>
  ${trackingHead ? `\n  ${trackingHead}` : ''}
</head>
<body>${trackingBody ? `\n${trackingBody}\n` : ''}${body}</body>
</html>`;
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    return res.send(html);
  }

  function renderHero(page) {
    if (page.hero?.enabled === false) return '';
    const slides = (page.hero?.slides || []).filter((slide) => slide.enabled !== false);
    if (!slides.length) return '';
    const activeSlides = page.hero.type === 'single' ? slides.slice(0, 1) : slides;
    const nav = activeSlides.length > 1 ? `
      <div class="hero-nav">
        <button class="hero-arrow custom-hero-prev" aria-label="Previous">‹</button>
        <div class="hero-dots custom-hero-dots"></div>
        <button class="hero-arrow custom-hero-next" aria-label="Next">›</button>
      </div>` : '';
    return `<section class="hero-section custom-page-hero" data-custom-hero>
      <div class="grain-texture"></div>
      <div class="hero-carousel custom-hero-carousel">
        ${activeSlides.map((slide, index) => renderHeroSlide(slide, index)).join('')}
      </div>
      ${nav}
      <div class="dealership-section-cta">
        <button type="button" class="dealership-section-cta-button" data-dealership-form-trigger aria-expanded="false">Apply For Dealership</button>
        <div class="dealership-inline-form-slot" data-dealership-form-slot></div>
      </div>
    </section>`;
  }

  function renderHeroSlide(slide, index) {
    const gradient = slide.overlayColor
      ? `linear-gradient(135deg, ${slide.overlayColor} 0%, rgba(22,163,74,${slide.overlayOpacity || 0.25}) 55%, rgba(217,119,6,0.75) 100%)`
      : 'linear-gradient(135deg, #1a5c2e 0%, #2d8a3e 35%, #4ade80 100%)';
    const img = slide.desktopImage || '/images/Annkoot-All-Products.webp';
    const title = slide.highlight
      ? `${escapeHtml(slide.heading)} <span class="title-highlight">${escapeHtml(slide.highlight)}</span>`
      : escapeHtml(slide.heading || 'Annkoot Pashu Aahar');
    return `<div class="hero-slide ${index === 0 ? 'active' : ''}">
      <div class="hero-bg-layer" style="background:${escapeHtml(gradient)}"><div class="bg-pattern"></div><div class="mesh-gradient"></div></div>
      <div class="hero-content custom-hero-align-${escapeHtml(slide.textAlign || 'left')}">
        <div class="hero-text">
          ${slide.badgeText ? `<p class="hero-tagline">✦ ${escapeHtml(slide.badgeText)} ✦</p>` : ''}
          <h1 class="hero-title">${title}</h1>
          ${slide.description ? `<p class="hero-subtitle">${escapeHtml(slide.description)}</p>` : ''}
          <div class="hero-cta-group">
            ${slide.primaryText ? `<a href="${escapeHtml(slide.primaryUrl || '#contact')}" class="hero-btn-primary">${escapeHtml(slide.primaryText)}</a>` : ''}
            ${slide.secondaryText ? `<a href="${escapeHtml(slide.secondaryUrl || '#products')}" class="hero-btn-secondary">${escapeHtml(slide.secondaryText)}</a>` : ''}
          </div>
        </div>
        <div class="hero-image-area">
          <img class="hero-product-img" src="${escapeHtml(img)}" alt="${escapeHtml(slide.imageAlt || slide.heading || 'Annkoot Pashu Aahar')}" loading="${index === 0 ? 'eager' : 'lazy'}">
        </div>
      </div>
    </div>`;
  }

  function renderSections(page) {
    return page.sections
      .filter((section) => section.enabled !== false)
      .map((section) => {
        if (section.type === 'imageText') return renderImageText(section);
        if (section.type === 'cta') return renderCta(section);
        if (section.type === 'faq') return renderFaq(section);
        if (section.type === 'form') return renderForm(section);
        if (section.type === 'code') return renderCodeSection(section);
        return renderRichText(section);
      })
      .join('');
  }

  function renderCodeSection(section) {
    return `${sectionOpen(section, 'custom-code-section')}
      ${renderHeading(section)}
      ${section.code || ''}
    </div></section>`;
  }

  function sectionStyle(settings = {}) {
    const styles = [];
    if (settings.backgroundColor) styles.push(`background:${settings.backgroundColor}`);
    if (settings.textColor) styles.push(`color:${settings.textColor}`);
    styles.push(`padding-top:${Number(settings.topPadding) || 60}px`);
    styles.push(`padding-bottom:${Number(settings.bottomPadding) || 60}px`);
    return styles.join(';');
  }

  function sectionScopeId(sectionId) {
    const cleaned = String(sectionId || '').replace(/[^a-zA-Z0-9_-]/g, '') || 'anon';
    return /^section-/.test(cleaned) ? cleaned : `section-${cleaned}`;
  }

  function sectionOpen(section, extraClass = '') {
    const settings = section.settings || {};
    const wrapperId = sectionScopeId(section.id || '');
    const authorIdClass = settings.sectionId ? ` ${escapeHtml(settings.sectionId)}` : '';
    const classes = ['custom-content-section', extraClass, `custom-section-${escapeHtml(section.id || '')}`, settings.layout === 'full' ? 'custom-section-full' : 'section-wrap', settings.cssClass].filter(Boolean).join(' ') + authorIdClass;
    const scopedCss = settings.customCss ? scopeCustomCss(settings.customCss, section.id || '') : '';
    const customCssTag = scopedCss ? `<style data-custom-section-css="${escapeHtml(wrapperId)}">${scopedCss}</style>` : '';
    return `<section id="${escapeHtml(wrapperId)}" class="${escapeHtml(classes)}" style="${escapeHtml(sectionStyle(settings))}" data-aos="fade-up" data-section-id="${escapeHtml(section.id || '')}">
      ${customCssTag}
      <div class="custom-section-container custom-width-${escapeHtml(settings.containerWidth || 'normal')}">`;
  }

  function renderHeading(section) {
    if (!section.heading && !section.subheading) return '';
    return `<div class="section-header custom-heading-${escapeHtml(section.headingAlignment || 'center')}">
      ${section.heading ? `<h2 class="section-title">${escapeHtml(section.heading)}</h2>` : ''}
      ${section.subheading ? `<p class="section-subtitle">${escapeHtml(section.subheading)}</p>` : ''}
    </div>`;
  }

  function renderRichText(section) {
    return `${sectionOpen(section, 'custom-rich-text')}
      ${renderHeading(section)}
      <div class="custom-rich-body detail-content">${section.content || ''}</div>
    </div></section>`;
  }

  function renderImageText(section) {
    const image = section.image || '/images/multi-grain-chokar.webp';
    return `${sectionOpen(section, `custom-image-text ${section.layout === 'contentLeft' ? 'content-left' : 'image-left'}`)}
      <div class="custom-image-text-grid">
        <div class="custom-image-text-media"><img src="${escapeHtml(image)}" alt="${escapeHtml(section.altText || section.heading || '')}" loading="lazy"></div>
        <div class="custom-image-text-copy">
          ${renderHeading(section)}
          <div class="detail-content">${section.content || ''}</div>
          ${section.buttonText ? `<a href="${escapeHtml(section.buttonUrl || '#contact')}" class="btn-primary">${escapeHtml(section.buttonText)}</a>` : ''}
        </div>
      </div>
    </div></section>`;
  }

  function renderCta(section) {
    const bg = section.backgroundImage ? `background-image:linear-gradient(rgba(22,101,52,.84),rgba(22,101,52,.84)),url('${escapeHtml(section.backgroundImage)}')` : '';
    return `<section class="section-wrap custom-cta-section" style="${escapeHtml(bg)};background-color:${escapeHtml(section.backgroundColor || 'var(--green-700)')}" data-aos="fade-up">
      <div class="custom-cta-card">
        <h2 class="section-title">${escapeHtml(section.heading || 'Ready to connect with Annkoot?')}</h2>
        <div class="custom-cta-desc">${section.description || ''}</div>
        <div class="hero-cta-group">
          ${section.primaryText ? `<a class="hero-btn-primary" href="${escapeHtml(section.primaryUrl || '#contact')}">${escapeHtml(section.primaryText)}</a>` : ''}
          ${section.secondaryText ? `<a class="hero-btn-secondary" href="${escapeHtml(section.secondaryUrl || '#contact')}">${escapeHtml(section.secondaryText)}</a>` : ''}
          ${section.phoneNumber ? `<a class="hero-btn-secondary" href="tel:${escapeHtml(section.phoneNumber.replace(/[^\d+]/g, ''))}">Call ${escapeHtml(section.phoneNumber)}</a>` : ''}
          ${section.whatsappNumber ? `<a class="hero-btn-secondary" target="_blank" rel="noopener noreferrer" href="https://wa.me/${escapeHtml(section.whatsappNumber.replace(/[^\d]/g, ''))}">WhatsApp</a>` : ''}
        </div>
      </div>
    </section>`;
  }

  function renderFaq(section) {
    if (!section.faqs?.length) return '';
    return `${sectionOpen(section, 'custom-faq-section')}
      ${renderHeading(section)}
      <div class="faq-block custom-faq-list">
        ${section.faqs.map((faq) => `<details class="custom-faq-item"><summary>${escapeHtml(faq.question)}</summary><div>${faq.answer}</div></details>`).join('')}
      </div>
    </div></section>`;
  }

  function renderForm(section) {
    if (section.formType === 'none') return '';
    const dealership = section.formType === 'dealership' || section.formType === 'lead';
    if (dealership) {
      return `${sectionOpen(section, 'custom-form-section')}
        ${renderHeading(section)}
        <div style="text-align:center;margin-bottom:20px;">
          <button type="button" class="dealership-apply-trigger" data-dealership-form-trigger>Apply For Dealership</button>
          <div class="dealership-inline-form-slot" data-dealership-form-slot></div>
        </div>
      </div></section>`;
    }
    return `${sectionOpen(section, 'custom-form-section')}
      ${renderHeading(section)}
      <div class="contact-form-wrap">
        <form class="contact-form custom-contact-form">
          <h3>Send Enquiry</h3>
          <div class="form-row"><input type="text" name="name" placeholder="Your Name" required><input type="tel" name="phone" placeholder="Phone Number" required></div>
          <input type="email" name="email" placeholder="Email Address">
          <input type="hidden" name="inquiryType" value="Custom Page">
          <textarea name="message" placeholder="Your Message" rows="4"></textarea>
          <button type="submit" class="btn-primary">Send Enquiry</button>
          <p class="custom-form-message" aria-live="polite"></p>
        </form>
      </div>
    </div></section>`;
  }

  function renderRelated(page) {
    const related = page.relatedContent || {};
    if (related.enabled === false) return '';
    const products = safeRead(options.readProducts).filter((product) => related.products?.includes(product.slug));
    const cities = safeRead(options.readCities).filter((city) => related.cities?.includes(city.slug));
    const pages = readPages(false).filter((item) => related.pages?.includes(item.id) && item.status === 'published');
    const cards = [
      ...products.map((p) => ({ title: p.name, text: p.tag || 'Product', url: p.url || `/products/${p.slug}/`, img: p.img })),
      ...cities.map((c) => ({ title: c.name, text: c.state || 'City', url: c.canonical || `/cattle-feed-manufacturer/${c.slug}/`, img: c.bannerImage })),
      ...pages.map((p) => ({ title: p.title, text: p.excerpt || 'Related page', url: p.customPath, img: p.hero?.slides?.[0]?.desktopImage }))
    ];
    if (!cards.length) return '';
    return `<section class="section-wrap custom-related-section" data-aos="fade-up">
      <div class="section-header"><div class="badge"><span class="badge-text">Related Content</span></div><h2 class="section-title">Explore More from Annkoot</h2></div>
      <div class="products-grid">${cards.map((card) => `<a class="product-card product-card-link" href="${escapeHtml(card.url)}"><div class="product-card-inner">${card.img ? `<img class="product-card-img" src="${escapeHtml(card.img)}" alt="${escapeHtml(card.title)}" loading="lazy">` : ''}<h3 class="product-card-name">${escapeHtml(card.title)}</h3><span class="product-card-tag">${escapeHtml(card.text)}</span><span class="product-card-button">Know More</span></div></a>`).join('')}</div>
    </section>`;
  }

  function safeRead(fn) {
    try {
      return typeof fn === 'function' ? fn() : [];
    } catch (_error) {
      return [];
    }
  }

  return {
    registerAdminRoutes,
    registerPublicRoutes,
    getPublishedSitemapPages,
    normalizeCustomPath,
    validateCustomPath,
    sanitizeHtml
  };
}

module.exports = { createCustomPagesManager };
