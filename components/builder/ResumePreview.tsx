'use client';

import { PDFViewer } from '@react-pdf/renderer';
import { type ResumeData } from './ResumeForm';
import { useState } from 'react';
import { Eye, Info, Download, Loader2 } from 'lucide-react';
import { ExecutiveTemplate, type PaperSize } from '../pdf/ExecutiveTemplate';
import { ErrorBoundary } from '../ui/ErrorBoundary';

interface ResumePreviewProps {
  data: ResumeData;
  onResetDraft?: () => void;
}

export function ResumePreview({ data, onResetDraft }: ResumePreviewProps) {
  const [atsMode, setAtsMode] = useState(false);
  const [paperSize, setPaperSize] = useState<PaperSize>('LETTER');
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  const handleDownloadPdf = async () => {
    setIsDownloading(true);
    setDownloadError(null);
    try {
      const { pdf } = await import('@react-pdf/renderer');
      const blob = await pdf(
        <ExecutiveTemplate data={data} paperSize={paperSize} />,
      ).toBlob();
      const url = URL.createObjectURL(blob);
      const safeName = (data.fullName || 'ATS_Resume')
        .replace(/[^a-zA-Z0-9_-]+/g, '_')
        .replace(/^_+|_+$/g, '');
      const a = document.createElement('a');
      a.href = url;
      a.download = `${safeName || 'ATS_Resume'}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 5_000);
    } catch (err) {
      console.error('[ResumePreview] PDF export failed:', err);
      setDownloadError('Could not generate PDF. Try switching to ATS Text Mode or removing any uploaded photo.');
    } finally {
      setIsDownloading(false);
    }
  };

  const experience = Array.isArray(data?.experience) ? data.experience : [];
  const education = Array.isArray(data?.education) ? data.education : [];
  const projects = Array.isArray(data?.projects) ? data.projects : [];
  const certifications = Array.isArray(data?.certifications) ? data.certifications : [];

  return (
    <div className="flex h-full flex-col bg-muted/30">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800 bg-background px-4 py-3">
        <div className="flex items-center gap-3">
          <h2 className="text-sm font-semibold flex items-center gap-2 text-zinc-100">
            <Eye className="w-4 h-4 text-emerald-400" /> Live Preview
          </h2>
          <div className="inline-flex rounded-md border border-zinc-800 bg-zinc-900 p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setPaperSize('LETTER')}
              className={`px-2 py-1 rounded transition-colors ${
                paperSize === 'LETTER'
                  ? 'bg-zinc-700 text-white font-semibold'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              US Letter
            </button>
            <button
              type="button"
              onClick={() => setPaperSize('A4')}
              className={`px-2 py-1 rounded transition-colors ${
                paperSize === 'A4'
                  ? 'bg-zinc-700 text-white font-semibold'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              A4
            </button>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="group relative flex items-center">
            <button
              type="button"
              aria-label="What is ATS plain-text mode?"
              className="p-1 text-zinc-400 hover:text-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 rounded"
            >
              <Info className="w-3.5 h-3.5" />
            </button>
            <div className="invisible group-hover:visible group-focus-within:visible absolute top-full right-0 mt-2 w-64 p-3 bg-zinc-900 border border-zinc-700 text-zinc-200 text-xs rounded-lg shadow-xl z-50">
              <p className="font-semibold mb-1 text-white">What is ATS Mode?</p>
              <p className="text-zinc-400 leading-relaxed">
                ATS Mode shows the linear plain-text extraction order that Workday, Taleo, and Greenhouse parsers read. If it reads cleanly here, it parses cleanly in an ATS.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className={`text-xs font-medium ${atsMode ? 'text-emerald-400' : 'text-zinc-400'}`}>
              ATS Text
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={atsMode}
              aria-label="Toggle ATS plain-text preview mode"
              onClick={() => setAtsMode(!atsMode)}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950 ${
                atsMode ? 'bg-emerald-500' : 'bg-zinc-700'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  atsMode ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          <button
            type="button"
            onClick={handleDownloadPdf}
            disabled={isDownloading}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-zinc-950 font-bold text-xs transition-colors shadow-sm"
          >
            {isDownloading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Download className="w-3.5 h-3.5" />
            )}
            Download ATS PDF
          </button>
        </div>
      </div>

      {downloadError && (
        <div role="alert" className="px-4 py-2 bg-red-500/10 border-b border-red-500/20 text-xs text-red-300">
          {downloadError}
        </div>
      )}

      {/* Content */}
      <div className="flex-1 overflow-hidden">
        {atsMode ? (
          <div className="h-full overflow-y-auto p-6 sm:p-8 font-mono text-xs sm:text-sm bg-white text-black whitespace-pre-wrap leading-relaxed shadow-inner">
            {`NAME: ${data.fullName || ''}
${data.professionalTitle ? `TITLE: ${data.professionalTitle}\n` : ''}CONTACT: ${[data.email, data.phone, data.linkedin, data.portfolio].filter(Boolean).join(' | ')}

PROFESSIONAL SUMMARY
====================================
${data.summary || ''}

WORK EXPERIENCE
====================================
${experience
  .map(
    (exp) => `${(exp.company || '').toUpperCase()} | ${exp.role || ''}
${exp.startDate || ''} - ${exp.endDate || ''}
${exp.description || ''}`,
  )
  .join('\n\n')}

SKILLS
====================================
${data.skills || ''}

EDUCATION
====================================
${education
  .map(
    (edu) => `${(edu.school || '').toUpperCase()} | ${edu.degree || ''}
${edu.startDate || ''} - ${edu.endDate || ''}
${edu.description || ''}`,
  )
  .join('\n\n')}

PROJECTS
====================================
${projects
  .map(
    (proj) => `${(proj.title || '').toUpperCase()} | ${proj.techStack || ''}
${proj.link ? `Link: ${proj.link}\n` : ''}${proj.description || ''}`,
  )
  .join('\n\n')}

CERTIFICATIONS
====================================
${certifications
  .map((cert) => `${(cert.name || '').toUpperCase()} | ${cert.issuer || ''} | ${cert.date || ''}`)
  .join('\n')}`}
          </div>
        ) : (
          <ErrorBoundary
            title="PDF Preview Error"
            description="Your browser encountered an error rendering the inline PDF preview. You can still click Download ATS PDF above or switch to ATS Text mode."
            onResetDraft={onResetDraft}
          >
            <PDFViewer className="h-full w-full border-none min-h-[500px]">
              <ExecutiveTemplate data={data} paperSize={paperSize} />
            </PDFViewer>
          </ErrorBoundary>
        )}
      </div>
    </div>
  );
}
