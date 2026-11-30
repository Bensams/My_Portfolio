# Benedict Samson — Portfolio

A responsive, buildless portfolio in HTML, CSS, and JavaScript. No installation or build step is required.

**Live portfolio:** https://bensams.github.io/My_Portfolio/

## GitHub Pages deployment

The workflow in `.github/workflows/pages.yml` publishes `dist/` to GitHub Pages when changes to the site are pushed to `main`. It can also be started manually from the repository's Actions tab. GitHub Pages uses **GitHub Actions** as its publishing source.

## Preview

From this directory, run `python -m http.server 4173 --bind 127.0.0.1 --directory dist` and open http://127.0.0.1:4173.

## Edit

- `dist/index.html`: profile, projects, education, recognition, and contact details.
- `dist/style.css`: dark theme, responsive layout, micro-interactions, and reduced-motion support.
- `dist/portfolio.js`: mobile menu, active navigation, and clipboard interactions.
- Contact inquiries open a prefilled draft in the visitor's email app; sending happens there. The form also supports copying a formatted message, with a manual-copy fallback when clipboard access is unavailable. No messages or form data are stored by the site.
- `dist/effects.js`: pointer-reactive circuit field and a pooled sparkle trail. Ambient motion runs at up to 30 fps, with up to 60 fps for cursor effects. Canvas resolution and particle counts are capped; touch devices use fewer nodes. Effects pause in hidden tabs, respect reduced-motion preferences, and include a persistent pause control. Slow rendering automatically reduces the workload.
- `dist/resume.html`: printable résumé summary and link to the original CV.
- `dist/benedict-samson.png`: user-supplied portrait.

Project descriptions and skills are based on the supplied CV and the public Bensams GitHub repositories. Illustrative project thumbnails are built with CSS. BlockCert Verify links to its public GitHub Pages deployment; the other featured projects link to repository setup instructions because no public deployment was verified. GitHub and email are the user's available contact channels.

The `dist` directory can be served by any static web host. The existing `.openai/hosting.json` retains the Sites project identity.
