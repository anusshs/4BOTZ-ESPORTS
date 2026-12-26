import { useMemo, useState, type FormEvent } from 'react';
import { CalendarDays, Edit3, Eye, EyeOff, Plus, Trash2 } from 'lucide-react';
import { useEsportsData } from '../../context/EsportsDataContext';
import { useAuth } from '../../context/AuthContext';
import {
  deleteCollectionDoc,
  saveCollectionDoc,
  togglePublishField,
  type SaveMatchPayload,
} from '../../services/esportsService';
import {
  MATCH_FORMATS,
  MATCH_STATUSES,
  MATCH_TYPES,
  type MatchFormat,
  type MatchItem,
  type MatchStatus,
  type MatchType,
} from '../../types/esports';
import {
  formatISTShortDate,
  formatISTTime,
  getTodayIST,
  getWeekDateRange,
  groupMatchesByDate,
  sanitizeExternalUrl,
} from '../../utils/esportsUtils';
import { validateMatchInput } from '../../utils/validation';
import { ConfirmDialog } from '../ConfirmDialog';
import { MatchStatusText } from '../UiHelpers';
import { ImageUploadField } from './ImageUploadField';
import { MapMultiSelect } from './MapMultiSelect';

const EMPTY_FORM = (defaultDate: string) => ({
  title: '',
  date: defaultDate,
  time: '20:00',
  map: 'Bermuda',
  matchNumber: 'M1',
  matchType: 'Free Scrim' as MatchType,
  format: 'Squad' as MatchFormat,
  status: 'Upcoming' as MatchStatus,
  published: true,
  isDemo: false,
  winnerTeam: '',
  resultSummary: '',
  imageUrl: '',
  tournamentId: '',
});

export function AdminMatchesAndSchedule({
  mode,
  onNotify,
}: {
  mode: 'matches' | 'schedule';
  onNotify: (msg: string, isError?: boolean) => void;
}) {
  const { matches, tournaments } = useEsportsData();
  const { user } = useAuth();
  const today = getTodayIST();

  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(() => EMPTY_FORM(today));
  const [saving, setSaving] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<MatchItem | null>(null);
  const [busyDelete, setBusyDelete] = useState(false);
  const [weekAnchor, setWeekAnchor] = useState(today);

  const weekDates = useMemo(() => getWeekDateRange(weekAnchor), [weekAnchor]);
  const grouped = useMemo(() => groupMatchesByDate(matches), [matches]);

  const startEdit = (m: MatchItem) => {
    setEditingId(m.id);
    setForm({
      title: m.title,
      date: m.date,
      time: m.time,
      map: m.map,
      matchNumber: m.matchNumber,
      matchType: m.matchType,
      format: m.format,
      status: m.status,
      published: m.published,
      isDemo: m.isDemo,
      winnerTeam: m.winnerTeam || '',
      resultSummary: m.resultSummary || '',
      imageUrl: m.imageUrls?.[0] || '',
      tournamentId: m.tournamentId || '',
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const resetForm = (targetDate = today) => {
    setEditingId(null);
    setForm(EMPTY_FORM(targetDate));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const err = validateMatchInput({
      title: form.title,
      date: form.date,
      time: form.time,
      matchNumber: form.matchNumber,
    });
    if (err) {
      onNotify(err, true);
      return;
    }
    const cleanImg = form.imageUrl.trim() ? sanitizeExternalUrl(form.imageUrl) : null;
    if (form.imageUrl.trim() && !cleanImg) {
      onNotify('Poster URL must be a valid https:// link or local asset path.', true);
      return;
    }

    setSaving(true);
    try {
      const payload: SaveMatchPayload = {
        title: form.title.trim(),
        date: form.date,
        time: form.time,
        map: form.map,
        matchNumber: form.matchNumber.trim(),
        matchType: form.matchType,
        format: form.format,
        status: form.status,
        published: form.published,
        isDemo: form.isDemo,
        winnerTeam: form.winnerTeam.trim() || undefined,
        resultSummary: form.resultSummary.trim() || undefined,
        tournamentId: form.tournamentId.trim() || undefined,
        imageUrls: cleanImg ? [cleanImg] : [],
        ownerId: user.uid,
      };
      await saveCollectionDoc<MatchItem>('matches', payload, editingId || undefined);
      onNotify(editingId ? 'Match updated in Firestore.' : 'Match created and synced.');
      resetForm(form.date);
    } catch (error) {
      onNotify(error instanceof Error ? error.message : 'Failed to save match.', true);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!pendingDelete) return;
    setBusyDelete(true);
    try {
      await deleteCollectionDoc('matches', pendingDelete.id);
      onNotify('Match deleted.');
    } catch (error) {
      onNotify(error instanceof Error ? error.message : 'Failed to delete match.', true);
    } finally {
      setBusyDelete(false);
      setPendingDelete(null);
    }
  };

  const quickReschedule = async (m: MatchItem, newDate: string, newTime: string) => {
    try {
      await saveCollectionDoc<MatchItem>(
        'matches',
        {
          title: m.title,
          date: newDate,
          time: newTime,
          map: m.map,
          matchNumber: m.matchNumber,
          matchType: m.matchType,
          format: m.format,
          status: m.status,
          published: m.published,
          isDemo: m.isDemo,
          winnerTeam: m.winnerTeam,
          resultSummary: m.resultSummary,
          tournamentId: m.tournamentId,
          imageUrls: m.imageUrls || [],
          ownerId: m.ownerId,
        },
        m.id
      );
      onNotify(`Rescheduled "${m.title}" to ${newDate} at ${newTime} IST.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Reschedule failed.', true);
    }
  };

  if (mode === 'schedule') {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 bg-[#111114] border border-white/10 rounded-lg p-5">
          <div>
            <h2 className="font-display text-2xl font-bold uppercase text-white flex items-center gap-2">
              <CalendarDays className="w-5 h-5 text-orange-400" />
              Weekly Match Calendar (IST)
            </h2>
            <p className="text-xs text-zinc-400 mt-1">
              Inspect daily slots, jump across weeks, or quickly reschedule any match.
            </p>
          </div>
          <label className="flex items-center gap-2 text-xs text-zinc-300">
            Week containing:
            <input
              type="date"
              value={weekAnchor}
              onChange={(e) => setWeekAnchor(e.target.value)}
              className="px-3 py-1.5 bg-[#0b0b0e] border border-white/10 rounded text-sm text-white"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-7 gap-3">
          {weekDates.map((d) => {
            const dayMatches = grouped[d] || [];
            const isToday = d === today;
            return (
              <div
                key={d}
                className={`rounded-lg border p-3 min-h-[200px] flex flex-col ${
                  isToday
                    ? 'bg-red-950/15 border-red-500/40'
                    : 'bg-[#111114] border-white/10'
                }`}
              >
                <div className="pb-2 mb-2 border-b border-white/8 flex items-center justify-between">
                  <span className={`text-xs font-mono font-semibold ${isToday ? 'text-red-400' : 'text-zinc-300'}`}>
                    {formatISTShortDate(d)}
                  </span>
                  <span className="text-[11px] font-mono text-zinc-500">{dayMatches.length}</span>
                </div>

                <div className="space-y-2 flex-1">
                  {dayMatches.length === 0 ? (
                    <p className="text-[11px] text-zinc-600">No matches</p>
                  ) : (
                    dayMatches.map((m) => (
                      <div key={m.id} className="p-2 rounded bg-black/40 border border-white/8 text-[11px] space-y-1">
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-mono text-orange-400">{m.time}</span>
                          <span className="text-zinc-500">{m.matchNumber}</span>
                        </div>
                        <p className="font-medium text-white leading-tight line-clamp-2">{m.title}</p>
                        <p className="text-zinc-400">{m.map}</p>
                        <input
                          type="date"
                          aria-label={`Reschedule date for ${m.title}`}
                          defaultValue={m.date}
                          onChange={(e) => {
                            if (e.target.value) void quickReschedule(m, e.target.value, m.time);
                          }}
                          className="w-full mt-1 px-1.5 py-1 bg-[#111114] border border-white/10 rounded text-[10px] text-zinc-200"
                        />
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <form
        onSubmit={handleSubmit}
        className="bg-[#111114] border border-white/10 rounded-lg p-6 space-y-4"
      >
        <div className="flex items-center justify-between gap-4">
          <h2 className="font-display text-2xl font-bold uppercase text-white">
            {editingId ? 'Edit Match' : 'Add New Match'}
          </h2>
          {editingId && (
            <button
              type="button"
              onClick={() => resetForm()}
              className="text-xs text-zinc-400 hover:text-white cursor-pointer"
            >
              Cancel Edit
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <label className="md:col-span-2 block space-y-1">
            <span className="text-xs text-zinc-400">Match Title *</span>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              placeholder="e.g. Evening Squad Scrim — Lobby A"
              className="w-full px-3 py-2 bg-[#0b0b0e] border border-white/10 rounded text-sm text-white focus:outline-none focus:border-red-500"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs text-zinc-400">Match Number *</span>
            <input
              type="text"
              required
              value={form.matchNumber}
              onChange={(e) => setForm((f) => ({ ...f, matchNumber: e.target.value }))}
              placeholder="M1"
              className="w-full px-3 py-2 bg-[#0b0b0e] border border-white/10 rounded text-sm text-white font-mono focus:outline-none focus:border-red-500"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs text-zinc-400">Status</span>
            <select
              value={form.status}
              onChange={(e) => setForm((f) => ({ ...f, status: e.target.value as MatchStatus }))}
              className="w-full px-3 py-2 bg-[#0b0b0e] border border-white/10 rounded text-sm text-white focus:outline-none focus:border-red-500"
            >
              {MATCH_STATUSES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </label>
          <label className="block space-y-1">
            <span className="text-xs text-zinc-400">Date (IST) *</span>
            <input
              type="date"
              required
              value={form.date}
              onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
              className="w-full px-3 py-2 bg-[#0b0b0e] border border-white/10 rounded text-sm text-white focus:outline-none focus:border-red-500"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs text-zinc-400">Time (24h IST) *</span>
            <input
              type="time"
              required
              value={form.time}
              onChange={(e) => setForm((f) => ({ ...f, time: e.target.value }))}
              className="w-full px-3 py-2 bg-[#0b0b0e] border border-white/10 rounded text-sm text-white focus:outline-none focus:border-red-500"
            />
          </label>
          <div className="md:col-span-3">
            <MapMultiSelect
              label="Maps"
              value={form.map}
              onChange={(nextMap) => setForm((f) => ({ ...f, map: nextMap }))}
            />
          </div>
          <label className="block space-y-1">
            <span className="text-xs text-zinc-400">Match Type</span>
            <select
              value={form.matchType}
              onChange={(e) => setForm((f) => ({ ...f, matchType: e.target.value as MatchType }))}
              className="w-full px-3 py-2 bg-[#0b0b0e] border border-white/10 rounded text-sm text-white focus:outline-none focus:border-red-500"
            >
              {MATCH_TYPES.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </label>
          <label className="block space-y-1">
            <span className="text-xs text-zinc-400">Format</span>
            <select
              value={form.format}
              onChange={(e) => setForm((f) => ({ ...f, format: e.target.value as MatchFormat }))}
              className="w-full px-3 py-2 bg-[#0b0b0e] border border-white/10 rounded text-sm text-white focus:outline-none focus:border-red-500"
            >
              {MATCH_FORMATS.map((fmt) => (
                <option key={fmt} value={fmt}>{fmt}</option>
              ))}
            </select>
          </label>
          <label className="block space-y-1">
            <span className="text-xs text-zinc-400">Winner Team (optional)</span>
            <input
              type="text"
              value={form.winnerTeam}
              onChange={(e) => setForm((f) => ({ ...f, winnerTeam: e.target.value }))}
              placeholder="When completed"
              className="w-full px-3 py-2 bg-[#0b0b0e] border border-white/10 rounded text-sm text-white focus:outline-none focus:border-red-500"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs text-zinc-400">Linked Tournament</span>
            <select
              value={form.tournamentId}
              onChange={(e) => setForm((f) => ({ ...f, tournamentId: e.target.value }))}
              className="w-full px-3 py-2 bg-[#0b0b0e] border border-white/10 rounded text-sm text-white focus:outline-none focus:border-red-500"
            >
              <option value="">None</option>
              {tournaments.map((t) => (
                <option key={t.id} value={t.id}>{t.name}</option>
              ))}
            </select>
          </label>
          <label className="md:col-span-2 lg:col-span-4 block space-y-1">
            <span className="text-xs text-zinc-400">Result Summary / Notes (optional)</span>
            <textarea
              rows={2}
              maxLength={500}
              value={form.resultSummary}
              onChange={(e) => setForm((f) => ({ ...f, resultSummary: e.target.value }))}
              placeholder="Summary shown when match is completed or opened in detail view"
              className="w-full px-3 py-2 bg-[#0b0b0e] border border-white/10 rounded text-sm text-white focus:outline-none focus:border-red-500"
            />
          </label>
          <div className="md:col-span-2 lg:col-span-4">
            <ImageUploadField
              label="Match Poster / Banner Image"
              value={form.imageUrl}
              onChange={(url) => setForm((f) => ({ ...f, imageUrl: url }))}
              category="Poster"
              linkedEntityType="match"
              linkedEntityId={editingId || undefined}
              helperText="Upload JPG, PNG, or WEBP (max 5 MB), drag & drop, or select from your uploaded library."
              published={form.published}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
          <div className="flex flex-wrap items-center gap-5 text-sm text-zinc-300">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.published}
                onChange={(e) => setForm((f) => ({ ...f, published: e.target.checked }))}
                className="accent-red-600"
              />
              Published (visible publicly)
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.isDemo}
                onChange={(e) => setForm((f) => ({ ...f, isDemo: e.target.checked }))}
                className="accent-amber-500"
              />
              Mark as Demo Data
            </label>
          </div>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-red-600 hover:bg-red-500 text-white text-sm font-semibold rounded-md transition-colors cursor-pointer disabled:opacity-50"
          >
            <Plus className="w-4 h-4" />
            {saving ? 'Saving…' : editingId ? 'Save Match Changes' : 'Create Match'}
          </button>
        </div>
      </form>

      <div className="bg-[#111114] border border-white/10 rounded-lg overflow-hidden">
        <div className="p-4 border-b border-white/8 flex items-center justify-between">
          <h3 className="font-display text-xl font-bold uppercase text-white">
            All Matches ({matches.length})
          </h3>
        </div>
        {matches.length === 0 ? (
          <p className="p-8 text-center text-sm text-zinc-500">No matches created yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm min-w-[740px]">
              <thead>
                <tr className="border-b border-white/8 text-xs font-mono uppercase text-zinc-500">
                  <th className="py-3 px-4">#</th>
                  <th className="py-3 px-4">Title</th>
                  <th className="py-3 px-4">Schedule (IST)</th>
                  <th className="py-3 px-4">Map</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Visibility</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/6">
                {matches.map((m) => (
                  <tr key={m.id} className="hover:bg-white/[0.02]">
                    <td className="py-3 px-4 font-mono text-zinc-400">{m.matchNumber}</td>
                    <td className="py-3 px-4 font-medium text-white">
                      {m.title}
                      {m.isDemo && <span className="ml-2 text-[10px] font-mono text-amber-400">DEMO</span>}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-zinc-300">
                      {m.date} · {formatISTTime(m.time)}
                    </td>
                    <td className="py-3 px-4 text-zinc-400">{m.map}</td>
                    <td className="py-3 px-4"><MatchStatusText status={m.status} /></td>
                    <td className="py-3 px-4">
                      <span className={`text-xs font-medium ${m.published ? 'text-emerald-400' : 'text-zinc-500'}`}>
                        {m.published ? 'Published' : 'Draft'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={async () => {
                            await togglePublishField('matches', m.id, !m.published);
                            onNotify(`Match "${m.title}" ${m.published ? 'unpublished' : 'published'}.`);
                          }}
                          aria-label={`Toggle publish for ${m.title}`}
                          className="p-1.5 bg-zinc-900 hover:bg-zinc-800 border border-white/10 rounded text-zinc-300 cursor-pointer"
                        >
                          {m.published ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => startEdit(m)}
                          aria-label={`Edit ${m.title}`}
                          className="p-1.5 bg-zinc-900 hover:bg-zinc-800 border border-white/10 rounded text-zinc-200 cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setPendingDelete(m)}
                          aria-label={`Delete ${m.title}`}
                          className="p-1.5 bg-zinc-900 hover:bg-red-600/20 border border-white/10 rounded text-red-400 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete Match"
        description={`Permanently delete "${pendingDelete?.title}"?`}
        busy={busyDelete}
        onConfirm={handleDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
}
