import { ExternalLink } from 'lucide-react';
import { parseTextWithLinks } from '../utils/esportsUtils';

interface LinkifiedTextProps {
  text: string;
  className?: string;
}

export function LinkifiedText({ text, className = '' }: LinkifiedTextProps) {
  const segments = parseTextWithLinks(text);

  return (
    <span className={className}>
      {segments.map((seg, idx) =>
        seg.type === 'link' ? (
          <a
            key={`${seg.href}-${idx}`}
            href={seg.href}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-0.5 text-orange-400 hover:text-orange-300 underline underline-offset-2 font-medium break-all transition-colors"
          >
            <span>{seg.label}</span>
            <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
          </a>
        ) : (
          <span key={idx}>{seg.value}</span>
        )
      )}
    </span>
  );
}
