import json
import sys

import pandas as pd

src = sys.argv[1]
picked = sys.argv[2:]

df = pd.read_csv(src)

x = df["LOC_X"].astype(float)
y = df["LOC_Y"].astype(float)
if x.abs().max() > 60:
    x, y = x / 10, y / 10
hoop_y = y[df["SHOT_DISTANCE"] == 0].median()
df["x"] = x.round(1)
df["y"] = (y - hoop_y).round(1)

df = df[(df["y"] <= 41.75) & (df["x"].abs() <= 25)]

df["made"] = df["SHOT_MADE"].map(lambda v: str(v).strip().lower() in ("true", "1", "made")).astype(int)
df["date"] = pd.to_datetime(df["GAME_DATE"]).dt.strftime("%Y-%m-%d")
df["three"] = df["SHOT_TYPE"].astype(str).str.startswith("3").astype(int)

if picked:
    df = df[df["PLAYER_NAME"].isin(picked)]
else:
    top = df["PLAYER_NAME"].value_counts().head(8).index
    df = df[df["PLAYER_NAME"].isin(top)]

out = df.rename(columns={"PLAYER_NAME": "player", "SHOT_DISTANCE": "dist"})[
    ["player", "date", "x", "y", "dist", "made", "three"]
]
out.to_json("data/shots.json", orient="records")
print(f"wrote {len(out)} shots for {out.player.nunique()} players")
print(out.groupby("player").size().sort_values(ascending=False).to_string())