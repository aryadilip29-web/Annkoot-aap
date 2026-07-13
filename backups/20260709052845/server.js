const express = require('express');
const fs = require('fs');
const path = require('path');
const nodemailer = require('nodemailer');
const products = require('./js/products-data.js');
const cities = require('./js/cities-data.js');

const app = express();
app.set('trust proxy', true);
const PORT = process.env.PORT || 3000;
const BASE_PATH = String(process.env.BASE_PATH || '').replace(/\/$/, '');
const DATA_DIR = path.join(__dirname, 'data');
const CONTACT_FILE = path.join(DATA_DIR, 'contact-submissions.json');
const ADMIN_CONFIG_FILE = path.join(DATA_DIR, 'admin-config.json');
const PRODUCTS_DATA_FILE = path.join(__dirname, 'js', 'products-data.js');
const CITIES_DATA_FILE = path.join(__dirname, 'js', 'cities-data.js');
const ADMIN_COOKIE_NAME = 'annkoot_admin';

function readProducts() {
  const modulePath = require.resolve('./js/products-data.js');
  if (require.cache[modulePath]) {
    delete require.cache[modulePath];
  }
  return require('./js/products-data.js');
}

function readCities() {
  const modulePath = require.resolve('./js/cities-data.js');
  if (require.cache[modulePath]) {
    delete require.cache[modulePath];
  }
  return require('./js/cities-data.js');
}

function normalizeProductUrl(url, slug) {
  const trimmed = String(url || '').trim();
  let normalized = trimmed || `/products/${slug}/`;
  if (!normalized.startsWith('/')) {
    normalized = `/${normalized}`;
  }
  if (!normalized.startsWith('/products/')) {
    normalized = `/products/${slug}/`;
  }
  if (!normalized.endsWith('/')) {
    normalized += '/';
  }
  return normalized;
}

function writeProducts(products) {
  const fileText = `const PRODUCTS_DATA = ${JSON.stringify(products, null, 2)};

if (typeof window !== 'undefined') {
  window.PRODUCTS_DATA = PRODUCTS_DATA;
}

if (typeof module !== 'undefined' && typeof module.exports !== 'undefined') {
  module.exports = PRODUCTS_DATA;
}
`;
  fs.writeFileSync(PRODUCTS_DATA_FILE, fileText, 'utf8');
}

function writeCities(cities) {
  const fileText = `const CITIES_DATA = ${JSON.stringify(cities, null, 2)};

if (typeof window !== 'undefined') {
  window.CITIES_DATA = CITIES_DATA;
}

if (typeof module !== 'undefined' && typeof module.exports !== 'undefined') {
  module.exports = CITIES_DATA;
}
`;
  fs.writeFileSync(CITIES_DATA_FILE, fileText, 'utf8');
}

function parseCookies(req) {
  const header = req.headers.cookie || '';
  return header.split(';').reduce((cookies, pair) => {
    const [key, value] = pair.split('=');
    if (!key) return cookies;
    cookies[key.trim()] = decodeURIComponent((value || '').trim());
    return cookies;
  }, {});
}

function readAdminConfig() {
  try {
    return JSON.parse(fs.readFileSync(ADMIN_CONFIG_FILE, 'utf8'));
  } catch (error) {
    return { password: 'admin123' };
  }
}

function writeAdminConfig(config) {
  fs.writeFileSync(ADMIN_CONFIG_FILE, JSON.stringify(config, null, 2), 'utf8');
}

function isAdminAuthorized(req) {
  const cookies = parseCookies(req);
  return cookies[ADMIN_COOKIE_NAME] === '1';
}

function requireAdmin(req, res) {
  if (!isAdminAuthorized(req)) {
    res.status(401).json({ ok: false, error: 'Unauthorized' });
    return false;
  }
  return true;
}

function readSubmissions() {
  if (!fs.existsSync(CONTACT_FILE)) {
    return [];
  }

  const raw = fs.readFileSync(CONTACT_FILE, 'utf8').trim();
  if (!raw) {
    return [];
  }

  return JSON.parse(raw);
}

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

if (BASE_PATH) {
  app.use((req, _res, next) => {
    const originalUrl = req.url;
    if (
      originalUrl === BASE_PATH ||
      originalUrl === `${BASE_PATH}/` ||
      originalUrl.startsWith(`${BASE_PATH}?`)
    ) {
      req.url = originalUrl.slice(BASE_PATH.length) || '/';
      if (!req.url.startsWith('/')) {
        req.url = `/${req.url}`;
      }
    } else if (originalUrl.startsWith(`${BASE_PATH}/`)) {
      req.url = originalUrl.slice(BASE_PATH.length) || '/';
    }
    next();
  });
}

app.get('/', (_req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.get('/products', (_req, res) => {
  res.sendFile(path.join(__dirname, 'products.html'));
});

app.get('/about', (_req, res) => {
  res.sendFile(path.join(__dirname, 'about.html'));
});

app.get('/dealership', (_req, res) => {
  res.sendFile(path.join(__dirname, 'dealership.html'));
});

app.get('/gallery', (_req, res) => {
  res.sendFile(path.join(__dirname, 'gallery.html'));
});

app.get('/product-detail.html', (req, res) => {
  const productId = String(req.query.product || '').trim();
  if (productId) {
    const currentProducts = readProducts();
    const product = currentProducts.find(
      (item) => item.id === productId || item.slug === productId
    );
    if (product) {
      return res.redirect(301, product.url);
    }
  }

  return res.status(404).sendFile(path.join(__dirname, '404.html'));
});

app.get(['/products/balanced-pashu-aahar', '/products/balanced-pashu-aahar/'], (_req, res) => {
  res.redirect(301, '/products/Santulit-Pashu-aahar/');
});

app.get('/products/:slug', (req, res) => {
  const product = products.find((item) => item.slug === req.params.slug);
  if (!product) {
    return res.status(404).sendFile(path.join(__dirname, '404.html'));
  }
  res.sendFile(path.join(__dirname, 'product-detail.html'));
});

app.get('/cattle-feed-manufacturer', (_req, res) => {
  res.sendFile(path.join(__dirname, 'cities.html'));
});

app.get('/cattle-feed-manufacturer/:citySlug', (req, res) => {
  const citySlug = String(req.params.citySlug || '').trim();
  if (!citySlug) {
    return res.status(404).sendFile(path.join(__dirname, '404.html'));
  }

  const city = cities.find((item) => item.slug === citySlug);
  if (!city) {
    return res.status(404).sendFile(path.join(__dirname, '404.html'));
  }

  res.sendFile(path.join(__dirname, 'city.html'));
});

app.get('/cattle-feed-manufacturer/:citySlug/products/:slug', (req, res) => {
  const citySlug = String(req.params.citySlug || '').trim();
  const productSlug = String(req.params.slug || '').trim();

  const city = cities.find((item) => item.slug === citySlug);
  const product = products.find((item) => item.slug === productSlug);

  if (!city || !product || !product.availableIn?.includes(citySlug)) {
    return res.status(404).sendFile(path.join(__dirname, '404.html'));
  }

  res.sendFile(path.join(__dirname, 'product-detail.html'));
});

app.get('/sitemap.xml', (req, res) => {
  const baseUrl = `${req.protocol}://${req.get('host')}${BASE_PATH}`.replace(/\/\/$/, '');
  const productUrls = products.map((product) => `${baseUrl}${product.url}`);
  const cityUrls = cities.map((city) => `${baseUrl}${city.canonical}`);
  const cityProductUrls = cities.flatMap((city) =>
    products
      .filter((product) => product.availableIn?.includes(city.slug))
      .map((product) => `${baseUrl}/cattle-feed-manufacturer/${city.slug}/products/${product.slug}/`)
  );

  const urls = [
    `${baseUrl}/`,
    `${baseUrl}/index.html`,
    `${baseUrl}/products`,
    `${baseUrl}/about.html`,
    `${baseUrl}/dealership.html`,
    `${baseUrl}/gallery.html`,
    `${baseUrl}/cattle-feed-manufacturer`,
    ...productUrls,
    ...cityUrls,
    ...cityProductUrls
  ];

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map((url) => `  <url><loc>${url}</loc><changefreq>weekly</changefreq><priority>0.8</priority></url>`)
  .join('\n')}
</urlset>`;

  res.header('Content-Type', 'application/xml');
  res.send(xml);
});

app.get('/robots.txt', (req, res) => {
  const host = req.get('host');
  const protocol = req.protocol;
  const sitemapPath = `${BASE_PATH}/sitemap.xml`.replace(/\/\//g, '/');
  res.type('text/plain');
  res.send(`User-agent: *\nDisallow:\nSitemap: ${protocol}://${host}${sitemapPath}`);
});

app.get('/favicon.ico', (_req, res) => {
  res.status(204).end();
});

app.get('/api/contact', (_req, res) => {
  try {
    const submissions = readSubmissions();
    res.json({ ok: true, count: submissions.length, submissions });
  } catch (error) {
    res.status(500).json({ ok: false, error: 'Unable to read contact submissions.' });
  }
});

app.get('/admin', (req, res) => {
  if (isAdminAuthorized(req)) {
    return res.redirect('/admin/dashboard');
  }
  return res.redirect('/admin/login');
});

app.get('/admin/login', (req, res) => {
  if (isAdminAuthorized(req)) {
    return res.redirect('/admin/dashboard');
  }
  return res.sendFile(path.join(__dirname, 'admin', 'login.html'));
});

app.post('/admin/login', (req, res) => {
  const password = String(req.body.password || '').trim();
  const currentConfig = readAdminConfig();
  if (password && password === currentConfig.password) {
    res.cookie(ADMIN_COOKIE_NAME, '1', {
      httpOnly: true,
      sameSite: 'lax',
      path: '/'
    });
    return res.json({ ok: true });
  }
  return res.status(401).json({ ok: false, error: 'Invalid password.' });
});

app.post('/admin/logout', (req, res) => {
  res.clearCookie(ADMIN_COOKIE_NAME, { path: '/' });
  return res.json({ ok: true });
});

app.get('/admin/dashboard', (req, res) => {
  if (!isAdminAuthorized(req)) {
    return res.redirect('/admin/login');
  }
  return res.sendFile(path.join(__dirname, 'admin', 'dashboard.html'));
});

app.get('/admin/submissions', (req, res) => {
  if (!isAdminAuthorized(req)) {
    return res.redirect('/admin/login');
  }

  try {
    const submissions = readSubmissions();
    const rows = submissions
      .slice()
      .reverse()
      .map((item) => {
        const safe = (value) =>
          String(value || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');

        return `<tr>
          <td>${safe(item.createdAt)}</td>
          <td>${safe(item.name)}</td>
          <td>${safe(item.phone)}</td>
          <td>${safe(item.email)}</td>
          <td>${safe(item.inquiryType)}</td>
          <td>${safe(item.message)}</td>
        </tr>`;
      })
      .join('');

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Admin - Contact Submissions</title>
  <style>
    body{font-family:Segoe UI,Arial,sans-serif;margin:0;padding:24px;background:#f6f8fa;color:#1f2937}
    .wrap{max-width:1200px;margin:0 auto}
    h1{margin:0 0 8px;font-size:28px}
    p{margin:0 0 20px;color:#4b5563}
    .card{background:#fff;border:1px solid #e5e7eb;border-radius:12px;overflow:auto}
    table{border-collapse:collapse;width:100%;min-width:900px}
    th,td{text-align:left;padding:12px 14px;border-bottom:1px solid #f1f5f9;font-size:14px;vertical-align:top}
    th{background:#f8fafc;font-weight:700;position:sticky;top:0}
    tr:hover td{background:#fafafa}
    .empty{padding:24px;color:#6b7280}
  </style>
</head>
<body>
  <div class="wrap">
    <h1>Contact Submissions</h1>
    <p>Total submissions: ${submissions.length}</p>
    <div class="card">
      ${submissions.length ? `<table>
        <thead>
          <tr>
            <th>Submitted At</th>
            <th>Name</th>
            <th>Phone</th>
            <th>Email</th>
            <th>Inquiry Type</th>
            <th>Message</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>` : '<div class="empty">No submissions yet.</div>'}
    </div>
  </div>
</body>
</html>`;

    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.send(html);
  } catch (error) {
    res.status(500).send('Unable to load admin page.');
  }
});

app.get('/api/admin/cities', (req, res) => {
  if (!requireAdmin(req, res)) return;
  try {
    const data = readCities();
    return res.json({ ok: true, cities: data });
  } catch (error) {
    return res.status(500).json({ ok: false, error: 'Could not read city list.' });
  }
});

app.get('/api/admin/products', (req, res) => {
  if (!requireAdmin(req, res)) return;
  return res.json({ ok: true, products: readProducts() });
});

app.post('/api/admin/change-password', (req, res) => {
  if (!requireAdmin(req, res)) return;

  const oldPassword = String(req.body.oldPassword || '').trim();
  const newPassword = String(req.body.newPassword || '').trim();
  const confirmPassword = String(req.body.confirmPassword || '').trim();
  const currentConfig = readAdminConfig();

  if (!oldPassword || !newPassword || !confirmPassword) {
    return res.status(400).json({ ok: false, error: 'All password fields are required.' });
  }

  if (oldPassword !== currentConfig.password) {
    return res.status(401).json({ ok: false, error: 'Current password is incorrect.' });
  }

  if (newPassword.length < 6) {
    return res.status(400).json({ ok: false, error: 'New password must be at least 6 characters.' });
  }

  if (newPassword !== confirmPassword) {
    return res.status(400).json({ ok: false, error: 'New password and confirmation do not match.' });
  }

  try {
    writeAdminConfig({ password: newPassword, updatedAt: new Date().toISOString() });
    return res.json({ ok: true });
  } catch (error) {
    return res.status(500).json({ ok: false, error: 'Unable to update password. Please try again.' });
  }
});

app.post('/api/admin/cities', (req, res) => {
  if (!requireAdmin(req, res)) return;

  const cityData = req.body || {};
  const citiesList = readCities();
  const slug = String(cityData.slug || cityData.name || '').trim().toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
  if (!slug) {
    return res.status(400).json({ ok: false, error: 'City name or slug is required.' });
  }
  if (citiesList.find((item) => item.slug === slug)) {
    return res.status(400).json({ ok: false, error: 'A city with this slug already exists.' });
  }

  const now = new Date().toISOString();
  const newCity = {
    id: slug,
    slug,
    name: String(cityData.name || cityData.slug || '').trim() || slug,
    state: String(cityData.state || '').trim(),
    district: String(cityData.district || '').trim(),
    pinCode: String(cityData.pinCode || '').trim(),
    latitude: Number(cityData.latitude) || 0,
    longitude: Number(cityData.longitude) || 0,
    heroTitle: String(cityData.heroTitle || `Cattle Feed Manufacturer in ${cityData.name || slug}`).trim(),
    heroDescription: String(cityData.heroDescription || '').trim(),
    bannerImage: String(cityData.bannerImage || '/images/multi-grain-chokar.png').trim(),
    featuredProducts: Array.isArray(cityData.featuredProducts) ? cityData.featuredProducts : [],
    availableProducts: Array.isArray(cityData.availableProducts) ? cityData.availableProducts : [],
    topDealers: Array.isArray(cityData.topDealers) ? cityData.topDealers : [],
    nearbyCities: Array.isArray(cityData.nearbyCities) ? cityData.nearbyCities : [],
    publishedAt: cityData.status === 'draft' ? '' : now,
    status: String(cityData.status || 'draft'),
    seoTitle: String(cityData.seoTitle || `Cattle Feed Manufacturer in ${cityData.name || slug} | Annkoot Pashu Aahar`).trim(),
    metaDescription: String(cityData.metaDescription || '').trim(),
    metaKeywords: String(cityData.metaKeywords || '').trim(),
    canonical: String(cityData.canonical || `/cattle-feed-manufacturer/${slug}/`).trim(),
    robots: String(cityData.robots || 'index,follow').trim(),
    ogTitle: String(cityData.ogTitle || `Annkoot Cattle Feed Manufacturer in ${cityData.name || slug}`).trim(),
    ogDescription: String(cityData.ogDescription || cityData.metaDescription || '').trim(),
    ogImage: String(cityData.ogImage || '/images/multi-grain-chokar.png').trim(),
    twitterCard: String(cityData.twitterCard || 'summary_large_image').trim(),
    twitterImage: String(cityData.twitterImage || '/images/multi-grain-chokar.png').trim(),
    h1: String(cityData.h1 || `Cattle Feed Manufacturer in ${cityData.name || slug}`).trim(),
    h2: String(cityData.h2 || '').trim(),
    h3: String(cityData.h3 || '').trim(),
    intro: String(cityData.intro || '').trim(),
    longDescription: String(cityData.longDescription || '').trim(),
    faq: Array.isArray(cityData.faq) ? cityData.faq : [],
    additionalContent: String(cityData.additionalContent || '').trim(),
    mapQuery: String(cityData.mapQuery || cityData.name || slug).trim(),
    gallery: Array.isArray(cityData.gallery) ? cityData.gallery : []
  };

  citiesList.push(newCity);
  try {
    writeCities(citiesList);
    return res.json({ ok: true, city: newCity });
  } catch (error) {
    return res.status(500).json({ ok: false, error: 'Unable to save new city.' });
  }
});

app.put('/api/admin/cities/:slug', (req, res) => {
  if (!requireAdmin(req, res)) return;

  const originalSlug = String(req.params.slug || '').trim();
  const updates = req.body || {};
  const citiesList = readCities();
  const index = citiesList.findIndex((item) => item.slug === originalSlug);
  if (index === -1) {
    return res.status(404).json({ ok: false, error: 'City not found.' });
  }

  const city = { ...citiesList[index] };
  const newSlug = String(updates.slug || city.slug).trim().toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '') || city.slug;
  if (newSlug !== city.slug && citiesList.some((item) => item.slug === newSlug)) {
    return res.status(400).json({ ok: false, error: 'A city with this slug already exists.' });
  }

  const updatedCity = {
    ...city,
    id: newSlug,
    slug: newSlug,
    name: String(updates.name || city.name).trim(),
    state: String(updates.state || city.state).trim(),
    district: String(updates.district || city.district).trim(),
    pinCode: String(updates.pinCode || city.pinCode).trim(),
    latitude: Number(updates.latitude) || city.latitude,
    longitude: Number(updates.longitude) || city.longitude,
    heroTitle: String(updates.heroTitle || city.heroTitle).trim(),
    heroDescription: String(updates.heroDescription || city.heroDescription).trim(),
    bannerImage: String(updates.bannerImage || city.bannerImage).trim(),
    featuredProducts: Array.isArray(updates.featuredProducts) ? updates.featuredProducts : city.featuredProducts,
    availableProducts: Array.isArray(updates.availableProducts) ? updates.availableProducts : city.availableProducts,
    topDealers: Array.isArray(updates.topDealers) ? updates.topDealers : city.topDealers,
    nearbyCities: Array.isArray(updates.nearbyCities) ? updates.nearbyCities : city.nearbyCities,
    publishedAt: updates.status === 'draft' ? city.publishedAt || '' : city.publishedAt || new Date().toISOString(),
    status: String(updates.status || city.status || 'published').trim(),
    seoTitle: String(updates.seoTitle || city.seoTitle).trim(),
    metaDescription: String(updates.metaDescription || city.metaDescription).trim(),
    metaKeywords: String(updates.metaKeywords || city.metaKeywords).trim(),
    canonical: String(updates.canonical || `/cattle-feed-manufacturer/${newSlug}/`).trim(),
    robots: String(updates.robots || city.robots || 'index,follow').trim(),
    ogTitle: String(updates.ogTitle || city.ogTitle).trim(),
    ogDescription: String(updates.ogDescription || city.ogDescription).trim(),
    ogImage: String(updates.ogImage || city.ogImage).trim(),
    twitterCard: String(updates.twitterCard || city.twitterCard || 'summary_large_image').trim(),
    twitterImage: String(updates.twitterImage || city.twitterImage).trim(),
    h1: String(updates.h1 || city.h1).trim(),
    h2: String(updates.h2 || city.h2).trim(),
    h3: String(updates.h3 || city.h3).trim(),
    intro: String(updates.intro || city.intro).trim(),
    longDescription: String(updates.longDescription || city.longDescription).trim(),
    faq: Array.isArray(updates.faq) ? updates.faq : city.faq,
    additionalContent: String(updates.additionalContent || city.additionalContent).trim(),
    mapQuery: String(updates.mapQuery || city.mapQuery).trim(),
    gallery: Array.isArray(updates.gallery) ? updates.gallery : city.gallery
  };

  citiesList[index] = updatedCity;
  try {
    writeCities(citiesList);
    return res.json({ ok: true, city: updatedCity });
  } catch (error) {
    return res.status(500).json({ ok: false, error: 'Unable to update city.' });
  }
});

app.delete('/api/admin/cities/:slug', (req, res) => {
  if (!requireAdmin(req, res)) return;

  const citySlug = String(req.params.slug || '').trim();
  const citiesList = readCities();
  const index = citiesList.findIndex((item) => item.slug === citySlug);
  if (index === -1) {
    return res.status(404).json({ ok: false, error: 'City not found.' });
  }

  citiesList.splice(index, 1);
  try {
    writeCities(citiesList);
    return res.json({ ok: true });
  } catch (error) {
    return res.status(500).json({ ok: false, error: 'Unable to delete city.' });
  }
});

app.post('/api/contact', (req, res) => {
  const { name, phone, email, inquiryType, message } = req.body || {};

  if (!name || !phone) {
    return res.status(400).json({
      ok: false,
      error: 'Name and phone are required.'
    });
  }

  const submission = {
    id: Date.now().toString(),
    name,
    phone,
    email: email || '',
    inquiryType: inquiryType || '',
    message: message || '',
    createdAt: new Date().toISOString()
  };

  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });

    const existing = readSubmissions();

    existing.push(submission);
    fs.writeFileSync(CONTACT_FILE, JSON.stringify(existing, null, 2));

    return res.json({ ok: true });
  } catch (error) {
    return res.status(500).json({
      ok: false,
      error: 'Unable to save contact submission.'
    });
  }
});

// === DEALERSHIP LEADS ===
const LEADS_FILE = path.join(DATA_DIR, 'dealership-leads.json');
const LEAD_RECEIVER_EMAIL = process.env.LEAD_RECEIVER_EMAIL || 'annkootpashuaahar@gmail.com';

function readDealershipLeads() {
  try {
    if (!fs.existsSync(LEADS_FILE)) return [];
    const raw = fs.readFileSync(LEADS_FILE, 'utf8').trim();
    if (!raw) return [];
    return JSON.parse(raw);
  } catch (e) {
    return [];
  }
}

function createEmailTransporter() {
  const emailUser = process.env.EMAIL_USER || '';
  const emailPass = process.env.EMAIL_PASS || '';
  if (!emailUser || !emailPass) return null;
  return nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 587,
    secure: false,
    auth: {
      user: emailUser,
      pass: emailPass
    }
  });
}

function sanitizeString(val) {
  return String(val || '').replace(/[<>]/g, '').trim().slice(0, 200);
}

app.post('/api/dealership-leads', async (req, res) => {
  try {
    const { name, mobile, whatsapp, city, state, pincode, occupation } = req.body || {};

    // Server-side validation
    const errors = [];
    const cleanName = sanitizeString(name);
    const cleanMobile = sanitizeString(mobile);
    const cleanWhatsapp = sanitizeString(whatsapp);
    const cleanCity = sanitizeString(city);
    const cleanState = sanitizeString(state);
    const cleanPincode = sanitizeString(pincode);
    const cleanOccupation = sanitizeString(occupation);

    if (!cleanName) errors.push('Name is required');
    if (!/^[6-9]\d{9}$/.test(cleanMobile)) errors.push('Valid 10-digit Indian mobile number required');
    if (!/^\d{10}$/.test(cleanWhatsapp)) errors.push('Valid 10-digit WhatsApp number required');
    if (!cleanCity) errors.push('City is required');
    if (!cleanState) errors.push('State is required');
    if (!/^\d{6}$/.test(cleanPincode)) errors.push('Valid 6-digit pincode required');
    if (!cleanOccupation) errors.push('Occupation is required');

    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'कृपया सभी फ़ील्ड सही तरीके से भरें।'
      });
    }

    const lead = {
      id: Date.now().toString(),
      name: cleanName,
      mobile: cleanMobile,
      whatsapp: cleanWhatsapp,
      city: cleanCity,
      state: cleanState,
      pincode: cleanPincode,
      occupation: cleanOccupation,
      sourceUrl: String(req.body.sourceUrl || req.headers.referer || '').slice(0, 500),
      createdAt: new Date().toISOString()
    };

    // Save to file
    fs.mkdirSync(DATA_DIR, { recursive: true });
    const existing = readDealershipLeads();
    existing.push(lead);
    fs.writeFileSync(LEADS_FILE, JSON.stringify(existing, null, 2));

    // Send email notification (non-blocking - don't fail if email fails)
    const transporter = createEmailTransporter();
    if (transporter) {
      const submissionDate = new Date().toLocaleString('en-IN', {
        timeZone: 'Asia/Kolkata',
        dateStyle: 'medium',
        timeStyle: 'short'
      });

      const emailHtml = `
        <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;padding:24px;background:#f9fafb;">
          <div style="background:#fff;border-radius:12px;padding:28px;box-shadow:0 2px 8px rgba(0,0,0,0.08);">
            <h2 style="color:#166534;margin:0 0 8px;">नई डीलरशिप आवेदन</h2>
            <p style="color:#6b7280;margin:0 0 20px;font-size:14px;">एक नया डीलरशिप लीड प्राप्त हुआ है</p>
            <table style="width:100%;border-collapse:collapse;">
              <tr><td style="padding:10px 12px;border-bottom:1px solid #e5e7eb;font-weight:600;color:#374151;width:40%;">नाम</td><td style="padding:10px 12px;border-bottom:1px solid #e5e7eb;color:#1f2937;">${cleanName}</td></tr>
              <tr><td style="padding:10px 12px;border-bottom:1px solid #e5e7eb;font-weight:600;color:#374151;">मोबाइल नंबर</td><td style="padding:10px 12px;border-bottom:1px solid #e5e7eb;color:#1f2937;">${cleanMobile}</td></tr>
              <tr><td style="padding:10px 12px;border-bottom:1px solid #e5e7eb;font-weight:600;color:#374151;">WhatsApp नंबर</td><td style="padding:10px 12px;border-bottom:1px solid #e5e7eb;color:#1f2937;">${cleanWhatsapp}</td></tr>
              <tr><td style="padding:10px 12px;border-bottom:1px solid #e5e7eb;font-weight:600;color:#374151;">सिटी</td><td style="padding:10px 12px;border-bottom:1px solid #e5e7eb;color:#1f2937;">${cleanCity}</td></tr>
              <tr><td style="padding:10px 12px;border-bottom:1px solid #e5e7eb;font-weight:600;color:#374151;">स्टेट</td><td style="padding:10px 12px;border-bottom:1px solid #e5e7eb;color:#1f2937;">${cleanState}</td></tr>
              <tr><td style="padding:10px 12px;border-bottom:1px solid #e5e7eb;font-weight:600;color:#374151;">पिनकोड</td><td style="padding:10px 12px;border-bottom:1px solid #e5e7eb;color:#1f2937;">${cleanPincode}</td></tr>
              <tr><td style="padding:10px 12px;border-bottom:1px solid #e5e7eb;font-weight:600;color:#374151;">वर्तमान व्यवसाय</td><td style="padding:10px 12px;border-bottom:1px solid #e5e7eb;color:#1f2937;">${cleanOccupation}</td></tr>
              <tr><td style="padding:10px 12px;border-bottom:1px solid #e5e7eb;font-weight:600;color:#374151;">Submission Date/Time</td><td style="padding:10px 12px;border-bottom:1px solid #e5e7eb;color:#1f2937;">${submissionDate}</td></tr>
              <tr><td style="padding:10px 12px;font-weight:600;color:#374151;">Source Page</td><td style="padding:10px 12px;color:#1f2937;">${lead.sourceUrl || 'N/A'}</td></tr>
            </table>
          </div>
        </div>
      `;

      transporter.sendMail({
        from: `"Annkoot Pashu Aahar" <${process.env.EMAIL_USER}>`,
        to: LEAD_RECEIVER_EMAIL,
        subject: `नई डीलरशिप आवेदन - ${cleanName} (${cleanCity}, ${cleanState})`,
        html: emailHtml
      }).catch(function (mailErr) {
        console.error('Dealership lead email failed:', mailErr.message);
      });
    }

    return res.json({
      success: true,
      message: 'Lead submitted successfully'
    });
  } catch (error) {
    console.error('Dealership lead error:', error);
    return res.status(500).json({
      success: false,
      message: 'Unable to submit lead'
    });
  }
});

app.use(express.static(__dirname));

app.use((req, res) => {
  res.status(404).sendFile(path.join(__dirname, '404.html'));
});


app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running on port ${PORT}`);
});


