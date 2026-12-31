# Content needed from SS Vision

Anything here is either missing or not confirmed. In development it shows on the
page in a yellow marker. In the live build, missing facts are hidden, not guessed.

## Must have before launch
| What | Where it goes |
|---|---|
| Logo (SVG or large PNG) | `src/components/Logo.astro` (a stand-in mark is used now) |
| Phone number | `src/content/site.json` > `phone` |
| WhatsApp number, with country code | `site.json` > `whatsapp` |
| Email that receives quotation requests | `QUOTE_TO` in Cloudflare; see README |
| Address and opening hours | `site.json` > `address`, `hours` |
| Domain name | `PUBLIC_SITE_URL` |
| 8 to 10 photos of finished work, including building projects, each with town, type of work and materials | `src/assets/` and `src/content/projects/` |

## Real numbers only
| What | Where |
|---|---|
| Projects completed | `site.json` > `facts` |
| Number of clients | `site.json` > `facts` |
| Larger buildings completed | `site.json` > `facts` |
| Years in business | `site.json` > `facts` |
| Client names you may publish | `site.json` > `clients` |
| Client comments, with permission | `site.json` > `reviews` |
| Registered company name | `company.json` > `legalName` |
| Company, contractor and VAT registration numbers, insurance | `company.json` > `registrations` |
| Certificates, if you have any | Send copies and we will add them |
| What customers can count on, in your words | `company.json` > `strengths` |
| How you check quality and keep sites safe | `company.json` > `quality` |
| Projects in progress you may publish | `company.json` > `ongoing` |
| Job openings | `company.json` > `jobs` |
| Social media pages | `company.json` > `social` |

The numbers, clients, reviews, terms and projects seen in the demonstration version are
invented. They are in `sample-data.json` and every one must be replaced.

## Quotation and payment terms
All in `site.json` > `terms`: cost of a quotation, how long it is valid, advance,
balance, ways to pay, cover after installation.

## Please confirm these statements are true
- You make both sliding and swing gates.
- Railings include staircases, balconies and boundary fences.
- Roofing includes car porches, canopies and roof frames.
- You visit and measure before making anything.
- The quotation is written and includes a date.
- You work from a customer's own drawing or photo.
- The five steps in `process.json` match how you work.
- Black, deep green, grey and white are colours you offer. What is the coating? (`finishes.json` > `coating`)
- The four gate patterns (petal lattice, petal top, upright bars, slats) are ones you can make.
- Railings can have a timber handrail. Car porches can have timber battens.
- Roofing includes steel trusses.
- You take on building projects: which kinds (apartments, offices, hotels, schools)? How large was the biggest?
- For buildings you make railings, window grills, gates, boundary panels, canopies, parking cover and roof frames.
- You can price from PDF drawings and a bill of quantities.
- The gate tool limits: 2 to 6 m wide, 1.2 to 2.6 m high.

## Pictures
The sample projects use stock photos (`src/assets/PHOTO-CREDITS.md`). Every other picture
is a 3D visual made for this design. Both are labelled. None shows a finished SS Vision job. Real photos should replace them, starting
with the four service pages and the Projects page.

## Also needed
- Company profile: the site makes one from your facts. If you have your own PDF, put it in `public/` and add its path to `site.json` > `companyProfile`.
- Who started the company, when, and where the workshop is (`about.json` > `story`).
- Who the customer meets (`about.json` > `team`).
- Someone at SS Vision to read and approve the Privacy page.

## Decision needed
- Admin panel for editing without code. Suggested: Pages CMS. It has not been added.
