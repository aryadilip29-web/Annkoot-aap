const initDealershipNav = () => {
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

if (!initDealershipNav()) {
  document.addEventListener('siteComponentsLoaded', () => initDealershipNav(), { once: true });
}

const dealerSlides = [
  {
    title: 'Build A Profitable Dealership Network',
    subtitle: 'Partner with Annkoot and grow in a demand-driven cattle feed market.',
    img: 'images/regular-5000.webp',
    badges: ['Trusted Brand', 'Reliable Dispatch', 'High Demand', 'Field Support'],
    gradient: 'linear-gradient(135deg, #14532d 0%, #166534 35%, #22c55e 100%)',
    bokeh: 'rgba(34,197,94,0.2)',
    particle: 'rgba(34,197,94,0.18)'
  },
  {
    title: 'Expand Faster With Brand Trust',
    subtitle: 'Leverage a 35+ year market reputation to accelerate local dealer growth.',
    img: 'images/dairy-bypass-Pashu-aahar.webp',
    badges: ['35+ Years', 'Dealer Growth', 'Sales Momentum', 'Market Confidence'],
    gradient: 'linear-gradient(135deg, #1f2937 0%, #065f46 45%, #16a34a 100%)',
    bokeh: 'rgba(16,185,129,0.2)',
    particle: 'rgba(16,185,129,0.18)'
  },
  {
    title: 'Join A Strong Distribution Ecosystem',
    subtitle: 'Scale your feed business with consistent availability and responsive support.',
    img: 'images/Teen-Ekka-Pashu-aahar.webp',
    badges: ['Pan India', 'On-Time Supply', 'Repeat Demand', 'Partnership Focus'],
    gradient: 'linear-gradient(135deg, #7c2d12 0%, #b45309 40%, #f59e0b 100%)',
    bokeh: 'rgba(245,158,11,0.2)',
    particle: 'rgba(245,158,11,0.18)'
  }
];

const dealerCarousel = document.getElementById('dealerHeroCarousel');
const dealerDots = document.getElementById('dealerHeroDots');
let dealerIndex = 0;
let dealerTimer;

if (dealerCarousel && dealerDots) {
  dealerSlides.forEach((s, i) => {
    const slide = document.createElement('div');
    slide.className = `hero-slide ${i === 0 ? 'active' : ''}`;
    slide.innerHTML = `
      <div class="hero-bg-layer" style="background:${s.gradient}"><div class="bg-pattern"></div><div class="mesh-gradient"><div class="mesh-blob mesh-blob-1" style="background-color:${s.bokeh}"></div><div class="mesh-blob mesh-blob-2" style="background-color:${s.bokeh.replace('0.2','0.15')}"></div><div class="mesh-blob mesh-blob-3" style="background-color:${s.bokeh.replace('0.2','0.12')}"></div></div></div>
      <div class="bokeh-lights">${Array.from({ length: 6 }, (_, j) => `<div class="bokeh-light bokeh-${j + 1}" style="background-color:${s.bokeh};animation-delay:${j * 0.5}s"></div>`).join('')}</div>
      <div class="floating-particles">${Array.from({ length: 6 }, (_, j) => `<div class="particle particle-${j + 1}" style="background-color:${s.particle};animation-delay:${j * 0.7}s"></div>`).join('')}</div>
      <div class="hero-content">
        <div class="hero-text">
          <p class="hero-tagline">✦ Dealership Program ✦</p>
          <h1 class="hero-title">${s.title}</h1>
          <p class="hero-subtitle">${s.subtitle}</p>
          <div class="hero-badges">${s.badges.map((b) => `<span class="hero-badge-item">${b}</span>`).join('')}</div>
          <div class="hero-cta-group"><button type="button" class="hero-btn-primary" data-dealership-form-trigger>Apply Now</button><a class="hero-btn-secondary" href="tel:+919795988988">Call Team</a></div>
        </div>
        <div class="hero-image-area">
          <img class="hero-product-img" src="${s.img}" alt="Dealership support">
          <img class="hero-product-reflection" src="${s.img}" alt="">
        </div>
      </div>`;

    dealerCarousel.appendChild(slide);

    const dot = document.createElement('button');
    dot.className = `hero-dot ${i === 0 ? 'active' : ''}`;
    dot.addEventListener('click', () => goToSlide(i));
    dealerDots.appendChild(dot);
  });

  const goToSlide = (n) => {
    const slides = dealerCarousel.querySelectorAll('.hero-slide');
    const dots = dealerDots.querySelectorAll('.hero-dot');
    slides[dealerIndex].classList.remove('active');
    dots[dealerIndex].classList.remove('active');
    dealerIndex = (n + slides.length) % slides.length;
    slides[dealerIndex].classList.add('active');
    dots[dealerIndex].classList.add('active');
  };

  const next = () => goToSlide(dealerIndex + 1);
  const prev = () => goToSlide(dealerIndex - 1);

  document.querySelector('.dealer-next')?.addEventListener('click', () => {
    next();
    restart();
  });
  document.querySelector('.dealer-prev')?.addEventListener('click', () => {
    prev();
    restart();
  });

  const start = () => {
    dealerTimer = setInterval(next, 5200);
  };
  const restart = () => {
    clearInterval(dealerTimer);
    start();
  };

  start();
}
