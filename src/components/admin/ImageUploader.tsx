'use client';

import { useRef, useState } from 'react';
import { Upload, X, ImageIcon, Loader2 } from 'lucide-react';
import { api, ApiClientError } from '@/lib/client';
import { useToast } from '@/components/ui/Toast';
import { cn } from '@/lib/utils';

interface ImageUploaderProps {
  value: string | null;
  onChange: (url: string | null) => void;
  label?: string;
  hint?: string;
  aspect?: 'poster' | 'square' | 'wide';
  className?: string;
}

const ASPECTS = {
  poster: 'aspect-[3/4]',
  square: 'aspect-square',
  wide: 'aspect-[16/9]',
};

/**
 * Selector de imagen del CMS: sube al volumen persistente vía /api/uploads y
 * también admite pegar una URL existente.
 */
export function ImageUploader({
  value,
  onChange,
  label = 'Imagen',
  hint,
  aspect = 'wide',
  className,
}: ImageUploaderProps) {
  const toast = useToast();
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [dragging, setDragging] = useState(false);

  async function upload(file: File) {
    setUploading(true);
    try {
      const { url } = await api.upload(file);
      onChange(url);
      toast.success('Imagen subida');
    } catch (err) {
      toast.error(
        'No se pudo subir la imagen',
        err instanceof ApiClientError ? err.message : undefined,
      );
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  }

  return (
    <div className={className}>
      <span className="field-label">{label}</span>

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          const file = e.dataTransfer.files?.[0];
          if (file) void upload(file);
        }}
        className={cn(
          'relative overflow-hidden rounded-xl border border-dashed transition-colors',
          ASPECTS[aspect],
          dragging ? 'border-blood-500 bg-blood-900/20' : 'border-ink-line bg-ink-soft',
        )}
      >
        {value ? (
          <>
            <img src={value} alt="Vista previa" className="h-full w-full object-cover" />
            <button
              type="button"
              onClick={() => onChange(null)}
              aria-label="Quitar imagen"
              className="absolute right-2 top-2 rounded-full bg-ink/90 p-2 text-bone-muted backdrop-blur transition-colors hover:text-blood-300"
            >
              <X className="h-4 w-4" />
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={uploading}
            className="flex h-full w-full flex-col items-center justify-center gap-2 p-6 text-center text-bone-dim transition-colors hover:text-bone"
          >
            {uploading ? (
              <Loader2 className="h-7 w-7 animate-spin text-blood-400" />
            ) : (
              <ImageIcon className="h-7 w-7" />
            )}
            <span className="font-cond text-xs uppercase tracking-[0.16em]">
              {uploading ? 'Subiendo…' : 'Arrastrá o elegí una imagen'}
            </span>
            <span className="text-[11px]">JPG, PNG, WEBP o AVIF · máx. 6 MB</span>
          </button>
        )}
      </div>

      <div className="mt-2 flex gap-2">
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
          className="inline-flex items-center gap-1.5 rounded-full border border-ink-line px-3 py-1.5 font-cond text-[11px] uppercase tracking-[0.14em] text-bone-muted transition-colors hover:border-blood-600 hover:text-bone disabled:opacity-50"
        >
          <Upload className="h-3 w-3" /> Subir archivo
        </button>
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void upload(file);
          }}
        />
      </div>

      <input
        type="url"
        value={value ?? ''}
        onChange={(e) => onChange(e.target.value || null)}
        placeholder="…o pegá una URL de imagen"
        className="field mt-2 py-2 text-sm"
      />

      {hint && <p className="mt-1.5 text-xs text-bone-dim">{hint}</p>}
    </div>
  );
}
