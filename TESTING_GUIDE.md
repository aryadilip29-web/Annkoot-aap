# Testing Guide: Verify CSS Saving Fixes

## Quick Start

```bash
# 1. Start the server
cd /app
node server.js

# Expected output:
# Server running on port 3000

# 2. Open admin panel
# Navigate to: http://localhost:3000/admin
# Login with admin credentials

# 3. Test CSS saving
# Follow test cases below
```

---

## Test Cases

### ✅ Test Case 1: Baseline (2 Sections with Small CSS)

**Purpose:** Verify basic functionality still works

**Steps:**
1. Create new custom page
2. Add 2 sections
3. Add 5KB CSS to each section:
   ```css
   .section-1 {
       background: linear-gradient(to right, #667eea 0%, #764ba2 100%);
       padding: 60px 20px;
       min-height: 400px;
   }
   .section-1 h2 {
       font-size: 48px;
       color: white;
   }
   /* Add more CSS rules... */
   ```
4. Click "Save"
5. Reload the page
6. Open editor again

**Expected Result:**
- ✅ Page saves successfully
- ✅ CSS persists after reload
- ✅ No errors in console

---

### ✅ Test Case 2: Previous Failure Point (4 Sections with Medium CSS)

**Purpose:** Test the scenario that previously failed

**Steps:**
1. Create new custom page
2. Add 4 sections
3. Add 20KB CSS to each section (total: 80KB)
   - Use complex media queries
   - Add animations
   - Add multiple pseudo-selectors
4. Click "Save"
5. Check browser Network tab
6. Reload and verify

**Expected Result:**
- ✅ Page saves successfully (would have failed before)
- ✅ All 80KB of CSS persists
- ✅ No 413 Payload Too Large error
- ✅ No truncation warnings in server console

**Sample CSS (repeat/expand to reach 20KB):**
```css
/* Responsive Grid System */
.grid-container {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
    gap: 24px;
    padding: 40px;
}

@media (max-width: 768px) {
    .grid-container {
        grid-template-columns: 1fr;
        padding: 20px;
    }
}

/* Animations */
@keyframes fadeInUp {
    from {
        opacity: 0;
        transform: translateY(30px);
    }
    to {
        opacity: 1;
        transform: translateY(0);
    }
}

.animated-element {
    animation: fadeInUp 0.6s ease-out;
}

/* Add more CSS rules to reach 20KB... */
```

---

### ✅ Test Case 3: High Load (10 Sections with Large CSS)

**Purpose:** Stress test the new limits

**Steps:**
1. Create new custom page
2. Add 10 sections
3. Add 50KB CSS to each section (total: 500KB)
4. Monitor server console for size info messages
5. Save page
6. Verify in browser Network tab (should be < 5MB)

**Expected Result:**
- ✅ Page saves successfully
- ✅ All CSS persists
- ✅ Server console shows: `[CSS Size Info] Large CSS block detected: 50.0KB in section`
- ✅ Total payload < 5MB
- ✅ No errors

---

### ✅ Test Case 4: Edge Case (Single Section with 150KB CSS)

**Purpose:** Test individual section CSS limit

**Steps:**
1. Create new custom page with 1 section
2. Add 150KB CSS to that section
3. Save page
4. Check server console

**Expected Result:**
- ✅ Page saves successfully
- ✅ Server logs: `[CSS Size Info] Large CSS block detected: 150.0KB in section`
- ✅ No truncation (150KB < 200KB limit)
- ✅ All CSS persists

---

### ✅ Test Case 5: Truncation Warning (Single Section with 250KB CSS)

**Purpose:** Verify truncation warning works

**Steps:**
1. Create section with 250KB CSS (e.g., very large animation library)
2. Save page
3. Check server console
4. Reload and check saved CSS length

**Expected Result:**
- ✅ Server logs: `[CSS Truncation Warning] Section CSS truncated from 250000 to 200000 characters (244.1KB → 195.3KB)`
- ✅ CSS is truncated at 200KB
- ✅ Warning visible for debugging
- ✅ Page still saves (no crash)

**Generate 250KB CSS:**
```javascript
// Run in browser console to generate large CSS
const largeCss = Array.from({length: 5000}, (_, i) => `
.element-${i} {
    background: linear-gradient(${i}deg, #000, #fff);
    transform: rotate(${i}deg);
    /* 50 characters per rule × 5000 = 250KB */
}
`).join('\n');
console.log(largeCss.length); // Should be ~250,000
// Copy and paste into CSS editor
```

---

### ✅ Test Case 6: Payload Size Limit (Attempting > 5MB)

**Purpose:** Verify 5MB limit is enforced

**Steps:**
1. Try to create page with total payload > 5MB
   - 30+ sections with 180KB CSS each
2. Save page
3. Check response

**Expected Result:**
- ✅ If > 5MB: 413 Payload Too Large error
- ✅ Clear error message
- ✅ No data corruption
- ✅ Previous save is preserved

*Note: Creating > 5MB legitimately is difficult - this is a good protection*

---

## Browser Console Tests

### Monitor Network Requests

**Before saving large pages:**

```javascript
// Open browser DevTools → Console, paste:

// Monitor all fetch requests
const originalFetch = window.fetch;
window.fetch = function(...args) {
    const [url, options] = args;
    if (options && options.body) {
        const size = new Blob([options.body]).size;
        const sizeMB = (size / 1024 / 1024).toFixed(2);
        console.log(`📤 Fetch Request: ${url}`);
        console.log(`   Payload Size: ${sizeMB} MB`);
        if (size > 100000) {
            console.log(`   ⚠️ Large payload detected`);
        }
    }
    return originalFetch.apply(this, args);
};

console.log('✅ Network monitoring enabled');
```

**Expected output when saving:**
```
📤 Fetch Request: /api/admin/pages/page-abc123
   Payload Size: 0.52 MB
✅ Page saved successfully
```

---

## Server Console Tests

### Monitor CSS Processing

**After starting server, watch for:**

```bash
node server.js | grep -E "CSS|Warning|Info"
```

**Expected outputs:**

**Normal CSS (< 100KB):**
```
(No output - silent success)
```

**Large CSS (100-200KB):**
```
[CSS Size Info] Large CSS block detected: 120.5KB in section
```

**Truncated CSS (> 200KB):**
```
[CSS Truncation Warning] Section CSS truncated from 250000 to 200000 characters (244.1KB → 195.3KB)
```

---

## Performance Tests

### 1. Response Time Test

```bash
# Test save API response time
time curl -X PUT http://localhost:3000/api/admin/pages/test-id \
  -H "Content-Type: application/json" \
  -H "Cookie: annkoot_admin=1" \
  -d @test-payload.json

# Expected: < 500ms for 1MB payload
# Expected: < 2s for 5MB payload
```

### 2. Memory Usage Test

```bash
# Monitor Node.js memory while saving large pages
while true; do
    ps aux | grep "node server.js" | grep -v grep | awk '{print $6/1024 " MB"}'
    sleep 2
done

# Expected: < 200MB for typical usage
# Expected: < 500MB for 5MB payloads
```

---

## Automated Test Script

Create `/app/test_css_saving.sh`:

```bash
#!/bin/bash

echo "Running CSS Saving Tests..."

# Test 1: Small payload
echo "Test 1: Small payload (should succeed)"
curl -X POST http://localhost:3000/api/admin/pages \
  -H "Content-Type: application/json" \
  -H "Cookie: annkoot_admin=1" \
  -d '{
    "title": "Test Page Small",
    "customPath": "/test-small",
    "status": "draft",
    "sections": [{
      "type": "richText",
      "settings": {"customCss": "body { margin: 0; }"}
    }]
  }' | grep -q "\"ok\":true" && echo "✅ PASS" || echo "❌ FAIL"

# Test 2: Large payload (4 sections, 20KB CSS each)
echo "Test 2: Large payload (should succeed now, would fail before)"
LARGE_CSS=$(printf '.test%s { color: red; }\n' {1..1000})
curl -X POST http://localhost:3000/api/admin/pages \
  -H "Content-Type: application/json" \
  -H "Cookie: annkoot_admin=1" \
  -d "{
    \"title\": \"Test Page Large\",
    \"customPath\": \"/test-large\",
    \"status\": \"draft\",
    \"sections\": [
      {\"type\": \"richText\", \"settings\": {\"customCss\": \"$LARGE_CSS\"}},
      {\"type\": \"richText\", \"settings\": {\"customCss\": \"$LARGE_CSS\"}},
      {\"type\": \"richText\", \"settings\": {\"customCss\": \"$LARGE_CSS\"}},
      {\"type\": \"richText\", \"settings\": {\"customCss\": \"$LARGE_CSS\"}}
    ]
  }" | grep -q "\"ok\":true" && echo "✅ PASS" || echo "❌ FAIL"

echo "Tests complete!"
```

Run tests:
```bash
chmod +x /app/test_css_saving.sh
/app/test_css_saving.sh
```

---

## Troubleshooting

### Issue: "413 Payload Too Large" still appears

**Check:**
```bash
grep "limit:" /app/server.js
# Should show: limit: '5mb'
```

**Fix:**
```bash
# Restart server
pkill -f "node server.js"
node /app/server.js
```

### Issue: CSS is truncated at 20KB

**Check:**
```bash
grep "MAX_CSS_LENGTH" /app/lib/custom-pages.js
# Should show: const MAX_CSS_LENGTH = 200000;
```

**Fix:**
```bash
# Verify fix was applied
cat /app/FIXES_APPLIED.md
```

### Issue: No console warnings appear

**Check:**
```bash
# Make sure server is running
ps aux | grep "node server.js"

# Check if console.warn is working
node -e "console.warn('Test warning')"
```

### Issue: Old data still showing

**Clear cache:**
```bash
# Backup data
cp -r /app/data /app/data.backup

# Restart server
pkill -f "node server.js"
node /app/server.js
```

---

## Success Indicators

After running tests, you should see:

✅ **Pages with 5+ sections save correctly**  
✅ **CSS blocks up to 200KB persist**  
✅ **Server console shows size info for large CSS**  
✅ **No 413 Payload Too Large errors**  
✅ **No silent data loss**  
✅ **Previous 2-3 section limit is eliminated**

---

## Rollback Instructions

If you need to revert changes:

1. **Restore original limits:**
   ```bash
   # Edit /app/server.js line 163:
   app.use(express.json());  # Remove { limit: '5mb' }
   
   # Edit /app/lib/custom-pages.js line 371:
   return css.trim().slice(0, 20000);  # Revert to old limit
   ```

2. **Restart server:**
   ```bash
   pkill -f "node server.js"
   node /app/server.js
   ```

---

## Next Steps After Testing

1. ✅ Run all test cases above
2. ✅ Monitor server logs for 24-48 hours
3. ✅ Check for any performance issues
4. ✅ Document any edge cases found
5. ✅ Update admin user guide if needed

---

**Status:** Ready for testing  
**Documentation:** See `/app/ROOT_CAUSE_ANALYSIS.md` and `/app/FIXES_APPLIED.md`
