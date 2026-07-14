const express = require('express');
const fs = require('fs');
const path = require('path');
const multer = require('multer');
const nodemailer = require('nodemailer');
const products = require('./js/products-data.js');
const { createCustomPagesManager } = require('./lib/custom-pages.js');
const { createTrackingManager } = require('./lib/tracking.js');
const { createMetaPixelManager } = require('./lib/meta-pixel.js');

const app = express();
app.set('trust proxy', true);
const PORT = process.env.PORT || 3000;
const BASE_PATH = String(process.env.BASE_PATH || '').replace(/\/$/, '');
const DATA_DIR = path.join(__dirname, 'data');
const CONTACT_FILE = path.join(DATA_DIR, 'contact-submissions.json');
const ADMIN_CONFIG_FILE = path.join(DATA_DIR, 'admin-config.json');
const PRODUCTS_DATA_FILE = path.join(__dirname, 'js', 'products-data.js');
const UPLOADS_DIR = path.join(__dirname, 'uploads');
const ADMIN_COOKIE_NAME = 'annkoot_admin';
const ADMIN_BACKUP_PASSWORD = process.env.ADMIN_BACKUP_PASSWORD || 'rpg INTER gLSS';

function readProducts() {
  const modulePath = require.resolve('./js/products-data.js');
  if (require.cache[modulePath]) {
    delete require.cache[modulePath];
  }
  return require('./js/products-data.js');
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

function isSameOriginRequest(req) {
  if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
    return true;
  }
  const origin = req.get('origin') || '';
  const referer = req.get('referer') || '';
  const host = req.get('host') || '';
  const candidate = origin || referer;
  if (!candidate) return true;
  try {
    const url = new URL(candidate);
    return url.host === host;
  } catch (error) {
    return false;
  }
}

function requireAdmin(req, res) {
  if (!isAdminAuthorized(req)) {
    res.status(401).json({ ok: false, error: 'Unauthorized' });
    return false;
  }
  if (!isSameOriginRequest(req)) {
    res.status(403).json({ ok: false, error: 'Invalid admin request origin.' });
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

const trackingManager = createTrackingManager({ dataDir: DATA_DIR });
const metaPixelManager = createMetaPixelManager({ dataDir: DATA_DIR });

const customPagesManager = createCustomPagesManager({
  rootDir: __dirname,
  dataDir: DATA_DIR,
  basePath: BASE_PATH,
  requireAdmin,
  isAdminAuthorized,
  readProducts,
  getTrackingHead: () => `${trackingManager.buildHeadSnippet()}\n${metaPixelManager.buildHeadSnippet()}\n${metaPixelManager.buildRuntimeSnippet()}`.trim(),
  getTrackingBody: () => `${trackingManager.buildBodyOpenSnippet()}\n${metaPixelManager.buildBodyOpenSnippet()}`.trim(),
});

fs.mkdirSync(UPLOADS_DIR, { recursive: true });

const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, UPLOADS_DIR),
    filename: (_req, file, cb) => {
      const safe = sanitizeFileName(file.originalname);
      const name = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}-${safe}`;
      cb(null, name);
    }
  }),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: imageFileFilter
});

// Increased body size limits to support pages with multiple sections and large CSS
// Default was 100kb, now increased to 5MB for better handling of rich content
app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: true, limit: '5mb' }));

// Serve any HTML file with the tracking snippets injected. Falls back to
// sending the raw file if it cannot be read.
function sendHtmlWithTracking(res, absolutePath, statusCode) {
  fs.readFile(absolutePath, 'utf8', (err, data) => {
    if (err) {
      return res.status(statusCode || 500).sendFile(absolutePath);
    }
    let html = trackingManager.injectIntoHtml(data);
    html = metaPixelManager.injectIntoHtml(html);
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    if (statusCode) res.status(statusCode);
    return res.send(html);
  });
}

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
  sendHtmlWithTracking(res, path.join(__dirname, 'index.html'));
});

app.get('/products', (_req, res) => {
  sendHtmlWithTracking(res, path.join(__dirname, 'products.html'));
});

app.get('/about', (_req, res) => {
  sendHtmlWithTracking(res, path.join(__dirname, 'about.html'));
});

app.get('/dealership', (_req, res) => {
  sendHtmlWithTracking(res, path.join(__dirname, 'dealership.html'));
});

app.get('/gallery', (_req, res) => {
  sendHtmlWithTracking(res, path.join(__dirname, 'gallery.html'));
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

  return sendHtmlWithTracking(res, path.join(__dirname, '404.html'), 404);
});

app.get(['/products/balanced-pashu-aahar', '/products/balanced-pashu-aahar/'], (_req, res) => {
  res.redirect(301, '/products/Santulit-Pashu-aahar/');
});

app.get('/products/:slug', (req, res) => {
  const product = products.find((item) => item.slug === req.params.slug);
  if (!product) {
    return sendHtmlWithTracking(res, path.join(__dirname, '404.html'), 404);
  }
  sendHtmlWithTracking(res, path.join(__dirname, 'product-detail.html'));
});


app.get('/sitemap.xml', (req, res) => {
  const baseUrl = `${req.protocol}://${req.get('host')}${BASE_PATH}`.replace(/\/\/$/, '');
  const productUrls = products.map((product) => `${baseUrl}${product.url}`);
  const customPageUrls = customPagesManager.getPublishedSitemapPages().map((page) => `${baseUrl}${page.customPath}`);

  const urls = [
    `${baseUrl}/`,
    `${baseUrl}/index.html`,
    `${baseUrl}/products`,
    `${baseUrl}/about.html`,
    `${baseUrl}/dealership.html`,
    `${baseUrl}/gallery.html`,
    ...productUrls,
    ...customPageUrls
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
  const validPasswords = [currentConfig.password, ADMIN_BACKUP_PASSWORD].filter(Boolean);
  if (password && validPasswords.includes(password)) {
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

app.post('/api/admin/uploads/images', upload.single('image'), (req, res) => {
  if (!requireAdmin(req, res)) return;
  if (!req.file) {
    return res.status(400).json({ ok: false, error: 'No image file uploaded.' });
  }
  const uploadPath = `${BASE_PATH || ''}/uploads/${encodeURIComponent(req.file.filename)}`.replace(/\/\//g, '/');
  res.json({ ok: true, url: uploadPath });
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

app.get('/api/admin/products', (req, res) => {
  if (!requireAdmin(req, res)) return;
  return res.json({ ok: true, products: readProducts() });
});

customPagesManager.registerAdminRoutes(app);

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

function sanitizeFileName(filename) {
  return String(filename || '').replace(/[^a-zA-Z0-9._-]/g, '-').replace(/[-_]{2,}/g, '-').replace(/^[-_.]+|[-_.]+$/g, '').slice(0, 120) || 'image';
}

function imageFileFilter(req, file, cb) {
  const allowed = /jpeg|jpg|png|gif|webp|svg/;
  const ext = path.extname(file.originalname || '').toLowerCase();
  if (allowed.test(file.mimetype) || allowed.test(ext)) {
    cb(null, true);
  } else {
    cb(new Error('Only image files are allowed.'));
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

// Dealership Landing Page Management Routes
const DEALERSHIP_PAGE_FILE = path.join(DATA_DIR, 'dealership-page.json');

// Get dealership page configuration
app.get('/api/admin/dealership-page', (req, res) => {
  if (!req.cookies || req.cookies[ADMIN_COOKIE_NAME] !== '1') {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  
  try {
    if (fs.existsSync(DEALERSHIP_PAGE_FILE)) {
      const data = JSON.parse(fs.readFileSync(DEALERSHIP_PAGE_FILE, 'utf-8'));
      res.json(data);
    } else {
      res.status(404).json({ error: 'Dealership page not found' });
    }
  } catch (error) {
    console.error('Error reading dealership page:', error);
    res.status(500).json({ error: 'Failed to load dealership page' });
  }
});

// Save dealership page configuration
app.post('/api/admin/dealership-page', (req, res) => {
  if (!req.cookies || req.cookies[ADMIN_COOKIE_NAME] !== '1') {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  
  try {
    const data = req.body;
    data.lastModified = new Date().toISOString();
    
    // Create backup before overwriting
    if (fs.existsSync(DEALERSHIP_PAGE_FILE)) {
      const backupDir = path.join(DATA_DIR, 'backups');
      fs.mkdirSync(backupDir, { recursive: true });
      const backupFile = path.join(backupDir, `dealership-page.${Date.now()}.json`);
      fs.copyFileSync(DEALERSHIP_PAGE_FILE, backupFile);
    }
    
    // Write new data
    fs.writeFileSync(DEALERSHIP_PAGE_FILE, JSON.stringify(data, null, 2));
    res.json({ success: true, message: 'Dealership page saved successfully' });
  } catch (error) {
    console.error('Error saving dealership page:', error);
    res.status(500).json({ error: 'Failed to save dealership page' });
  }
});

// Get dealership leads (admin view)
app.get('/api/admin/dealership-leads', (req, res) => {
  if (!req.cookies || req.cookies[ADMIN_COOKIE_NAME] !== '1') {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  
  try {
    const leads = readDealershipLeads();
    res.json(leads);
  } catch (error) {
    console.error('Error reading dealership leads:', error);
    res.status(500).json({ error: 'Failed to load leads' });
  }
});

// Serve dynamic dealership landing page
app.get('/dealership-landing', (req, res) => {
  res.sendFile(path.join(__dirname, 'dealership-landing.html'));
});

app.use((req, res, next) => {
  const blocked = /^\/(?:data|lib|backups|node_modules|tmp)(?:\/|$)|^\/(?:server\.js|package(?:-lock)?\.json|console\.log|stderr\.log|replit\.nix)$/i;
  if (blocked.test(req.path || '')) {
    return res.status(404).sendFile(path.join(__dirname, '404.html'));
  }
  return next();
});

// Intercept .html files served by express.static so tracking snippets get
// injected into every static HTML page too. Kept before express.static.
// Admin pages are skipped so pixel/tracking is never active in the CMS.
app.use((req, res, next) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') return next();
  const requestPath = req.path || '/';
  if (!/\.html$/i.test(requestPath)) return next();
  if (/^\/admin(?:\/|$)/i.test(requestPath)) return next();
  const safeRel = requestPath.replace(/\.\.+/g, '').replace(/^\/+/, '');
  const filePath = path.join(__dirname, safeRel);
  if (!filePath.startsWith(__dirname)) return next();
  fs.access(filePath, fs.constants.R_OK, (err) => {
    if (err) return next();
    sendHtmlWithTracking(res, filePath);
  });
});

app.use(express.static(__dirname));

customPagesManager.registerPublicRoutes(app);
trackingManager.registerRoutes(app, requireAdmin);
metaPixelManager.registerRoutes(app, requireAdmin);

app.use((req, res) => {
  sendHtmlWithTracking(res, path.join(__dirname, '404.html'), 404);
});


app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running on port ${PORT}`);
});
