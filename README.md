# LocalBox — Free Offline PDF, Image, JSON & ATS Resume Studio

![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)
![Zero Server Uploads](https://img.shields.io/badge/Privacy-100%25%20Client--Side-16a34a.svg)
![No Signup Required](https://img.shields.io/badge/Signup-None-0f172a.svg)

![LocalBox Privacy-First Browser Studio](./src/assets/images/localbox_og_banner_1796149451411.jpg)

**LocalBox** is a privacy-first, 100% client-side browser utility suite. Every PDF operation, image compression, EXIF metadata strip, data conversion, ATS resume export, QR generation, and SHA-256 checksum runs **entirely inside your browser** with zero file uploads, zero accounts, and zero watermarks.

## Why LocalBox?

Most online utility sites upload sensitive documents to unknown servers, limit daily tasks, or lock downloads behind a paywall. LocalBox replaces those workflows with fast, open-source browser execution:

- **100% Client-Side Privacy**: Files never leave your machine (`pdf-lib`, HTML5 Canvas, `JSZip`, `js-yaml`, Web Crypto API).
- **Zero Signup & Zero Watermarks**: Open the page and use every tool immediately.
- **Built for Search & Speed**: Per-tool canonical SEO metadata, `sitemap.xml`, `robots.txt`, `SoftwareApplication` / `HowTo` / `FAQPage` JSON-LD, and `Ctrl+K` quick navigation.

## Included Tools

| Studio | Deep Link Route | Capabilities |
| :--- | :--- | :--- |
| **PDF Studio** | `?tool=pdf` | Merge multiple PDFs, reorder/rotate pages, extract page ranges, split every page into a `.zip`, and convert PNG/JPG/WebP images into a clean PDF. |
| **Image Lab** | `?tool=image` | Batch compress & convert PNG, JPG, and WebP images, resize dimensions, preview byte savings, strip camera/GPS EXIF metadata, and download as a `.zip`. |
| **Data Studio** | `?tool=data` | Format, minify, validate (with line/column errors), sort keys, and convert instantaneously between **JSON**, **CSV**, and **YAML**. |
| **ATS Resume Builder** | `?tool=resume` | Build single-column, recruiter-friendly resumes with live preview, local draft auto-save, JSON backup, and instant text-selectable `.pdf` export. |
| **QR & Crypto Bench** | `?tool=dev` | Generate custom vector SVG & high-res PNG QR codes, compute SHA-1/256/384/512 file & text checksums, generate high-entropy passwords, and optimize SVGs. |

## Tech Stack

- **Frontend**: React 19, TypeScript, Tailwind CSS v4, Vite
- **Client-Side Processing**: `pdf-lib`, `jszip`, `js-yaml`, `qrcode`, Web Canvas API, Web Crypto API (`crypto.subtle`)
- **Icons**: `lucide-react`

## Run Locally & Deploy

```bash
git clone https://github.com/your-username/localbox.git
cd localbox
npm install
npm run dev
```

Build static files for Vercel, Cloudflare Pages, Netlify, or GitHub Pages:

```bash
npm run build
```

After deploying, update the domain inside `public/sitemap.xml` and submit `/sitemap.xml` in Google Search Console.

## License

MIT License — see [LICENSE](./LICENSE).
