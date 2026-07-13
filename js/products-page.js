const initProductsNav = () => {
  const navbar = document.getElementById('navbar');
  const hamburger = document.getElementById('hamburger');
  const navLinks = document.getElementById('navLinks');
  if (!navbar || !hamburger || !navLinks) return false;

  const closeMenu = () => {
    hamburger.classList.remove('active');
    navLinks.classList.remove('open');
  };

  window.addEventListener('scroll', () => {
    navbar.classList.toggle('scrolled', window.scrollY > 30);
  });

  hamburger.addEventListener('click', () => {
    hamburger.classList.toggle('active');
    navLinks.classList.toggle('open');
  });

  document.querySelectorAll('.nav-link').forEach((link) => {
    link.addEventListener('click', closeMenu);
  });

  document.addEventListener('click', (event) => {
    const inNav = event.target.closest('.nav-container');
    if (!inNav) closeMenu();
  });

  return true;
};

if (!initProductsNav()) {
  document.addEventListener('siteComponentsLoaded', () => initProductsNav(), { once: true });
}

const catalogGrid = document.getElementById('productsCatalogGrid');
const products = window.PRODUCTS_DATA || [];

const slideThemes = [
  {
    gradient: 'linear-gradient(135deg, #1a5c2e 0%, #2d8a3e 30%, #4ade80 70%, #86efac 100%)',
    bokeh: 'rgba(22,163,74,0.2)',
    particle: 'rgba(22,163,74,0.19)'
  },
  {
    gradient: 'linear-gradient(135deg, #78350f 0%, #b45309 30%, #f59e0b 70%, #fbbf24 100%)',
    bokeh: 'rgba(245,158,11,0.2)',
    particle: 'rgba(245,158,11,0.19)'
  },
  {
    gradient: 'linear-gradient(135deg, #1e3a8a 0%, #1e40af 30%, #3b82f6 70%, #60a5fa 100%)',
    bokeh: 'rgba(59,130,246,0.2)',
    particle: 'rgba(59,130,246,0.19)'
  }
];

const productsHeroCarousel = document.getElementById('productsHeroCarousel');
const productsHeroDots = document.getElementById('productsHeroDots');
let productsSlideIndex = 0;
let productsAutoPlay;

if (productsHeroCarousel && productsHeroDots && products.length) {
  products.forEach((product, i) => {
    const theme = slideThemes[i % slideThemes.length];
    const slide = document.createElement('div');
    slide.className = `hero-slide ${i === 0 ? 'active' : ''}`;
    slide.innerHTML = `
      <div class="hero-bg-layer" style="background:${theme.gradient}"><div class="bg-pattern"></div><div class="mesh-gradient"><div class="mesh-blob mesh-blob-1" style="background-color:${theme.bokeh}"></div><div class="mesh-blob mesh-blob-2" style="background-color:${theme.bokeh.replace('0.2','0.15')}"></div><div class="mesh-blob mesh-blob-3" style="background-color:${theme.bokeh.replace('0.2','0.12')}"></div></div><div class="bg-glow" style="background:radial-gradient(circle at 70% 30%,${theme.bokeh.replace('0.2','0.12')} 0%,transparent 50%)"></div></div>
      <div class="bokeh-lights">${Array.from({ length: 6 }, (_, j) => `<div class="bokeh-light bokeh-${j + 1}" style="background-color:${theme.bokeh};animation-delay:${j * 0.5}s"></div>`).join('')}</div>
      <div class="floating-particles">${Array.from({ length: 6 }, (_, j) => `<div class="particle particle-${j + 1}" style="background-color:${theme.particle};animation-delay:${j * 0.7}s"></div>`).join('')}</div>
      <div class="hero-content">
        <div class="hero-text">
          <p class="hero-tagline">✦ Product Showcase ✦</p>
          <h1 class="hero-title">${product.name}</h1>
          <p class="hero-subtitle">${product.description}</p>
          <div class="hero-badges">${product.highlights.map((h) => `<span class="hero-badge-item">${h}</span>`).join('')}</div>
          <div class="hero-cta-group">
            <a href="${product.url}" class="hero-btn-primary">Know More</a>
            <a href="/index.html#contact" class="hero-btn-secondary">Enquiry Now</a>
          </div>
        </div>
        <div class="hero-image-area">
          <div class="hero-new-badge">PRODUCT</div>
          <img class="hero-product-img" src="${product.img}" alt="${product.name}">
          <img class="hero-product-reflection" src="${product.img}" alt="">
        </div>
      </div>`;

    productsHeroCarousel.appendChild(slide);

    const dot = document.createElement('button');
    dot.className = `hero-dot ${i === 0 ? 'active' : ''}`;
    dot.addEventListener('click', () => goToProductSlide(i));
    productsHeroDots.appendChild(dot);
  });

  const goToProductSlide = (n) => {
    const slides = productsHeroCarousel.querySelectorAll('.hero-slide');
    const dots = productsHeroDots.querySelectorAll('.hero-dot');
    slides[productsSlideIndex].classList.remove('active');
    dots[productsSlideIndex].classList.remove('active');
    productsSlideIndex = (n + slides.length) % slides.length;
    slides[productsSlideIndex].classList.add('active');
    dots[productsSlideIndex].classList.add('active');
  };

  const nextProductSlide = () => goToProductSlide(productsSlideIndex + 1);
  const prevProductSlide = () => goToProductSlide(productsSlideIndex - 1);

  const startProductsAutoPlay = () => {
    productsAutoPlay = setInterval(nextProductSlide, 5000);
  };

  const resetProductsAutoPlay = () => {
    clearInterval(productsAutoPlay);
    startProductsAutoPlay();
  };

  document.querySelector('.products-hero-next')?.addEventListener('click', () => {
    nextProductSlide();
    resetProductsAutoPlay();
  });

  document.querySelector('.products-hero-prev')?.addEventListener('click', () => {
    prevProductSlide();
    resetProductsAutoPlay();
  });

  startProductsAutoPlay();
}

catalogGrid.innerHTML = products.map((p) => {
  const availableCities = p.availableIn?.length || 0;
  return `
    <a href="${p.url}" class="product-card product-card-link" aria-label="View details for ${p.name}">
      <div class="product-card-inner">
        <img class="product-card-img" src="${p.img}" alt="${p.name}" loading="lazy">
        <h3 class="product-card-name">${p.name}</h3>
        <span class="product-card-tag">${p.tag}</span>
        <br></br>        <span class="product-card-button" aria-hidden="true">Know More</span>
      </div>
    </a>
  `;
}).join('');
