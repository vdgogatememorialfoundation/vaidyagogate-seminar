"use client";

import { useState } from "react";
import {
  Calendar,
  CalendarClock,
  CheckCircle2,
  Edit3,
  Loader2,
  Plus,
  Search,
  Sliders,
  Trash2,
  X,
  Eraser,
} from "lucide-react";

function toLocalInput(iso?: string | null) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function AdminSeminarsModule({
  seminars,
  categories,
  onAddCategory,
  onReload,
  onOpenFormBuilder,
  onToast,
}: {
  seminars: any[];
  categories: string[];
  onAddCategory: (name: string) => Promise<void>;
  onReload: () => void;
  onOpenFormBuilder: (seminarId: number) => void;
  onToast: (msg: string) => void;
}) {
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [newCat, setNewCat] = useState("");

  const [form, setForm] = useState({
    title: "",
    event_category: "National Seminar",
    description: "",
    location_text: "",
    delivery_mode: "in_person",
    event_date: "",
    event_end_date: "",
    registration_start: "",
    registration_end: "",
    price: "0",
    capacity: "200",
    checkin_enabled: false,
    is_active: true,
    is_countdown_active: true,
    terms_conditions: "",
  });

  // Schedule modal
  const [schedSeminar, setSchedSeminar] = useState<any | null>(null);
  const [schedules, setSchedules] = useState<any[]>([]);
  const [loadingSched, setLoadingSched] = useState(false);
  const [newSession, setNewSession] = useState({
    title: "",
    speaker_name: "",
    start_time: "",
    end_time: "",
    location: "",
    description: "",
  });

  const openCreate = () => {
    setEditingId(null);
    setForm({
      title: "",
      event_category: categories[0] || "National Seminar",
      description: "",
      location_text: "",
      delivery_mode: "in_person",
      event_date: "",
      event_end_date: "",
      registration_start: "",
      registration_end: "",
      price: "0",
      capacity: "200",
      checkin_enabled: false,
      is_active: true,
      is_countdown_active: true,
      terms_conditions: "",
    });
    setModalOpen(true);
  };

  const openEdit = (s: any) => {
    setEditingId(Number(s.id));
    setForm({
      title: s.title || "",
      event_category: s.event_category || "National Seminar",
      description: s.description || "",
      location_text: s.location_text || s.venue_label || "",
      delivery_mode: s.delivery_mode || "in_person",
      event_date: toLocalInput(s.event_date),
      event_end_date: toLocalInput(s.event_end_date),
      registration_start: toLocalInput(s.registration_start),
      registration_end: toLocalInput(s.registration_end),
      price: String(s.price ?? 0),
      capacity: String(s.capacity ?? 200),
      checkin_enabled: Boolean(s.checkin_enabled),
      is_active: s.is_active !== false && Number(s.is_active) !== 0,
      is_countdown_active: Boolean(s.is_countdown_active ?? true),
      terms_conditions: s.terms_conditions || "",
    });
    setModalOpen(true);
  };

  async function saveSeminar(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const url = editingId ? `/api/admin/seminars/${editingId}` : "/api/admin/seminars";
      const method = editingId ? "PUT" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          ...form,
          price: Number(form.price || 0),
          capacity: Number(form.capacity || 200),
          checkin_enabled: form.checkin_enabled ? 1 : 0,
          is_active: form.is_active ? 1 : 0,
          is_countdown_active: form.is_countdown_active ? 1 : 0,
        }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok || d.error) throw new Error(d.error || "Failed to save seminar");
      onToast(editingId ? `Updated seminar "${form.title}".` : `Created seminar "${form.title}".`);
      setModalOpen(false);
      onReload();
    } catch (err: any) {
      onToast(err.message || "Error saving seminar");
    } finally {
      setSaving(false);
    }
  }

  async function deleteSeminar(s: any) {
    if (!window.confirm(`Delete seminar "${s.title}"? This cannot be undone.`)) return;
    const res = await fetch(`/api/admin/seminars/${s.id}`, { method: "DELETE", credentials: "include" });
    if (res.ok) {
      onToast(`Deleted seminar "${s.title}".`);
      onReload();
    } else {
      const d = await res.json().catch(() => ({}));
      onToast(d.error || "Could not delete seminar");
    }
  }

  async function purgeTestData(s: any) {
    if (!window.confirm(`Purge test registrations for "${s.title}"?`)) return;
    const res = await fetch(`/api/admin/seminars/${s.id}/purge-test-data`, { method: "POST", credentials: "include" });
    const d = await res.json().catch(() => ({}));
    onToast(res.ok ? d.message || "Test data purged." : d.error || "Could not purge test data.");
    onReload();
  }

  async function openSchedules(s: any) {
    setSchedSeminar(s);
    setLoadingSched(true);
    setNewSession({
      title: s.title || "",
      speaker_name: "",
      start_time: "",
      end_time: "",
      location: s.location_text || s.venue_label || "",
      description: "",
    });
    try {
      const res = await fetch("/api/event-schedules", { cache: "no-store" });
      const data = await res.json();
      const list = Array.isArray(data) ? data.filter((x: any) => Number(x.seminar_id) === Number(s.id)) : [];
      setSchedules(list);
    } finally {
      setLoadingSched(false);
    }
  }

  async function addSession(e: React.FormEvent) {
    e.preventDefault();
    if (!schedSeminar) return;
    const res = await fetch("/api/admin/event-schedules", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ ...newSession, seminar_id: schedSeminar.id }),
    });
    if (res.ok) {
      onToast("Session added to schedule.");
      openSchedules(schedSeminar);
    } else {
      const d = await res.json().catch(() => ({}));
      onToast(d.error || "Could not add session");
    }
  }

  async function deleteSession(id: number) {
    if (!window.confirm("Remove this session from the schedule?")) return;
    const res = await fetch(`/api/admin/event-schedules/${id}`, { method: "DELETE", credentials: "include" });
    if (res.ok && schedSeminar) {
      onToast("Session removed.");
      openSchedules(schedSeminar);
    }
  }

  const q = search.trim().toLowerCase();
  const filtered = seminars.filter(
    (s) => !q || String(s.title || "").toLowerCase().includes(q) || String(s.event_category || "").toLowerCase().includes(q)
  );

  return (
    <div className="space-y-5">
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="relative w-full max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search seminars or categories..."
            className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] py-2 pl-9 pr-3 text-xs outline-none focus:border-burgundy focus:bg-white"
          />
        </div>
        <div className="flex items-center gap-3">
          <span className="rounded-full bg-[#EFF6FF] px-3 py-1 text-xs font-bold text-burgundy">
            {filtered.length} {filtered.length === 1 ? "Seminar" : "Seminars"}
          </span>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 rounded-xl bg-burgundy px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-burgundy-dark"
          >
            <Plus className="h-4 w-4" /> Create Seminar
          </button>
        </div>
      </div>

      {/* Seminars Table */}
      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
        <table className="w-full text-left text-xs">
          <thead className="bg-[#0F294D] text-[11px] uppercase tracking-wider text-white">
            <tr>
              <th className="px-4 py-3.5 font-bold">ID</th>
              <th className="px-4 py-3.5 font-bold">Title &amp; Category</th>
              <th className="px-4 py-3.5 font-bold">Event Schedule</th>
              <th className="px-4 py-3.5 font-bold">Price</th>
              <th className="px-4 py-3.5 font-bold">Check-in</th>
              <th className="px-4 py-3.5 font-bold">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map((s) => (
              <tr key={s.id} className="hover:bg-[#EFF6FF]/40">
                <td className="px-4 py-3.5 font-mono font-bold text-slate-500">#{s.id}</td>
                <td className="px-4 py-3.5">
                  <p className="font-serif text-sm font-bold text-ink">{s.title}</p>
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    <span className="rounded-full bg-[#EFF6FF] px-2.5 py-0.5 text-[10px] font-bold text-burgundy">
                      {s.event_category || "National Seminar"}
                    </span>
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                      {s.portal_year || new Date().getFullYear()}
                    </span>
                  </div>
                </td>
                <td className="max-w-xs px-4 py-3.5 text-slate-600">
                  {s.schedule_label || (s.event_date ? new Date(s.event_date).toLocaleString("en-IN") : "TBA")}
                </td>
                <td className="whitespace-nowrap px-4 py-3.5 font-bold text-ink">₹{s.price || 0}</td>
                <td className="px-4 py-3.5">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                      s.checkin_enabled ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {s.checkin_enabled ? "Enabled" : "Disabled"}
                  </span>
                </td>
                <td className="px-4 py-3.5">
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEdit(s)}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#0F294D] px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-[#091B36]"
                    >
                      <Edit3 className="h-3 w-3" /> Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => openSchedules(s)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-ink hover:border-burgundy"
                    >
                      <CalendarClock className="h-3 w-3 text-burgundy" /> Schedule
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenFormBuilder(Number(s.id))}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-ink hover:border-burgundy"
                    >
                      <Sliders className="h-3 w-3 text-burgundy" /> Form
                    </button>
                    <button
                      type="button"
                      onClick={() => purgeTestData(s)}
                      className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-[11px] font-bold text-amber-800 hover:bg-amber-100"
                    >
                      <Eraser className="h-3 w-3" /> Purge Test
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteSeminar(s)}
                      className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-[11px] font-bold text-red-700 hover:bg-red-600 hover:text-white"
                    >
                      <Trash2 className="h-3 w-3" /> Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Create / Edit Seminar Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#091B36]/70 p-4 backdrop-blur-xs">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <h2 className="font-serif text-xl font-bold text-ink">
                {editingId ? `Edit Seminar #${editingId}` : "Create New Seminar / Event"}
              </h2>
              <button type="button" onClick={() => setModalOpen(false)} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={saveSeminar} className="mt-5 space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-600">Seminar Title *</label>
                <input
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2 text-sm outline-none focus:border-burgundy focus:bg-white"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-bold text-slate-600">Event Category</label>
                  <select
                    value={form.event_category}
                    onChange={(e) => setForm({ ...form, event_category: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm"
                  >
                    {categories.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                  <div className="mt-2 flex gap-1.5">
                    <input
                      value={newCat}
                      onChange={(e) => setNewCat(e.target.value)}
                      placeholder="New category..."
                      className="flex-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs"
                    />
                    <button
                      type="button"
                      onClick={async () => {
                        if (!newCat.trim()) return;
                        await onAddCategory(newCat.trim());
                        setForm((p) => ({ ...p, event_category: newCat.trim() }));
                        setNewCat("");
                      }}
                      className="rounded-lg bg-[#EFF6FF] px-2.5 py-1 text-xs font-bold text-burgundy hover:bg-blue-100"
                    >
                      + Add
                    </button>
                  </div>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-600">Delivery Mode</label>
                  <select
                    value={form.delivery_mode}
                    onChange={(e) => setForm({ ...form, delivery_mode: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm"
                  >
                    <option value="in_person">In-Person / Venue</option>
                    <option value="online">Online Seminar</option>
                    <option value="hybrid">Hybrid</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-600">Venue / Location</label>
                <input
                  value={form.location_text}
                  onChange={(e) => setForm({ ...form, location_text: e.target.value })}
                  placeholder="e.g., Modern College Auditorium, Pune"
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2 text-sm"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-600">Description</label>
                <textarea
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] p-3 text-sm"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-bold text-slate-600">Registration Start</label>
                  <input type="datetime-local" value={form.registration_start} onChange={(e) => setForm({ ...form, registration_start: e.target.value })} className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs" />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-600">Registration End</label>
                  <input type="datetime-local" value={form.registration_end} onChange={(e) => setForm({ ...form, registration_end: e.target.value })} className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs" />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-600">Event Start</label>
                  <input type="datetime-local" value={form.event_date} onChange={(e) => setForm({ ...form, event_date: e.target.value })} className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs" />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-600">Event End</label>
                  <input type="datetime-local" value={form.event_end_date} onChange={(e) => setForm({ ...form, event_end_date: e.target.value })} className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs" />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-600">Registration Fee (₹)</label>
                  <input type="number" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-600">Seat Capacity</label>
                  <input type="number" value={form.capacity} onChange={(e) => setForm({ ...form, capacity: e.target.value })} className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm" />
                </div>
              </div>

              <div className="flex flex-wrap gap-5 rounded-xl border border-slate-100 bg-[#F8FAFC] p-3 text-xs font-bold text-ink">
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} />
                  Active / Visible
                </label>
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={form.checkin_enabled} onChange={(e) => setForm({ ...form, checkin_enabled: e.target.checked })} />
                  Gate Check-in Enabled
                </label>
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={form.is_countdown_active} onChange={(e) => setForm({ ...form, is_countdown_active: e.target.checked })} />
                  Live Countdown Active
                </label>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-600">Terms &amp; Conditions</label>
                <textarea
                  rows={3}
                  value={form.terms_conditions}
                  onChange={(e) => setForm({ ...form, terms_conditions: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] p-3 text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
                <button type="button" onClick={() => setModalOpen(false)} className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-bold text-slate-700">
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-burgundy px-5 py-2 text-xs font-bold text-white hover:bg-burgundy-dark disabled:opacity-60"
                >
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                  {editingId ? "Save Changes" : "Create Seminar"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Manage Schedule Modal */}
      {schedSeminar && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#091B36]/70 p-4 backdrop-blur-xs">
          <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h2 className="font-serif text-xl font-bold text-ink">Manage Schedule — {schedSeminar.title}</h2>
                <p className="text-xs text-slate-500">{schedules.length} sessions scheduled</p>
              </div>
              <button type="button" onClick={() => setSchedSeminar(null)} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={addSession} className="mt-4 grid gap-3 rounded-2xl border border-blue-100 bg-[#EFF6FF]/40 p-4 sm:grid-cols-2">
              <input required placeholder="Day / Session Title" value={newSession.title} onChange={(e) => setNewSession({ ...newSession, title: e.target.value })} className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs" />
              <input required placeholder="Speaker / Activity Name" value={newSession.speaker_name} onChange={(e) => setNewSession({ ...newSession, speaker_name: e.target.value })} className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs" />
              <input required type="datetime-local" value={newSession.start_time} onChange={(e) => setNewSession({ ...newSession, start_time: e.target.value })} className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs" />
              <input required type="datetime-local" value={newSession.end_time} onChange={(e) => setNewSession({ ...newSession, end_time: e.target.value })} className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs" />
              <input placeholder="Location / Hall" value={newSession.location} onChange={(e) => setNewSession({ ...newSession, location: e.target.value })} className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs" />
              <button type="submit" className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-burgundy px-4 py-2 text-xs font-bold text-white hover:bg-burgundy-dark">
                <Plus className="h-3.5 w-3.5" /> Add Session
              </button>
            </form>

            <div className="mt-4 space-y-2">
              {loadingSched ? (
                <div className="py-8 text-center"><Loader2 className="mx-auto h-6 w-6 animate-spin text-burgundy" /></div>
              ) : schedules.length === 0 ? (
                <p className="py-6 text-center text-xs text-slate-500">No sessions scheduled yet.</p>
              ) : (
                schedules.map((sc) => (
                  <div key={sc.id} className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-[#F8FAFC] px-4 py-2.5 text-xs">
                    <div>
                      <p className="font-bold text-ink">{sc.speaker_name || sc.title}</p>
                      <p className="text-slate-500">{sc.title} · {sc.start_time ? new Date(sc.start_time).toLocaleString("en-IN") : ""}</p>
                    </div>
                    <button type="button" onClick={() => deleteSession(sc.id)} className="rounded-lg bg-red-50 p-1.5 text-red-600 hover:bg-red-600 hover:text-white">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
