const parseDate = d3.timeParse("%Y-%m-%d");
const pct = d3.format(".1%");

const filters = { court: null, dist: null, time: null };
let all = [];
let shots = [];

d3.json("data/shots.json").then(raw => {
  raw.forEach(d => { d.date = parseDate(d.date); d.dist = Math.min(+d.dist, 35); });
  all = raw;

  const players = d3.groupSort(raw, v => -v.length, d => d.player);
  d3.select("#player")
    .selectAll("option").data(players).join("option")
    .attr("value", d => d).text(d => d);

  d3.select("#player").on("change", e => setPlayer(e.target.value));
  d3.select("#reset").on("click", clearBrushes);

  initCourt();
  initHist();
  initTimeline();
  setPlayer(players[0]);
});

function setPlayer(name) {
  shots = all.filter(d => d.player === name);
  rescale();
  clearBrushes();
  update();
}

const tests = {
  court: d => {
    const [[x0, y0], [x1, y1]] = filters.court;
    return d.x >= x0 && d.x <= x1 && d.y >= y0 && d.y <= y1;
  },
  dist: d => d.dist >= filters.dist[0] && d.dist < filters.dist[1],
  time: d => d.date >= filters.time[0] && d.date <= filters.time[1],
};

function passes(d, skip) {
  for (const key in filters) {
    if (key !== skip && filters[key] && !tests[key](d)) return false;
  }
  return true;
}

function update() {
  updateCourt();
  updateHist();
  updateTimeline();
  updateStats();
}

function updateStats() {
  const sel = shots.filter(d => passes(d, null));
  const n = sel.length;
  const made = d3.sum(sel, d => d.made);
  const threes = sel.filter(d => d.three);
  const made3 = d3.sum(threes, d => d.made);
  const items = [
    [n.toLocaleString(), "shots selected"],
    [n ? pct(made / n) : "–", "FG%"],
    [n ? pct((made + 0.5 * made3) / n) : "–", "eFG%"],
    [n ? pct(threes.length / n) : "–", "of shots were threes"],
  ];
  d3.select("#stats").selectAll(".stat").data(items).join("div")
    .attr("class", "stat")
    .html(d => `<b>${d[0]}</b><span>${d[1]}</span>`);
}

const C = { w: 500, h: 470 };
const cx = d3.scaleLinear([-25, 25], [0, C.w]);
const cy = d3.scaleLinear([-5.25, 41.75], [C.h, 0]);
const ft = cx(1) - cx(0);
let courtDots, courtBrushG, courtBrush;

function initCourt() {
  const svg = d3.select("#court").attr("width", C.w).attr("height", C.h);
  drawCourtLines(svg.append("g"));
  courtDots = svg.append("g");

  courtBrush = d3.brush()
    .extent([[0, 0], [C.w, C.h]])
    .on("start brush end", ({ selection }) => {
      filters.court = selection && [
        [cx.invert(selection[0][0]), cy.invert(selection[1][1])],
        [cx.invert(selection[1][0]), cy.invert(selection[0][1])],
      ];
      update();
    });
  courtBrushG = svg.append("g").call(courtBrush);
}

function updateCourt() {
  const data = shots.filter(d => passes(d, "court"));
  courtDots.selectAll("circle")
    .data(data)
    .join("circle")
    .attr("cx", d => cx(d.x))
    .attr("cy", d => cy(d.y))
    .attr("r", 3.2)
    .attr("class", d => `shot ${d.made ? "made" : "miss"} ${filters.court && !tests.court(d) ? "off" : ""}`);
}

function drawCourtLines(g) {
  const line = d3.line().x(p => cx(p[0])).y(p => cy(p[1]));
  const arc = (r, a0, a1, y0 = 0) =>
    d3.range(a0, a1 + 0.001, (a1 - a0) / 60).map(a => [r * Math.cos(a), y0 + r * Math.sin(a)]);
  const rect = (x0, y0, x1, y1) => [[x0, y0], [x0, y1], [x1, y1], [x1, y0], [x0, y0]];
  const corner = Math.sqrt(23.75 ** 2 - 22 ** 2);
  const a3 = Math.atan2(corner, 22);

  const paths = [
    rect(-25, -5.25, 25, 41.75),
    rect(-8, -5.25, 8, 13.75),
    [[-3, -1.25], [3, -1.25]],
    arc(6, 0, Math.PI, 13.75),
    arc(4, 0, Math.PI),
    arc(6, Math.PI, 2 * Math.PI, 41.75),
    [[22, -5.25], ...arc(23.75, a3, Math.PI - a3), [-22, -5.25]],
  ];
  g.selectAll("path").data(paths).join("path").attr("class", "court-line").attr("d", line);
  g.append("circle").attr("class", "court-line")
    .attr("cx", cx(0)).attr("cy", cy(0)).attr("r", 0.75 * ft);
}

const H = { w: 520, h: 200, m: { t: 10, r: 10, b: 34, l: 40 } };
const hx = d3.scaleLinear([0, 36], [H.m.l, H.w - H.m.r]);
const hy = d3.scaleLinear().range([H.h - H.m.b, H.m.t]);
const binDist = d3.bin().value(d => d.dist).domain(hx.domain()).thresholds(d3.range(0, 37, 1));
let hG, hYAxis, hBrush, hBrushG;

function initHist() {
  const svg = d3.select("#hist").attr("width", H.w).attr("height", H.h);
  hG = svg.append("g");
  svg.append("g").attr("class", "axis").attr("transform", `translate(0,${H.h - H.m.b})`)
    .call(d3.axisBottom(hx).ticks(12));
  svg.append("text").attr("class", "axis-label").attr("x", H.w - H.m.r).attr("y", H.h - 2)
    .attr("text-anchor", "end").text("distance from hoop (ft, 35 = 35+)");
  hYAxis = svg.append("g").attr("class", "axis").attr("transform", `translate(${H.m.l},0)`);

  hBrush = d3.brushX()
    .extent([[H.m.l, H.m.t], [H.w - H.m.r, H.h - H.m.b]])
    .on("start brush end", ({ selection }) => {
      filters.dist = selection && selection.map(hx.invert);
      update();
    });
  hBrushG = svg.append("g").call(hBrush);
}

function updateHist() {
  const att = binDist(shots.filter(d => passes(d, "dist")));
  const rows = att.map(b => ({ x0: b.x0, x1: b.x1, att: b.length, made: d3.sum(b, d => d.made) }));
  const inRange = r => !filters.dist || (r.x1 > filters.dist[0] && r.x0 < filters.dist[1]);
  const w = r => Math.max(0, hx(r.x1) - hx(r.x0) - 1);

  hG.selectAll(".bar-att").data(rows).join("rect")
    .attr("class", r => `bar-att ${inRange(r) ? "" : "off"}`)
    .attr("x", r => hx(r.x0)).attr("width", w)
    .attr("y", r => hy(r.att)).attr("height", r => hy(0) - hy(r.att));
  hG.selectAll(".bar-made").data(rows).join("rect")
    .attr("class", r => `bar-made ${inRange(r) ? "" : "off"}`)
    .attr("x", r => hx(r.x0)).attr("width", w)
    .attr("y", r => hy(r.made)).attr("height", r => hy(0) - hy(r.made));
}

const T = { w: 520, h: 210, m: { t: 10, r: 44, b: 30, l: 40 } };
const tx = d3.scaleTime().range([T.m.l, T.w - T.m.r]);
const ty = d3.scaleLinear().range([T.h - T.m.b, T.m.t]);
const tyPct = d3.scaleLinear([0, 1], [T.h - T.m.b, T.m.t]);
let tG, tLine, tXAxis, tYAxis, tBrush, tBrushG, binWeek;

function initTimeline() {
  const svg = d3.select("#timeline").attr("width", T.w).attr("height", T.h);
  tG = svg.append("g");
  tLine = svg.append("path").attr("class", "fg-line");
  tXAxis = svg.append("g").attr("class", "axis").attr("transform", `translate(0,${T.h - T.m.b})`);
  tYAxis = svg.append("g").attr("class", "axis").attr("transform", `translate(${T.m.l},0)`);
  svg.append("g").attr("class", "axis").attr("transform", `translate(${T.w - T.m.r},0)`)
    .call(d3.axisRight(tyPct).ticks(5, "%"));

  tBrush = d3.brushX()
    .extent([[T.m.l, T.m.t], [T.w - T.m.r, T.h - T.m.b]])
    .on("start brush end", ({ selection }) => {
      filters.time = selection && selection.map(tx.invert);
      update();
    });
  tBrushG = svg.append("g").call(tBrush);
}

function updateTimeline() {
  const weeks = binWeek(shots.filter(d => passes(d, "time")));
  const rows = weeks.map(b => ({ x0: b.x0, x1: b.x1, att: b.length, made: d3.sum(b, d => d.made) }));
  const inRange = r => !filters.time || (r.x1 > filters.time[0] && r.x0 < filters.time[1]);

  tG.selectAll("rect").data(rows).join("rect")
    .attr("class", r => `bar-att ${inRange(r) ? "" : "off"}`)
    .attr("x", r => tx(r.x0) + 1).attr("width", r => Math.max(0, tx(r.x1) - tx(r.x0) - 2))
    .attr("y", r => ty(r.att)).attr("height", r => ty(0) - ty(r.att));

  const line = d3.line()
    .defined(r => r.att >= 5)
    .x(r => tx(new Date((+r.x0 + +r.x1) / 2)))
    .y(r => tyPct(r.made / r.att));
  tLine.attr("d", line(rows));
}

function rescale() {
  hy.domain([0, d3.max(binDist(shots), b => b.length)]).nice();
  hYAxis.call(d3.axisLeft(hy).ticks(5));

  const [d0, d1] = d3.extent(all, d => d.date);
  tx.domain([d3.timeWeek.floor(d0), d3.timeWeek.offset(d3.timeWeek.floor(d1), 1)]);
  binWeek = d3.bin().value(d => d.date).domain(tx.domain()).thresholds(d3.timeWeek.range(...tx.domain()));
  ty.domain([0, d3.max(binWeek(shots), b => b.length)]).nice();
  tXAxis.call(d3.axisBottom(tx).ticks(d3.timeMonth).tickFormat(d3.timeFormat("%b")));
  tYAxis.call(d3.axisLeft(ty).ticks(5));
}

function clearBrushes() {
  courtBrushG.call(courtBrush.move, null);
  hBrushG.call(hBrush.move, null);
  tBrushG.call(tBrush.move, null);
}