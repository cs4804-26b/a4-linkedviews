import pandas as pd

# load dataset
df = pd.read_csv("dataset.csv")

# clean missing values and deduplicate by track + artist
clean_df = df.dropna(subset=["track_name", "artists", "track_genre", "tempo", "valence", "energy", "popularity"])
clean_df = clean_df.drop_duplicates(subset=["track_name", "artists"])

# reduce to a manageable number of data points for the D3 visualization
# 81343 tracks across 113 genres -> 2356 tracks across 7 genres (after filtering)
genres_to_keep = ["alternative", "country", "edm", "indie", "indie-pop", "rock", "pop"]
clean_df = clean_df[clean_df["track_genre"].isin(genres_to_keep)]

# filter out tracks with low popularity (to reduce noise in the visualization)
# 2356 tracks across 7 genres -> 1164 tracks across 7 genres (after filtering)
clean_df = clean_df[clean_df["popularity"] > 50]  

# format columns and save to csv
cols = ["track_name", "artists", "track_genre", "tempo", "valence", "energy", "popularity"]
final = clean_df[cols].copy()
final["tempo"] = final["tempo"].round(1)
final["valence"] = final["valence"].round(2)
final["energy"] = final["energy"].round(2)

final.to_csv("data.csv", index=False)
print(f"Saved {len(final)} tracks across {final['track_genre'].nunique()} genres to data.csv")