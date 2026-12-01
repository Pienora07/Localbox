import JSZip from 'jszip';
import {
  ArrowDown,
  ArrowUp,
  Download,
  FileImage,
  FilePlus2,
  FileText,
  FolderArchive,
  RotateCw,
  Scissors,
  Trash2,
  Upload,
} from 'lucide-react';
import { PDFDocument, StandardFonts, degrees, rgb } from 'pdf-lib';
import { useRef, useState } from 'react';
import { downloadBlob, formatBytes, parsePageRanges } from '../../utils/formatters';

type PdfMode = 'merge' | 'split' | 'img2pdf';

interface LoadedPdfItem {
  id: string;
  name: string;
  size: number;
  pageCount: number;
  bytes: Uint8Array;
}

interface LoadedImageItem {
  id: string;
  name: string;
  size: number;
  width: number;
  height: number;
  previewUrl: string;
  file: File;
}

async function createSamplePdfBytes(title: string, pages: number): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);
  const fontRegular = await doc.embedFont(StandardFonts.Helvetica);

  for (let i = 1; i <= pages; i++) {
    const page = doc.addPage([595.28, 841.89]);
    page.drawText(title, {
      x: 56,
      y: 760,
      size: 20,
      font: fontBold,
      color: rgb(0.08, 0.12, 0.2),
    });
    page.drawText(`Sample Page ${i} of ${pages} — Generated locally inside your browser`, {
      x: 56,
      y: 730,
      size: 11,
      font: fontRegular,
      color: rgb(0.35, 0.42, 0.52),
    });
    page.drawRectangle({
      x: 56,
      y: 620,
      width: 483,
      height: 80,
      borderColor: rgb(0.82, 0.85, 0.9),
      borderWidth: 1,
      color: rgb(0.97, 0.98, 0.99),
    });
    page.drawText('Zero server uploads. Processed locally with pdf-lib.', {
      x: 72,
      y: 656,
      size: 11,
      font: fontRegular,
      color: rgb(0.15, 0.25, 0.45),
    });
  }
  const saved = await doc.save();
  return new Uint8Array(saved);
}

export function PdfStudio() {
  const [mode, setMode] = useState<PdfMode>('merge');
  const [mergeList, setMergeList] = useState<LoadedPdfItem[]>([]);
  const [mergeRotation, setMergeRotation] = useState<0 | 90 | 180 | 270>(0);

  const [splitPdf, setSplitPdf] = useState<LoadedPdfItem | null>(null);
  const [pageRangeInput, setPageRangeInput] = useState('1-2');

  const [imageList, setImageList] = useState<LoadedImageItem[]>([]);
  const [pageSizeOption, setPageSizeOption] = useState<'a4' | 'letter' | 'fit'>('a4');
  const [marginOption, setMarginOption] = useState<0 | 24 | 48>(24);

  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handlePdfFiles = async (files: FileList | File[]) => {
    setErrorMsg(null);
    setStatusMsg(null);
    const incoming = Array.from(files).filter(
      (f) => f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf')
    );
    if (incoming.length === 0) {
      setErrorMsg('Please select valid .pdf files.');
      return;
    }

    try {
      if (mode === 'split') {
        const file = incoming[0];
        const buffer = await file.arrayBuffer();
        const bytes = new Uint8Array(buffer);
        const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
        const count = doc.getPageCount();
        setSplitPdf({
          id: crypto.randomUUID(),
          name: file.name,
          size: file.size,
          pageCount: count,
          bytes,
        });
        setPageRangeInput(count > 1 ? `1-${Math.min(2, count)}` : '1');
        return;
      }

      const loaded: LoadedPdfItem[] = [];
      for (const file of incoming) {
        const buffer = await file.arrayBuffer();
        const bytes = new Uint8Array(buffer);
        const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
        loaded.push({
          id: crypto.randomUUID(),
          name: file.name,
          size: file.size,
          pageCount: doc.getPageCount(),
          bytes,
        });
      }
      setMergeList((prev) => [...prev, ...loaded]);
    } catch {
      setErrorMsg('Could not read one of the PDF files. Ensure it is not password-locked or corrupted.');
    }
  };

  const handleImageFiles = async (files: FileList | File[]) => {
    setErrorMsg(null);
    setStatusMsg(null);
    const incoming = Array.from(files).filter((f) => f.type.startsWith('image/'));
    if (incoming.length === 0) {
      setErrorMsg('Please select valid PNG, JPG, or WebP image files.');
      return;
    }

    const loaded: LoadedImageItem[] = [];
    for (const file of incoming) {
      const previewUrl = URL.createObjectURL(file);
      const dims = await new Promise<{ width: number; height: number }>((resolve) => {
        const img = new Image();
        img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
        img.onerror = () => resolve({ width: 800, height: 600 });
        img.src = previewUrl;
      });
      loaded.push({
        id: crypto.randomUUID(),
        name: file.name,
        size: file.size,
        width: dims.width,
        height: dims.height,
        previewUrl,
        file,
      });
    }
    setImageList((prev) => [...prev, ...loaded]);
  };

  const loadSampleData = async () => {
    setErrorMsg(null);
    setStatusMsg(null);
    setIsProcessing(true);
    try {
      if (mode === 'merge') {
        const p1 = await createSamplePdfBytes('Quarterly Financial Brief', 2);
        const p2 = await createSamplePdfBytes('Operations Appendix', 2);
        setMergeList([
          { id: crypto.randomUUID(), name: 'Quarterly-Financial-Brief.pdf', size: p1.byteLength, pageCount: 2, bytes: p1 },
          { id: crypto.randomUUID(), name: 'Operations-Appendix.pdf', size: p2.byteLength, pageCount: 2, bytes: p2 },
        ]);
        setStatusMsg('Loaded 2 sample PDFs ready to merge.');
      } else if (mode === 'split') {
        const p = await createSamplePdfBytes('Annual Product Report', 4);
        setSplitPdf({
          id: crypto.randomUUID(),
          name: 'Annual-Product-Report.pdf',
          size: p.byteLength,
          pageCount: 4,
          bytes: p,
        });
        setPageRangeInput('1-2, 4');
        setStatusMsg('Loaded 4-page sample PDF ready to split.');
      } else {
        const canvas = document.createElement('canvas');
        canvas.width = 1200;
        canvas.height = 800;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const grad = ctx.createLinearGradient(0, 0, 1200, 800);
          grad.addColorStop(0, '#1e3a8a');
          grad.addColorStop(1, '#2563eb');
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, 1200, 800);
          ctx.fillStyle = '#ffffff';
          ctx.font = 'bold 54px sans-serif';
          ctx.fillText('LocalBox Sample Scan', 90, 380);
          ctx.font = '28px sans-serif';
          ctx.fillStyle = '#dbeafe';
          ctx.fillText('Converted to PDF locally with zero uploads', 90, 440);
        }
        const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/png'));
        if (blob) {
          const sampleFile = new File([blob], 'sample-scan-01.png', { type: 'image/png' });
          await handleImageFiles([sampleFile]);
          setStatusMsg('Generated sample PNG image ready to export as PDF.');
        }
      }
    } finally {
      setIsProcessing(false);
    }
  };

  const handleMergeAndDownload = async () => {
    if (mergeList.length === 0) return;
    setIsProcessing(true);
    setErrorMsg(null);
    try {
      const merged = await PDFDocument.create();
      for (const item of mergeList) {
        const src = await PDFDocument.load(item.bytes, { ignoreEncryption: true });
        const copiedPages = await merged.copyPages(src, src.getPageIndices());
        for (const page of copiedPages) {
          if (mergeRotation !== 0) {
            const current = page.getRotation().angle;
            page.setRotation(degrees((current + mergeRotation) % 360));
          }
          merged.addPage(page);
        }
      }
      const out = await merged.save();
      const blob = new Blob([new Uint8Array(out)], { type: 'application/pdf' });
      downloadBlob(blob, 'localbox-merged.pdf');
      setStatusMsg(`Merged ${mergeList.length} files (${merged.getPageCount()} pages, ${formatBytes(blob.size)}).`);
    } catch {
      setErrorMsg('Failed to merge PDFs. Please verify all files are valid.');
    } finally {
      setIsProcessing(false);
    }
  };

  const selectedIndices = splitPdf ? parsePageRanges(pageRangeInput, splitPdf.pageCount) : [];

  const handleExtractRange = async () => {
    if (!splitPdf || selectedIndices.length === 0) {
      setErrorMsg('Enter a valid page range (e.g. 1-2, 4).');
      return;
    }
    setIsProcessing(true);
    setErrorMsg(null);
    try {
      const src = await PDFDocument.load(splitPdf.bytes, { ignoreEncryption: true });
      const outDoc = await PDFDocument.create();
      const copied = await outDoc.copyPages(src, selectedIndices);
      copied.forEach((p) => outDoc.addPage(p));
      const out = await outDoc.save();
      const blob = new Blob([new Uint8Array(out)], { type: 'application/pdf' });
      const baseName = splitPdf.name.replace(/\.pdf$/i, '');
      downloadBlob(blob, `${baseName}-extracted.pdf`);
      setStatusMsg(`Extracted ${selectedIndices.length} page(s) (${formatBytes(blob.size)}).`);
    } catch {
      setErrorMsg('Failed to extract pages from this PDF.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSplitAllToZip = async () => {
    if (!splitPdf) return;
    setIsProcessing(true);
    setErrorMsg(null);
    try {
      const src = await PDFDocument.load(splitPdf.bytes, { ignoreEncryption: true });
      const zip = new JSZip();
      const baseName = splitPdf.name.replace(/\.pdf$/i, '');
      const total = src.getPageCount();
      for (let i = 0; i < total; i++) {
        const single = await PDFDocument.create();
        const [page] = await single.copyPages(src, [i]);
        single.addPage(page);
        const bytes = await single.save();
        const padded = String(i + 1).padStart(2, '0');
        zip.file(`${baseName}-page-${padded}.pdf`, new Uint8Array(bytes));
      }
      const zipBlob = await zip.generateAsync({ type: 'blob' });
      downloadBlob(zipBlob, `${baseName}-split-pages.zip`);
      setStatusMsg(`Split ${total} pages into a ZIP archive (${formatBytes(zipBlob.size)}).`);
    } catch {
      setErrorMsg('Failed to split pages into ZIP.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleImagesToPdf = async () => {
    if (imageList.length === 0) return;
    setIsProcessing(true);
    setErrorMsg(null);
    try {
      const doc = await PDFDocument.create();
      for (const item of imageList) {
        const isJpeg = item.file.type === 'image/jpeg' || /\.jpe?g$/i.test(item.name);
        let embedded;
        if (isJpeg) {
          const buf = await item.file.arrayBuffer();
          embedded = await doc.embedJpg(new Uint8Array(buf));
        } else {
          // Convert PNG, WebP, or BMP via Canvas to clean PNG bytes for pdf-lib
          const pngBytes = await new Promise<Uint8Array>((resolve, reject) => {
            const img = new Image();
            img.onload = () => {
              const c = document.createElement('canvas');
              c.width = img.naturalWidth;
              c.height = img.naturalHeight;
              const ctx = c.getContext('2d');
              if (!ctx) return reject(new Error('No canvas context'));
              ctx.drawImage(img, 0, 0);
              c.toBlob(async (b) => {
                if (!b) return reject(new Error('Blob failed'));
                resolve(new Uint8Array(await b.arrayBuffer()));
              }, 'image/png');
            };
            img.onerror = () => reject(new Error('Image decode failed'));
            img.src = item.previewUrl;
          });
          embedded = await doc.embedPng(pngBytes);
        }

        const margin = pageSizeOption === 'fit' ? 0 : marginOption;
        let pageW = embedded.width;
        let pageH = embedded.height;
        if (pageSizeOption === 'a4') {
          pageW = 595.28;
          pageH = 841.89;
        } else if (pageSizeOption === 'letter') {
          pageW = 612;
          pageH = 792;
        }

        const page = doc.addPage([pageW, pageH]);
        const availW = Math.max(10, pageW - margin * 2);
        const availH = Math.max(10, pageH - margin * 2);
        const scale = Math.min(availW / embedded.width, availH / embedded.height);
        const drawW = embedded.width * scale;
        const drawH = embedded.height * scale;
        page.drawImage(embedded, {
          x: (pageW - drawW) / 2,
          y: (pageH - drawH) / 2,
          width: drawW,
          height: drawH,
        });
      }

      const out = await doc.save();
      const blob = new Blob([new Uint8Array(out)], { type: 'application/pdf' });
      downloadBlob(blob, 'localbox-images.pdf');
      setStatusMsg(`Created ${imageList.length}-page PDF (${formatBytes(blob.size)}).`);
    } catch {
      setErrorMsg('Failed to convert images to PDF.');
    } finally {
      setIsProcessing(false);
    }
  };

  const moveItem = <T,>(arr: T[], idx: number, dir: -1 | 1): T[] => {
    const target = idx + dir;
    if (target < 0 || target >= arr.length) return arr;
    const copy = [...arr];
    const [item] = copy.splice(idx, 1);
    copy.splice(target, 0, item);
    return copy;
  };

  const totalMergePages = mergeList.reduce((acc, item) => acc + item.pageCount, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-slate-900">
          <button
            type="button"
            onClick={() => {
              setMode('merge');
              setErrorMsg(null);
              setStatusMsg(null);
            }}
            className={`inline-flex items-center gap-2 whitespace-nowrap rounded-md px-3.5 py-2 text-sm font-medium transition-colors ${
              mode === 'merge'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-slate-100'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            <FilePlus2 className="h-4 w-4" />
            Merge PDFs
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('split');
              setErrorMsg(null);
              setStatusMsg(null);
            }}
            className={`inline-flex items-center gap-2 whitespace-nowrap rounded-md px-3.5 py-2 text-sm font-medium transition-colors ${
              mode === 'split'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-slate-100'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            <Scissors className="h-4 w-4" />
            Split &amp; Extract
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('img2pdf');
              setErrorMsg(null);
              setStatusMsg(null);
            }}
            className={`inline-flex items-center gap-2 whitespace-nowrap rounded-md px-3.5 py-2 text-sm font-medium transition-colors ${
              mode === 'img2pdf'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-slate-100'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            <FileImage className="h-4 w-4" />
            Images to PDF
          </button>
        </div>

        <button
          type="button"
          onClick={loadSampleData}
          disabled={isProcessing}
          className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          Load Sample {mode === 'img2pdf' ? 'Image' : 'PDF'}
        </button>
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
          if (mode === 'img2pdf') {
            handleImageFiles(e.dataTransfer.files);
          } else {
            handlePdfFiles(e.dataTransfer.files);
          }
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
          className="hidden"
          accept={mode === 'img2pdf' ? 'image/png,image/jpeg,image/webp' : 'application/pdf,.pdf'}
          multiple={mode !== 'split'}
          onChange={(e) => {
            if (!e.target.files) return;
            if (mode === 'img2pdf') {
              handleImageFiles(e.target.files);
            } else {
              handlePdfFiles(e.target.files);
            }
            e.target.value = '';
          }}
        />
        <Upload className="mx-auto h-7 w-7 text-slate-400 dark:text-slate-500" />
        <p className="mt-3 text-sm font-medium text-slate-900 dark:text-slate-100">
          {mode === 'merge' && 'Drop multiple PDF files here or click to browse'}
          {mode === 'split' && 'Drop a PDF file here to extract pages or split into individual PDFs'}
          {mode === 'img2pdf' && 'Drop PNG, JPG, or WebP images here to compile into a PDF'}
        </p>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Processed locally in browser memory · Zero file size cap · No server upload
        </p>
      </div>

      {errorMsg && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
          {errorMsg}
        </div>
      )}

      {statusMsg && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300">
          {statusMsg}
        </div>
      )}

      {/* Mode 1: Merge */}
      {mode === 'merge' && mergeList.length > 0 && (
        <div className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
            <div className="text-sm text-slate-600 dark:text-slate-300">
              <span className="font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                {mergeList.length}
              </span>{' '}
              files ·{' '}
              <span className="font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                {totalMergePages}
              </span>{' '}
              total pages
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300">
                <RotateCw className="h-3.5 w-3.5" />
                Rotate all
                <select
                  value={mergeRotation}
                  onChange={(e) => setMergeRotation(Number(e.target.value) as 0 | 90 | 180 | 270)}
                  className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  <option value={0}>0° (Original)</option>
                  <option value={90}>90° CW</option>
                  <option value={180}>180°</option>
                  <option value={270}>270° CCW</option>
                </select>
              </label>

              <button
                type="button"
                onClick={() => setMergeList([])}
                className="rounded-lg px-3 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
              >
                Clear
              </button>

              <button
                type="button"
                onClick={handleMergeAndDownload}
                disabled={isProcessing}
                className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700 disabled:opacity-50"
              >
                <Download className="h-4 w-4" />
                {isProcessing ? 'Merging...' : 'Merge & Download PDF'}
              </button>
            </div>
          </div>

          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {mergeList.map((item, idx) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-4 px-5 py-3 text-sm hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="w-6 text-xs font-mono text-slate-400 tabular-nums">{idx + 1}.</span>
                  <FileText className="h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" />
                  <span className="truncate font-medium text-slate-900 dark:text-slate-100">{item.name}</span>
                </div>

                <div className="flex shrink-0 items-center gap-5">
                  <span className="text-xs font-mono text-slate-500 tabular-nums dark:text-slate-400">
                    {item.pageCount} {item.pageCount === 1 ? 'page' : 'pages'} · {formatBytes(item.size)}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      aria-label={`Move ${item.name} up`}
                      disabled={idx === 0}
                      onClick={() => setMergeList((prev) => moveItem(prev, idx, -1))}
                      className="rounded p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30 dark:hover:bg-slate-800"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Move ${item.name} down`}
                      disabled={idx === mergeList.length - 1}
                      onClick={() => setMergeList((prev) => moveItem(prev, idx, 1))}
                      className="rounded p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30 dark:hover:bg-slate-800"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Remove ${item.name}`}
                      onClick={() => setMergeList((prev) => prev.filter((p) => p.id !== item.id))}
                      className="rounded p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/50 dark:hover:text-red-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Mode 2: Split */}
      {mode === 'split' && splitPdf && (
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4 dark:border-slate-800">
            <div className="flex items-center gap-3">
              <FileText className="h-5 w-5 text-blue-600 dark:text-blue-400" />
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{splitPdf.name}</p>
                <p className="text-xs font-mono text-slate-500 tabular-nums dark:text-slate-400">
                  {splitPdf.pageCount} pages · {formatBytes(splitPdf.size)}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setSplitPdf(null)}
              className="rounded-lg px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
            >
              Remove File
            </button>
          </div>

          <div className="mt-5 grid gap-6 md:grid-cols-2">
            <div className="space-y-3">
              <label className="block text-sm font-medium text-slate-900 dark:text-slate-100">
                Extract specific pages (e.g. <code className="font-mono text-xs">1-3, 5</code>)
              </label>
              <input
                type="text"
                value={pageRangeInput}
                onChange={(e) => setPageRangeInput(e.target.value)}
                placeholder="1-2, 4"
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 font-mono text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
              <p className="text-xs text-slate-500 tabular-nums dark:text-slate-400">
                Selected: {selectedIndices.length} of {splitPdf.pageCount} pages
                {selectedIndices.length > 0 && ` (${selectedIndices.map((i) => i + 1).join(', ')})`}
              </p>
              <button
                type="button"
                onClick={handleExtractRange}
                disabled={isProcessing || selectedIndices.length === 0}
                className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700 disabled:opacity-50"
              >
                <Scissors className="h-4 w-4" />
                Extract Selected Pages
              </button>
            </div>

            <div className="space-y-3 border-t border-slate-200 pt-5 md:border-t-0 md:border-l md:pt-0 md:pl-6 dark:border-slate-800">
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                Burst all pages into separate PDFs
              </p>
              <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                Exports every single page ({splitPdf.pageCount} files) bundled inside one clean ZIP archive.
              </p>
              <button
                type="button"
                onClick={handleSplitAllToZip}
                disabled={isProcessing}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
              >
                <FolderArchive className="h-4 w-4" />
                Split All into .ZIP
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Mode 3: Images to PDF */}
      {mode === 'img2pdf' && imageList.length > 0 && (
        <div className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
            <div className="flex flex-wrap items-center gap-4">
              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300">
                Page Size
                <select
                  value={pageSizeOption}
                  onChange={(e) => setPageSizeOption(e.target.value as 'a4' | 'letter' | 'fit')}
                  className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  <option value="a4">A4 (210 × 297 mm)</option>
                  <option value="letter">US Letter (8.5 × 11 in)</option>
                  <option value="fit">Fit to Image</option>
                </select>
              </label>

              {pageSizeOption !== 'fit' && (
                <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300">
                  Margin
                  <select
                    value={marginOption}
                    onChange={(e) => setMarginOption(Number(e.target.value) as 0 | 24 | 48)}
                    className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  >
                    <option value={0}>None (Edge-to-edge)</option>
                    <option value={24}>Compact (24pt)</option>
                    <option value={48}>Standard (48pt)</option>
                  </select>
                </label>
              )}
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  imageList.forEach((img) => URL.revokeObjectURL(img.previewUrl));
                  setImageList([]);
                }}
                className="rounded-lg px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
              >
                Clear
              </button>
              <button
                type="button"
                onClick={handleImagesToPdf}
                disabled={isProcessing}
                className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700 disabled:opacity-50"
              >
                <Download className="h-4 w-4" />
                {isProcessing ? 'Building PDF...' : 'Export PDF'}
              </button>
            </div>
          </div>

          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {imageList.map((img, idx) => (
              <div
                key={img.id}
                className="flex items-center justify-between gap-4 px-5 py-2.5 text-sm hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="w-6 text-xs font-mono text-slate-400 tabular-nums">{idx + 1}.</span>
                  <img
                    src={img.previewUrl}
                    alt={img.name}
                    className="h-9 w-9 shrink-0 rounded border border-slate-200 object-cover dark:border-slate-700"
                  />
                  <span className="truncate font-medium text-slate-900 dark:text-slate-100">{img.name}</span>
                </div>

                <div className="flex shrink-0 items-center gap-5">
                  <span className="text-xs font-mono text-slate-500 tabular-nums dark:text-slate-400">
                    {img.width}×{img.height} · {formatBytes(img.size)}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      aria-label={`Move ${img.name} up`}
                      disabled={idx === 0}
                      onClick={() => setImageList((prev) => moveItem(prev, idx, -1))}
                      className="rounded p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30 dark:hover:bg-slate-800"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Move ${img.name} down`}
                      disabled={idx === imageList.length - 1}
                      onClick={() => setImageList((prev) => moveItem(prev, idx, 1))}
                      className="rounded p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30 dark:hover:bg-slate-800"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Remove ${img.name}`}
                      onClick={() => {
                        URL.revokeObjectURL(img.previewUrl);
                        setImageList((prev) => prev.filter((item) => item.id !== img.id));
                      }}
                      className="rounded p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/50 dark:hover:text-red-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
