import { Check, Code2, Copy, Download, KeyRound, QrCode, RefreshCw, Shield, Upload } from 'lucide-react';
import QRCode from 'qrcode';
import { useEffect, useMemo, useRef, useState } from 'react';
import { copyToClipboard, downloadBlob, downloadText, formatBytes } from '../../utils/formatters';

type BenchTab = 'qr' | 'security' | 'svg';

const SAMPLE_SVG = `<!-- Sample Icon SVG -->
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120">
  <metadata>Created by Editor</metadata>
  <rect x="10" y="10" width="100" height="100" rx="22" fill="#2563eb" />
  <path d="M36 62 L52 78 L86 42" stroke="#ffffff" stroke-width="10" fill="none" stroke-linecap="round" stroke-linejoin="round" />
</svg>`;

async function computeHashes(buffer: ArrayBuffer): Promise<Record<string, string>> {
  const algos = ['SHA-1', 'SHA-256', 'SHA-384', 'SHA-512'];
  const entries = await Promise.all(
    algos.map(async (algo) => {
      const digest = await crypto.subtle.digest(algo, buffer);
      const hex = Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
      return [algo, hex] as const;
    })
  );
  return Object.fromEntries(entries);
}

function generateCryptoPassword(length: number, upper: boolean, numbers: boolean, symbols: boolean): string {
  let pool = 'abcdefghijklmnopqrstuvwxyz';
  if (upper) pool += 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  if (numbers) pool += '0123456789';
  if (symbols) pool += '!@#$%^&*()-_=+[]{}';

  const arr = new Uint32Array(length);
  crypto.getRandomValues(arr);
  return Array.from(arr, (n) => pool[n % pool.length]).join('');
}

export function DevQuickTools() {
  const [tab, setTab] = useState<BenchTab>('qr');

  // QR state
  const [qrInput, setQrInput] = useState('https://github.com');
  const [qrFg, setQrFg] = useState('#0f172a');
  const [qrBg, setQrBg] = useState('#ffffff');
  const [qrEcc, setQrEcc] = useState<'L' | 'M' | 'Q' | 'H'>('M');
  const [qrSvg, setQrSvg] = useState('');

  // Hash & Password state
  const [hashText, setHashText] = useState('localbox-privacy-first');
  const [hashes, setHashes] = useState<Record<string, string>>({});
  const [hashedFileName, setHashedFileName] = useState<string | null>(null);
  const [pwLength, setPwLength] = useState(20);
  const [pwUpper, setPwUpper] = useState(true);
  const [pwNumbers, setPwNumbers] = useState(true);
  const [pwSymbols, setPwSymbols] = useState(true);
  const [password, setPassword] = useState(() => generateCryptoPassword(20, true, true, true));

  // SVG & Base64 state
  const [svgInput, setSvgInput] = useState(SAMPLE_SVG);
  const [encodeInput, setEncodeInput] = useState('LocalBox runs 100% in your browser');

  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const hashFileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let active = true;
    const content = qrInput.trim() || 'https://github.com';
    QRCode.toString(content, {
      type: 'svg',
      margin: 2,
      errorCorrectionLevel: qrEcc,
      color: { dark: qrFg, light: qrBg },
    })
      .then((svg) => {
        if (active) setQrSvg(svg);
      })
      .catch(() => {
        if (active) setQrSvg('');
      });
    return () => {
      active = false;
    };
  }, [qrInput, qrFg, qrBg, qrEcc]);

  useEffect(() => {
    if (hashedFileName) return;
    const encoded = new TextEncoder().encode(hashText);
    computeHashes(encoded.buffer as ArrayBuffer).then(setHashes);
  }, [hashText, hashedFileName]);

  const optimizedSvg = useMemo(() => {
    return svgInput
      .replace(/<!--[\s\S]*?-->/g, '')
      .replace(/<metadata[\s\S]*?<\/metadata>/gi, '')
      .replace(/\s{2,}/g, ' ')
      .replace(/>\s+</g, '><')
      .trim();
  }, [svgInput]);

  const base64Encoded = useMemo(() => {
    try {
      const bytes = new TextEncoder().encode(encodeInput);
      const bin = Array.from(bytes, (b) => String.fromCharCode(b)).join('');
      return btoa(bin);
    } catch {
      return '';
    }
  }, [encodeInput]);

  const entropyBits = useMemo(() => {
    let pool = 26;
    if (pwUpper) pool += 26;
    if (pwNumbers) pool += 10;
    if (pwSymbols) pool += 18;
    return Math.round(pwLength * Math.log2(pool));
  }, [pwLength, pwUpper, pwNumbers, pwSymbols]);

  const handleCopy = async (key: string, val: string) => {
    const ok = await copyToClipboard(val);
    if (ok) {
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1600);
    }
  };

  const handleDownloadQrPng = async () => {
    const dataUrl = await QRCode.toDataURL(qrInput.trim() || 'https://github.com', {
      width: 1024,
      margin: 2,
      errorCorrectionLevel: qrEcc,
      color: { dark: qrFg, light: qrBg },
    });
    const res = await fetch(dataUrl);
    const blob = await res.blob();
    downloadBlob(blob, 'localbox-qrcode-1024px.png');
  };

  return (
    <div className="space-y-6">
      <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-slate-900">
        <button
          type="button"
          onClick={() => setTab('qr')}
          className={`inline-flex items-center gap-2 whitespace-nowrap rounded-md px-3.5 py-2 text-sm font-medium transition-colors ${
            tab === 'qr'
              ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-slate-100'
              : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
          }`}
        >
          <QrCode className="h-4 w-4" />
          QR Studio
        </button>
        <button
          type="button"
          onClick={() => setTab('security')}
          className={`inline-flex items-center gap-2 whitespace-nowrap rounded-md px-3.5 py-2 text-sm font-medium transition-colors ${
            tab === 'security'
              ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-slate-100'
              : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
          }`}
        >
          <Shield className="h-4 w-4" />
          SHA Checksums &amp; Passwords
        </button>
        <button
          type="button"
          onClick={() => setTab('svg')}
          className={`inline-flex items-center gap-2 whitespace-nowrap rounded-md px-3.5 py-2 text-sm font-medium transition-colors ${
            tab === 'svg'
              ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-slate-100'
              : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
          }`}
        >
          <Code2 className="h-4 w-4" />
          SVG Optimizer &amp; Base64
        </button>
      </div>

      {/* Tab 1: QR Code Studio */}
      {tab === 'qr' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 lg:col-span-7 dark:border-slate-800 dark:bg-slate-900">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300">
                URL, Text, or Wi-Fi String
              </label>
              <textarea
                rows={3}
                value={qrInput}
                onChange={(e) => setQrInput(e.target.value)}
                placeholder="https://example.com"
                className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 font-mono text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
              <div className="mt-2 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setQrInput('WIFI:T:WPA;S:StudioGuest;P:StrongPassword123;;')}
                  className="rounded-md border border-slate-200 px-2.5 py-1 text-xs text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  Wi-Fi Preset
                </button>
                <button
                  type="button"
                  onClick={() => setQrInput('mailto:hello@example.com?subject=Project%20Inquiry')}
                  className="rounded-md border border-slate-200 px-2.5 py-1 text-xs text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  Email Preset
                </button>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                  Foreground
                </label>
                <div className="flex items-center gap-2 rounded-lg border border-slate-200 px-2.5 py-1.5 dark:border-slate-700">
                  <input type="color" value={qrFg} onChange={(e) => setQrFg(e.target.value)} className="h-6 w-6 cursor-pointer border-0 bg-transparent" />
                  <span className="font-mono text-xs text-slate-700 dark:text-slate-200">{qrFg}</span>
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                  Background
                </label>
                <div className="flex items-center gap-2 rounded-lg border border-slate-200 px-2.5 py-1.5 dark:border-slate-700">
                  <input type="color" value={qrBg} onChange={(e) => setQrBg(e.target.value)} className="h-6 w-6 cursor-pointer border-0 bg-transparent" />
                  <span className="font-mono text-xs text-slate-700 dark:text-slate-200">{qrBg}</span>
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                  Error Correction
                </label>
                <select
                  value={qrEcc}
                  onChange={(e) => setQrEcc(e.target.value as 'L' | 'M' | 'Q' | 'H')}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                >
                  <option value="L">L (7%)</option>
                  <option value="M">M (15%)</option>
                  <option value="Q">Q (25%)</option>
                  <option value="H">H (30%)</option>
                </select>
              </div>
            </div>
          </div>

          <div className="flex flex-col items-center justify-between rounded-xl border border-slate-200 bg-white p-6 lg:col-span-5 dark:border-slate-800 dark:bg-slate-900">
            <div
              className="h-52 w-52 overflow-hidden rounded-lg border border-slate-200 bg-white p-2 dark:border-slate-700"
              dangerouslySetInnerHTML={{ __html: qrSvg }}
            />
            <div className="mt-5 flex w-full flex-wrap justify-center gap-2">
              <button
                type="button"
                onClick={() => downloadText(qrSvg, 'localbox-qrcode.svg', 'image/svg+xml')}
                className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
              >
                <Download className="h-4 w-4" />
                Download SVG
              </button>
              <button
                type="button"
                onClick={handleDownloadQrPng}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <Download className="h-4 w-4" />
                PNG (1024px)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Checksums & Passwords */}
      {tab === 'security' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 lg:col-span-7 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Web Crypto Checksum Calculator
              </h3>
              <div>
                <input
                  ref={hashFileRef}
                  type="file"
                  className="hidden"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    const buf = await f.arrayBuffer();
                    setHashedFileName(`${f.name} (${formatBytes(f.size)})`);
                    setHashes(await computeHashes(buf));
                    e.target.value = '';
                  }}
                />
                <button
                  type="button"
                  onClick={() => hashFileRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <Upload className="h-3.5 w-3.5" />
                  Hash Local File
                </button>
              </div>
            </div>

            {hashedFileName ? (
              <div className="flex items-center justify-between rounded-lg border border-blue-200 bg-blue-50/70 px-3.5 py-2.5 text-xs dark:border-blue-900/60 dark:bg-blue-950/30">
                <span className="font-medium text-blue-900 dark:text-blue-200">
                  File: {hashedFileName}
                </span>
                <button
                  type="button"
                  onClick={() => setHashedFileName(null)}
                  className="font-medium text-blue-700 hover:underline dark:text-blue-300"
                >
                  Switch to Text
                </button>
              </div>
            ) : (
              <textarea
                rows={3}
                value={hashText}
                onChange={(e) => setHashText(e.target.value)}
                placeholder="Type or paste text to hash locally..."
                className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 font-mono text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            )}

            <div className="divide-y divide-slate-200 rounded-lg border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
              {Object.entries(hashes).map(([algo, val]) => (
                <div key={algo} className="flex items-center justify-between gap-3 px-3.5 py-2.5">
                  <div className="min-w-0">
                    <span className="block text-xs font-semibold text-slate-500 dark:text-slate-400">
                      {algo}
                    </span>
                    <code className="block truncate font-mono text-xs text-slate-900 dark:text-slate-100">
                      {val}
                    </code>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopy(algo, val)}
                    className="shrink-0 rounded-md border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                    aria-label={`Copy ${algo}`}
                  >
                    {copiedKey === algo ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 lg:col-span-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <KeyRound className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  CSPRNG Password Generator
                </h3>
              </div>
              <span className="font-mono text-xs font-medium text-emerald-700 tabular-nums dark:text-emerald-400">
                {entropyBits} bits entropy
              </span>
            </div>

            <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950">
              <code className="flex-1 break-all font-mono text-sm font-medium text-slate-900 dark:text-slate-100">
                {password}
              </code>
              <button
                type="button"
                onClick={() => handleCopy('pw', password)}
                className="shrink-0 rounded-md border border-slate-200 bg-white p-2 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                aria-label="Copy password"
              >
                {copiedKey === 'pw' ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
              </button>
            </div>

            <div>
              <div className="mb-1 flex justify-between text-xs font-medium text-slate-600 dark:text-slate-300">
                <span>Length</span>
                <span className="font-mono tabular-nums">{pwLength} chars</span>
              </div>
              <input
                type="range"
                min={8}
                max={64}
                value={pwLength}
                onChange={(e) => {
                  const len = Number(e.target.value);
                  setPwLength(len);
                  setPassword(generateCryptoPassword(len, pwUpper, pwNumbers, pwSymbols));
                }}
                className="w-full accent-blue-600"
              />
            </div>

            <div className="flex flex-wrap gap-4 text-xs text-slate-700 dark:text-slate-300">
              <label className="inline-flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={pwUpper}
                  onChange={(e) => {
                    setPwUpper(e.target.checked);
                    setPassword(generateCryptoPassword(pwLength, e.target.checked, pwNumbers, pwSymbols));
                  }}
                  className="accent-blue-600"
                />
                A–Z
              </label>
              <label className="inline-flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={pwNumbers}
                  onChange={(e) => {
                    setPwNumbers(e.target.checked);
                    setPassword(generateCryptoPassword(pwLength, pwUpper, e.target.checked, pwSymbols));
                  }}
                  className="accent-blue-600"
                />
                0–9
              </label>
              <label className="inline-flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={pwSymbols}
                  onChange={(e) => {
                    setPwSymbols(e.target.checked);
                    setPassword(generateCryptoPassword(pwLength, pwUpper, pwNumbers, e.target.checked));
                  }}
                  className="accent-blue-600"
                />
                Symbols
              </label>
            </div>

            <button
              type="button"
              onClick={() => setPassword(generateCryptoPassword(pwLength, pwUpper, pwNumbers, pwSymbols))}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
            >
              <RefreshCw className="h-4 w-4" />
              Regenerate Secure Password
            </button>
          </div>
        </div>
      )}

      {/* Tab 3: SVG Optimizer & Base64 */}
      {tab === 'svg' && (
        <div className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-5 lg:col-span-8 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    SVG Cleanup &amp; Minifier
                  </h3>
                  <p className="font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400">
                    {formatBytes(new Blob([svgInput]).size)} → {formatBytes(new Blob([optimizedSvg]).size)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleCopy('svg', optimizedSvg)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
                  >
                    {copiedKey === 'svg' ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                    Copy Minified
                  </button>
                  <button
                    type="button"
                    onClick={() => downloadText(optimizedSvg, 'optimized.svg', 'image/svg+xml')}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Download .svg
                  </button>
                </div>
              </div>
              <textarea
                rows={7}
                value={svgInput}
                onChange={(e) => setSvgInput(e.target.value)}
                spellCheck={false}
                className="w-full rounded-lg border border-slate-200 bg-slate-50/50 p-3 font-mono text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white p-5 lg:col-span-4 dark:border-slate-800 dark:bg-slate-900">
              <p className="mb-3 text-xs font-medium text-slate-500 dark:text-slate-400">Live Vector Preview</p>
              <div
                className="flex h-40 w-40 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950"
                dangerouslySetInnerHTML={{ __html: optimizedSvg }}
              />
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="mb-3 text-sm font-semibold text-slate-900 dark:text-slate-100">
              UTF-8 Base64 &amp; URL Encoder
            </h3>
            <div className="grid gap-4 md:grid-cols-2">
              <textarea
                rows={3}
                value={encodeInput}
                onChange={(e) => setEncodeInput(e.target.value)}
                placeholder="Plain text..."
                className="w-full rounded-lg border border-slate-200 bg-white p-3 font-mono text-xs dark:border-slate-700 dark:bg-slate-950"
              />
              <div className="space-y-2">
                <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-800 dark:bg-slate-950">
                  <code className="truncate font-mono text-xs text-slate-800 dark:text-slate-200">
                    Base64: {base64Encoded}
                  </code>
                  <button
                    type="button"
                    onClick={() => handleCopy('b64', base64Encoded)}
                    className="ml-2 shrink-0 text-xs font-medium text-blue-600 hover:underline"
                  >
                    {copiedKey === 'b64' ? 'Copied' : 'Copy'}
                  </button>
                </div>
                <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-800 dark:bg-slate-950">
                  <code className="truncate font-mono text-xs text-slate-800 dark:text-slate-200">
                    URL: {encodeURIComponent(encodeInput)}
                  </code>
                  <button
                    type="button"
                    onClick={() => handleCopy('url', encodeURIComponent(encodeInput))}
                    className="ml-2 shrink-0 text-xs font-medium text-blue-600 hover:underline"
                  >
                    {copiedKey === 'url' ? 'Copied' : 'Copy'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
