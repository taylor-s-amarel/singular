# Rendering on a rented graphics card

Open [`render.ipynb`](render.ipynb) in Google Colab: <https://colab.research.google.com/github/taylor-s-amarel/singular/blob/main/colab/render.ipynb>. Choose a GPU, run the cells from top to bottom. The notebook downloads this repository by itself and needs nothing else.

Two helpers for machines without a browser:

- `packscene.py` makes the scene data small, so it can be copied: about 120 MB for all ten shots.
- `film/py/unpack.py <folder>` turns it back into what the renderer reads.

`share/next.sh` is the little worker we used while the first version rendered: it watches a folder for new jobs and runs each one once.
