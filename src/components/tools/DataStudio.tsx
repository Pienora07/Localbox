import * as yaml from 'js-yaml';
import { ArrowRightLeft, Check, Copy, Download, Minimize2, Sparkles, Upload } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { copyToClipboard, downloadText, formatBytes } from '../../utils/formatters';

type DataFormat = 'json' | 'csv' | 'yaml';

const SAMPLE_JSON = `{
  "service": "localbox-api",
  "version": "2.4.0",
  "privacy": {
    "uploads": false,
    "telemetry": false,
    "storage": "client-side-only"
  },
  "endpoints": [
    { "id": 1, "name": "PDF Merge", "engine": "pdf-lib", "status": "active" },
    { "id": 2, "name": "Image Optimizer", "engine": "canvas-2d", "status": "active" },
    { "id": 3, "name": "ATS Resume PDF", "engine": "pdf-lib", "status": "active" }
  ]
}`;

const SAMPLE_CSV = `id,name,role,department,salary_usd
101,Ayesha Khan,Staff Engineer,Platform,165000
102,Daniel Weber,Product Designer,Core UX,142000
103,Priya Nair,Data Analyst,Growth,128000`;

const SAMPLE_YAML = `app: localbox
license: MIT
features:
  - pdf_merge
  - image_compress
  - exif_stripper
security:
  server_uploads: false
  offline_ready: true
`;

function parseCsvRows(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        current += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        current += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(current);
      current = '';
    } else if (ch === '\r' && next === '\n') {
      row.push(current);
      rows.push(row);
      row = [];
      current = '';
      i++;
    } else if (ch === '\n' || ch === '\r') {
      row.push(current);
      rows.push(row);
      row = [];
      current = '';
    } else {
      current += ch;
    }
  }
  if (current.length > 0 || row.length > 0) {
    row.push(current);
    rows.push(row);
  }
  return rows.filter((r) => r.some((cell) => cell.trim() !== ''));
}

function csvToObjects(text: string): Record<string, unknown>[] {
  const rows = parseCsvRows(text);
  if (rows.length === 0) return [];
  const headers = rows[0].map((h, i) => h.trim() || `column_${i + 1}`);
  return rows.slice(1).map((r) => {
    const obj: Record<string, unknown> = {};
    headers.forEach((h, idx) => {
      const raw = r[idx] ?? '';
      if (raw === 'true') obj[h] = true;
      else if (raw === 'false') obj[h] = false;
      else if (raw !== '' && !Number.isNaN(Number(raw)) && /^-?\d+(\.\d+)?$/.test(raw.trim())) {
        obj[h] = Number(raw);
      } else {
        obj[h] = raw;
      }
    });
    return obj;
  });
}

function flattenRecord(obj: Record<string, unknown>, prefix = ''): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [key, val] of Object.entries(obj)) {
    const fullKey = prefix ? `${prefix}.${key}` : key;
    if (val !== null && typeof val === 'object' && !Array.isArray(val)) {
      Object.assign(out, flattenRecord(val as Record<string, unknown>, fullKey));
    } else if (Array.isArray(val)) {
      out[fullKey] = JSON.stringify(val);
    } else {
      out[fullKey] = val === null || val === undefined ? '' : String(val);
    }
  }
  return out;
}

function escapeCsvCell(value: string): string {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

function dataToCsv(data: unknown): string {
  const list = Array.isArray(data) ? data : [data];
  const flatRows = list.map((item) =>
    item !== null && typeof item === 'object' && !Array.isArray(item)
      ? flattenRecord(item as Record<string, unknown>)
      : { value: String(item ?? '') }
  );
  const headers = Array.from(new Set(flatRows.flatMap((r) => Object.keys(r))));
  if (headers.length === 0) return '';
  const lines = [headers.map(escapeCsvCell).join(',')];
  for (const row of flatRows) {
    lines.push(headers.map((h) => escapeCsvCell(row[h] ?? '')).join(','));
  }
  return lines.join('\n');
}

function sortObjectKeys(val: unknown): unknown {
  if (Array.isArray(val)) return val.map(sortObjectKeys);
  if (val !== null && typeof val === 'object') {
    return Object.keys(val as Record<string, unknown>)
      .sort((a, b) => a.localeCompare(b))
      .reduce<Record<string, unknown>>((acc, key) => {
        acc[key] = sortObjectKeys((val as Record<string, unknown>)[key]);
        return acc;
      }, {});
  }
  return val;
}

export function DataStudio() {
  const [inputFmt, setInputFmt] = useState<DataFormat>('json');
  const [outputFmt, setOutputFmt] = useState<DataFormat>('yaml');
  const [input, setInput] = useState(SAMPLE_JSON);
  const [indent, setIndent] = useState<2 | 4 | 0>(2);
  const [sortKeys, setSortKeys] = useState(false);
  const [copied, setCopied] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const result = useMemo(() => {
    if (!input.trim()) {
      return { ok: true as const, output: '', parsedCount: 0 };
    }
    try {
      let parsed: unknown;
      if (inputFmt === 'json') {
        parsed = JSON.parse(input);
      } else if (inputFmt === 'yaml') {
        parsed = yaml.load(input);
      } else {
        parsed = csvToObjects(input);
      }

      const normalized = sortKeys ? sortObjectKeys(parsed) : parsed;
      let formatted = '';
      if (outputFmt === 'json') {
        formatted = indent === 0 ? JSON.stringify(normalized) : JSON.stringify(normalized, null, indent);
      } else if (outputFmt === 'yaml') {
        formatted = yaml.dump(normalized, { indent: indent === 0 ? 2 : indent, lineWidth: 100 });
      } else {
        formatted = dataToCsv(normalized);
      }

      const count = Array.isArray(normalized)
        ? normalized.length
        : normalized && typeof normalized === 'object'
        ? Object.keys(normalized as Record<string, unknown>).length
        : 1;

      return { ok: true as const, output: formatted, parsedCount: count };
    } catch (err) {
      return {
        ok: false as const,
        output: '',
        error: err instanceof Error ? err.message : 'Invalid syntax',
      };
    }
  }, [input, inputFmt, outputFmt, indent, sortKeys]);

  const handleFileUpload = async (file: File) => {
    const text = await file.text();
    const ext = file.name.toLowerCase();
    if (ext.endsWith('.csv')) setInputFmt('csv');
    else if (ext.endsWith('.yaml') || ext.endsWith('.yml')) setInputFmt('yaml');
    else setInputFmt('json');
    setInput(text);
  };

  const handleCopy = async () => {
    if (!result.ok || !result.output) return;
    const ok = await copyToClipboard(result.output);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  };

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">From</span>
            <select
              value={inputFmt}
              onChange={(e) => setInputFmt(e.target.value as DataFormat)}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold uppercase text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              <option value="json">JSON</option>
              <option value="csv">CSV</option>
              <option value="yaml">YAML</option>
            </select>
          </div>

          <button
            type="button"
            title="Swap formats using current output"
            onClick={() => {
              if (result.ok && result.output) {
                setInput(result.output);
              }
              setInputFmt(outputFmt);
              setOutputFmt(inputFmt);
            }}
            className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <ArrowRightLeft className="h-3.5 w-3.5" />
          </button>

          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">To</span>
            <select
              value={outputFmt}
              onChange={(e) => setOutputFmt(e.target.value as DataFormat)}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold uppercase text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              <option value="json">JSON</option>
              <option value="yaml">YAML</option>
              <option value="csv">CSV</option>
            </select>
          </div>

          {outputFmt === 'json' && (
            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 dark:border-slate-800 dark:bg-slate-950">
              <button
                type="button"
                onClick={() => setIndent(2)}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium ${
                  indent === 2
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-slate-100'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                <Sparkles className="h-3 w-3" />2 Spaces
              </button>
              <button
                type="button"
                onClick={() => setIndent(4)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium ${
                  indent === 4
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-slate-100'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                4 Spaces
              </button>
              <button
                type="button"
                onClick={() => setIndent(0)}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium ${
                  indent === 0
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-slate-100'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                <Minimize2 className="h-3 w-3" />
                Minify
              </button>
            </div>
          )}

          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300">
            <input
              type="checkbox"
              checked={sortKeys}
              onChange={(e) => setSortKeys(e.target.checked)}
              className="rounded border-slate-300 accent-blue-600"
            />
            Sort keys A–Z
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileRef}
            type="file"
            accept=".json,.csv,.yaml,.yml,.txt"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleFileUpload(f);
              e.target.value = '';
            }}
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <Upload className="h-3.5 w-3.5" />
            Import File
          </button>
          <button
            type="button"
            onClick={() => {
              setInputFmt('json');
              setInput(SAMPLE_JSON);
            }}
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            JSON Sample
          </button>
          <button
            type="button"
            onClick={() => {
              setInputFmt('csv');
              setInput(SAMPLE_CSV);
            }}
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            CSV Sample
          </button>
          <button
            type="button"
            onClick={() => {
              setInputFmt('yaml');
              setInput(SAMPLE_YAML);
            }}
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            YAML Sample
          </button>
        </div>
      </div>

      {/* Split Editors */}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between border-b border-slate-200 px-4 py-2.5 dark:border-slate-800">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
              Input ({inputFmt})
            </span>
            <span className="font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400">
              {input.split('\n').length} lines · {formatBytes(new Blob([input]).size)}
            </span>
          </div>
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            spellCheck={false}
            placeholder={`Paste ${inputFmt.toUpperCase()} here...`}
            className="min-h-[420px] w-full resize-y bg-transparent p-4 font-mono text-xs leading-relaxed text-slate-900 focus:outline-none dark:text-slate-100"
          />
        </div>

        <div className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between border-b border-slate-200 px-4 py-2 dark:border-slate-800">
            <div className="flex items-center gap-3">
              <span className="text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
                Output ({outputFmt})
              </span>
              {result.ok ? (
                <span className="text-xs font-medium text-emerald-700 tabular-nums dark:text-emerald-400">
                  Valid · {result.parsedCount} {Array.isArray(result) ? 'items' : 'entries'}
                </span>
              ) : (
                <span className="text-xs font-medium text-red-600 dark:text-red-400">
                  Syntax error
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={!result.ok || !result.output}
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
              <button
                type="button"
                disabled={!result.ok || !result.output}
                onClick={() =>
                  result.ok &&
                  downloadText(result.output, `localbox-export.${outputFmt}`, 'text/plain;charset=utf-8')
                }
                className="inline-flex items-center gap-1.5 rounded-md bg-blue-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-40"
              >
                <Download className="h-3.5 w-3.5" />
                .{outputFmt}
              </button>
            </div>
          </div>

          {result.ok ? (
            <textarea
              readOnly
              value={result.output}
              spellCheck={false}
              className="min-h-[420px] w-full resize-y bg-slate-50/50 p-4 font-mono text-xs leading-relaxed text-slate-900 focus:outline-none dark:bg-slate-950/50 dark:text-slate-100"
            />
          ) : (
            <div className="min-h-[420px] bg-red-50/40 p-5 dark:bg-red-950/20">
              <p className="text-sm font-semibold text-red-700 dark:text-red-400">
                Could not parse {inputFmt.toUpperCase()}
              </p>
              <pre className="mt-2 whitespace-pre-wrap rounded-lg border border-red-200 bg-white p-3 font-mono text-xs text-red-700 dark:border-red-900/50 dark:bg-slate-950 dark:text-red-300">
                {result.error}
              </pre>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
