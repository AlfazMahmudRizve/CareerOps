'use client';

import { Upload, CheckCircle2, AlertCircle, X } from 'lucide-react';
import { useState, useCallback, useRef } from 'react';
import { cn } from '@/lib/utils';

const MAX_PDF_BYTES = 5 * 1024 * 1024;

interface FileUploadProps {
  onFileSelect: (file: File | null) => void;
  selectedLabel?: string | null;
}

export function FileUpload({ onFileSelect, selectedLabel }: FileUploadProps) {
  const [isDragOver, setIsDragOver] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const activeName = fileName || selectedLabel || null;

  const validateAndSelect = useCallback(
    (file: File) => {
      setValidationError(null);
      const isPdf =
        file.type === 'application/pdf' ||
        file.name.toLowerCase().endsWith('.pdf');
      if (!isPdf) {
        setValidationError('Only .pdf resume files are supported.');
        return;
      }
      if (file.size === 0) {
        setValidationError('The selected PDF file is empty.');
        return;
      }
      if (file.size > MAX_PDF_BYTES) {
        setValidationError('PDF exceeds the 5 MB limit. Please upload a smaller file.');
        return;
      }

      setFileName(file.name);
      onFileSelect(file);
    },
    [onFileSelect],
  );

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  };

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragOver(false);
      const file = e.dataTransfer.files?.[0];
      if (file) validateAndSelect(file);
    },
    [validateAndSelect],
  );

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) validateAndSelect(file);
    // Reset input value so re-uploading an edited file with the same name fires onChange
    e.target.value = '';
  };

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation();
    setFileName(null);
    setValidationError(null);
    onFileSelect(null);
  };

  return (
    <div className="space-y-2">
      <input
        id="optimize-resume-file"
        type="file"
        ref={fileInputRef}
        tabIndex={-1}
        onChange={handleFileChange}
        className="sr-only"
        accept=".pdf,application/pdf"
        aria-label="Upload PDF resume"
      />
      <div
        role="button"
        tabIndex={0}
        aria-label={activeName ? `Selected resume: ${activeName}. Click to replace.` : 'Upload PDF resume'}
        onClick={() => fileInputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            fileInputRef.current?.click();
          }
        }}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={cn(
          'relative flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-8 sm:p-10 text-center transition-colors cursor-pointer hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500',
          isDragOver ? 'border-emerald-400 bg-emerald-500/10' : 'border-zinc-700',
          activeName ? 'border-emerald-500/50 bg-emerald-500/5' : '',
          validationError ? 'border-red-500/50 bg-red-500/5' : '',
        )}
      >
        {activeName ? (
          <div className="flex flex-col items-center">
            <CheckCircle2 className="h-10 w-10 text-emerald-400 mb-3" />
            <p className="text-base font-semibold text-emerald-400">Resume Ready</p>
            <p className="text-xs text-zinc-300 mt-1 break-all max-w-xs">{activeName}</p>
            <div className="mt-3 flex items-center gap-3">
              <span className="text-xs text-zinc-400 underline">Click to replace</span>
              <button
                type="button"
                onClick={handleClear}
                aria-label="Remove selected resume"
                className="inline-flex items-center gap-1 text-xs text-zinc-400 hover:text-red-400 px-2 py-1 rounded bg-zinc-900 border border-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
              >
                <X className="h-3 w-3" /> Clear
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-zinc-900 border border-zinc-800">
              <Upload className="h-6 w-6 text-emerald-400" />
            </div>
            <p className="text-base font-semibold text-white">Upload your PDF Resume</p>
            <p className="mt-1.5 text-xs text-zinc-400">
              Drag &amp; drop or click to browse &middot; Text-based PDF up to 5 MB
            </p>
          </>
        )}
      </div>

      {validationError && (
        <div
          role="alert"
          className="flex items-center gap-2 text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2"
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{validationError}</span>
        </div>
      )}
    </div>
  );
}
