# tomo-otsuka.github.io

Static portfolio site for Tomo Otsuka, deployed on GitHub Pages.

## Tech Stack

- **HTML5** — Semantic markup, inline SVG illustrations, no framework
- **CSS3** — Custom properties (editorial light/dark design tokens), responsive grid, reduced-motion support
- **JavaScript (ES6+)** — Vanilla JS, no libraries or build tools

## How It Works

This is a pure static site with **no build step**. The source files are served directly by GitHub Pages:

| File | Purpose |
|---|---|
| `index.html` | Editorial monograph structure, project artboards, and craft ledger |
| `style.css` | Warm rice-paper & Sumi obsidian theme tokens, layout, and animations |
| `script.js` | Magnetic ink compass field, theme toggle (`T`), tagline cycler, scrollspy, and accessible nav |
| `favicon.svg` | `<T/>` monogram icon |

## Deployment

1. Edit the 3 source files
2. Push to `main`
3. GitHub Pages automatically serves the files from the repository root

No configuration is needed — GitHub Pages detects the static files and serves them.

## Local Development

No setup required. Open `index.html` in a browser to preview changes.
