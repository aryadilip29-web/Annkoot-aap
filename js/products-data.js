const PRODUCTS_DATA = [
  {
    id: 'multi-grain-chokar',
    slug: 'multi-grain-chokar-hypro-milk-booster',
    name: 'Multi Grain Chokar',
    tag: 'Hypro Milk Booster',
    img: '/images/multi-grain-chokar.webp',
    description: 'A multi-grain nutrition blend designed to support milk productivity, digestion, and daily cattle strength.',
    highlights: ['Milk Booster', 'High Protein', 'Digestive Support', 'Daily Energy'],
    overview: 'Multi Grain Chokar combines selected grain bran fractions and nutrition-focused balancing to support consistent milk performance and healthy feed intake.',
    benefits: [
      'Supports milk quantity and quality with balanced nutrition.',
      'Helps maintain body condition and daily stamina.',
      'Improves feed acceptance and ration efficiency.',
      'Suitable for daily dairy herd feeding programs.'
    ],
    feeding: [
      'Introduce gradually over 3 to 5 days when switching feed.',
      'Use with clean water and a stable roughage plan.',
      'Consult your field advisor for age and yield-based quantity.'
    ],
    
    url: '/products/multi-grain-chokar-hypro-milk-booster/'
  },
  {
    id: 'regular-5000',
    slug: 'regular-5000-pashu-aahar',
    name: 'Regular 5000',
    tag: 'Regular Nutrition Feed',
    img: '/images/regular-5000.webp',
    description: 'Reliable everyday cattle feed developed for stable productivity and routine farm use.',
    highlights: ['Daily Feed', 'Balanced Formula', 'Cost Effective', 'Routine Use'],
    overview: 'Regular 5000 is formulated for farmers looking for dependable and economical daily nutrition without compromising feed quality standards.',
    benefits: [
      'Supports regular milk cycles in routine herds.',
      'Helps maintain appetite and energy levels.',
      'A practical option for daily farm economics.',
      'Designed for repeatable use in mixed herd systems.'
    ],
    feeding: [
      'Feed according to animal stage and milk output.',
      'Combine with dry fodder for optimum rumen function.',
      'Ensure gradual intake increase for new animals.'
    ],
    
    img: '/images/regular-5000.webp',
    url: '/products/regular-5000-pashu-aahar/'
  },
  {
    id: 'balanced-pashu-aahar',
    slug: 'Santulit-Pashu-aahar',
    name: 'Santulit Pashu Aahar',
    tag: 'Santulit Pashu Aahar',
    img: '/images/Santulit-Pashu-aahar.webp',
    description: 'Santulit Pashu Aahar is a balanced feed profile for nutrition uniformity across different productivity phases.',
    highlights: ['Balanced Nutrition', 'Uniform Mix', 'Herd Suitability', 'Improved Intake'],
    overview: 'Balanced Pashu Aahar is tailored for nutrient distribution consistency and improved feeding confidence in varied herd conditions.',
    benefits: [
      'Encourages consistent nutritional support per serving.',
      'Supports animal condition during variable weather.',
      'Helps reduce ration imbalance risk.',
      'Useful across mixed productivity groups.'
    ],
    feeding: [
      'Use as part of regular ration with local fodder.',
      'Split feed portions for better digestibility.',
      'Follow advisor guidance for best conversion.'
    ],
    
    url: '/products/Santulit-Pashu-aahar/'
  },
  {
    id: 'teen-ikka-pashu-aahaar',
    slug: 'teen-ikka-pashu-aahaar',
    name: 'Teen Ekka Pashu Aahar',
    tag: 'Economical Daily Nutrition',
    img: '/images/Teen-Ekka-Pashu-aahar.webp',
    description: 'Teen Ekka Pashu Aahar is specially formulated for farmers looking for high-quality daily nutrition at an affordable price.',
    highlights: ['Affordable Price', 'High Energy', 'Better Digestion', 'Daily Feeding Formula'],
    overview: 'Teen Ekka Pashu Aahar is specially formulated for farmers looking for high-quality daily nutrition at an affordable price. It supports healthy digestion, improves animal strength and maintains regular milk production while reducing feeding costs.',
    benefits: [
      'Affordable price for daily feeding programs.',
      'High energy formulation to support livestock strength.',
      'Promotes better digestion and feed conversion.',
      'Designed for consistent daily nutrition at lower cost.'
    ],
    feeding: [
      'Feed daily as part of a balanced ration.',
      'Mix with clean water for best intake.',
      'Adjust quantity based on animal size and production stage.'
    ],
   
    url: '/products/teen-ikka-pashu-aahaar/'
  },
  {
    id: 'super-shakti-pashu-aahar',
    slug: 'super-shakti-pashu-aahar',
    name: 'Super Shakti Pashu Aahar',
    tag: 'Performance Support Feed',
    img: '/images/Super-Shakti-pashu-aahar.webp',
    description: 'Performance-oriented feed designed for visible strength, activity, and production support.',
    highlights: ['Strength Support', 'Performance Feed', 'High Utility', 'Herd Fitness'],
    overview: 'Super Shakti emphasizes active productivity support where farmers seek stronger output with dependable daily feed behavior.',
    benefits: [
      'Supports active body condition and movement.',
      'Encourages sustained daily production response.',
      'Helps maintain herd vigor in demanding conditions.',
      'Suitable for productivity-focused feeding plans.'
    ],
    feeding: [
      'Adjust quantity according to workload and stage.',
      'Ensure regular hydration and mineral balance.',
      'Use with routine herd monitoring for best results.'
    ],
    url: '/products/super-shakti-pashu-aahar/'
  },
  {
    id: 'dairy-bypass-pashu-aahar',
    slug: 'dairy-bypass-pashu-aahar',
    name: 'Dairy Bypass Pashu Aahar',
    tag: 'Dairy Efficiency Feed',
    img: '/images/dairy-bypass-Pashu-aahar.webp',
    description: 'Specialized dairy feed variant oriented to efficient nutrient use in dairy-focused herds.',
    highlights: ['Dairy Focus', 'Efficient Nutrition', 'Milk Cycle Support', 'Advanced Blend'],
    overview: 'Dairy Bypass Pashu Aahar is structured to improve nutrient utilization patterns in dairy animals with higher production expectations.',
    benefits: [
      'Supports milk-focused feeding goals.',
      'Helps improve ration efficiency in dairy setups.',
      'Useful in herds requiring tighter nutrition planning.',
      'Built for consistent professional dairy management.'
    ],
    feeding: [
      'Feed under dairy advisor supervision for precision.',
      'Use stable routine times for best consistency.',
      'Maintain clean water and hygiene controls daily.'
    ],
    
    url: '/products/dairy-bypass-pashu-aahar/'
  }
];

if (typeof window !== 'undefined') {
  window.PRODUCTS_DATA = PRODUCTS_DATA;
}

if (typeof module !== 'undefined' && typeof module.exports !== 'undefined') {
  module.exports = PRODUCTS_DATA;
}
