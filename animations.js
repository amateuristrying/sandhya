/**
 * Sandhyam text & block animations (GSAP 3 + ScrollTrigger + SplitText).
 *
 * Every animated element carries data-anim="<effect>". Each effect is different so the page never repeats itself:
 * characters rising through a mask, words un-blurring, lines wiping up, letters scattering into place, a clip-path
 * wipe, a typewriter, a scroll-scrubbed word highlight, and so on. Animations play once when an element scrolls into
 * view; scrolling itself is always the browser's own.
 *
 * If GSAP fails to load, or the visitor prefers reduced motion, everything is simply shown as-is.
 */
(function () {
  const root = document.documentElement;
  const reveal = () => root.classList.remove('anim-pending');

  if (!window.gsap || !window.ScrollTrigger || !window.SplitText ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    reveal();
    return;
  }

  gsap.registerPlugin(ScrollTrigger, SplitText);

  const ONCE = { start: 'top 86%', toggleActions: 'play none none none' };
  const trigger = (el, extra = {}) => ({ trigger: el, ...ONCE, ...extra });
  const show = (el) => gsap.set(el, { visibility: 'visible' });

  /**
   * Buttons and cards have CSS hover transitions on every property, which would smear GSAP's frames. Switch them off
   * for the entrance and hand them back afterwards (returns the tween's onComplete).
   */
  const calm = (targets) => {
    gsap.set(targets, { transition: 'none' });
    return () => gsap.set(targets, { clearProps: 'transition' });
  };

  /**
   * Split text, show the parent, and build the tween from the pieces. autoSplit re-splits on resize/font swap.
   * Letter effects always split into words too, so a line can never break in the middle of a word.
   */
  function split(el, type, build, opts = {}) {
    SplitText.create(el, {
      type,
      autoSplit: type.includes('lines'),
      ...opts,
      onSplit(self) {
        show(el);
        return build(self);
      },
    });
  }

  const effects = {
    // ── Hero (plays on load as one timeline, see below) ──
    'hero-brand': (el, tl) => {
      const emblem = el.querySelector('.brand-emblem');
      const word = el.querySelector('.brand-word');
      show(el);
      tl.from(emblem, { scale: 0.6, rotate: -12, autoAlpha: 0, duration: 1.4, ease: 'expo.out' }, 0);
      SplitText.create(word, {
        type: 'words,chars',
        onSplit(self) {
          tl.from(self.chars, { y: 30, autoAlpha: 0, filter: 'blur(6px)', stagger: 0.05, duration: 0.9, ease: 'power3.out' }, 0.25);
        },
      });
    },
    'hero-chars': (el, tl) => {
      SplitText.create(el, {
        type: 'lines,chars',
        mask: 'lines',
        linesClass: 'split-line',
        onSplit(self) {
          show(el);
          tl.from(self.chars, { yPercent: 115, rotateX: -70, transformOrigin: '50% 100%', stagger: 0.028, duration: 1.1, ease: 'expo.out' }, 0.55);
        },
      });
    },
    'hero-words': (el, tl) => {
      SplitText.create(el, {
        type: 'words',
        onSplit(self) {
          show(el);
          tl.from(self.words, { autoAlpha: 0, y: 14, filter: 'blur(8px)', stagger: 0.035, duration: 0.9, ease: 'power2.out' }, 1.15);
        },
      });
    },
    'hero-pop': (el, tl) => {
      show(el);
      tl.from(el.children, { autoAlpha: 0, y: 26, scale: 0.9, stagger: 0.14, duration: 0.9, ease: 'back.out(1.8)', onComplete: calm(el.children) }, 1.55);
    },
    'nav-brand': (el, tl) => {
      show(el);
      tl.from(el, { autoAlpha: 0, x: -24, duration: 1, ease: 'power3.out' }, 0.1);
    },

    // ── Scroll-triggered ──
    // Small caps labels: letter-spacing opens out as they fade in.
    tracking: (el) => {
      show(el);
      gsap.from(el, { autoAlpha: 0, letterSpacing: '0.9em', duration: 1.3, ease: 'power3.out', scrollTrigger: trigger(el) });
    },
    // Lines slide up out of a mask, one after another.
    'lines-mask': (el) => split(el, 'lines', (s) =>
      gsap.from(s.lines, { yPercent: 105, stagger: 0.12, duration: 1.1, ease: 'expo.out', scrollTrigger: trigger(el) }),
      { mask: 'lines' }),
    // Lines fade up softly with a little drift.
    'lines-fade': (el) => split(el, 'lines', (s) =>
      gsap.from(s.lines, { autoAlpha: 0, y: 22, stagger: 0.09, duration: 1, ease: 'power2.out', scrollTrigger: trigger(el) })),
    // Words brighten from faint to full as you scroll through them (scrubbed, not once).
    'scrub-words': (el) => split(el, 'words', (s) =>
      gsap.fromTo(s.words, { opacity: 0.14 }, {
        opacity: 1, stagger: 0.1, ease: 'none',
        scrollTrigger: { trigger: el, start: 'top 85%', end: 'bottom 55%', scrub: 0.6 },
      })),
    // Letters fly in from random places and settle.
    'chars-scatter': (el) => split(el, 'words,chars', (s) =>
      gsap.from(s.chars, {
        autoAlpha: 0,
        x: () => gsap.utils.random(-60, 60),
        y: () => gsap.utils.random(-50, 50),
        rotate: () => gsap.utils.random(-45, 45),
        stagger: { each: 0.025, from: 'random' },
        duration: 1.2, ease: 'power4.out', scrollTrigger: trigger(el),
      })),
    // Letters bloom from the centre outward.
    'chars-bloom': (el) => split(el, 'words,chars', (s) =>
      gsap.from(s.chars, {
        autoAlpha: 0, scale: 0, transformOrigin: '50% 80%',
        stagger: { each: 0.03, from: 'center' }, duration: 0.9, ease: 'back.out(2.2)', scrollTrigger: trigger(el),
      })),
    // Whole heading revealed by a left-to-right wipe.
    'clip-wipe': (el) => {
      show(el);
      gsap.fromTo(el, { clipPath: 'inset(0 100% 0 0)' }, {
        clipPath: 'inset(0 0% 0 0)', duration: 1.5, ease: 'power4.inOut', scrollTrigger: trigger(el),
      });
    },
    // Words rise with a skew that straightens out.
    'words-skew': (el) => split(el, 'words', (s) =>
      gsap.from(s.words, {
        autoAlpha: 0, y: 70, skewY: 10, stagger: 0.12, duration: 1.2, ease: 'expo.out', scrollTrigger: trigger(el),
      })),
    // Words un-blur into place.
    'words-blur': (el) => split(el, 'words', (s) =>
      gsap.from(s.words, {
        autoAlpha: 0, filter: 'blur(10px)', y: 8, stagger: 0.03, duration: 1, ease: 'power2.out', scrollTrigger: trigger(el),
      })),
    // Typed out letter by letter.
    typewriter: (el) => split(el, 'words,chars', (s) =>
      gsap.from(s.chars, { autoAlpha: 0, duration: 0.01, stagger: 0.022, ease: 'none', scrollTrigger: trigger(el) })),
    fade: (el) => {
      show(el);
      gsap.from(el, { autoAlpha: 0, duration: 1.2, ease: 'power1.out', scrollTrigger: trigger(el) });
    },

    // ── Blocks ──
    // Language chips pop in one by one.
    'stagger-pop': (el) => {
      show(el);
      gsap.from(el.children, {
        autoAlpha: 0, scale: 0.6, y: 10, stagger: 0.06, duration: 0.6, ease: 'back.out(2.5)', onComplete: calm(el.children), scrollTrigger: trigger(el),
      });
    },
    // Steps rise in sequence.
    'stagger-up': (el) => {
      show(el);
      gsap.from(el.children, { autoAlpha: 0, y: 30, stagger: 0.15, duration: 0.9, ease: 'power3.out', onComplete: calm(el.children), scrollTrigger: trigger(el) });
    },
    // Feature list slides in from the left.
    'stagger-left': (el) => {
      show(el);
      gsap.from(el.children, { autoAlpha: 0, x: -40, stagger: 0.12, duration: 1, ease: 'power3.out', onComplete: calm(el.children), scrollTrigger: trigger(el) });
    },
    rise: (el) => {
      show(el);
      gsap.from(el, { autoAlpha: 0, y: 40, duration: 1.1, ease: 'power3.out', onComplete: calm(el), scrollTrigger: trigger(el) });
    },
    // Phone mockup floats up with a slight tilt.
    'float-in': (el) => {
      show(el);
      gsap.from(el, { autoAlpha: 0, y: 80, rotate: -4, duration: 1.4, ease: 'expo.out', onComplete: calm(el), scrollTrigger: trigger(el) });
    },
    // Image uncovered from bottom to top.
    'image-wipe': (el) => {
      show(el);
      gsap.fromTo(el, { clipPath: 'inset(100% 0 0 0)', scale: 1.08 }, {
        clipPath: 'inset(0% 0 0 0)', scale: 1, duration: 1.6, ease: 'expo.out', onComplete: calm(el), scrollTrigger: trigger(el),
      });
    },
    // Faded brand mark turns gently into place.
    'emblem-spin': (el) => {
      show(el);
      gsap.from(el, { rotate: -20, scale: 0.8, autoAlpha: 0, duration: 1.6, ease: 'expo.out', onComplete: calm(el), scrollTrigger: trigger(el) });
    },
  };

  function init() {
    const heroTl = gsap.timeline({ delay: 0.1 });
    document.querySelectorAll('[data-anim]').forEach((el) => {
      const fx = effects[el.dataset.anim];
      if (!fx) { show(el); return; }
      try {
        fx(el, heroTl);
      } catch (err) {
        show(el);
        console.warn('animation failed for', el, err);
      }
    });
    reveal();
    ScrollTrigger.refresh();
  }

  // Split only once the web fonts have loaded, so lines and letters are measured in the final typeface.
  (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(init);
})();
