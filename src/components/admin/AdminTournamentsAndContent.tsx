import { useEffect, useState, type FormEvent } from 'react';
import { Edit3, Eye, EyeOff, Pin, Plus, Trash2 } from 'lucide-react';
import { useEsportsData } from '../../context/EsportsDataContext';
import { useAuth } from '../../context/AuthContext';
import {
  deleteCollectionDoc,
  saveCollectionDoc,
  saveWebsiteSettings,
  togglePublishField,
  type SaveAnnouncementPayload,
  type SaveResultPayload,
  type SaveTournamentPayload,
} from '../../services/esportsService';
import {
  ANNOUNCEMENT_CATEGORIES,
  MATCH_TYPES,
  TOURNAMENT_STATUSES,
  type AnnouncementCategory,
  type AnnouncementItem,
  type MatchType,
  type PointsTableRow,
  type RankingRow,
  type ResultItem,
  type TournamentItem,
  type TournamentStatus,
} from '../../types/esports';
import {
  computeFreeFirePlacementPoints,
  formatFourBotzPosition,
  getTodayIST,
  parsePositionRank,
  sanitizeExternalUrl,
} from '../../utils/esportsUtils';
import { validateTournamentInput } from '../../utils/validation';
import { ConfirmDialog } from '../ConfirmDialog';
import { MatchStatusText } from '../UiHelpers';
import { ImageUploadField, MultiImageUploadField } from './ImageUploadField';
import { MapMultiSelect } from './MapMultiSelect';

export function AdminTournamentsManager({
  onNotify,
}: {
  onNotify: (msg: string, isError?: boolean) => void;
}) {
  const { tournaments } = useEsportsData();
  const { user } = useAuth();
  const today = getTodayIST();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<TournamentItem | null>(null);
  const [busyDelete, setBusyDelete] = useState(false);

  const emptyTournamentForm = () => ({
    name: '',
    date: today,
    endDate: '',
    registrationDeadline: '',
    entryFee: '₹200 / Squad',
    prizePool: '₹10,000',
    format: 'Squad · 6 Matches',
    status: 'Upcoming' as TournamentStatus,
    rules: '',
    eligibility: '',
    scheduleNotes: '',
    winnerTeam: '',
    runnerUpTeam: '',
    posterUrl: '',
    galleryUrls: [] as string[],
    published: true,
    isDemo: false,
  });

  const [form, setForm] = useState(emptyTournamentForm);
  const [pointsTable, setPointsTable] = useState<PointsTableRow[]>([]);

  const resetForm = () => {
    setEditingId(null);
    setForm(emptyTournamentForm());
    setPointsTable([]);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const err = validateTournamentInput(form);
    if (err) {
      onNotify(err, true);
      return;
    }
    setSaving(true);
    try {
      const cleanPointsTable: PointsTableRow[] = pointsTable
        .filter((row) => row.teamName.trim())
        .slice(0, 24)
        .map((row) => {
          const placementPts = Math.max(0, Number(row.placementPts) || 0);
          const killPts = Math.max(0, Number(row.killPts) || 0);
          return {
            rank: Math.max(1, Number(row.rank) || 1),
            teamName: row.teamName.trim().slice(0, 80),
            matchesPlayed: Math.max(0, Number(row.matchesPlayed) || 0),
            booyahs: Math.max(0, Number(row.booyahs) || 0),
            placementPts,
            killPts,
            totalPts: placementPts + killPts,
          };
        });

      const payload: SaveTournamentPayload = {
        name: form.name.trim(),
        date: form.date,
        endDate: form.endDate.trim() || '',
        registrationDeadline: form.registrationDeadline.trim() || '',
        entryFee: form.entryFee.trim(),
        prizePool: form.prizePool.trim(),
        format: form.format.trim(),
        status: form.status,
        rules: form.rules.trim(),
        eligibility: form.eligibility.trim(),
        scheduleNotes: form.scheduleNotes.trim() || '',
        winnerTeam: form.winnerTeam.trim() || '',
        runnerUpTeam: form.runnerUpTeam.trim() || '',
        posterUrl: sanitizeExternalUrl(form.posterUrl) || '',
        galleryUrls: form.galleryUrls
          .map((u) => sanitizeExternalUrl(u))
          .filter((u): u is string => Boolean(u))
          .slice(0, 8),
        pointsTable: cleanPointsTable,
        published: form.published,
        isDemo: form.isDemo,
        ownerId: user.uid,
      };
      await saveCollectionDoc<TournamentItem>('tournaments', payload, editingId || undefined);
      onNotify(editingId ? 'Tournament updated.' : 'Tournament created.');
      resetForm();
    } catch (error) {
      onNotify(error instanceof Error ? error.message : 'Save failed.', true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      <form onSubmit={handleSubmit} className="bg-[#111114] border border-white/10 rounded-lg p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl font-bold uppercase text-white">
            {editingId ? 'Edit Tournament' : 'Create Tournament'}
          </h2>
          {editingId && (
            <button type="button" onClick={resetForm} className="text-xs text-zinc-400 hover:text-white cursor-pointer">Cancel Edit</button>
          )}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <label className="md:col-span-2 block space-y-1">
            <span className="text-xs text-zinc-400">Tournament Name *</span>
            <input required value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} className="w-full px-3 py-2 bg-[#0b0b0e] border border-white/10 rounded text-sm text-white" />
          </label>
          <label className="block space-y-1">
            <span className="text-xs text-zinc-400">Status</span>
            <select value={form.status} onChange={(e) => setForm((f) => ({ ...f, status: e.target.value as TournamentStatus }))} className="w-full px-3 py-2 bg-[#0b0b0e] border border-white/10 rounded text-sm text-white">
              {TOURNAMENT_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </label>
          <label className="block space-y-1">
            <span className="text-xs text-zinc-400">Start Date *</span>
            <input type="date" required value={form.date} onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))} className="w-full px-3 py-2 bg-[#0b0b0e] border border-white/10 rounded text-sm text-white" />
          </label>
          <label className="block space-y-1">
            <span className="text-xs text-zinc-400">End Date</span>
            <input type="date" value={form.endDate} onChange={(e) => setForm((f) => ({ ...f, endDate: e.target.value }))} className="w-full px-3 py-2 bg-[#0b0b0e] border border-white/10 rounded text-sm text-white" />
          </label>
          <label className="block space-y-1">
            <span className="text-xs text-zinc-400">Registration Deadline</span>
            <input value={form.registrationDeadline} onChange={(e) => setForm((f) => ({ ...f, registrationDeadline: e.target.value }))} placeholder="e.g. 25 Dec, 6 PM IST" className="w-full px-3 py-2 bg-[#0b0b0e] border border-white/10 rounded text-sm text-white" />
          </label>
          <label className="block space-y-1">
            <span className="text-xs text-zinc-400">Entry Fee *</span>
            <input required value={form.entryFee} onChange={(e) => setForm((f) => ({ ...f, entryFee: e.target.value }))} className="w-full px-3 py-2 bg-[#0b0b0e] border border-white/10 rounded text-sm text-white" />
          </label>
          <label className="block space-y-1">
            <span className="text-xs text-zinc-400">Prize Pool *</span>
            <input required value={form.prizePool} onChange={(e) => setForm((f) => ({ ...f, prizePool: e.target.value }))} className="w-full px-3 py-2 bg-[#0b0b0e] border border-white/10 rounded text-sm text-white" />
          </label>
          <label className="block space-y-1">
            <span className="text-xs text-zinc-400">Format *</span>
            <input required value={form.format} onChange={(e) => setForm((f) => ({ ...f, format: e.target.value }))} className="w-full px-3 py-2 bg-[#0b0b0e] border border-white/10 rounded text-sm text-white" />
          </label>
        </div>

        <div className="space-y-4 pt-2 border-t border-white/8">
          <ImageUploadField
            label="Tournament Poster"
            value={form.posterUrl}
            onChange={(url) => setForm((f) => ({ ...f, posterUrl: url }))}
            category="Poster"
            linkedEntityType="tournament"
            linkedEntityId={editingId || undefined}
            published={form.published}
            helperText="JPG, PNG, or WEBP up to 5 MB. Automatically optimized and saved."
          />
          <MultiImageUploadField
            label="Tournament Gallery Screenshots"
            values={form.galleryUrls}
            onChange={(urls) => setForm((f) => ({ ...f, galleryUrls: urls }))}
            maxImages={8}
            category="Screenshot"
            linkedEntityType="tournament"
            linkedEntityId={editingId || undefined}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className="block space-y-1">
            <span className="text-xs text-zinc-400">Rules &amp; Regulations *</span>
            <textarea rows={4} required value={form.rules} onChange={(e) => setForm((f) => ({ ...f, rules: e.target.value }))} className="w-full px-3 py-2 bg-[#0b0b0e] border border-white/10 rounded text-sm text-white" />
          </label>
          <label className="block space-y-1">
            <span className="text-xs text-zinc-400">Team Eligibility *</span>
            <textarea rows={4} required value={form.eligibility} onChange={(e) => setForm((f) => ({ ...f, eligibility: e.target.value }))} className="w-full px-3 py-2 bg-[#0b0b0e] border border-white/10 rounded text-sm text-white" />
          </label>
          <p className="md:col-span-2 text-[11px] text-zinc-500 -mt-2">
            Tip: Type <span className="font-mono text-zinc-300">link: https://your-url.com</span>, <span className="font-mono text-zinc-300">[link](https://your-url.com)</span>, or paste any <span className="font-mono text-zinc-300">https://</span> URL to make it clickable.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <label className="block space-y-1">
            <span className="text-xs text-zinc-400">Schedule Notes</span>
            <input value={form.scheduleNotes} onChange={(e) => setForm((f) => ({ ...f, scheduleNotes: e.target.value }))} className="w-full px-3 py-2 bg-[#0b0b0e] border border-white/10 rounded text-sm text-white" />
          </label>
          <label className="block space-y-1">
            <span className="text-xs text-zinc-400">Winner Team</span>
            <input value={form.winnerTeam} onChange={(e) => setForm((f) => ({ ...f, winnerTeam: e.target.value }))} className="w-full px-3 py-2 bg-[#0b0b0e] border border-white/10 rounded text-sm text-white" />
          </label>
          <label className="block space-y-1">
            <span className="text-xs text-zinc-400">Runner-Up Team</span>
            <input value={form.runnerUpTeam} onChange={(e) => setForm((f) => ({ ...f, runnerUpTeam: e.target.value }))} className="w-full px-3 py-2 bg-[#0b0b0e] border border-white/10 rounded text-sm text-white" />
          </label>
        </div>

        {/* Tournament Points Table Editor */}
        <div className="space-y-3 pt-3 border-t border-white/8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-zinc-300 block">
                Tournament Points Table (Optional)
              </span>
              <span className="text-[11px] text-zinc-500">
                Add teams with matches played, booyahs, position points, and kill points.
              </span>
            </div>
            <button
              type="button"
              onClick={() =>
                setPointsTable((rows) => {
                  if (rows.length >= 24) return rows;
                  const nextRank = rows.length + 1;
                  const pos = computeFreeFirePlacementPoints(nextRank);
                  return [
                    ...rows,
                    {
                      rank: nextRank,
                      teamName: '',
                      matchesPlayed: 1,
                      booyahs: nextRank === 1 ? 1 : 0,
                      placementPts: pos,
                      killPts: 0,
                      totalPts: pos,
                    },
                  ];
                })
              }
              className="text-xs font-semibold text-orange-400 hover:text-orange-300 cursor-pointer"
            >
              + Add Team Row
            </button>
          </div>
          {pointsTable.length > 0 && (
            <div className="space-y-2">
              <div className="hidden md:grid grid-cols-12 gap-2 text-[10px] font-mono uppercase text-zinc-500 px-1">
                <span className="col-span-1">Rank</span>
                <span className="col-span-3">Team Name</span>
                <span className="col-span-1">MP</span>
                <span className="col-span-2">Booyahs</span>
                <span className="col-span-2">Position Pts</span>
                <span className="col-span-1">Kills</span>
                <span className="col-span-1 text-right">Total</span>
                <span className="col-span-1" />
              </div>
              {pointsTable.map((row, idx) => (
                <div key={idx} className="grid grid-cols-2 md:grid-cols-12 gap-2 items-center bg-[#0b0b0e]/60 md:bg-transparent p-2.5 md:p-0 rounded border border-white/6 md:border-0">
                  <input
                    type="number"
                    min={1}
                    max={24}
                    value={row.rank}
                    onChange={(e) => {
                      const nextRank = Number(e.target.value) || 1;
                      setPointsTable((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, rank: nextRank } : item))
                      );
                    }}
                    placeholder="#"
                    aria-label={`Tournament rank row ${idx + 1}`}
                    className="md:col-span-1 px-2 py-1.5 bg-[#0b0b0e] border border-white/10 rounded text-xs font-mono text-white"
                  />
                  <input
                    placeholder="Team name"
                    value={row.teamName}
                    onChange={(e) =>
                      setPointsTable((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, teamName: e.target.value } : item))
                      )
                    }
                    aria-label={`Tournament team name row ${idx + 1}`}
                    className="md:col-span-3 px-2.5 py-1.5 bg-[#0b0b0e] border border-white/10 rounded text-xs text-white"
                  />
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={row.matchesPlayed}
                    onChange={(e) =>
                      setPointsTable((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, matchesPlayed: Number(e.target.value) || 0 } : item
                        )
                      )
                    }
                    placeholder="MP"
                    aria-label={`Tournament matches played row ${idx + 1}`}
                    className="md:col-span-1 px-2 py-1.5 bg-[#0b0b0e] border border-white/10 rounded text-xs font-mono text-white"
                  />
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={row.booyahs}
                    onChange={(e) =>
                      setPointsTable((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, booyahs: Number(e.target.value) || 0 } : item
                        )
                      )
                    }
                    placeholder="Booyahs"
                    aria-label={`Tournament booyahs row ${idx + 1}`}
                    className="md:col-span-2 px-2 py-1.5 bg-[#0b0b0e] border border-white/10 rounded text-xs font-mono text-emerald-400"
                  />
                  <input
                    type="number"
                    min={0}
                    max={500}
                    value={row.placementPts}
                    onChange={(e) => {
                      const pos = Number(e.target.value) || 0;
                      setPointsTable((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, placementPts: pos, totalPts: pos + (Number(item.killPts) || 0) } : item
                        )
                      );
                    }}
                    placeholder="Pos Pts"
                    aria-label={`Tournament position points row ${idx + 1}`}
                    className="md:col-span-2 px-2 py-1.5 bg-[#0b0b0e] border border-white/10 rounded text-xs font-mono text-white"
                  />
                  <input
                    type="number"
                    min={0}
                    max={500}
                    value={row.killPts}
                    onChange={(e) => {
                      const kills = Number(e.target.value) || 0;
                      setPointsTable((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, killPts: kills, totalPts: (Number(item.placementPts) || 0) + kills } : item
                        )
                      );
                    }}
                    placeholder="Kills"
                    aria-label={`Tournament kills row ${idx + 1}`}
                    className="md:col-span-1 px-2 py-1.5 bg-[#0b0b0e] border border-white/10 rounded text-xs font-mono text-white"
                  />
                  <span className="md:col-span-1 text-right font-mono text-xs font-bold text-orange-400">
                    {(Number(row.placementPts) || 0) + (Number(row.killPts) || 0)}
                  </span>
                  <div className="md:col-span-1 flex justify-end">
                    <button
                      type="button"
                      onClick={() => setPointsTable((prev) => prev.filter((_, i) => i !== idx))}
                      aria-label={`Remove tournament team row ${idx + 1}`}
                      className="p-1.5 bg-zinc-900 hover:bg-red-600/20 border border-white/10 rounded text-red-400 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
          <div className="flex items-center gap-5 text-sm text-zinc-300">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={form.published} onChange={(e) => setForm((f) => ({ ...f, published: e.target.checked }))} className="accent-red-600" />
              Published
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={form.isDemo} onChange={(e) => setForm((f) => ({ ...f, isDemo: e.target.checked }))} className="accent-amber-500" />
              Demo Data
            </label>
          </div>
          <button type="submit" disabled={saving} className="inline-flex items-center gap-2 px-5 py-2.5 bg-red-600 hover:bg-red-500 text-white text-sm font-semibold rounded-md cursor-pointer">
            <Plus className="w-4 h-4" />
            {saving ? 'Saving…' : editingId ? 'Update Tournament' : 'Create Tournament'}
          </button>
        </div>
      </form>

      <div className="space-y-2">
        {tournaments.map((t) => (
          <div key={t.id} className="bg-[#111114] border border-white/10 rounded-lg p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-semibold text-white">
                {t.name}
                {!t.published && <span className="ml-2 text-[10px] font-mono uppercase text-zinc-500">Draft</span>}
              </p>
              <p className="text-xs font-mono text-zinc-400">
                {t.date} · Prize {t.prizePool} · Fee {t.entryFee}
                {t.pointsTable && t.pointsTable.length > 0 ? ` · ${t.pointsTable.length} teams` : ''}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <MatchStatusText status={t.status} />
              <button type="button" aria-label={`Toggle publish for ${t.name}`} onClick={() => togglePublishField('tournaments', t.id, !t.published)} className="p-1.5 bg-zinc-900 border border-white/10 rounded text-zinc-300 cursor-pointer">{t.published ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}</button>
              <button
                type="button"
                aria-label={`Edit ${t.name}`}
                onClick={() => {
                  setEditingId(t.id);
                  setForm({
                    name: t.name,
                    date: t.date,
                    endDate: t.endDate || '',
                    registrationDeadline: t.registrationDeadline || '',
                    entryFee: t.entryFee,
                    prizePool: t.prizePool,
                    format: t.format,
                    status: t.status,
                    rules: t.rules,
                    eligibility: t.eligibility,
                    scheduleNotes: t.scheduleNotes || '',
                    winnerTeam: t.winnerTeam || '',
                    runnerUpTeam: t.runnerUpTeam || '',
                    posterUrl: t.posterUrl || '',
                    galleryUrls: t.galleryUrls || [],
                    published: t.published,
                    isDemo: t.isDemo,
                  });
                  setPointsTable(
                    (t.pointsTable || []).map((row) => ({
                      rank: row.rank,
                      teamName: row.teamName,
                      matchesPlayed: row.matchesPlayed,
                      booyahs: row.booyahs,
                      placementPts: row.placementPts,
                      killPts: row.killPts,
                      totalPts: row.totalPts,
                    }))
                  );
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="p-1.5 bg-zinc-900 border border-white/10 rounded text-zinc-200 cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5" />
              </button>
              <button type="button" aria-label={`Delete ${t.name}`} onClick={() => setPendingDelete(t)} className="p-1.5 bg-zinc-900 border border-white/10 rounded text-red-400 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
            </div>
          </div>
        ))}
      </div>

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete Tournament"
        description={`Permanently delete "${pendingDelete?.name}"?`}
        busy={busyDelete}
        onConfirm={async () => {
          if (!pendingDelete) return;
          setBusyDelete(true);
          try {
            await deleteCollectionDoc('tournaments', pendingDelete.id);
            if (editingId === pendingDelete.id) resetForm();
            onNotify('Tournament deleted.');
          } catch (err) {
            onNotify(err instanceof Error ? err.message : 'Delete failed.', true);
          } finally {
            setBusyDelete(false);
            setPendingDelete(null);
          }
        }}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
}

export function AdminResultsManager({
  onNotify,
}: {
  onNotify: (msg: string, isError?: boolean) => void;
}) {
  const { results, tournaments } = useEsportsData();
  const { user } = useAuth();
  const today = getTodayIST();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<ResultItem | null>(null);
  const [busyDelete, setBusyDelete] = useState(false);

  const emptyResultForm = () => ({
    matchTitle: '',
    tournamentId: '',
    date: today,
    map: 'Bermuda',
    matchType: 'Free Scrim' as MatchType,
    teamPosition: '',
    teamPlacementPts: '',
    teamBooyahs: '',
    winnerKills: 0,
    mvpPlayer: '',
    screenshotUrls: [] as string[],
    notes: '',
    published: true,
    isDemo: false,
  });

  const [form, setForm] = useState(emptyResultForm);
  const [rankings, setRankings] = useState<RankingRow[]>([
    { rank: 1, teamName: '', kills: 0, placementPts: 12, booyahs: 1, totalPts: 12 },
  ]);

  const resetForm = () => {
    setEditingId(null);
    setForm(emptyResultForm());
    setRankings([{ rank: 1, teamName: '', kills: 0, placementPts: 12, booyahs: 1, totalPts: 12 }]);
  };

  const startEdit = (r: ResultItem) => {
    setEditingId(r.id);
    setForm({
      matchTitle: r.matchTitle,
      tournamentId: r.tournamentId || '',
      date: r.date,
      map: r.map,
      matchType: r.matchType,
      teamPosition: r.teamPosition || '',
      teamPlacementPts: typeof r.teamPlacementPts === 'number' ? String(r.teamPlacementPts) : '',
      teamBooyahs: typeof r.teamBooyahs === 'number' ? String(r.teamBooyahs) : '',
      winnerKills: r.winnerKills ?? 0,
      mvpPlayer: r.mvpPlayer || '',
      screenshotUrls: r.screenshotUrls || [],
      notes: r.notes || '',
      published: r.published,
      isDemo: r.isDemo,
    });
    if (r.rankings && r.rankings.length > 0) {
      setRankings(
        r.rankings.map((row) => ({
          rank: row.rank,
          teamName: row.teamName,
          kills: row.kills,
          placementPts: row.placementPts,
          booyahs: typeof row.booyahs === 'number' ? row.booyahs : row.rank === 1 ? 1 : 0,
          totalPts: row.totalPts,
        }))
      );
    } else {
      setRankings([{ rank: 1, teamName: '', kills: 0, placementPts: 12, booyahs: 1, totalPts: 12 }]);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const suggestedPlacementPts = (() => {
    const parsed = parsePositionRank(form.teamPosition);
    return parsed !== null ? computeFreeFirePlacementPoints(parsed) : 0;
  })();

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    try {
      const validShots = form.screenshotUrls
        .map((u) => sanitizeExternalUrl(u))
        .filter((u): u is string => Boolean(u))
        .slice(0, 6);
      const validRows: RankingRow[] = rankings
        .filter((r) => r.teamName.trim())
        .slice(0, 16)
        .map((r) => {
          const kills = Math.min(100, Math.max(0, Number(r.kills) || 0));
          const pos = Math.min(500, Math.max(0, Number(r.placementPts) || 0));
          const booyahs = Math.min(
            100,
            Math.max(0, typeof r.booyahs === 'number' ? r.booyahs : r.rank === 1 ? 1 : 0)
          );
          return {
            rank: Math.min(24, Math.max(1, Number(r.rank) || 1)),
            teamName: r.teamName.trim().slice(0, 80),
            kills,
            placementPts: pos,
            booyahs,
            totalPts: pos + kills,
          };
        });

      const removeFields: string[] = [];
      const parsedTeamPlacement =
        form.teamPlacementPts.trim() === ''
          ? undefined
          : Math.min(500, Math.max(0, Math.round(Number(form.teamPlacementPts))));
      if (parsedTeamPlacement === undefined) removeFields.push('teamPlacementPts');

      const parsedTeamBooyahs =
        form.teamBooyahs.trim() === ''
          ? undefined
          : Math.min(100, Math.max(0, Math.round(Number(form.teamBooyahs))));
      if (parsedTeamBooyahs === undefined) removeFields.push('teamBooyahs');

      const payload: SaveResultPayload = {
        matchTitle: form.matchTitle.trim(),
        tournamentId: form.tournamentId || '',
        date: form.date,
        map: form.map,
        matchType: form.matchType,
        teamPosition: form.teamPosition.trim(),
        teamPlacementPts: parsedTeamPlacement,
        teamBooyahs: parsedTeamBooyahs,
        winnerKills: Math.min(100, Math.max(0, Number(form.winnerKills) || 0)),
        mvpPlayer: form.mvpPlayer.trim() || '',
        notes: form.notes.trim() || '',
        rankings: validRows,
        screenshotUrls: validShots,
        published: form.published,
        isDemo: form.isDemo,
        ownerId: user.uid,
      };
      await saveCollectionDoc<ResultItem>(
        'results',
        payload,
        editingId || undefined,
        editingId ? removeFields : undefined
      );
      onNotify(editingId ? 'Result updated.' : 'Result published to leaderboard & gallery.');
      resetForm();
    } catch (error) {
      onNotify(error instanceof Error ? error.message : 'Failed to save result.', true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      <form onSubmit={handleSubmit} className="bg-[#111114] border border-white/10 rounded-lg p-6 space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h2 className="font-display text-2xl font-bold uppercase text-white">
            {editingId ? 'Edit Match Result' : 'Post Match Result'}
          </h2>
          {editingId && (
            <button type="button" onClick={resetForm} className="text-xs text-zinc-400 hover:text-white cursor-pointer">
              Cancel Edit
            </button>
          )}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <label className="md:col-span-2 block space-y-1">
            <span className="text-xs text-zinc-400">Match Title *</span>
            <input required value={form.matchTitle} onChange={(e) => setForm((f) => ({ ...f, matchTitle: e.target.value }))} className="w-full px-3 py-2 bg-[#0b0b0e] border border-white/10 rounded text-sm text-white" />
          </label>
          <label className="block space-y-1">
            <span className="text-xs text-zinc-400">Date *</span>
            <input type="date" required value={form.date} onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))} className="w-full px-3 py-2 bg-[#0b0b0e] border border-white/10 rounded text-sm text-white" />
          </label>
          <label className="block space-y-1">
            <span className="text-xs text-zinc-400">4BOTZ ESPORTS Position *</span>
            <input required maxLength={40} placeholder="e.g. #1, #2, 1st Place" value={form.teamPosition} onChange={(e) => setForm((f) => ({ ...f, teamPosition: e.target.value }))} className="w-full px-3 py-2 bg-[#0b0b0e] border border-white/10 rounded text-sm text-white" />
          </label>
          <label className="block space-y-1">
            <span className="text-xs text-zinc-400">4BOTZ Position Points</span>
            <input
              type="number"
              min={0}
              max={500}
              placeholder={`Auto (${suggestedPlacementPts})`}
              value={form.teamPlacementPts}
              onChange={(e) => setForm((f) => ({ ...f, teamPlacementPts: e.target.value }))}
              className="w-full px-3 py-2 bg-[#0b0b0e] border border-white/10 rounded text-sm font-mono text-white placeholder:text-zinc-600"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs text-zinc-400">4BOTZ Booyahs</span>
            <input
              type="number"
              min={0}
              max={100}
              placeholder={`Auto (${parsePositionRank(form.teamPosition) === 1 ? 1 : 0})`}
              value={form.teamBooyahs}
              onChange={(e) => setForm((f) => ({ ...f, teamBooyahs: e.target.value }))}
              className="w-full px-3 py-2 bg-[#0b0b0e] border border-white/10 rounded text-sm font-mono text-emerald-400 placeholder:text-zinc-600"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs text-zinc-400">4BOTZ ESPORTS Kills</span>
            <input type="number" min={0} max={100} value={form.winnerKills} onChange={(e) => setForm((f) => ({ ...f, winnerKills: Number(e.target.value) }))} className="w-full px-3 py-2 bg-[#0b0b0e] border border-white/10 rounded text-sm font-mono text-white" />
          </label>
          <label className="block space-y-1">
            <span className="text-xs text-zinc-400">MVP Player</span>
            <input value={form.mvpPlayer} onChange={(e) => setForm((f) => ({ ...f, mvpPlayer: e.target.value }))} className="w-full px-3 py-2 bg-[#0b0b0e] border border-white/10 rounded text-sm text-white" />
          </label>
          <label className="block space-y-1">
            <span className="text-xs text-zinc-400">Match Type</span>
            <select value={form.matchType} onChange={(e) => setForm((f) => ({ ...f, matchType: e.target.value as MatchType }))} className="w-full px-3 py-2 bg-[#0b0b0e] border border-white/10 rounded text-sm text-white">
              {MATCH_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </label>
          <div className="md:col-span-3">
            <MapMultiSelect
              label="Maps"
              value={form.map}
              onChange={(nextMap) => setForm((f) => ({ ...f, map: nextMap }))}
            />
          </div>
          <label className="block space-y-1">
            <span className="text-xs text-zinc-400">Tournament (optional)</span>
            <select value={form.tournamentId} onChange={(e) => setForm((f) => ({ ...f, tournamentId: e.target.value }))} className="w-full px-3 py-2 bg-[#0b0b0e] border border-white/10 rounded text-sm text-white">
              <option value="">None</option>
              {tournaments.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
          </label>
          <label className="md:col-span-2 block space-y-1">
            <span className="text-xs text-zinc-400">Match Notes (optional)</span>
            <textarea
              rows={2}
              maxLength={1000}
              value={form.notes}
              onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
              placeholder="Bonus details, tie-breaker notes, or link: https://..."
              className="w-full px-3 py-2 bg-[#0b0b0e] border border-white/10 rounded text-sm text-white"
            />
          </label>
        </div>

        <div className="pt-2 border-t border-white/8">
          <MultiImageUploadField
            label="Result Screenshots"
            values={form.screenshotUrls}
            onChange={(urls) => setForm((f) => ({ ...f, screenshotUrls: urls }))}
            maxImages={6}
            category="Result"
            linkedEntityType="match"
            linkedEntityId={editingId || undefined}
          />
        </div>

        <div className="space-y-3 pt-2 border-t border-white/8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-zinc-300 block">
                Team Leaderboard Rankings
              </span>
              <span className="text-[11px] text-zinc-500">
                Position points &amp; Booyah auto-fill from rank and can be customized per team.
              </span>
            </div>
            <button
              type="button"
              onClick={() =>
                setRankings((rows) => {
                  if (rows.length >= 16) return rows;
                  const nextRank = rows.length + 1;
                  const pos = computeFreeFirePlacementPoints(nextRank);
                  return [
                    ...rows,
                    {
                      rank: nextRank,
                      teamName: '',
                      kills: 0,
                      placementPts: pos,
                      booyahs: nextRank === 1 ? 1 : 0,
                      totalPts: pos,
                    },
                  ];
                })
              }
              className="text-xs font-semibold text-orange-400 hover:text-orange-300 cursor-pointer"
            >
              + Add Team Row
            </button>
          </div>
          <div className="hidden md:grid grid-cols-12 gap-2 text-[10px] font-mono uppercase text-zinc-500 px-1">
            <span className="col-span-1">Rank</span>
            <span className="col-span-4">Team Name</span>
            <span className="col-span-1">Kills</span>
            <span className="col-span-2">Position Pts</span>
            <span className="col-span-2">Booyahs</span>
            <span className="col-span-1 text-right">Total</span>
            <span className="col-span-1" />
          </div>
          {rankings.map((row, idx) => {
            const liveTotal = (Number(row.placementPts) || 0) + (Number(row.kills) || 0);
            return (
              <div key={idx} className="grid grid-cols-2 md:grid-cols-12 gap-2 items-center bg-[#0b0b0e]/60 md:bg-transparent p-2.5 md:p-0 rounded border border-white/6 md:border-0">
                <input
                  type="number"
                  min={1}
                  max={24}
                  value={row.rank}
                  onChange={(e) => {
                    const r = Number(e.target.value) || 1;
                    const autoPos = computeFreeFirePlacementPoints(r);
                    setRankings((prev) =>
                      prev.map((item, i) =>
                        i === idx
                          ? {
                              ...item,
                              rank: r,
                              placementPts: autoPos,
                              booyahs: r === 1 ? Math.max(1, item.booyahs ?? 0) : 0,
                              totalPts: autoPos + (Number(item.kills) || 0),
                            }
                          : item
                      )
                    );
                  }}
                  aria-label={`Rank row ${idx + 1}`}
                  className="md:col-span-1 px-2 py-1.5 bg-[#0b0b0e] border border-white/10 rounded text-xs font-mono text-white"
                />
                <input
                  placeholder="Team name"
                  value={row.teamName}
                  onChange={(e) =>
                    setRankings((prev) =>
                      prev.map((item, i) => (i === idx ? { ...item, teamName: e.target.value } : item))
                    )
                  }
                  aria-label={`Team name row ${idx + 1}`}
                  className="md:col-span-4 px-2.5 py-1.5 bg-[#0b0b0e] border border-white/10 rounded text-xs text-white"
                />
                <input
                  type="number"
                  min={0}
                  max={100}
                  placeholder="Kills"
                  value={row.kills}
                  onChange={(e) => {
                    const kills = Number(e.target.value) || 0;
                    setRankings((prev) =>
                      prev.map((item, i) =>
                        i === idx
                          ? { ...item, kills, totalPts: (Number(item.placementPts) || 0) + kills }
                          : item
                      )
                    );
                  }}
                  aria-label={`Kills row ${idx + 1}`}
                  className="md:col-span-1 px-2 py-1.5 bg-[#0b0b0e] border border-white/10 rounded text-xs font-mono text-white"
                />
                <input
                  type="number"
                  min={0}
                  max={500}
                  placeholder="Pos Pts"
                  value={row.placementPts}
                  onChange={(e) => {
                    const pos = Number(e.target.value) || 0;
                    setRankings((prev) =>
                      prev.map((item, i) =>
                        i === idx
                          ? { ...item, placementPts: pos, totalPts: pos + (Number(item.kills) || 0) }
                          : item
                      )
                    );
                  }}
                  aria-label={`Position points row ${idx + 1}`}
                  className="md:col-span-2 px-2 py-1.5 bg-[#0b0b0e] border border-white/10 rounded text-xs font-mono text-white"
                />
                <input
                  type="number"
                  min={0}
                  max={100}
                  placeholder="Booyahs"
                  value={row.booyahs ?? 0}
                  onChange={(e) => {
                    const booyahs = Math.max(0, Number(e.target.value) || 0);
                    setRankings((prev) =>
                      prev.map((item, i) => (i === idx ? { ...item, booyahs } : item))
                    );
                  }}
                  aria-label={`Booyahs row ${idx + 1}`}
                  className="md:col-span-2 px-2 py-1.5 bg-[#0b0b0e] border border-white/10 rounded text-xs font-mono text-emerald-400"
                />
                <span className="md:col-span-1 text-right font-mono text-xs font-bold text-orange-400">
                  {liveTotal}
                </span>
                <div className="md:col-span-1 flex justify-end">
                  <button
                    type="button"
                    onClick={() =>
                      setRankings((prev) =>
                        prev.length <= 1
                          ? [{ rank: 1, teamName: '', kills: 0, placementPts: 12, booyahs: 1, totalPts: 12 }]
                          : prev.filter((_, i) => i !== idx)
                      )
                    }
                    aria-label={`Remove team row ${idx + 1}`}
                    className="p-1.5 bg-zinc-900 hover:bg-red-600/20 border border-white/10 rounded text-red-400 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
          <div className="flex items-center gap-5 text-sm text-zinc-300">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={form.published} onChange={(e) => setForm((f) => ({ ...f, published: e.target.checked }))} className="accent-red-600" />
              Published
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={form.isDemo} onChange={(e) => setForm((f) => ({ ...f, isDemo: e.target.checked }))} className="accent-amber-500" />
              Demo Data
            </label>
          </div>
          <button type="submit" disabled={saving} className="px-5 py-2.5 bg-red-600 hover:bg-red-500 text-white text-sm font-semibold rounded-md cursor-pointer">
            {saving ? 'Saving…' : editingId ? 'Update Result' : 'Publish Result'}
          </button>
        </div>
      </form>

      <div className="space-y-2">
        {results.map((r) => (
          <div key={r.id} className="bg-[#111114] border border-white/10 rounded-lg p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-semibold text-white">
                {r.matchTitle}
                {!r.published && <span className="ml-2 text-[10px] font-mono uppercase text-zinc-500">Draft</span>}
              </p>
              <p className="text-xs font-mono text-zinc-400">
                4BOTZ: {formatFourBotzPosition(r) || '—'}
                {typeof r.teamPlacementPts === 'number' ? ` · PosPts ${r.teamPlacementPts}` : ''}
                {typeof r.teamBooyahs === 'number' ? ` · Booyah ${r.teamBooyahs}` : ''}
                {typeof r.winnerKills === 'number' ? ` · Kills ${r.winnerKills}` : ''}
                {` · ${r.date} · ${r.map}`}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label={`Toggle publish for ${r.matchTitle}`}
                onClick={async () => {
                  await togglePublishField('results', r.id, !r.published);
                  onNotify(`Result "${r.matchTitle}" ${r.published ? 'unpublished' : 'published'}.`);
                }}
                className="p-1.5 bg-zinc-900 border border-white/10 rounded text-zinc-300 cursor-pointer"
              >
                {r.published ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              </button>
              <button
                type="button"
                aria-label={`Edit ${r.matchTitle}`}
                onClick={() => startEdit(r)}
                className="p-1.5 bg-zinc-900 border border-white/10 rounded text-zinc-200 cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                aria-label={`Delete ${r.matchTitle}`}
                onClick={() => setPendingDelete(r)}
                className="p-1.5 bg-zinc-900 border border-white/10 rounded text-red-400 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete Match Result"
        description={`Permanently delete result "${pendingDelete?.matchTitle}"?`}
        busy={busyDelete}
        onConfirm={async () => {
          if (!pendingDelete) return;
          setBusyDelete(true);
          try {
            await deleteCollectionDoc('results', pendingDelete.id);
            if (editingId === pendingDelete.id) resetForm();
            onNotify('Result deleted.');
          } catch (err) {
            onNotify(err instanceof Error ? err.message : 'Delete failed.', true);
          } finally {
            setBusyDelete(false);
            setPendingDelete(null);
          }
        }}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
}

export function AdminAnnouncementsManager({
  onNotify,
}: {
  onNotify: (msg: string, isError?: boolean) => void;
}) {
  const { announcements } = useEsportsData();
  const { user } = useAuth();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<AnnouncementItem | null>(null);
  const [busyDelete, setBusyDelete] = useState(false);
  const [form, setForm] = useState({
    title: '',
    body: '',
    category: 'General' as AnnouncementCategory,
    pinned: false,
    publishAt: '',
    imageUrl: '',
    published: true,
    isDemo: false,
  });

  const resetForm = () => {
    setEditingId(null);
    setForm({
      title: '',
      body: '',
      category: 'General',
      pinned: false,
      publishAt: '',
      imageUrl: '',
      published: true,
      isDemo: false,
    });
  };

  const startEdit = (a: AnnouncementItem) => {
    setEditingId(a.id);
    setForm({
      title: a.title,
      body: a.body,
      category: a.category,
      pinned: a.pinned,
      publishAt: a.publishAt || '',
      imageUrl: a.imageUrl || '',
      published: a.published,
      isDemo: a.isDemo,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    try {
      const payload: SaveAnnouncementPayload = {
        title: form.title.trim(),
        body: form.body.trim(),
        category: form.category,
        pinned: form.pinned,
        publishAt: form.publishAt || '',
        imageUrl: sanitizeExternalUrl(form.imageUrl) || '',
        published: form.published,
        isDemo: form.isDemo,
        ownerId: user.uid,
      };
      await saveCollectionDoc<AnnouncementItem>('announcements', payload, editingId || undefined);
      onNotify(editingId ? 'Announcement updated.' : 'Announcement published.');
      resetForm();
    } catch (error) {
      onNotify(error instanceof Error ? error.message : 'Failed to save announcement.', true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      <form onSubmit={handleSubmit} className="bg-[#111114] border border-white/10 rounded-lg p-6 space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h2 className="font-display text-2xl font-bold uppercase text-white">
            {editingId ? 'Edit Announcement' : 'Post Announcement'}
          </h2>
          {editingId && (
            <button type="button" onClick={resetForm} className="text-xs text-zinc-400 hover:text-white cursor-pointer">
              Cancel Edit
            </button>
          )}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <label className="md:col-span-2 block space-y-1">
            <span className="text-xs text-zinc-400">Title *</span>
            <input required value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} className="w-full px-3 py-2 bg-[#0b0b0e] border border-white/10 rounded text-sm text-white" />
          </label>
          <label className="block space-y-1">
            <span className="text-xs text-zinc-400">Category</span>
            <select value={form.category} onChange={(e) => setForm((f) => ({ ...f, category: e.target.value as AnnouncementCategory }))} className="w-full px-3 py-2 bg-[#0b0b0e] border border-white/10 rounded text-sm text-white">
              {ANNOUNCEMENT_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </label>
        </div>
        <label className="block space-y-1">
          <span className="text-xs text-zinc-400">Message *</span>
          <textarea rows={3} required value={form.body} onChange={(e) => setForm((f) => ({ ...f, body: e.target.value }))} className="w-full px-3 py-2 bg-[#0b0b0e] border border-white/10 rounded text-sm text-white" />
        </label>
        <div className="space-y-4">
          <ImageUploadField
            label="Announcement Banner Image (optional)"
            value={form.imageUrl}
            onChange={(url) => setForm((f) => ({ ...f, imageUrl: url }))}
            category="Announcement"
            linkedEntityType="announcement"
            linkedEntityId={editingId || undefined}
            published={form.published}
            helperText="Displayed on the homepage announcement card."
          />
          <label className="block space-y-1 max-w-sm">
            <span className="text-xs text-zinc-400">Schedule Note (optional)</span>
            <input type="datetime-local" value={form.publishAt} onChange={(e) => setForm((f) => ({ ...f, publishAt: e.target.value }))} className="w-full px-3 py-2 bg-[#0b0b0e] border border-white/10 rounded text-sm text-white" />
          </label>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-5 text-sm text-zinc-300">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={form.pinned} onChange={(e) => setForm((f) => ({ ...f, pinned: e.target.checked }))} className="accent-orange-500" />
              Pin announcement
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={form.published} onChange={(e) => setForm((f) => ({ ...f, published: e.target.checked }))} className="accent-red-600" />
              Published
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={form.isDemo} onChange={(e) => setForm((f) => ({ ...f, isDemo: e.target.checked }))} className="accent-amber-500" />
              Demo Data
            </label>
          </div>
          <button type="submit" disabled={saving} className="px-5 py-2.5 bg-red-600 hover:bg-red-500 text-white text-sm font-semibold rounded-md cursor-pointer">
            {saving ? 'Saving…' : editingId ? 'Update Announcement' : 'Publish Announcement'}
          </button>
        </div>
      </form>

      <div className="space-y-2">
        {announcements.map((a) => (
          <div key={a.id} className="bg-[#111114] border border-white/10 rounded-lg p-4 flex items-center justify-between gap-3">
            <div>
              <p className="font-semibold text-white inline-flex items-center gap-2">
                {a.pinned && <Pin className="w-3.5 h-3.5 text-orange-400" />}
                {a.title}
              </p>
              <p className="text-xs text-zinc-400">{a.category} · {a.published ? 'Published' : 'Draft'}</p>
            </div>
            <div className="flex items-center gap-2">
              <button type="button" aria-label={`Toggle publish for ${a.title}`} onClick={() => togglePublishField('announcements', a.id, !a.published)} className="p-1.5 bg-zinc-900 border border-white/10 rounded text-zinc-300 cursor-pointer">{a.published ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}</button>
              <button type="button" aria-label={`Edit ${a.title}`} onClick={() => startEdit(a)} className="p-1.5 bg-zinc-900 border border-white/10 rounded text-zinc-200 cursor-pointer"><Edit3 className="w-3.5 h-3.5" /></button>
              <button type="button" aria-label={`Delete ${a.title}`} onClick={() => setPendingDelete(a)} className="p-1.5 bg-zinc-900 border border-white/10 rounded text-red-400 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
            </div>
          </div>
        ))}
      </div>

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete Announcement"
        description={`Permanently delete "${pendingDelete?.title}"?`}
        busy={busyDelete}
        onConfirm={async () => {
          if (!pendingDelete) return;
          setBusyDelete(true);
          try {
            await deleteCollectionDoc('announcements', pendingDelete.id);
            if (editingId === pendingDelete.id) resetForm();
            onNotify('Announcement deleted.');
          } catch (err) {
            onNotify(err instanceof Error ? err.message : 'Delete failed.', true);
          } finally {
            setBusyDelete(false);
            setPendingDelete(null);
          }
        }}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
}

export function AdminSettingsManager({
  onNotify,
}: {
  onNotify: (msg: string, isError?: boolean) => void;
}) {
  const { settings, hasSavedSettings } = useEsportsData();
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    brandName: settings.brandName,
    tagline: settings.tagline,
    logoUrl: settings.logoUrl || '',
    bannerUrl: settings.bannerUrl || '',
    liveStatusText: settings.liveStatusText || '',
    contactEmail: settings.contactEmail || '',
    whatsappNumber: settings.whatsappNumber || '',
    instagramUrl: settings.instagramUrl || '',
    youtubeUrl: settings.youtubeUrl || '',
    discordUrl: settings.discordUrl || '',
    twitterUrl: settings.twitterUrl || '',
    footerNotice: settings.footerNotice || '',
  });

  useEffect(() => {
    setForm({
      brandName: settings.brandName,
      tagline: settings.tagline,
      logoUrl: settings.logoUrl || '',
      bannerUrl: settings.bannerUrl || '',
      liveStatusText: settings.liveStatusText || '',
      contactEmail: settings.contactEmail || '',
      whatsappNumber: settings.whatsappNumber || '',
      instagramUrl: settings.instagramUrl || '',
      youtubeUrl: settings.youtubeUrl || '',
      discordUrl: settings.discordUrl || '',
      twitterUrl: settings.twitterUrl || '',
      footerNotice: settings.footerNotice || '',
    });
  }, [settings]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveWebsiteSettings(
        {
          brandName: form.brandName.trim() || '4B ESPORTS',
          tagline: form.tagline.trim() || 'COMPETE. DOMINATE. CONQUER.',
          logoUrl: sanitizeExternalUrl(form.logoUrl) || undefined,
          bannerUrl: sanitizeExternalUrl(form.bannerUrl) || undefined,
          liveStatusText: form.liveStatusText.trim() || undefined,
          contactEmail: form.contactEmail.trim() || undefined,
          whatsappNumber: form.whatsappNumber.trim() || undefined,
          instagramUrl: sanitizeExternalUrl(form.instagramUrl) || undefined,
          youtubeUrl: sanitizeExternalUrl(form.youtubeUrl) || undefined,
          discordUrl: sanitizeExternalUrl(form.discordUrl) || undefined,
          twitterUrl: sanitizeExternalUrl(form.twitterUrl) || undefined,
          footerNotice: form.footerNotice.trim() || undefined,
        },
        hasSavedSettings
      );
      onNotify('Website settings saved and applied live.');
    } catch (error) {
      onNotify(error instanceof Error ? error.message : 'Failed to save settings.', true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="bg-[#111114] border border-white/10 rounded-lg p-6 space-y-5">
      <div>
        <h2 className="font-display text-2xl font-bold uppercase text-white">Website Settings</h2>
        <p className="text-xs text-zinc-400 mt-0.5">Changes update the public navigation, hero banner, and footer immediately.</p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <label className="block space-y-1">
          <span className="text-xs text-zinc-400">Brand Name *</span>
          <input required value={form.brandName} onChange={(e) => setForm((f) => ({ ...f, brandName: e.target.value }))} className="w-full px-3 py-2 bg-[#0b0b0e] border border-white/10 rounded text-sm text-white" />
        </label>
        <label className="block space-y-1">
          <span className="text-xs text-zinc-400">Tagline *</span>
          <input required value={form.tagline} onChange={(e) => setForm((f) => ({ ...f, tagline: e.target.value }))} className="w-full px-3 py-2 bg-[#0b0b0e] border border-white/10 rounded text-sm text-white" />
        </label>
        <div className="md:col-span-2 grid grid-cols-1 lg:grid-cols-2 gap-4 pt-1">
          <ImageUploadField
            label="Brand Logo Image"
            value={form.logoUrl}
            onChange={(url) => setForm((f) => ({ ...f, logoUrl: url }))}
            category="Logo"
            linkedEntityType="site"
            helperText="Shown in navbar, footer, and admin login screen."
          />
          <ImageUploadField
            label="Homepage Hero Banner"
            value={form.bannerUrl}
            onChange={(url) => setForm((f) => ({ ...f, bannerUrl: url }))}
            category="Banner"
            linkedEntityType="site"
            helperText="Full-bleed backdrop image on the public homepage."
          />
        </div>
        <label className="block space-y-1">
          <span className="text-xs text-zinc-400">Hero Status Line</span>
          <input value={form.liveStatusText} onChange={(e) => setForm((f) => ({ ...f, liveStatusText: e.target.value }))} className="w-full px-3 py-2 bg-[#0b0b0e] border border-white/10 rounded text-sm text-white" />
        </label>
        <label className="block space-y-1">
          <span className="text-xs text-zinc-400">Contact Email</span>
          <input type="email" value={form.contactEmail} onChange={(e) => setForm((f) => ({ ...f, contactEmail: e.target.value }))} className="w-full px-3 py-2 bg-[#0b0b0e] border border-white/10 rounded text-sm text-white" />
        </label>
        <label className="block space-y-1">
          <span className="text-xs text-zinc-400">WhatsApp Number (with country code)</span>
          <input value={form.whatsappNumber} onChange={(e) => setForm((f) => ({ ...f, whatsappNumber: e.target.value }))} placeholder="+91 9876543210" className="w-full px-3 py-2 bg-[#0b0b0e] border border-white/10 rounded text-sm text-white" />
        </label>
        <label className="block space-y-1">
          <span className="text-xs text-zinc-400">Instagram URL</span>
          <input value={form.instagramUrl} onChange={(e) => setForm((f) => ({ ...f, instagramUrl: e.target.value }))} className="w-full px-3 py-2 bg-[#0b0b0e] border border-white/10 rounded text-sm text-white" />
        </label>
        <label className="block space-y-1">
          <span className="text-xs text-zinc-400">YouTube URL</span>
          <input value={form.youtubeUrl} onChange={(e) => setForm((f) => ({ ...f, youtubeUrl: e.target.value }))} className="w-full px-3 py-2 bg-[#0b0b0e] border border-white/10 rounded text-sm text-white" />
        </label>
        <label className="block space-y-1">
          <span className="text-xs text-zinc-400">Discord URL</span>
          <input value={form.discordUrl} onChange={(e) => setForm((f) => ({ ...f, discordUrl: e.target.value }))} className="w-full px-3 py-2 bg-[#0b0b0e] border border-white/10 rounded text-sm text-white" />
        </label>
        <label className="md:col-span-2 block space-y-1">
          <span className="text-xs text-zinc-400">Footer Notice</span>
          <input value={form.footerNotice} onChange={(e) => setForm((f) => ({ ...f, footerNotice: e.target.value }))} className="w-full px-3 py-2 bg-[#0b0b0e] border border-white/10 rounded text-sm text-white" />
        </label>
      </div>
      <div className="flex justify-end">
        <button type="submit" disabled={saving} className="px-6 py-2.5 bg-red-600 hover:bg-red-500 text-white text-sm font-semibold rounded-md cursor-pointer">
          {saving ? 'Saving…' : 'Save Settings'}
        </button>
      </div>
    </form>
  );
}
