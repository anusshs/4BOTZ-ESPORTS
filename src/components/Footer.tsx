import { ExternalLink, Mail, MessageCircle } from 'lucide-react';
import { ADMIN_EMAIL, type PublicPage, type WebsiteSettings } from '../types/esports';
import { buildWhatsappHref, sanitizeExternalUrl } from '../utils/esportsUtils';
import { SafeImage } from './SafeImage';
import { BRAND_ASSETS } from '../data/demoSeedData';

interface FooterProps {
  settings: WebsiteSettings;
  onNavigate: (page: PublicPage) => void;
}

export function Footer({ settings, onNavigate }: FooterProps) {
  const socials = [
    { label: 'Instagram', url: sanitizeExternalUrl(settings.instagramUrl) },
    { label: 'YouTube', url: sanitizeExternalUrl(settings.youtubeUrl) },
    { label: 'Discord', url: sanitizeExternalUrl(settings.discordUrl) },
    { label: 'X / Twitter', url: sanitizeExternalUrl(settings.twitterUrl) },
  ].filter((s): s is { label: string; url: string } => Boolean(s.url));

  const whatsappHref = buildWhatsappHref(
    settings.whatsappNumber,
    'Hello 4B ESPORTS, I have a question about scrims/tournaments.'
  );

  const publicContactEmail =
    settings.contactEmail &&
    settings.contactEmail.trim().toLowerCase() !== ADMIN_EMAIL.toLowerCase()
      ? settings.contactEmail.trim()
      : '';

  return (
    <footer className="border-t border-white/8 bg-[#0b0b0e] mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10">
          <div className="md:col-span-2">
            <div className="flex items-center gap-3 mb-4">
              <SafeImage
                src={settings.logoUrl || BRAND_ASSETS.logoMark}
                alt="4B ESPORTS"
                className="w-9 h-9 rounded object-cover border border-white/10"
              />
              <span className="font-display text-2xl font-bold uppercase tracking-wider text-white">
                {settings.brandName || '4B ESPORTS'}
              </span>
            </div>
            <p className="text-sm text-zinc-400 max-w-md leading-relaxed">
              {settings.footerNotice ||
                '4B ESPORTS — Competitive Free Fire MAX tournament organization hosting daily free scrims, paid scrims, and championship lobbies.'}
            </p>
            <p className="text-xs text-zinc-500 mt-3 font-mono">
              All schedules displayed in Indian Standard Time (IST · Asia/Kolkata).
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white mb-4">Platform</h3>
            <ul className="space-y-2.5 text-sm text-zinc-400">
              {(['home', 'scrims', 'rooms', 'tournaments', 'results'] as PublicPage[]).map(
                (page) => (
                  <li key={page}>
                    <button
                      type="button"
                      onClick={() => {
                        onNavigate(page);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="capitalize hover:text-white transition-colors cursor-pointer"
                    >
                      {page === 'rooms' ? 'Match Room Details' : page}
                    </button>
                  </li>
                )
              )}
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white mb-4">Connect</h3>
            <div className="space-y-3 text-sm text-zinc-400">
              {publicContactEmail && (
                <a
                  href={`mailto:${publicContactEmail}`}
                  className="flex items-center gap-2 hover:text-white transition-colors"
                >
                  <Mail className="w-4 h-4 text-red-500 shrink-0" />
                  <span className="truncate">{publicContactEmail}</span>
                </a>
              )}
              {whatsappHref && (
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-emerald-400 hover:text-emerald-300 transition-colors"
                >
                  <MessageCircle className="w-4 h-4 shrink-0" />
                  <span>WhatsApp Support</span>
                </a>
              )}
              {socials.length > 0 ? (
                <div className="pt-2 flex flex-wrap gap-x-4 gap-y-2">
                  {socials.map((s) => (
                    <a
                      key={s.label}
                      href={s.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs text-zinc-400 hover:text-orange-400 transition-colors"
                    >
                      {s.label}
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-zinc-500">
                  Official channels coming soon.
                </p>
              )}
            </div>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-white/8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-zinc-500">
          <span>© {new Date().getFullYear()} {settings.brandName || '4B ESPORTS'}. All rights reserved.</span>
          <span>Read-only public portal · Managed exclusively by authorized administration.</span>
        </div>
      </div>
    </footer>
  );
}
