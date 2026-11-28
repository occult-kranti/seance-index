/* ══════════════════════════════════════════════════════════════
   THE SÉANCE INDEX — application logic
   Modal, reveals, counters, marquee, orders list, constellation
   map (SVG), registry table (search / filter / sort / empty),
   activity spotlight.
   ══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  const NS = 'http://www.w3.org/2000/svg';
  const GLYPHS = { // per-order node shapes (research-map convention)
    et: 'circle', collective: 'hex', master: 'triangle', deity: 'star',
    archangel: 'diamond', spirit: 'dotring', nature: 'square', medium: 'cross'
  };
  const CAT_COLORS = {
    et: 'oklch(80% 0.10 290)', collective: 'oklch(78% 0.09 200)', master: 'oklch(76% 0.11 75)',
    deity: 'oklch(82% 0.12 95)', archangel: 'oklch(82% 0.09 320)', spirit: 'oklch(76% 0.08 150)',
    nature: 'oklch(72% 0.10 130)', medium: 'oklch(78% 0.10 40)'
  };
  const state = { cat: null, q: '', sort: 'no', dir: 1 };

  /* ── Modal ─────────────────────────────────────────────────── */
  const modal = document.getElementById('modal');
  let lastFocus = null;
  function openModal() {
    lastFocus = document.activeElement;
    modal.hidden = false;
    const b = modal.querySelector('.btn'); if (b) b.focus();
  }
  function closeModal() {
    modal.classList.add('closing');
    setTimeout(() => { modal.hidden = true; modal.classList.remove('closing'); }, 300);
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  modal.querySelectorAll('[data-close-modal]').forEach(el =>
    el.addEventListener('click', closeModal));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !modal.hidden) closeModal();
  });
  // trap minimal: keep Tab within modal card while open
  modal.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab') return;
    const f = modal.querySelectorAll('button, a[href]');
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });
  // deep links (e.g. #registry) skip the intro announcement
  if (!(location.hash && location.hash.length > 1)) openModal();

  /* ── Hero title: staggered character reveal ────────────────── */
  document.querySelectorAll('.ht-line').forEach((line) => {
    const text = line.dataset.text || line.textContent;
    line.textContent = '';
    [...text].forEach((ch, i) => {
      const s = document.createElement('span');
      s.className = 'ht-char';
      s.textContent = ch;
      s.style.transitionDelay = (0.12 + i * 0.05) + 's';
      line.appendChild(s);
    });
  });
  requestAnimationFrame(() =>
    requestAnimationFrame(() => document.getElementById('hero-title').classList.add('in')));

  /* ── Generic reveals + counters ────────────────────────────── */
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      en.target.classList.add('in');
      if (en.target.classList.contains('hero-stats')) animateCounters(en.target);
      io.unobserve(en.target);
    });
  }, { threshold: 0.2 });
  document.querySelectorAll('.reveal, .hero-stats').forEach(el => io.observe(el));

  function animateCounters(root) {
    root.querySelectorAll('[data-count]').forEach((el) => {
      const target = +el.dataset.count;
      if (reduced) { el.textContent = target; return; }
      const t0 = performance.now(), dur = 1400;
      (function step(now) {
        const p = Math.min((now - t0) / dur, 1);
        el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3)));
        if (p < 1) requestAnimationFrame(step);
      })(t0);
    });
  }

  /* ── Marquee ───────────────────────────────────────────────── */
  const track = document.getElementById('marquee-track');
  const names = ENTITIES.map(e => e.entity);
  const seq = names.map(n =>
    `<span class="mq-item">${escapeHtml(n)}</span><span class="mq-item mq-sep">✦</span>`).join('');
  track.innerHTML = seq + seq; // duplicate for seamless loop

  /* ── Orders list ───────────────────────────────────────────── */
  const counts = {};
  ENTITIES.forEach(e => { counts[e.cat] = (counts[e.cat] || 0) + 1; });
  const orderList = document.getElementById('order-list');
  CATEGORIES.forEach((c) => {
    const li = document.createElement('li');
    const btn = document.createElement('button');
    btn.className = 'order-row';
    btn.type = 'button';
    btn.innerHTML = `
      <span class="order-roman">${c.roman}</span>
      <span class="order-name">${c.name}</span>
      <span class="order-meta">
        <svg class="order-glyph" viewBox="0 0 16 16" aria-hidden="true">${glyphSvg(GLYPHS[c.key], CAT_COLORS[c.key])}</svg>
        <span class="order-count">${counts[c.key] || 0}</span>
      </span>
      <span class="order-arrow" aria-hidden="true">→</span>`;
    btn.addEventListener('click', () => { setCategory(c.key, true); scrollToRegistry(); });
    li.appendChild(btn);
    orderList.appendChild(li);
  });

  /* ── Constellation map ─────────────────────────────────────── */
  buildConstellation();

  function buildConstellation() {
    const svg = document.getElementById('constellation');
    const tip = document.getElementById('map-tip');
    const W = 1200, H = 860, cx = W / 2, cy = H / 2;

    // deterministic pseudo-random
    let seed = 42;
    const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };

    // hub positions on ellipse
    const hubs = CATEGORIES.map((c, i) => {
      const a = (i / CATEGORIES.length) * Math.PI * 2 - Math.PI / 2;
      return { ...c, x: cx + Math.cos(a) * 430, y: cy + Math.sin(a) * 300 };
    });

    // background star dust
    const dust = document.createElementNS(NS, 'g');
    for (let i = 0; i < 90; i++) {
      const d = document.createElementNS(NS, 'circle');
      d.setAttribute('cx', rnd() * W); d.setAttribute('cy', rnd() * H);
      d.setAttribute('r', (rnd() * 0.9 + 0.3).toFixed(2));
      d.setAttribute('fill', 'oklch(100% 0 0 / ' + (0.05 + rnd() * 0.12).toFixed(2) + ')');
      dust.appendChild(d);
    }
    svg.appendChild(dust);

    const edgeLayer = document.createElementNS(NS, 'g');
    const nodeLayer = document.createElementNS(NS, 'g');
    const hubLayer = document.createElementNS(NS, 'g');
    svg.appendChild(edgeLayer); svg.appendChild(nodeLayer); svg.appendChild(hubLayer);

    // entity nodes scattered around their hub
    hubs.forEach((hub) => {
      const members = ENTITIES.filter(e => e.cat === hub.key);
      members.forEach((e, i) => {
        const a = rnd() * Math.PI * 2;
        const r = 46 + rnd() * 105;
        const x = hub.x + Math.cos(a) * r * 1.35;
        const y = hub.y + Math.sin(a) * r;

        const edge = document.createElementNS(NS, 'line');
        edge.setAttribute('x1', hub.x); edge.setAttribute('y1', hub.y);
        edge.setAttribute('x2', x); edge.setAttribute('y2', y);
        edge.setAttribute('class', 'cx-edge');
        edgeLayer.appendChild(edge);

        const g = document.createElementNS(NS, 'g');
        g.setAttribute('class', 'cx-node act-' + (e.act || 'dormant'));
        g.setAttribute('transform', `translate(${x},${y})`);
        g.setAttribute('tabindex', '0');
        g.setAttribute('role', 'button');
        g.setAttribute('aria-label', `${e.entity} — ${e.nature}; medium: ${e.channelers}`);
        if (e.act === 'month' || e.act === 'year') {
          const ring = document.createElementNS(NS, 'circle');
          ring.setAttribute('r', '11'); ring.setAttribute('class', 'act-ring ' + e.act);
          g.appendChild(ring);
        }
        const gg = document.createElementNS(NS, 'g');
        gg.innerHTML = glyphSvg(GLYPHS[hub.key], CAT_COLORS[hub.key], 'node-shape');
        g.appendChild(gg);

        const label = document.createElementNS(NS, 'text');
        label.setAttribute('class', 'cx-node-label');
        label.setAttribute('y', '-10');
        label.setAttribute('text-anchor', 'middle');
        label.textContent = e.entity.length > 26 ? e.entity.slice(0, 24) + '…' : e.entity;
        g.appendChild(label);

        const show = () => {
          tip.innerHTML = `<strong>${escapeHtml(e.entity)}</strong> — ${escapeHtml(e.nature)} · medium: ${escapeHtml(e.channelers)}`;
          const n = document.getElementById('ms-name'); if (n) n.textContent = e.entity;
          const nt = document.getElementById('ms-nature'); if (nt) nt.textContent = e.nature;
          const mo = document.getElementById('ms-order'); if (mo) mo.textContent = hub.name;
          const mm = document.getElementById('ms-medium'); if (mm) mm.textContent = e.channelers;
          const mb = document.getElementById('ms-began'); if (mb) mb.textContent = e.start < 0 ? 'c. ' + Math.abs(e.start) + ' BCE' : e.start;
          const me = document.getElementById('ms-era'); if (me) me.textContent = e.era;
          const ml = document.getElementById('ms-link'); if (ml){ ml.href = e.url || '#'; }
        };
        g.addEventListener('mouseenter', show);
        g.addEventListener('focus', show);
        const act = () => {
          setCategory(e.cat, true);
          scrollToRegistry();
          const s = document.getElementById('search');
          s.value = e.entity; state.q = e.entity.toLowerCase(); renderTable();
        };
        g.addEventListener('click', act);
        g.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); act(); } });
        nodeLayer.appendChild(g);
      });

      // hub
      const hg = document.createElementNS(NS, 'g');
      hg.setAttribute('class', 'cx-hub');
      hg.setAttribute('transform', `translate(${hub.x},${hub.y})`);
      hg.setAttribute('tabindex', '0');
      hg.setAttribute('role', 'button');
      hg.setAttribute('aria-label', `Filter registry by order: ${hub.name}`);
      const ring = document.createElementNS(NS, 'circle');
      ring.setAttribute('r', '14'); ring.setAttribute('class', 'cx-hub-ring');
      const core = document.createElementNS(NS, 'circle');
      core.setAttribute('r', '5'); core.setAttribute('fill', CAT_COLORS[hub.key]);
      const hlabel = document.createElementNS(NS, 'text');
      hlabel.setAttribute('class', 'cx-hub-label');
      hlabel.setAttribute('y', '30'); hlabel.setAttribute('text-anchor', 'middle');
      hlabel.textContent = `${hub.roman} · ${hub.name.split(' ')[0]}`;
      hg.appendChild(ring); hg.appendChild(core); hg.appendChild(hlabel);
      const hubAct = () => { setCategory(hub.key, true); scrollToRegistry(); };
      hg.addEventListener('click', hubAct);
      hg.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); hubAct(); } });
      hubLayer.appendChild(hg);
    });

    tip.textContent = 'Hover a star to identify the voice. Select a hub to filter the registry.';
  }

  function glyphSvg(shape, color, cls) {
    cls = cls ? ` class="${cls}"` : '';
    const f = ` fill="${color}"${cls}`;
    switch (shape) {
      case 'circle': return `<circle r="6"${f}/>`;
      case 'dotring': return `<circle r="6" fill="none" stroke="${color}" stroke-width="1.6"${cls}/><circle r="2"${f}/>`;
      case 'triangle': return `<path d="M0 -7 L6 5 L-6 5 Z"${f}/>`;
      case 'square': return `<rect x="-5.5" y="-5.5" width="11" height="11"${f}/>`;
      case 'diamond': return `<path d="M0 -7 L6 0 L0 7 L-6 0 Z"${f}/>`;
      case 'cross': return `<path d="M-1.8 -7 H1.8 V-1.8 H7 V1.8 H1.8 V7 H-1.8 V1.8 H-7 V-1.8 H-1.8 Z"${f}/>`;
      case 'star': return `<path d="M0 -8 L2 -2.5 L8 -2.5 L3 1 L5 7 L0 3.4 L-5 7 L-3 1 L-8 -2.5 L-2 -2.5 Z"${f}/>`;
      case 'hex': return `<path d="M6.5 0 L3.25 5.6 L-3.25 5.6 L-6.5 0 L-3.25 -5.6 L3.25 -5.6 Z"${f}/>`;
      default: return `<circle r="6"${f}/>`;
    }
  }

  /* ── Registry table ────────────────────────────────────────── */
  const tbody = document.getElementById('tbody');
  const chipsBox = document.getElementById('chips');
  const countEl = document.getElementById('registry-count');
  const emptyEl = document.getElementById('empty');
  const searchEl = document.getElementById('search');

  // chips
  const allChip = chip('All', null);
  chipsBox.appendChild(allChip);
  CATEGORIES.forEach(c => chipsBox.appendChild(chip(shortCat(c.name), c.key)));
  function chip(label, key) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'chip' + (key === null ? ' active' : '');
    b.textContent = label;
    b.dataset.cat = key === null ? '' : key;
    b.addEventListener('click', () => setCategory(key, false));
    return b;
  }

  function setCategory(key, scroll) {
    state.cat = key;
    chipsBox.querySelectorAll('.chip').forEach(c =>
      c.classList.toggle('active', (c.dataset.cat || null) === key));
    document.querySelectorAll('.cx-hub').forEach(h =>
      h.classList.toggle('active', h.getAttribute('aria-label').includes(key ? CATEGORIES.find(c => c.key === key).name : '∅')));
    renderTable();
  }
  function scrollToRegistry() {
    document.getElementById('registry').scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
  }

  searchEl.addEventListener('input', () => { state.q = searchEl.value.trim().toLowerCase(); renderTable(); });
  document.getElementById('clear-filters').addEventListener('click', () => {
    searchEl.value = ''; state.q = ''; setCategory(null, false);
  });

  document.querySelectorAll('.th-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const k = btn.dataset.sort;
      if (state.sort === k) state.dir *= -1; else { state.sort = k; state.dir = 1; }
      renderTable();
    });
  });

  function shortCat(n) {
    return { 'ET / Galactic': 'ET', 'Collective / Abstract': 'Collective', 'Ascended Master': 'Master',
      'God / Deity': 'Deity', 'Archangel / Angelic': 'Archangel', 'Spirit Guide': 'Spirit',
      'Nature / Earth Being': 'Nature', 'Celebrity Medium': 'Medium' }[n] || n;
  }

  function filtered() {
    let rows = ENTITIES.map((e, i) => ({ ...e, no: i + 1 }));
    if (state.cat) rows = rows.filter(e => e.cat === state.cat);
    if (state.q) rows = rows.filter(e =>
      (e.entity + ' ' + e.nature + ' ' + e.channelers + ' ' + e.platforms + ' ' + e.era).toLowerCase().includes(state.q));
    rows.sort((a, b) => {
      let r = 0;
      if (state.sort === 'entity') r = a.entity.localeCompare(b.entity);
      else r = a.no - b.no;
      return r * state.dir;
    });
    return rows;
  }

  function renderTable() {
    const rows = filtered();
    countEl.textContent = `Showing ${rows.length} of ${ENTITIES.length} entries` +
      (state.cat ? ` · order: ${CATEGORIES.find(c => c.key === state.cat).name}` : '') +
      (state.q ? ` · “${searchEl.value}”` : '');
    emptyEl.hidden = rows.length > 0;

    document.querySelectorAll('.sort-ind').forEach(s => {
      s.textContent = s.dataset.for === state.sort ? (state.dir === 1 ? '↑' : '↓') : '';
    });

    const frag = document.createDocumentFragment();
    rows.forEach((e) => {
      const cname = CATEGORIES.find(c => c.key === e.cat).name;
      const tr = document.createElement('tr');
      if (e.act === 'month' || e.act === 'year') tr.className = 'act-' + e.act;
      frag.appendChild(tr);
      tr.innerHTML = `
        <td class="col-no">${String(e.no).padStart(3, '0')}</td>
        <td class="cell-entity"><a class="entity-link" href="${escapeHtml(e.url || '#')}" target="_blank" rel="noopener">${escapeHtml(e.entity)}</a></td>
        <td class="cell-order"><span class="order-dot" style="background:${CAT_COLORS[e.cat]}"></span>${escapeHtml(shortCat(cname))}</td>
        <td class="cell-nature">${escapeHtml(e.nature)}</td>
        <td class="cell-chan">${escapeHtml(e.channelers)}</td>
        <td class="cell-era">${escapeHtml(e.era)}</td>
        <td class="cell-plat">${escapeHtml(e.platforms)}</td>`;
    });
    tbody.replaceChildren(frag);
  }

  renderTable();

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, (c) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
})();


/* ══════════════════════════════════════════════════════════════
   CHRONOLOGY & ANALYTICS
   Timeline scatter · decade heat map · market bars · growth curve
   ══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  const CATS = (typeof CATEGORIES !== 'undefined') ? CATEGORIES : [];
  const ROWS = (typeof ENTITIES !== 'undefined') ? ENTITIES : [];
  const reducedM = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const CAT_COLORS2 = {
    et: 'oklch(80% 0.10 290)', collective: 'oklch(78% 0.09 200)', master: 'oklch(76% 0.11 75)',
    deity: 'oklch(82% 0.12 95)', archangel: 'oklch(82% 0.09 320)', spirit: 'oklch(76% 0.08 150)',
    nature: 'oklch(72% 0.10 130)', medium: 'oklch(78% 0.10 40)'
  };
  const GLYPHS2 = { et:'circle', collective:'hex', master:'triangle', deity:'star',
    archangel:'diamond', spirit:'dotring', nature:'square', medium:'cross' };
  function esc(s){ return String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
  function el(tag, attrs){ const n=document.createElementNS(NS, tag); for(const k in attrs) n.setAttribute(k, attrs[k]); return n; }
  function glyph(shape, color, cls){
    cls = cls ? ` class="${cls}"` : ''; const f = ` fill="${color}"${cls}`;
    switch(shape){
      case 'circle': return `<circle r="5"${f}/>`;
      case 'dotring': return `<circle r="5" fill="none" stroke="${color}" stroke-width="1.5"${cls}/><circle r="1.7"${f}/>`;
      case 'triangle': return `<path d="M0 -6 L5 4.5 L-5 4.5 Z"${f}/>`;
      case 'square': return `<rect x="-4.5" y="-4.5" width="9" height="9"${f}/>`;
      case 'diamond': return `<path d="M0 -6 L5 0 L0 6 L-5 0 Z"${f}/>`;
      case 'cross': return `<path d="M-1.5 -6 H1.5 V-1.5 H6 V1.5 H1.5 V6 H-1.5 V1.5 H-6 V-1.5 H-1.5 Z"${f}/>`;
      case 'star': return `<path d="M0 -7 L1.8 -2.2 L7 -2.2 L2.6 0.8 L4.2 6 L0 2.8 L-4.2 6 L-2.6 0.8 L-7 -2.2 L-1.8 -2.2 Z"${f}/>`;
      case 'hex': return `<path d="M5.5 0 L2.75 4.8 L-2.75 4.8 L-5.5 0 L-2.75 -4.8 L2.75 -4.8 Z"${f}/>`;
      default: return `<circle r="5"${f}/>`;
    }
  }
  const YEARS = ROWS.map(r=>r.start);
  const Y0 = 1870, Y1 = 2025;

  /* ── Timeline scatter ──────────────────────────────────────── */
  (function timeline(){
    const svg = document.getElementById('timeline-svg');
    const tip = document.getElementById('chron-tip');
    const legend = document.getElementById('chron-legend');
    if (!svg || !ROWS.length) return;
    const W=1200, H=620, padL=120, padR=40, padT=64, padB=44;
    const rowsN = CATS.length;
    const rowH = (H - padT - padB) / rowsN;
    const AX = padL + 10; // ancient slot x
    const X = y => (y < Y0) ? AX : padL + (y - Y0) / (Y1 - Y0) * (W - padL - padR);

    // era bands
    const eras = [[-500,'Ancient',1870],[1870,'Séance',1920],[1920,'Theosophy & I AM',1960],[1960,'New Age dawn',1990],[1990,'Internet',2010],[2010,'YouTube',2025]];
    eras.forEach(([a,label,b])=>{
      const xa = (a < Y0) ? AX - 6 : X(a);
      const xb = X(Math.min(b,Y1));
      const w = Math.max(xb - xa, 0);
      if (a < Y0){
        const t = el('text',{x:AX, y:padT-19, 'text-anchor':'start', class:'tl-eraband'});
        t.textContent = label; svg.appendChild(t);
        return;
      }
      const rect = el('rect',{x:xa, y:padT-34, width:w, height:22, fill:'oklch(100% 0 0 / 0.03)'});
      svg.appendChild(rect);
      const t = el('text',{x:(xa+xb)/2, y:padT-19, 'text-anchor':'middle', class:'tl-eraband'});
      t.textContent = label; svg.appendChild(t);
    });
    // gridlines: ancient marker then every 20 yrs
    const ancientX = padL;
    const at = el('text',{x:ancientX, y:H-padB+20, 'text-anchor':'start', class:'tl-axis-text'});
    at.textContent='Ancient'; svg.appendChild(at);
    for(let y=1880; y<=2020; y+=20){
      const g = el('line',{x1:X(y),y1:padT-30,x2:X(y),y2:H-padB,class:'tl-grid'});
      svg.appendChild(g);
      const t = el('text',{x:X(y), y:H-padB+20, 'text-anchor':'middle', class:'tl-axis-text'});
      t.textContent = y; svg.appendChild(t);
    }
    // baseline
    svg.appendChild(el('line',{x1:padL,y1:H-padB,x2:W-padR,y2:H-padB,class:'tl-axis'}));

    // legend
    CATS.forEach(c=>{
      const d=document.createElement('div'); d.className='lg';
      d.innerHTML = `<svg viewBox="0 0 14 14" aria-hidden="true">${glyph(GLYPHS2[c.key], CAT_COLORS2[c.key])}</svg><span>${c.name}</span>`;
      legend.appendChild(d);
    });

    // per-category lanes + nodes
    CATS.forEach((c, ci)=>{
      const cy = padT + ci*rowH + rowH/2;
      const lane = el('line',{x1:padL,y1:cy,x2:W-padR,y2:cy,class:'tl-grid'});
      svg.appendChild(lane);
      const lab = el('text',{x:padL-14, y:cy+3.5, 'text-anchor':'end', class:'tl-row-label'});
      lab.textContent = `${c.roman} ${c.name.split(' ')[0]}`; svg.appendChild(lab);

      const members = ROWS.filter(r=>r.cat===c.key).sort((a,b)=>a.start-b.start);
      // jitter to avoid overlap within lane
      const used = [];
      members.forEach((e)=>{
        const bx = X(e.start);
        let jy = 0;
        for (let k=0;k<60;k++){
          const cand = ((k%2===0?1:-1) * Math.ceil(k/2) * 9);
          if (!used.some(u => Math.abs(u.x-bx)<13 && Math.abs(u.y-(cy+cand))<12)) { jy = cand; break; }
        }
        const yy = cy + jy; used.push({x:bx, y:yy});
        const g = el('g',{class:'tl-node act-' + (e.act || 'dormant'), transform:`translate(${bx},${yy})`, tabindex:'0', role:'button',
          'aria-label': `${e.entity}, began ${e.start}, medium ${e.channelers}`});
        if (e.act === 'month' || e.act === 'year') {
          const ring = el('circle',{r:'9', class:'act-ring ' + e.act});
          g.appendChild(ring);
        }
        const gg = document.createElementNS(NS,'g');
        gg.innerHTML = glyph(GLYPHS2[c.key], CAT_COLORS2[c.key], 'node-shape');
        g.appendChild(gg);
        const t = el('text',{class:'tl-node-label', y:'-10', 'text-anchor':'middle'});
        t.textContent = (e.entity.length>24? e.entity.slice(0,22)+'…': e.entity) + ' · ' + e.start;
        g.appendChild(t);
        const show = ()=>{ tip.innerHTML = `<strong>${esc(e.entity)}</strong> · ${esc(e.nature)} — ${e.start<0?'tradition rooted c. '+Math.abs(e.start)+' BCE':'began '+e.start} · medium: ${esc(e.channelers)}`; };
        g.addEventListener('mouseenter', show); g.addEventListener('focus', show);
        const act = ()=>{
          const s=document.getElementById('search'); s.value=e.entity;
          const evt = new Event('input',{bubbles:true}); s.dispatchEvent(evt);
          document.getElementById('registry').scrollIntoView({behavior:reducedM?'auto':'smooth'});
        };
        g.addEventListener('click', act);
        g.addEventListener('keydown', ev=>{ if(ev.key==='Enter'||ev.key===' '){ev.preventDefault();act();}});
        svg.appendChild(g);
      });
    });
    tip.textContent = 'Hover a mark to identify the voice and its starting year. Select it to open its registry entry.';
  })();

  /* ── Decade heat map ───────────────────────────────────────── */
  (function heatmap(){
    const svg = document.getElementById('heatmap-svg'); if(!svg||!ROWS.length) return;
    const W=1200,H=420,padL=150,padT=34,cellW=66,cellH=38,gap=4;
    const decades = [-1]; for(let d=1870; d<=2020; d+=10) decades.push(d);
    // matrix
    const mat = {}; CATS.forEach(c=>{mat[c.key]={};decades.forEach(d=>mat[c.key][d]=0);});
    ROWS.forEach(r=>{ if(mat[r.cat]) mat[r.cat][r.decade]=(mat[r.cat][r.decade]||0)+1; });
    let maxV=0; CATS.forEach(c=>decades.forEach(d=>{maxV=Math.max(maxV,mat[c.key][d]);}));
    const heat = v => {
      if(v===0) return 'oklch(24% 0.04 275 / 0.5)';
      const t = v/maxV;
      const l = 88 - t*46;          // 88% -> 42% lightness
      const cc = 0.03 + t*0.13;     // chroma
      return `oklch(${l}% ${cc.toFixed(3)} 78)`;  // gold ramp
    };
    // x labels
    decades.forEach((d,i)=>{
      const x = padL + i*(cellW+gap)+cellW/2;
      const t = el('text',{x, y:padT-10, 'text-anchor':'middle', class:'hm-xlab'});
      t.textContent = d===-1?'Ancient':d+'s'; svg.appendChild(t);
    });
    CATS.forEach((c,ri)=>{
      const y = padT + ri*(cellH+gap);
      const lab = el('text',{x:padL-12, y:y+cellH/2+4, 'text-anchor':'end', class:'hm-ylab'});
      lab.textContent = c.name.split(' / ')[0]; svg.appendChild(lab);
      decades.forEach((d,i)=>{
        const x = padL + i*(cellW+gap);
        const v = mat[c.key][d];
        const r = el('rect',{x,y,width:cellW,height:cellH,class:'hm-cell',fill:heat(v)});
        const tt = el('title'); tt.textContent = `${c.name} · ${d===-1?'Ancient era':d+'s'} — ${v} entit${v===1?'y':'ies'}`; r.appendChild(tt);
        svg.appendChild(r);
        if(v>0){
          const t = el('text',{x:x+cellW/2, y:y+cellH/2+4, 'text-anchor':'middle', class:'hm-val'+(v/maxV>0.55?'':' light')});
          t.textContent = v; svg.appendChild(t);
        }
      });
    });
  })();

  /* ── Market / platform bars ────────────────────────────────── */
  (function markets(){
    const svg = document.getElementById('market-svg'); if(!svg||!ROWS.length) return;
    const W=1200, H=380, padL=210, padR=70, padT=20, padB=20;
    const tags = [
      ['YouTube', r=>/youtube/i.test(r.platforms)],
      ['Books / print', r=>/book|print|publishing/i.test(r.platforms)],
      ['Dedicated site / blog', r=>/site|blog|\.com|\.org|\.net|archive|sanctuary/i.test(r.platforms)],
      ['TV', r=>/tv\b|television/i.test(r.platforms)],
      ['Live events / tours', r=>/event|tour|workshop|rse|live/i.test(r.platforms)],
      ['Séance / SPR record', r=>/séance|spr|record|investigation/i.test(r.platforms)],
      ['Gaia / streaming', r=>/gaia|stream/i.test(r.platforms)],
    ];
    const counts = tags.map(([name,fn])=>({name, n: ROWS.filter(fn).length}))
                       .sort((a,b)=>b.n-a.n);
    const maxN = counts[0].n || 1;
    const rowH = (H-padT-padB)/counts.length;
    counts.forEach((c,i)=>{
      const y = padT + i*rowH;
      const bw = (c.n/maxN)*(W-padL-padR);
      const lab = el('text',{x:padL-14, y:y+rowH/2+4, 'text-anchor':'end', class:'mk-label'});
      lab.textContent = c.name; svg.appendChild(lab);
      const bar = el('rect',{x:padL, y:y+rowH*0.18, width:Math.max(bw,2), height:rowH*0.64, class:'mk-bar',
        fill:`oklch(${84-(c.n/maxN)*30}% ${(0.05+(c.n/maxN)*0.08).toFixed(3)} 82)`});
      const tt = el('title'); tt.textContent = `${c.name}: appears in ${c.n} entries`; bar.appendChild(tt);
      svg.appendChild(bar);
      const cn = el('text',{x:padL+bw+12, y:y+rowH/2+4, class:'mk-count'});
      cn.textContent = c.n; svg.appendChild(cn);
    });
  })();

  /* ── Cumulative growth ─────────────────────────────────────── */
  (function growth(){
    const svg = document.getElementById('growth-svg'); if(!svg||!ROWS.length) return;
    const W=1200,H=340,padL=54,padR=26,padT=26,padB=44;
    const years = ROWS.map(r=>r.start).sort((a,b)=>a-b);
    // cumulative count per year
    const series = [];
    let yi=0;
    for(let y=Y0;y<=Y1;y++){
      while(yi<years.length && years[yi]<=y) yi++;
      series.push([y, yi]);
    }
    const maxN = series[series.length-1][1]||1;
    const X = y => { if (y < Y0) return padL + 8; return padL + (y-Y0)/(Y1-Y0)*(W-padL-padR); };
    const Y = n => padT + (1-(n/maxN))*(H-padT-padB);
    const line = series.map(([y,n],i)=>(i?'L':'M')+X(y).toFixed(1)+' '+Y(n).toFixed(1)).join(' ');
    const area = line + ` L${X(Y1)} ${Y(0)} L${X(Y0)} ${Y(0)} Z`;
    svg.appendChild(el('path',{d:area, class:'gr-area'}));
    svg.appendChild(el('path',{d:line, class:'gr-line'}));
    // axes labels
    const ga = el('text',{x:padL, y:H-padB+20, 'text-anchor':'start', class:'gr-lab'});
    ga.textContent='Ancient'; svg.appendChild(ga);
    for(let y=1880;y<=2020;y+=20){
      const t = el('text',{x:X(y), y:H-padB+20, 'text-anchor':'middle', class:'gr-lab'});
      t.textContent=y; svg.appendChild(t);
      svg.appendChild(el('line',{x1:X(y),y1:padT,x2:X(y),y2:H-padB,class:'tl-grid'}));
    }
    [0, Math.round(maxN/2), maxN].forEach(n=>{
      const t = el('text',{x:padL-10, y:Y(n)+4, 'text-anchor':'end', class:'gr-lab'});
      t.textContent=n; svg.appendChild(t);
    });
    // milestone dots
    [[1871,'Katie King'],[1952,'Ashtar'],[1963,'Seth'],[1983,'Bashar'],[1994,'Internet channels'],[2022,'Mari Swaruu']].forEach(([y,name])=>{
      const rec = series.find(s=>s[0]>=y); if(!rec) return;
      svg.appendChild(el('circle',{cx:X(y), cy:Y(rec[1]), r:4, class:'gr-dot'}));
      const t = el('text',{x:X(y), y:Y(rec[1])-10, 'text-anchor':'middle', class:'gr-lab'});
      t.textContent = name; svg.appendChild(t);
    });
  })();
})();

/* ── Mobile nav + filter drawer wiring ───────────────────────── */
(function(){
  var t = document.getElementById('nav-toggle');
  var nav = document.getElementById('site-nav');
  if (t && nav){
    t.addEventListener('click', function(){
      var open = nav.classList.toggle('open');
      t.setAttribute('aria-expanded', open);
      t.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    });
    nav.querySelectorAll('.nav-link').forEach(function(a){
      a.addEventListener('click', function(){ nav.classList.remove('open'); t.setAttribute('aria-expanded','false'); });
    });
    document.addEventListener('keydown', function(e){
      if(e.key==='Escape' && nav.classList.contains('open')){ nav.classList.remove('open'); t.setAttribute('aria-expanded','false'); t.focus(); }
    });
  }
  var ft = document.getElementById('filter-toggle');
  var fp = document.getElementById('filter-panel');
  if (ft && fp){
    ft.addEventListener('click', function(){
      var open = fp.classList.toggle('open');
      ft.setAttribute('aria-expanded', open);
    });
  }
})();

/* ── Activity spotlight toggle ───────────────────────────────── */
(function(){
  var btns = document.querySelectorAll('.act-toggle');
  if (!btns.length) return;
  var mapSection = document.getElementById('map');
  var chronSection = document.getElementById('timeline');
  function setSpot(act, on){
    btns.forEach(function(b){
      if (b.dataset.act === act){ b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }
    });
    [mapSection, chronSection].forEach(function(sec){
      if (!sec) return;
      if (on){ sec.classList.add('spotlight'); sec.dataset.spotAct = act; }
      else { sec.classList.remove('spotlight'); delete sec.dataset.spotAct; }
    });
  }
  btns.forEach(function(b){
    b.addEventListener('click', function(){
      var act = b.dataset.act;
      var nowOn = !b.classList.contains('on');
      // turning one on turns the other off
      setSpot(act === 'month' ? 'year' : 'month', false);
      setSpot(act, nowOn);
    });
  });
})();
