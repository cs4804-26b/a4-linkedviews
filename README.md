### Assignment 4 - Brushing and Linking

pull request: a4-carleytrudel-Carley-Trudel

### Visualization

Live Visualization: https://carleytrudel.github.io/a4-linkedviews/

![screenshot of visualization](image.png)

For this assignment, I linked a 2D scatterplot (tempo vs valence) with a 1D bar chart (genre) to explore the relationships between a song's tempo (BPM), valence (musical positivity), and genres. Users can interact with the charts to isolate mood/tempo relationships or genres and immediately see how everything corresponds.

### Technical Achievements
- Mutlidirectional Brushing: Connected a 2D rectangular brush on the tempo/valence scatterplot with a 1D horizontal brush on the genre bar chart using shared 'selectedIds'.
- Brush Resetting: When a new brush starts, it automatically clears the previous brush on the other chart. Additionally, there is a "Reset Brushes" button.
- Bottom Summary Bar: On the bottom bar, there are statistics (track count, avg temp, avg valence, avg popularity) that dynamically recomputes with each brush.

### Design Achievements
- Bar Chart: Made it so there's always a 'shadow' for the bars in the bar chart. For example, if you brush over a section in the scatterplot, the colored bars will update to a lower proportion but there's always a full size bar to compare it against.
- Scatterplot: I tried to use distinct colors so they would stand out from each other. I also really like the hover tool as it makes it more interactive.
- Interface: I really like how clean the design and interface is as it makes it readable and easy to use.


### Sources
* [Dataset](https://www.kaggle.com/datasets/melissamonfared/spotify-tracks-attributes-and-popularity)
* https://observablehq.com/@weiglemc/cs725-d3-dashboard-with-brushing-and-linking
* https://observablehq.com/@philippkoytek/d3-part-3-brushing-and-linking
* https://github.com/d3/d3-brush
* https://observablehq.com/collection/@d3/d3-brush
* https://observablehq.com/@d3/focus-context?collection=@d3/d3-brush