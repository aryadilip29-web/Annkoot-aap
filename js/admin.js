const adminLoginForm = document.getElementById('adminLoginForm');
const logoutButtons = Array.from(document.querySelectorAll('#logoutButton'));
const changePasswordButton = document.getElementById('changePasswordButton');
const adminOldPassword = document.getElementById('adminOldPassword');
const adminNewPassword = document.getElementById('adminNewPassword');
const adminConfirmPassword = document.getElementById('adminConfirmPassword');
const passwordChangeMessage = document.getElementById('passwordChangeMessage');

function setPasswordMessage(message, isError = false) {
  if (!passwordChangeMessage) return;
  passwordChangeMessage.textContent = message || '';
  passwordChangeMessage.style.color = isError ? '#dc2626' : 'var(--green-700)';
}

function handleLogin() {
  if (!adminLoginForm) return;
  adminLoginForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const formData = new FormData(adminLoginForm);
    const password = String(formData.get('password') || '').trim();
    const response = await fetch('/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password })
    });
    const data = await response.json();
    if (response.ok && data.ok) {
      window.location.href = '/admin/dashboard';
      return;
    }
    const errorElement = document.getElementById('loginError');
    if (errorElement) errorElement.textContent = data.error || 'Unable to sign in.';
  });
}

function handleLogout() {
  logoutButtons.forEach((button) => {
    if (!button) return;
    button.addEventListener('click', async () => {
      await fetch('/admin/logout', { method: 'POST' });
      window.location.href = '/admin/login';
    });
  });
}

function getCurrentCityData() {
  const selectedProducts = Array.from(document.querySelectorAll('input[name="cityAvailableProducts"]'))
    .filter((input) => input.checked)
    .map((input) => input.dataset.productSlug);

  const featuredProducts = Array.from(document.querySelectorAll('input[name="cityFeaturedProducts"]'))
    .filter((input) => input.checked)
    .map((input) => input.dataset.productSlug);

  const faq = Array.from(document.querySelectorAll('.faq-row')).map((row) => ({
    question: row.querySelector('.faq-question')?.value || '',
    answer: row.querySelector('.faq-answer')?.value || ''
  })).filter((item) => item.question || item.answer);

  const gallery = Array.from(document.querySelectorAll('.gallery-row')).map((row) => ({
    src: row.querySelector('.gallery-src')?.value || '',
    alt: row.querySelector('.gallery-alt')?.value || ''
  })).filter((item) => item.src);

  const testimonials = Array.from(document.querySelectorAll('.testimonial-row')).map((row) => ({
    name: row.querySelector('.testimonial-name')?.value || '',
    quote: row.querySelector('.testimonial-quote')?.value || '',
    location: row.querySelector('.testimonial-location')?.value || ''
  })).filter((item) => item.name || item.quote || item.location);

  const nearbyCities = Array.from(document.querySelectorAll('input[name="cityNearbyCities"]'))
    .filter((input) => input.checked)
    .map((input) => input.value);

  return {
    name: cityFormFields.name?.value.trim() || '',
    slug: cityFormFields.slug?.value.trim() || '',
    state: cityFormFields.state?.value.trim() || '',
    district: cityFormFields.district?.value.trim() || '',
    pinCode: cityFormFields.pinCode?.value.trim() || '',
    mapQuery: cityFormFields.mapQuery?.value.trim() || '',
    status: cityFormFields.status?.value || 'draft',
    heroTitle: cityFormFields.heroTitle?.value.trim() || '',
    heroDescription: cityFormFields.heroDescription?.value.trim() || '',
    bannerImage: cityFormFields.bannerImage?.value.trim() || '',
    intro: cityFormFields.intro?.value.trim() || '',
    longDescription: cityFormFields.longDescription?.value.trim() || '',
    additionalContent: cityFormFields.additionalContent?.value.trim() || '',
    seoTitle: cityFormFields.seoTitle?.value.trim() || '',
    metaDescription: cityFormFields.metaDescription?.value.trim() || '',
    metaKeywords: cityFormFields.metaKeywords?.value.trim() || '',
    canonical: cityFormFields.canonical?.value.trim() || '',
    robots: cityFormFields.robots?.value.trim() || 'index,follow',
    ogTitle: cityFormFields.ogTitle?.value.trim() || '',
    ogDescription: cityFormFields.ogDescription?.value.trim() || '',
    ogImage: cityFormFields.ogImage?.value.trim() || '',
    twitterCard: cityFormFields.twitterCard?.value.trim() || 'summary_large_image',
    twitterImage: cityFormFields.twitterImage?.value.trim() || '',
    h1: cityFormFields.h1?.value.trim() || '',
    h2: cityFormFields.h2?.value.trim() || '',
    h3: cityFormFields.h3?.value.trim() || '',
    faq,
    gallery,
    testimonials,
    availableProducts: selectedProducts,
    featuredProducts,
    nearbyCities
  };
}

function populateCityForm() { /* no-op: city UI removed */ }

function updateSelectedCityDisplay() { /* no-op */ }

function renderProductCheckboxes() { /* no-op */ }

function renderNearbyCities() { /* no-op */ }

function renderFaqEditor() { /* no-op */ }

function renderGalleryEditor() { /* no-op */ }

function renderTestimonialEditor() { /* no-op */ }

function attachRemoveButtons() { /* no-op */ }

function showPanel(panelId) {
  Array.from(document.querySelectorAll('.admin-panel-section')).forEach((panel) => {
    panel.classList.toggle('active', panel.id === panelId);
  });
}

function showEditorSection(sectionId) {
  Array.from(document.querySelectorAll('.admin-editor-section')).forEach((section) => {
    section.classList.toggle('active', section.id === sectionId);
  });
  Array.from(document.querySelectorAll('.admin-tab')).forEach((tab) => {
    tab.classList.toggle('active', tab.dataset.editor === sectionId);
  });
}

function renderCityTable() { /* cities removed - no-op */ }

async function changeCityStatus() { /* no-op */ }
async function deleteCity() { /* no-op */ }
async function duplicateCity() { /* no-op */ }

async function loadCities() { /* no-op */ }

async function selectCity() { /* no-op */ }

async function saveCityData() { return false; }

async function handleSaveCity() { /* no-op */ }

async function handleCreateCity() { /* no-op */ }

async function handleChangePassword() {
  if (!adminOldPassword || !adminNewPassword || !adminConfirmPassword) return;
  const oldPassword = adminOldPassword.value.trim();
  const newPassword = adminNewPassword.value.trim();
  const confirmPassword = adminConfirmPassword.value.trim();
  if (!oldPassword || !newPassword || !confirmPassword) {
    setPasswordMessage('Please fill in all password fields.', true);
    return;
  }
  if (newPassword !== confirmPassword) {
    setPasswordMessage('New password and confirmation must match.', true);
    return;
  }
  const response = await fetch('/api/admin/change-password', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ oldPassword, newPassword, confirmPassword })
  });
  const result = await response.json();
  if (response.ok && result.ok) {
    setPasswordMessage('Password updated successfully. Please use your new password next time.', false);
    adminOldPassword.value = '';
    adminNewPassword.value = '';
    adminConfirmPassword.value = '';
    return;
  }
  setPasswordMessage(result.error || 'Unable to update password.', true);
}

function addDynamicRow() { /* no-op: city UI removed */ }

async function loadTrackingConfig() {
  const ga4 = document.getElementById('trackingGa4Id');
  const gtm = document.getElementById('trackingGtmId');
  const enabled = document.getElementById('trackingEnabled');
  const anonymize = document.getElementById('trackingAnonymizeIp');
  const state = document.getElementById('trackingSaveState');
  if (!ga4 || !gtm || !enabled) return;
  try {
    const res = await fetch('/api/admin/tracking');
    const data = await res.json();
    if (!res.ok || data.ok === false) throw new Error(data.error || 'Load failed');
    const cfg = data.config || {};
    ga4.value = cfg.ga4Id || '';
    gtm.value = cfg.gtmId || '';
    enabled.checked = Boolean(cfg.enabled);
    if (anonymize) anonymize.checked = cfg.anonymizeIp !== false;
    if (state) state.textContent = cfg.updatedAt ? `Last saved ${new Date(cfg.updatedAt).toLocaleString()}` : 'No changes';
  } catch (error) {
    if (state) state.textContent = 'Unable to load tracking config.';
  }
}

async function handleSaveTracking() {
  const ga4 = document.getElementById('trackingGa4Id');
  const gtm = document.getElementById('trackingGtmId');
  const enabled = document.getElementById('trackingEnabled');
  const anonymize = document.getElementById('trackingAnonymizeIp');
  const state = document.getElementById('trackingSaveState');
  const msg = document.getElementById('trackingMessage');
  if (!ga4 || !gtm || !enabled) return;
  const payload = {
    ga4Id: ga4.value.trim(),
    gtmId: gtm.value.trim(),
    enabled: enabled.checked,
    anonymizeIp: anonymize ? anonymize.checked : true,
  };
  if (state) state.textContent = 'Saving...';
  if (msg) { msg.textContent = ''; msg.style.color = 'var(--green-700)'; }
  try {
    const res = await fetch('/api/admin/tracking', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok || data.ok === false) throw new Error(data.error || 'Save failed');
    const cfg = data.config || {};
    // Reflect sanitized values so the admin sees exactly what will be used.
    ga4.value = cfg.ga4Id || '';
    gtm.value = cfg.gtmId || '';
    enabled.checked = Boolean(cfg.enabled);
    if (anonymize) anonymize.checked = cfg.anonymizeIp !== false;
    if (state) state.textContent = `Last saved ${new Date(cfg.updatedAt).toLocaleString()}`;
    if (msg) {
      const rejected = [];
      if (payload.ga4Id && !cfg.ga4Id) rejected.push('GA4 ID (must look like G-XXXXXXXXXX)');
      if (payload.gtmId && !cfg.gtmId) rejected.push('GTM ID (must look like GTM-XXXXXXX)');
      if (rejected.length) {
        msg.style.color = '#dc2626';
        msg.textContent = `Saved. Invalid values ignored: ${rejected.join(', ')}.`;
      } else {
        msg.textContent = cfg.enabled && (cfg.ga4Id || cfg.gtmId)
          ? 'Tracking is live on every page. Open a page in a private tab and check the page source to verify.'
          : 'Tracking saved.';
      }
    }
  } catch (error) {
    if (state) state.textContent = 'Save failed';
    if (msg) { msg.style.color = '#dc2626'; msg.textContent = error.message || 'Unable to save tracking config.'; }
  }
}

function wireSidebar() {
  Array.from(document.querySelectorAll('.admin-sidebar-item')).forEach((button) => {
    button.addEventListener('click', () => {
      const panelId = button.dataset.panel;
      const sectionId = button.dataset.section;
      Array.from(document.querySelectorAll('.admin-sidebar-item')).forEach((item) => item.classList.remove('active'));
      button.classList.add('active');
      if (panelId) {
        showPanel(panelId);
      }
      if (sectionId) {
        showPanel('panel-editor');
        showEditorSection(sectionId);
      }
    });
  });

  Array.from(document.querySelectorAll('.admin-tab')).forEach((tab) => {
    tab.addEventListener('click', () => {
      Array.from(document.querySelectorAll('.admin-tab')).forEach((item) => item.classList.remove('active'));
      tab.classList.add('active');
      showEditorSection(tab.dataset.editor);
    });
  });
}

async function init() {
  handleLogin();
  handleLogout();
  wireSidebar();
  if (changePasswordButton) {
    changePasswordButton.addEventListener('click', handleChangePassword);
  }
  const saveTrackingBtn = document.getElementById('saveTrackingButton');
  if (saveTrackingBtn) {
    saveTrackingBtn.addEventListener('click', handleSaveTracking);
    if (document.cookie.indexOf('annkoot_admin=1') !== -1 || window.location.pathname.startsWith('/admin/dashboard')) {
      loadTrackingConfig();
    }
  }
}

init();
