import { useEffect, useState } from 'react';
import { Shield } from 'lucide-react';
import { getFirestoreImageDataUrl } from '../services/esportsService';
import { extractFirestoreImageId, sanitizeExternalUrl } from '../utils/esportsUtils';

interface SafeImageProps {
  src?: string | null;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}

export function SafeImage({ src, alt, className = '', fallbackLabel }: SafeImageProps) {
  const safeSrc = sanitizeExternalUrl(src);
  const fsAssetId = extractFirestoreImageId(safeSrc);

  const [resolvedFsUrl, setResolvedFsUrl] = useState<string | null>(null);
  const [loadingFs, setLoadingFs] = useState<boolean>(Boolean(fsAssetId));
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
    if (!fsAssetId) {
      setResolvedFsUrl(null);
      setLoadingFs(false);
      return;
    }

    let cancelled = false;
    setLoadingFs(true);
    getFirestoreImageDataUrl(fsAssetId)
      .then((url) => {
        if (!cancelled) {
          setResolvedFsUrl(url);
          if (!url) setFailed(true);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setResolvedFsUrl(null);
          setFailed(true);
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingFs(false);
      });

    return () => {
      cancelled = true;
    };
  }, [safeSrc, fsAssetId]);

  const finalSrc = fsAssetId ? resolvedFsUrl : safeSrc;

  if (loadingFs && !finalSrc) {
    return (
      <div
        className={`animate-pulse bg-zinc-900 border border-white/5 ${className}`}
        role="img"
        aria-label={alt}
      />
    );
  }

  if (!finalSrc || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#191214] via-[#111114] to-[#1a120d] border border-white/5 text-zinc-500 ${className}`}
        role="img"
        aria-label={alt}
      >
        <Shield className="w-7 h-7 text-red-500/50 mb-1.5" />
        {fallbackLabel && (
          <span className="text-xs font-medium text-zinc-400 px-3 text-center truncate max-w-full">
            {fallbackLabel}
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={finalSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
