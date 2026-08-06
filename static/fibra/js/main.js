/* ============================================================
   LUMEN FIBRA — Interacciones
   Vanilla JS, sin dependencias. Respeta prefers-reduced-motion.
   ============================================================ */
(function () {
  'use strict';

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $  = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const clamp = (v, a, b) => Math.min(Math.max(v, a), b);

  /* ══════════ 1. LOADER ══════════ */
  function initLoader() {
    const loader = $('#loader');
    const done = () => {
      document.body.removeAttribute('data-loading');
      if (loader) loader.classList.add('is-done');
      setTimeout(() => loader && loader.remove(), 800);
      startHero();
    };
    if (document.readyState === 'complete') setTimeout(done, reduced ? 0 : 520);
    else window.addEventListener('load', () => setTimeout(done, reduced ? 0 : 520));
  }

  /* ══════════ 2. TÍTULO DIVIDIDO EN PALABRAS ══════════ */
  function splitTitle() {
    const el = $('[data-split]');
    if (!el) return;

    const walk = node => {
      const out = [];
      node.childNodes.forEach(child => {
        if (child.nodeType === 3) {
          child.textContent.split(/(\s+)/).forEach(tok => {
            if (!tok.trim()) { out.push(document.createTextNode(' ')); return; }
            const wrap = document.createElement('span');
            wrap.className = 'word';
            const inner = document.createElement('span');
            inner.textContent = tok;
            wrap.appendChild(inner);
            out.push(wrap);
          });
        } else if (child.nodeType === 1) {
          // <em> con degradado: se envuelve completo para conservar el clip
          const wrap = document.createElement('span');
          wrap.className = 'word';
          const inner = document.createElement('span');
          inner.appendChild(child.cloneNode(true));
          wrap.appendChild(inner);
          out.push(wrap);
        }
      });
      return out;
    };

    const parts = walk(el);
    el.textContent = '';
    parts.forEach(p => el.appendChild(p));

    $$('.word > span', el).forEach((s, i) => {
      s.style.setProperty('--d', (i * 62) + 'ms');
    });
  }

  function startHero() {
    const title = $('[data-split]');
    if (title) title.classList.add('is-in');

    // Panel del hero: gauge + barras + contadores
    const panel = $('.hero__panel .panel');
    const gauge = $('[data-gauge]');
    setTimeout(() => {
      if (panel) panel.classList.add('is-on');
      if (gauge) gauge.classList.add('is-on');
      $$('.hero [data-counter]').forEach(runCounter);
    }, reduced ? 0 : 380);
  }

  /* ══════════ 3. REVEAL AL SCROLL ══════════ */
  function initReveal() {
    const items = $$('[data-reveal]');
    if (!('IntersectionObserver' in window) || reduced) {
      items.forEach(i => i.classList.add('is-in'));
      return;
    }
    const io = new IntersectionObserver((entries, obs) => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        el.style.setProperty('--d', (el.dataset.delay || 0) + 'ms');
        el.classList.add('is-in');
        obs.unobserve(el);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });

    items.forEach(i => io.observe(i));
  }

  /* ══════════ 4. CONTADORES ══════════ */
  /* El HTML lleva el valor final (útil sin JS y para SEO); con JS lo ponemos a
     cero antes de pintar para que la cuenta arranque desde abajo sin saltos. */
  function primeCounters() {
    if (reduced) return;
    $$('[data-counter]').forEach(el => {
      const decimals = parseInt(el.dataset.decimals || '0', 10);
      el.textContent = format(0, decimals) + (el.dataset.suffix || '');
    });
  }

  function runCounter(el) {
    if (el.dataset.done) return;
    el.dataset.done = '1';

    const target   = parseFloat(el.dataset.counter);
    const decimals = parseInt(el.dataset.decimals || '0', 10);
    const suffix   = el.dataset.suffix || '';
    const duration = parseInt(el.dataset.duration || '1700', 10);

    if (reduced || !isFinite(target)) {
      el.textContent = format(target, decimals) + suffix;
      return;
    }

    const t0 = performance.now();
    const ease = t => 1 - Math.pow(1 - t, 4);

    (function tick(now) {
      const p = clamp((now - t0) / duration, 0, 1);
      el.textContent = format(target * ease(p), decimals) + suffix;
      if (p < 1) requestAnimationFrame(tick);
      else el.textContent = format(target, decimals) + suffix;
    })(t0);
  }

  function format(n, decimals) {
    return decimals > 0
      ? n.toFixed(decimals).replace('.', ',')
      : Math.round(n).toLocaleString('es-ES');
  }

  function initCounters() {
    const nodes = $$('[data-counter]').filter(n => !n.closest('.hero'));
    if (!('IntersectionObserver' in window)) { nodes.forEach(runCounter); return; }
    const io = new IntersectionObserver((entries, obs) => {
      entries.forEach(e => {
        if (e.isIntersecting) { runCounter(e.target); obs.unobserve(e.target); }
      });
    }, { threshold: 0.5 });
    nodes.forEach(n => io.observe(n));
  }

  /* ══════════ 5. NAV: sticky, ocultar, sección activa ══════════ */
  function initNav() {
    const nav = $('#nav');
    const burger = $('#burger');
    const menu = $('#mobile-menu');
    let lastY = window.scrollY;

    const onScroll = () => {
      const y = window.scrollY;
      nav.classList.toggle('is-stuck', y > 24);
      if (!menu.classList.contains('is-open')) {
        nav.classList.toggle('is-hidden', y > lastY && y > 420);
      }
      lastY = y;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    const closeMenu = () => {
      menu.classList.remove('is-open');
      menu.setAttribute('inert', '');
      burger.setAttribute('aria-expanded', 'false');
      burger.setAttribute('aria-label', 'Abrir menú');
      document.body.classList.remove('is-locked');
    };

    burger.addEventListener('click', () => {
      const open = menu.classList.toggle('is-open');
      burger.setAttribute('aria-expanded', String(open));
      burger.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
      document.body.classList.toggle('is-locked', open);
      if (open) menu.removeAttribute('inert'); else menu.setAttribute('inert', '');
    });

    $$('a', menu).forEach(a => a.addEventListener('click', closeMenu));
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && menu.classList.contains('is-open')) closeMenu();
    });

    // Enlace activo según sección visible
    const links = $$('[data-nav]');
    const sections = links
      .map(l => $(l.getAttribute('href')))
      .filter(Boolean);

    if ('IntersectionObserver' in window && sections.length) {
      const io = new IntersectionObserver(entries => {
        entries.forEach(e => {
          if (!e.isIntersecting) return;
          links.forEach(l => l.classList.toggle('is-current', l.getAttribute('href') === '#' + e.target.id));
        });
      }, { rootMargin: '-45% 0px -50% 0px' });
      sections.forEach(s => io.observe(s));
    }
  }

  /* ══════════ 6. BARRA DE PROGRESO ══════════ */
  function initProgress() {
    const bar = $('.scroll-progress span');
    if (!bar) return;
    const update = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.width = (max > 0 ? (window.scrollY / max) * 100 : 0) + '%';
    };
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update, { passive: true });
    update();
  }

  /* ══════════ 7. CURSOR PERSONALIZADO ══════════ */
  function initCursor() {
    if (reduced || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    const cursor = $('.cursor');
    const dot = $('.cursor__dot');
    const ring = $('.cursor__ring');
    if (!cursor) return;

    let mx = window.innerWidth / 2, my = window.innerHeight / 2;
    let rx = mx, ry = my;

    window.addEventListener('mousemove', e => {
      mx = e.clientX; my = e.clientY;
      dot.style.transform = `translate(${mx}px, ${my}px) translate(-50%, -50%)`;
      if (!cursor.classList.contains('is-ready')) {
        rx = mx; ry = my;
        cursor.classList.add('is-ready');
      }
    }, { passive: true });

    (function loop() {
      rx += (mx - rx) * 0.16;
      ry += (my - ry) * 0.16;
      ring.style.transform = `translate(${rx}px, ${ry}px) translate(-50%, -50%)`;
      requestAnimationFrame(loop);
    })();

    const hot = 'a, button, .card, .plan, .quote, summary, input, select, textarea';
    document.addEventListener('mouseover', e => {
      if (e.target.closest(hot)) cursor.classList.add('is-active');
    });
    document.addEventListener('mouseout', e => {
      if (e.target.closest(hot)) cursor.classList.remove('is-active');
    });
  }

  /* ══════════ 8. BOTONES MAGNÉTICOS + BRILLO EN TARJETAS ══════════ */
  function initMagnetic() {
    if (reduced || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

    $$('.magnetic').forEach(el => {
      el.addEventListener('mousemove', e => {
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left - r.width / 2) * 0.22;
        const y = (e.clientY - r.top - r.height / 2) * 0.32;
        el.style.transform = `translate(${x}px, ${y}px)`;
      });
      el.addEventListener('mouseleave', () => { el.style.transform = ''; });
    });

    $$('[data-tilt]').forEach(el => {
      el.addEventListener('mousemove', e => {
        const r = el.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width;
        const py = (e.clientY - r.top) / r.height;
        el.style.setProperty('--mx', (px * 100) + '%');
        el.style.setProperty('--my', (py * 100) + '%');
        el.style.transform =
          `perspective(900px) rotateX(${(0.5 - py) * 5}deg) rotateY(${(px - 0.5) * 6}deg) translateY(-5px)`;
      });
      el.addEventListener('mouseleave', () => { el.style.transform = ''; });
    });
  }

  /* ══════════ 9. PARALLAX DE ORBES ══════════ */
  function initParallax() {
    if (reduced) return;
    const items = $$('[data-parallax]');
    if (!items.length) return;
    let ticking = false;

    const update = () => {
      const y = window.scrollY;
      items.forEach(el => {
        const f = parseFloat(el.dataset.parallax);
        el.style.translate = `0 ${y * f}px`;
      });
      ticking = false;
    };
    window.addEventListener('scroll', () => {
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    }, { passive: true });
  }

  /* ══════════ 10. MARQUEE (duplicado para bucle continuo) ══════════ */
  function initMarquee() {
    $$('[data-marquee]').forEach(m => {
      const track = $('.marquee__track', m);
      if (!track) return;
      track.innerHTML += track.innerHTML;
    });
  }

  /* ══════════ 11. COMPARATIVA FIBRA / ADSL / MÓVIL ══════════ */
  const TECH = {
    fibra: {
      title: 'Fibra óptica',
      text: 'Luz por vidrio: la señal no se degrada con la distancia ni le afectan las tormentas.',
      list: [
        'Sube archivos y haz backups sin bloquear la casa',
        'Videollamadas nítidas aunque haya 20 dispositivos',
        'Ping estable para gaming y trabajo remoto'
      ],
      bars: {
        bajada:      { pct: 100, label: '1.000 Mb', tone: '' },
        subida:      { pct: 100, label: '1.000 Mb', tone: '' },
        latencia:    { pct: 94,  label: '3 ms',     tone: '' },
        estabilidad: { pct: 98,  label: '98 %',     tone: '' }
      }
    },
    adsl: {
      title: 'ADSL / cobre',
      text: 'Par de cobre heredado del teléfono: pierde señal con cada metro hasta la central.',
      list: [
        'La subida se satura al enviar un solo archivo grande',
        'Se degrada con la humedad y las tormentas',
        'Ping alto: se nota en videollamadas y juegos'
      ],
      bars: {
        bajada:      { pct: 8,  label: '20 Mb',   tone: 'is-weak' },
        subida:      { pct: 2,  label: '1 Mb',    tone: 'is-weak' },
        latencia:    { pct: 32, label: '45 ms',   tone: 'is-weak' },
        estabilidad: { pct: 46, label: '46 %',    tone: 'is-weak' }
      }
    },
    movil: {
      title: '4G / 5G',
      text: 'Radio compartida: la velocidad depende de la antena, la distancia y de cuánta gente hay conectada.',
      list: [
        'Cae en hora punta aunque marques 5 barras',
        'Límite de datos y cortes al moverte de celda',
        'Latencia variable: el ping salta sin avisar'
      ],
      bars: {
        bajada:      { pct: 42, label: '180 Mb',  tone: 'is-mid' },
        subida:      { pct: 12, label: '25 Mb',   tone: 'is-mid' },
        latencia:    { pct: 62, label: '22 ms',   tone: 'is-mid' },
        estabilidad: { pct: 58, label: '58 %',    tone: 'is-mid' }
      }
    }
  };

  function initCompare() {
    const tabs = $$('.compare .tab');
    const glider = $('.tab__glider');
    const note = $('#compareNote');
    if (!tabs.length) return;

    const moveGlider = tab => {
      if (!glider) return;
      glider.style.width = tab.offsetWidth + 'px';
      glider.style.transform = `translateX(${tab.offsetLeft - 5}px)`;
    };

    const paint = key => {
      const data = TECH[key];
      if (!data) return;

      $$('.bar').forEach(bar => {
        const b = data.bars[bar.dataset.key];
        if (!b) return;
        bar.classList.remove('is-weak', 'is-mid');
        if (b.tone) bar.classList.add(b.tone);
        $('.bar__rail i', bar).style.width = b.pct + '%';
        $('.bar__head b', bar).textContent = b.label;
      });

      if (note) {
        note.style.opacity = '0';
        note.style.transform = 'translateY(8px)';
        setTimeout(() => {
          $('.compare__note-title', note).textContent = data.title;
          $('.compare__note-text', note).textContent = data.text;
          $('.compare__list', note).innerHTML = data.list.map(li => `<li>${li}</li>`).join('');
          note.style.transition = 'opacity .45s ease, transform .45s ease';
          note.style.opacity = '1';
          note.style.transform = '';
        }, reduced ? 0 : 180);
      }
    };

    tabs.forEach(tab => {
      tab.addEventListener('click', () => {
        tabs.forEach(t => { t.classList.remove('is-active'); t.setAttribute('aria-selected', 'false'); });
        tab.classList.add('is-active');
        tab.setAttribute('aria-selected', 'true');
        moveGlider(tab);
        paint(tab.dataset.tech);
      });
    });

    // Pintado inicial al entrar en viewport
    const section = $('#ventajas');
    const init = () => { moveGlider(tabs[0]); paint('fibra'); };

    if ('IntersectionObserver' in window && section) {
      const io = new IntersectionObserver((entries, obs) => {
        entries.forEach(e => { if (e.isIntersecting) { init(); obs.disconnect(); } });
      }, { threshold: 0.25 });
      io.observe(section);
      moveGlider(tabs[0]);
    } else init();

    window.addEventListener('resize', () => {
      const active = $('.compare .tab.is-active');
      if (active) moveGlider(active);
    }, { passive: true });
  }

  /* ══════════ 12. PLANES: HOGAR / NEGOCIO ══════════ */
  function initPlans() {
    const opts = $$('.switch__opt');
    const pill = $('.switch__pill');
    if (!opts.length) return;

    const movePill = opt => {
      if (!pill) return;
      pill.style.width = opt.offsetWidth + 'px';
      pill.style.transform = `translateX(${opt.offsetLeft - 5}px)`;
    };

    const animateNumber = (el, to, decimals = 0) => {
      const from = parseFloat(String(el.textContent).replace(/\./g, '').replace(',', '.')) || 0;
      if (reduced) { el.textContent = format(to, decimals); return; }
      const t0 = performance.now(), dur = 700;
      const ease = t => 1 - Math.pow(1 - t, 3);
      (function tick(now) {
        const p = clamp((now - t0) / dur, 0, 1);
        el.textContent = format(from + (to - from) * ease(p), decimals);
        if (p < 1) requestAnimationFrame(tick);
      })(t0);
    };

    const apply = (audience, instant) => {
      $$('.plan').forEach(plan => {
        const name  = plan.dataset[audience + 'Name'];
        const speed = parseFloat(plan.dataset[audience + 'Speed']);
        const price = parseFloat(plan.dataset[audience + 'Price']);
        const desc  = plan.dataset[audience + 'For'];
        if (name) $('.plan__name', plan).textContent = name;
        if (desc) $('.plan__for', plan).textContent = desc;
        if (instant) {
          $('[data-plan-speed]', plan).textContent = format(speed, 0);
          $('[data-plan-price]', plan).textContent = format(price, 0);
        } else {
          animateNumber($('[data-plan-speed]', plan), speed);
          animateNumber($('[data-plan-price]', plan), price);
        }
      });
    };
    const currentAudience = () => ($('.switch__opt.is-active') || opts[0]).dataset.audience;

    opts.forEach(opt => {
      opt.addEventListener('click', () => {
        opts.forEach(o => { o.classList.remove('is-active'); o.setAttribute('aria-pressed', 'false'); });
        opt.classList.add('is-active');
        opt.setAttribute('aria-pressed', 'true');
        movePill(opt);
        apply(opt.dataset.audience);
      });
    });

    movePill(opts[0]);
    window.addEventListener('resize', () => {
      const active = $('.switch__opt.is-active');
      if (active) movePill(active);
    }, { passive: true });

    // Cifras: formateadas de salida y contadas al entrar en pantalla
    const section = $('#planes');
    if (!reduced && 'IntersectionObserver' in window && section) {
      $$('.plan [data-plan-speed], .plan [data-plan-price]').forEach(el => { el.textContent = '0'; });
      const io = new IntersectionObserver((entries, obs) => {
        entries.forEach(e => {
          if (!e.isIntersecting) return;
          apply(currentAudience(), false);
          obs.disconnect();
        });
      }, { threshold: 0.28 });
      io.observe(section);
    } else {
      apply(currentAudience(), true);
    }
  }

  /* ══════════ 13. SLIDER DE TESTIMONIOS ══════════ */
  function initTestimonials() {
    const track = $('#testiTrack');
    const dotsWrap = $('#testiDots');
    if (!track) return;

    const slides = $$('.quote', track);
    const step = () => {
      const first = slides[0];
      if (!first) return 320;
      const gap = parseFloat(getComputedStyle(track).columnGap || '20');
      return first.offsetWidth + gap;
    };

    // Puntos
    slides.forEach((_, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('aria-label', `Ir al testimonio ${i + 1}`);
      b.addEventListener('click', () => track.scrollTo({ left: step() * i, behavior: reduced ? 'auto' : 'smooth' }));
      dotsWrap.appendChild(b);
    });
    const dots = $$('button', dotsWrap);

    const syncDots = () => {
      const idx = Math.round(track.scrollLeft / step());
      dots.forEach((d, i) => d.classList.toggle('is-active', i === idx));
    };
    track.addEventListener('scroll', () => {
      window.requestAnimationFrame(syncDots);
    }, { passive: true });
    syncDots();

    $$('[data-testi]').forEach(btn => {
      btn.addEventListener('click', () => {
        const dir = btn.dataset.testi === 'next' ? 1 : -1;
        track.scrollBy({ left: step() * dir, behavior: reduced ? 'auto' : 'smooth' });
      });
    });

    // Arrastre con ratón
    let down = false, startX = 0, startLeft = 0, moved = false;
    track.addEventListener('mousedown', e => {
      down = true; moved = false;
      startX = e.pageX; startLeft = track.scrollLeft;
      track.classList.add('is-dragging');
    });
    window.addEventListener('mouseup', () => {
      if (!down) return;
      down = false;
      track.classList.remove('is-dragging');
    });
    window.addEventListener('mousemove', e => {
      if (!down) return;
      const dx = e.pageX - startX;
      if (Math.abs(dx) > 4) moved = true;
      track.scrollLeft = startLeft - dx;
    });
    track.addEventListener('click', e => { if (moved) e.preventDefault(); });

    // Autoplay suave, se detiene al interactuar
    if (reduced) return;
    let timer = setInterval(next, 5200);
    function next() {
      const max = track.scrollWidth - track.clientWidth - 4;
      if (track.scrollLeft >= max) track.scrollTo({ left: 0, behavior: 'smooth' });
      else track.scrollBy({ left: step(), behavior: 'smooth' });
    }
    const pause = () => { clearInterval(timer); timer = null; };
    ['mouseenter', 'touchstart', 'mousedown', 'focusin'].forEach(ev =>
      track.addEventListener(ev, pause, { passive: true })
    );
    $$('[data-testi]').forEach(b => b.addEventListener('click', pause));
  }

  /* ══════════ 14. FAQ: acordeón con altura animada ══════════ */
  function initFaq() {
    $$('.faq__item').forEach(item => {
      const body = $('.faq__body', item);
      const summary = $('summary', item);
      if (!body || !summary) return;

      body.style.overflow = 'hidden';
      if (!item.open) body.style.height = '0px';

      summary.addEventListener('click', e => {
        if (reduced) return;
        e.preventDefault();

        // Cierra los demás
        $$('.faq__item[open]').forEach(other => {
          if (other === item) return;
          const ob = $('.faq__body', other);
          ob.style.height = ob.scrollHeight + 'px';
          requestAnimationFrame(() => {
            ob.style.transition = 'height .4s cubic-bezier(.16,1,.3,1)';
            ob.style.height = '0px';
          });
          setTimeout(() => { other.open = false; }, 380);
        });

        if (item.open) {
          body.style.height = body.scrollHeight + 'px';
          requestAnimationFrame(() => {
            body.style.transition = 'height .38s cubic-bezier(.16,1,.3,1)';
            body.style.height = '0px';
          });
          setTimeout(() => { item.open = false; }, 360);
        } else {
          item.open = true;
          const h = body.scrollHeight;
          body.style.height = '0px';
          requestAnimationFrame(() => {
            body.style.transition = 'height .45s cubic-bezier(.16,1,.3,1)';
            body.style.height = h + 'px';
          });
          setTimeout(() => { body.style.height = 'auto'; }, 460);
        }
      });
    });
  }

  /* ══════════ 15. COMPROBADOR DE COBERTURA ══════════ */
  function initCoverage() {
    const form = $('#coverageForm');
    if (!form) return;

    const input   = $('#cov-input');
    const errorEl = $('#cov-error');
    const result  = $('#covResult');
    const btn     = $('#covSubmit');
    const card    = $('.cov__checker');

    const showError = msg => {
      errorEl.textContent = msg;
      errorEl.hidden = false;
      input.closest('.field').classList.add('has-error');
    };
    const clearError = () => {
      errorEl.hidden = true;
      input.closest('.field').classList.remove('has-error');
    };
    input.addEventListener('input', clearError);

    form.addEventListener('submit', async e => {
      e.preventDefault();
      const value = input.value.trim();

      if (value.length < 4) {
        showError('Escribe una dirección completa o un código postal de 5 dígitos.');
        input.focus();
        return;
      }
      clearError();

      btn.classList.add('is-loading');
      btn.disabled = true;
      card.classList.add('is-scanning');
      result.hidden = true;

      const started = Date.now();
      let data;
      try {
        const res = await fetch('/api/cobertura', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ direccion: value })
        });
        if (!res.ok) throw new Error('bad status');
        data = await res.json();
      } catch (err) {
        data = localCoverage(value);
      }

      // Mínimo de espera para que el escaneo se lea como tal
      const wait = Math.max(0, (reduced ? 200 : 1100) - (Date.now() - started));
      setTimeout(() => {
        btn.classList.remove('is-loading');
        btn.disabled = false;
        card.classList.remove('is-scanning');
        renderCoverage(result, data);
      }, wait);
    });

    /* Cálculo local de respaldo si la API no responde */
    function localCoverage(value) {
      const cp = (value.match(/\b\d{5}\b/) || [])[0];
      const seed = cp
        ? parseInt(cp, 10)
        : value.toLowerCase().split('').reduce((a, c) => a + c.charCodeAt(0), 0);
      const bucket = seed % 10;

      if (bucket <= 6) {
        return {
          estado: 'disponible',
          zona: cp ? `CP ${cp}` : 'tu zona',
          velocidad_max: bucket % 2 === 0 ? 10000 : 1000,
          tecnologia: 'FTTH XGS-PON',
          instalacion_horas: 48
        };
      }
      if (bucket <= 8) {
        return {
          estado: 'proximamente',
          zona: cp ? `CP ${cp}` : 'tu zona',
          velocidad_max: 1000,
          tecnologia: 'FTTH en despliegue',
          fecha_estimada: 'Q4 2026'
        };
      }
      return {
        estado: 'sin_cobertura',
        zona: cp ? `CP ${cp}` : 'tu zona',
        alternativa: 'Radioenlace 300/300 Mb'
      };
    }
  }

  function renderCoverage(container, data) {
    const speed = n => (n >= 1000 ? (n / 1000).toString().replace('.', ',') + ' Gb' : n + ' Mb');
    let html = '';

    if (data.estado === 'disponible') {
      html = `
        <div class="result result--ok">
          <div class="result__head">
            <span class="result__icon" aria-hidden="true">✓</span>
            <div>
              <p class="result__title">¡Tienes fibra disponible!</p>
              <p class="result__text">Podemos instalarte en ${data.zona} en las próximas ${data.instalacion_horas || 48} horas.</p>
            </div>
          </div>
          <div class="result__meta">
            <span class="chip">Velocidad máxima <b>${speed(data.velocidad_max)} simétricos</b></span>
            <span class="chip">Tecnología <b>${data.tecnologia}</b></span>
            <span class="chip">Alta <b>0 €</b></span>
          </div>
          <div class="result__cta">
            <a class="btn btn--primary btn--full" href="#c-nombre">Reservar mi instalación</a>
          </div>
        </div>`;
    } else if (data.estado === 'proximamente') {
      html = `
        <div class="result result--soon">
          <div class="result__head">
            <span class="result__icon" aria-hidden="true">◷</span>
            <div>
              <p class="result__title">Estamos desplegando en ${data.zona}</p>
              <p class="result__text">La fibra llega a tu calle en ${data.fecha_estimada || 'los próximos meses'}. Te avisamos el día que esté lista, sin compromiso.</p>
            </div>
          </div>
          <div class="result__meta">
            <span class="chip">Prevista <b>${speed(data.velocidad_max || 1000)} simétricos</b></span>
            <span class="chip">Reserva <b>sin coste</b></span>
          </div>
          <div class="result__cta">
            <a class="btn btn--ghost btn--full" href="#c-nombre">Avisadme cuando llegue</a>
          </div>
        </div>`;
    } else {
      html = `
        <div class="result result--no">
          <div class="result__head">
            <span class="result__icon" aria-hidden="true">!</span>
            <div>
              <p class="result__title">Todavía no llegamos a ${data.zona}</p>
              <p class="result__text">No tenemos red propia en esa dirección, pero podemos estudiar una alternativa: ${data.alternativa || 'radioenlace dedicado'}.</p>
            </div>
          </div>
          <div class="result__cta">
            <a class="btn btn--ghost btn--full" href="#c-nombre">Que me llamen y lo vemos</a>
          </div>
        </div>`;
    }

    container.innerHTML = html;
    container.hidden = false;

    // Enlaza el CTA con el formulario y precarga el tipo
    const cta = container.querySelector('.btn');
    if (cta) {
      cta.addEventListener('click', () => {
        setTimeout(() => { const n = $('#c-nombre'); if (n) n.focus({ preventScroll: true }); }, 600);
      });
    }
  }

  /* ══════════ 16. FORMULARIO DE CONTACTO ══════════ */
  function initContact() {
    const form = $('#contactForm');
    if (!form) return;

    const btn = $('#contactSubmit');
    const status = $('#contactStatus');

    const setStatus = (msg, isError) => {
      status.textContent = msg;
      status.classList.toggle('is-error', !!isError);
      status.hidden = false;
    };

    form.addEventListener('submit', async e => {
      e.preventDefault();

      const nombre  = $('#c-nombre');
      const tel     = $('#c-tel');
      const email   = $('#c-email');
      const consent = $('#c-consent');
      let ok = true;

      const mark = (el, bad) => {
        const wrap = el.closest('.field') || el.closest('.check');
        if (wrap) wrap.classList.toggle('has-error', bad);
        if (bad) ok = false;
      };

      mark(nombre, nombre.value.trim().length < 2);
      mark(tel, !/^[+\d][\d\s.\-()]{7,}$/.test(tel.value.trim()));
      mark(email, !/^[^@\s]+@[^@\s.]+\.[^@\s]{2,}$/.test(email.value.trim()));
      mark(consent, !consent.checked);

      if (!ok) {
        setStatus('Revisa los campos marcados: necesitamos un teléfono y un email válidos, y tu consentimiento.', true);
        return;
      }

      btn.classList.add('is-loading');
      btn.disabled = true;
      status.hidden = true;

      const payload = {
        nombre: nombre.value.trim(),
        telefono: tel.value.trim(),
        email: email.value.trim(),
        tipo: $('#c-tipo').value,
        mensaje: $('#c-mensaje').value.trim(),
        direccion: ($('#cov-input') && $('#cov-input').value.trim()) || ''
      };

      try {
        const res = await fetch('/api/contacto', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || data.ok === false) throw new Error(data.error || 'error');

        form.reset();
        $$('.has-error', form).forEach(el => el.classList.remove('has-error'));
        setStatus('¡Recibido! Un asesor de tu zona te llama en menos de 2 horas laborables.', false);
      } catch (err) {
        setStatus('No hemos podido enviar el formulario. Llámanos al 900 123 456 y lo resolvemos al momento.', true);
      } finally {
        btn.classList.remove('is-loading');
        btn.disabled = false;
      }
    });

    // Limpia el error al escribir
    $$('input, select, textarea', form).forEach(el => {
      el.addEventListener('input', () => {
        const wrap = el.closest('.field') || el.closest('.check');
        if (wrap) wrap.classList.remove('has-error');
      });
    });
  }

  /* ══════════ 17. VARIOS ══════════ */
  function initMisc() {
    const y = $('#year');
    if (y) y.textContent = new Date().getFullYear();

    // Scroll suave con compensación de la barra fija
    $$('a[href^="#"]').forEach(a => {
      a.addEventListener('click', e => {
        const id = a.getAttribute('href');
        if (id === '#' || id.length < 2) return;
        const target = document.querySelector(id);
        if (!target) return;
        e.preventDefault();
        const top = target.getBoundingClientRect().top + window.scrollY - 84;
        window.scrollTo({ top, behavior: reduced ? 'auto' : 'smooth' });
        history.replaceState(null, '', id);
      });
    });
  }

  /* ══════════ ARRANQUE ══════════ */
  primeCounters();
  splitTitle();
  initLoader();
  initReveal();
  initCounters();
  initNav();
  initProgress();
  initCursor();
  initMagnetic();
  initParallax();
  initMarquee();
  initCompare();
  initPlans();
  initTestimonials();
  initFaq();
  initCoverage();
  initContact();
  initMisc();
})();
