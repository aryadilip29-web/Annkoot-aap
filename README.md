# Annkoot Pashu Aahar Website - Node.js Version

## File Structure
```
├── server.js           (Express server)
├── package.json        (Node dependencies and scripts)
├── index.html          (Main HTML file)
├── css/
│   └── style.css       (All styles)
├── js/
│   └── main.js         (All JavaScript)
├── data/
│   └── contact-submissions.json (auto-created)
└── README.md           (This file)
```

## Run with Node.js

### 1) Install dependencies
```bash
npm install
```

### 2) Start server
```bash
npm start
```

Open: http://localhost:3000

### 3) Contact form backend
- The form now posts to `/api/contact`
- Submissions are saved in `data/contact-submissions.json`

### 4) Admin view
- Open `/admin` to view all contact submissions in a table
- JSON endpoint is also available at `/api/contact`

## Optional Development Command
```bash
npm run dev
```

## Features
- ✅ Fully responsive design (mobile, tablet, desktop)
- ✅ Animated hero carousel with product slides
- ✅ Smooth scroll animations
- ✅ Interactive testimonials slider
- ✅ Animated statistics counters
- ✅ Contact form (frontend only)
- ✅ Contact form API (Node.js/Express)
- ✅ All CSS animations and effects
- ✅ Modern browser compatible

## Browser Compatibility
- Chrome/Edge 80+
- Firefox 75+
- Safari 13+
- Opera 67+

## Notes
- Product images are loaded from the original Annkoot CDN (requires internet)
- To make fully offline, download all images and update image paths in `js/main.js`
- Google Fonts are loaded from CDN (requires internet)
- For fully offline fonts, download fonts locally and update CSS @font-face rules

## Customization
- **Colors**: Edit CSS variables in `css/style.css` (look for `:root`)
- **Content**: Edit HTML content in `index.html`
- **Products**: Edit product data in `js/main.js` (productGridData array)
- **Hero Slides**: Edit hero slide data in `js/main.js` (heroSlides array)
