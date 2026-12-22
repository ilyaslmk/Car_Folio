/* ==========================================================================
   CARFOLIO — INTERACTIONS & MOTION SYSTEM
   ========================================================================== */
(function () {
  'use strict';

  /* 1. Scroll progress + morphing floating pill navbar */
  const header = document.getElementById('siteHeader');
  const progress = document.querySelector('.scroll-progress span');

  function onScroll() {
    const y = window.scrollY || document.documentElement.scrollTop || 0;
    const max = Math.max(document.documentElement.scrollHeight - window.innerHeight, 1);

    if (progress) {
      progress.style.transform = 'scaleX(' + Math.min(y / max, 1) + ')';
    }
    if (header) {
      header.classList.toggle('is-scrolled', y > 36);
    }
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* 2. Header dropdown popovers & mobile drawer */
  const dropdownItems = document.querySelectorAll('[data-dropdown]');
  function closeDropdowns(except) {
    dropdownItems.forEach((item) => {
      if (item !== except) {
        item.classList.remove('is-open');
        const btn = item.querySelector('.nav-trigger');
        if (btn) btn.setAttribute('aria-expanded', 'false');
      }
    });
  }

  dropdownItems.forEach((item) => {
    const trigger = item.querySelector('.nav-trigger');
    if (!trigger) return;
    trigger.addEventListener('click', (e) => {
      e.stopPropagation();
      const willOpen = !item.classList.contains('is-open');
      closeDropdowns(item);
      item.classList.toggle('is-open', willOpen);
      trigger.setAttribute('aria-expanded', String(willOpen));
    });
  });

  document.addEventListener('click', (e) => {
    if (!e.target.closest('[data-dropdown]')) closeDropdowns(null);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeDropdowns(null);
      closeChat();
    }
  });

  const mobileBtn = document.getElementById('mobileMenuBtn');
  const mobileDrawer = document.getElementById('mobileDrawer');
  if (mobileBtn && mobileDrawer) {
    mobileBtn.addEventListener('click', () => {
      const open = mobileDrawer.classList.toggle('is-open');
      mobileBtn.setAttribute('aria-expanded', String(open));
      mobileDrawer.setAttribute('aria-hidden', String(!open));
    });
    mobileDrawer.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        mobileDrawer.classList.remove('is-open');
        mobileBtn.setAttribute('aria-expanded', 'false');
      });
    });
  }

  /* 3. Water-ripple canvas removed per CarFolio studio design */

  /* 4. Blur-to-sharp scroll reveal observer */
  const revealEls = document.querySelectorAll('.reveal-blur');
  if ('IntersectionObserver' in window) {
    const revealObs = new IntersectionObserver((entries, obs) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('revealed');
          obs.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -40px 0px', threshold: 0.08 });
    revealEls.forEach((el) => revealObs.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('revealed'));
  }

  /* 5. Problem Blueprint Hotspot selector */
  const hotspotBadge = document.getElementById('hotspotBadge');
  const hotspotText = document.getElementById('hotspotText');
  const hotspotPins = document.querySelectorAll('[data-hotspot-badge]');
  if (hotspotPins.length && hotspotBadge && hotspotText) {
    hotspotPins.forEach((pin) => {
      pin.addEventListener('click', () => {
        hotspotPins.forEach((p) => p.classList.remove('is-active'));
        pin.classList.add('is-active');
        hotspotBadge.textContent = pin.dataset.hotspotBadge;
        hotspotText.textContent = pin.dataset.hotspotText;
      });
    });
  }

  /* 6. Circular Shift toggle (Vente Informelle vs Protocole CarFolio) */
  const shiftStage = document.getElementById('shiftStage');
  const shiftBtns = document.querySelectorAll('[data-shift-mode]');
  const shiftTitle = document.getElementById('shiftTitle');
  const shiftDesc = document.getElementById('shiftDesc');
  const shiftBullets = document.getElementById('shiftBullets');
  const nodeTags = {
    top: document.getElementById('nodeTopTag'),
    right: document.getElementById('nodeRightTag'),
    bottom: document.getElementById('nodeBottomTag'),
    left: document.getElementById('nodeLeftTag')
  };

  const SHIFT_STATES = {
    circular: {
      title: 'Certification Circulaire en 45 min',
      desc: "Le véhicule passe en atelier agréé avant toute publication. Les données terrain (ECU, pont, micromètre) scellent un Passeport Numérique consultable par QR Code.",
      bullets: [
        'Relevé photo & extraction calculateur ECU/BSI',
        '42 points physiques signés par mécanicien agréé',
        'Passeport QR partagé avec chaque acheteur'
      ],
      nodes: ['VIN & Non-Gage', 'Scellé ECU / Photo', '42 Points Mécaniques', 'Vente Transparente']
    },
    linear: {
      title: 'Transaction Informelle Sans Preuve',
      desc: "Sans tiers indépendant, l'acheteur découvre les défauts après paiement : compteur reculé, réparation de fortune ou opposition administrative.",
      bullets: [
        'Aucun historique kilométrique croisé avec le calculateur',
        'Vices cachés sous mastic ou voyants OBD effacés',
        'Risque élevé de litige financier après cession'
      ],
      nodes: ['Doute Documents', 'Compteur Incertain', 'Défauts Masqués', 'Litige Post-Vente']
    }
  };

  if (shiftStage && shiftBtns.length) {
    shiftBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const mode = btn.dataset.shiftMode;
        const cfg = SHIFT_STATES[mode];
        if (!cfg) return;
        const tx = (value) => window.carfolioTranslate ? window.carfolioTranslate(value) : value;

        shiftBtns.forEach((b) => {
          const active = b === btn;
          b.classList.toggle('is-active', active);
          b.setAttribute('aria-selected', String(active));
        });
        shiftStage.classList.toggle('is-linear', mode === 'linear');

        if (shiftTitle) shiftTitle.textContent = tx(cfg.title);
        if (shiftDesc) shiftDesc.textContent = tx(cfg.desc);
        if (shiftBullets) {
          const icon = mode === 'linear' ? 'warning' : 'check_circle';
          shiftBullets.innerHTML = cfg.bullets
            .map((t) => `<li><span class="ms">${icon}</span> ${tx(t)}</li>`)
            .join('');
        }
        if (nodeTags.top) nodeTags.top.textContent = tx(cfg.nodes[0]);
        if (nodeTags.right) nodeTags.right.textContent = tx(cfg.nodes[1]);
        if (nodeTags.bottom) nodeTags.bottom.textContent = tx(cfg.nodes[2]);
        if (nodeTags.left) nodeTags.left.textContent = tx(cfg.nodes[3]);
      });
    });
    window.addEventListener('carfolio:language-change', () => {
      const selected = Array.from(shiftBtns).find((button) => button.classList.contains('is-active'));
      if (selected) selected.click();
    });
  }

  /* 7. Interactive 5-Step Process Stepper */
  const stepTabs = document.querySelectorAll('[data-step-index]');
  const stepPanels = document.querySelectorAll('[data-step-panel]');
  if (stepTabs.length && stepPanels.length) {
    stepTabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        const idx = parseInt(tab.dataset.stepIndex, 10);
        stepTabs.forEach((t, i) => {
          t.classList.toggle('is-active', i === idx);
          t.classList.toggle('is-done', i < idx);
          t.setAttribute('aria-selected', String(i === idx));
        });
        stepPanels.forEach((panel) => {
          const pIdx = parseInt(panel.dataset.stepPanel, 10);
          panel.style.display = pIdx === idx ? '' : 'none';
        });
      });
    });
  }

  /* 8. CarFolio Passport++ Dashboard Tabs */
  const dashTabs = document.querySelectorAll('[data-dash-tab]');
  const dashPanels = document.querySelectorAll('[data-dash-panel]');
  if (dashTabs.length && dashPanels.length) {
    dashTabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        const key = tab.dataset.dashTab;
        dashTabs.forEach((t) => {
          const active = t === tab;
          t.classList.toggle('is-active', active);
          t.setAttribute('aria-selected', String(active));
        });
        dashPanels.forEach((p) => {
          p.classList.toggle('is-active', p.dataset.dashPanel === key);
        });
      });
    });
  }

  /* 9. Horizontal Profile Carousel */
  const track = document.getElementById('profileCarousel');
  const prevBtn = document.getElementById('carouselPrev');
  const nextBtn = document.getElementById('carouselNext');
  const dotsWrap = document.getElementById('carouselDots');
  if (track && dotsWrap) {
    const cards = Array.from(track.querySelectorAll('.profile-card'));
    const dotCount = Math.max(1, cards.length - 2);
    cards.slice(0, dotCount).forEach((_, idx) => {
      const dot = document.createElement('button');
      dot.type = 'button';
      dot.className = 'carousel-dot' + (idx === 0 ? ' is-active' : '');
      dot.setAttribute('aria-label', 'Aller à la carte ' + (idx + 1));
      dot.addEventListener('click', () => {
        const cardW = cards[0].offsetWidth + 20;
        track.scrollTo({ left: idx * cardW, behavior: 'smooth' });
      });
      dotsWrap.appendChild(dot);
    });

    const dots = Array.from(dotsWrap.querySelectorAll('.carousel-dot'));
    function syncDots() {
      if (!cards.length) return;
      const cardW = cards[0].offsetWidth + 20;
      const activeIdx = Math.min(dots.length - 1, Math.max(0, Math.round(track.scrollLeft / cardW)));
      dots.forEach((d, i) => d.classList.toggle('is-active', i === activeIdx));
    }
    track.addEventListener('scroll', syncDots, { passive: true });

    if (prevBtn) {
      prevBtn.addEventListener('click', () => {
        const step = (cards[0] ? cards[0].offsetWidth : 340) + 20;
        track.scrollBy({ left: -step, behavior: 'smooth' });
      });
    }
    if (nextBtn) {
      nextBtn.addEventListener('click', () => {
        const step = (cards[0] ? cards[0].offsetWidth : 340) + 20;
        track.scrollBy({ left: step, behavior: 'smooth' });
      });
    }
  }

  /* 10. Expandable Pillars Gallery & Timeline */
  const pillarPanels = document.querySelectorAll('.pillar-panel');
  pillarPanels.forEach((panel) => {
    panel.addEventListener('click', () => {
      pillarPanels.forEach((p) => p.classList.remove('is-active'));
      panel.classList.add('is-active');
    });
  });

  const timelineSteps = document.querySelectorAll('.timeline-step');
  timelineSteps.forEach((step) => {
    step.addEventListener('click', () => {
      timelineSteps.forEach((s) => s.classList.remove('is-active'));
      step.classList.add('is-active');
    });
  });

  /* 11. Searchable FAQ Accordion */
  const faqItems = document.querySelectorAll('.faq-item');
  const faqSearch = document.getElementById('faqSearch');

  faqItems.forEach((item) => {
    const qBtn = item.querySelector('.faq-q');
    if (!qBtn) return;
    qBtn.addEventListener('click', () => {
      const willOpen = !item.classList.contains('is-open');
      faqItems.forEach((other) => {
        other.classList.remove('is-open');
        const btn = other.querySelector('.faq-q');
        if (btn) btn.setAttribute('aria-expanded', 'false');
      });
      if (willOpen) {
        item.classList.add('is-open');
        qBtn.setAttribute('aria-expanded', 'true');
      }
    });
  });

  if (faqSearch) {
    faqSearch.addEventListener('input', () => {
      const q = faqSearch.value.trim().toLowerCase();
      faqItems.forEach((item) => {
        const text = item.textContent.toLowerCase();
        item.style.display = !q || text.includes(q) ? '' : 'none';
      });
    });
  }

  /* 12. Persistent Quick-Audit Chat Drawer */
  const chatFab = document.getElementById('chatFab');
  const chatDrawer = document.getElementById('chatDrawer');
  const chatClose = document.getElementById('chatClose');
  const chatForm = document.getElementById('chatQuickForm');
  const chatFeedback = document.getElementById('chatFeedback');
  const chatCityBtns = document.querySelectorAll('.chat-city-btn');
  let selectedCity = 'Tétouan';

  function openChat() {
    if (!chatDrawer) return;
    chatDrawer.classList.add('is-open');
    if (chatFab) chatFab.setAttribute('aria-expanded', 'true');
    const emailInput = document.getElementById('chatEmailInput');
    if (emailInput) setTimeout(() => emailInput.focus(), 120);
  }

  function closeChat() {
    if (!chatDrawer) return;
    chatDrawer.classList.remove('is-open');
    if (chatFab) chatFab.setAttribute('aria-expanded', 'false');
  }

  if (chatFab) {
    chatFab.addEventListener('click', () => {
      if (chatDrawer && chatDrawer.classList.contains('is-open')) closeChat();
      else openChat();
    });
  }
  if (chatClose) chatClose.addEventListener('click', closeChat);
  document.querySelectorAll('[data-open-chat]').forEach((btn) => {
    btn.addEventListener('click', openChat);
  });

  chatCityBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      chatCityBtns.forEach((b) => b.classList.remove('is-active'));
      btn.classList.add('is-active');
      selectedCity = btn.dataset.chatCity || 'Tétouan';
    });
  });

  if (chatForm && chatFeedback) {
    chatForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const email = (document.getElementById('chatEmailInput') || {}).value || '';
           const lang = document.documentElement.lang || 'fr';
      const messages = {
        fr: 'Merci ! Créneau pré-réservé pour ' + selectedCity + ' (' + email + '). Redirection vers le formulaire complet...',
        en: 'Thank you! Slot pre-booked for ' + selectedCity + ' (' + email + '). Redirecting to the full form...',
        es: '¡Gracias! Franja reservada para ' + selectedCity + ' (' + email + '). Redirigiendo al formulario completo...'
      };
      chatFeedback.textContent = messages[lang] || messages.fr;
      chatFeedback.classList.add('is-visible');
      const homeEmail = document.getElementById('homeEmail');
      if (homeEmail) homeEmail.value = email;
      setTimeout(() => {
        closeChat();
        const contactSec = document.getElementById('contact');
        if (contactSec) contactSec.scrollIntoView({ behavior: 'smooth' });
        else window.location.href = '/contact';
      }, 900);
    });
  }

  /* 13. Animated Counters (/a-propos) */
  const counters = document.querySelectorAll('[data-count]');
  if (counters.length && 'IntersectionObserver' in window) {
    const fmt = new Intl.NumberFormat('fr-FR');
    const countObs = new IntersectionObserver((entries, obs) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        const target = parseInt(el.dataset.count, 10) || 0;
        const start = performance.now();
        function step(now) {
          const p = Math.min((now - start) / 1100, 1);
          const eased = 1 - Math.pow(1 - p, 3);
          el.textContent = fmt.format(Math.round(target * eased));
          if (p < 1) requestAnimationFrame(step);
        }
        requestAnimationFrame(step);
        obs.unobserve(el);
      });
    }, { threshold: 0.4 });
    counters.forEach((c) => countObs.observe(c));
  }

  /* 14. Leaflet resize safety */
  let resizeTimer;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      if (typeof mapInstance !== 'undefined' && mapInstance) {
        mapInstance.invalidateSize();
      }
    }, 220);
  });
})();
