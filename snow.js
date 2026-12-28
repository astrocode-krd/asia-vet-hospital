/* ==========================================================================
   SNOW
   Soft flakes fall behind the text. When one reaches the top of a card, a photo
   or a button it stays there, so the snow slowly builds up.
   On a slow phone it gets lighter by itself, and if that isn't enough it stops
   falling and only the settled snow stays. It pauses when the page isn't visible.
   ========================================================================== */
(function () {
  'use strict';

  /* Things snow can settle on. Only the outer one counts: a button inside a card stays clean. */
  const LEDGES = '.btn-main, .open-sign.on-photo, .strip, .tile, .photo, .visit, .people, .reach, .panel, .story, .ask, .social-big a, .foot, .bar';
  /* White words on a dark background. Flakes fade out behind them, because a white dot
     next to Kurdish or Arabic letters could be read as part of the letter. */
  const WORDS = '.hero h1, .hero .lead, .foot .wrap';
  const STEP = 4;            // one height value every 4px along an edge
  const OVER = 5;            // how far settled snow hangs over the edge
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');

  let tools, sky, ctx, holder, dot;
  let W = 0, H = 0, scale = 1;
  let flakes = [], ledges = [], words = [];
  let raf = 0, last = 0, time = 0, lastScroll = 0, tick = 0;
  let slowFor = 0, watchFrom = 0, frames = 0, weak = 0;
  let level = .42, startedAt = 0, running = false, timer = 0;

  const rnd = (a, b) => a + Math.random() * (b - a);
  const smooth = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };

  /* ---------- one flake, drawn once and reused ---------- */
  function makeDot() {
    dot = document.createElement('canvas');
    dot.width = dot.height = 48;
    const c = dot.getContext('2d');
    const g = c.createRadialGradient(24, 24, 0, 24, 24, 24);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(.32, 'rgba(255,255,255,1)');
    g.addColorStop(.62, 'rgba(255,255,255,.55)');
    g.addColorStop(.8, 'rgba(182,206,218,.2)');     // a hint of shade, so white snow shows on a light page
    g.addColorStop(1, 'rgba(170,196,210,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 48, 48);
  }

  function newFlake(anywhere) {
    const z = Math.random();                        // 0 = far away, 1 = close
    return {
      x: rnd(-20, W + 20), y: anywhere ? rnd(-20, H) : rnd(-60, -10),
      r: 1.7 + z * z * 3.3, v: 20 + z * 42, z: z, a: 5 + z * 13, f: rnd(.35, .9), p: rnd(0, 6.28),
      o: .6 + z * .4, lands: Math.random() < .72, gap: null, over: null, seen: 1
    };
  }

  function sizeSky() {
    const w = document.documentElement.clientWidth;
    const h = window.innerHeight;
    if (w === W && h <= H) return;                  // phones: the address bar sliding away is not a new size
    H = w === W ? Math.max(h, H) : h;
    W = w;
    scale = Math.min(window.devicePixelRatio || 1, 1.5);
    sky.width = Math.round(W * scale);
    sky.height = Math.round(H * scale);
    sky.style.width = W + 'px';
    sky.style.height = H + 'px';
    const want = Math.min(90, Math.round(W * H / (W < 700 ? 9500 : 14000)) >> weak);
    while (flakes.length < want) flakes.push(newFlake(true));
    flakes.length = want;
  }

  /* ---------- settled snow ---------- */
  function shape(l, w, r) {
    const n = Math.ceil(w / STEP) + 1;
    const old = l.h, a = rnd(0, 6), b = rnd(0, 6), c = rnd(0, 6), d = rnd(0, 6);
    l.w = w; l.r = r;
    l.max = Math.min(W < 700 ? 13 : 16, 4.5 + w * .027);
    l.h = new Float32Array(n); l.lim = new Float32Array(n); l.base = new Float32Array(n); l.hang = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const x = Math.min(w, i * STEP), edge = Math.min(x, w - x);
      const wave = .5 + .5 * (.5 * Math.sin(x / 41 + a) + .32 * Math.sin(x / 19 + b) + .18 * Math.sin(x / 83 + c));
      const env = r ? smooth(r * .16, r + 8, edge) : 1;
      l.base[i] = edge < r ? r - Math.sqrt(r * r - (r - edge) * (r - edge)) : 0;   // follows the rounded corner
      l.lim[i] = l.max * env * (.74 + .26 * wave);
      l.hang[i] = OVER * env * (.25 + .75 * Math.pow(.5 + .5 * Math.sin(x / 13 + d) * Math.sin(x / 31 + a), 1.6));
      l.h[i] = old ? Math.min(l.lim[i], old[Math.min(old.length - 1, Math.round(i * (old.length - 1) / (n - 1)))]) : l.lim[i] * level * (.6 + .55 * wave);
    }
  }

  function draw(l) {
    l.dirty = false;
    const c = l.ctx, n = l.h.length, top = l.up, d = l.d;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, l.cap.width, l.cap.height);
    c.setTransform(d, 0, 0, d, 0, 0);
    let from = 0, to = n - 1;
    while (from < n && l.h[from] < .35) from++;
    while (to > from && l.h[to] < .35) to--;
    if (to - from < 2) return;
    const px = i => l.pad + Math.min(l.w, i * STEP);
    const hi = i => top + l.base[i] - l.h[i];
    const lo = i => top + l.base[i] + l.hang[i] * Math.min(1, l.h[i] / (l.max * .55));
    c.beginPath();
    c.moveTo(px(from), top + l.base[from]);
    for (let i = from; i < to; i++) c.quadraticCurveTo(px(i), hi(i), (px(i) + px(i + 1)) / 2, (hi(i) + hi(i + 1)) / 2);
    c.lineTo(px(to), top + l.base[to]);
    for (let i = to; i > from; i--) c.quadraticCurveTo(px(i), lo(i), (px(i) + px(i - 1)) / 2, (lo(i) + lo(i - 1)) / 2);
    c.closePath();
    const g = c.createLinearGradient(0, top - l.max, 0, top + OVER);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(.6, '#fbfdfe');
    g.addColorStop(1, '#dfeaf1');
    c.fillStyle = g;
    c.shadowColor = 'rgba(22,58,74,.30)';
    c.shadowBlur = 3 * d;
    c.shadowOffsetY = 1 * d;
    c.fill();
    c.shadowColor = 'transparent';
  }

  function measure() {
    if (!holder) return;
    const zero = holder.getBoundingClientRect();
    words = Array.from(document.querySelectorAll(WORDS)).map(el => {
      const r = el.getBoundingClientRect();
      return { l: r.left - 14, r: r.right + 14, t: r.top - zero.top - 14, b: r.bottom - zero.top + 14 };
    });
    ledges.forEach(l => {
      const r = l.el.getBoundingClientRect();
      const show = r.width > 40 && r.height > 8;
      l.cap.style.display = show ? '' : 'none';
      l.on = show;
      if (!show) return;
      const w = Math.round(r.width);
      if (w !== l.w) {
        const rad = Math.min(parseFloat(getComputedStyle(l.el).borderTopLeftRadius) || 0, w / 2, 30);
        shape(l, w, rad);
        l.pad = w < W ? 2 : 0;                      // full-width edges must not make the page wider
        l.up = Math.ceil(l.max) + 3;
        l.d = Math.min(window.devicePixelRatio || 1, 2);
        const ch = l.up + Math.ceil(rad * .75) + OVER + 5;
        l.cap.width = Math.round((w + 2 * l.pad) * l.d);
        l.cap.height = Math.round(ch * l.d);
        l.cap.style.width = w + 2 * l.pad + 'px';
        l.cap.style.height = ch + 'px';
        l.dirty = true;
      }
      if (l.fixed) {
        l.y = r.top;
        l.x = r.left;
        l.cap.style.left = -l.pad + 'px';
        l.cap.style.top = -l.up + 'px';
      } else {
        l.x = r.left - zero.left;
        l.y = r.top - zero.top;
        l.cap.style.left = l.x - l.pad + 'px';
        l.cap.style.top = l.y - l.up + 'px';
      }
      if (l.dirty) draw(l);
    });
  }

  function findLedges() {
    document.querySelectorAll(LEDGES).forEach(el => {
      if (el.closest('.head') || (el.parentElement && el.parentElement.closest(LEDGES))) return;
      const cap = document.createElement('canvas');
      const l = { el: el, cap: cap, ctx: cap.getContext('2d'), fixed: el.classList.contains('bar'), w: 0, dirty: true, on: false };
      (l.fixed ? el : holder).appendChild(cap);
      ledges.push(l);
    });
  }

  function settle(l, x, size) {
    const at = Math.round((x - l.x) / STEP), n = l.h.length, add = .5 + size * .42;
    for (let k = -5; k <= 5; k++) {
      const j = at + k;
      if (j < 0 || j >= n) continue;
      l.h[j] = Math.min(l.lim[j], l.h[j] + add * Math.exp(-k * k / 7));
    }
    for (let j = Math.max(1, at - 7); j < Math.min(n - 1, at + 8); j++) l.h[j] = Math.min(l.lim[j], (l.h[j - 1] + 4 * l.h[j] + l.h[j + 1]) / 6);
    l.dirty = true;
  }

  /* ---------- every frame ---------- */
  function frame(now) {
    raf = requestAnimationFrame(frame);
    let dt = (now - last) / 1000;
    if (dt < .012) return;                          // 120Hz screens: no need to draw twice
    last = now;
    if (dt > .12) { dt = .016; watchFrom = 0; }     // just came back to the page
    time += dt;
    watch(now);
    if (!raf) return;

    const y0 = window.scrollY, moved = y0 - lastScroll;
    lastScroll = y0;
    if (++tick % 40 === 0) ledges.forEach(l => { if (l.fixed && l.on) l.y = l.el.getBoundingClientRect().top; });
    const near = ledges.filter(l => { l.top = l.fixed ? l.y : l.y - y0; return l.on && l.top > 0 && l.top < H + 20; });
    const wind = 8 * Math.sin(time * .11) + 5 * Math.sin(time * .31 + 1);

    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.clearRect(0, 0, W, H);
    for (let i = 0; i < flakes.length; i++) {
      const f = flakes[i];
      f.y += f.v * dt - moved * f.z * .3;
      f.x += (wind * (.4 + f.z) + Math.cos(time * f.f + f.p) * f.a) * dt;
      if (f.x < -24) f.x = W + 20; else if (f.x > W + 24) f.x = -20;
      if (f.y < -70) f.y += H + 70;
      if (f.y > H + 12) { flakes[i] = newFlake(false); continue; }

      if (f.lands) {
        let under = null, gap = 1e9;
        for (let k = 0; k < near.length; k++) {
          const l = near[k], x = f.x - l.x;
          if (x < l.r * .4 || x > l.w - l.r * .4) continue;
          const j = Math.min(l.h.length - 1, Math.round(x / STEP));
          const g = l.top + l.base[j] - l.h[j] - f.y;
          if (g > -14 && g < gap) { gap = g; under = l; }
        }
        if (under && under === f.over && f.gap > 0 && gap <= 0) {
          settle(under, f.x, f.r);
          flakes[i] = newFlake(false);
          continue;
        }
        f.over = under; f.gap = gap;
      }
      let quiet = false;
      for (let k = 0; k < words.length; k++) { const q = words[k], y = f.y + y0; if (y > q.t && y < q.b && f.x > q.l && f.x < q.r) { quiet = true; break; } }
      f.seen += ((quiet ? .16 : 1) - f.seen) * Math.min(1, dt * 5);
      ctx.globalAlpha = f.o * f.seen;
      const s = f.r * 2.9;
      ctx.drawImage(dot, f.x - s / 2, f.y - s / 2, s, s);
    }
    ctx.globalAlpha = 1;
    for (let k = 0, done = 0; k < near.length && done < 2; k++) if (near[k].dirty) { draw(near[k]); done++; }
  }

  /* Too slow for this phone? First half the flakes, then none. */
  function watch(now) {
    if (!watchFrom) { watchFrom = now; frames = 0; return; }
    frames++;
    if (now - watchFrom < 2000) return;
    const fps = frames * 1000 / (now - watchFrom);
    watchFrom = now; frames = 0;
    slowFor = fps < 24 ? slowFor + 1 : 0;
    if (slowFor < 2) return;
    slowFor = 0;
    if (weak++ < 1) flakes.length = flakes.length >> 1;
    else stopFalling();
  }

  function stopFalling() {
    cancelAnimationFrame(raf);
    raf = 0;
    if (ctx) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, sky.width, sky.height); }
  }

  /* ---------- on / off ---------- */
  function later() { clearTimeout(timer); timer = setTimeout(() => { if (running) { sizeSky(); measure(); } }, 160); }

  function begin() {
    if (running) return;
    running = true;
    startedAt = Date.now();
    try { level = Math.max(level, +sessionStorage.getItem('snowLevel') || 0); } catch (e) { /* private mode */ }
    sky = document.createElement('canvas');
    sky.id = 'snow';
    sky.setAttribute('aria-hidden', 'true');
    ctx = sky.getContext('2d');
    holder = document.createElement('div');
    holder.id = 'snow-laid';
    holder.setAttribute('aria-hidden', 'true');
    document.body.append(sky, holder);
    if (!dot) makeDot();
    W = H = 0; flakes = []; ledges = [];
    sizeSky();
    findLedges();
    measure();
    lastScroll = window.scrollY;
    if (!calm.matches) { last = performance.now(); watchFrom = 0; raf = requestAnimationFrame(frame); }
  }

  function end() {
    if (!running) return;
    running = false;
    stopFalling();
    ledges.forEach(l => l.cap.remove());
    sky.remove();
    holder.remove();
    holder = null;
    ledges = [];
  }

  function label() {
    const b = document.getElementById('snow-btn');
    b.hidden = false;
    b.querySelector('span').textContent = tools.t(running ? 'snow-off' : 'snow-on');
  }

  window.Snow = {
    start: function (given) {
      tools = given;
      if (tools.load('snow') !== 'off') begin();
      label();
      document.getElementById('snow-btn').addEventListener('click', () => {
        if (running) end(); else begin();
        tools.save('snow', running ? 'on' : 'off');
        label();
      });
      window.addEventListener('resize', later);
      if (window.ResizeObserver) new ResizeObserver(later).observe(document.body);
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(later);
      window.addEventListener('pagehide', () => { try { sessionStorage.setItem('snowLevel', Math.min(.95, level + (Date.now() - startedAt) / 3e5).toFixed(2)); } catch (e) { /* private mode */ } });
    },
    refresh: later,
    label: function () { if (tools) label(); }
  };
})();
