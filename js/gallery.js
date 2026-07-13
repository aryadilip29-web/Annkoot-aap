const initGalleryNav = () => {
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

if (!initGalleryNav()) {
  document.addEventListener('siteComponentsLoaded', () => initGalleryNav(), { once: true });
}

const gallerySlides = [
  {
    title: 'Visual Story Of Product Excellence',
    subtitle: 'A closer look at our products, packaging, and quality journey.',
    img: 'images/Annkoot-All-Products.webp',
    badges: ['Product Range', 'Brand Presence', 'Trusted Quality', 'Field Impact'],
    gradient: 'linear-gradient(135deg, #14532d 0%, #166534 35%, #22c55e 100%)',
    bokeh: 'rgba(34,197,94,0.2)',
    particle: 'rgba(34,197,94,0.18)'
  },
  {
    title: 'From Plant To Farmer Network',
    subtitle: 'Capturing moments across operations, logistics, and customer reach.',
    img: '/images/multi-grain-chokar.webp',
    badges: ['Operations', 'Distribution', 'Dealer Channel', 'Consistency'],
    gradient: 'linear-gradient(135deg, #1e3a8a 0%, #1e40af 40%, #3b82f6 100%)',
    bokeh: 'rgba(59,130,246,0.2)',
    particle: 'rgba(59,130,246,0.18)'
  },
  {
    title: 'Productive Partnerships In Action',
    subtitle: 'Gallery highlights from our growth with farmers and dealers.',
    img: '/images/regular-5000.webp',
    badges: ['Dealer Growth', 'Farmer Trust', 'Market Footprint', 'Support'],
    gradient: 'linear-gradient(135deg, #7c2d12 0%, #b45309 40%, #f59e0b 100%)',
    bokeh: 'rgba(245,158,11,0.2)',
    particle: 'rgba(245,158,11,0.18)'
  }
];

const galleryImages = [
  { src: 'images/multi-grain-chokar.webp', caption: 'Multi Grain Chokar - Flagship Variant' },
  { src: 'images/regular-5000.webp', caption: 'Regular 5000 Product Pack' },
  { src: 'images/Santulit-Pashu-aahar.webp', caption: 'Special Satulit Pashu Aahar Pack' },
  { src: 'images/Super-Shakti-pashu-aahar.webp', caption: 'Super Shakti Product Visual' },
  { src: 'images/dairy-bypass-Pashu-aahar.webp', caption: 'Dairy Bypass Feed Bag' },
  { src: 'images/Teen-Ekka-Pashu-aahar.webp', caption: 'Teen Ekka Pashu Aahar' }
];

const galleryCarousel = document.getElementById('galleryHeroCarousel');
const galleryDots = document.getElementById('galleryHeroDots');
let galleryIndex = 0;
let galleryTimer;

if (galleryCarousel && galleryDots) {
  gallerySlides.forEach((s, i) => {
    const slide = document.createElement('div');
    slide.className = `hero-slide ${i === 0 ? 'active' : ''}`;
    slide.innerHTML = `
      <div class="hero-bg-layer" style="background:${s.gradient}"><div class="bg-pattern"></div><div class="mesh-gradient"><div class="mesh-blob mesh-blob-1" style="background-color:${s.bokeh}"></div><div class="mesh-blob mesh-blob-2" style="background-color:${s.bokeh.replace('0.2','0.15')}"></div><div class="mesh-blob mesh-blob-3" style="background-color:${s.bokeh.replace('0.2','0.12')}"></div></div></div>
      <div class="bokeh-lights">${Array.from({ length: 6 }, (_, j) => `<div class="bokeh-light bokeh-${j + 1}" style="background-color:${s.bokeh};animation-delay:${j * 0.5}s"></div>`).join('')}</div>
      <div class="floating-particles">${Array.from({ length: 6 }, (_, j) => `<div class="particle particle-${j + 1}" style="background-color:${s.particle};animation-delay:${j * 0.7}s"></div>`).join('')}</div>
      <div class="hero-content">
        <div class="hero-text">
          <p class="hero-tagline">✦ Gallery Showcase ✦</p>
          <h1 class="hero-title">${s.title}</h1>
          <p class="hero-subtitle">${s.subtitle}</p>
          <div class="hero-badges">${s.badges.map((b) => `<span class="hero-badge-item">${b}</span>`).join('')}</div>
          <div class="hero-cta-group"><a class="hero-btn-primary" href="products.html">View Products</a><a class="hero-btn-secondary" href="dealership.html">Explore Dealership</a></div>
        </div>
        <div class="hero-image-area">
          <img class="hero-product-img" src="${s.img}" alt="Gallery slide">
          <img class="hero-product-reflection" src="${s.img}" alt="">
        </div>
      </div>`;

    galleryCarousel.appendChild(slide);

    const dot = document.createElement('button');
    dot.className = `hero-dot ${i === 0 ? 'active' : ''}`;
    dot.addEventListener('click', () => goToSlide(i));
    galleryDots.appendChild(dot);
  });

  const goToSlide = (n) => {
    const slides = galleryCarousel.querySelectorAll('.hero-slide');
    const dots = galleryDots.querySelectorAll('.hero-dot');
    slides[galleryIndex].classList.remove('active');
    dots[galleryIndex].classList.remove('active');
    galleryIndex = (n + slides.length) % slides.length;
    slides[galleryIndex].classList.add('active');
    dots[galleryIndex].classList.add('active');
  };

  const next = () => goToSlide(galleryIndex + 1);
  const prev = () => goToSlide(galleryIndex - 1);

  document.querySelector('.gallery-next')?.addEventListener('click', () => { next(); restart(); });
  document.querySelector('.gallery-prev')?.addEventListener('click', () => { prev(); restart(); });

  const start = () => { galleryTimer = setInterval(next, 5200); };
  const restart = () => { clearInterval(galleryTimer); start(); };

  start();
}

const galleryGrid = document.getElementById('galleryGrid');
const lightbox = document.getElementById('lightbox');
const lightboxImage = document.getElementById('lightboxImage');
const lightboxCaption = document.getElementById('lightboxCaption');
const lightboxClose = document.getElementById('lightboxClose');

if (galleryGrid) {
  galleryGrid.innerHTML = galleryImages.map((item) => `
    <article class="gallery-card" data-src="${item.src}" data-caption="${item.caption}">
      <img src="${item.src}" alt="${item.caption}" loading="lazy">
      <div class="gallery-caption">${item.caption}</div>
    </article>
  `).join('');

  galleryGrid.querySelectorAll('.gallery-card').forEach((card) => {
    card.addEventListener('click', () => {
      const src = card.getAttribute('data-src');
      const caption = card.getAttribute('data-caption');
      lightboxImage.src = src;
      lightboxCaption.textContent = caption;
      lightbox.classList.add('open');
    });
  });
}

const closeLightbox = () => {
  lightbox.classList.remove('open');
};

lightboxClose?.addEventListener('click', closeLightbox);
lightbox?.addEventListener('click', (e) => {
  if (e.target === lightbox) {
    closeLightbox();
  }
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    closeLightbox();
  }
});
