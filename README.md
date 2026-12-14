# Interview deck: Structural Simulation AI Developer

A 12-slide reveal.js presentation with four live demos: a career timeline, an LLM pipeline replay, a prompt-to-simulation-setup concept, and an audience poll.

## Run it

No build step. reveal.js is vendored, so it works offline.

```bash
npm start            # serves on http://localhost:8080
# or
python3 -m http.server 8080
```

Opening `index.html` directly also works, since every script is a classic script (no ES modules). Without internet, the Google font falls back to the system font.

Keys: arrows to move, `F` for fullscreen, `Esc` for the slide overview.

## Layout

```
index.html          Slide markup only
css/
  base.css          Theme colors (light and dark), type, buttons, tags
  slides.css        Per-slide layout, in slide order
js/
  data.js           All demo content: roles, sample requirements, materials, presets, poll options
  timeline.js       Slide 3: career map
  pipeline.js       Slide 6: retrieve, prompt, generate, validate replay
  leo.js            Slide 9: prompt parser + Euler-Bernoulli beam calc + beam drawing
  poll.js           Slide 11: in-memory poll
  main.js           Reveal.initialize
vendor/reveal/      reveal.js 5.1.0 (MIT, see LICENSE)
```

Scripts load in that order from `index.html`; `data.js` must come before the feature files, and `main.js` last.

## Editing

- **Text on a slide:** edit `index.html`.
- **Demo content:** edit `js/data.js` only.
- **Colors:** change the tokens at the top of `css/base.css` (`--em` is the blue accent).

## Leo concept math

Rectangular section `b x h`, `I = b h^3 / 12`, `c = h / 2`.

| Support | Max deflection | Max moment |
|---|---|---|
| Cantilever, tip load | `P L^3 / (3 E I)` | `P L` |
| Simply supported, midspan load | `P L^3 / (48 E I)` | `P L / 4` |

Stress `= M c / I`; safety factor `= yield / stress`.
Check: steel, 1 m, 50x100 mm, 500 N tip load gives 0.2 mm, 6 MPa, 41.7x.

The parser is rule-based, standing in for an LLM; the formulas stand in for a solver. Both are labeled as such on the slide.
