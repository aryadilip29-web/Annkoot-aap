const GA_ID = "G-RLQX4RNQJ3";

// Load Google Analytics
const gaScript = document.createElement("script");
gaScript.async = true;
gaScript.src = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`;
document.head.appendChild(gaScript);

// Initialize Analytics
window.dataLayer = window.dataLayer || [];
function gtag() {
  dataLayer.push(arguments);
}
window.gtag = gtag;

gtag("js", new Date());
gtag("config", GA_ID);

(function () {
  window.SITE_CONFIG = window.SITE_CONFIG || {};
  window.SITE_CONFIG.logo = Object.assign({
    path: '/images/logo-footer.webp',
    alt: 'Annkoot logo'
  }, window.SITE_CONFIG.logo || {});

  const applyLogo = () => {
    const logo = window.SITE_CONFIG.logo || {};
    const logoPath = logo.path || '/images/logo-footer.webp';
    const logoAlt = logo.alt || 'Annkoot logo';

    document.querySelectorAll('[data-site-logo]').forEach((element) => {
      element.src = logoPath;
      element.alt = logoAlt;
      element.setAttribute('loading', 'eager');
    });
  };

  const loadFontAwesome = () => {
    if (document.querySelector('link[href*="font-awesome"]')) return;
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = 'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css';
    link.crossOrigin = 'anonymous';
    link.referrerPolicy = 'no-referrer';
    document.head.appendChild(link);
  };

  const loadHeader = async () => {
    const headerPlaceholder = document.getElementById('header-placeholder');
    if (!headerPlaceholder) return;
    try {
      const res = await fetch('/components/header.html');
      if (!res.ok) throw new Error('Header fetch failed');
      const html = await res.text();
      headerPlaceholder.insertAdjacentHTML('afterend', html);
      headerPlaceholder.remove();
      applyLogo();
      initHeaderBehavior();
    } catch (e) {
      console.warn('Could not load header component', e);
    }
  };

  const addBackToTop = () => {
    if (document.querySelector('.scroll-to-top')) return;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'scroll-to-top';
    button.setAttribute('aria-label', 'Back to top');
    button.innerHTML = '<i class="fas fa-arrow-up" aria-hidden="true"></i>';
    document.body.appendChild(button);

    button.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    const updateVisibility = () => {
      button.classList.toggle('visible', window.scrollY > 360);
    };

    window.addEventListener('scroll', updateVisibility, { passive: true });
    updateVisibility();
  };

  const loadFooter = async () => {
    const footerPlaceholder = document.getElementById('footer-placeholder');
    if (!footerPlaceholder) return;
    try {
      const res = await fetch('/components/footer.html');
      if (!res.ok) throw new Error('Footer fetch failed');
      const html = await res.text();
      footerPlaceholder.insertAdjacentHTML('afterend', html);
      footerPlaceholder.remove();
      addBackToTop();
    } catch (e) {
      console.warn('Could not load footer component', e);
    }
  };

  const setActiveNav = () => {
    const links = Array.from(document.querySelectorAll('.nav-links a'));
    if (!links.length) return;
    const path = (location.pathname + location.hash).replace(/\/+$/, '');
    // Try to match exact hrefs or fragments
    links.forEach((a) => a.classList.remove('active'));
    const match = links.find((a) => {
      const href = a.getAttribute('href') || '';
      // Normalize href and current path for comparison
      try {
        const u = new URL(href, location.origin);
        const hrefPath = (u.pathname + u.hash).replace(/\/+$/, '');
        const currentPath = path.replace(/index\.html$/, '').replace(/\/+$/, '');
        const hrefPathNormalized = hrefPath.replace(/index\.html$/, '').replace(/\/+$/, '');
        // Special-case homepage hashes (#home)
        if ((currentPath === '' || currentPath === '/') && hrefPathNormalized.endsWith('#home')) return true;
        if (hrefPathNormalized === currentPath) return true;
        if (u.hash && u.hash === location.hash) return true;
        return false;
      } catch (e) {
        const hf = href.replace(/\/+$/, '');
        if ((path === '' || path === '/' ) && hf.endsWith('#home')) return true;
        return hf === path || hf === (location.pathname + location.hash);
      }
    });
    if (match) match.classList.add('active');
  };

  // === Dealership Notification Bar scroll behavior ===
  const initNotifyBar = () => {
    const bar = document.getElementById('dealershipNotifyBar');
    if (!bar) return;

    let lastScrollY = 0;
    let ticking = false;

    // Slide down on load
    requestAnimationFrame(() => {
      bar.classList.add('visible');
      document.body.classList.add('notify-bar-active');
    });

    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        const currentY = window.scrollY;
        if (currentY > lastScrollY && currentY > 80) {
          // Scrolling down - hide bar
          bar.classList.add('hidden');
          bar.classList.remove('visible');
          document.body.classList.remove('notify-bar-active');
        } else {
          // Scrolling up - show bar
          bar.classList.remove('hidden');
          bar.classList.add('visible');
          document.body.classList.add('notify-bar-active');
        }
        lastScrollY = currentY;
        ticking = false;
      });
    };

    window.addEventListener('scroll', onScroll, { passive: true });
  };

  // === Floating Contact Buttons ===
  const initFloatingButtons = () => {
    // Don't inject if already present
    if (document.querySelector('.floating-cta-wrap')) return;

    const wrap = document.createElement('div');
    wrap.className = 'floating-cta-wrap';
    wrap.setAttribute('aria-label', 'Quick contact options');
    wrap.innerHTML = `
      <a href="https://wa.me/919795988988?text=Hello%20Annkoot%20Team,%20I%20want%20information%20about%20Pashu%20Aahar%20Dealership."
         class="floating-cta-btn floating-cta-btn--whatsapp"
         target="_blank" rel="noopener noreferrer"
         data-tooltip="Chat on WhatsApp"
         aria-label="Chat on WhatsApp">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
      </a>
      <a href="tel:18001239233"
         class="floating-cta-btn floating-cta-btn--call"
         data-tooltip="Call Now"
         aria-label="Call Now">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.01 15.38c-1.23 0-2.42-.2-3.53-.56a.977.977 0 00-1.01.24l-1.57 1.97c-2.83-1.35-5.48-3.9-6.89-6.83l1.95-1.66c.27-.28.35-.67.24-1.02-.37-1.11-.56-2.3-.56-3.53 0-.54-.45-.99-.99-.99H4.19C3.65 3 3 3.24 3 3.99 3 13.28 10.73 21 20.01 21c.71 0 .99-.63.99-1.18v-3.45c0-.54-.45-.99-.99-.99z"/></svg>
      </a>
    `;
    document.body.appendChild(wrap);

    // Avoid overlapping footer
    const footer = document.querySelector('.footer');
    if (footer) {
      const checkFooterOverlap = () => {
        const footerRect = footer.getBoundingClientRect();
        const windowH = window.innerHeight;
        const isNear = footerRect.top < windowH - 20;
        wrap.classList.toggle('near-footer', isNear);
      };
      window.addEventListener('scroll', checkFooterOverlap, { passive: true });
      checkFooterOverlap();
    }
  };

  const initHeaderBehavior = () => {
    // Ensure logo attributes are applied
    applyLogo();
    // Active nav link
    setActiveNav();

    // Hamburger toggle
    const hamburger = document.getElementById('hamburger');
    const navLinks = document.getElementById('navLinks');
    if (hamburger && navLinks) {
      hamburger.addEventListener('click', () => {
        hamburger.classList.toggle('active');
        navLinks.classList.toggle('open');
      });
    }

    // Navbar scroll behavior
    const navbar = document.querySelector('.navbar');
    if (navbar) {
      const onScroll = () => {
        navbar.classList.toggle('scrolled', window.scrollY > 40);
      };
      window.addEventListener('scroll', onScroll, { passive: true });
      onScroll();
    }
    // Initialize notification bar scroll behavior
    initNotifyBar();

    // Signal other scripts that header/footer are loaded
    window.SITE_COMPONENTS_READY = true;
    document.dispatchEvent(new Event('siteComponentsLoaded'));
  };

  const initialize = () => {
    loadFontAwesome();
    loadHeader();
    // applyLogo runs after header is injected
    loadFooter();
    // Initialize floating contact buttons
    initFloatingButtons();
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initialize, { once: true });
  } else {
    initialize();
  }
})();
