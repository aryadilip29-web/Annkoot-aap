(function () {
  const $ = (id) => document.getElementById(id);
  const els = {
    panelPages: $('panel-pages'),
    panelEditor: $('panel-page-editor'),
    tableBody: document.querySelector('#pagesTable tbody'),
    summary: $('pagesSummaryCards'),
    search: $('pageSearch'),
    statusFilter: $('pageStatusFilter'),
    sort: $('pageSort'),
    bulk: $('pageBulkAction'),
    bulkApply: $('applyPageBulkButton'),
    selectAll: $('selectAllPages'),
    pagination: $('pagesPagination'),
    newBtn: $('newCustomPageButton'),
    saveBtn: $('saveCustomPageButton'),
    previewBtn: $('previewCustomPageButton'),
    saveState: $('pageSaveState'),
    editorMode: $('pageEditorMode'),
    editorTitle: $('pageEditorTitle'),
    title: $('customPageTitle'),
    path: $('customPagePath'),
    status: $('customPageStatus'),
    author: $('customPageAuthor'),
    publishDate: $('customPagePublishDate'),
    featured: $('customPageFeatured'),
    excerpt: $('customPageExcerpt'),
    heroEnabled: $('pageHeroEnabled'),
    heroType: $('pageHeroType'),
    heroSlides: $('pageHeroSlides'),
    addHeroSlide: $('addHeroSlideButton'),
    sections: $('pageSections'),
    relatedEnabled: $('relatedEnabled'),
    relatedProducts: $('relatedProducts'),
    relatedPages: $('relatedPages'),
    seoTitle: $('seoTitle'),
    focusKeyword: $('focusKeyword'),
    focusKeywordsChips: $('focusKeywordsChips'),
    secondaryKeywords: $('secondaryKeywords'),
    canonicalUrl: $('canonicalUrl'),
    robotsIndex: $('robotsIndex'),
    robotsFollow: $('robotsFollow'),
    ogTitle: $('ogTitle'),
    seoAnalysisPanel: $('seoAnalysisPanel'),
    ogDescription: $('ogDescription'),
    ogImage: $('ogImage'),
    twitterTitle: $('twitterTitle'),
    twitterDescription: $('twitterDescription'),
    twitterImage: $('twitterImage'),
    metaDescription: $('metaDescription'),
    googleTitle: $('googlePreviewTitle'),
    googleUrl: $('googlePreviewUrl'),
    googleDesc: $('googlePreviewDesc'),
    seoAudit: $('seoAuditPanel'),
    schemaWebPage: $('schemaWebPage'),
    schemaArticle: $('schemaArticle'),
    schemaBreadcrumb: $('schemaBreadcrumb'),
    schemaFaqPage: $('schemaFaqPage'),
    schemaOrganization: $('schemaOrganization'),
    schemaLocalBusiness: $('schemaLocalBusiness'),
    customJsonLd: $('customJsonLd')
  };

  if (!els.panelPages || !els.panelEditor) return;

  let pages = [];
  let products = [];
  let currentPage = null;
  let pageIndex = 1;
  const perPage = 10;
  let autosaveTimer = null;
  let dirty = false;
  const codeEditors = new Map();
  const cssEditors = new Map();

  function uid(prefix) {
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

  function setAdminMessage(message, isError) {
    const node = $('adminMessage');
    if (!node) return;
    node.textContent = message || '';
    node.style.color = isError ? '#dc2626' : 'var(--green-700)';
  }

  function setSaveState(message, isError) {
    if (!els.saveState) return;
    els.saveState.textContent = message;
    els.saveState.style.color = isError ? '#dc2626' : 'var(--gray-600)';
  }

  function slugify(value) {
    return String(value || '')
      .trim().toLowerCase()
      .replace(/&/g, ' and ')
      .replace(/[^a-z0-9/ -]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .replace(/\/+/g, '/')
      .replace(/^[-/]+|[-/]+$/g, '');
  }

  function normalizePath(value) {
    let path = String(value || '').trim();
    if (!path) return '';
    path = path.replace(/^https?:\/\/[^/]+/i, '').split('?')[0].split('#')[0];
    path = path.replace(/\\/g, '/').replace(/\/+/g, '/');
    if (!path.startsWith('/')) path = `/${path}`;
    return path.replace(/\/+$/g, '') || '/';
  }

  function showPanel(id) {
    document.querySelectorAll('.admin-panel-section').forEach((panel) => panel.classList.toggle('active', panel.id === id));
  }

  function defaultSlide() {
    return {
      id: uid('slide'),
      enabled: true,
      desktopImage: '/images/Annkoot-All-Products.webp',
      mobileImage: '',
      imageAlt: 'Annkoot Pashu Aahar',
      badgeText: "India's Largest Cattle Feed Manufacturer",
      heading: 'Annkoot Pashu Aahar',
      highlight: '',
      description: 'Premium quality cattle feed for healthier animals and better milk productivity.',
      primaryText: 'View Products',
      primaryUrl: '/products',
      secondaryText: 'Apply For Dealership',
      secondaryUrl: '#contact',
      textAlign: 'left',
      overlayColor: '#166534',
      overlayOpacity: 0.25
    };
  }

  function defaultSection(type) {
    const base = {
      id: uid('section'),
      type,
      name: type === 'richText' ? 'Content Section' : type,
      enabled: true,
      heading: '',
      subheading: '',
      headingAlignment: 'center',
      settings: {
        backgroundColor: '',
        textColor: '',
        containerWidth: 'normal',
        layout: 'boxed',
        topPadding: 60,
        bottomPadding: 60,
        cssClass: '',
        sectionId: '',
        customCss: ''
      }
    };
    if (type === 'richText') return { ...base, content: '<p>Write your SEO content here.</p>' };
    if (type === 'imageText') return { ...base, layout: 'imageLeft', image: '/images/multi-grain-chokar.webp', mobileImage: '', altText: '', content: '<p>Add image and text content.</p>', buttonText: 'Know More', buttonUrl: '/products', background: '' };
    if (type === 'cta') return { ...base, heading: 'Ready to grow with Annkoot?', description: '<p>Contact our team for product or dealership information.</p>', primaryText: 'Call Now', primaryUrl: 'tel:18001239233', secondaryText: 'Apply For Dealership', secondaryUrl: '#contact', phoneNumber: '1800 123 9233', whatsappNumber: '919795988988', backgroundImage: '', backgroundColor: '#166534' };
    if (type === 'faq') return { ...base, heading: 'Frequently Asked Questions', faqs: [{ id: uid('faq'), question: '', answer: '<p></p>' }] };
    if (type === 'form') return { ...base, heading: 'Contact Annkoot', formType: 'dealership' };
    if (type === 'code') return { ...base, type: 'code', name: 'Raw HTML/CSS Code Section', code: '<style>\n  /* Paste HTML and CSS here */\n</style>\n<section>\n  <h2>Custom Code Section</h2>\n  <p>Use the code editor to paste your full HTML/CSS content.</p>\n</section>' };
    return base;
  }

  function newPageData() {
    return {
      title: '',
      customPath: '',
      excerpt: '',
      status: 'draft',
      author: 'Admin',
      publishDate: '',
      featured: false,
      hero: { enabled: true, type: 'slider', slides: [defaultSlide()] },
      sections: [defaultSection('richText')],
      seo: { robotsIndex: 'index', robotsFollow: 'follow', focusKeywords: [] },
      schema: { webPage: true, breadcrumb: true, faqPage: true, organization: true },
      relatedContent: { enabled: true, products: [], cities: [], blogs: [], pages: [] }
    };
  }

  async function api(url, options = {}) {
    const response = await fetch(url, {
      ...options,
      headers: { 'Content-Type': 'application/json', ...(options.headers || {}) }
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || data.ok === false) throw new Error(data.error || 'Request failed.');
    return data;
  }

  async function loadAll() {
    try {
      const [pageData, productData] = await Promise.all([
        api('/api/admin/pages'),
        api('/api/admin/products')
      ]);
      pages = pageData.pages || [];
      products = productData.products || [];
      renderSummary(pageData.stats || {});
      renderTable();
      renderRelatedSelectors();
    } catch (error) {
      setAdminMessage(error.message || 'Unable to load pages.', true);
    }
  }

  function renderSummary(stats) {
    if (!els.summary) return;
    const cards = [
      ['Total Pages', stats.total || 0],
      ['Published Pages', stats.published || 0],
      ['Draft Pages', stats.draft || 0],
      ['Scheduled Pages', stats.scheduled || 0],
      ['Featured Pages', stats.featured || 0],
      ['Trash', stats.trash || 0]
    ];
    els.summary.innerHTML = cards.map(([label, value]) => `<div class="pages-summary-card"><strong>${value}</strong><span>${label}</span></div>`).join('');
  }

  function getFilteredPages() {
    const q = String(els.search?.value || '').toLowerCase().trim();
    const status = els.statusFilter?.value || '';
    const sort = els.sort?.value || 'updated-desc';
    const list = pages.filter((page) => {
      const haystack = `${page.title || ''} ${page.customPath || ''}`.toLowerCase();
      return (!q || haystack.includes(q)) && (!status || page.status === status);
    });
    list.sort((a, b) => {
      if (sort === 'updated-asc') return String(a.updatedAt || '').localeCompare(String(b.updatedAt || ''));
      if (sort === 'title-asc') return String(a.title || '').localeCompare(String(b.title || ''));
      if (sort === 'score-desc') return (b.seoScore?.score || 0) - (a.seoScore?.score || 0);
      return String(b.updatedAt || '').localeCompare(String(a.updatedAt || ''));
    });
    return list;
  }

  function renderTable() {
    if (!els.tableBody) return;
    const filtered = getFilteredPages();
    const totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
    pageIndex = Math.min(pageIndex, totalPages);
    const rows = filtered.slice((pageIndex - 1) * perPage, pageIndex * perPage);
    els.tableBody.innerHTML = rows.length ? rows.map((page) => {
      const status = escapeHtml(page.status || 'draft');
      return `<tr>
        <td><input type="checkbox" class="page-row-check" value="${escapeHtml(page.id)}"></td>
        <td><strong>${escapeHtml(page.title || 'Untitled')}</strong>${page.featured ? '<br><span class="badge">Featured</span>' : ''}</td>
        <td><a href="${escapeHtml(page.customPath)}" target="_blank" rel="noopener noreferrer">${escapeHtml(page.customPath)}</a></td>
        <td><span class="status-pill status-${status}">${status}</span></td>
        <td>${formatDate(page.createdAt)}</td>
        <td>${formatDate(page.updatedAt)}</td>
        <td>${page.seoScore?.score || 0}/100</td>
        <td>
          <div style="display:flex;flex-wrap:wrap;gap:6px;">
            <button type="button" class="btn-call page-action" data-action="preview" data-id="${escapeHtml(page.id)}">Preview</button>
            <button type="button" class="btn-primary page-action" data-action="edit" data-id="${escapeHtml(page.id)}">Edit</button>
            <button type="button" class="btn-call page-action" data-action="duplicate" data-id="${escapeHtml(page.id)}">Duplicate</button>
            ${page.status === 'published' ? `<button type="button" class="btn-call page-action" data-action="unpublish" data-id="${escapeHtml(page.id)}">Unpublish</button>` : `<button type="button" class="btn-call page-action" data-action="publish" data-id="${escapeHtml(page.id)}">Publish</button>`}
            ${page.status === 'trash' ? `<button type="button" class="btn-call page-action" data-action="restore" data-id="${escapeHtml(page.id)}">Restore</button><button type="button" class="btn-call page-action" data-action="delete" data-id="${escapeHtml(page.id)}">Permanent Delete</button>` : `<button type="button" class="btn-call page-action" data-action="trash" data-id="${escapeHtml(page.id)}">Move to Trash</button>`}
          </div>
        </td>
      </tr>`;
    }).join('') : '<tr><td colspan="8">No custom pages found.</td></tr>';
    renderPagination(totalPages);
  }

  function renderPagination(totalPages) {
    if (!els.pagination) return;
    els.pagination.innerHTML = Array.from({ length: totalPages }, (_, i) => `<button type="button" class="${i + 1 === pageIndex ? 'active' : ''}" data-page="${i + 1}">${i + 1}</button>`).join('');
    els.pagination.querySelectorAll('button').forEach((button) => {
      button.addEventListener('click', () => {
        pageIndex = Number(button.dataset.page) || 1;
        renderTable();
      });
    });
  }

  function formatDate(value) {
    if (!value) return '—';
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? '—' : date.toLocaleDateString();
  }

  async function handleTableAction(action, id) {
    try {
      if (action === 'edit') return loadPageForEdit(id);
      if (action === 'preview') return window.open(`/admin/pages/preview/${encodeURIComponent(id)}`, '_blank');
      if (action === 'duplicate') {
        const data = await api(`/api/admin/pages/${encodeURIComponent(id)}/duplicate`, { method: 'POST', body: '{}' });
        setAdminMessage('Page duplicated successfully.');
        await loadAll();
        return loadPageForEdit(data.page.id);
      }
      if (action === 'delete') {
        if (!window.confirm('Permanently delete this page? This cannot be undone.')) return;
        await api(`/api/admin/pages/${encodeURIComponent(id)}`, { method: 'DELETE' });
      } else {
        await api(`/api/admin/pages/${encodeURIComponent(id)}/${action}`, { method: 'POST', body: '{}' });
      }
      setAdminMessage('Page action completed.');
      await loadAll();
    } catch (error) {
      setAdminMessage(error.message, true);
    }
  }

  async function applyBulk() {
    const action = els.bulk?.value || '';
    const ids = Array.from(document.querySelectorAll('.page-row-check:checked')).map((input) => input.value);
    if (!action || !ids.length) {
      setAdminMessage('Choose a bulk action and at least one page.', true);
      return;
    }
    try {
      await api('/api/admin/pages/bulk', { method: 'POST', body: JSON.stringify({ action, ids }) });
      setAdminMessage('Bulk action completed.');
      await loadAll();
    } catch (error) {
      setAdminMessage(error.message, true);
    }
  }

  async function loadPageForEdit(id) {
    try {
      const data = await api(`/api/admin/pages/${encodeURIComponent(id)}`);
      currentPage = data.page;
      populateEditor(currentPage);
      showPanel('panel-page-editor');
      setDirty(false);
    } catch (error) {
      setAdminMessage(error.message, true);
    }
  }

  function startNewPage() {
    currentPage = newPageData();
    populateEditor(currentPage);
    showPanel('panel-page-editor');
    setDirty(false);
  }

  function populateEditor(page) {
    els.editorMode.textContent = page.id ? 'Edit Page' : 'Add New Page';
    els.editorTitle.textContent = page.title || 'Custom Page Editor';
    els.title.value = page.title || '';
    els.path.value = page.customPath || '';
    els.status.value = page.status || 'draft';
    els.author.value = page.author || 'Admin';
    els.publishDate.value = page.publishDate || '';
    els.featured.checked = Boolean(page.featured);
    els.excerpt.value = page.excerpt || '';
    els.heroEnabled.checked = page.hero?.enabled !== false;
    els.heroType.value = page.hero?.type || 'slider';
    renderHeroSlides(page.hero?.slides?.length ? page.hero.slides : [defaultSlide()]);
    renderSections(page.sections?.length ? page.sections : [defaultSection('richText')]);
    populateSeo(page.seo || {});
    populateSchema(page.schema || {});
    renderRelatedSelectors(page.relatedContent || {});
    showPageTab('page-tab-basic');
    updateSeoPreview();
  }

  function renderHeroSlides(slides) {
    els.heroSlides.innerHTML = slides.map((slide, index) => heroSlideCard(slide, index)).join('');
    Array.from(els.heroSlides.querySelectorAll('.hero-slide-card')).forEach((card, index) => {
      card.querySelector('.hero-align').value = slides[index].textAlign || 'left';
    });
    wireBuilderList(els.heroSlides, '.hero-slide-card');
  }

  function heroSlideCard(slide, index) {
    return `<div class="builder-card hero-slide-card" draggable="true" data-id="${escapeHtml(slide.id || uid('slide'))}">
      <div class="builder-card-header">
        <span class="builder-card-title">Hero Slide ${index + 1}: ${escapeHtml(slide.heading || 'Untitled')}</span>
        <div class="builder-card-actions">
          <button type="button" data-card-action="collapse">Collapse</button>
          <button type="button" data-card-action="up">Move Up</button>
          <button type="button" data-card-action="down">Move Down</button>
          <button type="button" data-card-action="duplicate-hero">Duplicate</button>
          <button type="button" data-card-action="delete">Delete</button>
        </div>
      </div>
      <div class="builder-card-body">
        <label class="admin-check"><input type="checkbox" class="hero-enabled" ${slide.enabled !== false ? 'checked' : ''}> Enable Slide</label>
        <div class="builder-grid">
          <div class="image-uploader-field"><input class="hero-desktop" type="text" placeholder="Desktop Image" value="${escapeHtml(slide.desktopImage || '')}"><button type="button" class="btn-call upload-image-button" data-target="hero-desktop">Upload</button></div>
          <div class="image-uploader-field"><input class="hero-mobile" type="text" placeholder="Mobile Image" value="${escapeHtml(slide.mobileImage || '')}"><button type="button" class="btn-call upload-image-button" data-target="hero-mobile">Upload</button></div>
          <input class="hero-alt" type="text" placeholder="Image Alt Text" value="${escapeHtml(slide.imageAlt || '')}">
          <input class="hero-badge" type="text" placeholder="Small Badge Text" value="${escapeHtml(slide.badgeText || '')}">
          <input class="hero-heading" type="text" placeholder="Main Heading" value="${escapeHtml(slide.heading || '')}">
          <input class="hero-highlight" type="text" placeholder="Highlighted Heading Text" value="${escapeHtml(slide.highlight || '')}">
          <input class="hero-primary-text" type="text" placeholder="Primary Button Text" value="${escapeHtml(slide.primaryText || '')}">
          <input class="hero-primary-url" type="text" placeholder="Primary Button URL" value="${escapeHtml(slide.primaryUrl || '')}">
          <input class="hero-secondary-text" type="text" placeholder="Secondary Button Text" value="${escapeHtml(slide.secondaryText || '')}">
          <input class="hero-secondary-url" type="text" placeholder="Secondary Button URL" value="${escapeHtml(slide.secondaryUrl || '')}">
          <select class="hero-align"><option value="left">Left</option><option value="center">Center</option><option value="right">Right</option></select>
          <input class="hero-overlay-color" type="text" placeholder="Overlay Color" value="${escapeHtml(slide.overlayColor || '')}">
          <input class="hero-overlay-opacity" type="text" placeholder="Overlay Opacity 0-0.9" value="${escapeHtml(slide.overlayOpacity ?? 0.25)}">
        </div>
        <textarea class="hero-description admin-textarea" placeholder="Description">${escapeHtml(slide.description || '')}</textarea>
      </div>
    </div>`;
  }

  function renderSections(sections) {
    els.sections.innerHTML = sections.map((section, index) => sectionCard(section, index)).join('');
    Array.from(els.sections.querySelectorAll('.section-card')).forEach((card, index) => {
      const section = sections[index] || {};
      const settings = section.settings || {};
      if (card.querySelector('.section-heading-align')) card.querySelector('.section-heading-align').value = section.headingAlignment || 'center';
      if (card.querySelector('.section-width')) card.querySelector('.section-width').value = settings.containerWidth || 'normal';
      if (card.querySelector('.section-layout')) card.querySelector('.section-layout').value = settings.layout || 'boxed';
      if (section.type === 'imageText' && card.querySelector('.image-layout')) card.querySelector('.image-layout').value = section.layout || 'imageLeft';
      if (section.type === 'form' && card.querySelector('.form-type')) card.querySelector('.form-type').value = section.formType || 'none';
    });
    els.sections.querySelectorAll('.rich-editor').forEach(initRichEditor);
    wireBuilderList(els.sections, '.section-card');
    wireFaqButtons();
    initCodeEditors();
    initCssEditors();
    wireCodePreviewButtons();
    // Wire up "Add Section Above" and "Add Section Below" buttons
    wireSectionInsertButtons();
  }

  function sectionCard(section, index) {
    const title = `${section.type}: ${section.name || section.heading || `Section ${index + 1}`}`;
    return `<div class="builder-card section-card" draggable="true" data-id="${escapeHtml(section.id || uid('section'))}" data-type="${escapeHtml(section.type || 'richText')}">
      <div class="builder-card-header">
        <span class="builder-card-title">${escapeHtml(title)}</span>
        <div class="builder-card-actions">
          <button type="button" data-card-action="collapse">Collapse</button>
          <button type="button" data-card-action="up">Move Up</button>
          <button type="button" data-card-action="down">Move Down</button>
          <button type="button" data-card-action="duplicate-section">Duplicate</button>
          <button type="button" data-card-action="delete">Delete</button>
        </div>
      </div>
      <div class="builder-card-body">
        ${sectionCommonFields(section)}
        ${sectionSpecificFields(section)}
        <div class="section-insert-actions" style="margin-top: 16px; padding-top: 16px; border-top: 1px solid #e5e7eb; display: flex; gap: 8px; justify-content: center;">
          <button type="button" class="btn-call add-section-above" style="font-size: 13px;">⬆️ Add Section Above</button>
          <button type="button" class="btn-call add-section-below" style="font-size: 13px;">⬇️ Add Section Below</button>
        </div>
      </div>
    </div>`;
  }

  function sectionCommonFields(section) {
    const s = section.settings || {};
    return `<label class="admin-check"><input type="checkbox" class="section-enabled" ${section.enabled !== false ? 'checked' : ''}> Enable Section</label>
      <div class="builder-grid">
        <input class="section-name" type="text" placeholder="Section Name for Admin" value="${escapeHtml(section.name || '')}">
        <input class="section-heading" type="text" placeholder="Optional Heading" value="${escapeHtml(section.heading || '')}">
        <input class="section-subheading" type="text" placeholder="Optional Subheading" value="${escapeHtml(section.subheading || '')}">
        <select class="section-heading-align"><option value="center">Center</option><option value="left">Left</option><option value="right">Right</option></select>
        <input class="section-bg" type="text" placeholder="Section Background Color" value="${escapeHtml(s.backgroundColor || '')}">
        <input class="section-color" type="text" placeholder="Text Color" value="${escapeHtml(s.textColor || '')}">
        <select class="section-width"><option value="normal">Normal Width</option><option value="narrow">Narrow</option><option value="wide">Wide</option></select>
        <select class="section-layout"><option value="boxed">Boxed</option><option value="full">Full Width</option></select>
        <input class="section-pad-top" type="text" placeholder="Top Padding" value="${escapeHtml(s.topPadding ?? 60)}">
        <input class="section-pad-bottom" type="text" placeholder="Bottom Padding" value="${escapeHtml(s.bottomPadding ?? 60)}">
        <input class="section-class" type="text" placeholder="CSS Class" value="${escapeHtml(s.cssClass || '')}">
        <input class="section-dom-id" type="text" placeholder="Section ID" value="${escapeHtml(s.sectionId || '')}">
      </div>
      <label class="field-help" style="margin-top:12px;">Custom section CSS — automatically scoped to <code>#${escapeHtml(/^section-/.test(section.id || '') ? (section.id || '') : `section-${section.id || ''}`)}</code>. Write plain selectors like <code>h2 { color: red; }</code>.</label>
      <textarea class="section-custom-css admin-textarea" data-section-id="${escapeHtml(section.id || '')}" placeholder="/* Example */&#10;h2 { color: #166534; }&#10;.btn { background: #000; }">${escapeHtml(s.customCss || '')}</textarea>`;
  }

  function sectionSpecificFields(section) {
    if (section.type === 'imageText') {
      return `<div class="builder-grid">
        <select class="image-layout"><option value="imageLeft">Image Left + Content Right</option><option value="contentLeft">Content Left + Image Right</option></select>
        <div class="image-uploader-field"><input class="image-src" type="text" placeholder="Image" value="${escapeHtml(section.image || '')}"><button type="button" class="btn-call upload-image-button" data-target="image-src">Upload</button></div>
        <div class="image-uploader-field"><input class="image-mobile" type="text" placeholder="Mobile Image" value="${escapeHtml(section.mobileImage || '')}"><button type="button" class="btn-call upload-image-button" data-target="image-mobile">Upload</button></div>
        <input class="image-alt" type="text" placeholder="Alt Text" value="${escapeHtml(section.altText || '')}">
        <input class="image-button-text" type="text" placeholder="Button Text" value="${escapeHtml(section.buttonText || '')}">
        <input class="image-button-url" type="text" placeholder="Button URL" value="${escapeHtml(section.buttonUrl || '')}">
        <div class="image-uploader-field"><input class="image-background" type="text" placeholder="Background" value="${escapeHtml(section.background || '')}"><button type="button" class="btn-call upload-image-button" data-target="image-background">Upload</button></div>
      </div>${richEditorHtml(section.content || '<p></p>', 'image-content')}`;
    }
    if (section.type === 'code') {
      return `<div class="code-editor-toolbar">
        <span class="code-section-note">Use raw HTML/CSS here. Scripts are blocked in preview for safety.</span>
        <button type="button" class="btn-call preview-code-section">Preview Code</button>
      </div>
      <textarea class="code-section-editor admin-textarea" data-section-id="${escapeHtml(section.id)}" placeholder="Paste raw HTML and CSS here">${escapeHtml(section.code || '')}</textarea>
      <div class="code-preview-frame"><iframe class="code-preview-iframe" sandbox=""></iframe></div>`;
    }
    if (section.type === 'cta') {
      return `<div class="builder-grid">
        <input class="cta-primary-text" type="text" placeholder="Primary Button" value="${escapeHtml(section.primaryText || '')}">
        <input class="cta-primary-url" type="text" placeholder="Primary URL" value="${escapeHtml(section.primaryUrl || '')}">
        <input class="cta-secondary-text" type="text" placeholder="Secondary Button" value="${escapeHtml(section.secondaryText || '')}">
        <input class="cta-secondary-url" type="text" placeholder="Secondary URL" value="${escapeHtml(section.secondaryUrl || '')}">
        <input class="cta-phone" type="text" placeholder="Phone Number" value="${escapeHtml(section.phoneNumber || '')}">
        <input class="cta-whatsapp" type="text" placeholder="WhatsApp Number" value="${escapeHtml(section.whatsappNumber || '')}">
        <div class="image-uploader-field"><input class="cta-bg-image" type="text" placeholder="Background Image" value="${escapeHtml(section.backgroundImage || '')}"><button type="button" class="btn-call upload-image-button" data-target="cta-bg-image">Upload</button></div>
        <input class="cta-bg-color" type="text" placeholder="Background Color" value="${escapeHtml(section.backgroundColor || '')}">
      </div>${richEditorHtml(section.description || '<p></p>', 'cta-description')}`;
    }
    if (section.type === 'faq') {
      const faqs = section.faqs?.length ? section.faqs : [{ id: uid('faq'), question: '', answer: '<p></p>' }];
      return `<div class="faq-mini-list">${faqs.map(faqRow).join('')}</div><button type="button" class="btn-call add-section-faq">Add FAQ</button>`;
    }
    if (section.type === 'form') {
      return `<select class="form-type"><option value="none">No Form</option><option value="contact">Contact Form</option><option value="dealership">Dealership Form</option><option value="lead">Existing Lead Form</option></select>`;
    }
    return richEditorHtml(section.content || '<p></p>', 'section-content');
  }

  function richEditorHtml(content, className) {
    return `<div class="rich-editor ${className}">
      <div class="rich-toolbar">
        <select data-rich-block><option value="p">Paragraph</option><option value="h2">H2</option><option value="h3">H3</option><option value="h4">H4</option><option value="h5">H5</option></select>
        <button type="button" data-rich="bold">Bold</button><button type="button" data-rich="italic">Italic</button><button type="button" data-rich="underline">Underline</button>
        <input type="color" data-rich-color title="Text Color"><input type="color" data-rich-bg title="Background Color">
        <button type="button" data-rich="insertOrderedList">OL</button><button type="button" data-rich="insertUnorderedList">UL</button>
        <button type="button" data-rich-link>Link</button><button type="button" data-rich-image>Image</button><button type="button" data-rich-table>Table</button>
        <button type="button" data-rich="formatBlock" data-value="blockquote">Quote</button><button type="button" data-rich-hr>HR</button><button type="button" data-rich-button>Button</button>
        <button type="button" data-rich="justifyLeft">Left</button><button type="button" data-rich="justifyCenter">Center</button><button type="button" data-rich="justifyRight">Right</button>
        <button type="button" data-rich="undo">Undo</button><button type="button" data-rich="redo">Redo</button><button type="button" data-rich-source>Source</button>
      </div>
      <div class="rich-editor-area" contenteditable="true">${content || ''}</div>
      <textarea class="rich-source admin-textarea"></textarea>
    </div>`;
  }

  function faqRow(faq) {
    return `<div class="faq-row-mini" data-id="${escapeHtml(faq.id || uid('faq'))}">
      <div class="builder-grid">
        <input class="faq-q" type="text" placeholder="Question" value="${escapeHtml(faq.question || '')}">
        <button type="button" class="btn-call remove-section-faq">Delete FAQ</button>
      </div>
      ${richEditorHtml(faq.answer || '<p></p>', 'faq-answer')}
    </div>`;
  }

  function initRichEditor(editor) {
    const area = editor.querySelector('.rich-editor-area');
    const source = editor.querySelector('.rich-source');
    const syncFromSource = () => {
      if (editor.classList.contains('source-mode')) area.innerHTML = source.value;
    };
    editor.querySelectorAll('[data-rich]').forEach((button) => {
      button.addEventListener('click', () => {
        syncFromSource();
        document.execCommand(button.dataset.rich, false, button.dataset.value || null);
        area.focus();
        markDirty();
      });
    });
    editor.querySelector('[data-rich-block]')?.addEventListener('change', (event) => {
      syncFromSource();
      document.execCommand('formatBlock', false, event.target.value);
      area.focus();
      markDirty();
    });
    editor.querySelector('[data-rich-color]')?.addEventListener('input', (event) => {
      syncFromSource();
      document.execCommand('foreColor', false, event.target.value);
      markDirty();
    });
    editor.querySelector('[data-rich-bg]')?.addEventListener('input', (event) => {
      syncFromSource();
      document.execCommand('hiliteColor', false, event.target.value);
      markDirty();
    });
    editor.querySelector('[data-rich-link]')?.addEventListener('click', () => {
      const href = window.prompt('Enter internal or external URL');
      if (href) document.execCommand('createLink', false, href);
      markDirty();
    });
    editor.querySelector('[data-rich-image]')?.addEventListener('click', () => {
      const src = window.prompt('Enter image URL');
      const alt = window.prompt('Alt text') || '';
      if (src) document.execCommand('insertHTML', false, `<img src="${escapeHtml(src)}" alt="${escapeHtml(alt)}" loading="lazy">`);
      markDirty();
    });
    editor.querySelector('[data-rich-table]')?.addEventListener('click', () => {
      document.execCommand('insertHTML', false, '<table><tbody><tr><th>Heading</th><th>Heading</th></tr><tr><td>Content</td><td>Content</td></tr></tbody></table>');
      markDirty();
    });
    editor.querySelector('[data-rich-hr]')?.addEventListener('click', () => {
      document.execCommand('insertHorizontalRule');
      markDirty();
    });
    editor.querySelector('[data-rich-button]')?.addEventListener('click', () => {
      const text = window.prompt('Button text') || 'Learn More';
      const href = window.prompt('Button URL') || '#contact';
      document.execCommand('insertHTML', false, `<p><a class="btn-primary" href="${escapeHtml(href)}">${escapeHtml(text)}</a></p>`);
      markDirty();
    });
    editor.querySelector('[data-rich-source]')?.addEventListener('click', () => {
      if (editor.classList.contains('source-mode')) {
        area.innerHTML = source.value;
        editor.classList.remove('source-mode');
      } else {
        source.value = area.innerHTML;
        editor.classList.add('source-mode');
      }
      markDirty();
    });
    area.addEventListener('input', markDirty);
    source.addEventListener('input', markDirty);
  }

  function getRichHtml(root, selector) {
    const editor = root.querySelector(selector);
    if (!editor) return '';
    if (editor.classList.contains('source-mode')) return editor.querySelector('.rich-source')?.value || '';
    return editor.querySelector('.rich-editor-area')?.innerHTML || '';
  }

  function wireBuilderList(container, itemSelector) {
    container.querySelectorAll('.builder-card-actions button').forEach((button) => {
      button.addEventListener('click', () => {
        const card = button.closest('.builder-card');
        const action = button.dataset.cardAction;
        if (!card) return;
        if (action === 'collapse') card.classList.toggle('collapsed');
        if (action === 'delete' && window.confirm('Delete this item?')) card.remove();
        if (action === 'up' && card.previousElementSibling) container.insertBefore(card, card.previousElementSibling);
        if (action === 'down' && card.nextElementSibling) container.insertBefore(card.nextElementSibling, card);
        if (action === 'duplicate-hero') duplicateHeroCard(card);
        if (action === 'duplicate-section') duplicateSectionCard(card);
        markDirty();
      });
    });
    let dragged = null;
    container.querySelectorAll(itemSelector).forEach((card) => {
      card.addEventListener('dragstart', () => { dragged = card; });
      card.addEventListener('dragover', (event) => event.preventDefault());
      card.addEventListener('drop', (event) => {
        event.preventDefault();
        if (dragged && dragged !== card) container.insertBefore(dragged, card.nextElementSibling);
        markDirty();
      });
    });
    container.querySelectorAll('input, textarea, select').forEach((input) => {
      input.addEventListener('input', markDirty);
      input.addEventListener('change', markDirty);
    });
  }

  function duplicateHeroCard(card) {
    const slides = collectHeroSlides();
    const index = Array.from(els.heroSlides.children).indexOf(card);
    const copy = { ...slides[index], id: uid('slide'), heading: `${slides[index].heading || 'Slide'} Copy` };
    slides.splice(index + 1, 0, copy);
    renderHeroSlides(slides);
  }

  function duplicateSectionCard(card) {
    const sections = collectSections();
    const index = Array.from(els.sections.children).indexOf(card);
    const copy = JSON.parse(JSON.stringify(sections[index]));
    copy.id = uid('section');
    copy.name = `${copy.name || 'Section'} Copy`;
    sections.splice(index + 1, 0, copy);
    renderSections(sections);
  }

  function wireFaqButtons() {
    els.sections.querySelectorAll('.add-section-faq').forEach((button) => {
      button.addEventListener('click', () => {
        button.closest('.section-card').querySelector('.faq-mini-list').insertAdjacentHTML('beforeend', faqRow({ id: uid('faq'), question: '', answer: '<p></p>' }));
        const last = button.closest('.section-card').querySelector('.faq-mini-list .faq-row-mini:last-child .rich-editor');
        initRichEditor(last);
        wireFaqButtons();
        markDirty();
      });
    });
    els.sections.querySelectorAll('.remove-section-faq').forEach((button) => {
      button.onclick = () => {
        if (window.confirm('Delete this FAQ?')) button.closest('.faq-row-mini')?.remove();
        markDirty();
      };
    });
  }

  // Wire up "Add Section Above" and "Add Section Below" buttons
  // Allows inserting new sections at specific positions instead of always at the end
  function wireSectionInsertButtons() {
    // Handle "Add Section Above" clicks
    els.sections.querySelectorAll('.add-section-above').forEach((button) => {
      button.addEventListener('click', () => {
        const card = button.closest('.section-card');
        if (!card) return;
        
        // Get current sections and find the index of this card
        const sections = collectSections();
        const cardIndex = Array.from(els.sections.children).indexOf(card);
        
        // Show a simple menu to choose section type
        showSectionTypeMenu((sectionType) => {
          // Insert new section ABOVE current position using splice
          sections.splice(cardIndex, 0, defaultSection(sectionType));
          renderSections(sections);
          markDirty();
          
          // Scroll to the newly added section
          const newCard = els.sections.children[cardIndex];
          if (newCard) {
            newCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
            newCard.classList.add('highlight-new');
            setTimeout(() => newCard.classList.remove('highlight-new'), 2000);
          }
        });
      });
    });

    // Handle "Add Section Below" clicks
    els.sections.querySelectorAll('.add-section-below').forEach((button) => {
      button.addEventListener('click', () => {
        const card = button.closest('.section-card');
        if (!card) return;
        
        // Get current sections and find the index of this card
        const sections = collectSections();
        const cardIndex = Array.from(els.sections.children).indexOf(card);
        
        // Show a simple menu to choose section type
        showSectionTypeMenu((sectionType) => {
          // Insert new section BELOW current position using splice
          sections.splice(cardIndex + 1, 0, defaultSection(sectionType));
          renderSections(sections);
          markDirty();
          
          // Scroll to the newly added section
          const newCard = els.sections.children[cardIndex + 1];
          if (newCard) {
            newCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
            newCard.classList.add('highlight-new');
            setTimeout(() => newCard.classList.remove('highlight-new'), 2000);
          }
        });
      });
    });
  }

  // Show a menu to choose section type when adding above/below
  function showSectionTypeMenu(callback) {
    const overlay = document.createElement('div');
    overlay.style.cssText = 'position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: rgba(0,0,0,0.5); z-index: 10000; display: flex; align-items: center; justify-content: center;';
    
    const menu = document.createElement('div');
    menu.style.cssText = 'background: white; border-radius: 12px; padding: 24px; box-shadow: 0 20px 60px rgba(0,0,0,0.3); max-width: 400px;';
    
    menu.innerHTML = `
      <h3 style="margin: 0 0 16px; font-size: 18px; color: #1f2937;">Choose Section Type</h3>
      <div style="display: grid; gap: 8px;">
        <button type="button" class="btn-primary" data-section-type="richText" style="width: 100%; text-align: left;">📝 Content Section (Rich Text)</button>
        <button type="button" class="btn-call" data-section-type="imageText" style="width: 100%; text-align: left;">🖼️ Image + Text</button>
        <button type="button" class="btn-call" data-section-type="cta" style="width: 100%; text-align: left;">🎯 Call-to-Action (CTA)</button>
        <button type="button" class="btn-call" data-section-type="faq" style="width: 100%; text-align: left;">❓ FAQ Section</button>
        <button type="button" class="btn-call" data-section-type="form" style="width: 100%; text-align: left;">📋 Form Section</button>
        <button type="button" class="btn-call" data-section-type="code" style="width: 100%; text-align: left;">💻 Raw HTML/CSS Code</button>
        <button type="button" class="btn-secondary" data-action="cancel" style="width: 100%; margin-top: 8px;">Cancel</button>
      </div>
    `;
    
    overlay.appendChild(menu);
    document.body.appendChild(overlay);
    
    // Handle button clicks
    menu.querySelectorAll('button[data-section-type]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const type = btn.dataset.sectionType;
        document.body.removeChild(overlay);
        callback(type);
      });
    });
    
    // Handle cancel
    menu.querySelector('[data-action="cancel"]').addEventListener('click', () => {
      document.body.removeChild(overlay);
    });
    
    // Close on overlay click
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) document.body.removeChild(overlay);
    });
  }

  function collectHeroSlides() {
    return Array.from(els.heroSlides.querySelectorAll('.hero-slide-card')).map((card) => ({
      id: card.dataset.id || uid('slide'),
      enabled: card.querySelector('.hero-enabled')?.checked !== false,
      desktopImage: card.querySelector('.hero-desktop')?.value.trim() || '',
      mobileImage: card.querySelector('.hero-mobile')?.value.trim() || '',
      imageAlt: card.querySelector('.hero-alt')?.value.trim() || '',
      badgeText: card.querySelector('.hero-badge')?.value.trim() || '',
      heading: card.querySelector('.hero-heading')?.value.trim() || '',
      highlight: card.querySelector('.hero-highlight')?.value.trim() || '',
      description: card.querySelector('.hero-description')?.value.trim() || '',
      primaryText: card.querySelector('.hero-primary-text')?.value.trim() || '',
      primaryUrl: card.querySelector('.hero-primary-url')?.value.trim() || '',
      secondaryText: card.querySelector('.hero-secondary-text')?.value.trim() || '',
      secondaryUrl: card.querySelector('.hero-secondary-url')?.value.trim() || '',
      textAlign: card.querySelector('.hero-align')?.value || 'left',
      overlayColor: card.querySelector('.hero-overlay-color')?.value.trim() || '',
      overlayOpacity: Number(card.querySelector('.hero-overlay-opacity')?.value || 0.25)
    }));
  }

  function collectSections() {
    return Array.from(els.sections.querySelectorAll('.section-card')).map((card) => {
      const type = card.dataset.type || 'richText';
      const sectionId = card.dataset.id || uid('section');
      const cssEditor = getCssEditor(sectionId);
      const rawCustomCss = cssEditor
        ? cssEditor.getValue()
        : (card.querySelector('.section-custom-css')?.value || '');
      const common = {
        id: sectionId,
        type,
        name: card.querySelector('.section-name')?.value.trim() || '',
        enabled: card.querySelector('.section-enabled')?.checked !== false,
        heading: card.querySelector('.section-heading')?.value.trim() || '',
        subheading: card.querySelector('.section-subheading')?.value.trim() || '',
        headingAlignment: card.querySelector('.section-heading-align')?.value || 'center',
        settings: {
          backgroundColor: card.querySelector('.section-bg')?.value.trim() || '',
          textColor: card.querySelector('.section-color')?.value.trim() || '',
          containerWidth: card.querySelector('.section-width')?.value || 'normal',
          layout: card.querySelector('.section-layout')?.value || 'boxed',
          topPadding: Number(card.querySelector('.section-pad-top')?.value || 60),
          bottomPadding: Number(card.querySelector('.section-pad-bottom')?.value || 60),
          cssClass: card.querySelector('.section-class')?.value.trim() || '',
          sectionId: card.querySelector('.section-dom-id')?.value.trim() || '',
          customCss: String(rawCustomCss || '')
        }
      };
      if (type === 'richText') return { ...common, content: getRichHtml(card, '.section-content') };
      if (type === 'imageText') return { ...common, layout: card.querySelector('.image-layout')?.value || 'imageLeft', image: card.querySelector('.image-src')?.value.trim() || '', mobileImage: card.querySelector('.image-mobile')?.value.trim() || '', altText: card.querySelector('.image-alt')?.value.trim() || '', content: getRichHtml(card, '.image-content'), buttonText: card.querySelector('.image-button-text')?.value.trim() || '', buttonUrl: card.querySelector('.image-button-url')?.value.trim() || '', background: card.querySelector('.image-background')?.value.trim() || '' };
      if (type === 'cta') return { ...common, description: getRichHtml(card, '.cta-description'), primaryText: card.querySelector('.cta-primary-text')?.value.trim() || '', primaryUrl: card.querySelector('.cta-primary-url')?.value.trim() || '', secondaryText: card.querySelector('.cta-secondary-text')?.value.trim() || '', secondaryUrl: card.querySelector('.cta-secondary-url')?.value.trim() || '', phoneNumber: card.querySelector('.cta-phone')?.value.trim() || '', whatsappNumber: card.querySelector('.cta-whatsapp')?.value.trim() || '', backgroundImage: card.querySelector('.cta-bg-image')?.value.trim() || '', backgroundColor: card.querySelector('.cta-bg-color')?.value.trim() || '' };
      if (type === 'faq') return { ...common, faqs: Array.from(card.querySelectorAll('.faq-row-mini')).map((row) => ({ id: row.dataset.id || uid('faq'), question: row.querySelector('.faq-q')?.value.trim() || '', answer: getRichHtml(row, '.faq-answer') })) };
      if (type === 'form') return { ...common, formType: card.querySelector('.form-type')?.value || 'none' };
      if (type === 'code') return { ...common, code: getCodeEditor(card.dataset.id)?.getValue()?.trim() || card.querySelector('.code-section-editor')?.value.trim() || '' };
      return common;
    });
  }

  function renderFocusKeywordChips(keywords = []) {
    const unique = Array.from(new Set((keywords || []).map((k) => String(k || '').trim()).filter(Boolean)));
    if (!els.focusKeywordsChips) return;
    els.focusKeywordsChips.innerHTML = unique.length
      ? unique.map((keyword) => `<span class="keyword-chip">${escapeHtml(keyword)}<button type="button" class="keyword-remove" aria-label="Remove keyword">×</button></span>`).join('')
      : '<span class="keyword-chip placeholder">Add keywords and press Enter or comma.</span>';
  }

  function getFocusKeywords() {
    if (!els.focusKeywordsChips) return [];
    const chips = Array.from(els.focusKeywordsChips.querySelectorAll('.keyword-chip:not(.placeholder)'));
    return chips.map((chip) => chip.textContent.replace(/×$/, '').trim()).filter(Boolean);
  }

  function parseKeywordInput(value) {
    return String(value || '')
      .split(/[\n,]+/)
      .map((keyword) => keyword.trim())
      .filter(Boolean)
      .map((keyword) => keyword.replace(/\s+/g, ' '));
  }

  function addFocusKeywordsFromInput() {
    const newKeywords = parseKeywordInput(els.focusKeyword.value);
    if (!newKeywords.length) return false;
    const existing = getFocusKeywords();
    renderFocusKeywordChips([...new Set([...existing, ...newKeywords])]);
    els.focusKeyword.value = '';
    markDirty();
    updateSeoPreview();
    return true;
  }

  function populateSeo(seo) {
    els.seoTitle.value = seo.title || '';
    els.focusKeyword.value = '';
    const keywords = Array.isArray(seo.focusKeywords)
      ? seo.focusKeywords
      : seo.focusKeyword ? [seo.focusKeyword] : [];
    renderFocusKeywordChips(keywords);
    els.secondaryKeywords.value = seo.secondaryKeywords || '';
    els.canonicalUrl.value = seo.canonicalUrl || '';
    els.robotsIndex.value = seo.robotsIndex || 'index';
    els.robotsFollow.value = seo.robotsFollow || 'follow';
    els.ogTitle.value = seo.ogTitle || '';
    els.ogDescription.value = seo.ogDescription || '';
    els.ogImage.value = seo.ogImage || '';
    els.twitterTitle.value = seo.twitterTitle || '';
    els.twitterDescription.value = seo.twitterDescription || '';
    els.twitterImage.value = seo.twitterImage || '';
    els.metaDescription.value = seo.metaDescription || '';
  }

  function populateSchema(schema) {
    els.schemaWebPage.checked = schema.webPage !== false;
    els.schemaArticle.checked = Boolean(schema.article);
    els.schemaBreadcrumb.checked = schema.breadcrumb !== false;
    els.schemaFaqPage.checked = schema.faqPage !== false;
    els.schemaOrganization.checked = schema.organization !== false;
    els.schemaLocalBusiness.checked = Boolean(schema.localBusiness);
    els.customJsonLd.value = schema.customJsonLd || '';
  }

  function getCodeEditor(sectionId) {
    return codeEditors.get(sectionId);
  }

  function initCodeEditors() {
    els.sections.querySelectorAll('.code-section-editor').forEach((textarea) => {
      const sectionId = textarea.dataset.sectionId;
      if (!sectionId || codeEditors.has(sectionId)) return;
      const editor = CodeMirror.fromTextArea(textarea, {
        mode: 'htmlmixed',
        theme: 'eclipse',
        lineNumbers: true,
        lineWrapping: true,
        foldGutter: true,
        gutters: ['CodeMirror-linenumbers', 'CodeMirror-foldgutter'],
        matchBrackets: true,
        autoCloseTags: true,
        extraKeys: { 'Ctrl-Space': 'autocomplete', 'Ctrl-F': 'findPersistent' }
      });
      editor.on('change', () => {
        markDirty();
      });
      codeEditors.set(sectionId, editor);
    });
  }

  function wireCodePreviewButtons() {
    els.sections.querySelectorAll('.preview-code-section').forEach((button) => {
      button.onclick = () => {
        const card = button.closest('.section-card');
        if (!card) return;
        const sectionId = card.dataset.id;
        const iframe = card.querySelector('.code-preview-iframe');
        const editor = getCodeEditor(sectionId);
        const html = editor ? editor.getValue() : card.querySelector('.code-section-editor')?.value || '';
        if (iframe) iframe.srcdoc = html;
      };
    });
  }

  function getCssEditor(sectionId) {
    return cssEditors.get(sectionId);
  }

  function initCssEditors() {
    if (typeof CodeMirror === 'undefined') return;
    // Clean up editors whose textareas were removed (e.g., section deleted).
    Array.from(cssEditors.keys()).forEach((sectionId) => {
      const editor = cssEditors.get(sectionId);
      const textarea = editor?.getTextArea ? editor.getTextArea() : null;
      if (!textarea || !textarea.isConnected) {
        try { editor.toTextArea(); } catch (_e) {}
        cssEditors.delete(sectionId);
      }
    });
    els.sections.querySelectorAll('.section-custom-css').forEach((textarea) => {
      const sectionId = textarea.dataset.sectionId;
      if (!sectionId || cssEditors.has(sectionId)) return;
      const editor = CodeMirror.fromTextArea(textarea, {
        mode: 'css',
        theme: 'eclipse',
        lineNumbers: true,
        lineWrapping: true,
        indentUnit: 2,
        tabSize: 2,
        matchBrackets: true,
        autoCloseBrackets: true,
        gutters: ['CodeMirror-linenumbers'],
        extraKeys: { 'Ctrl-Space': 'autocomplete' }
      });
      editor.getWrapperElement().classList.add('section-custom-css-editor');
      editor.on('change', () => {
        textarea.value = editor.getValue();
        markDirty();
      });
      cssEditors.set(sectionId, editor);
      requestAnimationFrame(() => { try { editor.refresh(); } catch (_e) {} });
    });
  }

  function renderRelatedSelectors(related = currentPage?.relatedContent || {}) {
    if (!els.relatedProducts) return;
    els.relatedEnabled.checked = related.enabled !== false;
    const selectedProducts = related.products || [];
    const selectedPages = related.pages || [];
    els.relatedProducts.innerHTML = products.map((p) => `<label><input type="checkbox" value="${escapeHtml(p.slug)}" ${selectedProducts.includes(p.slug) ? 'checked' : ''}> ${escapeHtml(p.name)}</label>`).join('') + '<br>';
    els.relatedPages.innerHTML = pages.filter((p) => !currentPage?.id || p.id !== currentPage.id).map((p) => `<label><input type="checkbox" value="${escapeHtml(p.id)}" ${selectedPages.includes(p.id) ? 'checked' : ''}> ${escapeHtml(p.title || p.customPath)}</label>`).join('');
    document.querySelectorAll('#relatedProducts input,#relatedPages input,#relatedEnabled').forEach((input) => input.addEventListener('change', markDirty));
  }

  function collectChecked(container) {
    return Array.from(container.querySelectorAll('input[type="checkbox"]:checked')).map((input) => input.value);
  }

  function collectPagePayload() {
    const title = els.title.value.trim();
    const typedFocusKeywords = parseKeywordInput(els.focusKeyword.value);
    const storedFocusKeywords = getFocusKeywords();
    const focusKeywords = Array.from(new Set([...(storedFocusKeywords || []), ...typedFocusKeywords].map((keyword) => String(keyword || '').trim()).filter(Boolean)));
    return {
      id: currentPage?.id,
      title,
      customPath: normalizePath(els.path.value || slugify(title)),
      excerpt: els.excerpt.value.trim(),
      status: els.status.value || 'draft',
      author: els.author.value.trim() || 'Admin',
      publishDate: els.publishDate.value.trim(),
      featured: els.featured.checked,
      hero: {
        enabled: els.heroEnabled.checked,
        type: els.heroType.value || 'slider',
        slides: collectHeroSlides()
      },
      sections: collectSections(),
      seo: {
        title: els.seoTitle.value.trim(),
        metaDescription: els.metaDescription.value.trim(),
        focusKeyword: focusKeywords[0] || '',
        focusKeywords,
        secondaryKeywords: els.secondaryKeywords.value.trim(),
        canonicalUrl: els.canonicalUrl.value.trim(),
        robotsIndex: els.robotsIndex.value,
        robotsFollow: els.robotsFollow.value,
        ogTitle: els.ogTitle.value.trim(),
        ogDescription: els.ogDescription.value.trim(),
        ogImage: els.ogImage.value.trim(),
        twitterTitle: els.twitterTitle.value.trim(),
        twitterDescription: els.twitterDescription.value.trim(),
        twitterImage: els.twitterImage.value.trim()
      },
      schema: {
        webPage: els.schemaWebPage.checked,
        article: els.schemaArticle.checked,
        breadcrumb: els.schemaBreadcrumb.checked,
        faqPage: els.schemaFaqPage.checked,
        organization: els.schemaOrganization.checked,
        localBusiness: els.schemaLocalBusiness.checked,
        customJsonLd: els.customJsonLd.value.trim()
      },
      relatedContent: {
        enabled: els.relatedEnabled.checked,
        products: collectChecked(els.relatedProducts),
        blogs: [],
        pages: collectChecked(els.relatedPages)
      }
    };
  }

  async function savePage(autosave = false) {
    if (!els.title.value.trim()) {
      if (!autosave) setAdminMessage('Page title is required.', true);
      return false;
    }
    const payload = collectPagePayload();
    try {
      if (autosave) setSaveState('Saving...');
      const isExisting = Boolean(currentPage?.id && pages.some((page) => page.id === currentPage.id));
      const url = isExisting ? `/api/admin/pages/${encodeURIComponent(currentPage.id)}` : '/api/admin/pages';
      const data = await api(url, { method: isExisting ? 'PUT' : 'POST', body: JSON.stringify(payload) });
      currentPage = data.page;
      populateEditor(currentPage);
      await loadAll();
      setDirty(false);
      setSaveState('Saved');
      if (!autosave) setAdminMessage('Page saved successfully.');
      return true;
    } catch (error) {
      setSaveState('Save failed', true);
      if (!autosave) setAdminMessage(error.message, true);
      return false;
    }
  }

  function markDirty() {
    setDirty(true);
    updateSeoPreview();
  }

  function setDirty(value) {
    dirty = value;
    setSaveState(value ? 'Unsaved changes' : 'No changes');
  }

  function updateSeoPreview() {
    const title = els.seoTitle.value.trim() || els.title.value.trim() || 'SEO Title';
    const desc = els.metaDescription.value.trim() || els.excerpt.value.trim() || 'Meta description preview.';
    const url = normalizePath(els.path.value || slugify(els.title.value)) || '/custom-url';
    els.googleTitle.textContent = title;
    els.googleUrl.textContent = url;
    els.googleDesc.textContent = desc;
    const sectionsHtml = collectSections().map((section) => `${section.content || ''} ${section.description || ''}`).join(' ');
    const plain = sectionsHtml.replace(/<[^>]*>/g, ' ');
    const words = plain.trim() ? plain.trim().split(/\s+/).length : 0;
    const focusKeywords = getFocusKeywords().length
      ? getFocusKeywords()
      : parseKeywordInput(els.focusKeyword.value);
    const hits = focusKeywords.map((keyword) => {
      const pattern = new RegExp(keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
      return { keyword, count: keyword ? (plain.match(pattern) || []).length : 0 };
    });
    const totalFocusUsage = hits.reduce((sum, item) => sum + item.count, 0);
    const foundKeywords = hits.filter((item) => item.count > 0).map((item) => `${escapeHtml(item.keyword)} (${item.count})`);
    const missingKeywords = hits.filter((item) => item.count === 0).map((item) => escapeHtml(item.keyword));
    const internalLinks = (sectionsHtml.match(/href="\//g) || []).length;
    const images = (sectionsHtml.match(/<img\b/gi) || []).length + collectHeroSlides().filter((s) => s.desktopImage || s.mobileImage).length;
    const alts = (sectionsHtml.match(/<img[^>]+alt="[^"]+"/gi) || []).length + collectHeroSlides().filter((s) => (s.desktopImage || s.mobileImage) && s.imageAlt).length;
    let score = 0;
    const notes = [];
    if (title.length >= 30 && title.length <= 60) score += 15; else notes.push('SEO title length needs review.');
    if (desc.length >= 120 && desc.length <= 160) score += 15; else notes.push('Meta description length needs review.');
    if (words >= 600) score += 20; else notes.push('Content is short.');
    if (focusKeywords.length > 0) {
      if (totalFocusUsage > 0) score += 15; else notes.push('None of the focus keywords were found in the page content.');
    } else {
      notes.push('Add at least one focus keyword.');
    }
    if (internalLinks > 0) score += 10; else notes.push('Add internal links.');
    if (images === alts) score += 10; else notes.push('Some images need alt text.');
    if (collectSections().some((s) => s.heading || /<h2/i.test(s.content || ''))) score += 10; else notes.push('Add heading structure.');
    if (els.canonicalUrl.value.trim()) score += 5;
    els.seoAudit.innerHTML = `<strong>Basic SEO Score: ${Math.min(100, score)}/100</strong>
      <p>Title: ${title.length} chars | Description: ${desc.length} chars | Words: ${words}</p>
      <p>Focus keywords: ${focusKeywords.length ? escapeHtml(focusKeywords.join(', ')) : 'None'} | Usage: ${totalFocusUsage} | Internal links: ${internalLinks}</p>
      <p>Images: ${images} | Image alt warnings: ${Math.max(0, images - alts)}</p>
      ${notes.length ? `<ul>${notes.map((note) => `<li>${escapeHtml(note)}</li>`).join('')}</ul>` : '<p>No basic warnings found.</p>'}`;
    if (els.seoAnalysisPanel) {
      els.seoAnalysisPanel.innerHTML = `<div class="seo-analysis-box"><strong>Focus Keyword Analysis</strong>
        <p>${focusKeywords.length ? `Tracked keywords: ${escapeHtml(focusKeywords.join(', '))}` : 'No focus keywords added yet.'}</p>
        ${focusKeywords.length ? `<p>Found keywords: ${foundKeywords.length ? foundKeywords.join(', ') : 'None yet.'}</p><p>Missing keywords: ${missingKeywords.length ? missingKeywords.join(', ') : 'All tracked keywords were found.'}</p>` : ''}
        <p>Keyword density: ${words ? ((totalFocusUsage / words) * 100).toFixed(2) : '0'}%</p>
      </div>`;
    }
  }

  async function uploadImageFile(file) {
    const formData = new FormData();
    formData.append('image', file);
    const response = await fetch('/api/admin/uploads/images', {
      method: 'POST',
      body: formData
    });
    const data = await response.json();
    if (!response.ok || data.ok === false) throw new Error(data?.error || 'Upload failed.');
    return data.url;
  }

  function findUploadTarget(container, targetName) {
    if (!targetName) return null;
    return container.querySelector(`.${CSS.escape(targetName)}`) || document.getElementById(targetName) || container.querySelector(`[name="${CSS.escape(targetName)}"]`);
  }

  function openImageUploadDialog(container, targetName) {
    const existing = document.getElementById('adminImageUploadInput');
    const input = existing || document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.id = 'adminImageUploadInput';
    input.style.display = 'none';
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) return;
      const target = findUploadTarget(container, targetName);
      if (!target) return setAdminMessage('Unable to find upload target.', true);
      try {
        setSaveState('Uploading image...');
        const url = await uploadImageFile(file);
        target.value = url;
        setSaveState('Image uploaded');
        setDirty(true);
      } catch (error) {
        setAdminMessage(error.message, true);
        setSaveState('Upload failed', true);
      } finally {
        input.value = '';
      }
    };
    if (!existing) document.body.appendChild(input);
    input.click();
  }

  function showPageTab(id) {
    document.querySelectorAll('.page-editor-tab').forEach((tab) => tab.classList.toggle('active', tab.id === id));
    document.querySelectorAll('.page-tab').forEach((button) => button.classList.toggle('active', button.dataset.pageTab === id));
    // CodeMirror instances render at 0 height when initialized inside a hidden tab.
    // Refresh them once the tab becomes active so content is visible.
    requestAnimationFrame(() => {
      cssEditors.forEach((editor) => { try { editor.refresh(); } catch (_e) {} });
      codeEditors.forEach((editor) => { try { editor.refresh(); } catch (_e) {} });
    });
  }

  function wireEvents() {
    els.search?.addEventListener('input', () => { pageIndex = 1; renderTable(); });
    els.statusFilter?.addEventListener('change', () => { pageIndex = 1; renderTable(); });
    els.sort?.addEventListener('change', renderTable);
    els.bulkApply?.addEventListener('click', applyBulk);
    els.selectAll?.addEventListener('change', () => {
      document.querySelectorAll('.page-row-check').forEach((input) => { input.checked = els.selectAll.checked; });
    });
    els.tableBody?.addEventListener('click', (event) => {
      const button = event.target.closest('.page-action');
      if (!button) return;
      handleTableAction(button.dataset.action, button.dataset.id);
    });
    els.newBtn?.addEventListener('click', startNewPage);
    document.querySelectorAll('[data-page-mode="new"]').forEach((button) => button.addEventListener('click', startNewPage));
    document.querySelectorAll('[data-page-filter="trash"]').forEach((button) => {
      button.addEventListener('click', () => {
        els.statusFilter.value = 'trash';
        showPanel('panel-pages');
        renderTable();
      });
    });
    els.saveBtn?.addEventListener('click', () => savePage(false));
    els.previewBtn?.addEventListener('click', async () => {
      if (!currentPage?.id || dirty) {
        const ok = await savePage(false);
        if (!ok) return;
      }
      window.open(`/admin/pages/preview/${encodeURIComponent(currentPage.id)}`, '_blank');
    });
    els.addHeroSlide?.addEventListener('click', () => {
      const slides = collectHeroSlides();
      slides.push(defaultSlide());
      renderHeroSlides(slides);
      markDirty();
    });
    document.querySelectorAll('[data-add-section]').forEach((button) => {
      button.addEventListener('click', () => {
        const sections = collectSections();
        sections.push(defaultSection(button.dataset.addSection));
        renderSections(sections);
        markDirty();
      });
    });
    document.querySelectorAll('.page-tab').forEach((button) => {
      button.addEventListener('click', () => showPageTab(button.dataset.pageTab));
    });
    [
      els.title, els.path, els.status, els.author, els.publishDate, els.featured, els.excerpt,
      els.heroEnabled, els.heroType, els.seoTitle, els.focusKeyword, els.secondaryKeywords,
      els.canonicalUrl, els.robotsIndex, els.robotsFollow, els.ogTitle, els.ogDescription,
      els.ogImage, els.twitterTitle, els.twitterDescription, els.twitterImage, els.metaDescription,
      els.schemaWebPage, els.schemaArticle, els.schemaBreadcrumb, els.schemaFaqPage,
      els.schemaOrganization, els.schemaLocalBusiness, els.customJsonLd
    ].filter(Boolean).forEach((input) => {
      input.addEventListener('input', markDirty);
      input.addEventListener('change', markDirty);
    });
    els.focusKeyword?.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ',') {
        event.preventDefault();
        addFocusKeywordsFromInput();
      }
    });
    els.focusKeyword?.addEventListener('blur', () => addFocusKeywordsFromInput());
    els.focusKeywordsChips?.addEventListener('click', (event) => {
      if (!event.target.classList.contains('keyword-remove')) return;
      const chip = event.target.closest('.keyword-chip');
      if (!chip) return;
      const keyword = chip.textContent.replace(/×$/, '').trim();
      const keywords = getFocusKeywords().filter((item) => item !== keyword);
      renderFocusKeywordChips(keywords);
      markDirty();
      updateSeoPreview();
    });
    document.body.addEventListener('click', (event) => {
      const button = event.target.closest('.upload-image-button');
      if (!button) return;
      const targetName = button.dataset.target;
      const card = button.closest('.builder-card');
      const container = card || document.body;
      openImageUploadDialog(container, targetName);
    });
    els.title?.addEventListener('input', () => {
      if (!currentPage?.id && !els.path.value.trim()) {
        els.path.value = `/${slugify(els.title.value)}`;
      }
    });
    autosaveTimer = setInterval(() => {
      if (dirty && currentPage && els.panelEditor.classList.contains('active') && els.title.value.trim()) {
        savePage(true);
      }
    }, 45000);
  }

  async function init() {
    wireEvents();
    await loadAll();
  }

  init();
})();
