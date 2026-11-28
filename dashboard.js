/* Practitioner Directory — dashboard logic */
(function () {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  const S = DASH.stats, DIR = DASH.directory;
  const CAT_COLORS = {
    et: 'oklch(80% 0.10 290)', collective: 'oklch(78% 0.09 200)', master: 'oklch(76% 0.11 75)',
    deity: 'oklch(82% 0.12 95)', archangel: 'oklch(82% 0.09 320)', spirit: 'oklch(76% 0.08 150)',
    nature: 'oklch(72% 0.10 130)', medium: 'oklch(78% 0.10 40)'
  };
  const CAT_NAME = { et:'ET / Galactic', collective:'Collective', master:'Ascended Master', deity:'God / Deity',
    archangel:'Archangel', spirit:'Spirit Guide', nature:'Nature', medium:'Medium' };
  const GLYPHS = { et:'circle', collective:'hex', master:'triangle', deity:'star', archangel:'diamond',
    spirit:'dotring', nature:'square', medium:'cross' };
  function esc(s){ return String(s).replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
  function el(t,a){ const n=document.createElementNS(NS,t); for(const k in a) n.setAttribute(k,a[k]); return n; }
  function glyph(shape,color){
    const f = ` fill="${color}"`;
    switch(shape){
      case 'circle': return `<circle cx="9" cy="9" r="6"${f}/>`;
      case 'dotring': return `<circle cx="9" cy="9" r="6" fill="none" stroke="${color}" stroke-width="1.6"/><circle cx="9" cy="9" r="1.8"${f}/>`;
      case 'triangle': return `<path d="M9 2 L15 14 L3 14 Z"${f}/>`;
      case 'square': return `<rect x="3.5" y="3.5" width="11" height="11"${f}/>`;
      case 'diamond': return `<path d="M9 2 L15 9 L9 16 L3 9 Z"${f}/>`;
      case 'cross': return `<path d="M7.2 2 H10.8 V7.2 H16 V10.8 H10.8 V16 H7.2 V10.8 H2 V7.2 H7.2 Z"${f}/>`;
      case 'star': return `<path d="M9 1 L10.8 6.5 L16 6.6 L11.6 9.8 L13.2 16 L9 12.4 L4.8 16 L6.4 9.8 L2 6.6 L7.2 6.5 Z"${f}/>`;
      case 'hex': return `<path d="M15 9 L12 14.2 L6 14.2 L3 9 L6 3.8 L12 3.8 Z"${f}/>`;
      default: return `<circle cx="9" cy="9" r="6"${f}/>`;
    }
  }

  const tiles = [
    [S.total, 'voices catalogued', ''],
    [S.active, 'active now', 'accent'],
    [S.on_youtube, 'on YouTube', ''],
    [S.has_services, 'offer services', ''],
    [S.has_website, 'have a website', ''],
    [S.prime, 'reachable directory', 'accent'],
  ];
  const sg = document.getElementById('stat-grid');
  tiles.forEach(([n, l, cls]) => {
    const d = document.createElement('div');
    d.className = 'stat-cell';
    d.innerHTML = `<div class="n ${cls}" data-count="${n}">0</div><div class="l">${l}</div>`;
    sg.appendChild(d);
  });
  document.querySelectorAll('#stat-grid [data-count]').forEach((el) => {
    const target = +el.dataset.count, t0 = performance.now(), dur = 1300;
    (function step(now){ const p = Math.min((now-t0)/dur,1);
      el.textContent = Math.round(target*(1-Math.pow(1-p,3)));
      if (p<1) requestAnimationFrame(step); })(t0);
  });

  (function funnel(){
    const svg = document.getElementById('funnel');
    const W=640, H=320, padL=10, padT=20, rowH=52, gap=14;
    const stages = [
      ['All catalogued', S.total],
      ['Active now', S.active],
      ['On YouTube', S.on_youtube],
      ['Offer services', S.has_services],
      ['Reachable directory', S.prime],
    ];
    const max = stages[0][1];
    const x0 = padL + 210, fullW = W - x0 - 60;
    stages.forEach(([label, n], i) => {
      const y = padT + i*(rowH+gap);
      const w = Math.max((n/max)*fullW, 4);
      const t = n/max;
      const lab = el('text',{x:padL, y:y+rowH/2+4, class:'funnel-lab'});
      lab.setAttribute('style','font-family:var(--mono);font-size:11px;fill:var(--fg)');
      lab.textContent = label; svg.appendChild(lab);
      const bar = el('rect',{x:x0, y, width:w, height:rowH,
        fill:`oklch(${88 - t*40}% ${(0.03+t*0.13).toFixed(3)} 80)`});
      const tt = el('title'); tt.textContent = `${label}: ${n}`; bar.appendChild(tt);
      svg.appendChild(bar);
      const cnt = el('text',{x:x0+w+10, y:y+rowH/2+4});
      cnt.setAttribute('style','font-family:var(--mono);font-size:12px;fill:var(--p-gold-1)');
      cnt.textContent = n; svg.appendChild(cnt);
    });
  })();

  (function bycat(){
    const svg = document.getElementById('bycat');
    const W=640, H=320, padL=170, padT=20, padB=16;
    const counts = {};
    DIR.forEach(e => counts[e.cat] = (counts[e.cat]||0)+1);
    const rows = CATEGORIES.map(c => ({ key:c.key, name:CAT_NAME[c.key], n: counts[c.key]||0 }))
                           .filter(r=>r.n>0).sort((a,b)=>b.n-a.n);
    const max = rows[0].n;
    const rowH = (H-padT-padB)/rows.length;
    rows.forEach((r,i)=>{
      const y = padT + i*rowH;
      const w = Math.max((r.n/max)*(W-padL-60), 3);
      const lab = el('text',{x:padL-14, y:y+rowH/2+4, 'text-anchor':'end'});
      lab.setAttribute('style','font-family:var(--mono);font-size:11px;fill:var(--fg)');
      lab.textContent = r.name; svg.appendChild(lab);
      const bar = el('rect',{x:padL, y:y+rowH*0.16, width:w, height:rowH*0.68, fill:CAT_COLORS[r.key]});
      const tt = el('title'); tt.textContent = `${r.name}: ${r.n} practitioners`; bar.appendChild(tt);
      svg.appendChild(bar);
      const cn = el('text',{x:padL+w+10, y:y+rowH/2+4});
      cn.setAttribute('style','font-family:var(--mono);font-size:12px;fill:var(--p-gold-1)');
      cn.textContent = r.n; svg.appendChild(cn);
    });
  })();

  const grid = document.getElementById('dir-grid');
  const countEl = document.getElementById('dir-count');
  const searchEl = document.getElementById('dir-search');

  function card(e){
    const c = document.createElement('div'); c.className='dir-card';
    const tags = [];
    if (e.website) tags.push('<span class="dir-tag web">Website</span>');
    if (e.services) tags.push('<span class="dir-tag svc">Services</span>');
    c.innerHTML = `
      <div class="dir-top">
        <h3 class="dir-name"><a href="${esc(e.url)}" target="_blank" rel="noopener">${esc(e.entity)}</a></h3>
        <svg class="dir-glyph" viewBox="0 0 18 18" aria-hidden="true">${glyph(GLYPHS[e.cat], CAT_COLORS[e.cat])}</svg>
      </div>
      <div class="dir-medium">${esc(e.channelers)} · ${esc(CAT_NAME[e.cat])}</div>
      <div class="dir-tags">${tags.join('')}</div>`;
    return c;
  }
  function render(list){
    grid.replaceChildren(...list.map(card));
    countEl.textContent = `Showing ${list.length} of ${DIR.length} practitioners`;
  }
  render(DIR);
  searchEl.addEventListener('input', () => {
    const q = searchEl.value.trim().toLowerCase();
    render(q ? DIR.filter(e => (e.entity+' '+e.channelers).toLowerCase().includes(q)) : DIR);
  });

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
  }
})();
