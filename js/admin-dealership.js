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
    editHeroSlide: (id) => dealershipModals.openHeroSlideModal(id),
    deleteHeroSlide: (id) => deleteHeroSlide(id),
    editTrustStat: (id) => dealershipModals.openTrustStatModal(id),
    deleteTrustStat: (id) => deleteTrustStat(id),
    editContentSection: (id) => dealershipModals.openContentSectionModal(id),
    deleteContentSection: (id) => deleteContentSection(id),
    editVideo: (id) => dealershipModals.openVideoModal(id),
    deleteVideo: (id) => deleteVideo(id),
    editQualityCard: (id) => dealershipModals.openQualityCardModal(id),
    deleteQualityCard: (id) => deleteQualityCard(id),
    editTimelineEntry: (id) => dealershipModals.openTimelineModal(id),
    deleteTimelineEntry: (id) => deleteTimelineEntry(id),
    editTestimonial: (id) => dealershipModals.openTestimonialModal(id),
    deleteTestimonial: (id) => deleteTestimonial(id),
    toggleProduct: toggleProduct
  };

  // Delete functions
  function deleteHeroSlide(id) {
    if (!confirm('Delete this hero slide?')) return;
    dealershipData.heroCarousel.slides = dealershipData.heroCarousel.slides.filter(s => s.id !== id);
    renderHeroSlides();
    isDirty = true;
  }

  function deleteTrustStat(id) {
    if (!confirm('Delete this statistic?')) return;
    dealershipData.trustStatistics.stats = dealershipData.trustStatistics.stats.filter(s => s.id !== id);
    renderTrustStats();
    isDirty = true;
  }

  function deleteContentSection(id) {
    if (!confirm('Delete this section?')) return;
    dealershipData.contentSections = dealershipData.contentSections.filter(s => s.id !== id);
    renderContentSections();
    isDirty = true;
  }

  function deleteVideo(id) {
    if (!confirm('Delete this video?')) return;
    dealershipData.videoSection.videos = dealershipData.videoSection.videos.filter(v => v.id !== id);
    renderVideos();
    isDirty = true;
  }

  function deleteQualityCard(id) {
    if (!confirm('Delete this quality card?')) return;
    dealershipData.qualitySection.cards = dealershipData.qualitySection.cards.filter(c => c.id !== id);
    renderQualityCards();
    isDirty = true;
  }

  function deleteTimelineEntry(id) {
    if (!confirm('Delete this timeline entry?')) return;
    dealershipData.timeline.entries = dealershipData.timeline.entries.filter(e => e.id !== id);
    renderTimeline();
    isDirty = true;
  }

  function deleteTestimonial(id) {
    if (!confirm('Delete this testimonial?')) return;
    dealershipData.testimonials.items = dealershipData.testimonials.items.filter(t => t.id !== id);
    renderTestimonials();
    isDirty = true;
  }

  // Modal Management System
  window.dealershipModals = {
    overlay: null,
    currentCallback: null,

    init() {
      this.overlay = document.getElementById('dealership-modal-overlay');
      document.getElementById('modal-save-btn').addEventListener('click', () => {
        if (this.currentCallback) this.currentCallback();
      });
      // Close on overlay click
      this.overlay.addEventListener('click', (e) => {
        if (e.target === this.overlay) this.close();
      });
      // Close on ESC key
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && this.overlay.classList.contains('active')) this.close();
      });
    },

    open(title, bodyHTML, saveCallback) {
      document.getElementById('modal-title').textContent = title;
      document.getElementById('modal-body').innerHTML = bodyHTML;
      this.currentCallback = saveCallback;
      this.overlay.classList.add('active');
    },

    close() {
      this.overlay.classList.remove('active');
      this.currentCallback = null;
    },

    // Hero Slide Modal
    openHeroSlideModal(id) {
      const slide = dealershipData.heroCarousel.slides.find(s => s.id === id);
      if (!slide) return;

      const bodyHTML = `
        <div class="modal-form-grid">
          <div class="modal-checkbox-group">
            <input type="checkbox" id="edit-slide-enabled" ${slide.enabled ? 'checked' : ''}>
            <label for="edit-slide-enabled">Enable This Slide</label>
          </div>
          <div class="modal-form-group">
            <label>Desktop Image URL</label>
            <input type="text" id="edit-slide-desktop-image" value="${slide.desktopImage || ''}" placeholder="https://...">
          </div>
          <div class="modal-form-group">
            <label>Mobile Image URL</label>
            <input type="text" id="edit-slide-mobile-image" value="${slide.mobileImage || ''}" placeholder="https://...">
          </div>
          <div class="modal-form-group">
            <label>Headline</label>
            <input type="text" id="edit-slide-headline" value="${slide.headline || ''}" placeholder="Main headline">
          </div>
          <div class="modal-form-group">
            <label>Subheadline</label>
            <input type="text" id="edit-slide-subheadline" value="${slide.subheadline || ''}" placeholder="Subheadline">
          </div>
          <div class="modal-form-group">
            <label>Description</label>
            <textarea id="edit-slide-description" placeholder="Additional description">${slide.description || ''}</textarea>
          </div>
          <div class="modal-form-group">
            <label>Badge Text (Optional)</label>
            <input type="text" id="edit-slide-badge" value="${slide.badge || ''}" placeholder="e.g., 35 Years Legacy">
          </div>
          <div class="modal-form-group">
            <label>Primary CTA Text</label>
            <input type="text" id="edit-slide-primary-text" value="${slide.primaryCTA?.text || ''}" placeholder="Apply Now">
          </div>
          <div class="modal-form-group">
            <label>Primary CTA Link</label>
            <input type="text" id="edit-slide-primary-link" value="${slide.primaryCTA?.link || '#dealership-application-form'}" placeholder="#dealership-application-form">
          </div>
          <div class="modal-form-group">
            <label>Secondary CTA Text (Optional)</label>
            <input type="text" id="edit-slide-secondary-text" value="${slide.secondaryCTA?.text || ''}" placeholder="Call Now">
          </div>
          <div class="modal-form-group">
            <label>Secondary CTA Link</label>
            <input type="text" id="edit-slide-secondary-link" value="${slide.secondaryCTA?.link || ''}" placeholder="tel:+919795988988">
          </div>
          <div class="modal-form-group">
            <label>Text Alignment</label>
            <select id="edit-slide-alignment">
              <option value="left" ${slide.textAlignment === 'left' ? 'selected' : ''}>Left</option>
              <option value="center" ${slide.textAlignment === 'center' ? 'selected' : ''}>Center</option>
              <option value="right" ${slide.textAlignment === 'right' ? 'selected' : ''}>Right</option>
            </select>
          </div>
          <div class="modal-checkbox-group">
            <input type="checkbox" id="edit-slide-overlay" ${slide.overlay !== false ? 'checked' : ''}>
            <label for="edit-slide-overlay">Show Dark Overlay</label>
          </div>
        </div>
      `;

      this.open('Edit Hero Slide', bodyHTML, () => {
        slide.enabled = document.getElementById('edit-slide-enabled').checked;
        slide.desktopImage = document.getElementById('edit-slide-desktop-image').value;
        slide.mobileImage = document.getElementById('edit-slide-mobile-image').value;
        slide.headline = document.getElementById('edit-slide-headline').value;
        slide.subheadline = document.getElementById('edit-slide-subheadline').value;
        slide.description = document.getElementById('edit-slide-description').value;
        slide.badge = document.getElementById('edit-slide-badge').value;
        slide.primaryCTA.text = document.getElementById('edit-slide-primary-text').value;
        slide.primaryCTA.link = document.getElementById('edit-slide-primary-link').value;
        slide.secondaryCTA.text = document.getElementById('edit-slide-secondary-text').value;
        slide.secondaryCTA.link = document.getElementById('edit-slide-secondary-link').value;
        slide.textAlignment = document.getElementById('edit-slide-alignment').value;
        slide.overlay = document.getElementById('edit-slide-overlay').checked;
        
        renderHeroSlides();
        isDirty = true;
        this.close();
        showMessage('Hero slide updated!');
      });
    },

    // Trust Stat Modal
    openTrustStatModal(id) {
      const stat = dealershipData.trustStatistics.stats.find(s => s.id === id);
      if (!stat) return;

      const bodyHTML = `
        <div class="modal-form-grid">
          <div class="modal-checkbox-group">
            <input type="checkbox" id="edit-stat-enabled" ${stat.enabled ? 'checked' : ''}>
            <label for="edit-stat-enabled">Enable This Statistic</label>
          </div>
          <div class="modal-form-group">
            <label>Icon (Emoji)</label>
            <input type="text" id="edit-stat-icon" value="${stat.icon || ''}" placeholder="🏆" maxlength="2">
          </div>
          <div class="modal-form-group">
            <label>Number</label>
            <input type="text" id="edit-stat-number" value="${stat.number || ''}" placeholder="35+">
          </div>
          <div class="modal-form-group">
            <label>Label</label>
            <input type="text" id="edit-stat-label" value="${stat.label || ''}" placeholder="Years of Experience">
          </div>
        </div>
      `;

      this.open('Edit Trust Statistic', bodyHTML, () => {
        stat.enabled = document.getElementById('edit-stat-enabled').checked;
        stat.icon = document.getElementById('edit-stat-icon').value;
        stat.number = document.getElementById('edit-stat-number').value;
        stat.label = document.getElementById('edit-stat-label').value;
        
        renderTrustStats();
        isDirty = true;
        this.close();
        showMessage('Statistic updated!');
      });
    },

    // Content Section Modal
    openContentSectionModal(id) {
      const section = dealershipData.contentSections.find(s => s.id === id);
      if (!section) return;

      const cardsHTML = (section.cards || []).map((card, index) => `
        <div class="modal-card-item" data-card-index="${index}">
          <input type="text" class="card-icon" value="${card.icon || ''}" placeholder="Icon 🎯" style="width:100%;margin-bottom:8px;">
          <input type="text" class="card-title" value="${card.title || ''}" placeholder="Card Title" style="width:100%;margin-bottom:8px;">
          <textarea class="card-description" placeholder="Card Description" style="width:100%;min-height:60px;">${card.description || ''}</textarea>
          <button type="button" onclick="this.parentElement.remove()" style="margin-top:8px;padding:6px 12px;background:#fee;color:#dc2626;border:none;border-radius:6px;cursor:pointer;">Remove Card</button>
        </div>
      `).join('');

      const bodyHTML = `
        <div class="modal-form-grid">
          <div class="modal-checkbox-group">
            <input type="checkbox" id="edit-section-enabled" ${section.enabled ? 'checked' : ''}>
            <label for="edit-section-enabled">Enable This Section</label>
          </div>
          <div class="modal-form-group">
            <label>Section Heading</label>
            <input type="text" id="edit-section-heading" value="${section.heading || ''}" placeholder="Section Heading">
          </div>
          <div class="modal-form-group">
            <label>Subheading</label>
            <input type="text" id="edit-section-subheading" value="${section.subheading || ''}" placeholder="Subheading">
          </div>
          <div class="modal-form-group">
            <label>Description</label>
            <textarea id="edit-section-description" placeholder="Section description">${section.description || ''}</textarea>
          </div>
          <div class="modal-form-group">
            <label>Feature Cards</label>
            <div class="modal-cards-list" id="section-cards-list">${cardsHTML}</div>
            <button type="button" class="modal-add-card-btn" onclick="dealershipModals.addSectionCard()">+ Add Feature Card</button>
          </div>
        </div>
      `;

      this.open('Edit Content Section', bodyHTML, () => {
        section.enabled = document.getElementById('edit-section-enabled').checked;
        section.heading = document.getElementById('edit-section-heading').value;
        section.subheading = document.getElementById('edit-section-subheading').value;
        section.description = document.getElementById('edit-section-description').value;
        
        // Collect cards
        const cards = [];
        document.querySelectorAll('#section-cards-list .modal-card-item').forEach(item => {
          cards.push({
            id: 'card-' + Date.now() + Math.random(),
            icon: item.querySelector('.card-icon').value,
            title: item.querySelector('.card-title').value,
            description: item.querySelector('.card-description').value
          });
        });
        section.cards = cards;
        
        renderContentSections();
        isDirty = true;
        this.close();
        showMessage('Section updated!');
      });
    },

    addSectionCard() {
      const container = document.getElementById('section-cards-list');
      const newCard = document.createElement('div');
      newCard.className = 'modal-card-item';
      newCard.innerHTML = `
        <input type="text" class="card-icon" placeholder="Icon 🎯" style="width:100%;margin-bottom:8px;">
        <input type="text" class="card-title" placeholder="Card Title" style="width:100%;margin-bottom:8px;">
        <textarea class="card-description" placeholder="Card Description" style="width:100%;min-height:60px;"></textarea>
        <button type="button" onclick="this.parentElement.remove()" style="margin-top:8px;padding:6px 12px;background:#fee;color:#dc2626;border:none;border-radius:6px;cursor:pointer;">Remove Card</button>
      `;
      container.appendChild(newCard);
    },

    // Video Modal
    openVideoModal(id) {
      const video = dealershipData.videoSection.videos.find(v => v.id === id);
      if (!video) return;

      const bodyHTML = `
        <div class="modal-form-grid">
          <div class="modal-checkbox-group">
            <input type="checkbox" id="edit-video-enabled" ${video.enabled ? 'checked' : ''}>
            <label for="edit-video-enabled">Enable This Video</label>
          </div>
          <div class="modal-form-group">
            <label>Video Type</label>
            <select id="edit-video-type">
              <option value="youtube" ${video.type === 'youtube' ? 'selected' : ''}>YouTube</option>
              <option value="local" ${video.type === 'local' ? 'selected' : ''}>Local Video</option>
            </select>
          </div>
          <div class="modal-form-group">
            <label>Video URL</label>
            <input type="text" id="edit-video-url" value="${video.url || ''}" placeholder="https://www.youtube.com/watch?v=...">
          </div>
          <div class="modal-form-group">
            <label>Thumbnail Image URL (Optional)</label>
            <input type="text" id="edit-video-thumbnail" value="${video.thumbnail || ''}" placeholder="https://...">
          </div>
          <div class="modal-form-group">
            <label>Video Title</label>
            <input type="text" id="edit-video-title" value="${video.title || ''}" placeholder="Video Title">
          </div>
          <div class="modal-form-group">
            <label>Description</label>
            <textarea id="edit-video-description" placeholder="Video description">${video.description || ''}</textarea>
          </div>
        </div>
      `;

      this.open('Edit Video', bodyHTML, () => {
        video.enabled = document.getElementById('edit-video-enabled').checked;
        video.type = document.getElementById('edit-video-type').value;
        video.url = document.getElementById('edit-video-url').value;
        video.thumbnail = document.getElementById('edit-video-thumbnail').value;
        video.title = document.getElementById('edit-video-title').value;
        video.description = document.getElementById('edit-video-description').value;
        
        renderVideos();
        isDirty = true;
        this.close();
        showMessage('Video updated!');
      });
    },

    // Quality Card Modal
    openQualityCardModal(id) {
      const card = dealershipData.qualitySection.cards.find(c => c.id === id);
      if (!card) return;

      const bodyHTML = `
        <div class="modal-form-grid">
          <div class="modal-checkbox-group">
            <input type="checkbox" id="edit-quality-enabled" ${card.enabled ? 'checked' : ''}>
            <label for="edit-quality-enabled">Enable This Card</label>
          </div>
          <div class="modal-form-group">
            <label>Icon (Emoji)</label>
            <input type="text" id="edit-quality-icon" value="${card.icon || ''}" placeholder="🔬" maxlength="2">
          </div>
          <div class="modal-form-group">
            <label>Title</label>
            <input type="text" id="edit-quality-title" value="${card.title || ''}" placeholder="Quality Point">
          </div>
          <div class="modal-form-group">
            <label>Description</label>
            <textarea id="edit-quality-description" placeholder="Description">${card.description || ''}</textarea>
          </div>
        </div>
      `;

      this.open('Edit Quality Card', bodyHTML, () => {
        card.enabled = document.getElementById('edit-quality-enabled').checked;
        card.icon = document.getElementById('edit-quality-icon').value;
        card.title = document.getElementById('edit-quality-title').value;
        card.description = document.getElementById('edit-quality-description').value;
        
        renderQualityCards();
        isDirty = true;
        this.close();
        showMessage('Quality card updated!');
      });
    },

    // Timeline Entry Modal
    openTimelineModal(id) {
      const entry = dealershipData.timeline.entries.find(e => e.id === id);
      if (!entry) return;

      const bodyHTML = `
        <div class="modal-form-grid">
          <div class="modal-checkbox-group">
            <input type="checkbox" id="edit-timeline-enabled" ${entry.enabled ? 'checked' : ''}>
            <label for="edit-timeline-enabled">Enable This Entry</label>
          </div>
          <div class="modal-form-group">
            <label>Year</label>
            <input type="text" id="edit-timeline-year" value="${entry.year || ''}" placeholder="2026">
          </div>
          <div class="modal-form-group">
            <label>Title</label>
            <input type="text" id="edit-timeline-title" value="${entry.title || ''}" placeholder="Milestone Title">
          </div>
          <div class="modal-form-group">
            <label>Description</label>
            <textarea id="edit-timeline-description" placeholder="Description">${entry.description || ''}</textarea>
          </div>
          <div class="modal-form-group">
            <label>Image URL (Optional)</label>
            <input type="text" id="edit-timeline-image" value="${entry.image || ''}" placeholder="https://...">
          </div>
        </div>
      `;

      this.open('Edit Timeline Entry', bodyHTML, () => {
        entry.enabled = document.getElementById('edit-timeline-enabled').checked;
        entry.year = document.getElementById('edit-timeline-year').value;
        entry.title = document.getElementById('edit-timeline-title').value;
        entry.description = document.getElementById('edit-timeline-description').value;
        entry.image = document.getElementById('edit-timeline-image').value;
        
        renderTimeline();
        isDirty = true;
        this.close();
        showMessage('Timeline entry updated!');
      });
    },

    // Testimonial Modal
    openTestimonialModal(id) {
      const testimonial = dealershipData.testimonials.items.find(t => t.id === id);
      if (!testimonial) return;

      const bodyHTML = `
        <div class="modal-form-grid">
          <div class="modal-checkbox-group">
            <input type="checkbox" id="edit-testimonial-enabled" ${testimonial.enabled ? 'checked' : ''}>
            <label for="edit-testimonial-enabled">Enable This Testimonial</label>
          </div>
          <div class="modal-form-group">
            <label>Dealer Name</label>
            <input type="text" id="edit-testimonial-name" value="${testimonial.name || ''}" placeholder="Rajesh Kumar">
          </div>
          <div class="modal-form-group">
            <label>Location</label>
            <input type="text" id="edit-testimonial-location" value="${testimonial.location || ''}" placeholder="Meerut, UP">
          </div>
          <div class="modal-form-group">
            <label>Photo URL</label>
            <input type="text" id="edit-testimonial-photo" value="${testimonial.photo || ''}" placeholder="https://...">
          </div>
          <div class="modal-form-group">
            <label>Rating (1-5)</label>
            <input type="number" id="edit-testimonial-rating" value="${testimonial.rating || 5}" min="1" max="5">
          </div>
          <div class="modal-form-group">
            <label>Testimonial Text</label>
            <textarea id="edit-testimonial-text" placeholder="Testimonial text" style="min-height:120px;">${testimonial.text || ''}</textarea>
          </div>
          <div class="modal-form-group">
            <label>Video URL (Optional)</label>
            <input type="text" id="edit-testimonial-video" value="${testimonial.videoUrl || ''}" placeholder="https://...">
          </div>
        </div>
      `;

      this.open('Edit Testimonial', bodyHTML, () => {
        testimonial.enabled = document.getElementById('edit-testimonial-enabled').checked;
        testimonial.name = document.getElementById('edit-testimonial-name').value;
        testimonial.location = document.getElementById('edit-testimonial-location').value;
        testimonial.photo = document.getElementById('edit-testimonial-photo').value;
        testimonial.rating = parseInt(document.getElementById('edit-testimonial-rating').value);
        testimonial.text = document.getElementById('edit-testimonial-text').value;
        testimonial.videoUrl = document.getElementById('edit-testimonial-video').value;
        
        renderTestimonials();
        isDirty = true;
        this.close();
        showMessage('Testimonial updated!');
      });
    }
  };

  // Initialize modals when dealership panel is shown
  document.addEventListener('DOMContentLoaded', () => {
    dealershipModals.init();
    
    const dealershipPanelBtn = document.querySelector('[data-panel="panel-dealership"]');
    if (dealershipPanelBtn) {
      dealershipPanelBtn.addEventListener('click', () => {
        setTimeout(initDealershipAdmin, 100);
      });
    }
  });

})();
