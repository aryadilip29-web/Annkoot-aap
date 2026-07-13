/**
 * Dealership Lead Form - Slot-Based Inline System
 * 
 * Architecture:
 * - ONE reusable form component loaded from /components/dealership-form.html
 * - Multiple CTA buttons with data-dealership-form-trigger
 * - Each button has a sibling [data-dealership-form-slot] div
 * - Form moves between slots; only one open at a time
 * - Uses CSS grid-template-rows for smooth accordion animation
 * - Normal document flow pushes sections down naturally
 */
(function () {
  'use strict';

  // Prevent duplicate initialization
  if (window.__dealershipFormInitialized) return;
  window.__dealershipFormInitialized = true;

  var formContainer = null;
  var formEl = null;
  var submitBtn = null;
  var messageEl = null;
  var activeSlot = null;
  var activeTrigger = null;
  var isSubmitting = false;
  var formReady = false;

  /**
   * Load the form component HTML once
   */
  function ensureFormLoaded() {
    if (formReady && formContainer && document.body.contains(formContainer)) {
      return Promise.resolve(formContainer);
    }

    return fetch('/components/dealership-form.html')
      .then(function (res) {
        if (!res.ok) throw new Error('Form fetch failed');
        return res.text();
      })
      .then(function (html) {
        var wrapper = document.createElement('div');
        wrapper.id = 'dealershipFormWrapper';
        wrapper.style.position = 'absolute';
        wrapper.style.width = '0';
        wrapper.style.height = '0';
        wrapper.style.overflow = 'hidden';
        wrapper.style.pointerEvents = 'none';
        wrapper.innerHTML = html;
        document.body.appendChild(wrapper);

        formContainer = document.getElementById('dealershipFormContainer');
        formEl = document.getElementById('dealershipLeadForm');
        submitBtn = document.getElementById('dealershipSubmitBtn');
        messageEl = document.getElementById('dealershipFormMessage');

        if (formContainer) {
          formContainer.hidden = false;
          formContainer.style.display = 'none';
        }

        initFormEvents();
        formReady = true;
        return formContainer;
      })
      .catch(function (err) {
        console.warn('Dealership form could not be loaded:', err);
        return null;
      });
  }

  /**
   * Find the form slot associated with a trigger button
   */
  function findSlotForTrigger(trigger) {
    // Look for the slot in the same parent CTA container
    var ctaWrap = trigger.closest('.dealership-section-cta');
    if (ctaWrap) {
      return ctaWrap.querySelector('[data-dealership-form-slot]');
    }
    // Fallback: look for next sibling slot
    var next = trigger.nextElementSibling;
    if (next && next.hasAttribute && next.hasAttribute('data-dealership-form-slot')) {
      return next;
    }
    return null;
  }

  /**
   * Close the currently open form in its slot
   */
  function closeActiveForm() {
    if (!activeSlot || !formContainer) return;

    // Remove is-open from slot
    activeSlot.classList.remove('is-open');

    // Reset aria-expanded on trigger
    if (activeTrigger) {
      activeTrigger.setAttribute('aria-expanded', 'false');
    }

    // After animation, hide the form container and move to stash
    var slotRef = activeSlot;
    setTimeout(function () {
      if (formContainer && !activeSlot) {
        formContainer.style.display = 'none';
      }
    }, 460);

    activeSlot = null;
    activeTrigger = null;
  }

  /**
   * Open the form in a specific slot
   */
  function openFormInSlot(slot, trigger) {
    if (!formContainer || !slot) return;

    // Move form container into the slot
    slot.appendChild(formContainer);
    formContainer.style.display = '';

    // Force reflow before adding animation class
    void slot.offsetHeight;

    // Open the slot
    slot.classList.add('is-open');

    // Update trigger state
    trigger.setAttribute('aria-expanded', 'true');

    // Track active state
    activeSlot = slot;
    activeTrigger = trigger;

    // Scroll to show the form after animation starts
    setTimeout(function () {
      scrollToForm(trigger);
    }, 120);
  }

  /**
   * Toggle form: open if closed, close if open (same trigger)
   */
  function toggleForm(trigger) {
    var slot = findSlotForTrigger(trigger);
    if (!slot) return;

    // If same trigger is already active, close it
    if (activeTrigger === trigger) {
      closeActiveForm();
      return;
    }

    // Close any currently open form first
    if (activeSlot) {
      closeActiveForm();
      // Small delay to let close animation start before opening new
      setTimeout(function () {
        openFormInSlot(slot, trigger);
      }, 80);
    } else {
      openFormInSlot(slot, trigger);
    }
  }

  /**
   * Smoothly scroll so CTA button and form start are visible
   */
  function scrollToForm(trigger) {
    if (!trigger) return;

    var rect = trigger.getBoundingClientRect();
    var headerHeight = 80; // Account for fixed navbar
    var notifyBar = document.getElementById('dealershipNotifyBar');
    if (notifyBar && notifyBar.classList.contains('visible')) {
      headerHeight += 40;
    }

    // If the trigger is already comfortably visible, don't scroll
    if (rect.top >= headerHeight && rect.top < window.innerHeight * 0.4) {
      return;
    }

    var scrollTarget = window.scrollY + rect.top - headerHeight - 16;
    window.scrollTo({
      top: Math.max(0, scrollTarget),
      behavior: 'smooth'
    });
  }

  /**
   * Initialize form-level events (validation, submit, checkbox sync)
   */
  function initFormEvents() {
    if (!formEl) return;

    // Mobile/WhatsApp sync checkbox
    var sameCheckbox = document.getElementById('dealershipSameNumber');
    var mobileInput = document.getElementById('dealershipMobile');
    var whatsappInput = document.getElementById('dealershipWhatsapp');

    if (sameCheckbox && mobileInput && whatsappInput) {
      sameCheckbox.addEventListener('change', function () {
        if (sameCheckbox.checked) {
          whatsappInput.value = mobileInput.value;
          whatsappInput.readOnly = true;
        } else {
          whatsappInput.readOnly = false;
        }
      });

      mobileInput.addEventListener('input', function () {
        if (sameCheckbox.checked) {
          whatsappInput.value = mobileInput.value;
        }
      });
    }

    // Restrict mobile input to digits only, max 10
    if (mobileInput) {
      mobileInput.addEventListener('input', function () {
        mobileInput.value = mobileInput.value.replace(/\D/g, '').slice(0, 10);
      });
    }

    // Restrict whatsapp input to digits only, max 10
    if (whatsappInput) {
      whatsappInput.addEventListener('input', function () {
        if (!whatsappInput.readOnly) {
          whatsappInput.value = whatsappInput.value.replace(/\D/g, '').slice(0, 10);
        }
      });
    }

    // Restrict pincode to digits only, max 6
    var pincodeInput = document.getElementById('dealershipPincode');
    if (pincodeInput) {
      pincodeInput.addEventListener('input', function () {
        pincodeInput.value = pincodeInput.value.replace(/\D/g, '').slice(0, 6);
      });
    }

    // Form submission
    formEl.addEventListener('submit', function (e) {
      e.preventDefault();
      handleSubmit();
    });
  }

  /**
   * Validate all fields
   */
  function validateForm() {
    var errors = {};
    var name = document.getElementById('dealershipName');
    var mobile = document.getElementById('dealershipMobile');
    var whatsapp = document.getElementById('dealershipWhatsapp');
    var city = document.getElementById('dealershipCity');
    var state = document.getElementById('dealershipState');
    var pincode = document.getElementById('dealershipPincode');
    var occupation = document.getElementById('dealershipOccupation');

    if (!name || !name.value.trim()) {
      errors.name = 'कृपया अपना नाम दर्ज करें';
    }

    var mobileVal = mobile ? mobile.value.trim() : '';
    if (!mobileVal) {
      errors.mobile = 'कृपया मोबाइल नंबर दर्ज करें';
    } else if (!/^[6-9]\d{9}$/.test(mobileVal)) {
      errors.mobile = 'कृपया सही 10 अंकों का मोबाइल नंबर दर्ज करें (6, 7, 8, या 9 से शुरू)';
    }

    var whatsappVal = whatsapp ? whatsapp.value.trim() : '';
    if (!whatsappVal) {
      errors.whatsapp = 'कृपया WhatsApp नंबर दर्ज करें';
    } else if (!/^\d{10}$/.test(whatsappVal)) {
      errors.whatsapp = 'कृपया सही 10 अंकों का WhatsApp नंबर दर्ज करें';
    }

    if (!city || !city.value.trim()) {
      errors.city = 'कृपया शहर दर्ज करें';
    }

    if (!state || !state.value) {
      errors.state = 'कृपया स्टेट चुनें';
    }

    var pincodeVal = pincode ? pincode.value.trim() : '';
    if (!pincodeVal) {
      errors.pincode = 'कृपया पिनकोड दर्ज करें';
    } else if (!/^\d{6}$/.test(pincodeVal)) {
      errors.pincode = 'कृपया सही 6 अंकों का पिनकोड दर्ज करें';
    }

    if (!occupation || !occupation.value) {
      errors.occupation = 'कृपया अपना व्यवसाय चुनें';
    }

    return errors;
  }

  /**
   * Show/hide field errors
   */
  function showErrors(errors) {
    var fields = ['name', 'mobile', 'whatsapp', 'city', 'state', 'pincode', 'occupation'];
    fields.forEach(function (field) {
      var capField = field.charAt(0).toUpperCase() + field.slice(1);
      var errorEl = document.getElementById('dealership' + capField + 'Error');
      var inputEl = document.getElementById('dealership' + capField);
      if (errorEl) {
        errorEl.textContent = errors[field] || '';
      }
      if (inputEl) {
        if (errors[field]) {
          inputEl.classList.add('dealership-lead-input-error');
        } else {
          inputEl.classList.remove('dealership-lead-input-error');
        }
      }
    });
  }

  /**
   * Handle form submission
   */
  function handleSubmit() {
    if (isSubmitting) return;

    var errors = validateForm();
    showErrors(errors);

    if (Object.keys(errors).length > 0) return;

    isSubmitting = true;
    setLoadingState(true);
    showMessage('', '');

    var payload = {
      name: document.getElementById('dealershipName').value.trim(),
      mobile: document.getElementById('dealershipMobile').value.trim(),
      whatsapp: document.getElementById('dealershipWhatsapp').value.trim(),
      city: document.getElementById('dealershipCity').value.trim(),
      state: document.getElementById('dealershipState').value,
      pincode: document.getElementById('dealershipPincode').value.trim(),
      occupation: document.getElementById('dealershipOccupation').value
    };

    fetch('/api/dealership-leads', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    })
      .then(function (res) {
        return res.json().then(function (data) {
          if (!res.ok) throw new Error(data.message || 'Unable to submit lead');
          return data;
        });
      })
      .then(function (data) {
        if (data.success) {
          showMessage('धन्यवाद! आपका डीलरशिप आवेदन सफलतापूर्वक भेज दिया गया है।', 'success');
          if (formEl) formEl.reset();
          var stateEl = document.getElementById('dealershipState');
          if (stateEl) stateEl.value = 'Bihar';
          var sameCheckbox = document.getElementById('dealershipSameNumber');
          var whatsappInput = document.getElementById('dealershipWhatsapp');
          if (sameCheckbox) sameCheckbox.checked = false;
          if (whatsappInput) whatsappInput.readOnly = false;
          showErrors({});
        } else {
          showMessage(data.message || 'आवेदन भेजने में असमर्थ। कृपया पुनः प्रयास करें।', 'error');
        }
      })
      .catch(function () {
        showMessage('नेटवर्क त्रुटि। कृपया अपना इंटरनेट कनेक्शन जांचें और पुनः प्रयास करें।', 'error');
      })
      .finally(function () {
        isSubmitting = false;
        setLoadingState(false);
      });
  }

  /**
   * Toggle loading state on submit button
   */
  function setLoadingState(loading) {
    if (!submitBtn) return;
    var textSpan = submitBtn.querySelector('.dealership-lead-button-text');
    var loaderSpan = submitBtn.querySelector('.dealership-lead-button-loader');
    if (loading) {
      submitBtn.disabled = true;
      if (textSpan) textSpan.hidden = true;
      if (loaderSpan) loaderSpan.hidden = false;
    } else {
      submitBtn.disabled = false;
      if (textSpan) textSpan.hidden = false;
      if (loaderSpan) loaderSpan.hidden = true;
    }
  }

  /**
   * Show message in the form
   */
  function showMessage(text, type) {
    if (!messageEl) return;
    messageEl.textContent = text;
    messageEl.className = 'dealership-lead-message';
    if (type === 'success') {
      messageEl.classList.add('dealership-lead-msg-success');
    } else if (type === 'error') {
      messageEl.classList.add('dealership-lead-msg-error');
    }
  }

  /**
   * Event delegation for ALL trigger buttons
   * Handles both section CTA buttons and notification bar
   * Works with dynamically loaded header/footer/components
   */
  document.addEventListener('click', function (e) {
    var trigger = e.target.closest('[data-dealership-form-trigger]');
    if (!trigger) return;

    e.preventDefault();
    e.stopPropagation();

    ensureFormLoaded().then(function () {
      if (!formContainer) return;

      // Check if this trigger has an associated slot
      var slot = findSlotForTrigger(trigger);
      if (slot) {
        // Slot-based toggle
        toggleForm(trigger);
      } else {
        // Fallback for triggers without slots (e.g., notification bar, other pages)
        // Find the first available slot on the page, or use legacy behavior
        var firstSlot = document.querySelector('[data-dealership-form-slot]');
        if (firstSlot) {
          var firstCta = firstSlot.closest('.dealership-section-cta');
          var firstTrigger = firstCta ? firstCta.querySelector('[data-dealership-form-trigger]') : null;
          if (firstTrigger) {
            toggleForm(firstTrigger);
            // Scroll to that section
            setTimeout(function () {
              if (firstCta) {
                var rect = firstCta.getBoundingClientRect();
                var scrollTarget = window.scrollY + rect.top - 100;
                window.scrollTo({ top: Math.max(0, scrollTarget), behavior: 'smooth' });
              }
            }, 150);
          }
        }
      }
    });
  });

})();
