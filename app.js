/* ==========================================================================
   ASIA VETERINARY HOSPITAL: language, menu, opening hours, team, booking.
   Names, numbers, photos and hours are in info.js. Sentences are in translations.js.
   ========================================================================== */
(function () {
  'use strict';

  const page = document.documentElement;
  const info = window.CLINIC || {};
  const text = window.TEXT || {};
  const WHATSAPP = 'https://wa.me/9647701910125';
  const LANGS = { ku: { code: 'ckb', dir: 'rtl' }, ar: { code: 'ar', dir: 'rtl' }, en: { code: 'en', dir: 'ltr' } };

  const one = (s, el) => (el || document).querySelector(s);
  const all = (s, el) => Array.from((el || document).querySelectorAll(s));
  const load = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const save = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* private mode */ } };

  /* ---------- LANGUAGE ---------- */
  let lang = 'ku';
  const t = key => (text[lang] && text[lang][key]) || (text.ku && text.ku[key]) || '';

  function setLanguage(next) {
    lang = LANGS[next] ? next : 'ku';
    page.lang = LANGS[lang].code;
    page.dir = LANGS[lang].dir;
    all('[data-t]').forEach(el => { const s = t(el.dataset.t); if (el.textContent !== s) el.textContent = s; });
    all('[data-t-label]').forEach(el => { el.setAttribute('aria-label', t(el.dataset.tLabel)); });
    all('[data-t-alt]').forEach(el => { el.alt = t(el.dataset.tAlt); });
    document.title = t('title-' + document.body.dataset.page);
    showAddress();
    showTeam();
    showTeeth();
    showHours();
    writeMessage();
    if (window.Snow) { window.Snow.label(); window.Snow.refresh(); }
    page.classList.remove('wait');
  }

  /* ---------- TEAM (from info.js) ---------- */
  function showTeam() {
    all('[data-staff]').forEach(card => {
      const p = (info.team || {})[card.dataset.staff] || {};
      const name = (lang === 'ku' && p.nameKu) || (lang === 'ar' && p.nameAr) || p.name || '';
      card.hidden = !name;
      if (!name) return;
      one('[data-name]', card).textContent = name;

      const face = one('.face', card);
      let img = one('img', face);
      if (p.photo && !img) {
        img = new Image();
        img.loading = 'lazy';
        img.decoding = 'async';
        img.src = p.photo;
        face.appendChild(img);
      }
      if (img) img.alt = name;

      let tel = one('.tel', card);
      if (p.phone && !tel) {
        tel = document.createElement('a');
        tel.className = 'tel';
        tel.href = 'tel:' + p.phone.replace(/[^\d+]/g, '').replace(/^0/, '+964');
        tel.innerHTML = '<i class="icon i-phone" aria-hidden="true"></i><bdi dir="ltr"></bdi>';
        one('bdi', tel).textContent = p.phone;
        card.lastElementChild.appendChild(tel);
      }
    });
  }

  /* ---------- TEETH BEFORE / AFTER (from info.js) ---------- */
  function showTeeth() {
    const story = one('#teeth');
    if (!story) return;
    const photos = info.teeth || {};
    const ready = !!(photos.before && photos.after);
    story.hidden = !ready;
    const intro = one('[data-work-desc]');
    if (intro) intro.textContent = t(ready ? 'work-page-desc' : 'work-page-desc-short');
    if (!ready) return;
    [['before', '[data-before]'], ['after', '[data-after]']].forEach(([key, box]) => {
      const holder = one(box, story);
      const img = one('img', holder) || holder.appendChild(new Image());
      if (!img.getAttribute('src')) img.src = photos[key];
      img.alt = t(key);
    });
  }

  /* ---------- ADDRESS (from info.js) ---------- */
  function showAddress() {
    const a = (info.address || {})[lang];
    all('[data-address]').forEach(el => { el.textContent = a || t('footer-loc'); });
  }

  /* ---------- OPENING HOURS AND THE OPEN / CLOSED SIGN ---------- */
  const WEEK = ['sat', 'sun', 'mon', 'tue', 'wed', 'thu', 'fri'];
  const JS_DAY = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
  const minutes = s => { const p = s.split(':'); return +p[0] * 60 + (+p[1] || 0); };

  function hoursOf(day) {
    const m = String((info.hours || {})[day] || '').match(/^\s*(\d{1,2}:\d{2})\s*-\s*(\d{1,2}:\d{2})\s*$/);
    if (!m) return null;
    const from = minutes(m[1]), to = minutes(m[2]);
    return { from: from, to: to > from ? to : to + 1440 };     // closing after midnight is fine too
  }

  function clock(min) {
    min = min % 1440;
    const h24 = Math.floor(min / 60);
    const part = h24 < 4 ? 't-late' : h24 < 12 ? 't-am' : h24 < 16 ? 't-noon' : h24 < 19 ? 't-eve' : 't-night';
    let s = (h24 % 12 || 12) + ':' + ('0' + (min % 60)).slice(-2);
    if (lang === 'ku') s = s.replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
    return t(part).replace('{h}', s);
  }

  /* The time in Sulaymaniyah, wherever the visitor is (Iraq is always UTC+3) */
  function clinicTime(addDays) {
    const fake = (location.search.match(/[?&]now=(\d{4}-\d\d-\d\dT\d\d:\d\d)/) || [])[1];
    const d = new Date((fake ? Date.parse(fake + ':00Z') : Date.now() + 3 * 3600e3) + (addDays || 0) * 864e5);
    return { day: JS_DAY[d.getUTCDay()], date: d.toISOString().slice(0, 10), min: d.getUTCHours() * 60 + d.getUTCMinutes() };
  }

  const openOn = c => (info.closedDates || []).indexOf(c.date) > -1 ? null : hoursOf(c.day);

  function status() {
    const now = clinicTime();
    const today = openOn(now);
    const yesterday = clinicTime(-1);
    const late = openOn(yesterday);
    if (late && late.to > 1440 && now.min < late.to - 1440) return { open: true, text: t('until').replace('{t}', clock(late.to)) };
    if (today && now.min >= today.from && now.min < today.to) return { open: true, text: t('until').replace('{t}', clock(today.to)) };
    if (today && now.min < today.from) return { open: false, text: t('opens-today').replace('{t}', clock(today.from)) };
    for (let i = 1; i <= 14; i++) {
      const c = clinicTime(i);
      const h = openOn(c);
      if (!h) continue;
      if (i === 1) return { open: false, text: t('opens-tomorrow').replace('{t}', clock(h.from)) };
      if (i < 7) return { open: false, text: t('opens-day').replace('{d}', t('d-' + c.day)).replace('{t}', clock(h.from)) };
      break;
    }
    return { open: false, text: '' };
  }

  function showHours() {
    const s = status();
    const comma = lang === 'en' ? ', ' : '، ';
    all('[data-open-sign]').forEach(el => {
      el.textContent = t(s.open ? 'open-now' : 'closed-now') + (s.text ? comma + s.text : '');
      el.classList.toggle('is-open', s.open);
      el.hidden = false;
    });

    const lists = all('[data-hours]');
    if (!lists.length) return;
    const groups = [];
    WEEK.forEach(day => {
      const h = hoursOf(day);
      const key = h ? h.from + '-' + h.to : '';
      const last = groups[groups.length - 1];
      if (last && last.key === key) last.days.push(day);
      else groups.push({ key: key, hours: h, days: [day] });
    });
    const today = clinicTime().day;
    lists.forEach(list => {
      list.textContent = '';
      groups.forEach(g => {
        const row = document.createElement('div');
        const dt = document.createElement('dt');
        const dd = document.createElement('dd');
        const a = t('d-' + g.days[0]);
        const b = t('d-' + g.days[g.days.length - 1]);
        dt.textContent = a === b ? a : a + ' – ' + b;
        dd.textContent = g.hours ? clock(g.hours.from) + ' – ' + clock(g.hours.to) : t('day-closed');
        if (g.days.indexOf(today) > -1) row.className = 'today';
        row.append(dt, dd);
        list.appendChild(row);
      });
    });
  }

  /* ---------- BOOKING: writes the WhatsApp message while the visitor chooses ---------- */
  const form = one('#book-form');
  function writeMessage() {
    if (!form) return;
    const data = new FormData(form);
    const lines = [t('msg-hello')];
    const name = String(data.get('name') || '').trim();
    if (name) lines.push(t('msg-name') + ': ' + name);
    [['pet', 'msg-pet'], ['reason', 'msg-reason'], ['when', 'msg-when']].forEach(([field, label]) => {
      if (data.get(field)) lines.push(t(label) + ': ' + t(data.get(field)));
    });
    one('#book-send').href = WHATSAPP + '?text=' + encodeURIComponent(lines.join('\n'));
  }
  if (form) {
    form.addEventListener('input', writeMessage);
    form.addEventListener('submit', e => { e.preventDefault(); if (document.activeElement) document.activeElement.blur(); });
    form.addEventListener('focusin', e => { if (e.target.type === 'text') page.classList.add('typing'); });
    form.addEventListener('focusout', () => page.classList.remove('typing'));
  }

  /* ---------- MENU: the page itself is never locked, so it can't get stuck ---------- */
  const menu = one('#menu');
  const menuBtn = one('#menu-btn');
  let menuY = 0;
  function openMenu(open) {
    menu.classList.toggle('is-open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
    one('.icon', menuBtn).className = 'icon ' + (open ? 'i-close' : 'i-list');
    menuY = window.scrollY;
  }
  const menuIsOpen = () => menu.classList.contains('is-open');
  menuBtn.addEventListener('click', () => openMenu(!menuIsOpen()));
  menu.addEventListener('click', e => { if (e.target.closest('a')) openMenu(false); });
  document.addEventListener('click', e => { if (menuIsOpen() && !e.target.closest('#menu, #menu-btn')) openMenu(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && menuIsOpen()) { openMenu(false); menuBtn.focus(); } });
  window.addEventListener('scroll', () => { if (menuIsOpen() && getComputedStyle(one('.head')).position === 'sticky' && Math.abs(window.scrollY - menuY) > 60) openMenu(false); }, { passive: true });
  window.addEventListener('orientationchange', () => openMenu(false));
  window.addEventListener('pageshow', () => openMenu(false));

  /* ---------- MAP: only big screens load the live map ---------- */
  const map = one('#map');
  const big = window.matchMedia('(min-width: 1080px)');
  function loadMap() {
    if (!map || !big.matches || map.firstChild) return;
    const f = document.createElement('iframe');
    f.title = 'Asia Veterinary Hospital, Google Maps';
    f.loading = 'lazy';
    f.referrerPolicy = 'strict-origin-when-cross-origin';
    f.allowFullscreen = true;
    f.src = map.dataset.src;
    map.appendChild(f);
  }
  loadMap();
  if (big.addEventListener) big.addEventListener('change', loadMap);

  /* ---------- VIDEOS: use the video's own shape, so nothing gets cut off ---------- */
  all('video').forEach(v => {
    const fit = () => { if (v.videoWidth) v.style.aspectRatio = v.videoWidth + ' / ' + v.videoHeight; };
    v.addEventListener('loadedmetadata', fit);
    fit();
  });

  /* ---------- PAW PRINT WHERE YOU TAP ---------- */
  let lastPaw = 0;
  document.addEventListener('click', e => {
    if (e.timeStamp - lastPaw < 250 || !e.clientX || e.target.closest('a, button, select, input, label, video, iframe, .menu')) return;
    lastPaw = e.timeStamp;
    const paw = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    paw.setAttribute('class', 'paw-tap');
    paw.setAttribute('aria-hidden', 'true');
    paw.style.left = e.clientX + 'px';
    paw.style.top = e.clientY + 'px';
    paw.innerHTML = '<use href="#paw"/>';
    document.body.appendChild(paw);
    setTimeout(() => paw.remove(), 750);
  });

  /* ---------- START ---------- */
  all('[data-year]').forEach(el => { el.textContent = clinicTime().date.slice(0, 4); });

  const picker = one('#lang');
  const asked = (location.search.match(/[?&]lang=(ku|ar|en)\b/) || [])[1];
  const first = asked || load('vetLang') || 'ku';
  if (asked) save('vetLang', asked);
  setLanguage(first);
  picker.value = lang;
  picker.addEventListener('change', () => { save('vetLang', picker.value); setLanguage(picker.value); });

  setInterval(showHours, 60000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) showHours(); });

  /* Snow: the file is only downloaded in winter, after the page is ready */
  if (page.classList.contains('winter')) {
    window.addEventListener('load', () => {
      const s = document.createElement('script');
      s.src = 'snow.js' + (one('script[src^="app.js"]').src.match(/\?.*$/) || [''])[0];
      s.onload = () => window.Snow && window.Snow.start({ t: t, load: load, save: save });
      document.body.appendChild(s);
    });
  }
})();
