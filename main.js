if (typeof d3 === 'undefined') {
  document.getElementById('info').textContent = 'D3.js could not load. Check your internet connection, then reload this page.';
} else {
// Data
const SECT = [{k:'pcQ',l:'PC Quick'},{k:'coQ',l:'Con. Quick'},{k:'pcC',l:'PC Comp.'},{k:'coC',l:'Con. Comp.'}];
const ROLE = {V:'Vanguard',D:'Duelist',S:'Strategist'};
const BASE = '#7b8794', HI = '#2563eb', DIM = '#d3d8e0';  // gray by default, blue = selected
const heroes = d3.csvParseRows(CSV.trim()).map(r => {
  const n = r.slice(2).map(Number);
  return {id:r[0]+r[1], name:r[0], role:r[1],
    pcQ:{p:n[0],w:n[1]}, coQ:{p:n[2],w:n[3]},
    pcC:{p:n[4],w:n[5],b:n[6]}, coC:{p:n[7],w:n[8],b:n[9]}};
});

// Shared state
const st = {plat:'pc', mode:'Q', brushed:null, role:null, hover:null};
const key = () => st.plat + st.mode;
const sel = d => (!st.brushed || st.brushed.has(d.id)) && (!st.role || d.role === st.role);

const tipEl = d3.select('#tip');
const tip = (e, d) => {
  if (st.hover !== d.id) { st.hover = d.id; draw(); }
  const v = d[key()];
  tipEl.style('opacity',1)
    .html(`<b>${d.name}</b> · ${ROLE[d.role]}<br>${SECT.find(s=>s.k===key()).l}: Pick ${v.p}% · Win ${v.w}%${v.b!=null?` · Ban ${v.b}%`:''}`);
  const box = tipEl.node().getBoundingClientRect();
  tipEl.style('left',Math.max(0,Math.min(e.clientX+14,window.innerWidth-box.width-8))+'px')
    .style('top',Math.max(0,Math.min(e.clientY+14,window.innerHeight-box.height-8))+'px');
};
const untip = () => {
  tipEl.style('opacity',0);
  if (st.hover !== null) { st.hover = null; draw(); }
};
const radius = (d, k) => st.mode === 'C' ? 3+Math.sqrt(d[k].b)*.9 : 5;

// scatterplot
const M = {t:12,r:16,b:40,l:46}, W = 560-M.l-M.r, H = 420-M.t-M.b;
const g = d3.select('#scatter').append('g').attr('transform',`translate(${M.l},${M.t})`);
const x = d3.scaleLinear().range([0,W]), y = d3.scaleLinear().domain([42,60]).range([H,0]);
const gx = g.append('g').attr('transform',`translate(0,${H})`);
g.append('g').call(d3.axisLeft(y).tickFormat(d=>d+'%'));
g.append('line').attr('class','mid').attr('x2',W).attr('y1',y(50)).attr('y2',y(50));
g.append('text').attr('x',W/2).attr('y',H+34).attr('text-anchor','middle').text('Pick rate');
g.append('text').attr('transform','rotate(-90)').attr('x',-H/2).attr('y',-34).attr('text-anchor','middle').text('Win rate');
const brush = d3.brush().extent([[0,0],[W,H]])
  .on('start', untip).on('brush end', e => {
  if (!e.selection) { st.brushed = null; draw(); return; }
  const [[x0,y0],[x1,y1]] = e.selection, k = key();
  st.brushed = new Set(heroes.filter(d => {
    const X = x(d[k].p), Y = y(d[k].w);
    return X>=x0 && X<=x1 && Y>=y0 && Y<=y1;
  }).map(d => d.id));
  draw();
});
const gb = g.append('g').call(brush);
const dots = g.append('g').attr('pointer-events','none')
  .selectAll('circle').data(heroes).join('circle');

// The brush receives mouse input
// Find the nearest visible dot for tooltips
gb.on('mousemove.hover', e => {
  if (e.buttons) { untip(); return; }
  const [px,py] = d3.pointer(e,g.node()), k = key();
  let nearest = null, best = Infinity;
  for (const d of heroes) {
    const distance = Math.hypot(px-x(d[k].p),py-y(d[k].w));
    if (distance <= radius(d,k) && distance < best) {
      nearest = d;
      best = distance;
    }
  }
  if (nearest) tip(e,nearest); else untip();
}).on('mouseleave.hover',untip);

// win rate of each hero
const m2 = {t:14,r:18,b:30,l:42}, W2 = 420-m2.l-m2.r, H2 = 300-m2.t-m2.b;
const g2 = d3.select('#slope').append('g').attr('transform',`translate(${m2.l},${m2.t})`);
const sx = d3.scalePoint().domain(SECT.map(s=>s.k)).range([0,W2]).padding(.3);
const sy = d3.scaleLinear().domain([42,60]).range([H2,0]);
g2.append('g').call(d3.axisLeft(sy).ticks(5).tickFormat(d=>d+'%'));
g2.append('line').attr('class','mid').attr('x2',W2).attr('y1',sy(50)).attr('y2',sy(50));
const lab = g2.append('g').selectAll('text').data(SECT).join('text').attr('class','lbl')
  .attr('x',s=>sx(s.k)).attr('y',H2+20).attr('text-anchor','middle').text(s=>s.l);
const ln = d3.line().x((v,i)=>sx(SECT[i].k)).y(v=>sy(v));
const lines = g2.append('g').selectAll('path').data(heroes).join('path')
  .attr('fill','none').on('mousemove', tip).on('mouseleave', untip);

// avg win rate by role
const m3 = {t:6,r:60,b:22,l:110}, W3 = 420-m3.l-m3.r, H3 = 150-m3.t-m3.b;
const g3 = d3.select('#bars').append('g').attr('transform',`translate(${m3.l},${m3.t})`);
const bx = d3.scaleLinear().domain([40,60]).range([0,W3]);
const by = d3.scaleBand().domain(['V','D','S']).range([0,H3]).padding(.25);
g3.append('g').attr('transform',`translate(0,${H3})`).call(d3.axisBottom(bx).ticks(4).tickFormat(d=>d+'%'));
g3.append('line').attr('class','mid').attr('x1',bx(50)).attr('x2',bx(50)).attr('y2',H3);
const bars = g3.selectAll('g.b').data(['V','D','S']).join('g').attr('class','b').style('cursor','pointer')
  .attr('transform', r=>`translate(0,${by(r)})`)
  .on('click', (e,r) => { st.role = st.role === r ? null : r; draw(); });
bars.append('rect').attr('class','hit').attr('x',-m3.l).attr('width',W3+m3.l+m3.r).attr('height',by.bandwidth()).attr('fill','transparent');
bars.append('rect').attr('class','bar').attr('height',by.bandwidth());
bars.append('text').attr('class','bl').attr('x',-8).attr('y',by.bandwidth()/2).attr('dy','.35em').attr('text-anchor','end');
bars.append('text').attr('class','bv').attr('y',by.bandwidth()/2).attr('dy','.35em');

// One draw function updates all three views from the shared state
function draw() {
  const k = key(), comp = st.mode === 'C', all = !st.brushed && !st.role;
  x.domain([0, d3.max(heroes, d=>d[k].p) * 1.08]);
  gx.call(d3.axisBottom(x).ticks(8).tickFormat(d=>d+'%'));

  // scatter
  dots
    .attr('cx', d=>x(d[k].p)).attr('cy', d=>y(d[k].w))
    .attr('r', d => d.id===st.hover ? Math.max(8,radius(d,k)) : radius(d,k));
  dots.attr('fill', d=>sel(d)?(all?BASE:HI):DIM).attr('fill-opacity', d=>sel(d)?.85:.6)
    .attr('stroke', d=>d.id===st.hover?'#111':'none').attr('stroke-width',2);
  dots.filter(d=>d.id===st.hover).raise();

  // cross-section lines
  lines.attr('d', d=>ln(SECT.map(s=>d[s.k].w)))
    .attr('stroke', d=>d.id===st.hover?'#111':sel(d)?(all?BASE:HI):DIM)
    .attr('stroke-opacity', d=>d.id===st.hover?1:sel(d)?(all?.35:.85):.4)
    .attr('stroke-width', d=>d.id===st.hover?3.5:1.5);
  lines.filter(d=>d.id===st.hover).raise();
  lab.classed('on', s=>s.k===k);

  // role bars
  bars.each(function(r) {
    const hs = heroes.filter(d => d.role===r && (!st.brushed || st.brushed.has(d.id)));
    const m = hs.length ? d3.mean(hs, d=>d[k].w) : 50, s = d3.select(this);
    s.select('.bar').attr('fill', st.role===r?HI:BASE).attr('x', Math.min(bx(50),bx(m))).attr('width', Math.abs(bx(m)-bx(50)));
    s.select('.bl').text(`${ROLE[r]} (${hs.length})`);
    s.select('.bv').attr('x', bx(Math.max(m,50))+6).text(hs.length ? m.toFixed(1)+'%' : '—');
    s.attr('opacity', !st.role || st.role===r ? 1 : .35);
  });

  // text + controls
  const picked = heroes.filter(sel);
  d3.select('#info').text(all ? `All ${heroes.length} heroes shown.`
    : `${picked.length} selected${picked.length && picked.length<=10 ? ': '+picked.map(d=>d.name).join(', ') : ''}`);
  d3.select('#note').text(comp ? 'Dot size shows ban rate (tracked in Competitive only).' : 'Switch to Competitive to see ban rates as dot size.');
  d3.selectAll('[data-plat]').classed('on', function(){ return this.dataset.plat===st.plat; });
  d3.selectAll('[data-mode]').classed('on', function(){ return this.dataset.mode===st.mode; });
}

// ---- Controls ----
function sync() { untip(); st.brushed = null; gb.call(brush.move, null); draw(); }
d3.selectAll('[data-plat]').on('click', function(){ st.plat = this.dataset.plat; sync(); });
d3.selectAll('[data-mode]').on('click', function(){ st.mode = this.dataset.mode; sync(); });
d3.select('#reset').on('click', () => { st.role = null; sync(); });
draw();

}
