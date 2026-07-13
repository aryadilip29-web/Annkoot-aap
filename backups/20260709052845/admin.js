const adminLoginForm = document.getElementById('adminLoginForm');
const logoutButtons = Array.from(document.querySelectorAll('#logoutButton'));
const adminMessage = document.getElementById('adminMessage');
const citySearch = document.getElementById('citySearch');
const cityStateFilter = document.getElementById('cityStateFilter');
const cityTableBody = document.querySelector('#cityTable tbody');
const previewCityButton = document.getElementById('previewCityButton');
const saveCityButton = document.getElementById('saveCityButton');
const openSelectedCityButton = document.getElementById('openSelectedCityButton');
const selectedCityTitle = document.getElementById('selectedCityTitle');
const selectedCitySubtitle = document.getElementById('selectedCitySubtitle');
const selectedCityStatus = document.getElementById('selectedCityStatus');
const cityProductsCheckboxes = document.getElementById('cityProductsCheckboxes');
const nearbyEditor = document.getElementById('nearbyEditor');
const faqEditor = document.getElementById('faqEditor');
const galleryEditor = document.getElementById('galleryEditor');
const testimonialEditor = document.getElementById('testimonialEditor');
const addFaqButton = document.getElementById('addFaqButton');
const addGalleryButton = document.getElementById('addGalleryButton');
const addTestimonialButton = document.getElementById('addTestimonialButton');
const changePasswordButton = document.getElementById('changePasswordButton');
const adminOldPassword = document.getElementById('adminOldPassword');
const adminNewPassword = document.getElementById('adminNewPassword');
const adminConfirmPassword = document.getElementById('adminConfirmPassword');
const passwordChangeMessage = document.getElementById('passwordChangeMessage');
const createCityButton = document.getElementById('createCityButton');

const cityFormFields = {
  name: document.getElementById('cityName'),
  slug: document.getElementById('citySlug'),
  state: document.getElementById('cityState'),
  district: document.getElementById('cityDistrict'),
  pinCode: document.getElementById('cityPinCode'),
  mapQuery: document.getElementById('cityMapQuery'),
  status: document.getElementById('cityStatus'),
  heroTitle: document.getElementById('cityHeroTitle'),
  heroDescription: document.getElementById('cityHeroDescription'),
  bannerImage: document.getElementById('cityBannerImage'),
  intro: document.getElementById('cityIntro'),
  longDescription: document.getElementById('cityLongDescription'),
  additionalContent: document.getElementById('cityAdditionalContent'),
  seoTitle: document.getElementById('citySeoTitle'),
  metaDescription: document.getElementById('cityMetaDescription'),
  metaKeywords: document.getElementById('cityMetaKeywords'),
  canonical: document.getElementById('cityCanonical'),
  robots: document.getElementById('cityRobots'),
  ogTitle: document.getElementById('cityOgTitle'),
  ogDescription: document.getElementById('cityOgDescription'),
  ogImage: document.getElementById('cityOgImage'),
  twitterCard: document.getElementById('cityTwitterCard'),
  twitterImage: document.getElementById('cityTwitterImage'),
  h1: document.getElementById('cityH1'),
  h2: document.getElementById('cityH2'),
  h3: document.getElementById('cityH3')
};

const addCityFields = {
  name: document.getElementById('newCityName'),
  slug: document.getElementById('newCitySlug'),
  state: document.getElementById('newCityState'),
  district: document.getElementById('newCityDistrict'),
  pinCode: document.getElementById('newCityPinCode'),
  mapQuery: document.getElementById('newCityMapQuery'),
  description: document.getElementById('newCityDescription'),
  status: document.getElementById('newCityStatus')
};

let cities = [];
let products = [];
let selectedCity = null;
let selectedCitySlug = null;

function setMessage(message, isError = false) {
  if (!adminMessage) return;
  adminMessage.textContent = message || '';
  adminMessage.style.color = isError ? '#dc2626' : 'var(--green-700)';
}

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
    if (errorElement) {
      errorElement.textContent = data.error || 'Unable to sign in.';
    }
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

function populateCityForm(city) {
  if (!city) return;
  cityFormFields.name.value = city.name || '';
  cityFormFields.slug.value = city.slug || '';
  cityFormFields.state.value = city.state || '';
  cityFormFields.district.value = city.district || '';
  cityFormFields.pinCode.value = city.pinCode || '';
  cityFormFields.mapQuery.value = city.mapQuery || '';
  cityFormFields.status.value = city.status || 'draft';
  cityFormFields.heroTitle.value = city.heroTitle || '';
  cityFormFields.heroDescription.value = city.heroDescription || '';
  cityFormFields.bannerImage.value = city.bannerImage || '';
  cityFormFields.intro.value = city.intro || '';
  cityFormFields.longDescription.value = city.longDescription || '';
  cityFormFields.additionalContent.value = city.additionalContent || '';
  cityFormFields.seoTitle.value = city.seoTitle || '';
  cityFormFields.metaDescription.value = city.metaDescription || '';
  cityFormFields.metaKeywords.value = city.metaKeywords || '';
  cityFormFields.canonical.value = city.canonical || `/cattle-feed-manufacturer/${city.slug}/`;
  cityFormFields.robots.value = city.robots || 'index,follow';
  cityFormFields.ogTitle.value = city.ogTitle || '';
  cityFormFields.ogDescription.value = city.ogDescription || '';
  cityFormFields.ogImage.value = city.ogImage || '';
  cityFormFields.twitterCard.value = city.twitterCard || 'summary_large_image';
  cityFormFields.twitterImage.value = city.twitterImage || '';
  cityFormFields.h1.value = city.h1 || '';
  cityFormFields.h2.value = city.h2 || '';
  cityFormFields.h3.value = city.h3 || '';

  renderProductCheckboxes(city);
  renderNearbyCities(city);
  renderFaqEditor(city);
  renderGalleryEditor(city);
  renderTestimonialEditor(city);
  updateSelectedCityDisplay(city);
}

function updateSelectedCityDisplay(city) {
  selectedCityTitle.textContent = city ? `${city.name} (${city.slug})` : 'Select a city from All Cities';
  selectedCitySubtitle.textContent = city
    ? `Editing page for ${city.name}. Use the tabs to modify SEO, content, and product availability.`
    : 'Load a city to edit its hero, SEO, product availability, and city page content.';
  selectedCityStatus.textContent = city?.status === 'draft' ? 'Draft' : 'Published';
  selectedCityStatus.style.background = city?.status === 'draft' ? 'rgba(254,205,211,0.4)' : 'rgba(220,253,231,0.5)';
  selectedCityStatus.style.color = city?.status === 'draft' ? 'var(--red-600)' : 'var(--green-700)';
}

function renderProductCheckboxes(city) {
  if (!cityProductsCheckboxes) return;
  cityProductsCheckboxes.innerHTML = products
    .map((product) => {
      const checkedAvailable = city?.availableProducts?.includes(product.slug) ? 'checked' : '';
      const checkedFeatured = city?.featuredProducts?.includes(product.slug) ? 'checked' : '';
      return `
        <div class="product-card product-card-link" style="display:flex;align-items:center;justify-content:space-between;padding:16px;">
          <div style="flex:1;">
            <strong>${product.name}</strong><br><span style="color:var(--gray-600);font-size:0.9rem;">${product.tag}</span>
          </div>
          <div style="display:grid;grid-template-columns:repeat(2,minmax(120px,1fr));gap:10px;align-items:center;">
            <label style="display:flex;align-items:center;gap:8px;"><input type="checkbox" name="cityAvailableProducts" data-product-slug="${product.slug}" ${checkedAvailable}> Available</label>
            <label style="display:flex;align-items:center;gap:8px;"><input type="checkbox" name="cityFeaturedProducts" data-product-slug="${product.slug}" ${checkedFeatured}> Featured</label>
          </div>
        </div>
      `;
    })
    .join('');
}

function renderNearbyCities(city) {
  if (!nearbyEditor) return;
  nearbyEditor.innerHTML = cities
    .filter((other) => other.slug !== city.slug)
    .map((other) => {
      const checked = city?.nearbyCities?.includes(other.slug) ? 'checked' : '';
      return `<label style="display:flex;align-items:center;gap:10px;min-width:280px;"><input type="checkbox" name="cityNearbyCities" value="${other.slug}" ${checked}> ${other.name}, ${other.state}</label>`;
    })
    .join('');
}

function renderFaqEditor(city) {
  if (!faqEditor) return;
  const faqItems = city?.faq?.length ? city.faq : [{ question: '', answer: '' }];
  faqEditor.innerHTML = faqItems
    .map((item, index) => `
      <div class="faq-row" style="display:grid;gap:10px;border:1px solid rgba(0,0,0,0.08);border-radius:16px;padding:16px;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;"><strong>FAQ ${index + 1}</strong><button type="button" class="btn-call remove-faq" data-index="${index}" style="padding:8px 14px;">Remove</button></div>
        <input class="faq-question" type="text" placeholder="Question" value="${item.question || ''}">
        <textarea class="faq-answer admin-textarea" placeholder="Answer">${item.answer || ''}</textarea>
      </div>
    `)
    .join('');
  attachRemoveButtons('.remove-faq');
}

function renderGalleryEditor(city) {
  if (!galleryEditor) return;
  const galleryItems = city?.gallery?.length ? city.gallery : [{ src: '', alt: '' }];
  galleryEditor.innerHTML = galleryItems
    .map((item, index) => `
      <div class="gallery-row" style="display:grid;gap:10px;border:1px solid rgba(0,0,0,0.08);border-radius:16px;padding:16px;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;"><strong>Gallery ${index + 1}</strong><button type="button" class="btn-call remove-gallery" data-index="${index}" style="padding:8px 14px;">Remove</button></div>
        <input class="gallery-src" type="text" placeholder="Image URL" value="${item.src || ''}">
        <input class="gallery-alt" type="text" placeholder="Alt text" value="${item.alt || ''}">
      </div>
    `)
    .join('');
  attachRemoveButtons('.remove-gallery');
}

function renderTestimonialEditor(city) {
  if (!testimonialEditor) return;
  const testimonials = city?.testimonials?.length ? city.testimonials : [{ name: '', quote: '', location: '' }];
  testimonialEditor.innerHTML = testimonials
    .map((item, index) => `
      <div class="testimonial-row" style="display:grid;gap:10px;border:1px solid rgba(0,0,0,0.08);border-radius:16px;padding:16px;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;"><strong>Testimonial ${index + 1}</strong><button type="button" class="btn-call remove-testimonial" data-index="${index}" style="padding:8px 14px;">Remove</button></div>
        <input class="testimonial-name" type="text" placeholder="Name" value="${item.name || ''}">
        <textarea class="testimonial-quote admin-textarea" placeholder="Quote">${item.quote || ''}</textarea>
        <input class="testimonial-location" type="text" placeholder="Location" value="${item.location || ''}">
      </div>
    `)
    .join('');
  attachRemoveButtons('.remove-testimonial');
}

function attachRemoveButtons(selector) {
  Array.from(document.querySelectorAll(selector)).forEach((button) => {
    button.addEventListener('click', () => {
      const wrapper = button.closest('.faq-row, .gallery-row, .testimonial-row');
      if (wrapper) wrapper.remove();
    });
  });
}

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

function renderCityTable() {
  if (!cityTableBody) return;
  const filterText = citySearch?.value.trim().toLowerCase() || '';
  const stateFilter = cityStateFilter?.value || '';
  const filteredCities = cities.filter((city) => {
    const matchesText = [city.name, city.state, city.slug].some((value) => String(value || '').toLowerCase().includes(filterText));
    const matchesState = stateFilter ? city.state === stateFilter : true;
    return matchesText && matchesState;
  });

  cityTableBody.innerHTML = filteredCities
    .map((city) => {
      const status = city.status === 'draft' ? 'Draft' : 'Published';
      const updated = city.publishedAt ? new Date(city.publishedAt).toLocaleDateString() : 'Not published';
      return `
        <tr>
          <td>${city.name}</td>
          <td>${city.state}</td>
          <td>${city.slug}</td>
          <td>${status}</td>
          <td>${updated}</td>
          <td style="display:flex;flex-wrap:wrap;gap:6px;">
            <button type="button" class="btn-primary table-action" data-action="edit" data-slug="${city.slug}">Edit</button>
            <button type="button" class="btn-call table-action" data-action="preview" data-slug="${city.slug}">Preview</button>
            <button type="button" class="btn-primary table-action" data-action="publish" data-slug="${city.slug}">Publish</button>
            <button type="button" class="btn-call table-action" data-action="draft" data-slug="${city.slug}">Draft</button>
            <button type="button" class="btn-call table-action" data-action="duplicate" data-slug="${city.slug}">Duplicate</button>
            <button type="button" class="btn-call table-action" data-action="delete" data-slug="${city.slug}">Delete</button>
          </td>
        </tr>
      `;
    })
    .join('');

  Array.from(document.querySelectorAll('.table-action')).forEach((button) => {
    button.addEventListener('click', () => {
      const action = button.dataset.action;
      const slug = button.dataset.slug;
      if (action === 'edit') selectCity(slug);
      if (action === 'preview') window.open(`/cattle-feed-manufacturer/${slug}/`, '_blank');
      if (action === 'publish') changeCityStatus(slug, 'published');
      if (action === 'draft') changeCityStatus(slug, 'draft');
      if (action === 'duplicate') duplicateCity(slug);
      if (action === 'delete') deleteCity(slug);
    });
  });
}

async function changeCityStatus(slug, status) {
  const city = cities.find((item) => item.slug === slug);
  if (!city) return;
  const payload = { ...city, status };
  await saveCityData(slug, payload, true);
}

async function deleteCity(slug) {
  if (!window.confirm('Delete this city permanently?')) return;
  const response = await fetch(`/api/admin/cities/${slug}`, { method: 'DELETE' });
  const result = await response.json();
  if (result.ok) {
    setMessage('City deleted successfully.');
    await loadCities();
    showPanel('panel-cities');
  } else {
    setMessage(result.error || 'Could not delete city.', true);
  }
}

async function duplicateCity(slug) {
  const city = cities.find((item) => item.slug === slug);
  if (!city) return;
  const newSlug = `${city.slug}-copy`;
  const payload = { ...city, name: `${city.name} Copy`, slug: newSlug, status: 'draft', canonical: `/cattle-feed-manufacturer/${newSlug}/` };
  delete payload.id;
  const response = await fetch('/api/admin/cities', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  const result = await response.json();
  if (result.ok) {
    setMessage('City duplicated successfully.');
    await loadCities();
    selectCity(result.city.slug);
  } else {
    setMessage(result.error || 'Could not duplicate city.', true);
  }
}

async function loadCities() {
  const [citiesResponse, productsResponse] = await Promise.all([
    fetch('/api/admin/cities'),
    fetch('/api/admin/products')
  ]);

  const cityData = await citiesResponse.json();
  const productData = await productsResponse.json();
  if (cityData.ok) {
    cities = cityData.cities || [];
    if (cityStateFilter) {
      const states = Array.from(new Set(cities.map((city) => city.state).filter(Boolean))).sort();
      cityStateFilter.innerHTML = `<option value="">All States</option>${states.map((state) => `<option value="${state}">${state}</option>`).join('')}`;
    }
    renderCityTable();
    if (selectedCitySlug) {
      const city = cities.find((item) => item.slug === selectedCitySlug);
      if (city) selectCity(city.slug);
    }
  }

  if (productData.ok) {
    products = productData.products || [];
    renderProductCheckboxes(selectedCity);
  }
}

async function selectCity(slug) {
  const city = cities.find((item) => item.slug === slug);
  if (!city) {
    setMessage('City not found.', true);
    return;
  }
  selectedCity = city;
  selectedCitySlug = slug;
  showPanel('panel-editor');
  showEditorSection('editor-general');
  populateCityForm(city);
  setMessage(`Loaded ${city.name} for editing.`);
}

async function saveCityData(slug, payload, quiet = false) {
  const response = await fetch(`/api/admin/cities/${encodeURIComponent(slug)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  const result = await response.json();
  if (result.ok) {
    if (!quiet) setMessage('City saved successfully.');
    selectedCity = result.city;
    selectedCitySlug = result.city.slug;
    await loadCities();
    updateSelectedCityDisplay(result.city);
    return true;
  }
  setMessage(result.error || 'Could not save city.', true);
  return false;
}

async function handleSaveCity() {
  if (!selectedCity) {
    setMessage('Select a city first or create one from Add City.', true);
    return;
  }
  const payload = getCurrentCityData();
  await saveCityData(selectedCitySlug, payload);
}

async function handleCreateCity() {
  const payload = {
    name: addCityFields.name?.value.trim(),
    slug: addCityFields.slug?.value.trim(),
    state: addCityFields.state?.value.trim(),
    district: addCityFields.district?.value.trim(),
    pinCode: addCityFields.pinCode?.value.trim(),
    mapQuery: addCityFields.mapQuery?.value.trim(),
    longDescription: addCityFields.description?.value.trim(),
    status: addCityFields.status?.value || 'draft'
  };
  if (!payload.name || !payload.slug || !payload.state) {
    setMessage('City name, slug, and state are required.', true);
    return;
  }

  const response = await fetch('/api/admin/cities', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  const result = await response.json();
  if (result.ok) {
    setMessage('City created successfully.');
    addCityFields.name.value = '';
    addCityFields.slug.value = '';
    addCityFields.state.value = '';
    addCityFields.district.value = '';
    addCityFields.pinCode.value = '';
    addCityFields.mapQuery.value = '';
    addCityFields.description.value = '';
    await loadCities();
    selectCity(result.city.slug);
    showPanel('panel-editor');
  } else {
    setMessage(result.error || 'Could not create city.', true);
  }
}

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

function addDynamicRow(editorId, rowHtml) {
  const editor = document.getElementById(editorId);
  if (!editor) return;
  editor.insertAdjacentHTML('beforeend', rowHtml);
}

function addFaqRow() {
  if (!faqEditor) return;
  faqEditor.insertAdjacentHTML('beforeend', `
    <div class="faq-row" style="display:grid;gap:10px;border:1px solid rgba(0,0,0,0.08);border-radius:16px;padding:16px;">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;"><strong>FAQ</strong><button type="button" class="btn-call remove-faq" style="padding:8px 14px;">Remove</button></div>
      <input class="faq-question" type="text" placeholder="Question">
      <textarea class="faq-answer admin-textarea" placeholder="Answer"></textarea>
    </div>
  `);
  attachRemoveButtons('.remove-faq');
}

function addGalleryRow() {
  if (!galleryEditor) return;
  galleryEditor.insertAdjacentHTML('beforeend', `
    <div class="gallery-row" style="display:grid;gap:10px;border:1px solid rgba(0,0,0,0.08);border-radius:16px;padding:16px;">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;"><strong>Gallery</strong><button type="button" class="btn-call remove-gallery" style="padding:8px 14px;">Remove</button></div>
      <input class="gallery-src" type="text" placeholder="Image URL">
      <input class="gallery-alt" type="text" placeholder="Alt text">
    </div>
  `);
  attachRemoveButtons('.remove-gallery');
}

function addTestimonialRow() {
  if (!testimonialEditor) return;
  testimonialEditor.insertAdjacentHTML('beforeend', `
    <div class="testimonial-row" style="display:grid;gap:10px;border:1px solid rgba(0,0,0,0.08);border-radius:16px;padding:16px;">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;"><strong>Testimonial</strong><button type="button" class="btn-call remove-testimonial" style="padding:8px 14px;">Remove</button></div>
      <input class="testimonial-name" type="text" placeholder="Name">
      <textarea class="testimonial-quote admin-textarea" placeholder="Quote"></textarea>
      <input class="testimonial-location" type="text" placeholder="Location">
    </div>
  `);
  attachRemoveButtons('.remove-testimonial');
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

  if (citySearch) {
    citySearch.addEventListener('input', renderCityTable);
  }
  if (cityStateFilter) {
    cityStateFilter.addEventListener('change', renderCityTable);
  }
  if (createCityButton) {
    createCityButton.addEventListener('click', handleCreateCity);
  }
  if (saveCityButton) {
    saveCityButton.addEventListener('click', handleSaveCity);
  }
  if (changePasswordButton) {
    changePasswordButton.addEventListener('click', handleChangePassword);
  }
  if (previewCityButton) {
    previewCityButton.addEventListener('click', () => {
      if (!selectedCity) {
        setMessage('Select a city to preview.', true);
        return;
      }
      window.open(`/cattle-feed-manufacturer/${selectedCity.slug}/`, '_blank');
    });
  }
  if (openSelectedCityButton) {
    openSelectedCityButton.addEventListener('click', () => {
      if (!selectedCity) {
        setMessage('Select a city to preview.', true);
        return;
      }
      window.open(`/cattle-feed-manufacturer/${selectedCity.slug}/`, '_blank');
    });
  }
  if (addFaqButton) {
    addFaqButton.addEventListener('click', addFaqRow);
  }
  if (addGalleryButton) {
    addGalleryButton.addEventListener('click', addGalleryRow);
  }
  if (addTestimonialButton) {
    addTestimonialButton.addEventListener('click', addTestimonialRow);
  }

  if (window.location.pathname.includes('/admin/dashboard')) {
    await loadCities();
  }
}

init();
