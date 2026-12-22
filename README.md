# squiggly-lines

my personal blog — *perfectly imperfect*. a place to document projects, makes, and life as it happens. live at [squiggles.slesa.com.np](https://squiggles.slesa.com.np).

## dev

built with [astro](https://astro.build) + svelte. interactive posts via mdx. dark/light theme. deployed to github pages.

```bash
npm install
npm run dev      # local dev
npm run build    # production build
```

the graduation post's map uses carto tiles, which need a free [api key](https://carto.com/basemaps/apikey/). for local dev, put `PUBLIC_CARTO_KEY=...` in `.env`. for deploys, set it as a github actions repository variable.
