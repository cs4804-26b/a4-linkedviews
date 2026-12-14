d3.csv("data/data.csv", (d, i) => ({
  id: i,
  track_name: d.track_name,
  artists: (d.artists || "").replace(/;/g, ", "),
  track_genre: d.track_genre,
  tempo: +d.tempo,
  valence: +d.valence,
  energy: +d.energy,
  popularity: +d.popularity
})).then(data => {
  
    // Filter out any rows with missing or invalid values for tempo, valence, or track_genre
  data = data.filter(d => !isNaN(d.tempo) && !isNaN(d.valence) && d.track_genre);

  const genres = Array.from(new Set(data.map(d => d.track_genre))).sort();
  const colorScale = d3.scaleOrdinal()
    .domain(genres)
    .range(d3.schemeTableau10);

  let activeBrushSource = null;
  let selectedIds = new Set(data.map(d => d.id));
  const tooltip = d3.select("#tooltip");

  d3.select("#stat-total").text(data.length);
  
  // VIEW 1: Scatterplot (Tempo vs. Valence)
  // ==========================================
  const sMargin = { top: 20, right: 24, bottom: 46, left: 48 };
  const sSvg = d3.select("#scatter-svg");
  const sWidth = +sSvg.attr("width") - sMargin.left - sMargin.right;
  const sHeight = +sSvg.attr("height") - sMargin.top - sMargin.bottom;
  const sG = sSvg.append("g").attr("transform", `translate(${sMargin.left},${sMargin.top})`);

  const tempoExtent = d3.extent(data, d => d.tempo);
  const xScatter = d3.scaleLinear().domain([Math.max(0, tempoExtent[0] - 10), tempoExtent[1] + 10]).range([0, sWidth]);
  const yScatter = d3.scaleLinear().domain([0, 1.02]).range([sHeight, 0]);

  sG.append("g").attr("class", "grid").call(d3.axisLeft(yScatter).tickSize(-sWidth).tickFormat(""));
  sG.append("g").attr("class", "axis").attr("transform", `translate(0,${sHeight})`).call(d3.axisBottom(xScatter));
  sG.append("g").attr("class", "axis").call(d3.axisLeft(yScatter));

  sG.append("text")
    .attr("x", sWidth / 2)
    .attr("y", sHeight + 36)
    .attr("fill", "#94a3b8")
    .attr("text-anchor", "middle")
    .attr("font-size", "12px")
    .text("Tempo (BPM)");

  sG.append("text")
    .attr("transform", "rotate(-90)")
    .attr("x", -sHeight / 2)
    .attr("y", -34)
    .attr("fill", "#94a3b8")
    .attr("text-anchor", "middle")
    .attr("font-size", "12px")
    .text("Valence (0.0 – 1.0)");

  const scatterBrush = d3.brush()
    .extent([[0, 0], [sWidth, sHeight]])
    .on("start brush end", ({ selection, sourceEvent }) => {
      if (!sourceEvent) return;
      if (selection) {
        activeBrushSource = "scatter";
        bBrushG.call(barBrush.move, null);
        const [[x0, y0], [x1, y1]] = selection;
        selectedIds = new Set(
          data
            .filter(d => {
              const cx = xScatter(d.tempo);
              const cy = yScatter(d.valence);
              return cx >= x0 && cx <= x1 && cy >= y0 && cy <= y1;
            })
            .map(d => d.id)
        );
      } else if (activeBrushSource === "scatter") {
        activeBrushSource = null;
        selectedIds = new Set(data.map(d => d.id));
      }
      updateViews();
    });

  const sBrushG = sG.append("g").attr("class", "brush").call(scatterBrush);

  const dots = sG.selectAll(".track-dot")
    .data(data)
    .enter()
    .append("circle")
    .attr("class", "track-dot")
    .attr("cx", d => xScatter(d.tempo))
    .attr("cy", d => yScatter(d.valence))
    .attr("r", 6)
    .attr("fill", d => colorScale(d.track_genre))
    .attr("stroke", "#0f172a")
    .attr("stroke-width", 1.2)
    .style("cursor", "pointer")
    .on("mousemove", (event, d) => {
      tooltip
        .style("opacity", 1)
        .style("left", (event.pageX + 12) + "px")
        .style("top", (event.pageY - 28) + "px")
        .html(`
          <strong>${d.track_name}</strong> — ${d.artists}<br/>
          Genre: <span style="color:${colorScale(d.track_genre)}">${d.track_genre}</span><br/>
          Tempo: ${d.tempo} BPM | Valence: ${d.valence} | Pop: ${d.popularity}
        `);
    })
    .on("mouseleave", () => tooltip.style("opacity", 0));

  // VIEW 2: Bar Chart (Count by Track Genre)
  // ==========================================
  const bMargin = { top: 20, right: 20, bottom: 52, left: 44 };
  const bSvg = d3.select("#bar-svg");
  const bWidth = +bSvg.attr("width") - bMargin.left - bMargin.right;
  const bHeight = +bSvg.attr("height") - bMargin.top - bMargin.bottom;
  const bG = bSvg.append("g").attr("transform", `translate(${bMargin.left},${bMargin.top})`);

  const xBar = d3.scaleBand().domain(genres).range([0, bWidth]).padding(0.25);
  const maxCount = d3.max(genres, g => data.filter(d => d.track_genre === g).length);
  const yBar = d3.scaleLinear().domain([0, maxCount + 2]).range([bHeight, 0]);

  bG.append("g").attr("class", "axis").attr("transform", `translate(0,${bHeight})`).call(d3.axisBottom(xBar));

  bG.append("g").attr("class", "axis").call(d3.axisLeft(yBar).ticks(6).tickFormat(d3.format("d")));

  bG.append("text")
    .attr("x", bWidth / 2)
    .attr("y", bHeight + 40)
    .attr("fill", "#94a3b8")
    .attr("text-anchor", "middle")
    .attr("font-size", "12px")
    .text("Track Genre");

  bG.append("text")
    .attr("transform", "rotate(-90)")
    .attr("x", -bHeight / 2)
    .attr("y", -30)
    .attr("fill", "#94a3b8")
    .attr("text-anchor", "middle")
    .attr("font-size", "12px")
    .text("Tracks in Selection");

  const barBrush = d3.brushX()
    .extent([[0, 0], [bWidth, bHeight]])
    .on("start brush end", ({ selection, sourceEvent }) => {
      if (!sourceEvent) return;
      if (selection) {
        activeBrushSource = "bar";
        sBrushG.call(scatterBrush.move, null);
        const [x0, x1] = selection;
        const selectedGenres = new Set(
          genres.filter(g => {
            const start = xBar(g);
            const end = start + xBar.bandwidth();
            return end >= x0 && start <= x1;
          })
        );
        selectedIds = new Set(
          data.filter(d => selectedGenres.has(d.track_genre)).map(d => d.id)
        );
      } else if (activeBrushSource === "bar") {
        activeBrushSource = null;
        selectedIds = new Set(data.map(d => d.id));
      }
      updateViews();
    });

  const bBrushG = bG.append("g").attr("class", "brush").call(barBrush);

  const barGroups = bG.selectAll(".genre-bar-group")
    .data(genres)
    .enter()
    .append("g")
    .attr("class", "genre-bar-group")
    .attr("transform", g => `translate(${xBar(g)},0)`);

  // Total baseline bar
  barGroups.append("rect")
    .attr("x", 0)
    .attr("width", xBar.bandwidth())
    .attr("y", g => yBar(data.filter(d => d.track_genre === g).length))
    .attr("height", g => bHeight - yBar(data.filter(d => d.track_genre === g).length))
    .attr("fill", "#334155")
    .attr("rx", 4);

  // Active filtered count bar
  barGroups.append("rect")
    .attr("class", "active-bar")
    .attr("x", 0)
    .attr("width", xBar.bandwidth())
    .attr("fill", g => colorScale(g))
    .attr("rx", 4);

  barGroups.append("text")
    .attr("class", "bar-label")
    .attr("x", xBar.bandwidth() / 2)
    .attr("text-anchor", "middle")
    .attr("fill", "#f8fafc")
    .attr("font-size", "11px")
    .attr("font-weight", "600");

  function updateViews() {
    dots
      .transition().duration(120)
      .attr("opacity", d => selectedIds.has(d.id) ? 0.9 : 0.12)
      .attr("r", d => selectedIds.has(d.id) ? 6.5 : 4.5);

    barGroups.each(function(g) {
      const count = data.filter(d => d.track_genre === g && selectedIds.has(d.id)).length;
      const grp = d3.select(this);
      grp.select(".active-bar")
        .transition().duration(120)
        .attr("y", yBar(count))
        .attr("height", bHeight - yBar(count));

      grp.select(".bar-label")
        .transition().duration(120)
        .attr("y", yBar(count) - 6)
        .text(count > 0 ? count : "");
    });

    const active = data.filter(d => selectedIds.has(d.id));
    d3.select("#stat-count").text(active.length);
    d3.select("#stat-tempo").text(active.length ? d3.mean(active, d => d.tempo).toFixed(1) : "0.0");
    d3.select("#stat-valence").text(active.length ? d3.mean(active, d => d.valence).toFixed(2) : "0.00");
    d3.select("#stat-pop").text(active.length ? d3.mean(active, d => d.popularity).toFixed(1) : "0.0");
  }

  d3.select("#reset-btn").on("click", () => {
    activeBrushSource = null;
    sBrushG.call(scatterBrush.move, null);
    bBrushG.call(barBrush.move, null);
    selectedIds = new Set(data.map(d => d.id));
    updateViews();
  });

  updateViews();
  
}).catch(err => {
  console.error("Error loading data.csv:", err);
});