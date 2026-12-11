import * as d3 from "https://cdn.jsdelivr.net/npm/d3@7/+esm";

/** Map from residue names to their angles. @type {Map<string, number[]} */
let data = new Map();

let aminoAcid = "ile";
let columnA = 0;
let columnB = 1;

const loadAA = async aa => {
  if (data.has(aa))
    return data.get(aa);
  const text = await d3.text("angles/" + aa + ".csv");
  const csv = d3.csvParseRows(text);
  const values = new Array(csv[0].length - 4);
  for (let c = 0; c < values.length; ++c)
    values[c] = new Array(csv.length);
  for (let c = 0; c < values.length; ++c)
    for (let r = 0; r < values[0].length; ++r)
      values[c][r] = +csv[r][c + 4];
  data.set(aa, values);
  return values;
};

const setActiveColumn = column => {
  columnB = columnA;
  columnA = column;
  render();
};

const heatMap = _ => {
  if (!data.has(aminoAcid)) {
    console.error("No amino acid set!", aminoAcid);
    return;
  }
  if (data.get(aminoAcid).length <= columnA) {
    console.error("Primary column isn't in the dataset!", aminoAcid, columnA)
    return;
  }
  // this one we expect to happen so we don't complain
  if (data.get(aminoAcid).length <= columnB)
    return;

  // this resolution is about the same area as the other charts but square
  const width = 720, height = 720, margin = 50;
  const svg = d3.create("svg")
    .attr("xmlns", "http://www.w3.org/2000/svg")
    .attr("width", width)
    .attr("height", height)
    .attr("viewBox", [0, 0, width, height])
    .attr("id", "heatmap");

  const angles = data.get(aminoAcid);
  const map = new Array(72);
  for (let i = 0; i < map.length; ++i)
    map[i] = new Array(72).fill(0);
  for (let i = 0; i < angles[0].length; ++i)
    map[Math.floor(angles[columnA][i] / 5)][Math.floor(angles[columnB][i] / 5)] += 1;

  const xScale = d3.scaleBand(new Array(72).keys(), [width - margin, margin]);
  const yScale = d3.scaleBand(new Array(72).keys(), [margin, height - margin]);
  const color = d3.scaleSequential(d3.interpolateInferno).domain([d3.max(map, e => d3.max(e)), 0]);
  const mapGroup = svg.append("g");
  for (let x = 0; x < 72; ++x) {
    for (let y = 0; y < 72; ++y) {
      const value = map[x][y];
      if (value > 0) {
        mapGroup.append("rect")
          .attr("fill", color(value))
          .attr("x", xScale(x))
          .attr("y", yScale(y))
          .attr("width", xScale.bandwidth() + .5)
          .attr("height", yScale.bandwidth() + .5);
      }
    }
  }

  // the button to swap the angles being shown
  const rotate = svg.append("g")
    .on("click", _ => setActiveColumn(columnB));
  rotate.append("rect")
    .attr("fill", "lightgray")
    .attr("x", 10)
    .attr("y", height - 40)
    .attr("width", 30)
    .attr("height", 30)
    .attr("rx", 8).attr("ry", 8);
  rotate.append("path")
    .attr("d", "M 3 9 L 9 3 L 15 9 H 12 A 7 7 0 0 0 21 18 V 15 L 27 21 L 21 27 V 24 A 12 12 0 0 1 6 9 Z")
    .attr("fill", "#222")
    .attr("transform", `translate(${10}, ${height - 40})`);

  svg.append("text")
    .attr("transform", `translate(${width / 2}, ${height - 10})`)
    .text("Χ" + (columnA + 1));
  svg.append("text")
    .attr("transform", `translate(10, ${height / 2}) rotate(-90)`)
    .text("Χ" + (columnB + 1));

  const xVis = d3.scaleLinear([0, 360], [margin, width - margin]);
  svg.append("g")
    .attr("transform", `translate(0, ${height - margin})`)
    .call(d3.axisBottom(xVis));
  const yVis = d3.scaleLinear([0, 360], [height - margin, margin]);
  svg.append("g")
    .attr("transform", `translate(${margin}, 0)`)
    .call(d3.axisLeft(yVis));

  return svg;
};

const linePlot = _ => {
  if (!data.has(aminoAcid)) {
    console.error("No amino acid set!", aminoAcid);
    return;
  }
  if (data.get(aminoAcid).length <= columnA) {
    console.error("Primary column isn't in the dataset!", aminoAcid, columnA)
    return;
  }

  // this resolution is 1/4 of 1920x1080 (half in each dimension)
  const width = 960, height = 540, margin = 50;
  const svg = d3.create("svg")
    .attr("xmlns", "http://www.w3.org/2000/svg")
    .attr("width", width)
    .attr("height", height)
    .attr("viewBox", [0, 0, width, height])
    .attr("id", "lineplot");

  const dataCol = data.get(aminoAcid)[columnA];
  const bin = d3.bin().domain([0, 360]).thresholds(72);

  const bins = bin(dataCol);
  const values = new Array(bins.length);
  for (let i = 0; i < values.length; ++i) {
    values[i] = {
      count: bins[i].length,
      angle: i * 5,
    };
  }

  const xScale = d3.scaleLinear([0, 360], [margin, width - margin])
  const yScale = d3.scaleLinear([0, d3.max(values, d => d.count)], [height - margin, margin]);

  const line = d3.line()
    .x(d => xScale(d.angle))
    .y(d => yScale(d.count));

  svg.append("text")
    .attr("transform", `translate(${width / 2}, ${height - 10})`)
    .text("Χ" + (columnA + 1));

  svg.append("path")
    .attr("fill", "none")
    .attr("stroke", "black")
    .attr("stroke-width", 1.5)
    .attr("d", line(values));
  svg.append("g")
    .attr("transform", `translate(0, ${height - margin})`)
    .call(d3.axisBottom(xScale));
  svg.append("g")
    .attr("transform", `translate(${margin}, 0)`)
    .call(d3.axisLeft(yScale));

  return svg;
};

const violinPlots = _ => {
  if (!data.has(aminoAcid)) {
    console.error("No amino acid set!", aminoAcid);
    return;
  }

  // this resolution is 1/4 of 1920x1080 (half in each dimension)
  const width = 960, height = 540, margin = 50;
  const svg = d3.create("svg")
    .attr("xmlns", "http://www.w3.org/2000/svg")
    .attr("width", width)
    .attr("height", height)
    .attr("viewBox", [0, 0, width, height])
    .attr("id", "violins");

  const angles = data.get(aminoAcid);
  const xScale = d3.scaleBand([...angles.keys()], [margin, width - margin]).padding(0.2);
  const yScale = d3.scaleLinear([0, 360], [height - margin, margin]);

  for (let x = 0; x < angles.length; ++x) {
    const angle = angles[x];
    const bin = d3.bin().domain([0, 360]).thresholds(72);
    const bins = bin(angle);
    const values = new Array(bins.length);
    for (let i = 0; i < values.length; ++i) {
      values[i] = {
        count: bins[i].length,
        angle: i * 5,
      };
    }
    const hScale = d3.scaleLinear()
      .domain([d3.max(values, d => d.count), -d3.max(values, d => d.count)])
      .range([xScale(x), xScale(x) + xScale.bandwidth()]);
    const left = d3.area()
      .x0(hScale(0) + 0.5)
      .x1(d => hScale(d.count))
      .y(d => yScale(d.angle));
    const right = d3.area()
      .x0(hScale(0) - 0.5)
      .x1(d => hScale(-d.count))
      .y(d => yScale(d.angle));
    const violin = svg.append("g")
      .attr("cursor", "pointer")
      .on("click", _ => setActiveColumn(x));
    // the transparent rect is for the sake of the event listener
    violin.append("rect")
      .attr("fill", "transparent")
      .attr("x", xScale(x))
      .attr("y", margin)
      .attr("width", xScale.bandwidth())
      .attr("height", height - 2 * margin);
    violin.append("path").attr("d", left(values)).attr("fill", "lightblue");
    violin.append("path").attr("d", right(values)).attr("fill", "lightblue");
  }

  svg.append("g")
    .attr("transform", `translate(0, ${height - margin})`)
    .call(d3.axisBottom(xScale).tickFormat(t => "Χ" + t));
  svg.append("g")
    .attr("transform", `translate(${margin}, 0)`)
    .call(d3.axisLeft(yScale));

  return svg;
};

const render = _ => {
  const h = heatMap();
  if (h) document.getElementById("heatmap").replaceWith(h.node());
  const l = linePlot();
  if (l) document.getElementById("lineplot").replaceWith(l.node());
  const v = violinPlots();
  if (v) document.getElementById("violins").replaceWith(v.node());
};

window.addEventListener("load", async _ => {
  const select = document.getElementById("aaselect");
  select.selectedIndex = 8
  select.addEventListener("change", async _ => {
    await loadAA(select.value);
    aminoAcid = select.value;
    columnA = 0;
    columnB = 1;
    const angles = data.get(aminoAcid);
    if (angles.length === 1)
      columnB = 0
    render();
  });
  await loadAA("ile");
  render();
  document.getElementById("download-heatmap").addEventListener("click", _ => {
    const a = document.createElement("a");
    a.href = "data:image/svg," + encodeURIComponent(document.getElementById("heatmap").outerHTML);
    a.download = "" + aminoAcid + "-x" + columnA + "-x" + columnB + "-heatmap.svg";
    a.click();
  });
  document.getElementById("download-lineplot").addEventListener("click", _ => {
    const a = document.createElement("a");
    a.href = "data:image/svg," + encodeURIComponent(document.getElementById("lineplot").outerHTML);
    a.download = "" + aminoAcid + "-x" + columnA + "-angles.svg";
    a.click();
  });
  document.getElementById("download-violins").addEventListener("click", _ => {
    const a = document.createElement("a");
    a.href = "data:image/svg," + encodeURIComponent(document.getElementById("violins").outerHTML);
    a.download = "" + aminoAcid + "-violins.svg";
    a.click();
  });
});
