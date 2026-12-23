import React, { useRef, useState } from 'react';
import { ImagePlus, Trash2 } from 'lucide-react';
import { classNames } from '@/utils/format';

interface ImageUploadProps {
  value?: string;
  fileName?: string;
  onChange: (dataUrl?: string, name?: string) => void;
}

const MAX_FILE_BYTES = 2 * 1024 * 1024; // 2 MB

export function ImageUpload({ value, fileName, onChange }: ImageUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const processFile = (file: File) => {
    setError(null);
    if (!file.type.startsWith('image/')) {
      setError('Please select a valid image file (PNG, JPG, or WebP).');
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setError('Image exceeds 2 MB limit. Please upload a smaller photo for LocalStorage.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onChange(reader.result, file.name);
      }
    };
    reader.onerror = () => {
      setError('Failed to read selected image file.');
    };
    reader.readAsDataURL(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) processFile(file);
  };

  return (
    <div className="space-y-2">
      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) processFile(file);
          e.target.value = '';
        }}
      />

      {value ? (
        <div className="relative overflow-hidden rounded-md border cp-divider bg-ivory-200/40 dark:bg-charcoal-850">
          <img
            src={value}
            alt={fileName ?? 'Uploaded evidence'}
            className="h-44 w-full object-cover"
          />
          <div className="flex items-center justify-between border-t cp-divider bg-ivory-50 px-3 py-2 dark:bg-charcoal-900">
            <span className="truncate text-xs font-medium cp-text-secondary">
              {fileName ?? 'Attached photo evidence'}
            </span>
            <button
              type="button"
              onClick={() => onChange(undefined, undefined)}
              className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium text-brick-700 hover:bg-brick-50 dark:text-brick-100 dark:hover:bg-brick-700/25"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Remove
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          className={classNames(
            'flex w-full flex-col items-center justify-center rounded-md border border-dashed px-4 py-6 text-center transition-colors',
            dragging
              ? 'border-emerald-600 bg-emerald-50/50 dark:bg-emerald-950/30'
              : 'border-ivory-400 bg-ivory-50/60 hover:border-emerald-600 hover:bg-ivory-200/40 dark:border-charcoal-600 dark:bg-charcoal-900/50 dark:hover:border-emerald-500',
          )}
        >
          <ImagePlus className="mb-2 h-6 w-6 text-charcoal-500 dark:text-charcoal-400" />
          <span className="text-xs font-semibold cp-text-primary">
            Click to upload or drag photo here
          </span>
          <span className="mt-0.5 text-[11px] cp-text-muted">
            PNG, JPG, WebP up to 2 MB · Stored locally in browser
          </span>
        </button>
      )}
      {error && <p className="text-xs font-medium text-brick-600">{error}</p>}
    </div>
  );
}
