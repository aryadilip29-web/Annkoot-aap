const initAboutNav = () => {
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
    link.addEventListener('click', () => {
      closeMenu();
    });
  });

  document.addEventListener('click', (event) => {
    const clickedInsideNav = event.target.closest('.nav-container');
    if (!clickedInsideNav) {
      closeMenu();
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      closeMenu();
    }
  });

  return true;
};

if (!initAboutNav()) {
  document.addEventListener('siteComponentsLoaded', () => initAboutNav(), { once: true });
}

const aboutSlides = [
  {
    title: '35+ Years Of Cattle Nutrition Leadership',
    subtitle: 'Since 1991, Annkoot has delivered dependable and balanced feed solutions focused on farmer profitability and herd wellbeing.',
    img: 'images/multi-grain-chokar.webp',
    badges: ['Since 1991', 'Farmer First', 'Trusted Quality', 'Nationwide Reach'],
    gradient: 'linear-gradient(135deg, #14532d 0%, #166534 35%, #22c55e 100%)',
    bokeh: 'rgba(34,197,94,0.2)',
    particle: 'rgba(34,197,94,0.18)'
  },
  {
    title: 'Built On Quality, Consistency, And Trust',
    subtitle: 'From sourcing to dispatch, every stage follows structured quality checks for reliable product performance.',
    img: 'images/Santulit-Pashu-aahar.webp',
    badges: ['Quality First', 'Controlled Process', 'Reliable Supply', 'Dealer Confidence'],
    gradient: 'linear-gradient(135deg, #1f2937 0%, #0f766e 45%, #14b8a6 100%)',
    bokeh: 'rgba(20,184,166,0.2)',
    particle: 'rgba(20,184,166,0.18)'
  },
  {
    title: 'Progress With Farmers At The Center',
    subtitle: 'Annkoot continues to expand support systems and nutrition programs designed for real on-ground farm outcomes.',
    img: 'images/Super-Shakti-pashu-aahar.webp',
    badges: ['50,000+ Farmers', '1500+ Dealers', '5000 MT Weekly', 'Field Support'],
    gradient: 'linear-gradient(135deg, #7c2d12 0%, #b45309 40%, #f59e0b 100%)',
    bokeh: 'rgba(245,158,11,0.2)',
    particle: 'rgba(245,158,11,0.18)'
  }
];

const aboutCarousel = document.getElementById('aboutHeroCarousel');
const aboutDots = document.getElementById('aboutHeroDots');
let aboutIndex = 0;
let aboutTimer;

if (aboutCarousel && aboutDots) {
  aboutSlides.forEach((s, i) => {
    const slide = document.createElement('div');
    slide.className = `hero-slide ${i === 0 ? 'active' : ''}`;
    slide.innerHTML = `
      <div class="hero-bg-layer" style="background:${s.gradient}"><div class="bg-pattern"></div><div class="mesh-gradient"><div class="mesh-blob mesh-blob-1" style="background-color:${s.bokeh}"></div><div class="mesh-blob mesh-blob-2" style="background-color:${s.bokeh.replace('0.2','0.15')}"></div><div class="mesh-blob mesh-blob-3" style="background-color:${s.bokeh.replace('0.2','0.12')}"></div></div></div>
      <div class="bokeh-lights">${Array.from({ length: 6 }, (_, j) => `<div class="bokeh-light bokeh-${j + 1}" style="background-color:${s.bokeh};animation-delay:${j * 0.5}s"></div>`).join('')}</div>
      <div class="floating-particles">${Array.from({ length: 6 }, (_, j) => `<div class="particle particle-${j + 1}" style="background-color:${s.particle};animation-delay:${j * 0.7}s"></div>`).join('')}</div>
      <div class="hero-content">
        <div class="hero-text">
          <p class="hero-tagline">✦ About Annkoot ✦</p>
          <h1 class="hero-title">${s.title}</h1>
          <p class="hero-subtitle">${s.subtitle}</p>
          <div class="hero-badges">${s.badges.map((b) => `<span class="hero-badge-item">${b}</span>`).join('')}</div>
          <div class="hero-cta-group"><a class="hero-btn-primary" href="products.html">Explore Products</a><a class="hero-btn-secondary" href="dealership.html">Become A Dealer</a></div>
        </div>
        <div class="hero-image-area">
          <img class="hero-product-img" src="${s.img}" alt="About Annkoot">
          <img class="hero-product-reflection" src="${s.img}" alt="">
        </div>
      </div>`;

    aboutCarousel.appendChild(slide);

    const dot = document.createElement('button');
    dot.className = `hero-dot ${i === 0 ? 'active' : ''}`;
    dot.addEventListener('click', () => goToSlide(i));
    aboutDots.appendChild(dot);
  });

  const goToSlide = (n) => {
    const slides = aboutCarousel.querySelectorAll('.hero-slide');
    const dots = aboutDots.querySelectorAll('.hero-dot');
    slides[aboutIndex].classList.remove('active');
    dots[aboutIndex].classList.remove('active');
    aboutIndex = (n + slides.length) % slides.length;
    slides[aboutIndex].classList.add('active');
    dots[aboutIndex].classList.add('active');
  };

  const next = () => goToSlide(aboutIndex + 1);
  const prev = () => goToSlide(aboutIndex - 1);

  document.querySelector('.about-next')?.addEventListener('click', () => {
    next();
    restart();
  });

  document.querySelector('.about-prev')?.addEventListener('click', () => {
    prev();
    restart();
  });

  const start = () => {
    aboutTimer = setInterval(next, 5200);
  };

  const restart = () => {
    clearInterval(aboutTimer);
    start();
  };

  start();
}

// ===== SCROLL ANIMATIONS FOR ABOUT PAGE =====
const aboutAosOptions = { threshold: 0.15, rootMargin: '0px 0px -50px 0px' };
const aboutAosObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('aos-animate');
      aboutAosObserver.unobserve(entry.target);
    }
  });
}, aboutAosOptions);
document.querySelectorAll('[data-aos]').forEach(el => aboutAosObserver.observe(el));
