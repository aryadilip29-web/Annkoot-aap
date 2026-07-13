// === DEALERSHIP INDIA - ENHANCED SCRIPTS ===

// === HERO CAROUSEL ===
class HeroCarousel {
  constructor() {
    this.carousel = document.getElementById('heroCarousel');
    this.slides = this.carousel.querySelectorAll('.di-hero-slide');
    this.dotsContainer = document.getElementById('heroDots');
    this.prevBtn = document.querySelector('.di-hero-prev');
    this.nextBtn = document.querySelector('.di-hero-next');
    this.currentIndex = 0;
    this.autoPlayInterval = null;
    this.autoPlayDelay = 6000;
    
    this.init();
  }
  
  init() {
    // Create dots
    this.slides.forEach((_, index) => {
      const dot = document.createElement('div');
      dot.className = 'di-hero-dot' + (index === 0 ? ' active' : '');
      dot.addEventListener('click', () => this.goToSlide(index));
      this.dotsContainer.appendChild(dot);
    });
    
    this.dots = this.dotsContainer.querySelectorAll('.di-hero-dot');
    
    // Button events
    this.prevBtn.addEventListener('click', () => {
      this.prevSlide();
      this.resetAutoPlay();
    });
    
    this.nextBtn.addEventListener('click', () => {
      this.nextSlide();
      this.resetAutoPlay();
    });
    
    // Start auto-play
    this.startAutoPlay();
    
    // Pause on hover
    this.carousel.addEventListener('mouseenter', () => this.stopAutoPlay());
    this.carousel.addEventListener('mouseleave', () => this.startAutoPlay());
  }
  
  goToSlide(index) {
    this.slides[this.currentIndex].classList.remove('active');
    this.dots[this.currentIndex].classList.remove('active');
    
    this.currentIndex = index;
    
    this.slides[this.currentIndex].classList.add('active');
    this.dots[this.currentIndex].classList.add('active');
  }
  
  nextSlide() {
    const nextIndex = (this.currentIndex + 1) % this.slides.length;
    this.goToSlide(nextIndex);
  }
  
  prevSlide() {
    const prevIndex = (this.currentIndex - 1 + this.slides.length) % this.slides.length;
    this.goToSlide(prevIndex);
  }
  
  startAutoPlay() {
    this.autoPlayInterval = setInterval(() => this.nextSlide(), this.autoPlayDelay);
  }
  
  stopAutoPlay() {
    if (this.autoPlayInterval) {
      clearInterval(this.autoPlayInterval);
      this.autoPlayInterval = null;
    }
  }
  
  resetAutoPlay() {
    this.stopAutoPlay();
    this.startAutoPlay();
  }
}

// === PRODUCTS CAROUSEL ===
class ProductsCarousel {
  constructor() {
    this.track = document.getElementById('productsTrack');
    this.prevBtn = document.querySelector('.di-prod-prev');
    this.nextBtn = document.querySelector('.di-prod-next');
    this.scrollAmount = 344; // card width + gap
    
    this.init();
  }
  
  init() {
    this.prevBtn.addEventListener('click', () => this.scrollPrev());
    this.nextBtn.addEventListener('click', () => this.scrollNext());
    
    // Touch/swipe support
    let isDown = false;
    let startX;
    let scrollLeft;
    
    this.track.addEventListener('mousedown', (e) => {
      isDown = true;
      startX = e.pageX - this.track.offsetLeft;
      scrollLeft = this.track.scrollLeft;
    });
    
    this.track.addEventListener('mouseleave', () => {
      isDown = false;
    });
    
    this.track.addEventListener('mouseup', () => {
      isDown = false;
    });
    
    this.track.addEventListener('mousemove', (e) => {
      if (!isDown) return;
      e.preventDefault();
      const x = e.pageX - this.track.offsetLeft;
      const walk = (x - startX) * 2;
      this.track.scrollLeft = scrollLeft - walk;
    });
  }
  
  scrollNext() {
    this.track.scrollBy({
      left: this.scrollAmount,
      behavior: 'smooth'
    });
  }
  
  scrollPrev() {
    this.track.scrollBy({
      left: -this.scrollAmount,
      behavior: 'smooth'
    });
  }
}

// === SMOOTH SCROLL ===
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
  anchor.addEventListener('click', function (e) {
    const href = this.getAttribute('href');
    if (href === '#') return;
    
    e.preventDefault();
    const target = document.querySelector(href);
    if (target) {
      const offsetTop = target.offsetTop - 80;
      window.scrollTo({
        top: offsetTop,
        behavior: 'smooth'
      });
    }
  });
});

// === INTERSECTION OBSERVER FOR ANIMATIONS ===
const observerOptions = {
  threshold: 0.1,
  rootMargin: '0px 0px -50px 0px'
};

const observer = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('animate-in');
      observer.unobserve(entry.target);
    }
  });
}, observerOptions);

// Observe elements for animation
document.querySelectorAll('.di-market-card, .di-benefit-card, .di-applicant-card, .di-timeline-item').forEach(el => {
  el.style.opacity = '0';
  el.style.transform = 'translateY(30px)';
  el.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
  observer.observe(el);
});

// Add animation class styles
const style = document.createElement('style');
style.textContent = `
  .animate-in {
    opacity: 1 !important;
    transform: translateY(0) !important;
  }
`;
document.head.appendChild(style);

// === DEALERSHIP FORM HANDLING ===
// Same number checkbox functionality
const sameNumberCheckbox = document.getElementById('dealershipSameNumber');
const whatsappInput = document.getElementById('dealershipWhatsapp');
const mobileInput = document.getElementById('dealershipMobile');

if (sameNumberCheckbox && whatsappInput && mobileInput) {
  sameNumberCheckbox.addEventListener('change', function() {
    if (this.checked) {
      whatsappInput.value = mobileInput.value;
      whatsappInput.readOnly = true;
      whatsappInput.style.opacity = '0.6';
    } else {
      whatsappInput.value = '';
      whatsappInput.readOnly = false;
      whatsappInput.style.opacity = '1';
    }
  });
  
  mobileInput.addEventListener('input', function() {
    if (sameNumberCheckbox.checked) {
      whatsappInput.value = this.value;
    }
  });
}

// Form submission
const form = document.getElementById('dealershipLeadForm');
const submitBtn = document.getElementById('dealershipSubmitBtn');
const messageEl = document.getElementById('dealershipFormMessage');

if (form) {
  form.addEventListener('submit', async function(e) {
    e.preventDefault();
    
    // Basic validation
    const requiredFields = form.querySelectorAll('[required]');
    let isValid = true;
    
    requiredFields.forEach(field => {
      if (!field.value.trim()) {
        isValid = false;
        field.style.borderColor = '#ef4444';
      } else {
        field.style.borderColor = '';
      }
    });
    
    if (!isValid) {
      messageEl.textContent = 'कृपया सभी आवश्यक फ़ील्ड भरें।';
      messageEl.style.color = '#ef4444';
      messageEl.style.display = 'block';
      return;
    }
    
    // Show loading state
    const buttonText = submitBtn.querySelector('.dealership-lead-button-text');
    const buttonLoader = submitBtn.querySelector('.dealership-lead-button-loader');
    
    buttonText.hidden = true;
    buttonLoader.hidden = false;
    submitBtn.disabled = true;
    
    // Collect form data
    const formData = {
      name: document.getElementById('dealershipName').value,
      mobile: document.getElementById('dealershipMobile').value,
      whatsapp: document.getElementById('dealershipWhatsapp').value,
      city: document.getElementById('dealershipCity').value,
      state: document.getElementById('dealershipState').value,
      pincode: document.getElementById('dealershipPincode').value,
      occupation: document.getElementById('dealershipOccupation').value,
      timestamp: new Date().toISOString()
    };
    
    try {
      const response = await fetch('/api/dealership-leads', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(formData)
      });
      
      if (response.ok) {
        messageEl.textContent = '✅ आपका आवेदन सफलतापूर्वक प्राप्त हो गया है। हमारी टीम जल्द ही आपसे संपर्क करेगी।';
        messageEl.style.color = '#16a34a';
        messageEl.style.display = 'block';
        form.reset();
        
        // Scroll to message
        messageEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      } else {
        throw new Error('Submission failed');
      }
    } catch (error) {
      messageEl.textContent = '❌ आवेदन भेजने में समस्या हुई। कृपया बाद में प्रयास करें या कॉल करें।';
      messageEl.style.color = '#ef4444';
      messageEl.style.display = 'block';
    } finally {
      buttonText.hidden = false;
      buttonLoader.hidden = true;
      submitBtn.disabled = false;
    }
  });
}

// === INITIALIZE ===
document.addEventListener('DOMContentLoaded', () => {
  // Initialize carousels
  new HeroCarousel();
  new ProductsCarousel();
  
  // Add stagger animation to grid items
  document.querySelectorAll('.di-market-grid, .di-benefits-grid, .di-applicant-grid').forEach(grid => {
    const items = grid.children;
    Array.from(items).forEach((item, index) => {
      item.style.transitionDelay = `${index * 0.1}s`;
    });
  });
});
