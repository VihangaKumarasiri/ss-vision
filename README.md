# SS Vision website

Gates, window grills, railings and roofing in Sri Lanka. Built with Astro and
TypeScript as static pages, with one small server function for the quotation form.

## Run it

You need Node 22.12 or newer.

```
npm install
npm run dev        # http://localhost:4321, with yellow markers on missing facts
npm run check      # type check
npm run build      # makes the live site in dist/
npm run preview    # look at the built site
```

The form cannot send with `npm run dev`, because its code runs on Cloudflare. It
shows the "not sent" message instead. To try it locally, copy `.env.example` to
`.dev.vars`, fill it in, then run `npm run build` and `npx wrangler pages dev dist`.

## Change the content

All words and facts are in `src/content/`. No code changes are needed.

| File | What it holds |
|---|---|
| `site.json` | Phone, WhatsApp, email, address, hours, facts, payment terms, company profile |
| `home.json`, `about.json`, `finishes.json`, `privacy.json` | Page text |
| `services.json` | The four services |
| `projects/*.json` | One file for each finished project; see `projects/_README.md` |
| `process.json`, `questions.json` | Steps and questions |
| `gate-options.json` | Patterns, colours and size limits in the gate tool |

A value of `null` is hidden on the live site and marked yellow in development.
`CONTENT-NEEDED.md` lists everything still missing.

**Projects.** Until the first real project is added, the Projects page shows eight 3D
design samples and says so. When you add a project with `"sample": false`, all the
samples disappear.

**Photos.** Put them in `src/assets/` as JPG, about 1600 px wide. The build makes the
smaller AVIF and WebP versions. All pictures there now are 3D visuals made for this
site. They are labelled, and they are not finished SS Vision jobs. When a real photo
replaces a visual, also remove the "3D visual" label from that page.

**The opening.** `src/assets/walk/` holds the frames of the gate opening: `L00` to `L31`
for wide screens, `P00` to `P25` for phones. They load after the page, first and last
frame first. The four labels on the house are in `home.json` > `hero` > `spots`; their
positions are at the end of `src/components/Walk.astro`.

## Staying light

- Glass has no blur on touch screens, and none on computers that scroll slowly.
- `src/motion.ts` times the screen while the page scrolls. If more than 30% of frames are late, it adds
  the class `lite` to the page for the rest of the visit. Phones with 4 GB of memory or less, and phones
  with data saver on, start in `lite`.
- `lite` turns off blur, the glass lens and picture zooms, and uses half the opening frames.
- Before adding an effect, scroll the page with the processor slowed 4 times (Chrome DevTools > Performance).

## Building projects

The words are in `src/content/buildings.json`. They feed `/buildings/` and the section on Home. The price
form asks "A home" or "A building project", puts the answer in the email subject, and takes PDF drawings.

## Movement

- `src/motion.ts` runs the heading and picture reveals and the glass.
- Page changes use the browser's own view transitions (`src/styles/global.css`). Browsers
  without them simply open the next page.
- Visitors who ask their device for less motion get a still page with everything visible.

## Put it online (Cloudflare Pages)

1. In Cloudflare, go to Workers & Pages, create a Pages project and connect this repository.
2. Build command `npm run build`, output directory `dist`.
3. Add the variables below, then deploy.

| Name | What it is |
|---|---|
| `NODE_VERSION` | `22` |
| `PUBLIC_SITE_URL` | The full address, such as `https://example.lk`. Used in the sitemap and share links |
| `RESEND_API_KEY` | Secret. From resend.com, after you verify your domain there |
| `QUOTE_TO` | The inbox that receives requests |
| `QUOTE_FROM` | A sender on the verified domain, such as `SS Vision website <web@example.lk>` |
| `PUBLIC_TURNSTILE_SITE_KEY` | From Cloudflare Turnstile |
| `TURNSTILE_SECRET_KEY` | Secret. From Cloudflare Turnstile. Set both Turnstile keys or neither |

After the first deploy, send yourself a request with a photo and check that it arrives.

## How the form behaves

`functions/api/quote.ts` checks every field again on the server, confirms that the
photo or drawing is a real JPG, PNG, WebP or PDF under 5 MB, and turns robots away with a hidden field
and Turnstile. The visitor sees "sent" only after the email service accepts the
message. Nothing is stored on the website.
