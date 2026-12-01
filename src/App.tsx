import {
  Braces,
  Check,
  FileText,
  FileUser,
  Image as ImageIcon,
  Menu,
  Moon,
  QrCode,
  Search,
  Share2,
  ShieldCheck,
  Sun,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ShareToolBar } from './components/ShareToolBar';
import { DataStudio } from './components/tools/DataStudio';
import { DevQuickTools } from './components/tools/DevQuickTools';
import { ImageLab } from './components/tools/ImageLab';
import { PdfStudio } from './components/tools/PdfStudio';
import { ResumeBuilder } from './components/tools/ResumeBuilder';
import { copyToClipboard } from './utils/formatters';

type ToolId = 'pdf' | 'image' | 'data' | 'resume' | 'dev';

interface ToolMeta {
  id: ToolId;
  label: string;
  shortLabel: string;
  headline: string;
  description: string;
  seoTitle: string;
  seoDescription: string;
  shareSummary: string;
  keywords: string[];
  icon: typeof FileText;
}

const TOOLS: ToolMeta[] = [
  {
    id: 'pdf',
    label: 'PDF Merge & Split',
    shortLabel: 'PDF Studio',
    headline: 'Merge, split, rotate & compile PDFs locally',
    description:
      'Combine multiple PDF documents, extract specific page ranges, burst every page into a ZIP archive, or convert images into PDF without uploading files.',
    seoTitle: 'Free Offline PDF Merger & Splitter (No Upload) – LocalBox',
    seoDescription:
      'Merge PDFs, split pages into ZIP, rotate pages, and convert PNG/JPG/WebP images to PDF 100% locally in your browser with zero file uploads.',
    shareSummary: 'Merge, split, and convert images to PDF locally without uploading files',
    keywords: ['pdf', 'merge', 'split', 'extract', 'rotate', 'zip', 'images to pdf'],
    icon: FileText,
  },
  {
    id: 'image',
    label: 'Image Compressor & EXIF',
    shortLabel: 'Image Lab',
    headline: 'Batch compress images & strip EXIF metadata',
    description:
      'Convert PNG, JPG, and WebP assets, resize dimensions, inspect visual quality side by side, strip camera GPS metadata, and export a single ZIP.',
    seoTitle: 'Offline Image Compressor & EXIF Stripper – LocalBox',
    seoDescription:
      'Compress PNG, JPG, and WebP images, resize dimensions, remove hidden camera GPS EXIF data, and download as ZIP 100% inside your browser.',
    shareSummary: 'Batch compress WebP/JPG/PNG images and strip camera EXIF metadata offline',
    keywords: ['image', 'compress', 'webp', 'jpeg', 'png', 'exif', 'resize', 'metadata'],
    icon: ImageIcon,
  },
  {
    id: 'data',
    label: 'JSON, CSV & YAML Studio',
    shortLabel: 'Data Studio',
    headline: 'Format, validate & convert JSON, CSV, and YAML',
    description:
      'Beautify or minify payloads, detect syntax errors instantly, sort object keys alphabetically, and translate between JSON, CSV, and YAML.',
    seoTitle: 'JSON Formatter, Validator & CSV/YAML Converter – LocalBox',
    seoDescription:
      'Validate JSON, beautify or minify payloads, sort keys A–Z, and convert JSON to CSV or YAML offline in your browser with zero data leaks.',
    shareSummary: 'Format, validate, and convert JSON, CSV, and YAML payloads locally',
    keywords: ['json', 'csv', 'yaml', 'formatter', 'validator', 'minify', 'converter'],
    icon: Braces,
  },
  {
    id: 'resume',
    label: 'ATS Resume Builder',
    shortLabel: 'ATS Resume',
    headline: 'Build and download clean ATS resumes with zero watermarks',
    description:
      'Single-column recruiter-tested layout with automatic browser draft saving, JSON portability, and instant text-selectable PDF export.',
    seoTitle: 'Free ATS Resume Builder (No Signup, Zero Watermark) – LocalBox',
    seoDescription:
      'Create a clean, recruiter-friendly ATS resume with live preview and instant text-selectable PDF export. No signup, no paywall, zero watermarks.',
    shareSummary: 'Build and export clean, text-selectable ATS resumes with zero watermarks or signup',
    keywords: ['resume', 'cv', 'ats', 'pdf', 'career', 'job', 'no signup'],
    icon: FileUser,
  },
  {
    id: 'dev',
    label: 'QR, Checksums & SVG',
    shortLabel: 'QR & Crypto',
    headline: 'Generate QR vectors, verify SHA checksums & optimize SVGs',
    description:
      'Export crisp SVG or 1024px PNG QR codes, compute SHA-256/512 checksums for text or local files, generate CSPRNG passwords, and minify SVGs.',
    seoTitle: 'Offline QR SVG Generator, SHA-256 Checksum & SVG Optimizer – LocalBox',
    seoDescription:
      'Generate custom vector SVG/PNG QR codes, verify SHA-256/512 file checksums, create high-entropy passwords, and optimize SVGs locally in browser.',
    shareSummary: 'Generate vector QR codes, SHA-256 checksums, and optimized SVGs locally',
    keywords: ['qr', 'sha256', 'hash', 'checksum', 'password', 'svg', 'base64', 'url'],
    icon: QrCode,
  },
];

const COMPARISON_ROWS = [
  { feature: 'File uploads to server', localbox: 'Zero (100% browser memory)', cloud: 'Uploaded to third-party servers' },
  { feature: 'Signup or credit card wall', localbox: 'Never required', cloud: 'Often locked before download' },
  { feature: 'Daily file limits & watermarks', localbox: 'Unlimited · Zero watermarks', cloud: 'Capped free tier or watermarked' },
  { feature: 'EXIF & GPS privacy', localbox: 'Stripped locally on export', cloud: 'Depends on server retention policy' },
  { feature: 'Source code & license', localbox: 'MIT Open Source (self-hostable)', cloud: 'Closed proprietary SaaS' },
];

const FAQS = [
  {
    q: 'Are any PDFs, photos, or resumes uploaded to a server?',
    a: 'No. Every tool runs 100% locally in your browser using pdf-lib, HTML5 Canvas, JSZip, and Web Crypto APIs. Zero bytes leave your device.',
  },
  {
    q: 'Why is there no signup, daily limit, or watermark?',
    a: 'LocalBox is built as an open-source, MIT-licensed static web utility. Because your browser performs the computation, there are no server costs or paywalls.',
  },
  {
    q: 'Does Image Lab remove hidden camera and GPS location data?',
    a: 'Yes. Re-encoding images through HTML5 Canvas strips embedded EXIF, camera model, timestamps, and GPS coordinates before export.',
  },
  {
    q: 'Can I deploy this repository on GitHub Pages or Vercel?',
    a: 'Yes. Run npm run build to generate a static bundle in dist/ that deploys anywhere for free with zero backend configuration.',
  },
];

function resolveInitialTool(): ToolId {
  const params = new URLSearchParams(window.location.search);
  const queryTool = params.get('tool') as ToolId | null;
  if (queryTool && TOOLS.some((t) => t.id === queryTool)) return queryTool;
  const hashTool = window.location.hash.replace('#', '') as ToolId;
  if (TOOLS.some((t) => t.id === hashTool)) return hashTool;
  return 'pdf';
}

function updateMetaTag(selector: string, content: string) {
  const el = document.querySelector(selector);
  if (el) el.setAttribute('content', content);
}

export default function App() {
  const [activeTool, setActiveTool] = useState<ToolId>(resolveInitialTool);
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [headerCopied, setHeaderCopied] = useState(false);
  const [bannerImgFailed, setBannerImgFailed] = useState(false);
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      const stored = localStorage.getItem('localbox_theme');
      if (stored) return stored === 'dark';
    } catch {
      // ignore
    }
    return false;
  });

  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    try {
      localStorage.setItem('localbox_theme', darkMode ? 'dark' : 'light');
    } catch {
      // ignore
    }
  }, [darkMode]);

  useEffect(() => {
    const meta = TOOLS.find((t) => t.id === activeTool) ?? TOOLS[0];
    document.title = meta.seoTitle;
    updateMetaTag('meta[name="description"]', meta.seoDescription);
    updateMetaTag('meta[property="og:title"]', meta.seoTitle);
    updateMetaTag('meta[property="og:description"]', meta.seoDescription);
    updateMetaTag('meta[name="twitter:title"]', meta.seoTitle);
    updateMetaTag('meta[name="twitter:description"]', meta.seoDescription);

    const url = new URL(window.location.href);
    url.searchParams.set('tool', activeTool);
    url.hash = '';
    const canonicalUrl = url.toString();

    let canonical = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    canonical.href = canonicalUrl;
    updateMetaTag('meta[property="og:url"]', canonicalUrl);
  }, [activeTool]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const selectTool = (id: ToolId) => {
    setActiveTool(id);
    setMobileMenuOpen(false);
    const url = new URL(window.location.href);
    url.searchParams.set('tool', id);
    url.hash = '';
    window.history.replaceState(null, '', url.toString());
  };

  const filteredTools = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return TOOLS;
    return TOOLS.filter(
      (t) =>
        t.label.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.keywords.some((k) => k.includes(q))
    );
  }, [searchQuery]);

  const currentTool = TOOLS.find((t) => t.id === activeTool) ?? TOOLS[0];

  const handleHeaderShare = async () => {
    const shareUrl = window.location.href;
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: currentTool.seoTitle,
          text: currentTool.shareSummary,
          url: shareUrl,
        });
        return;
      } catch {
        // fallback to clipboard
      }
    }
    const ok = await copyToClipboard(shareUrl);
    if (ok) {
      setHeaderCopied(true);
      setTimeout(() => setHeaderCopied(false), 1800);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Strict 3-Zone Top Navigation Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-xs dark:border-slate-800 dark:bg-slate-900/95">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-8 px-4 py-3.5 sm:px-6">
          {/* Zone 1: Single-line Brand Wordmark */}
          <div className="flex shrink-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle tool navigation"
              className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 lg:hidden dark:text-slate-300 dark:hover:bg-slate-800"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
            <a
              href="?tool=pdf"
              onClick={(e) => {
                e.preventDefault();
                selectTool('pdf');
              }}
              className="font-display text-lg font-bold tracking-tight text-slate-950 whitespace-nowrap shrink-0 dark:text-white"
            >
              LocalBox
            </a>
          </div>

          {/* Zone 2: Concise Single-Line Nav Links */}
          <nav className="hidden items-center gap-6 text-sm font-medium text-slate-600 lg:flex dark:text-slate-300">
            {TOOLS.map((tool) => (
              <a
                key={tool.id}
                href={`?tool=${tool.id}`}
                onClick={(e) => {
                  e.preventDefault();
                  selectTool(tool.id);
                }}
                className={`whitespace-nowrap shrink-0 transition-colors hover:text-slate-950 dark:hover:text-white ${
                  activeTool === tool.id
                    ? 'text-blue-600 underline decoration-blue-600/60 underline-offset-6 dark:text-blue-400 dark:decoration-blue-400/60'
                    : ''
                }`}
              >
                {tool.shortLabel}
              </a>
            ))}
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={handleHeaderShare}
              className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-700"
            >
              {headerCopied ? <Check className="h-3.5 w-3.5" /> : <Share2 className="h-3.5 w-3.5" />}
              {headerCopied ? 'Link Copied' : 'Share Tool'}
            </button>
          </div>
        </div>
      </header>

      {/* Main Workspace Layout */}
      <div className="mx-auto flex max-w-[1440px] flex-col lg:flex-row">
        {/* Left Workspace Sidebar */}
        <aside
          className={`${
            mobileMenuOpen ? 'block' : 'hidden'
          } w-full shrink-0 border-b border-slate-200 bg-white p-4 lg:block lg:min-h-[calc(100vh-61px)] lg:w-[264px] lg:border-r lg:border-b-0 dark:border-slate-800 dark:bg-slate-900`}
        >
          <div className="relative mb-4">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              ref={searchInputRef}
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter tools (Ctrl+K)..."
              aria-label="Filter tools"
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pr-3 pl-8 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100 dark:focus:bg-slate-900"
            />
          </div>

          <div className="space-y-1">
            {filteredTools.length === 0 ? (
              <p className="px-3 py-4 text-xs text-slate-500 dark:text-slate-400">
                No matching tools found.
              </p>
            ) : (
              filteredTools.map((tool) => {
                const Icon = tool.icon;
                const isActive = activeTool === tool.id;
                return (
                  <button
                    key={tool.id}
                    type="button"
                    onClick={() => selectTool(tool.id)}
                    className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition-colors ${
                      isActive
                        ? 'bg-blue-50 font-semibold text-blue-700 dark:bg-blue-950/50 dark:text-blue-300'
                        : 'font-medium text-slate-700 hover:bg-slate-100 hover:text-slate-950 dark:text-slate-300 dark:hover:bg-slate-800/70 dark:hover:text-white'
                    }`}
                  >
                    <Icon
                      className={`h-4 w-4 shrink-0 ${
                        isActive ? 'text-blue-600 dark:text-blue-400' : 'text-slate-400 dark:text-slate-500'
                      }`}
                    />
                    <span className="truncate">{tool.label}</span>
                  </button>
                );
              })
            )}
          </div>

          <div className="mt-8 border-t border-slate-200 pt-5 dark:border-slate-800">
            <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
              100% Client-Side Execution
            </p>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              Files never leave your device. Open DevTools Network tab to verify zero file uploads.
            </p>

            <button
              type="button"
              onClick={() => setDarkMode((d) => !d)}
              className="mt-4 inline-flex w-full items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <span>{darkMode ? 'Dark Workspace' : 'Light Workspace'}</span>
              {darkMode ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
            </button>
          </div>
        </aside>

        {/* Main Tool Viewport */}
        <main className="min-w-0 flex-1 px-4 py-7 sm:px-8 lg:px-10">
          <div className="mx-auto max-w-[1120px] space-y-10">
            {/* Active Studio Header */}
            <section aria-labelledby="active-tool-heading" className="space-y-6">
              <div className="border-b border-slate-200 pb-5 dark:border-slate-800">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {currentTool.shortLabel} · Browser-local · No signup · MIT Open Source
                </p>
                <h1
                  id="active-tool-heading"
                  className="mt-2 max-w-2xl font-display text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl dark:text-white"
                  style={{ textWrap: 'balance' }}
                >
                  {currentTool.headline}
                </h1>
                <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  {currentTool.description}
                </p>
              </div>

              {/* Active Tool Surface */}
              <div>
                {activeTool === 'pdf' && <PdfStudio />}
                {activeTool === 'image' && <ImageLab />}
                {activeTool === 'data' && <DataStudio />}
                {activeTool === 'resume' && <ResumeBuilder />}
                {activeTool === 'dev' && <DevQuickTools />}
              </div>

              {/* Viral Deep-Link & Social Share Bar */}
              <ShareToolBar
                toolId={currentTool.id}
                toolName={currentTool.shortLabel}
                shareSummary={currentTool.shareSummary}
              />
            </section>

            {/* Zero-Upload Architecture & Cloud Comparison */}
            <section
              aria-labelledby="comparison-heading"
              className="border-t border-slate-200 pt-8 dark:border-slate-800"
            >
              <div className="grid items-stretch gap-6 lg:grid-cols-12">
                <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-900 lg:col-span-5 dark:border-slate-800">
                  {!bannerImgFailed ? (
                    <img
                      src="./src/assets/images/localbox_og_banner_1796149451411.jpg"
                      alt="LocalBox browser-local processing architecture"
                      referrerPolicy="no-referrer"
                      onError={() => setBannerImgFailed(true)}
                      className="h-56 w-full object-cover lg:h-full"
                    />
                  ) : (
                    <div className="flex h-full min-h-56 flex-col items-center justify-center bg-gradient-to-br from-slate-900 via-slate-800 to-blue-950 p-6 text-center text-white">
                      <ShieldCheck className="h-8 w-8 text-blue-400" />
                      <p className="mt-3 font-display text-base font-semibold">Zero-Upload Browser Vault</p>
                      <p className="mt-1 text-xs text-slate-300">All computation runs locally in client memory</p>
                    </div>
                  )}
                </div>

                <div className="overflow-hidden rounded-xl border border-slate-200 bg-white lg:col-span-7 dark:border-slate-800 dark:bg-slate-900">
                  <div className="border-b border-slate-200 px-5 py-4 dark:border-slate-800">
                    <h2
                      id="comparison-heading"
                      className="font-display text-lg font-semibold text-slate-950 dark:text-white"
                    >
                      Why LocalBox Beats Cloud Upload Sites
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      Instant browser execution without account walls, size caps, or server retention
                    </p>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-slate-200 bg-slate-50/70 text-slate-500 dark:border-slate-800 dark:bg-slate-950/40 dark:text-slate-400">
                        <tr>
                          <th className="px-5 py-2.5 font-medium">Capability</th>
                          <th className="px-4 py-2.5 font-semibold text-blue-700 dark:text-blue-400">LocalBox</th>
                          <th className="px-5 py-2.5 font-medium">Typical Cloud Tools</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                        {COMPARISON_ROWS.map((row) => (
                          <tr key={row.feature} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/30">
                            <td className="px-5 py-3 font-medium text-slate-800 dark:text-slate-200">
                              {row.feature}
                            </td>
                            <td className="px-4 py-3 font-medium text-emerald-700 dark:text-emerald-400">
                              <span className="inline-flex items-center gap-1.5">
                                <Check className="h-3.5 w-3.5 shrink-0" />
                                {row.localbox}
                              </span>
                            </td>
                            <td className="px-5 py-3 text-slate-500 dark:text-slate-400">{row.cloud}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </section>

            {/* Search-Indexed Privacy & Architecture FAQ */}
            <section
              id="faq"
              aria-labelledby="faq-heading"
              className="border-t border-slate-200 pt-8 dark:border-slate-800"
            >
              <h2
                id="faq-heading"
                className="font-display text-lg font-semibold text-slate-950 dark:text-white"
              >
                Privacy &amp; Self-Hosting FAQ
              </h2>
              <div className="mt-4 grid gap-4 md:grid-cols-2">
                {FAQS.map((item) => (
                  <div
                    key={item.q}
                    className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
                  >
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {item.q}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                      {item.a}
                    </p>
                  </div>
                ))}
              </div>
            </section>

            {/* Clean Footer */}
            <footer className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 pt-6 pb-4 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
              <p>LocalBox · Open-source client-side utilities under MIT License</p>
              <a
                href="#faq"
                className="font-medium text-slate-700 underline-offset-4 hover:underline dark:text-slate-300"
              >
                Privacy &amp; Offline Architecture
              </a>
            </footer>
          </div>
        </main>
      </div>
    </div>
  );
}
