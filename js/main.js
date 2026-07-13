// ===== HERO SLIDES DATA =====
const heroSlides = [
  { tagline: "India's Largest Cattle Feed Manufacturer", title: "Annkoot Pashu Aahar", subtitle: "Largest Cattle Feed Manufacturer In India Since 1991. 1500+ Cattle Feed Dealership Network with 5000 MT Weekly Production.", img: "images/Annkoot-All-Products.webp", badges: ["🌾 Since 1991","🏆 Market Leader","🌿 100% Natural","🐄 Vet Approved"], gradient: "linear-gradient(135deg, #1a5c2e 0%, #2d8a3e 30%, #4ade80 70%, #86efac 100%)", bokeh: "rgba(22,163,74,0.2)", particle: "rgba(22,163,74,0.19)" },
  { tagline: "Premium Quality Multi Grain Chokar", title: "Multi Grain Chokar", subtitle: "Hypro Milk Booster - Complete nutrition for your cattle. Increases milk production by 20%+ within 24-48 hours.", img: "images/multi-grain-chokar.webp", badges: ["🥛 Milk Booster","💪 High Protein","⚡ Energy Boost","🛡️ Immunity"], gradient: "linear-gradient(135deg, #78350f 0%, #b45309 30%, #f59e0b 70%, #fbbf24 100%)", bokeh: "rgba(245,158,11,0.2)", particle: "rgba(245,158,11,0.19)" },
  { tagline: "Trusted by 50,000+ Farmers", title: "Complete Cattle Nutrition", subtitle: "From calves to dairy cows — balanced nutrition for every stage. Scientific formulation for maximum milk yield.", img: "images/Teen-Ekka-Pashu-aahar.webp", badges: ["📦 Multiple Variants","🌿 Organic Feed","⭐ BIS Certified","🐄 All Breeds"], gradient: "linear-gradient(135deg, #14532d 0%, #166534 30%, #22c55e 70%, #4ade80 100%)", bokeh: "rgba(34,197,94,0.2)", particle: "rgba(34,197,94,0.19)" },
  { tagline: "Become a Business Partner", title: "Dealership Opportunity", subtitle: "Join India's fastest-growing cattle feed dealership network. High profit margins, reliable supply, trusted brand.", img: "images/dairy-bypass-Pashu-aahar.webp", badges: ["🏪 1500+ Dealers","📈 Grow Business","💰 High Profits","🗺️ Pan India"], gradient: "linear-gradient(135deg, #1e3a8a 0%, #1e40af 30%, #3b82f6 70%, #60a5fa 100%)", bokeh: "rgba(59,130,246,0.2)", particle: "rgba(59,130,246,0.19)" }
];

// ===== HERO CAROUSEL =====
const carousel = document.getElementById('heroCarousel');
const dotsContainer = document.getElementById('heroDots');
let currentSlide = 0;
let autoPlayInterval;

heroSlides.forEach((p, i) => {
  const slide = document.createElement('div');
  slide.className = `hero-slide ${i === 0 ? 'active' : ''}`;
  slide.innerHTML = `
    <div class="hero-bg-layer" style="background:${p.gradient}"><div class="bg-pattern"></div><div class="mesh-gradient"><div class="mesh-blob mesh-blob-1" style="background-color:${p.bokeh}"></div><div class="mesh-blob mesh-blob-2" style="background-color:${p.bokeh.replace('0.2','0.15')}"></div><div class="mesh-blob mesh-blob-3" style="background-color:${p.bokeh.replace('0.2','0.12')}"></div></div><div class="bg-glow" style="background:radial-gradient(circle at 70% 30%,${p.bokeh.replace('0.2','0.12')} 0%,transparent 50%)"></div></div>
    <div class="bokeh-lights">${Array.from({length:6},(_, j)=>`<div class="bokeh-light bokeh-${j+1}" style="background-color:${p.bokeh};animation-delay:${j*0.5}s"></div>`).join('')}</div>
    <div class="floating-particles">${Array.from({length:6},(_, j)=>`<div class="particle particle-${j+1}" style="background-color:${p.particle};animation-delay:${j*0.7}s"></div>`).join('')}</div>
    <div class="hero-content">
      <div class="hero-text">
        <p class="hero-tagline">✦ ${p.tagline} ✦</p>
        <h1 class="hero-title">${p.title}</h1>
        <p class="hero-subtitle">${p.subtitle}</p>
        <div class="hero-badges">${p.badges.map(b=>`<span class="hero-badge-item">${b}</span>`).join('')}</div>
        <div class="hero-cta-group"><a href="#products" class="hero-btn-primary">View Products</a><a href="#dealer" class="hero-btn-secondary">Become a Dealer</a></div>
      </div>
      <div class="hero-image-area">
        <div class="hero-new-badge">SINCE 1991</div>
        <img class="hero-product-img" src="${p.img}" alt="${p.title}" loading="lazy" >
        <div class="hero-float-badge float-badge-1"><span class="badge-emoji">🥛</span>+20-22% protein</div>
        <div class="hero-float-badge float-badge-2"><span class="badge-emoji">💪</span>Strong Health</div>
        <div class="hero-float-badge float-badge-3"><span class="badge-emoji">⭐</span>Trusted Brand</div>
      </div>
    </div>`;
  carousel.appendChild(slide);
  const dot = document.createElement('button');
  dot.className = `hero-dot ${i === 0 ? 'active' : ''}`;
  dot.addEventListener('click', () => goToSlide(i));
  dotsContainer.appendChild(dot);
});

function goToSlide(n) {
  const slides = document.querySelectorAll('.hero-slide');
  const dots = document.querySelectorAll('.hero-dot');
  slides[currentSlide].classList.remove('active');
  dots[currentSlide].classList.remove('active');
  currentSlide = (n + slides.length) % slides.length;
  slides[currentSlide].classList.add('active');
  dots[currentSlide].classList.add('active');
}
function nextSlide() { goToSlide(currentSlide + 1); }
function prevSlide() { goToSlide(currentSlide - 1); }
document.querySelector('.hero-next').addEventListener('click', () => { nextSlide(); resetAutoPlay(); });
document.querySelector('.hero-prev').addEventListener('click', () => { prevSlide(); resetAutoPlay(); });
function startAutoPlay() { autoPlayInterval = setInterval(nextSlide, 5000); }
function resetAutoPlay() { clearInterval(autoPlayInterval); startAutoPlay(); }
startAutoPlay();

// ===== PRODUCTS GRID =====
const products = window.PRODUCTS_DATA || [];
const cities = window.CITIES_DATA || [];
const grid = document.getElementById("productGrid");
const cityGrid = document.getElementById('homeCityGrid');
const citySearchInput = document.getElementById('homeCitySearchInput');
const cityStateFilter = document.getElementById('homeCityStateFilter');

if (grid) {
  grid.innerHTML = products.map((p, i) => {
    const productUrl = p.url || `/products/${p.slug}/`;
    const availableCities = p.availableIn?.length || 0;
    return `
      <a href="${productUrl}" class="product-card product-card-link" aria-label="View details for ${p.name}" data-aos="fade-up" data-aos-delay="${i * 100}">
        <div class="product-card-inner">
          <img class="product-card-img" src="${p.img}" alt="${p.name}" loading="lazy">
          <h3 class="product-card-name">${p.name}</h3>
          <span class="product-card-tag">${p.tag}</span>
          <div> 
         <span class="product-card-button" aria-hidden="true">Know More</span> </div> 
        </div>
      </a>
    `;
  }).join('');
}

// Cities section removed from homepage

// Keyboard support for click-style anchors using Space key
const productLinks = Array.from(document.querySelectorAll('.product-card-link'));
productLinks.forEach((link) => {
  link.addEventListener('keydown', (event) => {
    if (event.code === 'Space' || event.key === ' ' || event.key === 'Spacebar') {
      event.preventDefault();
      link.click();
    }
  });
});
// ===== NAVBAR =====
/*const initMainNav = () => {
  const navbar = document.getElementById('navbar');
  const hamburger = document.getElementById('hamburger');
  const navLinks = document.getElementById('navLinks');
  const navLinkItems = Array.from(document.querySelectorAll('.nav-link'));
  if (!navbar || !hamburger || !navLinks || !navLinkItems.length) return false;

  const closeMenu = () => {
    hamburger.classList.remove('active');
    navLinks.classList.remove('open');
  };

  const setActiveLink = (activeHref) => {
    navLinkItems.forEach((link) => {
      link.classList.toggle('active', link.getAttribute('href') === activeHref);
    });
  };

  window.addEventListener('scroll', () => {
    navbar.classList.toggle('scrolled', window.scrollY > 50);
  });

  hamburger.addEventListener('click', () => {
    hamburger.classList.toggle('active');
    navLinks.classList.toggle('open');
  });

  navLinkItems.forEach((link) => {
    link.addEventListener('click', () => {
      closeMenu();
      const href = link.getAttribute('href') || '';
      if (href.startsWith('#')) {
        setActiveLink(href);
      }
    });
  });

  document.addEventListener('click', (event) => {
    const clickedInsideNav = event.target.closest('.nav-container');
    if (!clickedInsideNav) closeMenu();
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') closeMenu();
  });

  const sectionLinks = navLinkItems
    .map((link) => {
      const href = link.getAttribute('href') || '';
      if (!href.startsWith('#')) return null;
      const section = document.querySelector(href);
      return section ? { href, section } : null;
    })
    .filter(Boolean);

  const updateActiveLinkByScroll = () => {
    const marker = window.scrollY + 120;
    let current = sectionLinks[0]?.href || '#home';
    sectionLinks.forEach(({ href, section }) => {
      if (section.offsetTop <= marker) current = href;
    });
    setActiveLink(current);
  };

  window.addEventListener('scroll', updateActiveLinkByScroll);
  updateActiveLinkByScroll();

  return true;
};

if (!initMainNav()) {
  document.addEventListener('siteComponentsLoaded', () => initMainNav(), { once: true });
}*/

// ===== SCROLL ANIMATIONS =====
const observerOptions = { threshold: 0.15, rootMargin: '0px 0px -50px 0px' };
const observer = new IntersectionObserver((entries) => {
  entries.forEach(entry => { if (entry.isIntersecting) { entry.target.classList.add('aos-animate'); observer.unobserve(entry.target); } });
}, observerOptions);
document.querySelectorAll('[data-aos]').forEach(el => observer.observe(el));

// ===== COUNTER ANIMATION =====
const counterObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      const nums = entry.target.querySelectorAll('.stat-bar-number');
      nums.forEach(num => {
        const target = parseInt(num.dataset.count);
        let current = 0;
        const increment = target / 60;
        const timer = setInterval(() => {
          current += increment;
          if (current >= target) { current = target; clearInterval(timer); }
          num.textContent = Math.floor(current).toLocaleString();
        }, 30);
      });
      counterObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.5 });
document.querySelectorAll('.stats-bar-grid').forEach(el => counterObserver.observe(el));

// ===== TESTIMONIALS CAROUSEL =====
const slider = document.getElementById('testimonialsSlider');
let tIndex = 0;
let testimonialAutoPlay;
function updateTestimonials() {
  if (!slider) return;
  const slides = slider.querySelectorAll('.testimonial-slide');
  const isMobile = window.innerWidth <= 768;
  const isTablet = window.innerWidth <= 1024 && !isMobile;
  const visibleSlides = isMobile ? 1 : isTablet ? 2 : 3;
  const maxIndex = Math.max(0, slides.length - visibleSlides);
  if (tIndex > maxIndex) tIndex = 0;
  if (tIndex < 0) tIndex = maxIndex;
  slider.style.transform = `translateX(-${tIndex * (100 / visibleSlides)}%)`;
  slides.forEach(s => s.style.minWidth = `${100 / visibleSlides}%`);
}
function startTestimonialAutoPlay() {
  clearInterval(testimonialAutoPlay);
  testimonialAutoPlay = setInterval(() => { tIndex++; updateTestimonials(); }, 5500);
}
function resetTestimonialAutoPlay() {
  clearInterval(testimonialAutoPlay);
  startTestimonialAutoPlay();
}
const prevButton = document.querySelector('.c-prev');
const nextButton = document.querySelector('.c-next');
if (prevButton) {
  prevButton.addEventListener('click', () => { tIndex--; updateTestimonials(); resetTestimonialAutoPlay(); });
}
if (nextButton) {
  nextButton.addEventListener('click', () => { tIndex++; updateTestimonials(); resetTestimonialAutoPlay(); });
}
window.addEventListener('resize', updateTestimonials);
updateTestimonials();
startTestimonialAutoPlay();

const storyModal = document.getElementById('storyVideoModal');
const modalVideoWrap = storyModal?.querySelector('.modal-video-wrap');
const modalClose = storyModal?.querySelector('.modal-close');
const openStoryModal = (videoId) => {
  if (!storyModal || !modalVideoWrap) return;
  modalVideoWrap.innerHTML = `<iframe src="https://www.youtube.com/embed/${videoId}?autoplay=1&rel=0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>`;
  storyModal.classList.add('open');
  storyModal.setAttribute('aria-hidden', 'false');
};
const closeStoryModal = () => {
  if (!storyModal || !modalVideoWrap) return;
  storyModal.classList.remove('open');
  storyModal.setAttribute('aria-hidden', 'true');
  modalVideoWrap.innerHTML = '';
};
document.querySelectorAll('.story-card[data-video-id]').forEach((card) => {
  card.addEventListener('click', () => {
    openStoryModal(card.dataset.videoId);
    clearInterval(testimonialAutoPlay);
  });
});
if (modalClose) {
  modalClose.addEventListener('click', closeStoryModal);
}
storyModal?.addEventListener('click', (event) => {
  if (event.target === storyModal || event.target.classList.contains('video-modal-backdrop')) {
    closeStoryModal();
  }
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') closeStoryModal();
});

// ===== VIDEO GALLERY LAZY LOAD =====
const videoCards = document.querySelectorAll('.video-card');
videoCards.forEach((card) => {
  const videoId = card.dataset.videoId;
  const thumb = card.querySelector('.video-thumb');
  const playButton = card.querySelector('.video-play-button');
  const youtubeUrl = `https://www.youtube.com/embed/${videoId}?rel=0&showinfo=0&autoplay=1`;

  const createIframe = () => {
    const iframe = document.createElement('iframe');
    iframe.setAttribute('src', youtubeUrl);
    iframe.setAttribute('allow', 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture');
    iframe.setAttribute('allowfullscreen', '');
    iframe.className = 'video-iframe';
    thumb.innerHTML = '';
    thumb.appendChild(iframe);
  };

  card.addEventListener('click', (event) => {
    const isLink = event.target.closest('a');
    if (isLink) return;
    createIframe();
  });

  playButton.addEventListener('click', (event) => {
    event.preventDefault();
    event.stopPropagation();
    createIframe();
  });
});

// ===== SMOOTH SCROLL =====
document.querySelectorAll('a[href^="#"]').forEach(a => {
  a.addEventListener('click', e => {
    const target = document.querySelector(a.getAttribute('href'));
    if (target) { e.preventDefault(); target.scrollIntoView({ behavior: 'smooth' }); }
  });
});

// ===== CONTACT FORM =====
document.getElementById('contactForm').addEventListener('submit', async e => {
  e.preventDefault();

  const form = e.target;
  const formData = new FormData(form);
  const payload = {
    name: formData.get('name')?.toString().trim(),
    phone: formData.get('phone')?.toString().trim(),
    email: formData.get('email')?.toString().trim(),
    inquiryType: formData.get('inquiryType')?.toString().trim(),
    message: formData.get('message')?.toString().trim()
  };

  try {
    const response = await fetch('/api/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      throw new Error('Request failed');
    }

    alert('Thank you! Your message has been sent.');
    form.reset();
  } catch (error) {
    alert('Sorry, we could not send your message. Please try again.');
  }
});