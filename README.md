[https://simirian.github.io/a4-linkedviews](https://simirian.github.io/a4-linkedviews)

![A screenshot of the visualizations.](screenshot.png)

# The Thing

This is a collection of three different visualizations from my MQP, which show
angle combinations which represent amino acid side chain conformations. The
three charts are a heatmap which shows a pairwise comparison of two different
angles, a line plot which shows a single angle in detail, and a set of violin
plots which give an overview of every angle in the selected residue.

The residue can be selected with the dropdown at the top of the page. Clicking
one of the violin plots will change the other charts so that the one you just
clicked is on the x-axis of the heatmap and the former x-axis migratese to the
y-axis. The line plot will also show the most recently-clicked angle. Clicking
the rotation arrow in the corner of the heatmap will swap the angles which will
mirror the heatmap across `y = x` and update the detail line plot.

# Achievements

The main technical and design achievement I compelted in this assignment is
making an actually useful visualization which might end up as a part of my MQP.
We currently have a way of generating plots like these, but it's slow and
requires using the command line repeatedly, so it's impractical. This updates
live and makes it really easy to explore our data, which makes it very valuable.

An additional achievement is that there are three different views which are
linked which all update with different data sets (different residues), and the
images can be downloaded at the user's request. This makes it an actually
practical visualization tool.

# Future Direction

I wanted to somehow incorporate an actual view of the residue and the side chain
as an additional, fourth linked view, but I did not have enough time. (I had to
do this in ~6 hours.) It also would have been nice to be able to select certain
angles and areas of the charts to get more informaiton about them, and it would
have been especially cool if I figured out a way to incorporate the other
columns of the data set like the nanosecond computation time for each residue or
the energy of each set of angles. I think the most interesting of these would be
a rendering of the residue sidechain as a sort of semitransparent treemap with
all the dihedral bonds rotated across every configuration in the data set.
