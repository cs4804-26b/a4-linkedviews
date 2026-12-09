# Pokémon: Types Introduced By Generation

## Visualization Link

([https://emilioburgos947.github.io/a4-linkedviews/](url))

## Description

I wanted to explore how the distribution of Pokémon types has changed throughout all 9 Pokémon gens. I was having a conversation with my friend the other day about Pokemon and he brought up that there were an odd amount of Poison types in Gen 1. When I read the assignment description, this conversation came to mind and I thought it'd be interesting to see how types have been distributed across the course of the series. The heatmap displays how many Pokémon of each type were introduced in each generation, while the bar graph allows users to focus on a specific type and compare its distribution across generations.

I also expanded the original dataset to include Mega Evolutions and regional forms, counting them separately based on the generation in which they were introduced. Some games, like Legends Arceus and Legends Z-A, don't actually add any Pokémon that aren't regional variants or Megas. However, these variants usually do have new typing compared to the original, and have different in-game uses, so it felt odd not to include them.

![Screenshot](screenshot.png)

## Technical Achievements

- Used D3 to generate a heatmap (never used this before, but I think it looks really cool) and bar graph from a CSV dataset.
- Implemented linking between the two visualizations. Clicking a type on the heatmap updates the bar graph, and brushing across the bar graph highlights the corresponding generations on the heatmap.
- Implemented filters that allow users to include or exclude Mega Evolutions, regional forms, Legendary Pokémon, Mythical Pokémon, and Ultra Beasts. In common discussions, I notice that people often focus their discussions on specific types of Pokemon, and since I might also use this for personal use at some point, I wanted to add it.
- Added the option to switch between counts and percentages, with both visualizations updating accordingly.

## Design Achievements

- Used colors traditionally associated with each Pokémon type(I looked up the official hex codes for each type. I wasn't sure if there were official colors before this, but luckily there are), with the intensity of each color representing the number or percentage of Pokémon.
- Made the bar graph have the color of the selected type and added an outline around the selected row on the heatmap.
- Placed both visualizations next to each other so users can see how interacting with one affects the other.
- Included percentages as an alternative to raw counts since some generations introduced significantly more Pokémon than others.

## Data Source

The original dataset and visualization came from the following page. ([https://github.com/prajwalhendre/pokemon-generation-analysis](url)).

The dataset was modified to remove irrelevant attributes and include Mega Evolutions and regional forms. Originally, there was a "forms" tab that included megas a regionals as part of the same pokemon, rather than having separate entries. For the purpose of these visualizations it was changed, and new entries were added. Data for additional forms was taken from Bulbapedia [https://bulbapedia.bulbagarden.net/wiki/Regional_form](url) and [https://bulbapedia.bulbagarden.net/wiki/Mega_Evolution](url), but also just my own memory of the series. The forms were also already listed in the original dataset, they were just placed differently. I did have to manually make sure all Legends Z-A Mega Evolutions were included, though, since they were not in the original dataset.
