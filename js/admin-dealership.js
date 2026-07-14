// Admin Dealership Landing Page Management
(function() {
  'use strict';

  let dealershipData = null;
  let isDirty = false;

  // Initialize when dealership panel is shown
  function initDealershipAdmin() {
    loadDealershipData();
    setupTabSwitching();
    setupEventListeners();
    setupCodeEditors();
  }

  // Load dealership page data from server
  async function loadDealershipData() {
    try {
      const response = await fetch('/api/admin/dealership-page');
      if (response.ok) {
        dealershipData = await response.json();
        populateAllFields();
        updateDashboardStats();
      } else {
        // Use default data if not found
        dealershipData = await getDefaultDealershipData();
        populateAllFields();
      }
    } catch (error) {
      console.error('Error loading dealership data:', error);
      showMessage('Error loading dealership data', true);
    }
  }

  // Populate all form fields with data
  function populateAllFields() {
    if (!dealershipData) return;

    // Dashboard
    document.getElementById('dealershipCustomSlug').value = dealershipData.customSlug || dealershipData.slug || '/dealership-landing';
    
    // Hero Carousel
    document.getElementById('dealerHeroEnabled').checked = dealershipData.heroCarousel?.enabled !== false;
    document.getElementById('dealerHeroAutoplay').checked = dealershipData.heroCarousel?.autoplay !== false;
    document.getElementById('dealerHeroSpeed').value = dealershipData.heroCarousel?.autoplaySpeed || 5000;
    renderHeroSlides();

    // Trust Statistics
    document.getElementById('trustStatsEnabled').checked = dealershipData.trustStatistics?.enabled !== false;
    document.getElementById('trustStatsHeading').value = dealershipData.trustStatistics?.heading || '';
    document.getElementById('trustStatsSubheading').value = dealershipData.trustStatistics?.subheading || '';
    renderTrustStats();

    // Investment Section
    document.getElementById('investmentEnabled').checked = dealershipData.investmentSection?.enabled !== false;
    document.getElementById('investmentHeading').value = dealershipData.investmentSection?.heading || '';
    document.getElementById('investmentSubheading').value = dealershipData.investmentSection?.subheading || '';
    document.getElementById('investmentBadge').value = dealershipData.investmentSection?.badge || '';
    document.getElementById('investmentAmount').value = dealershipData.investmentSection?.investment || '';
    document.getElementById('investmentStock').value = dealershipData.investmentSection?.stockPackage || '';
    document.getElementById('investmentDescription').value = dealershipData.investmentSection?.description || '';
    document.getElementById('investmentBenefits').value = dealershipData.investmentSection?.benefits?.join('\n') || '';

    // Content Sections
    renderContentSections();

    // Products Carousel
    document.getElementById('productsCarouselEnabled').checked = dealershipData.productCarousel?.enabled !== false;
    document.getElementById('productsCarouselHeading').value = dealershipData.productCarousel?.heading || '';
    document.getElementById('productsCarouselSubheading').value = dealershipData.productCarousel?.subheading || '';
    document.getElementById('productsPerViewDesktop').value = dealershipData.productCarousel?.perViewDesktop || 3;
    document.getElementById('productsPerViewTablet').value = dealershipData.productCarousel?.perViewTablet || 2;
    document.getElementById('productsPerViewMobile').value = dealershipData.productCarousel?.perViewMobile || 1;
    document.getElementById('productsCarouselAutoplay').checked = dealershipData.productCarousel?.autoplay !== false;
    renderProductSelection();

    // Videos
    document.getElementById('videoSectionEnabled').checked = dealershipData.videoSection?.enabled !== false;
    document.getElementById('videoSectionHeading').value = dealershipData.videoSection?.heading || '';
    document.getElementById('videoSectionSubheading').value = dealershipData.videoSection?.subheading || '';
    renderVideos();

    // Quality Section
    document.getElementById('qualitySectionEnabled').checked = dealershipData.qualitySection?.enabled !== false;
    document.getElementById('qualitySectionHeading').value = dealershipData.qualitySection?.heading || '';
    document.getElementById('qualitySectionSubheading').value = dealershipData.qualitySection?.subheading || '';
    renderQualityCards();

    // Timeline
    document.getElementById('timelineEnabled').checked = dealershipData.timeline?.enabled !== false;
    document.getElementById('timelineHeading').value = dealershipData.timeline?.heading || '';
    document.getElementById('timelineSubheading').value = dealershipData.timeline?.subheading || '';
    renderTimeline();

    // Testimonials
    document.getElementById('testimonialsEnabled').checked = dealershipData.testimonials?.enabled !== false;
    document.getElementById('testimonialsHeading').value = dealershipData.testimonials?.heading || '';
    document.getElementById('testimonialsSubheading').value = dealershipData.testimonials?.subheading || '';
    renderTestimonials();

    // Form
    document.getElementById('formEnabled').checked = dealershipData.dealershipForm?.enabled !== false;
    document.getElementById('formHeading').value = dealershipData.dealershipForm?.heading || '';
    document.getElementById('formSubheading').value = dealershipData.dealershipForm?.subheading || '';
    document.getElementById('formSubmitButtonText').value = dealershipData.dealershipForm?.submitButtonText || '';
    document.getElementById('formSourceTracking').checked = dealershipData.dealershipForm?.leadSourceTracking !== false;
    document.getElementById('formSuccessMessage').value = dealershipData.dealershipForm?.successMessage || '';

    // Custom Code
    document.getElementById('dealershipCustomHTML').value = dealershipData.customHTML || '';
    document.getElementById('dealershipCustomCSS').value = dealershipData.customCSS || '';
    document.getElementById('dealershipCustomJS').value = dealershipData.customJS || '';

    // SEO
    document.getElementById('dealerSEOTitle').value = dealershipData.seo?.title || '';
    document.getElementById('dealerMetaDescription').value = dealershipData.seo?.metaDescription || '';
    document.getElementById('dealerFocusKeywords').value = dealershipData.seo?.focusKeywords?.join(', ') || '';
    document.getElementById('dealerCanonicalUrl').value = dealershipData.seo?.canonicalUrl || '';
    document.getElementById('dealerRobotsIndex').value = dealershipData.seo?.robots?.index ? 'index' : 'noindex';
    document.getElementById('dealerRobotsFollow').value = dealershipData.seo?.robots?.follow ? 'follow' : 'nofollow';
    document.getElementById('dealerOGTitle').value = dealershipData.seo?.ogTitle || '';
    document.getElementById('dealerOGDescription').value = dealershipData.seo?.ogDescription || '';
    document.getElementById('dealerOGImage').value = dealershipData.seo?.ogImage || '';
  }

  // Render hero slides
  function renderHeroSlides() {
    const container = document.getElementById('dealerHeroSlides');
    const slides = dealershipData?.heroCarousel?.slides || [];
    
    container.innerHTML = slides.map((slide, index) => `
      <div class="builder-card" data-slide-id="${slide.id}">
        <div class="builder-card-header">
          <span class="builder-card-title">Slide ${index + 1}: ${slide.headline || 'Untitled'}</span>
          <div class="builder-card-actions">
            <button type="button" onclick="dealershipAdmin.editHeroSlide('${slide.id}')">Edit</button>
            <button type="button" onclick="dealershipAdmin.deleteHeroSlide('${slide.id}')">Delete</button>
          </div>
        </div>
      </div>
    `).join('');
  }

  // Render trust statistics
  function renderTrustStats() {
    const container = document.getElementById('trustStatsList');
    const stats = dealershipData?.trustStatistics?.stats || [];
    
    container.innerHTML = stats.map((stat, index) => `
      <div class="builder-card" data-stat-id="${stat.id}">
        <div class="builder-card-header">
          <span class="builder-card-title">${stat.icon || '📊'} ${stat.number || ''} - ${stat.label || 'Statistic'}</span>
          <div class="builder-card-actions">
            <button type="button" onclick="dealershipAdmin.editTrustStat('${stat.id}')">Edit</button>
            <button type="button" onclick="dealershipAdmin.deleteTrustStat('${stat.id}')">Delete</button>
          </div>
        </div>
      </div>
    `).join('');
  }

  // Render content sections
  function renderContentSections() {
    const container = document.getElementById('dealerContentSections');
    const sections = dealershipData?.contentSections || [];
    
    container.innerHTML = sections.map((section, index) => `
      <div class="builder-card" data-section-id="${section.id}">
        <div class="builder-card-header">
          <span class="builder-card-title">Section ${index + 1}: ${section.heading || 'Untitled'}</span>
          <div class="builder-card-actions">
            <button type="button" onclick="dealershipAdmin.editContentSection('${section.id}')">Edit</button>
            <button type="button" onclick="dealershipAdmin.deleteContentSection('${section.id}')">Delete</button>
          </div>
        </div>
      </div>
    `).join('');
  }

  // Render product selection
  function renderProductSelection() {
    const container = document.getElementById('productsSelectionList');
    const selectedProducts = dealershipData?.productCarousel?.selectedProducts || [];
    
    // Get products from global PRODUCTS_DATA if available
    const allProducts = window.PRODUCTS_DATA || [];
    
    container.innerHTML = allProducts.map(product => {
      const isSelected = selectedProducts.includes(product.id);
      return `
        <label class="admin-check" style="padding:12px;border:1px solid #e5e7eb;border-radius:8px;">
          <input type="checkbox" 
                 value="${product.id}" 
                 ${isSelected ? 'checked' : ''}
                 onchange="dealershipAdmin.toggleProduct('${product.id}')">
          <div style="display:flex;gap:12px;align-items:center;">
            <img src="${product.img}" alt="${product.name}" style="width:50px;height:50px;object-fit:cover;border-radius:6px;">
            <div>
              <strong>${product.name}</strong>
              <p style="font-size:0.85rem;color:var(--gray-600);margin:4px 0 0;">${product.tag}</p>
            </div>
          </div>
        </label>
      `;
    }).join('');
  }

  // Render videos
  function renderVideos() {
    const container = document.getElementById('videosList');
    const videos = dealershipData?.videoSection?.videos || [];
    
    container.innerHTML = videos.map((video, index) => `
      <div class="builder-card" data-video-id="${video.id}">
        <div class="builder-card-header">
          <span class="builder-card-title">Video ${index + 1}: ${video.title || 'Untitled'}</span>
          <div class="builder-card-actions">
            <button type="button" onclick="dealershipAdmin.editVideo('${video.id}')">Edit</button>
            <button type="button" onclick="dealershipAdmin.deleteVideo('${video.id}')">Delete</button>
          </div>
        </div>
      </div>
    `).join('');
  }

  // Render quality cards
  function renderQualityCards() {
    const container = document.getElementById('qualityCardsList');
    const cards = dealershipData?.qualitySection?.cards || [];
    
    container.innerHTML = cards.map((card, index) => `
      <div class="builder-card" data-card-id="${card.id}">
        <div class="builder-card-header">
          <span class="builder-card-title">${card.icon || '✓'} ${card.title || 'Card'}</span>
          <div class="builder-card-actions">
            <button type="button" onclick="dealershipAdmin.editQualityCard('${card.id}')">Edit</button>
            <button type="button" onclick="dealershipAdmin.deleteQualityCard('${card.id}')">Delete</button>
          </div>
        </div>
      </div>
    `).join('');
  }

  // Render timeline
  function renderTimeline() {
    const container = document.getElementById('timelineList');
    const entries = dealershipData?.timeline?.entries || [];
    
    container.innerHTML = entries.map((entry, index) => `
      <div class="builder-card" data-entry-id="${entry.id}">
        <div class="builder-card-header">
          <span class="builder-card-title">${entry.year} - ${entry.title || 'Entry'}</span>
          <div class="builder-card-actions">
            <button type="button" onclick="dealershipAdmin.editTimelineEntry('${entry.id}')">Edit</button>
            <button type="button" onclick="dealershipAdmin.deleteTimelineEntry('${entry.id}')">Delete</button>
          </div>
        </div>
      </div>
    `).join('');
  }

  // Render testimonials
  function renderTestimonials() {
    const container = document.getElementById('testimonialsList');
    const items = dealershipData?.testimonials?.items || [];
    
    container.innerHTML = items.map((item, index) => `
      <div class="builder-card" data-testimonial-id="${item.id}">
        <div class="builder-card-header">
          <span class="builder-card-title">${item.name || 'Testimonial'} - ${item.location || ''}</span>
          <div class="builder-card-actions">
            <button type="button" onclick="dealershipAdmin.editTestimonial('${item.id}')">Edit</button>
            <button type="button" onclick="dealershipAdmin.deleteTestimonial('${item.id}')">Delete</button>
          </div>
        </div>
      </div>
    `).join('');
  }

  // Update dashboard statistics
  async function updateDashboardStats() {
    document.getElementById('dealershipStatusBadge').textContent = dealershipData?.status || 'Draft';
    
    let sectionsCount = 0;
    if (dealershipData?.heroCarousel?.enabled) sectionsCount++;
    if (dealershipData?.trustStatistics?.enabled) sectionsCount++;
    if (dealershipData?.investmentSection?.enabled) sectionsCount++;
    if (dealershipData?.productCarousel?.enabled) sectionsCount++;
    if (dealershipData?.videoSection?.enabled) sectionsCount++;
    if (dealershipData?.qualitySection?.enabled) sectionsCount++;
    if (dealershipData?.timeline?.enabled) sectionsCount++;
    if (dealershipData?.testimonials?.enabled) sectionsCount++;
    sectionsCount += (dealershipData?.contentSections || []).filter(s => s.enabled).length;
    
    document.getElementById('dealershipSectionsCount').textContent = sectionsCount;
    document.getElementById('dealershipProductsCount').textContent = (dealershipData?.productCarousel?.selectedProducts || []).length;
    
    // Get leads count
    try {
      const response = await fetch('/api/admin/dealership-leads');
      if (response.ok) {
        const leads = await response.json();
        document.getElementById('dealershipLeadsCount').textContent = leads.length || 0;
      }
    } catch (error) {
      console.error('Error loading leads count:', error);
    }
  }

  // Setup tab switching
  function setupTabSwitching() {
    // Dealership tabs
    document.querySelectorAll('.dealership-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        const targetTab = tab.dataset.dealershipTab;
        document.querySelectorAll('.dealership-tab').forEach(t => t.classList.remove('active'));
        document.querySelectorAll('.dealership-tab-panel').forEach(p => p.classList.remove('active'));
        tab.classList.add('active');
        document.getElementById(targetTab)?.classList.add('active');
      });
    });

    // Code editor tabs
    document.querySelectorAll('.code-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        const targetPanel = tab.dataset.codeTab;
        document.querySelectorAll('.code-tab').forEach(t => t.classList.remove('active'));
        document.querySelectorAll('.code-editor-panel').forEach(p => p.classList.remove('active'));
        tab.classList.add('active');
        document.getElementById(targetPanel)?.classList.add('active');
      });
    });
  }

  // Setup event listeners
  function setupEventListeners() {
    // Save button
    document.getElementById('saveDealershipButton')?.addEventListener('click', saveDealershipData);
    
    // Preview button
    document.getElementById('previewDealershipButton')?.addEventListener('click', previewDealershipPage);
    
    // Add buttons
    document.getElementById('addDealerHeroSlide')?.addEventListener('click', addHeroSlide);
    document.getElementById('addTrustStat')?.addEventListener('click', addTrustStat);
    document.getElementById('addDealerContentSection')?.addEventListener('click', addContentSection);
    document.getElementById('addVideo')?.addEventListener('click', addVideo);
    document.getElementById('addQualityCard')?.addEventListener('click', addQualityCard);
    document.getElementById('addTimelineEntry')?.addEventListener('click', addTimelineEntry);
    document.getElementById('addTestimonial')?.addEventListener('click', addTestimonial);
    
    // View leads button
    document.getElementById('viewDealershipLeads')?.addEventListener('click', viewLeads);
    
    // Mark as dirty on any input change
    document.querySelectorAll('#panel-dealership input, #panel-dealership textarea, #panel-dealership select').forEach(input => {
      input.addEventListener('change', () => isDirty = true);
    });
  }

  // Setup code editors
  function setupCodeEditors() {
    // Initialize CodeMirror if available
    if (typeof CodeMirror !== 'undefined') {
      // HTML Editor
      if (document.getElementById('dealershipCustomHTML')) {
        const htmlEditor = CodeMirror.fromTextArea(document.getElementById('dealershipCustomHTML'), {
          mode: 'htmlmixed',
          lineNumbers: true,
          theme: 'eclipse'
        });
        htmlEditor.on('change', () => isDirty = true);
      }
      
      // CSS Editor
      if (document.getElementById('dealershipCustomCSS')) {
        const cssEditor = CodeMirror.fromTextArea(document.getElementById('dealershipCustomCSS'), {
          mode: 'css',
          lineNumbers: true,
          theme: 'eclipse'
        });
        cssEditor.on('change', () => isDirty = true);
      }
      
      // JS Editor
      if (document.getElementById('dealershipCustomJS')) {
        const jsEditor = CodeMirror.fromTextArea(document.getElementById('dealershipCustomJS'), {
          mode: 'javascript',
          lineNumbers: true,
          theme: 'eclipse'
        });
        jsEditor.on('change', () => isDirty = true);
      }
    }
  }

  // Save dealership data
  async function saveDealershipData() {
    try {
      // Collect all data from form
      const data = collectDealershipData();
      
      const response = await fetch('/api/admin/dealership-page', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      
      if (response.ok) {
        dealershipData = data;
        isDirty = false;
        showMessage('Dealership page saved successfully!');
        updateDashboardStats();
      } else {
        showMessage('Error saving dealership page', true);
      }
    } catch (error) {
      console.error('Error saving:', error);
      showMessage('Error saving dealership page', true);
    }
  }

  // Collect all form data
  function collectDealershipData() {
    const data = { ...dealershipData };
    
    // Update all fields
    data.customSlug = document.getElementById('dealershipCustomSlug').value;
    data.status = 'published';
    data.lastModified = new Date().toISOString();
    
    // Hero
    data.heroCarousel = data.heroCarousel || {};
    data.heroCarousel.enabled = document.getElementById('dealerHeroEnabled').checked;
    data.heroCarousel.autoplay = document.getElementById('dealerHeroAutoplay').checked;
    data.heroCarousel.autoplaySpeed = parseInt(document.getElementById('dealerHeroSpeed').value);
    
    // Trust Stats
    data.trustStatistics = data.trustStatistics || {};
    data.trustStatistics.enabled = document.getElementById('trustStatsEnabled').checked;
    data.trustStatistics.heading = document.getElementById('trustStatsHeading').value;
    data.trustStatistics.subheading = document.getElementById('trustStatsSubheading').value;
    
    // Investment
    data.investmentSection = data.investmentSection || {};
    data.investmentSection.enabled = document.getElementById('investmentEnabled').checked;
    data.investmentSection.heading = document.getElementById('investmentHeading').value;
    data.investmentSection.subheading = document.getElementById('investmentSubheading').value;
    data.investmentSection.badge = document.getElementById('investmentBadge').value;
    data.investmentSection.investment = document.getElementById('investmentAmount').value;
    data.investmentSection.stockPackage = document.getElementById('investmentStock').value;
    data.investmentSection.description = document.getElementById('investmentDescription').value;
    data.investmentSection.benefits = document.getElementById('investmentBenefits').value.split('\n').filter(b => b.trim());
    
    // Products
    data.productCarousel = data.productCarousel || {};
    data.productCarousel.enabled = document.getElementById('productsCarouselEnabled').checked;
    data.productCarousel.heading = document.getElementById('productsCarouselHeading').value;
    data.productCarousel.subheading = document.getElementById('productsCarouselSubheading').value;
    data.productCarousel.perViewDesktop = parseInt(document.getElementById('productsPerViewDesktop').value);
    data.productCarousel.perViewTablet = parseInt(document.getElementById('productsPerViewTablet').value);
    data.productCarousel.perViewMobile = parseInt(document.getElementById('productsPerViewMobile').value);
    data.productCarousel.autoplay = document.getElementById('productsCarouselAutoplay').checked;
    
    // Get selected products
    const selectedProducts = [];
    document.querySelectorAll('#productsSelectionList input[type="checkbox"]:checked').forEach(checkbox => {
      selectedProducts.push(checkbox.value);
    });
    data.productCarousel.selectedProducts = selectedProducts;
    
    // Videos
    data.videoSection = data.videoSection || {};
    data.videoSection.enabled = document.getElementById('videoSectionEnabled').checked;
    data.videoSection.heading = document.getElementById('videoSectionHeading').value;
    data.videoSection.subheading = document.getElementById('videoSectionSubheading').value;
    
    // Quality
    data.qualitySection = data.qualitySection || {};
    data.qualitySection.enabled = document.getElementById('qualitySectionEnabled').checked;
    data.qualitySection.heading = document.getElementById('qualitySectionHeading').value;
    data.qualitySection.subheading = document.getElementById('qualitySectionSubheading').value;
    
    // Timeline
    data.timeline = data.timeline || {};
    data.timeline.enabled = document.getElementById('timelineEnabled').checked;
    data.timeline.heading = document.getElementById('timelineHeading').value;
    data.timeline.subheading = document.getElementById('timelineSubheading').value;
    
    // Testimonials
    data.testimonials = data.testimonials || {};
    data.testimonials.enabled = document.getElementById('testimonialsEnabled').checked;
    data.testimonials.heading = document.getElementById('testimonialsHeading').value;
    data.testimonials.subheading = document.getElementById('testimonialsSubheading').value;
    
    // Form
    data.dealershipForm = data.dealershipForm || {};
    data.dealershipForm.enabled = document.getElementById('formEnabled').checked;
    data.dealershipForm.heading = document.getElementById('formHeading').value;
    data.dealershipForm.subheading = document.getElementById('formSubheading').value;
    data.dealershipForm.submitButtonText = document.getElementById('formSubmitButtonText').value;
    data.dealershipForm.leadSourceTracking = document.getElementById('formSourceTracking').checked;
    data.dealershipForm.successMessage = document.getElementById('formSuccessMessage').value;
    
    // Custom Code
    data.customHTML = document.getElementById('dealershipCustomHTML').value;
    data.customCSS = document.getElementById('dealershipCustomCSS').value;
    data.customJS = document.getElementById('dealershipCustomJS').value;
    
    // SEO
    data.seo = data.seo || {};
    data.seo.title = document.getElementById('dealerSEOTitle').value;
    data.seo.metaDescription = document.getElementById('dealerMetaDescription').value;
    data.seo.focusKeywords = document.getElementById('dealerFocusKeywords').value.split(',').map(k => k.trim()).filter(k => k);
    data.seo.canonicalUrl = document.getElementById('dealerCanonicalUrl').value;
    data.seo.robots = {
      index: document.getElementById('dealerRobotsIndex').value === 'index',
      follow: document.getElementById('dealerRobotsFollow').value === 'follow'
    };
    data.seo.ogTitle = document.getElementById('dealerOGTitle').value;
    data.seo.ogDescription = document.getElementById('dealerOGDescription').value;
    data.seo.ogImage = document.getElementById('dealerOGImage').value;
    
    return data;
  }

  // Preview dealership page
  function previewDealershipPage() {
    const slug = dealershipData?.customSlug || dealershipData?.slug || '/dealership-landing';
    window.open(slug, '_blank');
  }

  // View leads
  function viewLeads() {
    window.open('/api/admin/dealership-leads', '_blank');
  }

  // Add/Edit/Delete functions (simplified - would show modal dialogs in production)
  function addHeroSlide() {
    const newSlide = {
      id: 'hero-' + Date.now(),
      enabled: true,
      desktopImage: '',
      mobileImage: '',
      headline: 'New Hero Slide',
      subheadline: '',
      description: '',
      badge: '',
      primaryCTA: { text: 'Apply Now', action: 'scroll-to-form', link: '#dealership-application-form' },
      secondaryCTA: { text: '', action: '', link: '' },
      whatsappCTA: { enabled: false, number: '', message: '' },
      textAlignment: 'left',
      overlay: true
    };
    dealershipData.heroCarousel = dealershipData.heroCarousel || { slides: [] };
    dealershipData.heroCarousel.slides.push(newSlide);
    renderHeroSlides();
    isDirty = true;
  }

  function addTrustStat() {
    const newStat = {
      id: 'stat-' + Date.now(),
      icon: '📊',
      number: '100+',
      label: 'New Statistic',
      enabled: true
    };
    dealershipData.trustStatistics = dealershipData.trustStatistics || { stats: [] };
    dealershipData.trustStatistics.stats.push(newStat);
    renderTrustStats();
    isDirty = true;
  }

  function addContentSection() {
    const newSection = {
      id: 'section-' + Date.now(),
      type: 'features',
      enabled: true,
      order: (dealershipData.contentSections || []).length + 1,
      heading: 'New Section',
      subheading: '',
      description: '',
      cards: [],
      customHTML: '',
      customCSS: '',
      customJS: '',
      cta: { enabled: true, heading: '', description: '', primaryButtonText: 'Apply Now', primaryButtonAction: 'scroll-to-form' }
    };
    dealershipData.contentSections = dealershipData.contentSections || [];
    dealershipData.contentSections.push(newSection);
    renderContentSections();
    isDirty = true;
  }

  function addVideo() {
    const newVideo = {
      id: 'video-' + Date.now(),
      type: 'youtube',
      url: '',
      thumbnail: '',
      title: 'New Video',
      description: '',
      enabled: true
    };
    dealershipData.videoSection = dealershipData.videoSection || { videos: [] };
    dealershipData.videoSection.videos.push(newVideo);
    renderVideos();
    isDirty = true;
  }

  function addQualityCard() {
    const newCard = {
      id: 'quality-' + Date.now(),
      icon: '✓',
      title: 'Quality Point',
      description: '',
      enabled: true
    };
    dealershipData.qualitySection = dealershipData.qualitySection || { cards: [] };
    dealershipData.qualitySection.cards.push(newCard);
    renderQualityCards();
    isDirty = true;
  }

  function addTimelineEntry() {
    const newEntry = {
      id: 'timeline-' + Date.now(),
      year: new Date().getFullYear().toString(),
      title: 'New Milestone',
      description: '',
      image: '',
      enabled: true
    };
    dealershipData.timeline = dealershipData.timeline || { entries: [] };
    dealershipData.timeline.entries.push(newEntry);
    renderTimeline();
    isDirty = true;
  }

  function addTestimonial() {
    const newTestimonial = {
      id: 'testimonial-' + Date.now(),
      name: 'Dealer Name',
      location: 'City, State',
      photo: '',
      rating: 5,
      text: '',
      videoUrl: '',
      enabled: true
    };
    dealershipData.testimonials = dealershipData.testimonials || { items: [] };
    dealershipData.testimonials.items.push(newTestimonial);
    renderTestimonials();
    isDirty = true;
  }

  function toggleProduct(productId) {
    isDirty = true;
  }

  // Show message helper
  function showMessage(message, isError = false) {
    const messageEl = document.getElementById('adminMessage');
    if (messageEl) {
      messageEl.textContent = message;
      messageEl.style.color = isError ? 'var(--red-600)' : 'var(--green-700)';
      setTimeout(() => { messageEl.textContent = ''; }, 3000);
    }
  }

  // Get default dealership data
  async function getDefaultDealershipData() {
    const response = await fetch('/data/dealership-page.json');
    return await response.json();
  }

  // Public API
  window.dealershipAdmin = {
    init: initDealershipAdmin,
    editHeroSlide: (id) => console.log('Edit hero slide:', id),
    deleteHeroSlide: (id) => console.log('Delete hero slide:', id),
    editTrustStat: (id) => console.log('Edit trust stat:', id),
    deleteTrustStat: (id) => console.log('Delete trust stat:', id),
    editContentSection: (id) => console.log('Edit section:', id),
    deleteContentSection: (id) => console.log('Delete section:', id),
    editVideo: (id) => console.log('Edit video:', id),
    deleteVideo: (id) => console.log('Delete video:', id),
    editQualityCard: (id) => console.log('Edit quality card:', id),
    deleteQualityCard: (id) => console.log('Delete quality card:', id),
    editTimelineEntry: (id) => console.log('Edit timeline:', id),
    deleteTimelineEntry: (id) => console.log('Delete timeline:', id),
    editTestimonial: (id) => console.log('Edit testimonial:', id),
    deleteTestimonial: (id) => console.log('Delete testimonial:', id),
    toggleProduct: toggleProduct
  };

  // Initialize when panel is shown
  document.addEventListener('DOMContentLoaded', () => {
    const dealershipPanelBtn = document.querySelector('[data-panel="panel-dealership"]');
    if (dealershipPanelBtn) {
      dealershipPanelBtn.addEventListener('click', () => {
        setTimeout(initDealershipAdmin, 100);
      });
    }
  });

})();
