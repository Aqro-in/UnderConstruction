# UnderConstruction

Standalone static under-construction page for **AQRO** — matching the AQRO brand identity (official reverse wordmark, cobalt & navy palette, Sora + Instrument Sans typography, flowing cobalt silk backdrop, and deconstructed logo composition).

## Local Preview

Serve the directory with any static HTTP server:

```bash
python -m http.server 4173
```

Then open `http://127.0.0.1:4173`.

## Optional Contact & Social Links

`index.html` includes a commented-out block below the discipline readout where you can add an email `mailto:` button or social links once finalized.

## Deployment (GitHub Pages)

- **Workflow**: Automatically deploys to GitHub Pages on pushes to `main` (and via manual `workflow_dispatch`) using `.github/workflows/deploy-pages.yml`.
- **GitHub Pages Settings**: Set **Source** to **GitHub Actions**, set **Custom domain** to `aqro.in`, and enable **Enforce HTTPS**.
- **DNS Records**:
  - Apex (`@` for `aqro.in`) `A` records: `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`
  - Optional Apex (`@` for `aqro.in`) `AAAA` records: `2606:50c0:8000::153`, `2606:50c0:8001::153`, `2606:50c0:8002::153`, `2606:50c0:8003::153`
  - `www` `CNAME` record: `aqro-in.github.io` (GitHub Pages automatically redirects `www.aqro.in` to `aqro.in`).
