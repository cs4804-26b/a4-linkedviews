import * as d3 from "https://cdn.jsdelivr.net/npm/d3@7/+esm";

/** Map from residue names to their angles. @type {Map<string, number[]} */
let data;

const loadData = _ => {};

const heatMap = (values) => {
  const width = 720, height = 720, margin = 50;
  const svg = d3.create("svg")
    .attr("width", width)
    .attr("height", height)
    .attr("viewbox", [0, 0, width, height]);

  const data = new Array(72);
  for (let i = 0; i < data.length; ++i)
    data[i] = new Array(72).fill(0);
  for (const value of values)
    data[Math.floor(value.a0 / 5)][Math.floor(value.a1 / 5)] += 1;
  console.log(data)

  const xScale = d3.scaleBand(new Array(72).keys(), [margin, width - margin]);
  const yScale = d3.scaleBand(new Array(72).keys(), [height - margin, margin]);
  const color = d3.scaleSequential(d3.interpolateInferno).domain([d3.max(data, e => d3.max(e)), 0]);
  const map = svg.append("g");
  for (let x = 0; x < 72; ++x) {
    for (let y = 0; y < 72; ++y) {
      const value = data[x][y];
      if (value > 0) {
        map.append("rect")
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

const linePlot = (values, xScale, yScale) => {
  // this resolution is 1/4 of 1920x1080 (half in each dimension)
  const width = 960, height = 540, margin = 50;
  const svg = d3.create("svg")
    .attr("width", width)
    .attr("height", height)
    .attr("viewbox", [0, 0, width, height]);
  xScale.range([margin, width - margin]);
  yScale.range([height - margin, margin]);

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

window.addEventListener("load", _ => {
  data = loadData();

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
