# TD Ambassadors – Founding Batch Auditions

Landing page for the Tutorials Dojo Ambassadors program audition (Dec 9 – Dec 28, 2026).

- `public/index.html` – the whole site (no build step). Submissions go through the embedded Google Form.
- `public/_headers` – security headers.
- `wrangler.jsonc` – Cloudflare Workers static-assets config.

## Deploy
Cloudflare Workers (static assets), connected to this repo. Build command: empty. Deploy command: `npx wrangler deploy`.
Every push to `main` redeploys the site.

## Before launch
- Replace `[AUDITION HASHTAG]` and `[PLATFORMS TO CONFIRM]` in `public/index.html`.
- Publish the Google Form, or the form section stays blank.
