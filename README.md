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

Everything on the page is driven by **`src/data/content.ts`** — name, role, bio, stats, skills, services, projects (card, modal and case-study page all read the same entry), experience, testimonials and contact links.

- Anything marked `placeholder: true` or containing `PLACEHOLDER` is dummy content. Red dashed "placeholder" tags show where it is while you run `npm run dev`. The published build hides the tags and leaves out any project or experience entry still marked `placeholder: true`.
- **Images**: put files in `public/` and reference them by path, e.g. `about.photo = '/headshot.jpg'`, `thumbnail: '/projects/foo.jpg'`, `gallery: ['/projects/foo-1.jpg', …]`.
- **Résumé**: add `public/resume.pdf` and set `site.resumeUrl = '/resume.pdf'`.
- **Contact form**: set `site.contactEndpoint` to a URL that accepts a JSON `POST` of `{ name, email, message }` (Formspree, your own API…). While it is `null` the form opens the visitor's email app with the message filled in.
- **Tech stack**: the `techStack` groups in `content.ts` drive the Tech stack section.
- **Testimonials**: the section is hidden while the `testimonials` array is empty; add real quotes to show it.
- **Design tokens** (colours, fonts) are at the top of `src/index.css`, with the orange tone just below them.
- **SEO**: default title/description/Open Graph tags are in `index.html`. Replace `public/og-image.svg` with a 1200×630 PNG and use an absolute URL once you have a domain.
- **Analytics**: `src/lib/analytics.ts` is a placeholder `track()` hook called on page views and form submits.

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
