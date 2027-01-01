(() => {
  'use strict';

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.documentElement.classList.add('js-enabled');

  /* ------------------------------------------------------------------------
     Sticky Header Scroll State
     ------------------------------------------------------------------------ */
  const header = document.querySelector('.site-header');
  if (header) {
    const updateHeader = () => {
      header.classList.toggle('is-scrolled', window.scrollY > 12);
    };
    updateHeader();
    window.addEventListener('scroll', updateHeader, { passive: true });
  }

  /* ------------------------------------------------------------------------
     Accessible Mobile Navigation Drawer
     ------------------------------------------------------------------------ */
  const navToggle = document.querySelector('.nav-toggle');
  const navLinks = document.querySelector('.nav-links');

  if (navToggle && navLinks) {
    const setMenuOpen = (isOpen) => {
      navToggle.setAttribute('aria-expanded', String(isOpen));
      navToggle.setAttribute('aria-label', isOpen ? 'Close navigation menu' : 'Open navigation menu');
      navLinks.classList.toggle('is-open', isOpen);
    };

    navToggle.addEventListener('click', () => {
      const expanded = navToggle.getAttribute('aria-expanded') === 'true';
      setMenuOpen(!expanded);
    });

    navLinks.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => setMenuOpen(false));
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && navLinks.classList.contains('is-open')) {
        setMenuOpen(false);
        navToggle.focus();
      }
    });

    document.addEventListener('click', (e) => {
      if (
        navLinks.classList.contains('is-open') &&
        !navLinks.contains(e.target) &&
        !navToggle.contains(e.target)
      ) {
        setMenuOpen(false);
      }
    });
  }

  /* ------------------------------------------------------------------------
     Hero Slideshow (Accessible, Touch-Friendly, Zero Dependencies)
     ------------------------------------------------------------------------ */
  const hero = document.querySelector('[data-carousel]');
  if (hero) {
    const slides = Array.from(hero.querySelectorAll('.hero__slide'));
    const dots = Array.from(hero.querySelectorAll('.hero__dot'));
    const captionEl = hero.querySelector('[data-carousel-caption]');
    const prevBtn = hero.querySelector('[data-carousel-prev]');
    const nextBtn = hero.querySelector('[data-carousel-next]');
    const toggleBtn = hero.querySelector('[data-carousel-toggle]');
    const progressBar = hero.querySelector('[data-carousel-progress]');

    const INTERVAL_MS = 6000;
    let currentIndex = 0;
    let isPlaying = !prefersReducedMotion;
    let timerId = null;

    const restartProgress = () => {
      if (!progressBar) return;
      progressBar.classList.remove('is-running');
      void progressBar.offsetWidth; // trigger reflow to restart CSS animation
      if (isPlaying && !prefersReducedMotion) {
        progressBar.classList.add('is-running');
      }
    };

    const showSlide = (nextIdx) => {
      const total = slides.length;
      currentIndex = ((nextIdx % total) + total) % total;

      slides.forEach((slide, i) => {
        const active = i === currentIndex;
        slide.classList.toggle('is-active', active);
        slide.setAttribute('aria-hidden', String(!active));
      });

      dots.forEach((dot, i) => {
        const active = i === currentIndex;
        dot.classList.toggle('is-active', active);
        dot.setAttribute('aria-selected', String(active));
      });

      if (captionEl) {
        captionEl.textContent = slides[currentIndex].dataset.caption || '';
      }

      restartProgress();
    };

    const stopAutoplay = () => {
      if (timerId !== null) {
        window.clearInterval(timerId);
        timerId = null;
      }
      if (progressBar) {
        progressBar.classList.remove('is-running');
      }
    };

    const startAutoplay = () => {
      stopAutoplay();
      if (!isPlaying || slides.length < 2) return;
      restartProgress();
      timerId = window.setInterval(() => showSlide(currentIndex + 1), INTERVAL_MS);
    };

    const updateToggleIcon = () => {
      if (!toggleBtn) return;
      toggleBtn.setAttribute('aria-pressed', String(!isPlaying));
      toggleBtn.setAttribute('aria-label', isPlaying ? 'Pause slideshow' : 'Play slideshow');
      toggleBtn.innerHTML = isPlaying
        ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>'
        : '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><polygon points="6,4 20,12 6,20"/></svg>';
    };

    prevBtn?.addEventListener('click', () => {
      showSlide(currentIndex - 1);
      startAutoplay();
    });

    nextBtn?.addEventListener('click', () => {
      showSlide(currentIndex + 1);
      startAutoplay();
    });

    dots.forEach((dot, index) => {
      dot.addEventListener('click', () => {
        showSlide(index);
        startAutoplay();
      });
    });

    toggleBtn?.addEventListener('click', () => {
      isPlaying = !isPlaying;
      updateToggleIcon();
      if (isPlaying) {
        startAutoplay();
      } else {
        stopAutoplay();
      }
    });

    // Keyboard navigation when focus is inside hero
    hero.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') {
        showSlide(currentIndex - 1);
        startAutoplay();
      } else if (e.key === 'ArrowRight') {
        showSlide(currentIndex + 1);
        startAutoplay();
      }
    });

    // Touch swipe support for mobile & tablet
    let touchStartX = null;
    let touchStartY = null;

    hero.addEventListener('touchstart', (e) => {
      if (e.touches.length === 1) {
        touchStartX = e.touches[0].clientX;
        touchStartY = e.touches[0].clientY;
      }
    }, { passive: true });

    hero.addEventListener('touchend', (e) => {
      if (touchStartX === null || touchStartY === null) return;
      const dx = e.changedTouches[0].clientX - touchStartX;
      const dy = e.changedTouches[0].clientY - touchStartY;
      touchStartX = null;
      touchStartY = null;

      if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy)) {
        showSlide(dx < 0 ? currentIndex + 1 : currentIndex - 1);
        startAutoplay();
      }
    }, { passive: true });

    // Pause when tab is hidden
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        stopAutoplay();
      } else if (isPlaying) {
        startAutoplay();
      }
    });

    showSlide(0);
    updateToggleIcon();
    if (isPlaying) startAutoplay();
  }

  /* ------------------------------------------------------------------------
     Accessible Photo Gallery Lightbox (<dialog>)
     ------------------------------------------------------------------------ */
  const galleryButtons = Array.from(document.querySelectorAll('[data-lightbox-index]'));
  const lightbox = document.getElementById('gallery-lightbox');

  if (galleryButtons.length && lightbox && typeof lightbox.showModal === 'function') {
    const imgEl = lightbox.querySelector('.lightbox__img');
    const captionEl = lightbox.querySelector('.lightbox__caption');
    const closeBtn = lightbox.querySelector('[data-lightbox-close]');
    const prevBtn = lightbox.querySelector('[data-lightbox-prev]');
    const nextBtn = lightbox.querySelector('[data-lightbox-next]');
    let activeIdx = 0;

    const showItem = (index) => {
      activeIdx = ((index % galleryButtons.length) + galleryButtons.length) % galleryButtons.length;
      const btn = galleryButtons[activeIdx];
      imgEl.src = btn.dataset.src || '';
      imgEl.alt = btn.dataset.alt || '';
      captionEl.textContent = btn.dataset.caption || '';
    };

    galleryButtons.forEach((btn, idx) => {
      btn.addEventListener('click', () => {
        showItem(idx);
        lightbox.showModal();
      });
    });

    closeBtn?.addEventListener('click', () => lightbox.close());
    prevBtn?.addEventListener('click', () => showItem(activeIdx - 1));
    nextBtn?.addEventListener('click', () => showItem(activeIdx + 1));

    lightbox.addEventListener('click', (e) => {
      if (e.target === lightbox) lightbox.close();
    });

    lightbox.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') showItem(activeIdx - 1);
      if (e.key === 'ArrowRight') showItem(activeIdx + 1);
    });
  }

  /* ------------------------------------------------------------------------
     Scroll Reveal (Progressive Enhancement)
     ------------------------------------------------------------------------ */
  const revealItems = Array.from(document.querySelectorAll('[data-reveal]'));
  if (revealItems.length) {
    if (prefersReducedMotion || !('IntersectionObserver' in window)) {
      revealItems.forEach((el) => el.classList.add('is-visible'));
    } else {
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add('is-visible');
              observer.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.12, rootMargin: '0px 0px -32px 0px' }
      );
      revealItems.forEach((el) => observer.observe(el));
    }
  }

  /* ------------------------------------------------------------------------
     Responsive JotForm Embed Height Listener
     ------------------------------------------------------------------------ */
  const jotformIframe = document.getElementById('JotFormIFrame');
  if (jotformIframe) {
    const frameWrap = jotformIframe.closest('.contact-frame-wrap');
    jotformIframe.addEventListener('load', () => {
      frameWrap?.classList.add('is-loaded');
    });

    window.addEventListener('message', (e) => {
      if (typeof e.origin !== 'string' || !/(^|\.)jotform\.(com|us|co|me)$/i.test(new URL(e.origin).hostname)) {
        return;
      }
      if (typeof e.data !== 'string') return;
      const args = e.data.split(':');
      switch (args[0]) {
        case 'scrollIntoView':
          jotformIframe.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth' });
          break;
        case 'setHeight': {
          const parsed = parseInt(args[1], 10);
          if (!Number.isNaN(parsed) && parsed > 200) {
            jotformIframe.style.height = `${parsed + 24}px`;
          }
          break;
        }
        case 'collapseErrorPage':
          if (jotformIframe.clientHeight > window.innerHeight) {
            jotformIframe.style.height = `${window.innerHeight}px`;
          }
          break;
        case 'reloadPage':
          window.location.reload();
          break;
        default:
          break;
      }
    });
  }
})();
