import { useState, type FormEvent } from 'react';
import { Archive, Edit3, Eye, EyeOff, Plus, Trash2 } from 'lucide-react';
import { useEsportsData } from '../../context/EsportsDataContext';
import { useAuth } from '../../context/AuthContext';
import {
  deleteCollectionDoc,
  saveCollectionDoc,
  togglePublishField,
  type SaveFreeScrimPayload,
  type SavePaidScrimPayload,
  type SaveRoomPayload,
} from '../../services/esportsService';
import {
  MATCH_FORMATS,
  type FreeScrimItem,
  type FreeScrimStatus,
  type MatchFormat,
  type PaidRegistrationStatus,
  type PaidScrimItem,
  type RoomDetailItem,
  type RoomStatus,
} from '../../types/esports';
import { getTodayIST, sanitizeExternalUrl } from '../../utils/esportsUtils';
import { validateRoomInput, validateScrimInput } from '../../utils/validation';
import { ConfirmDialog } from '../ConfirmDialog';
import { LinkifiedText } from '../LinkifiedText';
import { MatchStatusText } from '../UiHelpers';
import { ImageUploadField } from './ImageUploadField';
import { MapMultiSelect } from './MapMultiSelect';

export function AdminRoomsManager({
  onNotify,
}: {
  onNotify: (msg: string, isError?: boolean) => void;
}) {
  const { roomDetails, matches } = useEsportsData();
  const { user } = useAuth();
  const today = getTodayIST();

  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({
    matchName: '',
    matchId: '',
    matchDate: today,
    roomOpenTime: '19:45',
    matchStartTime: '20:00',
    releaseAtLocal: '',
    expiresAtLocal: '',
    roomId: '',
    roomPassword: '',
    map: 'Bermuda',
    imageUrl: '',
    status: 'Scheduled' as RoomStatus,
    published: false,
    archived: false,
    autoArchive: true,
    isDemo: false,
  });
  const [saving, setSaving] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<RoomDetailItem | null>(null);
  const [busyDelete, setBusyDelete] = useState(false);

  const reset = () => {
    setEditingId(null);
    setForm({
      matchName: '',
      matchId: '',
      matchDate: today,
      roomOpenTime: '19:45',
      matchStartTime: '20:00',
      releaseAtLocal: '',
      expiresAtLocal: '',
      roomId: '',
      roomPassword: '',
      map: 'Bermuda',
      imageUrl: '',
      status: 'Scheduled',
      published: false,
      archived: false,
      autoArchive: true,
      isDemo: false,
    });
  };

  const toLocalInput = (iso?: string) => {
    if (!iso) return '';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const err = validateRoomInput(form);
    if (err) {
      onNotify(err, true);
      return;
    }
    setSaving(true);
    try {
      const payload: SaveRoomPayload = {
        matchName: form.matchName.trim(),
        matchId: form.matchId.trim() || undefined,
        matchDate: form.matchDate,
        roomOpenTime: form.roomOpenTime,
        matchStartTime: form.matchStartTime,
        releaseAtIso: form.releaseAtLocal ? new Date(form.releaseAtLocal).toISOString() : undefined,
        expiresAtIso: form.expiresAtLocal ? new Date(form.expiresAtLocal).toISOString() : undefined,
        roomId: form.roomId.trim(),
        roomPassword: form.roomPassword.trim(),
        map: form.map,
        imageUrl: sanitizeExternalUrl(form.imageUrl) || undefined,
        status: form.status,
        published: form.published,
        archived: form.archived,
        autoArchive: form.autoArchive,
        isDemo: form.isDemo,
        ownerId: user.uid,
      };
      await saveCollectionDoc<RoomDetailItem>('roomDetails', payload, editingId || undefined);
      onNotify(editingId ? 'Room details updated.' : 'Room details stored securely.');
      reset();
    } catch (error) {
      onNotify(error instanceof Error ? error.message : 'Failed to save room details.', true);
    } finally {
      setSaving(false);
    }
  };

  const archiveToggle = async (room: RoomDetailItem) => {
    try {
      await saveCollectionDoc<RoomDetailItem>(
        'roomDetails',
        {
          matchName: room.matchName,
          matchId: room.matchId,
          matchDate: room.matchDate,
          roomOpenTime: room.roomOpenTime,
          matchStartTime: room.matchStartTime,
          releaseAtIso: room.releaseAtIso,
          expiresAtIso: room.expiresAtIso,
          roomId: room.roomId,
          roomPassword: room.roomPassword,
          map: room.map,
          imageUrl: room.imageUrl,
          status: room.archived ? 'Released' : 'Archived',
          published: room.published,
          archived: !room.archived,
          autoArchive: room.autoArchive,
          isDemo: room.isDemo,
          ownerId: room.ownerId,
        },
        room.id
      );
      onNotify(room.archived ? 'Room restored.' : 'Room archived and hidden from public.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Archive toggle failed.', true);
    }
  };

  return (
    <div className="space-y-8">
      <form onSubmit={handleSubmit} className="bg-[#111114] border border-white/10 rounded-lg p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-2xl font-bold uppercase text-white">
              {editingId ? 'Edit Room Credentials' : 'Add Match Room Details'}
            </h2>
            <p className="text-xs text-zinc-400 mt-0.5">
              Unpublished and archived rooms are blocked at the Firestore rule layer and never sent to public visitors.
            </p>
          </div>
          {editingId && (
            <button type="button" onClick={reset} className="text-xs text-zinc-400 hover:text-white cursor-pointer">
              Cancel Edit
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <label className="md:col-span-2 block space-y-1">
            <span className="text-xs text-zinc-400">Match Name *</span>
            <input
              type="text"
              required
              value={form.matchName}
              onChange={(e) => setForm((f) => ({ ...f, matchName: e.target.value }))}
              className="w-full px-3 py-2 bg-[#0b0b0e] border border-white/10 rounded text-sm text-white"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs text-zinc-400">Link Match (optional)</span>
            <select
              value={form.matchId}
              onChange={(e) => setForm((f) => ({ ...f, matchId: e.target.value }))}
              className="w-full px-3 py-2 bg-[#0b0b0e] border border-white/10 rounded text-sm text-white"
            >
              <option value="">None</option>
              {matches.map((m) => (
                <option key={m.id} value={m.id}>{m.matchNumber} · {m.title}</option>
              ))}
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
            <span className="text-xs text-zinc-400">Room ID *</span>
            <input
              type="text"
              required
              value={form.roomId}
              onChange={(e) => setForm((f) => ({ ...f, roomId: e.target.value }))}
              className="w-full px-3 py-2 bg-[#0b0b0e] border border-white/10 rounded text-sm font-mono text-white"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs text-zinc-400">Room Password *</span>
            <input
              type="text"
              required
              value={form.roomPassword}
              onChange={(e) => setForm((f) => ({ ...f, roomPassword: e.target.value }))}
              className="w-full px-3 py-2 bg-[#0b0b0e] border border-white/10 rounded text-sm font-mono text-orange-400"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs text-zinc-400">Match Date *</span>
            <input
              type="date"
              required
              value={form.matchDate}
              onChange={(e) => setForm((f) => ({ ...f, matchDate: e.target.value }))}
              className="w-full px-3 py-2 bg-[#0b0b0e] border border-white/10 rounded text-sm text-white"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs text-zinc-400">Status</span>
            <select
              value={form.status}
              onChange={(e) => setForm((f) => ({ ...f, status: e.target.value as RoomStatus }))}
              className="w-full px-3 py-2 bg-[#0b0b0e] border border-white/10 rounded text-sm text-white"
            >
              {(['Scheduled', 'Released', 'Live', 'Completed', 'Archived'] as RoomStatus[]).map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </label>
          <label className="block space-y-1">
            <span className="text-xs text-zinc-400">Room Opens (IST) *</span>
            <input
              type="time"
              required
              value={form.roomOpenTime}
              onChange={(e) => setForm((f) => ({ ...f, roomOpenTime: e.target.value }))}
              className="w-full px-3 py-2 bg-[#0b0b0e] border border-white/10 rounded text-sm text-white"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs text-zinc-400">Match Starts (IST) *</span>
            <input
              type="time"
              required
              value={form.matchStartTime}
              onChange={(e) => setForm((f) => ({ ...f, matchStartTime: e.target.value }))}
              className="w-full px-3 py-2 bg-[#0b0b0e] border border-white/10 rounded text-sm text-white"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs text-zinc-400">Release Countdown Time (optional)</span>
            <input
              type="datetime-local"
              value={form.releaseAtLocal}
              onChange={(e) => setForm((f) => ({ ...f, releaseAtLocal: e.target.value }))}
              className="w-full px-3 py-2 bg-[#0b0b0e] border border-white/10 rounded text-sm text-white"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs text-zinc-400">Auto-Expire Time (optional)</span>
            <input
              type="datetime-local"
              value={form.expiresAtLocal}
              onChange={(e) => setForm((f) => ({ ...f, expiresAtLocal: e.target.value }))}
              className="w-full px-3 py-2 bg-[#0b0b0e] border border-white/10 rounded text-sm text-white"
            />
          </label>
          <div className="md:col-span-2 lg:col-span-4">
            <ImageUploadField
              label="Room Lobby / Map Image (optional)"
              value={form.imageUrl}
              onChange={(url) => setForm((f) => ({ ...f, imageUrl: url }))}
              category="Banner"
              linkedEntityType="match"
              linkedEntityId={editingId || undefined}
              helperText="Displayed on the Match Room Details card alongside the countdown and room status."
              published={form.published}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
          <div className="flex flex-wrap gap-5 text-sm text-zinc-300">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.published}
                onChange={(e) => setForm((f) => ({ ...f, published: e.target.checked }))}
                className="accent-red-600"
              />
              Publish to Players
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.autoArchive}
                onChange={(e) => setForm((f) => ({ ...f, autoArchive: e.target.checked }))}
                className="accent-orange-500"
              />
              Auto-hide when expired
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.isDemo}
                onChange={(e) => setForm((f) => ({ ...f, isDemo: e.target.checked }))}
                className="accent-amber-500"
              />
              Demo Data
            </label>
          </div>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-red-600 hover:bg-red-500 text-white text-sm font-semibold rounded-md cursor-pointer disabled:opacity-50"
          >
            <Plus className="w-4 h-4" />
            {saving ? 'Saving…' : editingId ? 'Update Room' : 'Save Room'}
          </button>
        </div>
      </form>

      <div className="bg-[#111114] border border-white/10 rounded-lg overflow-hidden">
        <div className="p-4 border-b border-white/8">
          <h3 className="font-display text-xl font-bold uppercase text-white">
            Stored Rooms ({roomDetails.length})
          </h3>
        </div>
        {roomDetails.length === 0 ? (
          <p className="p-8 text-center text-sm text-zinc-500">No room details configured yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm min-w-[760px]">
              <thead>
                <tr className="border-b border-white/8 text-xs font-mono uppercase text-zinc-500">
                  <th className="py-3 px-4">Match</th>
                  <th className="py-3 px-4">Room ID / Pass</th>
                  <th className="py-3 px-4">Timing</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Public</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/6">
                {roomDetails.map((r) => (
                  <tr key={r.id}>
                    <td className="py-3 px-4 font-medium text-white">
                      {r.matchName}
                      <span className="block text-xs text-zinc-500">{r.map} · {r.matchDate}</span>
                    </td>
                    <td className="py-3 px-4 font-mono text-xs">
                      <span className="text-white">{r.roomId}</span>
                      <span className="text-zinc-500"> / </span>
                      <span className="text-orange-400">{r.roomPassword}</span>
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-zinc-300">
                      Open {r.roomOpenTime} · Start {r.matchStartTime}
                    </td>
                    <td className="py-3 px-4"><MatchStatusText status={r.archived ? 'Archived' : r.status} /></td>
                    <td className="py-3 px-4">
                      <span className={`text-xs font-medium ${r.published && !r.archived ? 'text-emerald-400' : 'text-zinc-500'}`}>
                        {r.published && !r.archived ? 'Visible' : 'Hidden'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => togglePublishField('roomDetails', r.id, !r.published)}
                          aria-label={`Toggle publish for ${r.matchName}`}
                          className="p-1.5 bg-zinc-900 border border-white/10 rounded text-zinc-300 cursor-pointer"
                        >
                          {r.published ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => archiveToggle(r)}
                          aria-label={`Archive toggle for ${r.matchName}`}
                          className="p-1.5 bg-zinc-900 border border-white/10 rounded text-amber-400 cursor-pointer"
                        >
                          <Archive className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(r.id);
                            setForm({
                              matchName: r.matchName,
                              matchId: r.matchId || '',
                              matchDate: r.matchDate,
                              roomOpenTime: r.roomOpenTime,
                              matchStartTime: r.matchStartTime,
                              releaseAtLocal: toLocalInput(r.releaseAtIso),
                              expiresAtLocal: toLocalInput(r.expiresAtIso),
                              roomId: r.roomId,
                              roomPassword: r.roomPassword,
                              map: r.map,
                              imageUrl: r.imageUrl || '',
                              status: r.status,
                              published: r.published,
                              archived: r.archived,
                              autoArchive: r.autoArchive,
                              isDemo: r.isDemo,
                            });
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          }}
                          aria-label={`Edit ${r.matchName}`}
                          className="p-1.5 bg-zinc-900 border border-white/10 rounded text-zinc-200 cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setPendingDelete(r)}
                          aria-label={`Delete ${r.matchName}`}
                          className="p-1.5 bg-zinc-900 border border-white/10 rounded text-red-400 cursor-pointer"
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
        title="Delete Room Details"
        description={`Delete stored credentials for "${pendingDelete?.matchName}"?`}
        busy={busyDelete}
        onConfirm={async () => {
          if (pendingDelete) {
            setBusyDelete(true);
            try {
              await deleteCollectionDoc('roomDetails', pendingDelete.id);
              if (editingId === pendingDelete.id) reset();
              onNotify('Room deleted.');
            } catch (err) {
              onNotify(err instanceof Error ? err.message : 'Failed to delete room.', true);
            } finally {
              setBusyDelete(false);
            }
          }
          setPendingDelete(null);
        }}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
}

export function AdminScrimsManager({
  onNotify,
}: {
  onNotify: (msg: string, isError?: boolean) => void;
}) {
  const { freeScrims, paidScrims } = useEsportsData();
  const { user } = useAuth();
  const today = getTodayIST();
  const [tab, setTab] = useState<'free' | 'paid'>('free');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<{ kind: 'free' | 'paid'; id: string; title: string } | null>(null);
  const [busyDelete, setBusyDelete] = useState(false);

  const [freeForm, setFreeForm] = useState({
    title: '',
    date: today,
    time: '18:30',
    slots: 48,
    map: 'Bermuda',
    format: 'Squad' as MatchFormat,
    registrationInstructions: '',
    status: 'Open' as FreeScrimStatus,
    imageUrl: '',
    published: true,
    isDemo: false,
  });

  const [paidForm, setPaidForm] = useState({
    title: '',
    date: today,
    time: '21:30',
    entryFee: '₹100 / Squad',
    prizePool: '₹1,000',
    prizeDistribution: '',
    slots: 12,
    map: 'Purgatory',
    format: 'Squad' as MatchFormat,
    paymentInstructions: '',
    registrationStatus: 'Open' as PaidRegistrationStatus,
    imageUrl: '',
    published: true,
    isDemo: false,
  });

  const resetFreeForm = () => {
    setEditingId(null);
    setFreeForm({
      title: '',
      date: today,
      time: '18:30',
      slots: 48,
      map: 'Bermuda',
      format: 'Squad',
      registrationInstructions: '',
      status: 'Open',
      imageUrl: '',
      published: true,
      isDemo: false,
    });
  };

  const resetPaidForm = () => {
    setEditingId(null);
    setPaidForm({
      title: '',
      date: today,
      time: '21:30',
      entryFee: '₹100 / Squad',
      prizePool: '₹1,000',
      prizeDistribution: '',
      slots: 12,
      map: 'Purgatory',
      format: 'Squad',
      paymentInstructions: '',
      registrationStatus: 'Open',
      imageUrl: '',
      published: true,
      isDemo: false,
    });
  };

  const handleSaveFree = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const err = validateScrimInput(freeForm);
    if (err) {
      onNotify(err, true);
      return;
    }
    const cleanImg = freeForm.imageUrl.trim() ? sanitizeExternalUrl(freeForm.imageUrl) : null;
    setSaving(true);
    try {
      const payload: SaveFreeScrimPayload = {
        title: freeForm.title.trim(),
        date: freeForm.date,
        time: freeForm.time,
        slots: Number(freeForm.slots),
        map: freeForm.map,
        format: freeForm.format,
        registrationInstructions: freeForm.registrationInstructions.trim(),
        status: freeForm.status,
        published: freeForm.published,
        isDemo: freeForm.isDemo,
        imageUrls: cleanImg ? [cleanImg] : [],
        ownerId: user.uid,
      };
      await saveCollectionDoc<FreeScrimItem>('freeScrims', payload, editingId || undefined);
      onNotify(editingId ? 'Free scrim updated.' : 'Free scrim created.');
      setEditingId(null);
      setFreeForm({ ...freeForm, title: '', registrationInstructions: '', imageUrl: '' });
    } catch (error) {
      onNotify(error instanceof Error ? error.message : 'Save failed.', true);
    } finally {
      setSaving(false);
    }
  };

  const handleSavePaid = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const err = validateScrimInput(paidForm);
    if (err) {
      onNotify(err, true);
      return;
    }
    const cleanImg = paidForm.imageUrl.trim() ? sanitizeExternalUrl(paidForm.imageUrl) : null;
    setSaving(true);
    try {
      const payload: SavePaidScrimPayload = {
        title: paidForm.title.trim(),
        date: paidForm.date,
        time: paidForm.time,
        entryFee: paidForm.entryFee.trim(),
        prizePool: paidForm.prizePool.trim(),
        prizeDistribution: paidForm.prizeDistribution.trim() || undefined,
        slots: Number(paidForm.slots),
        map: paidForm.map,
        format: paidForm.format,
        paymentInstructions: paidForm.paymentInstructions.trim(),
        registrationStatus: paidForm.registrationStatus,
        published: paidForm.published,
        isDemo: paidForm.isDemo,
        imageUrls: cleanImg ? [cleanImg] : [],
        ownerId: user.uid,
      };
      await saveCollectionDoc<PaidScrimItem>('paidScrims', payload, editingId || undefined);
      onNotify(editingId ? 'Paid scrim updated.' : 'Paid scrim created.');
      setEditingId(null);
      setPaidForm({ ...paidForm, title: '', prizeDistribution: '', paymentInstructions: '', imageUrl: '' });
    } catch (error) {
      onNotify(error instanceof Error ? error.message : 'Save failed.', true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="inline-flex p-1 bg-[#111114] border border-white/10 rounded-lg">
        <button
          type="button"
          onClick={() => {
            setTab('free');
            setEditingId(null);
          }}
          className={`px-4 py-2 text-xs font-semibold rounded-md cursor-pointer ${
            tab === 'free' ? 'bg-red-600 text-white' : 'text-zinc-400 hover:text-white'
          }`}
        >
          Free Scrims ({freeScrims.length})
        </button>
        <button
          type="button"
          onClick={() => {
            setTab('paid');
            setEditingId(null);
          }}
          className={`px-4 py-2 text-xs font-semibold rounded-md cursor-pointer ${
            tab === 'paid' ? 'bg-orange-500 text-zinc-950' : 'text-zinc-400 hover:text-white'
          }`}
        >
          Paid Scrims ({paidScrims.length})
        </button>
      </div>

      {tab === 'free' ? (
        <>
          <form onSubmit={handleSaveFree} className="bg-[#111114] border border-white/10 rounded-lg p-6 space-y-4">
            <div className="flex items-center justify-between gap-4">
              <h2 className="font-display text-2xl font-bold uppercase text-white">
                {editingId ? 'Edit Free Scrim' : 'Create Free Scrim'}
              </h2>
              {editingId && (
                <button type="button" onClick={resetFreeForm} className="text-xs text-zinc-400 hover:text-white cursor-pointer">
                  Cancel Edit
                </button>
              )}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <label className="md:col-span-2 block space-y-1">
                <span className="text-xs text-zinc-400">Title *</span>
                <input required value={freeForm.title} onChange={(e) => setFreeForm((f) => ({ ...f, title: e.target.value }))} className="w-full px-3 py-2 bg-[#0b0b0e] border border-white/10 rounded text-sm text-white" />
              </label>
              <label className="block space-y-1">
                <span className="text-xs text-zinc-400">Status</span>
                <select value={freeForm.status} onChange={(e) => setFreeForm((f) => ({ ...f, status: e.target.value as FreeScrimStatus }))} className="w-full px-3 py-2 bg-[#0b0b0e] border border-white/10 rounded text-sm text-white">
                  {(['Open', 'Live', 'Full', 'Completed', 'Closed'] as FreeScrimStatus[]).map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </label>
              <label className="block space-y-1">
                <span className="text-xs text-zinc-400">Date</span>
                <input type="date" value={freeForm.date} onChange={(e) => setFreeForm((f) => ({ ...f, date: e.target.value }))} className="w-full px-3 py-2 bg-[#0b0b0e] border border-white/10 rounded text-sm text-white" />
              </label>
              <label className="block space-y-1">
                <span className="text-xs text-zinc-400">Time (IST)</span>
                <input type="time" value={freeForm.time} onChange={(e) => setFreeForm((f) => ({ ...f, time: e.target.value }))} className="w-full px-3 py-2 bg-[#0b0b0e] border border-white/10 rounded text-sm text-white" />
              </label>
              <label className="block space-y-1">
                <span className="text-xs text-zinc-400">Slots</span>
                <input type="number" min={1} max={200} value={freeForm.slots} onChange={(e) => setFreeForm((f) => ({ ...f, slots: Number(e.target.value) }))} className="w-full px-3 py-2 bg-[#0b0b0e] border border-white/10 rounded text-sm text-white" />
              </label>
              <div className="md:col-span-3">
                <MapMultiSelect
                  label="Maps"
                  value={freeForm.map}
                  onChange={(nextMap) => setFreeForm((f) => ({ ...f, map: nextMap }))}
                />
              </div>
              <label className="block space-y-1">
                <span className="text-xs text-zinc-400">Format</span>
                <select value={freeForm.format} onChange={(e) => setFreeForm((f) => ({ ...f, format: e.target.value as MatchFormat }))} className="w-full px-3 py-2 bg-[#0b0b0e] border border-white/10 rounded text-sm text-white">
                  {MATCH_FORMATS.map((fmt) => <option key={fmt} value={fmt}>{fmt}</option>)}
                </select>
              </label>
              <div className="md:col-span-3">
                <ImageUploadField
                  label="Free Scrim Poster Image"
                  value={freeForm.imageUrl}
                  onChange={(url) => setFreeForm((f) => ({ ...f, imageUrl: url }))}
                  category="Poster"
                  linkedEntityType="scrim"
                  linkedEntityId={editingId || undefined}
                  helperText="Upload poster directly or pick from your media library."
                  published={freeForm.published}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <label className="block space-y-1">
                <span className="text-xs text-zinc-400">Registration Instructions *</span>
                <textarea rows={3} required value={freeForm.registrationInstructions} onChange={(e) => setFreeForm((f) => ({ ...f, registrationInstructions: e.target.value }))} placeholder="Example: Join lobby here — link: https://example.com" className="w-full px-3 py-2 bg-[#0b0b0e] border border-white/10 rounded text-sm text-white placeholder:text-zinc-600" />
              </label>
              <p className="text-[11px] text-zinc-500">
                Type <span className="font-mono text-zinc-300">link: https://your-url.com</span>, <span className="font-mono text-zinc-300">[link](https://your-url.com)</span>, or paste any <span className="font-mono text-zinc-300">https://</span> URL to make it clickable.
              </p>
              {freeForm.registrationInstructions.trim() && (
                <div className="p-2.5 rounded bg-[#0b0b0e] border border-white/8 text-xs text-zinc-300 whitespace-pre-line">
                  <span className="block text-[10px] font-mono uppercase tracking-wider text-zinc-500 mb-1">Preview</span>
                  <LinkifiedText text={freeForm.registrationInstructions} />
                </div>
              )}
            </div>
            <div className="flex items-center justify-between">
              <label className="inline-flex items-center gap-2 text-sm text-zinc-300 cursor-pointer">
                <input type="checkbox" checked={freeForm.published} onChange={(e) => setFreeForm((f) => ({ ...f, published: e.target.checked }))} className="accent-red-600" />
                Published
              </label>
              <button type="submit" disabled={saving} className="px-5 py-2.5 bg-red-600 hover:bg-red-500 text-white text-sm font-semibold rounded-md cursor-pointer">
                {saving ? 'Saving…' : editingId ? 'Update Free Scrim' : 'Save Free Scrim'}
              </button>
            </div>
          </form>

          <div className="space-y-2">
            {freeScrims.map((s) => (
              <div key={s.id} className="bg-[#111114] border border-white/10 rounded-lg p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-semibold text-white">
                    {s.title}
                    {!s.published && <span className="ml-2 text-[10px] font-mono uppercase text-zinc-500">Draft</span>}
                  </p>
                  <p className="text-xs font-mono text-zinc-400">{s.date} · {s.time} IST · {s.map} · {s.format} · {s.slots} slots</p>
                </div>
                <div className="flex items-center gap-2">
                  <MatchStatusText status={s.status} />
                  <button type="button" aria-label={`Toggle publish for ${s.title}`} onClick={() => togglePublishField('freeScrims', s.id, !s.published)} className="p-1.5 bg-zinc-900 border border-white/10 rounded text-zinc-300 cursor-pointer">{s.published ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}</button>
                  <button type="button" aria-label={`Edit ${s.title}`} onClick={() => { setEditingId(s.id); setFreeForm({ title: s.title, date: s.date, time: s.time, slots: s.slots, map: s.map, format: s.format, registrationInstructions: s.registrationInstructions, status: s.status, imageUrl: s.imageUrls?.[0] || '', published: s.published, isDemo: s.isDemo }); window.scrollTo({ top: 0, behavior: 'smooth' }); }} className="p-1.5 bg-zinc-900 border border-white/10 rounded text-zinc-200 cursor-pointer"><Edit3 className="w-3.5 h-3.5" /></button>
                  <button type="button" aria-label={`Delete ${s.title}`} onClick={() => setPendingDelete({ kind: 'free', id: s.id, title: s.title })} className="p-1.5 bg-zinc-900 border border-white/10 rounded text-red-400 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                </div>
              </div>
            ))}
          </div>
        </>
      ) : (
        <>
          <form onSubmit={handleSavePaid} className="bg-[#111114] border border-white/10 rounded-lg p-6 space-y-4">
            <div className="flex items-center justify-between gap-4">
              <h2 className="font-display text-2xl font-bold uppercase text-white">
                {editingId ? 'Edit Paid Scrim' : 'Create Paid Scrim'}
              </h2>
              {editingId && (
                <button type="button" onClick={resetPaidForm} className="text-xs text-zinc-400 hover:text-white cursor-pointer">
                  Cancel Edit
                </button>
              )}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <label className="md:col-span-2 block space-y-1">
                <span className="text-xs text-zinc-400">Title *</span>
                <input required value={paidForm.title} onChange={(e) => setPaidForm((f) => ({ ...f, title: e.target.value }))} className="w-full px-3 py-2 bg-[#0b0b0e] border border-white/10 rounded text-sm text-white" />
              </label>
              <label className="block space-y-1">
                <span className="text-xs text-zinc-400">Registration Status</span>
                <select value={paidForm.registrationStatus} onChange={(e) => setPaidForm((f) => ({ ...f, registrationStatus: e.target.value as PaidRegistrationStatus }))} className="w-full px-3 py-2 bg-[#0b0b0e] border border-white/10 rounded text-sm text-white">
                  {(['Open', 'Full', 'Closed'] as PaidRegistrationStatus[]).map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </label>
              <label className="block space-y-1">
                <span className="text-xs text-zinc-400">Entry Fee *</span>
                <input required value={paidForm.entryFee} onChange={(e) => setPaidForm((f) => ({ ...f, entryFee: e.target.value }))} className="w-full px-3 py-2 bg-[#0b0b0e] border border-white/10 rounded text-sm text-white" />
              </label>
              <label className="block space-y-1">
                <span className="text-xs text-zinc-400">Prize Pool *</span>
                <input required value={paidForm.prizePool} onChange={(e) => setPaidForm((f) => ({ ...f, prizePool: e.target.value }))} className="w-full px-3 py-2 bg-[#0b0b0e] border border-white/10 rounded text-sm text-white" />
              </label>
              <label className="block space-y-1">
                <span className="text-xs text-zinc-400">Slots</span>
                <input type="number" min={1} max={200} value={paidForm.slots} onChange={(e) => setPaidForm((f) => ({ ...f, slots: Number(e.target.value) }))} className="w-full px-3 py-2 bg-[#0b0b0e] border border-white/10 rounded text-sm text-white" />
              </label>
              <label className="block space-y-1">
                <span className="text-xs text-zinc-400">Date</span>
                <input type="date" value={paidForm.date} onChange={(e) => setPaidForm((f) => ({ ...f, date: e.target.value }))} className="w-full px-3 py-2 bg-[#0b0b0e] border border-white/10 rounded text-sm text-white" />
              </label>
              <label className="block space-y-1">
                <span className="text-xs text-zinc-400">Time (IST)</span>
                <input type="time" value={paidForm.time} onChange={(e) => setPaidForm((f) => ({ ...f, time: e.target.value }))} className="w-full px-3 py-2 bg-[#0b0b0e] border border-white/10 rounded text-sm text-white" />
              </label>
              <label className="block space-y-1">
                <span className="text-xs text-zinc-400">Format</span>
                <select value={paidForm.format} onChange={(e) => setPaidForm((f) => ({ ...f, format: e.target.value as MatchFormat }))} className="w-full px-3 py-2 bg-[#0b0b0e] border border-white/10 rounded text-sm text-white">
                  {MATCH_FORMATS.map((fmt) => <option key={fmt} value={fmt}>{fmt}</option>)}
                </select>
              </label>
              <div className="md:col-span-3">
                <MapMultiSelect
                  label="Maps"
                  value={paidForm.map}
                  onChange={(nextMap) => setPaidForm((f) => ({ ...f, map: nextMap }))}
                />
              </div>
            </div>
            <label className="block space-y-1">
              <span className="text-xs text-zinc-400">Prize Distribution</span>
              <input value={paidForm.prizeDistribution} onChange={(e) => setPaidForm((f) => ({ ...f, prizeDistribution: e.target.value }))} placeholder="1st: ₹500 · 2nd: ₹300" className="w-full px-3 py-2 bg-[#0b0b0e] border border-white/10 rounded text-sm text-white" />
            </label>
            <ImageUploadField
              label="Paid Scrim Poster / Payment QR Guide"
              value={paidForm.imageUrl}
              onChange={(url) => setPaidForm((f) => ({ ...f, imageUrl: url }))}
              category="Poster"
              linkedEntityType="scrim"
              linkedEntityId={editingId || undefined}
              helperText="Upload tournament poster or payment instructions image (never store private banking credentials)."
              published={paidForm.published}
            />
            <div className="space-y-1.5">
              <label className="block space-y-1">
                <span className="text-xs text-zinc-400">Payment / Verification Instructions (no private credentials) *</span>
                <textarea rows={3} required value={paidForm.paymentInstructions} onChange={(e) => setPaidForm((f) => ({ ...f, paymentInstructions: e.target.value }))} placeholder="Example: Verify slot via link: https://example.com" className="w-full px-3 py-2 bg-[#0b0b0e] border border-white/10 rounded text-sm text-white placeholder:text-zinc-600" />
              </label>
              <p className="text-[11px] text-zinc-500">
                Type <span className="font-mono text-zinc-300">link: https://your-url.com</span>, <span className="font-mono text-zinc-300">[link](https://your-url.com)</span>, or paste any <span className="font-mono text-zinc-300">https://</span> URL to make it clickable.
              </p>
              {paidForm.paymentInstructions.trim() && (
                <div className="p-2.5 rounded bg-[#0b0b0e] border border-white/8 text-xs text-zinc-300 whitespace-pre-line">
                  <span className="block text-[10px] font-mono uppercase tracking-wider text-zinc-500 mb-1">Preview</span>
                  <LinkifiedText text={paidForm.paymentInstructions} />
                </div>
              )}
            </div>
            <div className="flex items-center justify-between">
              <label className="inline-flex items-center gap-2 text-sm text-zinc-300 cursor-pointer">
                <input type="checkbox" checked={paidForm.published} onChange={(e) => setPaidForm((f) => ({ ...f, published: e.target.checked }))} className="accent-orange-500" />
                Published
              </label>
              <button type="submit" disabled={saving} className="px-5 py-2.5 bg-orange-500 hover:bg-orange-400 text-zinc-950 text-sm font-semibold rounded-md cursor-pointer">
                {saving ? 'Saving…' : editingId ? 'Update Paid Scrim' : 'Save Paid Scrim'}
              </button>
            </div>
          </form>

          <div className="space-y-2">
            {paidScrims.map((s) => (
              <div key={s.id} className="bg-[#111114] border border-white/10 rounded-lg p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-semibold text-white">
                    {s.title}
                    {!s.published && <span className="ml-2 text-[10px] font-mono uppercase text-zinc-500">Draft</span>}
                  </p>
                  <p className="text-xs font-mono text-zinc-400">{s.entryFee} → Pool {s.prizePool} · {s.format} · {s.date} {s.time} IST</p>
                </div>
                <div className="flex items-center gap-2">
                  <MatchStatusText status={s.registrationStatus} />
                  <button type="button" aria-label={`Toggle publish for ${s.title}`} onClick={() => togglePublishField('paidScrims', s.id, !s.published)} className="p-1.5 bg-zinc-900 border border-white/10 rounded text-zinc-300 cursor-pointer">{s.published ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}</button>
                  <button type="button" aria-label={`Edit ${s.title}`} onClick={() => { setEditingId(s.id); setPaidForm({ title: s.title, date: s.date, time: s.time, entryFee: s.entryFee, prizePool: s.prizePool, prizeDistribution: s.prizeDistribution || '', slots: s.slots, map: s.map, format: s.format, paymentInstructions: s.paymentInstructions, registrationStatus: s.registrationStatus, imageUrl: s.imageUrls?.[0] || '', published: s.published, isDemo: s.isDemo }); window.scrollTo({ top: 0, behavior: 'smooth' }); }} className="p-1.5 bg-zinc-900 border border-white/10 rounded text-zinc-200 cursor-pointer"><Edit3 className="w-3.5 h-3.5" /></button>
                  <button type="button" aria-label={`Delete ${s.title}`} onClick={() => setPendingDelete({ kind: 'paid', id: s.id, title: s.title })} className="p-1.5 bg-zinc-900 border border-white/10 rounded text-red-400 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title={`Delete ${pendingDelete?.kind === 'paid' ? 'Paid' : 'Free'} Scrim`}
        description={`Permanently delete "${pendingDelete?.title}"?`}
        busy={busyDelete}
        onConfirm={async () => {
          if (!pendingDelete) return;
          setBusyDelete(true);
          try {
            const col = pendingDelete.kind === 'paid' ? 'paidScrims' : 'freeScrims';
            await deleteCollectionDoc(col, pendingDelete.id);
            if (editingId === pendingDelete.id) {
              if (pendingDelete.kind === 'paid') resetPaidForm();
              else resetFreeForm();
            }
            onNotify('Scrim deleted.');
          } catch (err) {
            onNotify(err instanceof Error ? err.message : 'Failed to delete scrim.', true);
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
