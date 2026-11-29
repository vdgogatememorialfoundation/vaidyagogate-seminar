"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Loader2, Radio, Save, Video } from "lucide-react";

export default function AdminOnlineSeminarsModule({
  adminId,
  initialSettings,
  onReload,
  onToast,
}: {
  adminId: number;
  initialSettings: any;
  onReload: () => void;
  onToast: (msg: string) => void;
}) {
  const [saving, setSaving] = useState(false);
  const [s, setS] = useState<any>({
    hall: { joinEarlyMinutes: 30, maxDirectViewers: 12 },
    zoom: { accountId: "", clientId: "", clientSecret: "" },
    google: { clientId: "", clientSecret: "", refreshToken: "", email: "" },
    zohoWebinar: { dc: "in", clientId: "", clientSecret: "", refreshToken: "", zsoid: "" },
    zohoBackstage: { dc: "in", clientId: "", clientSecret: "", refreshToken: "", portalId: "" },
  });

  useEffect(() => {
    const raw = initialSettings?.settings;
    if (raw) {
      setS({
        hall: { joinEarlyMinutes: raw.hall?.joinEarlyMinutes ?? 30, maxDirectViewers: raw.hall?.maxDirectViewers ?? 12 },
        zoom: { accountId: raw.zoom?.accountId || "", clientId: raw.zoom?.clientId || "", clientSecret: raw.zoom?.clientSecret || "" },
        google: { clientId: raw.google?.clientId || "", clientSecret: raw.google?.clientSecret || "", refreshToken: raw.google?.refreshToken || "", email: raw.google?.email || "" },
        zohoWebinar: { dc: raw.zohoWebinar?.dc || "in", clientId: raw.zohoWebinar?.clientId || "", clientSecret: raw.zohoWebinar?.clientSecret || "", refreshToken: raw.zohoWebinar?.refreshToken || "", zsoid: raw.zohoWebinar?.zsoid || "" },
        zohoBackstage: { dc: raw.zohoBackstage?.dc || "in", clientId: raw.zohoBackstage?.clientId || "", clientSecret: raw.zohoBackstage?.clientSecret || "", refreshToken: raw.zohoBackstage?.refreshToken || "", portalId: raw.zohoBackstage?.portalId || "" },
      });
    }
  }, [initialSettings]);

  const connected = initialSettings?.settings?.connected || {};

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/online-seminar/settings?actingAdminId=${adminId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ actingAdminId: adminId, settings: s }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok || d.error) throw new Error(d.error || "Failed to save online seminar settings");
      onToast("Online Seminar & Virtual Hall settings saved.");
      onReload();
    } catch (err: any) {
      onToast(err.message || "Error saving settings");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={save} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div>
          <h2 className="font-serif text-xl font-bold text-ink">Online Seminars &amp; Virtual Hall Settings</h2>
          <p className="mt-1 text-xs text-slate-500">
            Configure VGMF Hall, Zoom, Google Meet, Zoho Webinar, and Zoho Backstage integrations.
          </p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-xl bg-burgundy px-5 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-burgundy-dark disabled:opacity-60"
        >
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          Save All Settings
        </button>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        {/* VGMF Hall */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-2 font-serif text-base font-bold text-ink">
              <Radio className="h-4 w-4 text-burgundy" /> VGMF Built-in Hall
            </h3>
            <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700">Active</span>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-bold text-slate-600">Join Early (Minutes)</label>
              <input
                type="number"
                value={s.hall.joinEarlyMinutes}
                onChange={(e) => setS({ ...s, hall: { ...s.hall, joinEarlyMinutes: Number(e.target.value) } })}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-600">Max Direct Viewers</label>
              <input
                type="number"
                value={s.hall.maxDirectViewers}
                onChange={(e) => setS({ ...s, hall: { ...s.hall, maxDirectViewers: Number(e.target.value) } })}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm"
              />
            </div>
          </div>
        </div>

        {/* Zoom */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-2 font-serif text-base font-bold text-ink">
              <Video className="h-4 w-4 text-burgundy" /> Zoom Server-to-Server OAuth
            </h3>
            <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${connected.zoom ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>
              {connected.zoom ? "Connected" : "Not Connected"}
            </span>
          </div>
          <div className="mt-4 space-y-2.5">
            <input placeholder="Zoom Account ID" value={s.zoom.accountId} onChange={(e) => setS({ ...s, zoom: { ...s.zoom, accountId: e.target.value } })} className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs" />
            <input placeholder="Zoom Client ID" value={s.zoom.clientId} onChange={(e) => setS({ ...s, zoom: { ...s.zoom, clientId: e.target.value } })} className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs" />
            <input type="password" placeholder="Zoom Client Secret" value={s.zoom.clientSecret} onChange={(e) => setS({ ...s, zoom: { ...s.zoom, clientSecret: e.target.value } })} className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs" />
          </div>
        </div>

        {/* Google Meet */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <h3 className="font-serif text-base font-bold text-ink">Google Meet / Workspace</h3>
            <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${connected.google ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>
              {connected.google ? "Connected" : "Not Connected"}
            </span>
          </div>
          <div className="mt-4 space-y-2.5">
            <input placeholder="Google Workspace Email" value={s.google.email} onChange={(e) => setS({ ...s, google: { ...s.google, email: e.target.value } })} className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs" />
            <input placeholder="Google Client ID" value={s.google.clientId} onChange={(e) => setS({ ...s, google: { ...s.google, clientId: e.target.value } })} className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs" />
            <input type="password" placeholder="Google Client Secret" value={s.google.clientSecret} onChange={(e) => setS({ ...s, google: { ...s.google, clientSecret: e.target.value } })} className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs" />
            <input type="password" placeholder="Google Refresh Token" value={s.google.refreshToken} onChange={(e) => setS({ ...s, google: { ...s.google, refreshToken: e.target.value } })} className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs" />
          </div>
        </div>

        {/* Zoho Webinar & Backstage */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <h3 className="font-serif text-base font-bold text-ink">Zoho Webinar &amp; Backstage</h3>
            <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${connected.zohoWebinar || connected.zohoBackstage ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>
              {connected.zohoWebinar || connected.zohoBackstage ? "Connected" : "Not Connected"}
            </span>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2.5">
            <input placeholder="Zoho DC (in/com)" value={s.zohoWebinar.dc} onChange={(e) => setS({ ...s, zohoWebinar: { ...s.zohoWebinar, dc: e.target.value } })} className="rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs" />
            <input placeholder="Zoho Org ID (zsoid)" value={s.zohoWebinar.zsoid} onChange={(e) => setS({ ...s, zohoWebinar: { ...s.zohoWebinar, zsoid: e.target.value } })} className="rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs" />
            <input placeholder="Zoho Client ID" value={s.zohoWebinar.clientId} onChange={(e) => setS({ ...s, zohoWebinar: { ...s.zohoWebinar, clientId: e.target.value } })} className="col-span-2 rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs" />
            <input type="password" placeholder="Zoho Client Secret" value={s.zohoWebinar.clientSecret} onChange={(e) => setS({ ...s, zohoWebinar: { ...s.zohoWebinar, clientSecret: e.target.value } })} className="col-span-2 rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs" />
            <input placeholder="Backstage Portal ID" value={s.zohoBackstage.portalId} onChange={(e) => setS({ ...s, zohoBackstage: { ...s.zohoBackstage, portalId: e.target.value } })} className="col-span-2 rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs" />
          </div>
        </div>
      </div>

      {initialSettings?.oauthRedirect && (
        <div className="rounded-xl border border-blue-100 bg-[#EFF6FF]/60 px-4 py-3 text-xs text-slate-700">
          <strong className="text-burgundy">OAuth Redirect URI:</strong>{" "}
          <code className="rounded bg-white px-2 py-0.5 font-mono text-[11px]">{initialSettings.oauthRedirect}</code>
        </div>
      )}
    </form>
  );
}
