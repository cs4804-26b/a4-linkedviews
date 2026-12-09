d3.csv("pokemon_data_final.csv").then(function(data) {
    //next two constants will establish all types that we're working with and all associated colors
    //stellar type is excluded since there aren't any strictly stellar type pokemon
    const types = [
        "Normal", "Fire", "Water", "Electric", "Grass",
        "Ice", "Fighting", "Poison", "Ground", "Flying",
        "Psychic", "Bug", "Rock", "Ghost", "Dragon",
        "Dark", "Steel", "Fairy"
    ];

    const typeColors = {
        Normal: "#A8A77A",
        Fire: "#EE8130",
        Water: "#6390F0",
        Electric: "#F7D02C",
        Grass: "#7AC74C",
        Ice: "#96D9D6",
        Fighting: "#C22E28",
        Poison: "#A33EA1",
        Ground: "#E2BF65",
        Flying: "#A98FF3",
        Psychic: "#F95587",
        Bug: "#A6B91A",
        Rock: "#B6A136",
        Ghost: "#735797",
        Dragon: "#6F35FC",
        Dark: "#705746",
        Steel: "#B7B7CE",
        Fairy: "#D685AD"
    };

    //establish all generations we're working with. in-between games count as part of the previous generation (for example, Legends ZA counts as gen 9)
    const generations = [1, 2, 3, 4, 5, 6, 7, 8, 9];

    //default stuff, assumes normal type and all 9 generations are being highlighted
    let counts = [];
    let selectedType = "Normal";
    let selectedGenerations = generations;
    let maxCount = 1;

    const width = 540;
    const height = 540;

    //heatmap stuff, establish axis and size
    const svg = d3.select("#heatmap")
        .append("svg")
        .attr("width", 660)
        .attr("height", 620)
        .append("g")
        .attr("transform", "translate(100,40)");

    const x = d3.scaleBand()
        .domain(generations)
        .range([0, width])
        .padding(0.05);

    const y = d3.scaleBand()
        .domain(types)
        .range([0, height])
        .padding(0.05);

    svg.append("g")
        .call(d3.axisTop(x).tickFormat(d => "Gen " + d));

    const typeAxis = svg.append("g")
        .call(d3.axisLeft(y));

    const cellGroup = svg.append("g");
    const labelGroup = svg.append("g");

    //black outline around the selected type
    const outline = svg.append("rect")
        .attr("x", 0)
        .attr("width", width)
        .attr("height", y.bandwidth())
        .attr("fill", "none")
        .attr("stroke", "black")
        .attr("stroke-width", 2)
        .style("pointer-events", "none");

    //setup for bar graph, similar setup to heatmap but applied to a bar graph instead
    const barWidth = 500;
    const barHeight = 360;

    const barSvg = d3.select("#barchart")
        .append("svg")
        .attr("width", 580)
        .attr("height", 460)
        .append("g")
        .attr("transform", "translate(50,50)");

    const barX = d3.scaleBand()
        .domain(generations)
        .range([0, barWidth])
        .padding(0.2);

    const barY = d3.scaleLinear()
        .range([barHeight, 0]);

    barSvg.append("g")
        .attr("transform", "translate(0," + barHeight + ")")
        .call(d3.axisBottom(barX).tickFormat(d => "Gen " + d));

    const barAxis = barSvg.append("g");

    const barTitle = barSvg.append("text")
        .attr("x", barWidth / 2)
        .attr("y", -20)
        .attr("text-anchor", "middle")
        .attr("font-size", 18);

    const barGroup = barSvg.append("g");

    //accounts for any applied filters. assumes no filter is on at first, but removes or alters the displayed data based on filters
    function updateData() {
        const excluded = [];

        d3.selectAll(".filter").each(function() {
            if (!this.checked) {
                excluded.push(this.value);
            }
        });

        const filtered = data.filter(d =>
            !excluded.some(column => d[column] === "1")
        );

        const percent = d3.select("#mode").property("value") === "percent";

        counts = [];

        for (const type of types) {
            for (const gen of generations) {
                const pokemon = filtered.filter(d =>
                    Number(d.gen) === gen
                );

                const count = pokemon.filter(d =>
                    d["Type 1"] === type || d["Type 2"] === type
                ).length;

                let value = count;

                if (percent && pokemon.length > 0) {
                    value = count / pokemon.length * 100;
                }

                counts.push({ type, gen, value });
            }
        }

        maxCount = Math.max(1, d3.max(counts, d => d.value));

        cellGroup.selectAll("rect")
            .data(counts)
            .join("rect")
            .attr("x", d => x(d.gen))
            .attr("y", d => y(d.type))
            .attr("width", x.bandwidth())
            .attr("height", y.bandwidth())
            .attr("fill", d => typeColors[d.type])
            .attr("fill-opacity", d => d.value / maxCount)
            .style("cursor", "pointer")
            .on("click", (event, d) => updateChart(d.type));

        labelGroup.selectAll("text")
            .data(counts)
            .join("text")
            .attr("x", d => x(d.gen) + x.bandwidth() / 2)
            .attr("y", d => y(d.type) + y.bandwidth() / 2)
            .attr("text-anchor", "middle")
            .attr("dominant-baseline", "middle")
            .attr("font-size", 12)
            .attr("fill", "black")
            .style("pointer-events", "none")
            .text(d => percent ? d.value.toFixed(1) + "%" : d.value);

        barY.domain([0, maxCount]).nice();

        barAxis.call(
            d3.axisLeft(barY)
                .ticks(6)
                .tickFormat(d => percent ? d + "%" : d)
        );

        updateChart(selectedType);
        highlightGenerations();
    }

    //updates what displays on the chart
    function updateChart(type) {
        selectedType = type;

        const selected = counts.filter(d => d.type === type);

        barTitle.text(type + " Type Pokémon Introduced by Generation");

        barGroup.selectAll("rect")
            .data(selected)
            .join("rect")
            .attr("x", d => barX(d.gen))
            .attr("y", d => barY(d.value))
            .attr("width", barX.bandwidth())
            .attr("height", d => barHeight - barY(d.value))
            .attr("fill", typeColors[type]);

        typeAxis.selectAll("text")
            .attr("font-weight", d => d === type ? "bold" : "normal");

        outline.attr("y", y(type));
    }

    function highlightGenerations() {
        cellGroup.selectAll("rect")
            .attr("opacity", d =>
                selectedGenerations.includes(d.gen) ? 1 : 0.2
            );

        labelGroup.selectAll("text")
            .attr("opacity", d =>
                selectedGenerations.includes(d.gen) ? 1 : 0.2
            );
    }

    typeAxis.selectAll("text")
        .style("cursor", "pointer")
        .on("click", (event, d) => updateChart(d));

    const brush = d3.brushX()
        .extent([[0, 0], [barWidth, barHeight]])
        .on("brush end", function(event) {

            const selection = event.selection;

            selectedGenerations = generations.filter(gen =>
                !selection ||
                (barX(gen) + barX.bandwidth() / 2 >= selection[0] &&
                 barX(gen) + barX.bandwidth() / 2 <= selection[1])
            );

            highlightGenerations();
        });

    barSvg.append("g").call(brush);

    d3.selectAll(".filter").on("change", updateData);
    d3.select("#mode").on("change", updateData);

    updateData();
});
