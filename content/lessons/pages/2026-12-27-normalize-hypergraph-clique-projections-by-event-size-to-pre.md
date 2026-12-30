## Background

When modeling relationships from group events—such as artists sharing a concert bill or researchers co-authoring a paper—data starts as a hypergraph or bipartite graph where one event links multiple entities. To analyze this in standard graph packages like NetworkX, researchers project the hypergraph into pairwise edges by connecting every entity in an event to every other entity in that same event. Louvain modularity measures how well the resulting network divides into distinct, self-contained communities compared to a random graph. Higher modularity indicates clear community structure, while low modularity indicates a washed-out, undifferentiated cluster.

## What happened

In the contemporary Bangladeshi music evolution project documented in `src/content/generated/showcase/bangladesh-music-evolution.md`, researchers mapped 63 musical acts across 23 events to detect genre communities. Commemorative festivals in Dhaka regularly hosted diverse bills across distinct genres. When projecting event rosters into pairwise artist edges without adjusting for lineup size, a single festival featuring 12 acts generated 66 fully connected pairwise edges. Because multi-genre festival bills created massive dense cliques connecting previously separate musical traditions, observed Louvain modularity plummeted from 0.428 to 0.159. The project sync in [commit 276c3fa](https://github.com/smile-plzz/research-journal-web-app/commit/276c3fa66a773103184dee13bfc78b3b84538d06) recorded this methodological finding, noting that any scene network built from festival lineups requires normalizing edge contributions by bill size to avoid distorting community detection.

## Why it happens

A group event of size k forms a complete subgraph containing k * (k - 1) / 2 pairwise edges under standard clique projection. In unweighted projections, each pair receives an edge weight of 1, meaning large collaborative events contribute quadratically more edge density than smaller, focused collaborations. Because large public festivals deliberately cross subcultural and genre boundaries, unweighted projections flood the adjacency matrix with cross-community edges that drown out genuine subcultural clustering.

## What to do

Correct network generation scripts to scale pairwise edge weights inversely with event size before running modularity algorithms. The showcase documentation records the analysis pipeline steps in `analysis/scripts/build_bmpn.py` and `analysis/scripts/analyze_bmpn.py`: 

```bash
python3 analysis/scripts/build_bmpn.py           # network layers
python3 analysis/scripts/analyze_bmpn.py         # communities + centrality
```

While the short lesson suggests scaling weights by 1 / (k - 1) or 2 / (k * (k - 1)), note that the repository documentation does not reproduce the exact Python mathematical implementation from `build_bmpn.py`. It explicitly confirms that bill size correction was required to recover the true 0.428 modularity score across the six detected observational communities.

## When it does not apply

Normalization is unnecessary when all group events share roughly the same roster size or when the dataset consists purely of pairwise interactions (k = 2). It also does not compensate for missing data or geographic sampling biases, such as the catalog's concentration in Dhaka.

## How to check

Compare Louvain modularity scores on unweighted versus normalized projections. If modularity drops dramatically when including multi-entity events, large cliques are distorting your graph structure. Verify that top-weighted edges represent frequent repeated collaborations rather than isolated large events.
