import { Download, Plus, RotateCcw, Trash2, Upload } from 'lucide-react';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { useEffect, useRef, useState } from 'react';
import { downloadBlob, downloadText } from '../../utils/formatters';

interface ExperienceItem {
  id: string;
  role: string;
  company: string;
  period: string;
  bullets: string;
}

interface EducationItem {
  id: string;
  degree: string;
  school: string;
  period: string;
}

interface ResumeData {
  fullName: string;
  headline: string;
  email: string;
  phone: string;
  location: string;
  links: string;
  summary: string;
  skills: string;
  experience: ExperienceItem[];
  education: EducationItem[];
}

const STORAGE_KEY = 'localbox_ats_resume_v1';

const SAMPLE_RESUME: ResumeData = {
  fullName: 'Amina Tariq',
  headline: 'Senior Full-Stack Software Engineer',
  email: 'amina.tariq@example.com',
  phone: '+1 (415) 555-0194',
  location: 'San Francisco, CA',
  links: 'github.com/aminatariq · linkedin.com/in/aminatariq',
  summary:
    'Full-stack engineer with 6+ years building low-latency web applications, privacy-first client tools, and scalable TypeScript APIs. Reduced bundle sizes by 42% and led platform migrations serving 1.2M monthly active users.',
  skills:
    'TypeScript, React, Next.js, Node.js, PostgreSQL, Tailwind CSS, WebAssembly, Docker, CI/CD, Automated Testing',
  experience: [
    {
      id: 'exp-1',
      role: 'Senior Software Engineer',
      company: 'Northstar Systems',
      period: '2023 – Present',
      bullets:
        'Architected a client-side document processing pipeline handling 80,000+ daily files with zero server storage.\nCut P95 page load latency from 2.1s to 640ms via code-splitting and edge caching.\nMentored 4 engineers and standardized TypeScript strict-mode guidelines across 12 repositories.',
    },
    {
      id: 'exp-2',
      role: 'Software Engineer',
      company: 'MetricFlow Labs',
      period: '2020 – 2023',
      bullets:
        'Built real-time analytics dashboards in React and PostgreSQL processing 4M+ daily events.\nAutomated end-to-end regression testing, lowering production release hotfixes by 58%.',
    },
  ],
  education: [
    {
      id: 'edu-1',
      degree: 'B.S. in Computer Science',
      school: 'University of California, Davis',
      period: '2016 – 2020',
    },
  ],
};

function wrapLines(text: string, maxWidth: number, fontSize: number, font: { widthOfTextAtSize: (t: string, s: number) => number }): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = words[0];
  for (let i = 1; i < words.length; i++) {
    const candidate = `${current} ${words[i]}`;
    if (font.widthOfTextAtSize(candidate, fontSize) <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = words[i];
    }
  }
  lines.push(current);
  return lines;
}

export function ResumeBuilder() {
  const [data, setData] = useState<ResumeData>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) return JSON.parse(saved) as ResumeData;
    } catch {
      // ignore invalid storage
    }
    return SAMPLE_RESUME;
  });
  const [isExporting, setIsExporting] = useState(false);
  const importRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // ignore quota error
    }
  }, [data]);

  const handleDownloadPdf = async () => {
    setIsExporting(true);
    try {
      const doc = await PDFDocument.create();
      const fontRegular = await doc.embedFont(StandardFonts.Helvetica);
      const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);

      const pageW = 612; // US Letter
      const pageH = 792;
      const margin = 46;
      const contentW = pageW - margin * 2;
      let page = doc.addPage([pageW, pageH]);
      let y = pageH - margin;

      const ensureSpace = (needed: number) => {
        if (y - needed < margin) {
          page = doc.addPage([pageW, pageH]);
          y = pageH - margin;
        }
      };

      const drawSectionTitle = (title: string) => {
        ensureSpace(28);
        y -= 10;
        page.drawText(title.toUpperCase(), {
          x: margin,
          y,
          size: 10,
          font: fontBold,
          color: rgb(0.12, 0.25, 0.55),
        });
        y -= 5;
        page.drawLine({
          start: { x: margin, y },
          end: { x: pageW - margin, y },
          thickness: 0.75,
          color: rgb(0.8, 0.84, 0.9),
        });
        y -= 14;
      };

      // Header
      page.drawText(data.fullName || 'Your Name', {
        x: margin,
        y,
        size: 20,
        font: fontBold,
        color: rgb(0.06, 0.09, 0.16),
      });
      y -= 18;

      if (data.headline.trim()) {
        page.drawText(data.headline, {
          x: margin,
          y,
          size: 11.5,
          font: fontRegular,
          color: rgb(0.25, 0.32, 0.42),
        });
        y -= 15;
      }

      const contactParts = [data.email, data.phone, data.location, data.links]
        .map((s) => s.trim())
        .filter(Boolean)
        .join('  |  ');
      if (contactParts) {
        for (const line of wrapLines(contactParts, contentW, 9.5, fontRegular)) {
          page.drawText(line, {
            x: margin,
            y,
            size: 9.5,
            font: fontRegular,
            color: rgb(0.32, 0.38, 0.48),
          });
          y -= 13;
        }
      }

      // Summary
      if (data.summary.trim()) {
        drawSectionTitle('Summary');
        for (const line of wrapLines(data.summary, contentW, 10, fontRegular)) {
          ensureSpace(15);
          page.drawText(line, { x: margin, y, size: 10, font: fontRegular, color: rgb(0.12, 0.16, 0.23) });
          y -= 14;
        }
      }

      // Experience
      if (data.experience.length > 0) {
        drawSectionTitle('Experience');
        for (const exp of data.experience) {
          ensureSpace(34);
          const roleLine = `${exp.role}${exp.company ? ` — ${exp.company}` : ''}`;
          page.drawText(roleLine, { x: margin, y, size: 10.5, font: fontBold, color: rgb(0.07, 0.1, 0.17) });
          if (exp.period.trim()) {
            const pW = fontRegular.widthOfTextAtSize(exp.period, 9.5);
            page.drawText(exp.period, {
              x: pageW - margin - pW,
              y,
              size: 9.5,
              font: fontRegular,
              color: rgb(0.35, 0.41, 0.5),
            });
          }
          y -= 14;

          const bullets = exp.bullets
            .split('\n')
            .map((b) => b.replace(/^[•\-*]\s*/, '').trim())
            .filter(Boolean);
          for (const bullet of bullets) {
            const wrapped = wrapLines(bullet, contentW - 14, 9.8, fontRegular);
            wrapped.forEach((line, idx) => {
              ensureSpace(14);
              if (idx === 0) {
                page.drawText('•', { x: margin + 3, y, size: 9.8, font: fontBold, color: rgb(0.2, 0.25, 0.35) });
              }
              page.drawText(line, {
                x: margin + 14,
                y,
                size: 9.8,
                font: fontRegular,
                color: rgb(0.15, 0.19, 0.26),
              });
              y -= 13.5;
            });
          }
          y -= 6;
        }
      }

      // Education
      if (data.education.length > 0) {
        drawSectionTitle('Education');
        for (const edu of data.education) {
          ensureSpace(24);
          page.drawText(edu.degree, { x: margin, y, size: 10.5, font: fontBold, color: rgb(0.07, 0.1, 0.17) });
          if (edu.period.trim()) {
            const pW = fontRegular.widthOfTextAtSize(edu.period, 9.5);
            page.drawText(edu.period, {
              x: pageW - margin - pW,
              y,
              size: 9.5,
              font: fontRegular,
              color: rgb(0.35, 0.41, 0.5),
            });
          }
          y -= 13;
          if (edu.school.trim()) {
            page.drawText(edu.school, { x: margin, y, size: 9.8, font: fontRegular, color: rgb(0.25, 0.31, 0.4) });
            y -= 15;
          }
        }
      }

      // Skills
      if (data.skills.trim()) {
        drawSectionTitle('Skills');
        for (const line of wrapLines(data.skills, contentW, 10, fontRegular)) {
          ensureSpace(15);
          page.drawText(line, { x: margin, y, size: 10, font: fontRegular, color: rgb(0.15, 0.19, 0.26) });
          y -= 14;
        }
      }

      const bytes = await doc.save();
      const safeName = (data.fullName || 'resume').toLowerCase().replace(/[^a-z0-9]+/g, '-');
      downloadBlob(new Blob([new Uint8Array(bytes)], { type: 'application/pdf' }), `${safeName}-ats-resume.pdf`);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div>
          <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Zero-Paywall ATS Resume Exporter
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Draft auto-saves in your browser · Exports clean, text-selectable PDF with zero watermarks
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={importRef}
            type="file"
            accept="application/json"
            className="hidden"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              try {
                const parsed = JSON.parse(await f.text()) as ResumeData;
                if (parsed && typeof parsed.fullName === 'string') setData(parsed);
              } catch {
                // ignore bad json
              }
              e.target.value = '';
            }}
          />
          <button
            type="button"
            onClick={() => importRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <Upload className="h-3.5 w-3.5" />
            Import JSON
          </button>
          <button
            type="button"
            onClick={() => downloadText(JSON.stringify(data, null, 2), 'resume-backup.json', 'application/json')}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            Backup JSON
          </button>
          <button
            type="button"
            onClick={() => setData(SAMPLE_RESUME)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Sample
          </button>
          <button
            type="button"
            disabled={isExporting}
            onClick={handleDownloadPdf}
            className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700 disabled:opacity-50"
          >
            <Download className="h-4 w-4" />
            {isExporting ? 'Generating PDF...' : 'Download ATS PDF'}
          </button>
        </div>
      </div>

      {/* Split Editor & Document Preview */}
      <div className="grid gap-6 xl:grid-cols-12">
        {/* Form Column */}
        <div className="space-y-5 rounded-xl border border-slate-200 bg-white p-5 xl:col-span-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">Full Name</label>
              <input
                type="text"
                value={data.fullName}
                onChange={(e) => setData({ ...data, fullName: e.target.value })}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">Target Role</label>
              <input
                type="text"
                value={data.headline}
                onChange={(e) => setData({ ...data, headline: e.target.value })}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">Email</label>
              <input
                type="email"
                value={data.email}
                onChange={(e) => setData({ ...data, email: e.target.value })}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">Phone</label>
              <input
                type="text"
                value={data.phone}
                onChange={(e) => setData({ ...data, phone: e.target.value })}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">Location</label>
              <input
                type="text"
                value={data.location}
                onChange={(e) => setData({ ...data, location: e.target.value })}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">Portfolio / GitHub</label>
              <input
                type="text"
                value={data.links}
                onChange={(e) => setData({ ...data, links: e.target.value })}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">Professional Summary</label>
            <textarea
              rows={3}
              value={data.summary}
              onChange={(e) => setData({ ...data, summary: e.target.value })}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>

          <div className="space-y-3 border-t border-slate-200 pt-4 dark:border-slate-800">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Experience</h3>
              <button
                type="button"
                onClick={() =>
                  setData({
                    ...data,
                    experience: [
                      ...data.experience,
                      { id: crypto.randomUUID(), role: 'Role Title', company: 'Company', period: '2024 – Present', bullets: 'Delivered key outcome with measurable metrics.' },
                    ],
                  })
                }
                className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Role
              </button>
            </div>
            {data.experience.map((exp, idx) => (
              <div key={exp.id} className="space-y-2 border-b border-slate-200 pb-4 last:border-b-0 dark:border-slate-800">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-slate-500">Position {idx + 1}</span>
                  <button
                    type="button"
                    onClick={() =>
                      setData({ ...data, experience: data.experience.filter((item) => item.id !== exp.id) })
                    }
                    className="rounded p-1 text-slate-400 hover:text-red-600"
                    aria-label="Remove position"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="grid gap-2 sm:grid-cols-3">
                  <input
                    type="text"
                    placeholder="Role"
                    value={exp.role}
                    onChange={(e) =>
                      setData({
                        ...data,
                        experience: data.experience.map((item) =>
                          item.id === exp.id ? { ...item, role: e.target.value } : item
                        ),
                      })
                    }
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950"
                  />
                  <input
                    type="text"
                    placeholder="Company"
                    value={exp.company}
                    onChange={(e) =>
                      setData({
                        ...data,
                        experience: data.experience.map((item) =>
                          item.id === exp.id ? { ...item, company: e.target.value } : item
                        ),
                      })
                    }
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950"
                  />
                  <input
                    type="text"
                    placeholder="2023 – Present"
                    value={exp.period}
                    onChange={(e) =>
                      setData({
                        ...data,
                        experience: data.experience.map((item) =>
                          item.id === exp.id ? { ...item, period: e.target.value } : item
                        ),
                      })
                    }
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950"
                  />
                </div>
                <textarea
                  rows={3}
                  placeholder="One achievement bullet per line"
                  value={exp.bullets}
                  onChange={(e) =>
                    setData({
                      ...data,
                      experience: data.experience.map((item) =>
                        item.id === exp.id ? { ...item, bullets: e.target.value } : item
                      ),
                    })
                  }
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs leading-relaxed dark:border-slate-700 dark:bg-slate-950"
                />
              </div>
            ))}
          </div>

          <div className="space-y-3 border-t border-slate-200 pt-4 dark:border-slate-800">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Education</h3>
              <button
                type="button"
                onClick={() =>
                  setData({
                    ...data,
                    education: [...data.education, { id: crypto.randomUUID(), degree: 'Degree', school: 'University', period: '2020 – 2024' }],
                  })
                }
                className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Education
              </button>
            </div>
            {data.education.map((edu) => (
              <div key={edu.id} className="grid gap-2 sm:grid-cols-12">
                <input
                  type="text"
                  placeholder="Degree"
                  value={edu.degree}
                  onChange={(e) =>
                    setData({
                      ...data,
                      education: data.education.map((item) =>
                        item.id === edu.id ? { ...item, degree: e.target.value } : item
                      ),
                    })
                  }
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs sm:col-span-5 dark:border-slate-700 dark:bg-slate-950"
                />
                <input
                  type="text"
                  placeholder="University"
                  value={edu.school}
                  onChange={(e) =>
                    setData({
                      ...data,
                      education: data.education.map((item) =>
                        item.id === edu.id ? { ...item, school: e.target.value } : item
                      ),
                    })
                  }
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs sm:col-span-4 dark:border-slate-700 dark:bg-slate-950"
                />
                <input
                  type="text"
                  placeholder="Years"
                  value={edu.period}
                  onChange={(e) =>
                    setData({
                      ...data,
                      education: data.education.map((item) =>
                        item.id === edu.id ? { ...item, period: e.target.value } : item
                      ),
                    })
                  }
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs sm:col-span-2 dark:border-slate-700 dark:bg-slate-950"
                />
                <button
                  type="button"
                  onClick={() =>
                    setData({ ...data, education: data.education.filter((item) => item.id !== edu.id) })
                  }
                  aria-label="Remove education"
                  className="flex items-center justify-center rounded text-slate-400 hover:text-red-600 sm:col-span-1"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>

          <div className="border-t border-slate-200 pt-4 dark:border-slate-800">
            <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
              Skills (comma separated)
            </label>
            <textarea
              rows={2}
              value={data.skills}
              onChange={(e) => setData({ ...data, skills: e.target.value })}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>
        </div>

        {/* Live ATS Paper Preview */}
        <div className="xl:col-span-6">
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-slate-900 shadow-xs dark:border-slate-800">
            <div className="border-b border-slate-200 pb-4">
              <h2 className="text-2xl font-bold tracking-tight text-slate-950">
                {data.fullName || 'Your Name'}
              </h2>
              {data.headline && <p className="mt-0.5 text-sm font-medium text-slate-600">{data.headline}</p>}
              <p className="mt-2 text-xs text-slate-500">
                {[data.email, data.phone, data.location, data.links].filter(Boolean).join(' · ')}
              </p>
            </div>

            {data.summary && (
              <div className="mt-5">
                <h3 className="border-b border-slate-200 pb-1 text-xs font-bold tracking-wider text-blue-800 uppercase">
                  Summary
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-700">{data.summary}</p>
              </div>
            )}

            {data.experience.length > 0 && (
              <div className="mt-5">
                <h3 className="border-b border-slate-200 pb-1 text-xs font-bold tracking-wider text-blue-800 uppercase">
                  Experience
                </h3>
                <div className="mt-3 space-y-4">
                  {data.experience.map((exp) => (
                    <div key={exp.id}>
                      <div className="flex items-baseline justify-between gap-2">
                        <p className="text-xs font-bold text-slate-900">
                          {exp.role}
                          {exp.company ? ` — ${exp.company}` : ''}
                        </p>
                        <span className="shrink-0 text-xs text-slate-500 tabular-nums">{exp.period}</span>
                      </div>
                      <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs leading-relaxed text-slate-700">
                        {exp.bullets
                          .split('\n')
                          .map((b) => b.replace(/^[•\-*]\s*/, '').trim())
                          .filter(Boolean)
                          .map((line, i) => (
                            <li key={i}>{line}</li>
                          ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {data.education.length > 0 && (
              <div className="mt-5">
                <h3 className="border-b border-slate-200 pb-1 text-xs font-bold tracking-wider text-blue-800 uppercase">
                  Education
                </h3>
                <div className="mt-2.5 space-y-2">
                  {data.education.map((edu) => (
                    <div key={edu.id} className="flex items-baseline justify-between gap-2">
                      <div>
                        <p className="text-xs font-bold text-slate-900">{edu.degree}</p>
                        <p className="text-xs text-slate-600">{edu.school}</p>
                      </div>
                      <span className="shrink-0 text-xs text-slate-500 tabular-nums">{edu.period}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {data.skills && (
              <div className="mt-5">
                <h3 className="border-b border-slate-200 pb-1 text-xs font-bold tracking-wider text-blue-800 uppercase">
                  Skills
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-700">{data.skills}</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
