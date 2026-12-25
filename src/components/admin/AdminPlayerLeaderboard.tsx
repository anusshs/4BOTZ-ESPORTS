import { useMemo, useState, type FormEvent } from 'react';
import { Edit3, Eye, EyeOff, Plus, Trash2, Trophy, User } from 'lucide-react';
import { useEsportsData } from '../../context/EsportsDataContext';
import { useAuth } from '../../context/AuthContext';
import {
  deleteCollectionDoc,
  saveCollectionDoc,
  togglePublishField,
  type SavePlayerLeaderboardPayload,
} from '../../services/esportsService';
import {
  PLAYER_ROLES,
  type PlayerLeaderboardEntry,
  type PlayerRole,
} from '../../types/esports';
import { sanitizeExternalUrl, sortPlayerLeaderboard } from '../../utils/esportsUtils';
import { validatePlayerLeaderboardInput } from '../../utils/validation';
import { ConfirmDialog } from '../ConfirmDialog';
import { SafeImage } from '../SafeImage';
import { ImageUploadField } from './ImageUploadField';

const EMPTY_PLAYER_FORM = () => ({
  playerName: '',
  inGameUid: '',
  teamName: '',
  role: 'Rusher' as PlayerRole,
  matchesPlayed: 0,
  kills: 0,
  booyahs: 0,
  mvpCount: 0,
  points: 0,
  avatarUrl: '',
  published: true,
  isDemo: false,
});

export function AdminPlayerLeaderboard({
  onNotify,
}: {
  onNotify: (msg: string, isError?: boolean) => void;
}) {
  const { playerLeaderboard } = useEsportsData();
  const { user } = useAuth();

  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_PLAYER_FORM);
  const [saving, setSaving] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<PlayerLeaderboardEntry | null>(null);
  const [busyDelete, setBusyDelete] = useState(false);

  const ranked = useMemo(
    () => sortPlayerLeaderboard(playerLeaderboard),
    [playerLeaderboard]
  );

  const reset = () => {
    setEditingId(null);
    setForm(EMPTY_PLAYER_FORM());
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const numeric = {
      matchesPlayed: Number(form.matchesPlayed) || 0,
      kills: Number(form.kills) || 0,
      booyahs: Number(form.booyahs) || 0,
      mvpCount: Number(form.mvpCount) || 0,
      points: Number(form.points) || 0,
    };
    const err = validatePlayerLeaderboardInput({
      playerName: form.playerName,
      inGameUid: form.inGameUid,
      teamName: form.teamName,
      ...numeric,
    });
    if (err) {
      onNotify(err, true);
      return;
    }

    setSaving(true);
    try {
      const payload: SavePlayerLeaderboardPayload = {
        playerName: form.playerName.trim(),
        inGameUid: form.inGameUid.trim() || undefined,
        teamName: form.teamName.trim() || undefined,
        role: form.role,
        ...numeric,
        avatarUrl: sanitizeExternalUrl(form.avatarUrl) || undefined,
        published: form.published,
        isDemo: form.isDemo,
        ownerId: user.uid,
      };
      await saveCollectionDoc<PlayerLeaderboardEntry>(
        'playerLeaderboard',
        payload,
        editingId || undefined
      );
      onNotify(
        editingId
          ? `Updated "${payload.playerName}" on the player leaderboard.`
          : `Added "${payload.playerName}" to the player leaderboard.`
      );
      reset();
    } catch (error) {
      onNotify(error instanceof Error ? error.message : 'Save failed.', true);
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (player: PlayerLeaderboardEntry) => {
    setEditingId(player.id);
    setForm({
      playerName: player.playerName,
      inGameUid: player.inGameUid || '',
      teamName: player.teamName || '',
      role: (player.role || 'Rusher') as PlayerRole,
      matchesPlayed: player.matchesPlayed,
      kills: player.kills,
      booyahs: player.booyahs,
      mvpCount: player.mvpCount,
      points: player.points,
      avatarUrl: player.avatarUrl || '',
      published: player.published,
      isDemo: player.isDemo,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    setBusyDelete(true);
    try {
      await deleteCollectionDoc('playerLeaderboard', pendingDelete.id);
      onNotify(`Removed "${pendingDelete.playerName}" from the leaderboard.`);
    } catch (error) {
      onNotify(error instanceof Error ? error.message : 'Delete failed.', true);
    } finally {
      setBusyDelete(false);
      setPendingDelete(null);
    }
  };

  return (
    <div className="space-y-8">
      <form
        onSubmit={handleSubmit}
        className="bg-[#111114] border border-white/10 rounded-lg p-6 space-y-4"
      >
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl font-bold uppercase text-white flex items-center gap-2">
              <Trophy className="w-5 h-5 text-orange-400" />
              {editingId ? 'Edit Player Ranking' : 'Add Player to Leaderboard'}
            </h2>
            <p className="text-xs text-zinc-400 mt-0.5">
              Rankings auto-sort publicly by Total Points, Kills, Booyahs, and MVPs.
            </p>
          </div>
          {editingId && (
            <button
              type="button"
              onClick={reset}
              className="text-xs text-zinc-400 hover:text-white cursor-pointer"
            >
              Cancel Edit
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <label className="block space-y-1">
            <span className="text-xs text-zinc-400">Player IGN *</span>
            <input
              type="text"
              required
              value={form.playerName}
              onChange={(e) => setForm((f) => ({ ...f, playerName: e.target.value }))}
              placeholder="e.g. 4B_Striker"
              className="w-full px-3 py-2 bg-[#0b0b0e] border border-white/10 rounded text-sm text-white"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs text-zinc-400">Free Fire UID</span>
            <input
              type="text"
              value={form.inGameUid}
              onChange={(e) => setForm((f) => ({ ...f, inGameUid: e.target.value }))}
              placeholder="e.g. 1045928371"
              className="w-full px-3 py-2 bg-[#0b0b0e] border border-white/10 rounded text-sm font-mono text-white"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs text-zinc-400">Team / Squad Name</span>
            <input
              type="text"
              value={form.teamName}
              onChange={(e) => setForm((f) => ({ ...f, teamName: e.target.value }))}
              placeholder="e.g. 4BOTZ ESPORT"
              className="w-full px-3 py-2 bg-[#0b0b0e] border border-white/10 rounded text-sm text-white"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs text-zinc-400">Role</span>
            <select
              value={form.role}
              onChange={(e) => setForm((f) => ({ ...f, role: e.target.value as PlayerRole }))}
              className="w-full px-3 py-2 bg-[#0b0b0e] border border-white/10 rounded text-sm text-white"
            >
              {PLAYER_ROLES.map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
          </label>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          <label className="block space-y-1">
            <span className="text-xs text-zinc-400">Matches</span>
            <input
              type="number"
              min={0}
              max={1000}
              value={form.matchesPlayed}
              onChange={(e) => setForm((f) => ({ ...f, matchesPlayed: Number(e.target.value) }))}
              className="w-full px-3 py-2 bg-[#0b0b0e] border border-white/10 rounded text-sm font-mono text-white"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs text-zinc-400">Kills</span>
            <input
              type="number"
              min={0}
              max={5000}
              value={form.kills}
              onChange={(e) => setForm((f) => ({ ...f, kills: Number(e.target.value) }))}
              className="w-full px-3 py-2 bg-[#0b0b0e] border border-white/10 rounded text-sm font-mono text-white"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs text-zinc-400">Booyahs</span>
            <input
              type="number"
              min={0}
              max={500}
              value={form.booyahs}
              onChange={(e) => setForm((f) => ({ ...f, booyahs: Number(e.target.value) }))}
              className="w-full px-3 py-2 bg-[#0b0b0e] border border-white/10 rounded text-sm font-mono text-white"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs text-zinc-400">MVPs</span>
            <input
              type="number"
              min={0}
              max={500}
              value={form.mvpCount}
              onChange={(e) => setForm((f) => ({ ...f, mvpCount: Number(e.target.value) }))}
              className="w-full px-3 py-2 bg-[#0b0b0e] border border-white/10 rounded text-sm font-mono text-white"
            />
          </label>
          <label className="block space-y-1 col-span-2 sm:col-span-1">
            <span className="text-xs text-zinc-400">Total Points *</span>
            <input
              type="number"
              min={0}
              max={50000}
              value={form.points}
              onChange={(e) => setForm((f) => ({ ...f, points: Number(e.target.value) }))}
              className="w-full px-3 py-2 bg-[#0b0b0e] border border-orange-500/40 rounded text-sm font-mono font-semibold text-orange-400"
            />
          </label>
        </div>

        <ImageUploadField
          label="Player Avatar (optional)"
          value={form.avatarUrl}
          onChange={(url) => setForm((f) => ({ ...f, avatarUrl: url }))}
          category="Logo"
          linkedEntityType="site"
          linkedEntityId={editingId || undefined}
          published={form.published}
          helperText="JPG, PNG, or WEBP up to 5 MB. Displayed on the public leaderboard."
        />

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
          <label className="inline-flex items-center gap-2 text-sm text-zinc-300 cursor-pointer">
            <input
              type="checkbox"
              checked={form.published}
              onChange={(e) => setForm((f) => ({ ...f, published: e.target.checked }))}
              className="accent-red-600"
            />
            Published (visible on public leaderboard)
          </label>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-red-600 hover:bg-red-500 text-white text-sm font-semibold rounded-md cursor-pointer disabled:opacity-50"
          >
            <Plus className="w-4 h-4" />
            {saving ? 'Saving…' : editingId ? 'Update Player' : 'Add Player'}
          </button>
        </div>
      </form>

      {/* Ranked Table */}
      <div className="space-y-3">
        <h3 className="font-display text-2xl font-bold uppercase text-white">
          Player Standings ({ranked.length})
        </h3>
        {ranked.length === 0 ? (
          <div className="border border-dashed border-white/12 rounded-lg p-10 text-center text-sm text-zinc-500">
            No players added yet. Use the form above to add real player rankings.
          </div>
        ) : (
          <div className="overflow-x-auto border border-white/10 rounded-lg bg-[#111114]">
            <table className="w-full text-left border-collapse min-w-[780px]">
              <thead>
                <tr className="border-b border-white/8 text-xs font-mono uppercase tracking-wider text-zinc-500">
                  <th className="py-3 px-4">Rank</th>
                  <th className="py-3 px-4">Player</th>
                  <th className="py-3 px-4">Team</th>
                  <th className="py-3 px-4">Role</th>
                  <th className="py-3 px-4 text-right">Matches</th>
                  <th className="py-3 px-4 text-right">Kills</th>
                  <th className="py-3 px-4 text-right">Booyahs</th>
                  <th className="py-3 px-4 text-right">MVPs</th>
                  <th className="py-3 px-4 text-right">Points</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/6 text-sm">
                {ranked.map((player) => (
                  <tr key={player.id} className="hover:bg-white/[0.025]">
                    <td className="py-3 px-4 font-mono font-bold text-orange-400">
                      #{player.rank}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2.5">
                        {player.avatarUrl ? (
                          <SafeImage
                            src={player.avatarUrl}
                            alt={player.playerName}
                            className="w-8 h-8 rounded-full object-cover border border-white/15 shrink-0"
                          />
                        ) : (
                          <div className="w-8 h-8 rounded-full bg-zinc-800 border border-white/10 flex items-center justify-center shrink-0">
                            <User className="w-4 h-4 text-zinc-500" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="font-semibold text-white truncate">
                            {player.playerName}
                            {!player.published && (
                              <span className="ml-2 text-[10px] font-mono uppercase text-amber-400">
                                Draft
                              </span>
                            )}
                          </p>
                          {player.inGameUid && (
                            <p className="text-[11px] font-mono text-zinc-500">
                              UID: {player.inGameUid}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-zinc-300">{player.teamName || '—'}</td>
                    <td className="py-3 px-4 text-zinc-400 text-xs">{player.role || '—'}</td>
                    <td className="py-3 px-4 text-right font-mono text-zinc-400 tabular-nums">
                      {player.matchesPlayed}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-zinc-200 tabular-nums">
                      {player.kills}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-emerald-400 tabular-nums">
                      {player.booyahs}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-zinc-300 tabular-nums">
                      {player.mvpCount}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-bold text-white tabular-nums">
                      {player.points}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            togglePublishField('playerLeaderboard', player.id, !player.published)
                          }
                          aria-label={`Toggle publish for ${player.playerName}`}
                          className="p-1.5 bg-zinc-900 border border-white/10 rounded text-zinc-300 hover:text-white cursor-pointer"
                        >
                          {player.published ? (
                            <EyeOff className="w-3.5 h-3.5" />
                          ) : (
                            <Eye className="w-3.5 h-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => startEdit(player)}
                          aria-label={`Edit ${player.playerName}`}
                          className="p-1.5 bg-zinc-900 border border-white/10 rounded text-zinc-200 hover:text-white cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setPendingDelete(player)}
                          aria-label={`Delete ${player.playerName}`}
                          className="p-1.5 bg-zinc-900 border border-white/10 rounded text-red-400 hover:bg-red-600/20 cursor-pointer"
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
        title="Remove Player"
        description={`Delete "${pendingDelete?.playerName}" from the 4B ESPORTS player leaderboard?`}
        busy={busyDelete}
        onConfirm={confirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
}
