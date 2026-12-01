# LocalBox Launch & SEO Playbook

Use this checklist after syncing this repository to GitHub so your repo and live site get indexed quickly on Google and discovered by developers.

## 1. Recommended GitHub Repository Topics

Add these topics under **Repository Settings -> Topics** on GitHub:

`privacy-first`, `pdf-tools`, `image-compressor`, `exif-stripper`, `json-converter`, `ats-resume-builder`, `qr-generator`, `client-side`, `zero-upload`, `react`, `typescript`, `tailwindcss`

## 2. Google Search Console Setup (After Deploying)

1. Deploy the static `dist/` folder (via Vercel, Cloudflare Pages, Netlify, or the included `.github/workflows/pages.yml`).
2. Update `https://localbox.app` inside `public/sitemap.xml` to your real deployed domain.
3. Open **Google Search Console**, verify your domain, and submit `/sitemap.xml`.

## 3. Show HN & Reddit Launch Copy

**Title:**
`Show HN: LocalBox – Free offline PDF, image EXIF, JSON/YAML & ATS resume tools in browser`

**Body:**
> I got tired of utility sites forcing signups, watermarks, or uploading sensitive PDFs/resumes to unknown servers.
>
> LocalBox runs 100% client-side (`pdf-lib`, HTML5 Canvas, `JSZip`, `js-yaml`, Web Crypto):
> - Merge, split, rotate, and compile images into PDFs locally
> - Batch compress PNG/JPG/WebP and strip camera EXIF/GPS metadata (.zip export)
> - Format, validate, and convert JSON / CSV / YAML
> - Build and export clean, text-selectable ATS PDF resumes with zero watermarks
> - Generate SVG/PNG QR codes, verify SHA-256/512 file checksums, and optimize SVGs
>
> MIT licensed, static build, zero accounts, zero tracking.

## 4. Product Hunt Copy

- **Tagline:** `Free offline PDF, image EXIF, JSON & ATS resume tools`
- **Maker First Comment:** `Every day people upload tax PDFs, private photos, API JSON payloads, and resumes to ad-heavy sites just to merge a file or strip metadata. LocalBox runs every tool directly inside your browser memory—no uploads, no signup wall, no watermarks, and MIT open source so anyone can fork or self-host it.`
