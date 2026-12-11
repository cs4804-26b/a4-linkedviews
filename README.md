# Shot Hunting: Linked Views of an NBA Season
 
**Live link:** https://jaswin2302.github.io/a4-linkedviews/
 
![screenshot](screenshot_main.png)
 
Every shot a player took in the 2024–25 NBA regular season, split across three linked views: a half court shot chart, a shot distance histogram, and a weekly timeline of attempts and FG%. Drag on any view and the other two filter to match. The stats bar at the top shows FG%, eFG% and three point share for whatever is selected.
 
**Data:** [DomSamangy/NBA_Shots_04_25](https://github.com/DomSamangy/NBA_Shots_04_25), which has every regular season shot from 2003–04 to 2024–25 pulled from the NBA stats API. `prep.py` cuts the 2024–25 file down to the top 8 players by attempts and saves it as `data/shots.json`.
 
**Remixed vis:** the classic static shot chart (dots on a half court, like the ones in the DomSamangy repo's example code). The original only shows *where* shots happen. This version adds *when* and *how far*, and lets you slice by any of them.
 
## Technical Achievements
- **Three linked views**, all brushable, linked in every direction (court ↔ histogram ↔ timeline).
- **Crossfilter style filtering**: brushes stack. Each view shows data passing the *other* views' brushes, and dims marks outside its own brush, so you still see context.
- **2D brush on the court** converted from pixels back to court feet, so filtering works on real coordinates.
- **Live updates while dragging** (brush event, not just on release).
- **Player switcher** that reloads all three views and resets brushes.
- **Data pipeline** (`prep.py`) that normalizes court coordinates to feet with the hoop at the origin and drops end of quarter heaves.
- Court drawn from real NBA dimensions (23.75 ft arc, 22 ft corners, 16 ft paint, etc.) with d3 scales.
 
## Design Achievements
- Made shots are filled orange, misses are hollow blue, so overlap stays readable and the chart works without relying on color alone.
- Histogram layers makes over attempts, so you can read FG% by distance at a glance.
- Axes are fixed to the player's full season so they don't jump while you brush; you see the selection shrink relative to the whole.
- FG% line only drawn for weeks with 5+ shots, so tiny samples don't create fake spikes.
- Unselected marks are dimmed instead of removed, keeping context.
- One shared color scheme and a summary stats bar tying all three views together.
 
## Writeup
**Original vision:** I wanted to take a basic static shot chart and make it answer more than "where." By linking the court to a distance histogram and a season timeline, you can ask when and how far too, and slice by any of them at once.

**Issues I ran into:** The raw data's court coordinates didn't line up with the hoop, so I had to shift everything so the hoop sits at (0, 0) in feet. Getting the brushes to stack without fighting each other took some work. Each view filters by the other two brushes but only dims its own selection. I also fixed the axes to each player's full season so they don't jump around while brushing. One small one: on Windows, `.gitignore` written with `echo` didn't work, so the big CSV almost got committed.

**What the linked views reveal:**
- Devin Booker shoots 46.1% overall but 54.2% inside the arc. One brush on the court makes that gap obvious.
- Booker's histogram spikes at 25 to 27 ft but is almost empty at 22 to 23 ft, so he barely takes corner threes.
- Shai Gilgeous Alexander's distance histogram has a second bump around 12 to 14 ft that most players don't have. That's his midrange game showing up clearly.
- The timeline shows gaps where a player missed games, and brushing before vs after lets you compare how they shot coming back.