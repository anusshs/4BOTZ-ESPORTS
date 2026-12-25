import { useRef, useState, type DragEvent } from 'react';
import { FolderOpen, Image as ImageIcon, Trash2, UploadCloud, X } from 'lucide-react';
import { useEsportsData } from '../../context/EsportsDataContext';
import { useAuth } from '../../context/AuthContext';
import { uploadEsportsImage } from '../../services/esportsService';
import type { LinkedEntityType, MediaCategory } from '../../types/esports';
import { validateImageFile } from '../../utils/validation';
import { SafeImage } from '../SafeImage';

interface ImageUploadFieldProps {
  label: string;
  value: string;
  onChange: (url: string) => void;
  category: MediaCategory;
  linkedEntityType: LinkedEntityType;
  linkedEntityId?: string;
  placeholder?: string;
  helperText?: string;
  published?: boolean;
}

export function ImageUploadField({
  label,
  value,
  onChange,
  category,
  linkedEntityType,
  linkedEntityId,
  placeholder = 'Upload image or paste URL…',
  helperText,
  published = true,
}: ImageUploadFieldProps) {
  const { user } = useAuth();
  const { mediaItems } = useEsportsData();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [dragActive, setDragActive] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [showPicker, setShowPicker] = useState(false);

  const uploadFile = async (file: File | null) => {
    setError(null);
    if (!file || !user) return;
    const validationErr = validateImageFile(file);
    if (validationErr) {
      setError(validationErr);
      return;
    }
    setUploading(true);
    setProgress(0);
    try {
      const saved = await uploadEsportsImage({
        file,
        title: `${label} - ${file.name.replace(/\.[^.]+$/, '')}`.slice(0, 120),
        category,
        linkedEntityType,
        linkedEntityId,
        published,
        ownerId: user.uid,
        onProgress: setProgress,
      });
      onChange(saved.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
      setProgress(0);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0] ?? null;
    void uploadFile(file);
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-zinc-300">{label}</span>
        <div className="flex items-center gap-2">
          {mediaItems.length > 0 && (
            <button
              type="button"
              onClick={() => setShowPicker((v) => !v)}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-orange-400 hover:text-orange-300 cursor-pointer"
            >
              <FolderOpen className="w-3.5 h-3.5" />
              {showPicker ? 'Close Library' : 'Pick from Library'}
            </button>
          )}
          {value && (
            <button
              type="button"
              onClick={() => onChange('')}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-red-400 hover:text-red-300 cursor-pointer"
            >
              <Trash2 className="w-3 h-3" />
              Remove
            </button>
          )}
        </div>
      </div>

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragActive(true);
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={handleDrop}
        className={`flex flex-col sm:flex-row items-stretch sm:items-center gap-3 p-3 rounded-md border border-dashed transition-colors ${
          dragActive
            ? 'border-orange-500 bg-orange-500/5'
            : 'border-white/15 bg-[#0b0b0e]'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/jpg,image/png,image/webp"
          className="hidden"
          onChange={(e) => void uploadFile(e.target.files?.[0] ?? null)}
        />

        {value ? (
          <SafeImage
            src={value}
            alt={label}
            className="w-20 h-14 rounded object-cover border border-white/10 shrink-0"
          />
        ) : (
          <div className="w-20 h-14 rounded bg-white/[0.03] border border-white/8 flex items-center justify-center shrink-0">
            <ImageIcon className="w-5 h-5 text-zinc-600" />
          </div>
        )}

        <div className="flex-1 min-w-0 space-y-2">
          <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
            <input
              type="text"
              value={value}
              onChange={(e) => onChange(e.target.value)}
              placeholder={placeholder}
              className="flex-1 min-w-0 px-2.5 py-1.5 bg-[#111114] border border-white/10 rounded text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-red-500"
            />
            <button
              type="button"
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-red-600 hover:bg-red-500 disabled:opacity-50 text-white text-xs font-semibold rounded whitespace-nowrap shrink-0 cursor-pointer"
            >
              <UploadCloud className="w-3.5 h-3.5" />
              {uploading ? `${progress}%` : value ? 'Replace' : 'Upload'}
            </button>
          </div>
          {uploading && (
            <div className="h-1.5 bg-zinc-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-red-600 to-orange-500 transition-all duration-150"
                style={{ width: `${progress}%` }}
              />
            </div>
          )}
          {error && <p className="text-[11px] text-red-400">{error}</p>}
          {helperText && !error && (
            <p className="text-[11px] text-zinc-500">{helperText}</p>
          )}
        </div>
      </div>

      {showPicker && (
        <div className="p-3 rounded-md bg-[#0b0b0e] border border-white/12 space-y-2">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>Select from uploaded media library</span>
            <button
              type="button"
              onClick={() => setShowPicker(false)}
              aria-label="Close library picker"
              className="text-zinc-400 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 max-h-40 overflow-y-auto">
            {mediaItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onChange(item.url);
                  setShowPicker(false);
                }}
                title={item.title}
                className="relative group rounded overflow-hidden border border-white/10 hover:border-orange-500 cursor-pointer"
              >
                <SafeImage
                  src={item.url}
                  alt={item.title}
                  className="w-full h-14 object-cover"
                />
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

interface MultiImageUploadFieldProps {
  label: string;
  values: string[];
  onChange: (urls: string[]) => void;
  maxImages: number;
  category: MediaCategory;
  linkedEntityType: LinkedEntityType;
  linkedEntityId?: string;
}

export function MultiImageUploadField({
  label,
  values,
  onChange,
  maxImages,
  category,
  linkedEntityType,
  linkedEntityId,
}: MultiImageUploadFieldProps) {
  const { user } = useAuth();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const handleUpload = async (files: FileList | null) => {
    setError(null);
    if (!files || files.length === 0 || !user) return;
    const remaining = maxImages - values.length;
    if (remaining <= 0) {
      setError(`Maximum of ${maxImages} images allowed.`);
      return;
    }

    const toUpload = Array.from(files).slice(0, remaining);
    setUploading(true);
    const added: string[] = [];
    try {
      for (const file of toUpload) {
        const validationErr = validateImageFile(file);
        if (validationErr) {
          setError(validationErr);
          continue;
        }
        const saved = await uploadEsportsImage({
          file,
          title: `${label} - ${file.name.replace(/\.[^.]+$/, '')}`.slice(0, 120),
          category,
          linkedEntityType,
          linkedEntityId,
          published: true,
          ownerId: user.uid,
          onProgress: setProgress,
        });
        added.push(saved.url);
      }
      if (added.length > 0) {
        onChange([...values, ...added].slice(0, maxImages));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
      setProgress(0);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-zinc-300">
          {label} ({values.length}/{maxImages})
        </span>
        {values.length < maxImages && (
          <button
            type="button"
            disabled={uploading}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-zinc-800 hover:bg-zinc-700 text-white text-xs font-semibold rounded cursor-pointer disabled:opacity-50"
          >
            <UploadCloud className="w-3.5 h-3.5 text-orange-400" />
            {uploading ? `Uploading ${progress}%…` : 'Add Images'}
          </button>
        )}
      </div>

      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept="image/jpeg,image/jpg,image/png,image/webp"
        className="hidden"
        onChange={(e) => void handleUpload(e.target.files)}
      />

      {error && <p className="text-[11px] text-red-400">{error}</p>}

      {values.length > 0 ? (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {values.map((url, idx) => (
            <div key={`${url}-${idx}`} className="relative rounded-md overflow-hidden border border-white/10 bg-[#0b0b0e] group">
              <SafeImage src={url} alt={`${label} ${idx + 1}`} className="w-full h-24 object-cover" />
              <button
                type="button"
                onClick={() => onChange(values.filter((_, i) => i !== idx))}
                aria-label={`Remove image ${idx + 1}`}
                className="absolute top-1.5 right-1.5 p-1 rounded bg-black/80 text-red-400 hover:bg-red-600 hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      ) : (
        <div className="border border-dashed border-white/12 rounded-md p-4 text-center text-xs text-zinc-500">
          No images added yet. Click &ldquo;Add Images&rdquo; to upload JPG, PNG, or WEBP files.
        </div>
      )}
    </div>
  );
}
