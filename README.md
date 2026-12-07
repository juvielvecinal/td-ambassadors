# TD Ambassadors – Founding Batch Auditions

Landing page for the Tutorials Dojo Ambassadors program audition (Dec 9 – Dec 28, 2026).

- `public/index.html` – the whole site (no build step).
- `public/form.js` – sends the audition form to Google Forms (form `1FAIpQLSd7Q-8Pagl3X3TmLDIleE52iNYevr5FVXBVjjEwr9TLoqNuWw`) and shows the thank-you message. Answers land in the form's linked Google Sheet; nothing is stored on this site.
- `public/_headers` – security headers.
- `netlify.toml` – Netlify config (publishes the `public` folder).
- `wrangler.jsonc` – Cloudflare Workers config (older deploy; can be removed).

## Deploy
Netlify, connected to this repo. Settings come from `netlify.toml` (publish directory `public`, no build command).
Every push to `main` redeploys the site.

## If you edit the Google Form
Each field in `index.html` is named after a Google Form question ID (`entry.NNN`). Adding questions is fine, but if you delete or retype a question or one of its options, update the matching field and option text in `index.html`, or that answer will be dropped.

## Before launch
- Replace `[AUDITION HASHTAG]` and `[PLATFORMS TO CONFIRM]` in `public/index.html`.
- Publish the Google Form; until then submissions are rejected by Google.
