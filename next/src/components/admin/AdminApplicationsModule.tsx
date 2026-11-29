"use client";

import { useMemo, useState } from "react";
import {
  CheckCircle2,
  Clock,
  Download,
  Eye,
  GraduationCap,
  MapPin,
  Phone,
  Radar,
  Search,
  Users,
  X,
  XCircle,
  Mail,
} from "lucide-react";

function safeJson(v: any): Record<string, any> {
  if (!v) return {};
  if (typeof v === "object") return v;
  try {
    return JSON.parse(String(v));
  } catch {
    return {};
  }
}

function parseApp(raw: any) {
  const fd = safeJson(raw.form_data);
  const rv = safeJson(raw.doc_review_json);
  const fullName = [fd.fname, fd.mname, fd.lname].filter(Boolean).join(" ").replace(/\s+/g, " ").trim() || raw.name || raw.doctor_name || "—";
  const email = fd.email || raw.email || "—";
  const phone = String(fd.phone || raw.phone || "—").trim();
  const city = String(fd.city || raw.city || "").trim().toUpperCase() || "—";
  const state = String(fd.state || raw.state || "").trim().toUpperCase() || "";
  const qual = String(fd.qual || "").trim() || "—";
  const ncism = String(fd.ncism || "").trim();
  const source = fd.onSpot || fd.source === "pos" ? "On-Spot POS" : "Online";
  return { raw, fd, rv, fullName, email, phone, city, state, qual, ncism, source };
}

function statusPill(status?: string) {
  const s = String(status || "").toLowerCase();
  if (s.includes("certificate")) return { label: "Certificate Issued", cls: "bg-emerald-50 text-emerald-700 border-emerald-200" };
  if (s.includes("confirm") || s.includes("approv") || s.includes("paid") || s.includes("check")) return { label: status || "Confirmed", cls: "bg-blue-50 text-blue-700 border-blue-200" };
  if (s.includes("cancel") || s.includes("reject")) return { label: "Cancelled", cls: "bg-red-50 text-red-700 border-red-200" };
  if (s.includes("expir")) return { label: "Expired", cls: "bg-slate-100 text-slate-600 border-slate-200" };
  return { label: status || "Pending", cls: "bg-amber-50 text-amber-700 border-amber-200" };
}

function exportAppsCsv(filename: string, items: ReturnType<typeof parseApp>[]) {
  if (!items.length) return;
  const headers = ["ID", "Application No", "Status", "Full Name", "Email", "Phone", "City", "State", "Qualification", "NCISM", "Source", "Created At"];
  const esc = (v: any) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const lines = [
    headers.join(","),
    ...items.map((x) =>
      [x.raw.id, x.raw.application_no, x.raw.status, x.fullName, x.email, x.phone, x.city, x.state, x.qual, x.ncism, x.source, x.raw.created_at]
        .map(esc)
        .join(",")
    ),
  ];
  const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export default function AdminApplicationsModule({
  apps,
  seminars,
  mode = "applications",
}: {
  apps: any[];
  seminars?: any[];
  mode?: "applications" | "payment-followup" | "radar";
}) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [cityFilter, setCityFilter] = useState("ALL");
  const [selected, setSelected] = useState<ReturnType<typeof parseApp> | null>(null);

  const parsed = useMemo(() => (Array.isArray(apps) ? apps.map(parseApp) : []), [apps]);

  // Radar aggregates (cities, states, qualifications)
  const radarStats = useMemo(() => {
    const cityCounts = new Map<string, number>();
    const stateCounts = new Map<string, number>();
    const qualCounts = new Map<string, number>();
    const statusCounts = new Map<string, number>();

    parsed.forEach((p) => {
      if (p.city && p.city !== "—") cityCounts.set(p.city, (cityCounts.get(p.city) || 0) + 1);
      if (p.state) stateCounts.set(p.state, (stateCounts.get(p.state) || 0) + 1);
      if (p.qual && p.qual !== "—") qualCounts.set(p.qual, (qualCounts.get(p.qual) || 0) + 1);
      const st = String(p.raw.status || "pending");
      statusCounts.set(st, (statusCounts.get(st) || 0) + 1);
    });

    const topCities = Array.from(cityCounts.entries()).sort((a, b) => b[1] - a[1]).slice(0, 12);
    const topStates = Array.from(stateCounts.entries()).sort((a, b) => b[1] - a[1]).slice(0, 8);
    const topQuals = Array.from(qualCounts.entries()).sort((a, b) => b[1] - a[1]);
    return { topCities, topStates, topQuals, statusCounts, uniqueCities: cityCounts.size, uniqueStates: stateCounts.size };
  }, [parsed]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return parsed.filter((p) => {
      if (mode === "payment-followup") {
        if (/paid|confirm|approv|issu|check/i.test(String(p.raw.status || p.raw.payment_status || ""))) return false;
      }
      if (statusFilter !== "ALL" && String(p.raw.status || "").toLowerCase() !== statusFilter.toLowerCase()) return false;
      if (cityFilter !== "ALL" && p.city !== cityFilter) return false;
      if (q) {
        const hay = `${p.raw.id} ${p.raw.application_no} ${p.fullName} ${p.email} ${p.phone} ${p.city} ${p.state} ${p.qual} ${p.ncism}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [parsed, mode, statusFilter, cityFilter, search]);

  const mapUrl =
    seminars?.find((s) => s.maps_embed_url || s.location_url)?.maps_embed_url ||
    seminars?.find((s) => s.location_url)?.location_url ||
    "https://www.google.com/maps?q=Modern+College+Auditorium,+Shivajinagar,+Pune&output=embed";

  const selectedCityMapUrl =
    cityFilter !== "ALL"
      ? `https://www.google.com/maps?q=${encodeURIComponent(cityFilter + ", India")}&output=embed`
      : mapUrl;

  return (
    <div className="space-y-6">
      {/* APPLICATION RADAR + GOOGLE MAPS GEOGRAPHY PANEL */}
      {mode === "radar" && (
        <div className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Total Delegates</p>
              <p className="mt-1 font-serif text-3xl font-bold text-ink">{parsed.length}</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Cities Represented</p>
              <p className="mt-1 font-serif text-3xl font-bold text-burgundy">{radarStats.uniqueCities}</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">States Represented</p>
              <p className="mt-1 font-serif text-3xl font-bold text-ink">{radarStats.uniqueStates}</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Certificates Issued</p>
              <p className="mt-1 font-serif text-3xl font-bold text-emerald-700">
                {radarStats.statusCounts.get("certificate_issued") || 0}
              </p>
            </div>
          </div>

          <div className="grid gap-5 lg:grid-cols-12">
            {/* Live Interactive Google Map */}
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs lg:col-span-7">
              <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
                <div className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-burgundy" />
                  <h3 className="font-serif text-base font-bold text-ink">
                    {cityFilter !== "ALL" ? `Delegate Hub: ${cityFilter}` : "Seminar Venue & Delegate Map"}
                  </h3>
                </div>
                {cityFilter !== "ALL" && (
                  <button
                    type="button"
                    onClick={() => setCityFilter("ALL")}
                    className="rounded-full bg-[#EFF6FF] px-3 py-1 text-[11px] font-bold text-burgundy hover:bg-blue-100"
                  >
                    Reset to Venue
                  </button>
                )}
              </div>
              <iframe
                src={selectedCityMapUrl}
                title="VGMF Delegate & Venue Google Map"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                className="h-[340px] w-full border-0"
              />
            </div>

            {/* Top Cities & Qualifications Breakdown */}
            <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-5">
              <div>
                <h3 className="flex items-center gap-2 font-serif text-base font-bold text-ink">
                  <Radar className="h-4 w-4 text-burgundy" /> Top Delegate Cities (Click to focus Map)
                </h3>
                <div className="mt-3 space-y-2">
                  {radarStats.topCities.slice(0, 8).map(([city, count]) => {
                    const pct = Math.max(6, Math.round((count / Math.max(1, parsed.length)) * 100));
                    const active = cityFilter === city;
                    return (
                      <button
                        key={city}
                        type="button"
                        onClick={() => setCityFilter(active ? "ALL" : city)}
                        className={`w-full rounded-xl border px-3 py-2 text-left transition ${
                          active ? "border-burgundy bg-[#EFF6FF]" : "border-slate-100 bg-[#F8FAFC] hover:border-blue-200"
                        }`}
                      >
                        <div className="flex items-center justify-between text-xs font-bold">
                          <span className="text-ink">{city}</span>
                          <span className="text-burgundy">{count} delegates</span>
                        </div>
                        <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                          <div className="h-full rounded-full bg-[#0F294D]" style={{ width: `${pct}%` }} />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="border-t border-slate-100 pt-3">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">By Qualification</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {radarStats.topQuals.map(([qName, cnt]) => (
                    <span key={qName} className="inline-flex items-center gap-1 rounded-full bg-[#EFF6FF] px-2.5 py-1 text-[11px] font-bold text-burgundy">
                      <GraduationCap className="h-3 w-3" /> {qName}: {cnt}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Search, Status Filter & Export Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          <div className="relative w-full max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, app #, phone, email, city..."
              className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] py-2 pl-9 pr-3 text-xs outline-none focus:border-burgundy focus:bg-white"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs font-semibold text-ink"
          >
            <option value="ALL">All Statuses</option>
            <option value="certificate_issued">Certificate Issued</option>
            <option value="confirmed">Confirmed</option>
            <option value="paid">Paid</option>
            <option value="cancelled">Cancelled</option>
            <option value="expired">Expired</option>
          </select>
        </div>

        <button
          type="button"
          onClick={() => exportAppsCsv(`vgmf-${mode}.csv`, filtered)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-burgundy px-4 py-2 text-xs font-bold text-white hover:bg-burgundy-dark"
        >
          <Download className="h-3.5 w-3.5" /> Export CSV ({filtered.length})
        </button>
      </div>

      {/* Clean Structured Applications Table (ZERO raw JSON!) */}
      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
        <table className="w-full text-left text-xs">
          <thead className="bg-[#0F294D] text-[11px] uppercase tracking-wider text-white">
            <tr>
              <th className="px-4 py-3.5 font-bold">App #</th>
              <th className="px-4 py-3.5 font-bold">Applicant</th>
              <th className="px-4 py-3.5 font-bold">Contact</th>
              <th className="px-4 py-3.5 font-bold">City &amp; Qual.</th>
              <th className="px-4 py-3.5 font-bold">Status</th>
              <th className="px-4 py-3.5 font-bold">Date</th>
              <th className="px-4 py-3.5 font-bold">View</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.slice(0, 120).map((item) => {
              const st = statusPill(item.raw.status);
              return (
                <tr key={item.raw.id} className="hover:bg-[#EFF6FF]/40">
                  <td className="whitespace-nowrap px-4 py-3">
                    <p className="font-mono font-bold text-burgundy">{item.raw.application_no}</p>
                    <span className="text-[10px] text-slate-400">ID #{item.raw.id} · {item.source}</span>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-ink">{item.fullName}</p>
                    {item.ncism && <span className="text-[10px] font-semibold text-slate-500">NCISM: {item.ncism}</span>}
                  </td>
                  <td className="px-4 py-3">
                    <p className="flex items-center gap-1 text-slate-700"><Phone className="h-3 w-3 text-slate-400" /> {item.phone}</p>
                    <p className="mt-0.5 max-w-[200px] truncate text-[11px] text-slate-500">{item.email}</p>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-ink">{item.city}{item.state ? `, ${item.state}` : ""}</p>
                    <span className="text-[10px] font-semibold text-blue-700">{item.qual}</span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3">
                    <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${st.cls}`}>
                      {st.label}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-[11px] text-slate-500">
                    {item.raw.created_at ? new Date(item.raw.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "—"}
                  </td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => setSelected(item)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-burgundy hover:border-burgundy hover:bg-[#EFF6FF]"
                    >
                      <Eye className="h-3.5 w-3.5" /> Details
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Structured Applicant Detail Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#091B36]/70 p-4 backdrop-blur-xs" onClick={() => setSelected(null)}>
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between border-b border-slate-100 pb-4">
              <div>
                <span className="font-mono text-xs font-bold text-burgundy">App #{selected.raw.application_no} · ID #{selected.raw.id}</span>
                <h2 className="mt-1 font-serif text-2xl font-bold text-ink">{selected.fullName}</h2>
              </div>
              <button type="button" onClick={() => setSelected(null)} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-5 grid gap-3 sm:grid-cols-2 text-xs">
              <div className="rounded-xl border border-slate-100 bg-[#F8FAFC] p-3">
                <p className="text-slate-500">Email</p>
                <p className="mt-0.5 font-bold text-ink">{selected.email}</p>
              </div>
              <div className="rounded-xl border border-slate-100 bg-[#F8FAFC] p-3">
                <p className="text-slate-500">Phone</p>
                <p className="mt-0.5 font-bold text-ink">{selected.phone}</p>
              </div>
              <div className="rounded-xl border border-slate-100 bg-[#F8FAFC] p-3">
                <p className="text-slate-500">Qualification &amp; NCISM</p>
                <p className="mt-0.5 font-bold text-ink">{selected.qual} {selected.ncism ? `· ${selected.ncism}` : ""}</p>
              </div>
              <div className="rounded-xl border border-slate-100 bg-[#F8FAFC] p-3">
                <p className="text-slate-500">City / State / PIN</p>
                <p className="mt-0.5 font-bold text-ink">{selected.city}{selected.state ? `, ${selected.state}` : ""} {selected.fd.pin ? `(${selected.fd.pin})` : ""}</p>
              </div>
              {selected.fd.address && (
                <div className="rounded-xl border border-slate-100 bg-[#F8FAFC] p-3 sm:col-span-2">
                  <p className="text-slate-500">Address</p>
                  <p className="mt-0.5 font-semibold text-ink">{selected.fd.address}</p>
                </div>
              )}
              {selected.fd.college && (
                <div className="rounded-xl border border-slate-100 bg-[#F8FAFC] p-3 sm:col-span-2">
                  <p className="text-slate-500">College / Institution</p>
                  <p className="mt-0.5 font-semibold text-ink">{selected.fd.college} {selected.fd.ccity ? `(${selected.fd.ccity})` : ""}</p>
                </div>
              )}
              <div className="rounded-xl border border-blue-100 bg-[#EFF6FF]/60 p-3 sm:col-span-2">
                <p className="font-bold text-burgundy">Review Decision &amp; Status</p>
                <p className="mt-1 text-slate-700">
                  Status: <strong>{selected.raw.status}</strong> · Review:{" "}
                  <strong>{selected.rv.decision || (selected.rv.auto_confirmed ? "Auto-Confirmed" : "Standard")}</strong>
                  {selected.rv.fee_amount ? ` · Fee: ₹${selected.rv.fee_amount}` : ""}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
