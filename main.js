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

const heatMap = _ => {
  if (!data.has(aminoAcid)) {
    console.error("No amino acid set!", aminoAcid);
    return;
  }
  if (!data.get(aminoAcid).length > columnA) {
    console.error("Primary column isn't in the dataset!", aminoAcid, columnA)
    return;
  }
  // this one we expect to happen so we don't complain
  if (!data.get(aminoAcid).length > columnB)
    return;

  // this resolution is about the same area as the other charts but square
  const width = 720, height = 720, margin = 50;
  const svg = d3.create("svg")
    .attr("width", width)
    .attr("height", height)
    .attr("viewbox", [0, 0, width, height]);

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
          .attr("width", xScale.bandwidth())
          .attr("height", yScale.bandwidth());
      }
    }
  }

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
  if (!data.get(aminoAcid).length > columnA) {
    console.error("Primary column isn't in the dataset!", aminoAcid, columnA)
    return;
  }

  // this resolution is 1/4 of 1920x1080 (half in each dimension)
  const width = 960, height = 540, margin = 50;
  const svg = d3.create("svg")
    .attr("width", width)
    .attr("height", height)
    .attr("viewbox", [0, 0, width, height]);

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

const boxPlots = (values, yScale) => {
  // this resolution is 1/4 of 1920x1080 (half in each dimension)
  const width = 960, height = 540, margin = 50;
  const svg = d3.create("svg")
    .attr("width", width)
    .attr("height", height)
    .attr("viewbox", [0, 0, width, height]);
  const xScale = d3.scaleBand([0, 1, 2], [margin, width - margin]).padding(0.5);
  yScale.range([height - margin, margin]);

  for (let i = 0; i < values.length; ++i) {
    const dist = values[i]
    const q05 = d3.quantile(dist, 0.05),
      q25 = d3.quantile(dist, 0.25),
      q50 = d3.quantile(dist, 0.50),
      q75 = d3.quantile(dist, 0.75),
      q95 = d3.quantile(dist, 0.95);
    const g = svg.append("g")
    // box
    g.append("rect")
      .attr("fill", "lightblue")
      .attr("width", xScale.bandwidth())
      .attr("height", yScale(q25) - yScale(q75))
      .attr("x", xScale(i))
      .attr("y", yScale(q75));
    // median
    g.append("line")
      .attr("stroke", "black")
      .attr("x1", xScale(i))
      .attr("y1", yScale(q50))
      .attr("x2", xScale(i) + xScale.bandwidth())
      .attr("y2", yScale(q50));
    // top
    g.append("line")
      .attr("stroke", "black")
      .attr("x1", xScale(i) + xScale.bandwidth() / 2)
      .attr("y1", yScale(q95))
      .attr("x2", xScale(i) + xScale.bandwidth() / 2)
      .attr("y2", yScale(q75))
    // bottom
    g.append("line")
      .attr("stroke", "black")
      .attr("x1", xScale(i) + xScale.bandwidth() / 2)
      .attr("y1", yScale(q05))
      .attr("x2", xScale(i) + xScale.bandwidth() / 2)
      .attr("y2", yScale(q25))
  }

  svg.append("g")
    .attr("transform", `translate(0, ${height - margin})`)
    .call(d3.axisBottom(xScale));
  svg.append("g")
    .attr("transform", `translate(${margin}, 0)`)
    .call(d3.axisLeft(yScale));

  return svg;
};

window.addEventListener("load", async _ => {
  await loadAA("ile");

  {
    const dummyHeat = new Array(10000);
    for (let i = 0; i < dummyHeat.length; ++i) {
      dummyHeat[i] = {
        a0: 360 * Math.random() ** .5,
        a1: 360 * Math.random() ** .5,
      }
    }

    document.body.appendChild(heatMap(dummyHeat).node())
  }

  {
    const dummyBox = [
      new Array(100),
      new Array(100),
      new Array(100),
    ];
    for (let i = 0; i < dummyBox.length; ++i)
      for (let j = 0; j < dummyBox[0].length; ++j)
        dummyBox[i][j] = Math.random() ** (i / 2 + .5) * 180;

    const dy = d3.scaleLinear().domain([0, 180]);
    document.body.appendChild(boxPlots(dummyBox, dy).node());
  }

  {
    const dummyLine = new Array(72);
    for (let i = 0; i < 72; ++i)
      dummyLine[i] = { count: Math.floor(Math.random() * 1234), angle: i * 5 };

    const dx = d3.scaleLinear().domain([0, 360]);
    const dy = d3.scaleLinear().domain([0, d3.max(dummyLine, d => d.count)]);
    document.body.appendChild(linePlot(dummyLine, dx, dy).node());
  }
});
