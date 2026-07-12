# Jingxiang AI Product OS

A bilingual AI Product Manager portfolio built with Astro and published as the GitHub Pages account site for `Valentintti`.

## What is included

- Chinese and English AI Product OS homepages
- Seven accessible desktop-style apps
- Three bilingual, independently linkable case studies
- A deterministic, local guided portfolio assistant
- Light/dark themes with persisted preference
- Public-safe Chinese and English one-page résumés
- Sitemap, structured data, Open Graph metadata, custom 404, and GitHub Pages workflow

## Local development

```bash
pnpm install
pnpm dev
```

Build and type-check:

```bash
pnpm build
```

## Content maintenance

- Profile, projects, app metadata, and guided answers: `src/data/content.ts`
- Shared type contracts: `src/data/types.ts`
- Main visual system: `src/styles/global.css`
- Résumé generator: `scripts/generate_resumes.py`
- Project images can replace the evidence panels in `src/components/ProjectPage.astro` when approved screenshots are available.

## Publishing

Create the public repository `Valentintti/Valentintti.github.io`, push the default branch, and set **Settings → Pages → Source** to **GitHub Actions**. The included workflow builds and deploys on pushes to `main` or `master`.
