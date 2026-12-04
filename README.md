# Nawfal Abdul Kadar F — Portfolio Website

## How to run it

**Option A — just open it**
Double-click `index.html`. It'll open in your default browser and works fully offline — no install, no build step.

**Option B — local server (recommended for the best experience)**
Some browsers restrict a couple of things (like the embedded résumé preview) when opened directly from disk via `file://`. If you hit that, serve the folder instead:

```bash
cd path/to/this/folder
python3 -m http.server 8000
```

Then open `http://localhost:8000` in your browser.

## Folder structure

```
index.html                     ← the whole site (HTML + CSS + JS in one file)
assets/
  images/
    hero-portrait.png          ← Hero section photo
    about-portrait.png         ← About section photo
    projects/
      hazardiq-01.png          ← HazardIQ — Command Console screenshot
      hazardiq-02.png          ← HazardIQ — Risk Map screenshot
  certificates/                ← all 7 credentials, converted from the supplied PDFs
  docs/
    Nawfal-Resume.pdf          ← your actual résumé, used for the download/preview/embed
```

## Notes on what went into this build

- **Figma:** your Figma file could not be inspected — the connected account's MCP tool-call limit was already reached (Starter plan) every time it was tried this session, and never reset during the build. Because of that, the design decisions below were made directly from your written brief (palette, "oversized name behind the portrait" hero composition, section order, interaction requirements) rather than from the Figma frames themselves. If you get Figma access working, I can do a pass to true up anything that doesn't match your actual frames.
- **Colors:** exactly your three supplied hex values (Warm Ivory `#EAE6DC`, Muted Sage Green `#A8B5A0`, Deep Olive `#343D35`), extended only with tints/shades derived from those three (no new hues introduced).
- **Typography:** Fraunces (serif, display/headings) + Inter (sans, body/UI) — loaded from Google Fonts, so an internet connection is needed the first time for the fonts to render in their intended faces; the site still works offline, it just falls back to system fonts.
- **Content sources:** your résumé PDF, the supplied content document, and the ZIP's own folder structure (Internship / Course Completion / Competition) were used as the source of truth for all copy — nothing was invented. Two things from the ZIP were empty and could not be used:
  - `05-PROJECTS/HAZARDIQ/Project-Details.txt` — 0 bytes. Project copy instead comes from your résumé's HazardIQ entry.
  - `06-SOCIAL-LINKS/social links.txt` — 0 bytes. LinkedIn, GitHub, email and phone instead come from your résumé's header.
- **HazardIQ link:** no live URL or repo link was supplied anywhere in the ZIP or résumé, so the project card says "Live link not yet available" rather than guessing one. Swap in a real link whenever you have one (search `Live link not yet available` in `index.html`).
- **Contact form:** there's no backend, so — as instructed — it doesn't pretend to send anything. After client-side validation passes, it opens the visitor's email app with a pre-filled message to you instead.
- **A second résumé project** ("Linux System Health Monitoring Tool") is included as a minor entry since it's in your résumé, even though no screenshot was supplied for it.

## Updating things later

- **Swap a photo/certificate/screenshot:** replace the file in `assets/` with the same filename, or change the `src`/path in `index.html`.
- **Add an 8th certificate:** duplicate one object in the `certs` array inside the `<script>` tag near the bottom of `index.html`, point `file` at a new image in `assets/certificates/`, and give it a new `group` if needed.
- **Add a live project link:** find the `project-link` paragraph for HazardIQ and replace the text with a real `<a href="...">` link.
