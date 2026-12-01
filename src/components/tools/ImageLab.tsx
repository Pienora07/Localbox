import JSZip from 'jszip';
import { Download, Eye, FolderArchive, ShieldCheck, Trash2, Upload, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { downloadBlob, formatBytes } from '../../utils/formatters';

type OutputFormat = 'image/webp' | 'image/jpeg' | 'image/png';

interface ProcessedImage {
  id: string;
  originalName: string;
  originalSize: number;
  originalWidth: number;
  originalHeight: number;
  originalUrl: string;
  file: File;
  outputSize: number;
  outputWidth: number;
  outputHeight: number;
  outputUrl: string;
  outputBlob: Blob | null;
  outputFilename: string;
}

const FORMAT_EXT: Record<OutputFormat, string> = {
  'image/webp': 'webp',
  'image/jpeg': 'jpg',
  'image/png': 'png',
};

async function compressSingleImage(
  file: File,
  originalUrl: string,
  format: OutputFormat,
  quality: number,
  maxWidth: number | null
): Promise<{
  width: number;
  height: number;
  outWidth: number;
  outHeight: number;
  blob: Blob;
  url: string;
}> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const origW = img.naturalWidth;
      const origH = img.naturalHeight;
      let targetW = origW;
      let targetH = origH;

      if (maxWidth && origW > maxWidth) {
        const ratio = maxWidth / origW;
        targetW = Math.round(origW * ratio);
        targetH = Math.round(origH * ratio);
      }

      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Canvas context unavailable'));
        return;
      }

      if (format === 'image/jpeg') {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, targetW, targetH);
      }
      // Drawing onto HTML5 Canvas automatically strips all camera/GPS EXIF metadata
      ctx.drawImage(img, 0, 0, targetW, targetH);

      canvas.toBlob(
        (blob) => {
          if (!blob) {
            reject(new Error('Compression failed'));
            return;
          }
          resolve({
            width: origW,
            height: origH,
            outWidth: targetW,
            outHeight: targetH,
            blob,
            url: URL.createObjectURL(blob),
          });
        },
        format,
        format === 'image/png' ? undefined : quality / 100
      );
    };
    img.onerror = () => reject(new Error('Invalid image file'));
    img.src = originalUrl;
  });
}

export function ImageLab() {
  const [format, setFormat] = useState<OutputFormat>('image/webp');
  const [quality, setQuality] = useState(82);
  const [maxWidth, setMaxWidth] = useState<number | null>(1920);
  const [items, setItems] = useState<ProcessedImage[]>([]);
  const [inspectItem, setInspectItem] = useState<ProcessedImage | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      items.forEach((item) => {
        URL.revokeObjectURL(item.originalUrl);
        if (item.outputUrl) URL.revokeObjectURL(item.outputUrl);
      });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const reprocessAll = async (
    targetList: ProcessedImage[],
    nextFormat: OutputFormat,
    nextQuality: number,
    nextMaxWidth: number | null
  ) => {
    if (targetList.length === 0) return;
    setIsProcessing(true);
    try {
      const updated = await Promise.all(
        targetList.map(async (item) => {
          if (item.outputUrl) URL.revokeObjectURL(item.outputUrl);
          const res = await compressSingleImage(
            item.file,
            item.originalUrl,
            nextFormat,
            nextQuality,
            nextMaxWidth
          );
          const base = item.originalName.replace(/\.[^.]+$/, '');
          return {
            ...item,
            originalWidth: res.width,
            originalHeight: res.height,
            outputWidth: res.outWidth,
            outputHeight: res.outHeight,
            outputSize: res.blob.size,
            outputBlob: res.blob,
            outputUrl: res.url,
            outputFilename: `${base}.${FORMAT_EXT[nextFormat]}`,
          };
        })
      );
      setItems(updated);
      if (inspectItem) {
        const refreshed = updated.find((u) => u.id === inspectItem.id) || null;
        setInspectItem(refreshed);
      }
    } finally {
      setIsProcessing(false);
    }
  };

  const handleFiles = async (fileList: FileList | File[]) => {
    const incoming = Array.from(fileList).filter((f) => f.type.startsWith('image/'));
    if (incoming.length === 0) return;
    setIsProcessing(true);
    try {
      const newEntries: ProcessedImage[] = await Promise.all(
        incoming.map(async (file) => {
          const origUrl = URL.createObjectURL(file);
          const res = await compressSingleImage(file, origUrl, format, quality, maxWidth);
          const base = file.name.replace(/\.[^.]+$/, '');
          return {
            id: crypto.randomUUID(),
            originalName: file.name,
            originalSize: file.size,
            originalWidth: res.width,
            originalHeight: res.height,
            originalUrl: origUrl,
            file,
            outputSize: res.blob.size,
            outputWidth: res.outWidth,
            outputHeight: res.outHeight,
            outputUrl: res.url,
            outputBlob: res.blob,
            outputFilename: `${base}.${FORMAT_EXT[format]}`,
          };
        })
      );
      setItems((prev) => [...prev, ...newEntries]);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleCreateSample = async () => {
    const canvas = document.createElement('canvas');
    canvas.width = 2400;
    canvas.height = 1500;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const grad = ctx.createLinearGradient(0, 0, 2400, 1500);
    grad.addColorStop(0, '#0f172a');
    grad.addColorStop(0.5, '#1d4ed8');
    grad.addColorStop(1, '#0ea5e9');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 2400, 1500);

    for (let i = 0; i < 18; i++) {
      ctx.fillStyle = `rgba(255,255,255,${0.03 + (i % 4) * 0.02})`;
      ctx.beginPath();
      ctx.arc(200 + i * 120, 400 + (i % 3) * 260, 180 + (i % 5) * 40, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 84px sans-serif';
    ctx.fillText('High-Res Sample Asset (2400×1500)', 160, 740);
    ctx.font = '40px sans-serif';
    ctx.fillStyle = '#bfdbfe';
    ctx.fillText('Adjust quality, max width, or format to inspect instant byte savings', 160, 820);

    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
    if (blob) {
      await handleFiles([new File([blob], 'sample-landscape-2400px.png', { type: 'image/png' })]);
    }
  };

  const handleDownloadAllZip = async () => {
    if (items.length === 0) return;
    const zip = new JSZip();
    for (const item of items) {
      if (item.outputBlob) {
        zip.file(item.outputFilename, item.outputBlob);
      }
    }
    const zipBlob = await zip.generateAsync({ type: 'blob' });
    downloadBlob(zipBlob, 'localbox-optimized-images.zip');
  };

  const totalOrig = items.reduce((acc, i) => acc + i.originalSize, 0);
  const totalOut = items.reduce((acc, i) => acc + i.outputSize, 0);
  const totalSavedPct = totalOrig > 0 ? Math.round(((totalOrig - totalOut) / totalOrig) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center gap-5">
          <div>
            <span className="mb-1.5 block text-xs font-medium text-slate-500 dark:text-slate-400">
              Output Format
            </span>
            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 dark:border-slate-800 dark:bg-slate-950">
              {(['image/webp', 'image/jpeg', 'image/png'] as OutputFormat[]).map((fmt) => (
                <button
                  key={fmt}
                  type="button"
                  onClick={() => {
                    setFormat(fmt);
                    reprocessAll(items, fmt, quality, maxWidth);
                  }}
                  className={`rounded-md px-3 py-1 text-xs font-medium uppercase transition-colors ${
                    format === fmt
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-slate-100'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                  }`}
                >
                  {FORMAT_EXT[fmt]}
                </button>
              ))}
            </div>
          </div>

          <div className="min-w-[170px]">
            <div className="mb-1.5 flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
              <span>Quality</span>
              <span className="font-mono text-slate-900 tabular-nums dark:text-slate-100">
                {format === 'image/png' ? 'Lossless' : `${quality}%`}
              </span>
            </div>
            <input
              type="range"
              min={15}
              max={100}
              step={1}
              disabled={format === 'image/png'}
              value={quality}
              onChange={(e) => {
                const next = Number(e.target.value);
                setQuality(next);
              }}
              onMouseUp={() => reprocessAll(items, format, quality, maxWidth)}
              onTouchEnd={() => reprocessAll(items, format, quality, maxWidth)}
              onKeyUp={() => reprocessAll(items, format, quality, maxWidth)}
              className="w-full accent-blue-600 disabled:opacity-40"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-500 dark:text-slate-400">
              Max Width
            </label>
            <select
              value={maxWidth ?? 'orig'}
              onChange={(e) => {
                const val = e.target.value === 'orig' ? null : Number(e.target.value);
                setMaxWidth(val);
                reprocessAll(items, format, quality, val);
              }}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              <option value="orig">Original size</option>
              <option value={2560}>2560 px</option>
              <option value={1920}>1920 px (Full HD)</option>
              <option value={1280}>1280 px (Web Hero)</option>
              <option value={800}>800 px (Blog / Thumb)</option>
            </select>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
            <ShieldCheck className="h-4 w-4 shrink-0" />
            <span>EXIF &amp; GPS stripped</span>
          </div>
          <button
            type="button"
            onClick={handleCreateSample}
            className="whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            Load Sample Image
          </button>
        </div>
      </div>

      {/* Dropzone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          handleFiles(e.dataTransfer.files);
        }}
        onClick={() => fileInputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            fileInputRef.current?.click();
          }
        }}
        className={`cursor-pointer rounded-xl border border-dashed p-8 text-center transition-colors ${
          isDragging
            ? 'border-blue-600 bg-blue-50/70 dark:border-blue-500 dark:bg-blue-950/30'
            : 'border-slate-300 bg-white hover:border-slate-400 dark:border-slate-700 dark:bg-slate-900 dark:hover:border-slate-600'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            if (e.target.files) handleFiles(e.target.files);
            e.target.value = '';
          }}
        />
        <Upload className="mx-auto h-7 w-7 text-slate-400 dark:text-slate-500" />
        <p className="mt-3 text-sm font-medium text-slate-900 dark:text-slate-100">
          Drop PNG, JPG, WebP, or GIF images here to compress &amp; strip metadata
        </p>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Batch processing runs locally via Canvas · Zero uploads
        </p>
      </div>

      {/* Results Table */}
      {items.length > 0 && (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
            <div className="text-sm text-slate-600 dark:text-slate-300">
              <span className="font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                {items.length}
              </span>{' '}
              image{items.length === 1 ? '' : 's'} ·{' '}
              <span className="font-mono text-xs tabular-nums">
                {formatBytes(totalOrig)} → {formatBytes(totalOut)}
              </span>{' '}
              <span className="font-mono text-xs font-semibold text-emerald-700 tabular-nums dark:text-emerald-400">
                ({totalSavedPct >= 0 ? `-${totalSavedPct}%` : `+${Math.abs(totalSavedPct)}%`})
              </span>
              {isProcessing && <span className="ml-2 text-xs text-blue-600">Updating...</span>}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  items.forEach((i) => {
                    URL.revokeObjectURL(i.originalUrl);
                    if (i.outputUrl) URL.revokeObjectURL(i.outputUrl);
                  });
                  setItems([]);
                  setInspectItem(null);
                }}
                className="rounded-lg px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
              >
                Clear Queue
              </button>
              <button
                type="button"
                onClick={handleDownloadAllZip}
                className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700"
              >
                <FolderArchive className="h-4 w-4" />
                Download All (.zip)
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500 dark:border-slate-800 dark:bg-slate-950/50 dark:text-slate-400">
                <tr>
                  <th className="px-5 py-2.5">File</th>
                  <th className="px-4 py-2.5 text-right">Dimensions</th>
                  <th className="px-4 py-2.5 text-right">Original</th>
                  <th className="px-4 py-2.5 text-right">Compressed</th>
                  <th className="px-4 py-2.5 text-right">Delta</th>
                  <th className="px-5 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {items.map((item) => {
                  const pct = Math.round(((item.originalSize - item.outputSize) / item.originalSize) * 100);
                  return (
                    <tr
                      key={item.id}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                    >
                      <td className="px-5 py-2.5">
                        <div className="flex items-center gap-3">
                          <img
                            src={item.outputUrl || item.originalUrl}
                            alt={item.originalName}
                            className="h-9 w-9 shrink-0 rounded border border-slate-200 object-cover dark:border-slate-700"
                          />
                          <div className="min-w-0">
                            <p className="max-w-[220px] truncate font-medium text-slate-900 dark:text-slate-100">
                              {item.outputFilename}
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400">EXIF removed</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono text-xs text-slate-600 tabular-nums dark:text-slate-300">
                        {item.outputWidth}×{item.outputHeight}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400">
                        {formatBytes(item.originalSize)}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono text-xs font-medium text-slate-900 tabular-nums dark:text-slate-100">
                        {formatBytes(item.outputSize)}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono text-xs font-semibold tabular-nums">
                        <span
                          className={
                            pct >= 0
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-amber-700 dark:text-amber-400'
                          }
                        >
                          {pct >= 0 ? `-${pct}%` : `+${Math.abs(pct)}%`}
                        </span>
                      </td>
                      <td className="px-5 py-2.5 text-right">
                        <div className="inline-flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => setInspectItem(item)}
                            title="Inspect quality comparison"
                            aria-label={`Inspect ${item.originalName}`}
                            className="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => item.outputBlob && downloadBlob(item.outputBlob, item.outputFilename)}
                            title="Download optimized image"
                            aria-label={`Download ${item.outputFilename}`}
                            className="rounded p-1.5 text-blue-600 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-950/50"
                          >
                            <Download className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              URL.revokeObjectURL(item.originalUrl);
                              if (item.outputUrl) URL.revokeObjectURL(item.outputUrl);
                              setItems((prev) => prev.filter((p) => p.id !== item.id));
                              if (inspectItem?.id === item.id) setInspectItem(null);
                            }}
                            aria-label={`Remove ${item.originalName}`}
                            className="rounded p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/50 dark:hover:text-red-400"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Side-by-Side Inspector */}
      {inspectItem && (
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Visual Quality Comparison — {inspectItem.outputFilename}
              </h3>
              <p className="text-xs font-mono text-slate-500 tabular-nums dark:text-slate-400">
                Original {formatBytes(inspectItem.originalSize)} vs Compressed {formatBytes(inspectItem.outputSize)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setInspectItem(null)}
              aria-label="Close comparison"
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <p className="mb-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                Original ({inspectItem.originalWidth}×{inspectItem.originalHeight} · {formatBytes(inspectItem.originalSize)})
              </p>
              <div className="overflow-hidden rounded-lg border border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-950">
                <img
                  src={inspectItem.originalUrl}
                  alt="Original"
                  className="max-h-72 w-full object-contain"
                />
              </div>
            </div>
            <div>
              <p className="mb-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                Compressed ({inspectItem.outputWidth}×{inspectItem.outputHeight} · {formatBytes(inspectItem.outputSize)})
              </p>
              <div className="overflow-hidden rounded-lg border border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-950">
                <img
                  src={inspectItem.outputUrl}
                  alt="Compressed"
                  className="max-h-72 w-full object-contain"
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
