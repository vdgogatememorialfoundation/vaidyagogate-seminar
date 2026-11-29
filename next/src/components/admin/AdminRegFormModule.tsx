"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2, Plus, RefreshCw, Save, Trash2 } from "lucide-react";

interface RegField {
  key: string;
  label: string;
  type: string;
  step: number;
  enabled: boolean;
  required: boolean;
  options?: { value: string; label: string }[];
  verifyOtp?: boolean;
  onlyWhenAdvancedQual?: boolean;
  onlyWhenPgCollege?: boolean;
}

export default function AdminRegFormModule({
  seminars,
  initialSeminarId,
  onToast,
}: {
  seminars: any[];
  initialSeminarId?: number | null;
  onReload?: () => void;
  onToast: (msg: string) => void;
}) {
  const [selectedId, setSelectedId] = useState<string>(initialSeminarId ? String(initialSeminarId) : "");
  const [fields, setFields] = useState<RegField[]>([]);
  const [birthYearMin, setBirthYearMin] = useState<number>(1935);
  const [birthYearMax, setBirthYearMax] = useState<number>(2010);
  const [qualText, setQualText] = useState("");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (initialSeminarId) setSelectedId(String(initialSeminarId));
  }, [initialSeminarId]);

  const loadConfig = useCallback(async (sid: string) => {
    setLoading(true);
    try {
      const url = sid
        ? `/api/registration-form-config?seminarId=${encodeURIComponent(sid)}`
        : "/api/registration-form-config";
      const res = await fetch(url, { cache: "no-store", credentials: "include" });
      const data = await res.json();
      const list: RegField[] = Array.isArray(data?.fields) ? data.fields : [];
      setFields(list);
      if (data?.birthYearMin) setBirthYearMin(Number(data.birthYearMin));
      if (data?.birthYearMax) setBirthYearMax(Number(data.birthYearMax));
      const qualField = list.find((f) => f.key === "qual");
      if (qualField && Array.isArray(qualField.options)) {
        setQualText(qualField.options.map((o) => o.label || o.value).join(", "));
      }
    } catch {
      setFields([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadConfig(selectedId);
  }, [selectedId, loadConfig]);

  const addField = () => {
    setFields((prev) => [
      ...prev,
      {
        key: `custom_field_${prev.length + 1}`,
        label: "New Custom Field",
        type: "text",
        step: 1,
        enabled: true,
        required: false,
      },
    ]);
  };

  async function saveFields() {
    setSaving(true);
    try {
      const qualOpts = qualText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
        .map((s) => ({ value: s, label: s }));

      const payloadFields = fields.map((f) =>
        f.key === "qual" && qualOpts.length > 0 ? { ...f, options: qualOpts } : f
      );

      const res = await fetch("/api/admin/registration-form-config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          seminarId: selectedId ? Number(selectedId) : null,
          fields: payloadFields,
          birthYearMin,
          birthYearMax,
        }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok || d.error) throw new Error(d.error || "Failed to save registration form fields");
      onToast(
        selectedId
          ? `Saved event-specific registration form for Seminar #${selectedId} (${payloadFields.length} fields).`
          : `Saved Global Registration Form (${payloadFields.length} fields).`
      );
      loadConfig(selectedId);
    } catch (err: any) {
      onToast(err.message || "Error saving fields");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5">
      {/* Event Selector & Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-blue-100 bg-[#EFF6FF]/60 p-5 shadow-xs">
        <div className="flex flex-wrap items-center gap-3">
          <label className="text-xs font-bold uppercase tracking-wider text-burgundy">Form Scope:</label>
          <select
            value={selectedId}
            onChange={(e) => setSelectedId(e.target.value)}
            className="rounded-xl border border-blue-200 bg-white px-3.5 py-2 text-sm font-bold text-ink"
          >
            <option value="">Global Form (Default for all events)</option>
            {seminars.map((s) => (
              <option key={s.id} value={String(s.id)}>
                Event Override: #{s.id} — {s.title}
              </option>
            ))}
          </select>
          <span className="rounded-full bg-white px-3 py-1 text-xs font-bold text-burgundy border border-blue-200">
            {fields.length} Fields Loaded
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => loadConfig(selectedId)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-ink hover:border-burgundy"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} /> Reload
          </button>
          <button
            type="button"
            onClick={addField}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-ink hover:border-burgundy"
          >
            <Plus className="h-4 w-4 text-burgundy" /> Add Field
          </button>
          <button
            type="button"
            onClick={saveFields}
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-xl bg-burgundy px-5 py-2 text-xs font-bold text-white hover:bg-burgundy-dark disabled:opacity-60"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Save Form Config
          </button>
        </div>
      </div>

      {/* Qualification Options & Birth Year Range */}
      <div className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:grid-cols-12">
        <div className="lg:col-span-8">
          <label className="text-xs font-bold text-slate-700">
            Qualification Options (comma-separated)
          </label>
          <input
            value={qualText}
            onChange={(e) => setQualText(e.target.value)}
            placeholder="Practitioner, PG, Practicing Vaidya, PG Student, Faculty, UG Student"
            className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2 text-xs font-medium text-ink"
          />
        </div>
        <div className="grid grid-cols-2 gap-3 lg:col-span-4">
          <div>
            <label className="text-xs font-bold text-slate-700">Birth Year Min</label>
            <input
              type="number"
              value={birthYearMin}
              onChange={(e) => setBirthYearMin(Number(e.target.value))}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="text-xs font-bold text-slate-700">Birth Year Max</label>
            <input
              type="number"
              value={birthYearMax}
              onChange={(e) => setBirthYearMax(Number(e.target.value))}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs"
            />
          </div>
        </div>
      </div>

      {/* Fields Table */}
      {loading ? (
        <div className="flex justify-center rounded-2xl border border-slate-200 bg-white p-12">
          <Loader2 className="h-6 w-6 animate-spin text-burgundy" />
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#0F294D] text-[11px] uppercase tracking-wider text-white">
              <tr>
                <th className="px-4 py-3 font-bold">Field Key</th>
                <th className="px-4 py-3 font-bold">Label (Shown to Doctor)</th>
                <th className="px-4 py-3 font-bold">Type</th>
                <th className="px-4 py-3 font-bold">Step</th>
                <th className="px-4 py-3 font-bold text-center">Enabled</th>
                <th className="px-4 py-3 font-bold text-center">Required</th>
                <th className="px-4 py-3 font-bold text-right">Remove</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {fields.map((f, i) => (
                <tr key={f.key + "_" + i} className="hover:bg-[#EFF6FF]/40">
                  <td className="px-4 py-2.5">
                    <input
                      value={f.key}
                      onChange={(e) => {
                        const next = [...fields];
                        next[i] = { ...f, key: e.target.value };
                        setFields(next);
                      }}
                      className="w-36 rounded-lg border border-slate-200 bg-[#F8FAFC] px-2.5 py-1.5 font-mono text-[11px] font-bold text-burgundy"
                    />
                  </td>
                  <td className="px-4 py-2.5">
                    <input
                      value={f.label}
                      onChange={(e) => {
                        const next = [...fields];
                        next[i] = { ...f, label: e.target.value };
                        setFields(next);
                      }}
                      className="w-full min-w-[180px] rounded-lg border border-slate-200 bg-[#F8FAFC] px-2.5 py-1.5 text-xs font-semibold text-ink"
                    />
                  </td>
                  <td className="px-4 py-2.5">
                    <select
                      value={f.type}
                      onChange={(e) => {
                        const next = [...fields];
                        next[i] = { ...f, type: e.target.value };
                        setFields(next);
                      }}
                      className="rounded-lg border border-slate-200 bg-[#F8FAFC] px-2 py-1.5 text-xs"
                    >
                      <option value="text">text</option>
                      <option value="email">email</option>
                      <option value="tel">tel</option>
                      <option value="date">date</option>
                      <option value="textarea">textarea</option>
                      <option value="select">select</option>
                      <option value="file">file</option>
                      <option value="checkbox">checkbox</option>
                      <option value="number">number</option>
                    </select>
                  </td>
                  <td className="px-4 py-2.5">
                    <select
                      value={f.step || 1}
                      onChange={(e) => {
                        const next = [...fields];
                        next[i] = { ...f, step: Number(e.target.value) };
                        setFields(next);
                      }}
                      className="rounded-lg border border-slate-200 bg-[#F8FAFC] px-2 py-1.5 text-xs font-bold"
                    >
                      <option value={1}>Step 1</option>
                      <option value={2}>Step 2</option>
                      <option value={3}>Step 3</option>
                      <option value={4}>Step 4</option>
                    </select>
                  </td>
                  <td className="px-4 py-2.5 text-center">
                    <input
                      type="checkbox"
                      checked={f.enabled !== false}
                      onChange={(e) => {
                        const next = [...fields];
                        next[i] = { ...f, enabled: e.target.checked };
                        setFields(next);
                      }}
                      className="h-4 w-4 accent-[#0F294D]"
                    />
                  </td>
                  <td className="px-4 py-2.5 text-center">
                    <input
                      type="checkbox"
                      checked={Boolean(f.required)}
                      onChange={(e) => {
                        const next = [...fields];
                        next[i] = { ...f, required: e.target.checked };
                        setFields(next);
                      }}
                      className="h-4 w-4 accent-[#0F294D]"
                    />
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    <button
                      type="button"
                      onClick={() => setFields(fields.filter((_, idx) => idx !== i))}
                      className="rounded-lg bg-red-50 p-1.5 text-red-600 hover:bg-red-600 hover:text-white"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
