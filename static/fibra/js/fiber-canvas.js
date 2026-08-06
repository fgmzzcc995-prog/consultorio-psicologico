/* ============================================================
   FIBER CANVAS — hilos de fibra con pulsos de luz recorriéndolos
   Sin dependencias. Se pausa fuera de viewport y en pestaña oculta.
   ============================================================ */
(function () {
  'use strict';

  const canvas = document.getElementById('fiberCanvas');
  if (!canvas) return;

  const ctx = canvas.getContext('2d', { alpha: true });
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const COLORS = ['#2f6bff', '#22e3f5', '#7c5cff', '#8affef'];

  let W = 0, H = 0, dpr = 1;
  let strands = [];
  let pulses = [];
  let motes = [];
  let raf = null;
  let visible = true;
  let last = 0;

  /* ---------- utilidades ---------- */
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = arr => arr[(Math.random() * arr.length) | 0];

  /* Punto sobre una curva de Bézier cúbica */
  function bezier(p, t) {
    const u = 1 - t, u2 = u * u, t2 = t * t;
    const a = u2 * u, b = 3 * u2 * t, c = 3 * u * t2, d = t2 * t;
    return {
      x: a * p[0].x + b * p[1].x + c * p[2].x + d * p[3].x,
      y: a * p[0].y + b * p[1].y + c * p[2].y + d * p[3].y
    };
  }

  /* ---------- construcción de la escena ---------- */
  function buildStrands() {
    strands = [];
    pulses = [];

    const dense = W > 900;
    const count = dense ? 9 : 6;

    for (let i = 0; i < count; i++) {
      const yBase = (H / (count + 1)) * (i + 1) + rnd(-H * 0.05, H * 0.05);
      const sway = rnd(H * 0.1, H * 0.28) * (Math.random() > 0.5 ? 1 : -1);

      const pts = [
        { x: -W * 0.12, y: yBase + rnd(-40, 40) },
        { x: W * 0.28, y: yBase + sway },
        { x: W * 0.72, y: yBase - sway * 0.8 },
        { x: W * 1.12, y: yBase + rnd(-40, 40) }
      ];

      strands.push({
        pts,
        color: pick(COLORS),
        alpha: rnd(0.06, 0.16),
        width: rnd(0.7, 1.5),
        phase: rnd(0, Math.PI * 2),
        drift: rnd(6, 20)
      });
    }

    // Pulsos: 1-3 por hilo, con desfase
    strands.forEach((s, i) => {
      const n = 1 + ((Math.random() * 2) | 0);
      for (let k = 0; k < n; k++) {
        pulses.push({
          strand: i,
          t: Math.random(),
          speed: rnd(0.055, 0.15),
          len: rnd(0.05, 0.13),
          color: Math.random() > 0.35 ? '#22e3f5' : '#8ab6ff',
          size: rnd(1.6, 3.4)
        });
      }
    });

    // Partículas de fondo
    motes = [];
    const moteCount = dense ? 46 : 22;
    for (let i = 0; i < moteCount; i++) {
      motes.push({
        x: Math.random() * W,
        y: Math.random() * H,
        r: rnd(0.5, 1.6),
        vx: rnd(-4, 10),
        vy: rnd(-6, 6),
        a: rnd(0.1, 0.45),
        tw: rnd(0.5, 2)
      });
    }
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    W = rect.width;
    H = rect.height || window.innerHeight;
    canvas.width = Math.floor(W * dpr);
    canvas.height = Math.floor(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    buildStrands();
    if (reduced) drawStatic();
  }

  /* ---------- dibujo ---------- */
  function strandPath(s, time) {
    const wobble = Math.sin(time * 0.0004 + s.phase) * s.drift;
    const p = [
      s.pts[0],
      { x: s.pts[1].x, y: s.pts[1].y + wobble },
      { x: s.pts[2].x, y: s.pts[2].y - wobble },
      s.pts[3]
    ];
    return p;
  }

  function drawStrand(s, p) {
    ctx.beginPath();
    ctx.moveTo(p[0].x, p[0].y);
    ctx.bezierCurveTo(p[1].x, p[1].y, p[2].x, p[2].y, p[3].x, p[3].y);

    const grad = ctx.createLinearGradient(0, 0, W, 0);
    grad.addColorStop(0, 'rgba(140,175,255,0)');
    grad.addColorStop(0.5, s.color);
    grad.addColorStop(1, 'rgba(140,175,255,0)');

    ctx.globalAlpha = s.alpha;
    ctx.strokeStyle = grad;
    ctx.lineWidth = s.width;
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  function drawPulse(pulse, p) {
    const steps = 16;
    ctx.globalCompositeOperation = 'lighter';

    for (let i = 0; i < steps; i++) {
      const t = pulse.t - (i / steps) * pulse.len;
      if (t < 0 || t > 1) continue;

      const pos = bezier(p, t);
      const fade = 1 - i / steps;
      const r = pulse.size * fade;

      const glow = ctx.createRadialGradient(pos.x, pos.y, 0, pos.x, pos.y, r * 7);
      glow.addColorStop(0, pulse.color);
      glow.addColorStop(0.35, 'rgba(34,227,245,0.22)');
      glow.addColorStop(1, 'rgba(34,227,245,0)');

      ctx.globalAlpha = 0.16 + fade * 0.5;
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, r * 7, 0, Math.PI * 2);
      ctx.fill();
    }

    // Cabeza brillante
    const head = bezier(p, Math.min(pulse.t, 1));
    if (pulse.t <= 1 && pulse.t >= 0) {
      ctx.globalAlpha = 0.95;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(head.x, head.y, pulse.size * 0.55, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  function drawMotes(dt, time) {
    ctx.globalCompositeOperation = 'lighter';
    for (const m of motes) {
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      if (m.x > W + 10) m.x = -10;
      if (m.x < -10) m.x = W + 10;
      if (m.y > H + 10) m.y = -10;
      if (m.y < -10) m.y = H + 10;

      const tw = 0.6 + 0.4 * Math.sin(time * 0.001 * m.tw);
      ctx.globalAlpha = m.a * tw;
      ctx.fillStyle = '#9fd8ff';
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  function drawStatic() {
    ctx.clearRect(0, 0, W, H);
    strands.forEach(s => drawStrand(s, strandPath(s, 0)));
  }

  function frame(time) {
    raf = requestAnimationFrame(frame);
    if (!visible) { last = time; return; }

    const dt = Math.min((time - last) / 1000, 0.05);
    last = time;

    ctx.clearRect(0, 0, W, H);

    const paths = strands.map(s => strandPath(s, time));
    strands.forEach((s, i) => drawStrand(s, paths[i]));

    for (const pulse of pulses) {
      pulse.t += pulse.speed * dt;
      if (pulse.t - pulse.len > 1) {
        pulse.t = -pulse.len;
        pulse.speed = rnd(0.055, 0.15);
        pulse.strand = (Math.random() * strands.length) | 0;
      }
      drawPulse(pulse, paths[pulse.strand]);
    }

    drawMotes(dt, time);
  }

  /* ---------- ciclo de vida ---------- */
  function start() {
    if (reduced || raf) return;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }
  function stop() {
    if (raf) { cancelAnimationFrame(raf); raf = null; }
  }

  let resizeTimer;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(resize, 180);
  }, { passive: true });

  document.addEventListener('visibilitychange', () => {
    visible = !document.hidden;
    if (document.hidden) stop(); else start();
  });

  // Pausa cuando el hero sale de pantalla
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(entries => {
      entries.forEach(e => { e.isIntersecting ? start() : stop(); });
    }, { threshold: 0 });
    io.observe(canvas);
  }

  resize();
  start();
})();
