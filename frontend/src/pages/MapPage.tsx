import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { CircleMarker, MapContainer, Popup, TileLayer, Circle } from "react-leaflet";
import { AlertTriangle, ClipboardCheck, Layers, MapPin, RefreshCw, Search, X } from "lucide-react";
import { api, resolveImageUrl } from "../services/api";
import { DemoTag, StatusBadge } from "../components/StatusBadge";
import type { Inspection, Intervention, MaintenanceAlert } from "../types";

interface ClusterItem {
  cluster_id: string;
  center_lat: number;
  center_lon: number;
  radius_km: number;
  count: number;
  region_hint: string;
  intervention_codes: string[];
}

function getMarkerColor(item: Intervention): string {
  if (item.status === "maintenance_required" || item.verification_status === "damaged" || item.verification_status === "not_detected") {
    return "#FF5C68";
  }
  if (item.status === "under_inspection") {
    return "#4D8DFF";
  }
  if (item.verification_status === "verified_visually") {
    return "#35C98A";
  }
  return "#F5B942";
}

export const MapPage: React.FC = () => {
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [severityFilter, setSeverityFilter] = useState("");
  const [verifFilter, setVerifFilter] = useState("");
  const [showClusters, setShowClusters] = useState(true);
  const [selected, setSelected] = useState<Intervention | null>(null);

  const { data: interventions = [], isLoading, isError, refetch } = useQuery({
    queryKey: ["interventions-map"],
    queryFn: async () => (await api.get<Intervention[]>("/api/interventions")).data,
  });

  const { data: clusters = [] } = useQuery({
    queryKey: ["maintenance-clusters"],
    queryFn: async () => (await api.get<ClusterItem[]>("/api/analytics/clusters?radius_km=35")).data,
  });

  const { data: selectedInspections = [] } = useQuery({
    queryKey: ["map-inspections", selected?.id],
    enabled: Boolean(selected?.id),
    queryFn: async () =>
      (await api.get<Inspection[]>(`/api/inspections?intervention_id=${selected?.id}`)).data,
  });

  const { data: selectedAlerts = [] } = useQuery({
    queryKey: ["map-alerts", selected?.id],
    enabled: Boolean(selected?.id),
    queryFn: async () =>
      (await api.get<MaintenanceAlert[]>(`/api/alerts?intervention_id=${selected?.id}`)).data,
  });

  const filtered = useMemo(() => {
    return interventions.filter((item) => {
      if (typeFilter && item.intervention_type !== typeFilter) return false;
      if (severityFilter && item.severity !== severityFilter) return false;
      if (verifFilter && item.verification_status !== verifFilter) return false;
      if (search.trim()) {
        const s = search.toLowerCase();
        const hay = `${item.code} ${item.title} ${item.location.name} ${item.location.district || ""}`.toLowerCase();
        if (!hay.includes(s)) return false;
      }
      return true;
    });
  }, [interventions, typeFilter, severityFilter, verifFilter, search]);

  const types = Array.from(new Set(interventions.map((i) => i.intervention_type)));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold">Geospatial Intelligence Map</h1>
          <p className="text-sm text-[#94A3B8]">
            Interactive GPS road interventions, verification states, evidence previews, and maintenance clusters.
          </p>
        </div>

        {/* Legend */}
        <div className="flex flex-wrap items-center gap-3 bg-[#151F30] border border-slate-800 rounded-xl px-4 py-2 text-xs">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#35C98A]" /> Verified Visually
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#F5B942]" /> Pending Verification
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#FF5C68]" /> Critical / Damaged
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#4D8DFF]" /> Under Inspection
          </span>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-[#151F30] border border-slate-800 rounded-xl p-4 grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-2.5" />
          <input
            type="text"
            aria-label="Search map locations"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search location or code..."
            className="w-full bg-[#080D18] border border-slate-700 rounded-lg pl-9 pr-3 py-2 text-xs text-[#F4F7FC] focus:outline-none focus:border-[#35D6C5]"
          />
        </div>

        <select
          aria-label="Filter by intervention type"
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="bg-[#080D18] border border-slate-700 rounded-lg px-3 py-2 text-xs text-[#F4F7FC]"
        >
          <option value="">All Intervention Types</option>
          {types.map((t) => (
            <option key={t} value={t}>
              {t.replace(/_/g, " ")}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by severity"
          value={severityFilter}
          onChange={(e) => setSeverityFilter(e.target.value)}
          className="bg-[#080D18] border border-slate-700 rounded-lg px-3 py-2 text-xs text-[#F4F7FC]"
        >
          <option value="">All Severities</option>
          <option value="critical">Critical</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>

        <select
          aria-label="Filter by verification status"
          value={verifFilter}
          onChange={(e) => setVerifFilter(e.target.value)}
          className="bg-[#080D18] border border-slate-700 rounded-lg px-3 py-2 text-xs text-[#F4F7FC]"
        >
          <option value="">All Verification States</option>
          <option value="verified_visually">Verified Visually</option>
          <option value="partially_verified">Partially Verified</option>
          <option value="pending_verification">Pending Verification</option>
          <option value="damaged">Damaged</option>
          <option value="requires_human_inspection">Requires Human Inspection</option>
        </select>

        <button
          type="button"
          onClick={() => setShowClusters(!showClusters)}
          className={`px-3 py-2 rounded-lg text-xs font-semibold border transition-colors inline-flex items-center justify-center gap-2 ${
            showClusters
              ? "bg-[#35D6C5]/15 border-[#35D6C5]/50 text-[#35D6C5]"
              : "bg-[#080D18] border-slate-700 text-[#94A3B8]"
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          {showClusters ? `Hotspot Clusters (${clusters.length})` : "Show Clusters"}
        </button>
      </div>

      {!isLoading && !isError && filtered.length === 0 && (
        <div className="bg-[#151F30] border border-slate-800 rounded-xl px-4 py-3 text-xs text-[#F5B942] flex items-center justify-between">
          <span>No road interventions match your current map filter criteria.</span>
          <button
            type="button"
            onClick={() => {
              setSearch("");
              setTypeFilter("");
              setSeverityFilter("");
              setVerifFilter("");
            }}
            className="text-[#35D6C5] hover:underline font-semibold"
          >
            Reset Filters
          </button>
        </div>
      )}

      {/* Map + Side Detail Panel */}
      <div className="grid lg:grid-cols-12 gap-5">
        <div className={`${selected ? "lg:col-span-8" : "lg:col-span-12"} h-[580px] rounded-xl overflow-hidden border border-slate-800 bg-[#101827] relative`}>
          {isError ? (
            <div role="alert" className="h-full flex flex-col items-center justify-center gap-3 text-sm text-[#FF5C68] px-6 text-center">
              <span>Failed to load geospatial markers from the backend API. Check server connectivity.</span>
              <button
                type="button"
                onClick={() => refetch()}
                className="px-3.5 py-2 rounded-lg bg-[#151F30] border border-slate-700 text-xs text-[#F4F7FC] inline-flex items-center gap-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Retry Map Load
              </button>
            </div>
          ) : isLoading ? (
            <div className="h-full flex items-center justify-center text-sm text-[#94A3B8]">
              Loading geospatial markers...
            </div>
          ) : (
            <MapContainer center={[12.71, 79.88]} zoom={9} style={{ height: "100%", width: "100%" }}>
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
              />

              {showClusters &&
                clusters.map((c) => (
                  <Circle
                    key={c.cluster_id}
                    center={[c.center_lat, c.center_lon]}
                    radius={c.radius_km * 450}
                    pathOptions={{
                      color: "#FF5C68",
                      fillColor: "#FF5C68",
                      fillOpacity: 0.1,
                      dashArray: "4 4",
                    }}
                  >
                    <Popup>
                      <div className="text-xs space-y-1">
                        <div className="font-semibold text-[#FF5C68]">
                          Maintenance Cluster {c.cluster_id} ({c.count} sites)
                        </div>
                        <div>Region: {c.region_hint}</div>
                        <div>Codes: {c.intervention_codes.join(", ")}</div>
                      </div>
                    </Popup>
                  </Circle>
                ))}

              {filtered.map((item) => {
                const color = getMarkerColor(item);
                return (
                  <CircleMarker
                    key={item.id}
                    center={[item.location.latitude, item.location.longitude]}
                    radius={selected?.id === item.id ? 12 : 9}
                    pathOptions={{
                      color: "#080D18",
                      weight: 2,
                      fillColor: color,
                      fillOpacity: 0.92,
                    }}
                    eventHandlers={{
                      click: () => setSelected(item),
                    }}
                  >
                    <Popup>
                      <div className="text-xs space-y-1 min-w-[200px]">
                        <div className="font-mono font-bold text-[#35D6C5]">{item.code}</div>
                        <div className="font-semibold">{item.title}</div>
                        <div className="text-slate-300">{item.location.name}</div>
                        <div className="pt-1">
                          <button
                            type="button"
                            onClick={() => setSelected(item)}
                            className="text-[#35D6C5] underline"
                          >
                            Inspect Location Details
                          </button>
                        </div>
                      </div>
                    </Popup>
                  </CircleMarker>
                );
              })}
            </MapContainer>
          )}
        </div>

        {/* Detailed Side Panel: Location, Evidence Preview, Maintenance Status & History */}
        {selected && (
          <aside
            aria-label="Selected road intervention details"
            className="lg:col-span-4 bg-[#151F30] border border-slate-800 rounded-xl p-5 space-y-4 h-[580px] overflow-y-auto"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-[#35D6C5]">{selected.code}</span>
                  <DemoTag isDemo={selected.is_demo} />
                </div>
                <h2 className="font-display text-lg font-bold mt-1">{selected.title}</h2>
              </div>
              <button
                type="button"
                aria-label="Close location details panel"
                onClick={() => setSelected(null)}
                className="p-1.5 rounded-lg bg-[#101827] text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-wrap gap-2">
              <StatusBadge value={selected.severity} />
              <StatusBadge value={selected.status} />
              <StatusBadge value={selected.verification_status} />
            </div>

            {/* Location Telemetry */}
            <div className="bg-[#101827] border border-slate-800 rounded-lg p-3 space-y-1.5 text-xs">
              <div className="flex items-center gap-1.5 text-[#35D6C5] font-semibold">
                <MapPin className="w-3.5 h-3.5" /> Location Telemetry
              </div>
              <div className="text-[#F4F7FC]">{selected.location.name}</div>
              <div className="text-[#94A3B8]">
                {selected.location.road_category} • {selected.location.road_type}
              </div>
              <div className="font-mono text-[11px] text-slate-400">
                GPS: {selected.location.latitude.toFixed(5)}, {selected.location.longitude.toFixed(5)}
              </div>
            </div>

            {/* Evidence Preview */}
            {(selected.before_image_url || selected.after_image_url) && (
              <div className="space-y-1.5 text-xs">
                <div className="font-semibold text-[#94A3B8]">Evidence Preview</div>
                <div className="grid grid-cols-2 gap-2">
                  {selected.before_image_url ? (
                    <img
                      src={resolveImageUrl(selected.before_image_url) || ""}
                      alt={`Before evidence for ${selected.code}`}
                      loading="lazy"
                      className="h-24 w-full object-cover rounded-lg border border-slate-800"
                    />
                  ) : (
                    <div className="h-24 rounded-lg border border-slate-800 bg-[#080D18] flex items-center justify-center text-[10px] text-[#94A3B8]">
                      No Before Photo
                    </div>
                  )}
                  {selected.after_image_url ? (
                    <img
                      src={resolveImageUrl(selected.after_image_url) || ""}
                      alt={`After evidence for ${selected.code}`}
                      loading="lazy"
                      className="h-24 w-full object-cover rounded-lg border border-[#35D6C5]/40"
                    />
                  ) : (
                    <div className="h-24 rounded-lg border border-slate-800 bg-[#080D18] flex items-center justify-center text-[10px] text-[#94A3B8]">
                      No After Photo
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Maintenance Status */}
            <div className="bg-[#101827] border border-slate-800 rounded-lg p-3 space-y-1.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[#F4F7FC] flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 text-[#F5B942]" /> Maintenance Status
                </span>
                <span className="text-[11px] text-[#94A3B8]">{selectedAlerts.length} alert(s)</span>
              </div>
              {selectedAlerts.length === 0 ? (
                <p className="text-[11px] text-[#35C98A]">No maintenance alerts logged.</p>
              ) : (
                selectedAlerts.slice(0, 2).map((a) => (
                  <div key={a.id} className="text-[11px] border-t border-slate-800 pt-1.5 flex items-center justify-between gap-2">
                    <span className="text-slate-200 truncate">{a.title}</span>
                    <StatusBadge value={a.status} />
                  </div>
                ))
              )}
            </div>

            {/* Intervention History */}
            <div className="bg-[#101827] border border-slate-800 rounded-lg p-3 space-y-1.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[#F4F7FC] flex items-center gap-1.5">
                  <ClipboardCheck className="w-3.5 h-3.5 text-[#35D6C5]" /> Inspection History
                </span>
                <span className="text-[11px] text-[#94A3B8]">{selectedInspections.length} record(s)</span>
              </div>
              {selectedInspections.length === 0 ? (
                <p className="text-[11px] text-[#94A3B8]">No follow-up inspections recorded yet.</p>
              ) : (
                selectedInspections.slice(0, 3).map((ins) => (
                  <div key={ins.id} className="text-[11px] border-t border-slate-800 pt-1.5 space-y-0.5">
                    <div className="flex justify-between">
                      <span className="font-mono text-slate-400">{ins.inspection_date}</span>
                      <StatusBadge value={ins.condition} />
                    </div>
                    <div className="text-slate-300 line-clamp-2">{ins.notes || "Condition logged."}</div>
                  </div>
                ))
              )}
            </div>

            <div className="pt-1 flex flex-col gap-2">
              <Link
                to={`/app/verification?interventionId=${selected.id}`}
                className="w-full py-2 rounded-lg bg-[#35D6C5] text-[#080D18] text-center font-semibold text-xs hover:bg-[#2bc0b0]"
              >
                Open in AI Verification Center
              </Link>
              <Link
                to={`/app/reports?interventionId=${selected.id}`}
                className="w-full py-2 rounded-lg bg-[#101827] border border-slate-700 text-center font-semibold text-xs hover:border-[#35D6C5]"
              >
                Generate Accountability Report
              </Link>
            </div>
          </aside>
        )}
      </div>
    </div>
  );
};
