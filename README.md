# Menelik Alemayehu — 3D portfolio

Vite + React + TypeScript, React Three Fiber (the particle stage), GSAP ScrollTrigger + Lenis (scroll animation), Framer Motion (UI transitions), Tailwind CSS v4.

## Setup

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # type-check + production build into dist/
npm run preview  # serve the production build
```

Deploy `dist/` to Vercel or Netlify. SPA fallbacks are included (`vercel.json`, `public/_redirects`).

## Editing content

Everything on the page is driven by **`src/data/content.ts`** — name, role, bio, stats, skills, services, projects (the panel in Work and the case-study page read the same entry), experience, testimonials and contact links.

- Anything marked `placeholder: true` or containing `PLACEHOLDER` is dummy content. Red dashed "placeholder" tags show where it is while you run `npm run dev`. The published build hides the tags and leaves out any project or experience entry still marked `placeholder: true`.
- **Images**: put files in `public/` and reference them by path, e.g. `about.photo = '/headshot.jpg'`, `thumbnail: '/projects/foo.jpg'`, `gallery: ['/projects/foo-1.jpg', …]` for wide screenshots and `phones: […]` for portrait ones. `src/components/Showcase.tsx` picks the arrangement from what is there. Pictures listed in `src/data/shots.ts` also get a half-size copy and a blurred preview while loading.
- **Résumé**: add `public/resume.pdf` and set `site.resumeUrl = '/resume.pdf'`.
- **Contact form**: `api/contact.ts` emails messages and call requests to `site.contact.email` through your own Gmail account. See "Email" under the chat assistant's setup.
- **Tech stack**: the `techStack` groups in `content.ts` drive the Tech stack section.
- **Testimonials**: the section is hidden while the `testimonials` array is empty; add real quotes to show it.
- **Design tokens** (colours, fonts) are at the top of `src/index.css`, with the orange tone just below them.
- **SEO**: default title/description/Open Graph tags are in `index.html`. Replace `public/og-image.svg` with a 1200×630 PNG and use an absolute URL once you have a domain.
- **Analytics**: `src/lib/analytics.ts` is a placeholder `track()` hook called on page views and form submits.

## The chat assistant

Visitors can ask anything: about the work, about the actual code in the public GitHub repositories, about their own project, or whether a pasted job description fits. It can show projects, move the page, draft a message and open the booking card. The model never sends or books anything: every card waits for the visitor to press its button.

Setup:

1. **AI**: create a key in [Google AI Studio](https://aistudio.google.com) and add it to the Vercel project as `GEMINI_API_KEY` (Settings > Environment Variables). For local use put the same line in `.env.local`. On the free tier Google may use the conversations to improve its products and limits how many messages it answers (`gemini-helium` allowed 20 requests a day in December 2026, and one message can use several). When a model is busy or used up, the assistant moves on to the next one in `MODELS`. With billing turned on you can also set `GEMINI_WEB_SEARCH=on` to let the assistant search the web and read links; set a budget first, because the endpoint is public.
2. **Email**: messages are sent from your own Gmail account to itself, with Reply going to the visitor. Turn on 2-Step Verification for the account in `site.contact.email`, create an app password at [myaccount.google.com/apppasswords](https://myaccount.google.com/apppasswords), and add it as `GMAIL_APP_PASSWORD` in Vercel and `.env.local`. Treat it like your real password: it gives access to the mailbox. Changing your Google password cancels it. To send from another Gmail account set `GMAIL_USER`. Until it is set, the forms show an error and offer the visitor's own email app.
3. **Appointments**: create a free [cal.com](https://cal.com) account, connect a calendar, and set `booking.calUsername` in `content.ts`. Until then the card emails you the time the visitor would like.
4. **Knowledge**: it reads everything in `content.ts`. Add rates, availability, time zone and so on to `assistantFacts`. It says so when it doesn't know something.

Without a Gemini key the chat still opens, and booking and messaging still work.

| File | Purpose |
|---|---|
| `api/chat.ts` | the endpoint and the assistant's tools |
| `api/_lib/gemini.ts` | the Gemini calls. `MODELS` (tried in order when one is busy) and `thinking_level` set quality and cost |
| `api/contact.ts` | emails messages and call requests to you |
| `api/booking.ts` | free times and bookings through cal.com |
| `api/_lib/knowledge.ts` | the assistant's instructions |
| `api/_lib/guard.ts` | same-site check and per-visitor limits (20 messages in 10 minutes, 100 a day, counted per server instance) |
| `src/components/chat/` | the panel and its cards |

`npm run dev` runs the `api/` functions too.

## The 3D stage

One fixed canvas sits behind every page. About 49,000 particles (20,000 on phones) rebuild into a different form for each section. Sections opt in from the markup:

| Attribute | Effect |
|---|---|
| `data-stop="planet"` | the field becomes this form when the element scrolls in |
| `data-anchor="#id"` | the form sits exactly over this element (default: whole viewport) |
| `data-dim="0.5"` | opacity of the form |
| `data-drifter` | the astronaut floats here |
| `data-tone="night"` / `"ember"` | page colour while this section is in view; the theme button swaps the two |

Forms are generated in `src/three/stage/forms.ts` (`planet`, `portrait`, `browser`, `phone`, `database`, `hub`, `wave`, `tower`, `slabs`, `disk`). The portrait samples `public/profile.jpeg`; if you change the photo, update the `SILHOUETTE` outline in the same file.

## Structure

```
src/
  data/content.ts      all site content
  components/          one file per section
  pages/               Home, CaseStudy (/work/:slug), NotFound
  three/stage/         Stage (canvas), Field (particles), Drifter (astronaut), forms, shaders
  lib/                 stage (page <-> 3D link), scroll, reveal animations, theme, SEO, analytics
```

## Behaviour notes

- The 3D bundle is lazy-loaded. A CSS sphere stands in while it loads, and stays if WebGL is unavailable.
- Rendering pauses while the tab is hidden.
- `prefers-reduced-motion` turns off smooth scrolling, reveals, spin and particle travel; forms cross-fade in place.
