// Dealership Landing Page Frontend Rendering
(function() {
  'use strict';

  let pageData = null;
  let heroCarouselInterval = null;

  // Load and initialize page
  async function init() {
    try {
      // Load dealership page data
      const response = await fetch('/data/dealership-page.json');
      pageData = await response.json();
      
      // Render all sections
      renderPage();
      
      // Initialize components
      initHeroCarousel();
      initStickyMobileCTA();
      initFormSubmission();
      
      // Load header/footer
      loadComponents();
    } catch (error) {
      console.error('Error loading dealership page:', error);
    }
  }

  // Render entire page
  function renderPage() {
    if (!pageData) return;
    
    // Set SEO
    if (pageData.seo) {
      document.title = pageData.seo.title || document.title;
      document.getElementById('page-description')?.setAttribute('content', pageData.seo.metaDescription || '');
    }
    
    // Render sections
    renderHeroCarousel();
    renderTrustStatistics();
    renderInvestmentSection();
    renderContentSections();
    renderProductsCarousel();
    renderVideos();
    renderQuality();
    renderTimeline();
    renderTestimonials();
    renderForm();
    
    // Inject custom code
    injectCustomCode();
  }

  // Render hero carousel
  function renderHeroCarousel() {
    const section = document.getElementById('hero-carousel-section');
    const container = document.getElementById('dealerHeroCarousel');
    const data = pageData.heroCarousel;
    
    if (!data || !data.enabled || !data.slides || data.slides.length === 0) {
      section.style.display = 'none';
      return;
    }
    
    section.style.display = 'block';
    
    const slidesHTML = data.slides.filter(s => s.enabled).map((slide, index) => `
      <div class="hero-slide ${index === 0 ? 'active' : ''}" style="background-image: url('${slide.desktopImage}');">
        ${slide.overlay ? '<div class="hero-overlay"></div>' : ''}
        <div class="hero-content" style="text-align: ${slide.textAlignment || 'left'};">
          ${slide.badge ? `<div class="hero-badge">${escapeHtml(slide.badge)}</div>` : ''}
          <h1 class="hero-title">${escapeHtml(slide.headline)}</h1>
          ${slide.subheadline ? `<p class="hero-subtitle">${escapeHtml(slide.subheadline)}</p>` : ''}
          ${slide.description ? `<p class="hero-description">${escapeHtml(slide.description)}</p>` : ''}
          <div class="hero-cta-group">
            ${slide.primaryCTA?.text ? `<button class="btn-primary hero-cta-primary" onclick="dealershipPage.handleCTA('${slide.primaryCTA.action}', '${slide.primaryCTA.link}', 'hero')">${escapeHtml(slide.primaryCTA.text)}</button>` : ''}
            ${slide.secondaryCTA?.text ? `<button class="btn-call hero-cta-secondary" onclick="dealershipPage.handleCTA('${slide.secondaryCTA.action}', '${slide.secondaryCTA.link}', 'hero')">${escapeHtml(slide.secondaryCTA.text)}</button>` : ''}
          </div>
        </div>
      </div>
    `).join('');
    
    container.innerHTML = slidesHTML;
    
    // Render dots
    const dotsContainer = document.getElementById('dealerHeroDots');
    const dotsHTML = data.slides.filter(s => s.enabled).map((_, index) => 
      `<button class="hero-dot ${index === 0 ? 'active' : ''}" data-slide="${index}"></button>`
    ).join('');
    dotsContainer.innerHTML = dotsHTML;
  }

  // Initialize hero carousel
  function initHeroCarousel() {
    const slides = document.querySelectorAll('.hero-slide');
    const dots = document.querySelectorAll('.hero-dot');
    const prevBtn = document.querySelector('.dealer-prev');
    const nextBtn = document.querySelector('.dealer-next');
    
    if (slides.length <= 1) return;
    
    let currentSlide = 0;
    
    function showSlide(index) {
      slides.forEach(s => s.classList.remove('active'));
      dots.forEach(d => d.classList.remove('active'));
      slides[index]?.classList.add('active');
      dots[index]?.classList.add('active');
      currentSlide = index;
    }
    
    function nextSlide() {
      const next = (currentSlide + 1) % slides.length;
      showSlide(next);
    }
    
    function prevSlide() {
      const prev = (currentSlide - 1 + slides.length) % slides.length;
      showSlide(prev);
    }
    
    // Navigation
    prevBtn?.addEventListener('click', prevSlide);
    nextBtn?.addEventListener('click', nextSlide);
    
    dots.forEach((dot, index) => {
      dot.addEventListener('click', () => showSlide(index));
    });
    
    // Autoplay
    if (pageData.heroCarousel?.autoplay) {
      const speed = pageData.heroCarousel.autoplaySpeed || 5000;
      heroCarouselInterval = setInterval(nextSlide, speed);
      
      // Pause on hover
      document.getElementById('dealerHeroCarousel')?.addEventListener('mouseenter', () => {
        clearInterval(heroCarouselInterval);
      });
      document.getElementById('dealerHeroCarousel')?.addEventListener('mouseleave', () => {
        heroCarouselInterval = setInterval(nextSlide, speed);
      });
    }
  }

  // Render trust statistics
  function renderTrustStatistics() {
    const section = document.getElementById('trust-stats-section');
    const data = pageData.trustStatistics;
    
    if (!data || !data.enabled) {
      section.style.display = 'none';
      return;
    }
    
    section.style.display = 'block';
    document.getElementById('trust-stats-heading').textContent = data.heading || '';
    document.getElementById('trust-stats-subheading').textContent = data.subheading || '';
    
    const grid = document.getElementById('trust-stats-grid');
    const statsHTML = (data.stats || []).filter(s => s.enabled).map(stat => `
      <div class="stat-card">
        <span class="stat-icon">${stat.icon || '📊'}</span>
        <strong class="stat-number">${escapeHtml(stat.number)}</strong>
        <p class="stat-label">${escapeHtml(stat.label)}</p>
      </div>
    `).join('');
    grid.innerHTML = statsHTML;
    
    // Render CTA
    const ctaContainer = document.getElementById('trust-stats-cta');
    ctaContainer.innerHTML = renderCTA(data.cta, 'trust');
  }

  // Render investment section
  function renderInvestmentSection() {
    const section = document.getElementById('investment-section');
    const data = pageData.investmentSection;
    
    if (!data || !data.enabled) {
      section.style.display = 'none';
      return;
    }
    
    section.style.display = 'block';
    
    if (data.badge) {
      document.getElementById('investment-badge').innerHTML = `<span class="badge-icon">💎</span><span class="badge-text">${escapeHtml(data.badge)}</span>`;
    }
    
    document.getElementById('investment-heading').textContent = data.heading || '';
    document.getElementById('investment-subheading').textContent = data.subheading || '';
    document.getElementById('investment-amount').textContent = data.investment || '';
    document.getElementById('investment-package').textContent = data.stockPackage || '';
    document.getElementById('investment-description').textContent = data.description || '';
    
    const benefitsList = document.getElementById('investment-benefits');
    benefitsList.innerHTML = (data.benefits || []).map(b => `<li>${escapeHtml(b)}</li>`).join('');
    
    // Render CTA
    const ctaContainer = document.getElementById('investment-cta');
    ctaContainer.innerHTML = renderCTA(data.cta, 'investment');
  }

  // Render content sections
  function renderContentSections() {
    const container = document.getElementById('content-sections-container');
    const sections = (pageData.contentSections || []).filter(s => s.enabled).sort((a, b) => (a.order || 0) - (b.order || 0));
    
    const html = sections.map(section => `
      <section class="section-wrap ${section.type === 'features' ? '' : 'muted'}" id="content-section-${section.id}">
        <div class="section-header">
          <div class="badge"><span class="badge-icon">✨</span><span class="badge-text">Features</span></div>
          <h2 class="section-title">${escapeHtml(section.heading)}</h2>
          ${section.subheading ? `<p class="section-subtitle">${escapeHtml(section.subheading)}</p>` : ''}
        </div>
        ${section.description ? `<p class="section-description">${escapeHtml(section.description)}</p>` : ''}
        <div class="feature-cards-grid">
          ${(section.cards || []).map(card => `
            <div class="feature-card">
              <span class="feature-icon">${card.icon || '✓'}</span>
              <h3>${escapeHtml(card.title)}</h3>
              <p>${escapeHtml(card.description)}</p>
            </div>
          `).join('')}
        </div>
        ${section.customHTML ? `<div class="custom-section-html">${section.customHTML}</div>` : ''}
        ${section.customCSS ? `<style>${section.customCSS}</style>` : ''}
        ${section.customJS ? `<script>${section.customJS}</script>` : ''}
        <div class="section-cta-container">${renderCTA(section.cta, section.id)}</div>
      </section>
    `).join('');
    
    container.innerHTML = html;
  }

  // Render products carousel
  function renderProductsCarousel() {
    const section = document.getElementById('products-section');
    const data = pageData.productCarousel;
    
    if (!data || !data.enabled) {
      section.style.display = 'none';
      return;
    }
    
    section.style.display = 'block';
    document.getElementById('products-heading').textContent = data.heading || '';
    document.getElementById('products-subheading').textContent = data.subheading || '';
    
    // Get products from global PRODUCTS_DATA
    const allProducts = window.PRODUCTS_DATA || [];
    const selectedProducts = allProducts.filter(p => (data.selectedProducts || []).includes(p.id));
    
    const carousel = document.getElementById('products-carousel');
    const productsHTML = selectedProducts.map(product => `
      <div class="product-card">
        <img src="${product.img}" alt="${escapeHtml(product.name)}" class="product-image">
        <div class="product-content">
          <span class="product-tag">${escapeHtml(product.tag)}</span>
          <h3 class="product-name">${escapeHtml(product.name)}</h3>
          <p class="product-description">${escapeHtml(product.description)}</p>
          <a href="${product.url}" class="btn-call">Know More</a>
        </div>
      </div>
    `).join('');
    carousel.innerHTML = productsHTML;
    
    // Render CTA
    const ctaContainer = document.getElementById('products-cta');
    ctaContainer.innerHTML = renderCTA(data.cta, 'products');
  }

  // Render videos
  function renderVideos() {
    const section = document.getElementById('videos-section');
    const data = pageData.videoSection;
    
    if (!data || !data.enabled) {
      section.style.display = 'none';
      return;
    }
    
    section.style.display = 'block';
    document.getElementById('videos-heading').textContent = data.heading || '';
    document.getElementById('videos-subheading').textContent = data.subheading || '';
    
    const grid = document.getElementById('videos-grid');
    const videosHTML = (data.videos || []).filter(v => v.enabled).map(video => {
      const videoId = extractYouTubeId(video.url);
      return `
        <div class="video-card">
          <div class="video-thumbnail">
            ${videoId ? `<iframe src="https://www.youtube.com/embed/${videoId}" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>` : ''}
          </div>
          <h3>${escapeHtml(video.title)}</h3>
          <p>${escapeHtml(video.description)}</p>
        </div>
      `;
    }).join('');
    grid.innerHTML = videosHTML;
    
    // Render CTA
    const ctaContainer = document.getElementById('videos-cta');
    ctaContainer.innerHTML = renderCTA(data.cta, 'videos');
  }

  // Render quality section
  function renderQuality() {
    const section = document.getElementById('quality-section');
    const data = pageData.qualitySection;
    
    if (!data || !data.enabled) {
      section.style.display = 'none';
      return;
    }
    
    section.style.display = 'block';
    document.getElementById('quality-heading').textContent = data.heading || '';
    document.getElementById('quality-subheading').textContent = data.subheading || '';
    
    const grid = document.getElementById('quality-grid');
    const cardsHTML = (data.cards || []).filter(c => c.enabled).map(card => `
      <div class="quality-card">
        <span class="quality-icon">${card.icon || '✓'}</span>
        <h3>${escapeHtml(card.title)}</h3>
        <p>${escapeHtml(card.description)}</p>
      </div>
    `).join('');
    grid.innerHTML = cardsHTML;
    
    // Render CTA
    const ctaContainer = document.getElementById('quality-cta');
    ctaContainer.innerHTML = renderCTA(data.cta, 'quality');
  }

  // Render timeline
  function renderTimeline() {
    const section = document.getElementById('timeline-section');
    const data = pageData.timeline;
    
    if (!data || !data.enabled) {
      section.style.display = 'none';
      return;
    }
    
    section.style.display = 'block';
    document.getElementById('timeline-heading').textContent = data.heading || '';
    document.getElementById('timeline-subheading').textContent = data.subheading || '';
    
    const container = document.getElementById('timeline-container');
    const timelineHTML = (data.entries || []).filter(e => e.enabled).map((entry, index) => `
      <div class="timeline-entry ${index % 2 === 0 ? 'left' : 'right'}">
        <div class="timeline-year">${escapeHtml(entry.year)}</div>
        <div class="timeline-content">
          <h3>${escapeHtml(entry.title)}</h3>
          <p>${escapeHtml(entry.description)}</p>
          ${entry.image ? `<img src="${entry.image}" alt="${escapeHtml(entry.title)}">` : ''}
        </div>
      </div>
    `).join('');
    container.innerHTML = timelineHTML;
    
    // Render CTA
    const ctaContainer = document.getElementById('timeline-cta');
    ctaContainer.innerHTML = renderCTA(data.cta, 'timeline');
  }

  // Render testimonials
  function renderTestimonials() {
    const section = document.getElementById('testimonials-section');
    const data = pageData.testimonials;
    
    if (!data || !data.enabled) {
      section.style.display = 'none';
      return;
    }
    
    section.style.display = 'block';
    document.getElementById('testimonials-heading').textContent = data.heading || '';
    document.getElementById('testimonials-subheading').textContent = data.subheading || '';
    
    const carousel = document.getElementById('testimonials-carousel');
    const testimonialsHTML = (data.items || []).filter(t => t.enabled).map(testimonial => `
      <div class="testimonial-card">
        ${testimonial.photo ? `<img src="${testimonial.photo}" alt="${escapeHtml(testimonial.name)}" class="testimonial-photo">` : ''}
        <div class="testimonial-rating">${'⭐'.repeat(testimonial.rating || 5)}</div>
        <p class="testimonial-text">"${escapeHtml(testimonial.text)}"</p>
        <div class="testimonial-author">
          <strong>${escapeHtml(testimonial.name)}</strong>
          <span>${escapeHtml(testimonial.location)}</span>
        </div>
      </div>
    `).join('');
    carousel.innerHTML = testimonialsHTML;
    
    // Render CTA
    const ctaContainer = document.getElementById('testimonials-cta');
    ctaContainer.innerHTML = renderCTA(data.cta, 'testimonials');
  }

  // Render form
  function renderForm() {
    const data = pageData.dealershipForm;
    
    if (!data || !data.enabled) {
      document.getElementById('dealership-application-form').style.display = 'none';
      return;
    }
    
    document.getElementById('form-heading').textContent = data.heading || '';
    document.getElementById('form-subheading').textContent = data.subheading || '';
    document.getElementById('form-submit-btn').textContent = data.submitButtonText || 'Submit';
  }

  // Reusable CTA component
  function renderCTA(cta, source) {
    if (!cta || !cta.enabled) return '';
    
    return `
      <div class="dealer-cta-card">
        <h3>${escapeHtml(cta.heading || '')}</h3>
        <p>${escapeHtml(cta.description || '')}</p>
        <div class="cta-actions">
          <button type="button" class="btn-primary dealership-apply-trigger" onclick="dealershipPage.handleCTA('scroll-to-form', '#dealership-application-form', '${source}')">${escapeHtml(cta.primaryButtonText || 'Apply Now')}</button>
        </div>
      </div>
    `;
  }

  // Handle CTA actions
  function handleCTA(action, link, source) {
    // Update lead source
    if (pageData.dealershipForm?.leadSourceTracking) {
      document.getElementById('lead-source-section').value = source;
    }
    
    if (action === 'scroll-to-form') {
      document.querySelector('#dealership-application-form')?.scrollIntoView({ behavior: 'smooth' });
    } else if (action === 'call') {
      window.location.href = link;
    } else if (action === 'whatsapp') {
      window.open(link, '_blank');
    } else if (link) {
      window.location.href = link;
    }
  }

  // Initialize sticky mobile CTA
  function initStickyMobileCTA() {
    const stickyBar = document.getElementById('sticky-mobile-cta');
    const data = pageData.stickyMobileCTA;
    
    if (!data || !data.enabled) {
      stickyBar.style.display = 'none';
      return;
    }
    
    // Configure buttons
    const callBtn = document.getElementById('sticky-call-btn');
    const whatsappBtn = document.getElementById('sticky-whatsapp-btn');
    const applyBtn = document.getElementById('sticky-apply-btn');
    
    if (data.callButton?.enabled) {
      callBtn.textContent = data.callButton.text || 'Call';
      callBtn.onclick = () => window.location.href = `tel:${data.callButton.number}`;
    } else {
      callBtn.style.display = 'none';
    }
    
    if (data.whatsappButton?.enabled) {
      whatsappBtn.textContent = data.whatsappButton.text || 'WhatsApp';
      whatsappBtn.onclick = () => {
        const message = encodeURIComponent(data.whatsappButton.message || '');
        window.open(`https://wa.me/${data.whatsappButton.number}?text=${message}`, '_blank');
      };
    } else {
      whatsappBtn.style.display = 'none';
    }
    
    if (data.applyButton?.enabled) {
      applyBtn.textContent = data.applyButton.text || 'Apply';
      applyBtn.onclick = () => handleCTA('scroll-to-form', '#dealership-application-form', 'sticky-cta');
    } else {
      applyBtn.style.display = 'none';
    }
    
    // Show/hide on scroll
    let lastScroll = 0;
    window.addEventListener('scroll', () => {
      const currentScroll = window.pageYOffset;
      if (currentScroll > 300) {
        stickyBar.classList.add('visible');
      } else {
        stickyBar.classList.remove('visible');
      }
      lastScroll = currentScroll;
    });
  }

  // Initialize form submission
  function initFormSubmission() {
    const form = document.getElementById('dealership-form');
    const message = document.getElementById('form-message');
    
    form?.addEventListener('submit', async (e) => {
      e.preventDefault();
      
      const formData = new FormData(form);
      const data = Object.fromEntries(formData.entries());
      data.sourceUrl = window.location.href;
      
      try {
        const response = await fetch('/api/dealership-leads', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data)
        });
        
        const result = await response.json();
        
        if (result.success) {
          message.textContent = pageData.dealershipForm?.successMessage || 'Thank you! We will contact you soon.';
          message.style.color = 'green';
          form.reset();
        } else {
          message.textContent = result.message || 'Error submitting form';
          message.style.color = 'red';
        }
      } catch (error) {
        message.textContent = 'Error submitting form';
        message.style.color = 'red';
      }
    });
  }

  // Inject custom code
  function injectCustomCode() {
    // Custom HTML
    if (pageData.customHTML) {
      document.getElementById('custom-html-container').innerHTML = pageData.customHTML;
    }
    
    // Custom CSS
    if (pageData.customCSS) {
      document.getElementById('custom-css-injection').textContent = pageData.customCSS;
    }
    
    // Custom JS
    if (pageData.customJS) {
      document.getElementById('custom-js-injection').textContent = pageData.customJS;
    }
  }

  // Load header/footer components
  function loadComponents() {
    // Load header
    fetch('/components/header.html')
      .then(res => res.text())
      .then(html => {
        document.getElementById('header-placeholder').innerHTML = html;
      })
      .catch(err => console.error('Error loading header:', err));
    
    // Load footer
    fetch('/components/footer.html')
      .then(res => res.text())
      .then(html => {
        document.getElementById('footer-placeholder').innerHTML = html;
      })
      .catch(err => console.error('Error loading footer:', err));
  }

  // Utility functions
  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  function extractYouTubeId(url) {
    const match = url?.match(/(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/);
    return match ? match[1] : null;
  }

  // Public API
  window.dealershipPage = {
    handleCTA: handleCTA
  };

  // Initialize on DOM load
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
