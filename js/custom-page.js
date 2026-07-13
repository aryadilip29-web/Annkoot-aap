(function () {
  function initCustomHero() {
    document.querySelectorAll('[data-custom-hero]').forEach((hero) => {
      const slides = Array.from(hero.querySelectorAll('.hero-slide'));
      const dotsWrap = hero.querySelector('.custom-hero-dots');
      const next = hero.querySelector('.custom-hero-next');
      const prev = hero.querySelector('.custom-hero-prev');
      if (!slides.length) return;
      let current = 0;
      let timer = null;
      if (dotsWrap) {
        dotsWrap.innerHTML = slides.map((_, i) => `<button class="hero-dot ${i === 0 ? 'active' : ''}" aria-label="Go to slide ${i + 1}"></button>`).join('');
      }
      const dots = dotsWrap ? Array.from(dotsWrap.querySelectorAll('.hero-dot')) : [];
      const go = (index) => {
        slides[current].classList.remove('active');
        dots[current]?.classList.remove('active');
        current = (index + slides.length) % slides.length;
        slides[current].classList.add('active');
        dots[current]?.classList.add('active');
      };
      const restart = () => {
        if (timer) clearInterval(timer);
        if (slides.length > 1) timer = setInterval(() => go(current + 1), 5500);
      };
      next?.addEventListener('click', () => { go(current + 1); restart(); });
      prev?.addEventListener('click', () => { go(current - 1); restart(); });
      dots.forEach((dot, index) => dot.addEventListener('click', () => { go(index); restart(); }));
      restart();
    });
  }

  function initContactForms() {
    document.querySelectorAll('.custom-contact-form').forEach((form) => {
      form.addEventListener('submit', async (event) => {
        event.preventDefault();
        const message = form.querySelector('.custom-form-message');
        if (message) {
          message.textContent = 'Sending...';
          message.style.color = 'var(--green-700)';
        }
        const payload = Object.fromEntries(new FormData(form).entries());
        try {
          const response = await fetch('/api/contact', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
          });
          const result = await response.json();
          if (!response.ok || !result.ok) throw new Error(result.error || 'Unable to submit form.');
          form.reset();
          if (message) message.textContent = 'Thank you. Your enquiry has been submitted.';
        } catch (error) {
          if (message) {
            message.textContent = error.message || 'Submission failed.';
            message.style.color = '#dc2626';
          }
        }
      });
    });
  }

  function initAnimations() {
    if (!('IntersectionObserver' in window)) return;
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('aos-animate');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -50px 0px' });
    document.querySelectorAll('[data-aos]').forEach((element) => observer.observe(element));
  }

  function init() {
    initCustomHero();
    initContactForms();
    initAnimations();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
