import { useRef, useState, type DragEvent } from 'react';
import { Check, Copy, Edit3, Eye, EyeOff, Trash2, UploadCloud, X } from 'lucide-react';
import { useEsportsData } from '../../context/EsportsDataContext';
import { useAuth } from '../../context/AuthContext';
import {
  deleteMediaAsset,
  toggleMediaPublish,
  updateMediaItemMetadata,
  uploadEsportsImage,
} from '../../services/esportsService';
import {
  LINKED_ENTITY_TYPES,
  MEDIA_CATEGORIES,
  type LinkedEntityType,
  type MediaCategory,
  type MediaItem,
} from '../../types/esports';
import { validateImageFile } from '../../utils/validation';
import { SafeImage } from '../SafeImage';
import { ConfirmDialog } from '../ConfirmDialog';

export function AdminMediaManager({
  onNotify,
}: {
  onNotify: (msg: string, isError?: boolean) => void;
}) {
  const { mediaItems } = useEsportsData();
  const { user } = useAuth();
  const inputRef = useRef<HTMLInputElement | null>(null);

  const [dragActive, setDragActive] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<MediaCategory>('Poster');
  const [linkedEntityType, setLinkedEntityType] = useState<LinkedEntityType>('tournament');
  const [linkedEntityId, setLinkedEntityId] = useState('');
  const [published, setPublished] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<MediaItem | null>(null);
  const [busyDelete, setBusyDelete] = useState(false);
  const [editingItem, setEditingItem] = useState<MediaItem | null>(null);
  const [editSaving, setEditSaving] = useState(false);
  const [editForm, setEditForm] = useState({
    title: '',
    description: '',
    category: 'Poster' as MediaCategory,
    linkedEntityType: 'tournament' as LinkedEntityType,
    linkedEntityId: '',
    published: true,
  });

  const startEditItem = (item: MediaItem) => {
    setEditingItem(item);
    setEditForm({
      title: item.title,
      description: item.description || '',
      category: item.category,
      linkedEntityType: item.linkedEntityType,
      linkedEntityId: item.linkedEntityId || '',
      published: item.published,
    });
  };

  const handleSaveEdit = async () => {
    if (!editingItem) return;
    if (!editForm.title.trim()) {
      onNotify('Image title is required.', true);
      return;
    }
    setEditSaving(true);
    try {
      await updateMediaItemMetadata(editingItem, editForm);
      onNotify('Media details updated.');
      setEditingItem(null);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to update media item.', true);
    } finally {
      setEditSaving(false);
    }
  };

  const pickFile = (file: File | null) => {
    setError(null);
    if (!file) return;
    const validationErr = validateImageFile(file);
    if (validationErr) {
      setError(validationErr);
      return;
    }
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    if (!title.trim()) {
      setTitle(file.name.replace(/\.[^.]+$/, '').slice(0, 80));
    }
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0] ?? null;
    pickFile(file);
  };

  const handleUpload = async () => {
    if (!selectedFile || !user) return;
    setError(null);
    setUploading(true);
    setProgress(0);
    try {
      await uploadEsportsImage({
        file: selectedFile,
        title: title.trim() || selectedFile.name,
        description,
        category,
        linkedEntityType,
        linkedEntityId,
        published,
        ownerId: user.uid,
        onProgress: setProgress,
      });
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      setPreviewUrl(null);
      setSelectedFile(null);
      setTitle('');
      setDescription('');
      setLinkedEntityId('');
      setProgress(0);
      onNotify('Image uploaded and saved to your library.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Upload failed.';
      setError(msg);
      onNotify(msg, true);
    } finally {
      setUploading(false);
    }
  };

  const copyUrl = async (url: string, id: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      onNotify('Unable to copy link automatically.', true);
    }
  };

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    setBusyDelete(true);
    try {
      await deleteMediaAsset(pendingDelete);
      onNotify('Image removed from library.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Delete failed.', true);
    } finally {
      setBusyDelete(false);
      setPendingDelete(null);
    }
  };

  return (
    <div className="space-y-8">
      {/* Upload Card */}
      <div className="bg-[#111114] border border-white/10 rounded-lg p-6 space-y-5">
        <div>
          <h2 className="font-display text-2xl font-bold uppercase text-white">
            Upload Media Asset
          </h2>
          <p className="text-xs text-zinc-400 mt-1">
            Supports JPG, JPEG, PNG, and WEBP up to 5 MB. Automatically optimized and saved securely to the cloud.
          </p>
        </div>

        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragActive(true);
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={handleDrop}
          className={`border-2 border-dashed rounded-lg p-6 text-center transition-colors ${
            dragActive
              ? 'border-orange-500 bg-orange-500/5'
              : 'border-white/15 bg-black/25 hover:border-white/25'
          }`}
        >
          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/jpg,image/png,image/webp"
            className="hidden"
            onChange={(e) => pickFile(e.target.files?.[0] ?? null)}
          />
          {previewUrl ? (
            <div className="space-y-3">
              <img
                src={previewUrl}
                alt="Upload preview"
                className="max-h-52 mx-auto rounded-md border border-white/10 object-contain"
              />
              <p className="text-xs font-mono text-zinc-300">
                {selectedFile?.name} · {Math.round((selectedFile?.size ?? 0) / 1024)} KB
              </p>
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                className="text-xs font-semibold text-orange-400 hover:text-orange-300 cursor-pointer"
              >
                Replace Selected Image
              </button>
            </div>
          ) : (
            <div className="space-y-2 py-4">
              <UploadCloud className="w-8 h-8 text-zinc-500 mx-auto" />
              <p className="text-sm text-zinc-300">
                Drag and drop an image here, or{' '}
                <button
                  type="button"
                  onClick={() => inputRef.current?.click()}
                  className="text-red-400 hover:text-red-300 font-semibold underline cursor-pointer"
                >
                  browse files
                </button>
              </p>
              <p className="text-xs text-zinc-500">Posters, screenshots, banners, results, or logo marks</p>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <label className="block space-y-1">
            <span className="text-xs text-zinc-400">Image Title</span>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Finals Poster"
              className="w-full px-3 py-2 bg-[#0b0b0e] border border-white/10 rounded text-sm text-white focus:outline-none focus:border-red-500"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs text-zinc-400">Category</span>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as MediaCategory)}
              className="w-full px-3 py-2 bg-[#0b0b0e] border border-white/10 rounded text-sm text-white focus:outline-none focus:border-red-500"
            >
              {MEDIA_CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </label>
          <label className="block space-y-1">
            <span className="text-xs text-zinc-400">Organize Under</span>
            <select
              value={linkedEntityType}
              onChange={(e) => setLinkedEntityType(e.target.value as LinkedEntityType)}
              className="w-full px-3 py-2 bg-[#0b0b0e] border border-white/10 rounded text-sm text-white focus:outline-none focus:border-red-500"
            >
              {LINKED_ENTITY_TYPES.map((t) => (
                <option key={t} value={t} className="capitalize">{t}</option>
              ))}
            </select>
          </label>
          <label className="block space-y-1">
            <span className="text-xs text-zinc-400">Match / Tournament ID (optional)</span>
            <input
              type="text"
              value={linkedEntityId}
              onChange={(e) => setLinkedEntityId(e.target.value)}
              placeholder="Optional reference ID"
              className="w-full px-3 py-2 bg-[#0b0b0e] border border-white/10 rounded text-sm text-white focus:outline-none focus:border-red-500"
            />
          </label>
        </div>

        <label className="block space-y-1">
          <span className="text-xs text-zinc-400">Description (optional)</span>
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Brief caption or usage note"
            className="w-full px-3 py-2 bg-[#0b0b0e] border border-white/10 rounded text-sm text-white focus:outline-none focus:border-red-500"
          />
        </label>

        {error && <p className="text-xs text-red-400">{error}</p>}

        {uploading && (
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs font-mono text-zinc-400">
              <span>Uploading image…</span>
              <span>{progress}%</span>
            </div>
            <div className="h-2 bg-zinc-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-red-600 to-orange-500 transition-all duration-150"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-4">
          <label className="inline-flex items-center gap-2 text-sm text-zinc-300 cursor-pointer">
            <input
              type="checkbox"
              checked={published}
              onChange={(e) => setPublished(e.target.checked)}
              className="accent-red-600"
            />
            Publish immediately (public read)
          </label>

          <button
            type="button"
            disabled={!selectedFile || uploading}
            onClick={handleUpload}
            className="px-5 py-2.5 bg-red-600 hover:bg-red-500 disabled:opacity-40 text-white text-sm font-semibold rounded-md transition-colors cursor-pointer"
          >
            {uploading ? `Uploading ${progress}%…` : 'Upload Image'}
          </button>
        </div>
      </div>

      {/* Gallery */}
      <div className="space-y-4">
        <h3 className="font-display text-2xl font-bold uppercase text-white">
          Uploaded Library ({mediaItems.length})
        </h3>
        {mediaItems.length === 0 ? (
          <div className="border border-dashed border-white/12 rounded-lg p-10 text-center text-sm text-zinc-500">
            No images uploaded yet. Upload posters, result screenshots, or banners above.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {mediaItems.map((item) => (
              <div
                key={item.id}
                className="bg-[#111114] border border-white/10 rounded-lg overflow-hidden flex flex-col"
              >
                <SafeImage
                  src={item.url}
                  alt={item.title}
                  className="w-full h-40 object-cover"
                />
                <div className="p-4 flex-1 flex flex-col gap-2">
                  {editingItem?.id === item.id ? (
                    <div className="space-y-2.5 flex-1">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-mono uppercase text-orange-400 font-semibold">Edit Details</span>
                        <button
                          type="button"
                          onClick={() => setEditingItem(null)}
                          aria-label="Cancel media edit"
                          className="text-zinc-400 hover:text-white cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <input
                        type="text"
                        value={editForm.title}
                        onChange={(e) => setEditForm((f) => ({ ...f, title: e.target.value }))}
                        placeholder="Title"
                        aria-label="Edit image title"
                        className="w-full px-2.5 py-1.5 bg-[#0b0b0e] border border-white/10 rounded text-xs text-white"
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <select
                          value={editForm.category}
                          onChange={(e) => setEditForm((f) => ({ ...f, category: e.target.value as MediaCategory }))}
                          aria-label="Edit image category"
                          className="px-2 py-1.5 bg-[#0b0b0e] border border-white/10 rounded text-xs text-white"
                        >
                          {MEDIA_CATEGORIES.map((c) => (
                            <option key={c} value={c}>{c}</option>
                          ))}
                        </select>
                        <select
                          value={editForm.linkedEntityType}
                          onChange={(e) => setEditForm((f) => ({ ...f, linkedEntityType: e.target.value as LinkedEntityType }))}
                          aria-label="Edit linked type"
                          className="px-2 py-1.5 bg-[#0b0b0e] border border-white/10 rounded text-xs text-white"
                        >
                          {LINKED_ENTITY_TYPES.map((t) => (
                            <option key={t} value={t}>{t}</option>
                          ))}
                        </select>
                      </div>
                      <input
                        type="text"
                        value={editForm.linkedEntityId}
                        onChange={(e) => setEditForm((f) => ({ ...f, linkedEntityId: e.target.value }))}
                        placeholder="Reference ID (optional)"
                        aria-label="Edit reference ID"
                        className="w-full px-2.5 py-1.5 bg-[#0b0b0e] border border-white/10 rounded text-xs text-white"
                      />
                      <input
                        type="text"
                        value={editForm.description}
                        onChange={(e) => setEditForm((f) => ({ ...f, description: e.target.value }))}
                        placeholder="Description (optional)"
                        aria-label="Edit image description"
                        className="w-full px-2.5 py-1.5 bg-[#0b0b0e] border border-white/10 rounded text-xs text-white"
                      />
                      <label className="inline-flex items-center gap-2 text-xs text-zinc-300 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={editForm.published}
                          onChange={(e) => setEditForm((f) => ({ ...f, published: e.target.checked }))}
                          className="accent-red-600"
                        />
                        Published
                      </label>
                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="button"
                          disabled={editSaving}
                          onClick={handleSaveEdit}
                          className="flex-1 px-2.5 py-1.5 text-xs font-semibold bg-red-600 hover:bg-red-500 disabled:opacity-50 text-white rounded cursor-pointer"
                        >
                          {editSaving ? 'Saving…' : 'Save'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingItem(null)}
                          className="px-2.5 py-1.5 text-xs bg-zinc-800 hover:bg-zinc-700 text-zinc-200 rounded cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-center justify-between text-xs font-mono text-zinc-400">
                        <span>{item.category} · {item.linkedEntityType}</span>
                        <span className={item.published ? 'text-emerald-400' : 'text-amber-400'}>
                          {item.published ? 'Published' : 'Private'}
                        </span>
                      </div>
                      <p className="text-sm font-semibold text-white truncate">{item.title}</p>
                      {item.description && (
                        <p className="text-xs text-zinc-400 line-clamp-2">{item.description}</p>
                      )}
                      <div className="mt-auto pt-3 border-t border-white/8 flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => copyUrl(item.url, item.id)}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-medium bg-zinc-800 hover:bg-zinc-700 text-white rounded cursor-pointer"
                        >
                          {copiedId === item.id ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-400" />
                              Copied
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              Copy URL
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => startEditItem(item)}
                          aria-label={`Edit ${item.title}`}
                          className="p-1.5 bg-zinc-900 hover:bg-zinc-800 border border-white/10 rounded text-zinc-200 cursor-pointer"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await toggleMediaPublish(item, !item.published);
                            onNotify(`Marked "${item.title}" as ${item.published ? 'private' : 'published'}.`);
                          }}
                          aria-label={`Toggle publish for ${item.title}`}
                          className="p-1.5 bg-zinc-900 hover:bg-zinc-800 border border-white/10 rounded text-zinc-300 cursor-pointer"
                        >
                          {item.published ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => setPendingDelete(item)}
                          aria-label={`Delete ${item.title}`}
                          className="p-1.5 bg-zinc-900 hover:bg-red-600/20 border border-white/10 rounded text-red-400 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete Media Asset"
        description={`Remove "${pendingDelete?.title}" from Firebase Storage and the media library? Any cards currently using this URL will fall back to a placeholder.`}
        busy={busyDelete}
        onConfirm={confirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
}
