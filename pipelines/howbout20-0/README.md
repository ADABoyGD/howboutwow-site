# howbout20-0 card builder

`build_cards.py` rebuilds the verified Cowboys player-season pool at `data/howbout20/cards.json`.

It was copied from public GitHub repo `ADABoyGD/HowBoutWow` (`scripts/build_cards.py` on `main`). The script now resolves the repo root from `pipelines/howbout20-0/` so it still writes to `data/howbout20/cards.json`.

Run from the repo root:

```
python3 pipelines/howbout20-0/build_cards.py
```
