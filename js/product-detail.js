const initProductDetailNav = () => {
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

if (!initProductDetailNav()) {
  document.addEventListener('siteComponentsLoaded', () => initProductDetailNav(), { once: true });
}
const detailRoot = document.getElementById('detailRoot');
const productImage = document.getElementById('productImage');
const productTag = document.getElementById('productTag');
/*const productAvailability = document.getElementById('productAvailability');*/
const productName = document.getElementById('productName');
const productDescription = document.getElementById('productDescription');
const productHighlights = document.getElementById('productHighlights');
const overviewText = document.getElementById('overviewText');
const benefitsList = document.getElementById('benefitsList');
const feedingList = document.getElementById('feedingList');
const enquiryBtn = document.getElementById('enquiryBtn');

const faqData = [
  {
    question: 'How quickly can results be observed?',
    answer: 'Most farmers report visible improvements in appetite, activity, and productivity within a short feeding cycle when used consistently.'
  },
  {
    question: 'Can this feed be mixed with local ration?',
    answer: 'Yes. Follow recommended feeding quantities and maintain gradual transitions for stable digestion and better outcomes.'
  },
  {
    question: 'How can I place bulk orders?',
    answer: 'Use Enquiry Now for dealer or bulk requirements, or connect directly via call for faster support.'
  }
];

const pathSegments = window.location.pathname.split('/').filter(Boolean);
const slug = pathSegments[pathSegments.length - 1];
const product = (window.PRODUCTS_DATA || []).find((p) => p.slug === slug);
const citySlug = pathSegments[0] === 'cattle-feed-manufacturer' && pathSegments[2] === 'products' ? pathSegments[1] : null;
const city = citySlug ? (window.CITIES_DATA || []).find((c) => c.slug === citySlug) : null;
const isCityProduct = Boolean(city);

const createOrUpdateMeta = (key, value) => {
  let element = document.querySelector(`meta[name="${key}"]`);
  if (!element) {
    element = document.createElement('meta');
    element.name = key;
    document.head.appendChild(element);
  }
  element.content = value;
};

const createOrUpdateMetaProperty = (property, value) => {
  let element = document.querySelector(`meta[property="${property}"]`);
  if (!element) {
    element = document.createElement('meta');
    element.setAttribute('property', property);
    document.head.appendChild(element);
  }
  element.content = value;
};

const createOrUpdateLink = (rel, href) => {
  let element = document.querySelector(`link[rel="${rel}"]`);
  if (!element) {
    element = document.createElement('link');
    element.rel = rel;
    document.head.appendChild(element);
  }
  element.href = href;
};

const updateStructuredData = (data) => {
  let script = document.getElementById('structuredData');
  if (!script) {
    script = document.createElement('script');
    script.id = 'structuredData';
    script.type = 'application/ld+json';
    document.head.appendChild(script);
  }
  script.textContent = JSON.stringify(data, null, 2);
};

const renderNotFound = () => {
  document.title = 'Product Not Found - Annkoot Pashu Aahar';
  createOrUpdateMeta('description', 'Product not found. Browse Annkoot Pashu Aahar products.');
  createOrUpdateMetaProperty('og:title', document.title);
  createOrUpdateMetaProperty('og:description', 'Product not found. Browse Annkoot Pashu Aahar products.');
  createOrUpdateMeta('twitter:title', document.title);
  createOrUpdateMeta('twitter:description', 'Product not found. Browse Annkoot Pashu Aahar products.');
  createOrUpdateLink('canonical', `${window.location.origin}/products/`);
  detailRoot.innerHTML = `
    <section class="detail-head">
      <div class="detail-container">
        <div class="detail-grid">
          <div class="detail-info not-found-message">
            <p class="detail-kicker">404 Error</p>
            <h1>Product Not Found</h1>
            <p>The product you are looking for does not exist or has been moved. Please browse our <a href="/products.html">product range</a> or return to the <a href="/">home page</a>.</p>
          </div>
        </div>
      </div>
    </section>`;
};

const loadProductPage = (product) => {
  const canonicalUrl = isCityProduct
    ? `${window.location.origin}/cattle-feed-manufacturer/${city.slug}/products/${product.slug}/`
    : `${window.location.origin}${product.url}`;
  const fallbackImage = '/images/multi-grain-chokar.png';
  const imagePath = product.img && product.img.startsWith('/') ? product.img : `/${product.img || fallbackImage}`;
  const imageUrl = `${window.location.origin}${imagePath}`;
  const availabilityCount = product.availableIn?.length || 0;
  /*const availabilityText = isCityProduct
    ? `Available in ${city.name}`
    : `Available in ${availabilityCount} city${availabilityCount === 1 ? '' : 'ies'}`;
*/
  document.title = `${product.name} | ${product.tag} - Annkoot Pashu Aahar`;
  createOrUpdateMeta('description', product.description);
  createOrUpdateMeta('keywords', `${product.name}, ${product.tag}, cattle feed, Annkoot`);
  createOrUpdateLink('canonical', canonicalUrl);
  createOrUpdateMetaProperty('og:title', document.title);
  createOrUpdateMetaProperty('og:description', product.description);
  createOrUpdateMetaProperty('og:url', canonicalUrl);
  createOrUpdateMetaProperty('og:type', 'product');
  createOrUpdateMetaProperty('og:image', imageUrl);
  createOrUpdateMetaProperty('og:image:alt', product.name);
  createOrUpdateMeta('twitter:card', 'summary_large_image');
  createOrUpdateMeta('twitter:title', document.title);
  createOrUpdateMeta('twitter:description', product.description);
  createOrUpdateMeta('twitter:image', imageUrl);

  const productSchema = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: product.description,
    image: [imageUrl],
    sku: product.id,
    brand: {
      '@type': 'Brand',
      name: 'Annkoot Pashu Aahar'
    },
    url: canonicalUrl,
    offers: {
      '@type': 'Offer',
      availability: 'https://schema.org/InStock',
      seller: {
        '@type': 'Organization',
        name: 'Annkoot Pashu Aahar'
      }
    }
  };

  const breadcrumbItems = [
    {
      '@type': 'ListItem',
      position: 1,
      name: 'Home',
      item: `${window.location.origin}/`
    }
  ];

  if (isCityProduct) {
    breadcrumbItems.push(
      {
        '@type': 'ListItem',
        position: 2,
        name: 'Cities',
        item: `${window.location.origin}/cattle-feed-manufacturer/`
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: city.name,
        item: `${window.location.origin}/cattle-feed-manufacturer/${city.slug}/`
      },
      {
        '@type': 'ListItem',
        position: 4,
        name: product.name,
        item: canonicalUrl
      }
    );
  } else {
    breadcrumbItems.push(
      {
        '@type': 'ListItem',
        position: 2,
        name: 'Products',
        item: `${window.location.origin}/products.html`
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: product.name,
        item: canonicalUrl
      }
    );
  }

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: breadcrumbItems
  };

  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqData.map(({ question, answer }) => ({
      '@type': 'Question',
      name: question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: answer
      }
    }))
  };

  updateStructuredData([productSchema, breadcrumbSchema, faqSchema]);

  productImage.src = imagePath;
  productImage.alt = product.name;
  productImage.onerror = () => {
    if (productImage.src !== `${window.location.origin}${fallbackImage}`) {
      productImage.src = fallbackImage;
    }
  };
  productTag.textContent = product.tag;
 /* productAvailability.textContent = availabilityText;*/
  productName.textContent = product.name;
  productDescription.textContent = product.description;
  overviewText.textContent = product.overview;
  productHighlights.innerHTML = product.highlights.map((h) => `<span>${h}</span>`).join('');
  benefitsList.innerHTML = product.benefits.map((b) => `<li>${b}</li>`).join('');
  feedingList.innerHTML = product.feeding.map((f) => `<li>${f}</li>`).join('');
  if (enquiryBtn) enquiryBtn.href = '/index.html#contact';
};

if (!product) {
  renderNotFound();
} else {
  loadProductPage(product);
}

const tabButtons = Array.from(document.querySelectorAll('.tab-btn'));
const tabPanels = Array.from(document.querySelectorAll('.tab-panel'));

tabButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    const tabId = btn.dataset.tab;
    tabButtons.forEach((b) => b.classList.remove('active'));
    tabPanels.forEach((p) => p.classList.remove('active'));
    btn.classList.add('active');
    const panel = document.getElementById(`tab-${tabId}`);
    if (panel) {
      panel.classList.add('active');
    }
  });
});

const faqItems = Array.from(document.querySelectorAll('.faq-item'));
faqItems.forEach((item) => {
  const trigger = item.querySelector('.faq-q');
  trigger.addEventListener('click', () => {
    item.classList.toggle('open');
  });
});
