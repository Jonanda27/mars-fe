"use client";

import React, { useEffect, useState } from "react";
import { X, ExternalLink, Building, Info, AlertTriangle, Plane } from "lucide-react";
import { useGisStore } from "@/store/useGisStore";
import { Asset } from "@/types/asset";
import { assetService } from "@/services/assetService";
import Link from "next/link";
import StatusBadge from "@/components/StatusBadge";
import { useAuthStore } from "@/store/useAuthStore";

export default function PanelOrchestrator() {
    const { activePanels, closePanelsToTheRight, selectedAsset } = useGisStore();

    if (activePanels.length === 0) return null;

    return (
        <div className="absolute top-16 bottom-12 left-14 flex gap-2 z-40 pointer-events-none">
            {activePanels.map((panel, index) => {
                const zIndex = 50 + index;
                return (
                    <div
                        key={panel.type}
                        className="h-full bg-[#0b1628]/92 backdrop-blur-md border border-[#3c8dbc]/30 rounded-xl shadow-2xl pointer-events-auto flex flex-col transition-all duration-300 w-80 text-slate-100 overflow-hidden animate-in slide-in-from-left-4"
                        style={{ zIndex }}
                        onMouseDown={() => closePanelsToTheRight(index)}
                    >
                        {/* Header Panel */}
                        <div className="h-12 px-4 flex items-center justify-between border-b border-[#3c8dbc]/20 bg-[#3c8dbc]/10 flex-shrink-0">
                            <h2 className="font-mono font-bold text-xs uppercase tracking-widest text-sky-300 truncate pr-2">
                                {panel.title}
                            </h2>
                            <button
                                type="button"
                                onMouseDown={(e) => e.stopPropagation()}
                                onClick={(e) => {
                                    e.stopPropagation();
                                    closePanelsToTheRight(index - 1);
                                }}
                                className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                            >
                                <X size={16} />
                            </button>
                        </div>

                        {/* Konten Panel */}
                        <div className="flex-1 overflow-y-auto overflow-x-hidden p-4 custom-scrollbar">
                            {panel.type === "katalog-aset" && <KatalogAsetPanel />}
                            {panel.type === "detail-aset" && selectedAsset && <DetailAsetPanel asset={selectedAsset} />}
                            {panel.type === "tentang" && <TentangPanel />}
                        </div>
                    </div>
                );
            })}
        </div>
    );
}

// --- SUB-PANELS ---

function KatalogAsetPanel() {
    const [assets, setAssets] = useState<Asset[]>([]);
    const [loading, setLoading] = useState(true);
    const { setSelectedAsset, openPanel } = useGisStore();

    useEffect(() => {
        assetService.getAssets()
            .then(data => {
                setAssets(data);
            })
            .catch(err => {
                console.error('Failed to fetch GIS assets:', err);
            })
            .finally(() => {
                setLoading(false);
            });
    }, []);

    if (loading) return <div className="text-center text-xs font-mono text-slate-400 mt-10">Memuat katalog aset...</div>;

    return (
        <div className="flex flex-col gap-2.5">
            {assets.map(asset => {
                let status = asset.status || 'Available';
                const hasActiveAircrafts = Array.isArray(asset.active_aircrafts) && asset.active_aircrafts.length > 0;
                const hasActiveContract = Boolean(
                    asset.contracts?.some(c => ['active', 'aktif', 'approved', 'signed'].includes((c.status || '').toLowerCase()))
                );
                if (hasActiveAircrafts || hasActiveContract) {
                    status = 'Occupied';
                }

                let color = "bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.7)]";
                if (status === 'Occupied') color = "bg-sky-400 shadow-[0_0_8px_rgba(56,189,248,0.7)]";
                if (status === 'Expiring') color = "bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.7)]";
                if (status === 'Maintenance' || status === 'Problem') color = "bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.7)]";

                return (
                    <button 
                        key={asset.id} 
                        type="button"
                        className="group p-3 rounded-lg border border-[#3c8dbc]/20 bg-[#0f1f38]/60 hover:border-sky-400/60 hover:bg-[#3c8dbc]/15 transition-all cursor-pointer text-left w-full"
                        onClick={() => {
                            setSelectedAsset(asset);
                            openPanel("detail-aset", `Detail Aset: ${asset.kode_aset}`);
                        }}
                    >
                        <div className="flex justify-between items-start mb-1">
                            <span className="font-mono font-bold text-white text-sm group-hover:text-sky-300 transition-colors">{asset.kode_aset}</span>
                            <div className={`w-2 h-2 rounded-full ${color} mt-1.5`} />
                        </div>
                        <div className="text-xs text-slate-300 font-medium mb-2">{asset.nama_aset}</div>
                        <div className="flex justify-between items-end text-[10px] font-mono text-slate-400">
                            <span>{asset.jenis_aset}</span>
                            <span>{asset.luas} {asset.satuan}</span>
                        </div>
                    </button>
                );
            })}
        </div>
    );
}

function DetailAsetPanel({ asset }: { readonly asset: Asset }) {
    let status = asset.status || 'Available';
    const tenantNamesSet = new Set<string>();

    if (asset.contracts && asset.contracts.length > 0) {
        asset.contracts
            .filter(c => c.status === 'Active' || c.status === 'Approved' || c.status === 'Aktif' || c.status === 'Signed')
            .forEach(c => {
                status = 'Occupied';
                if (c.tenants?.nama_perusahaan) {
                    tenantNamesSet.add(c.tenants.nama_perusahaan);
                }
            });
    }
    const activeAircrafts = asset.active_aircrafts || [];
    if (activeAircrafts.length > 0) {
        if (status === 'Available') {
            status = 'Occupied';
        }
        activeAircrafts.forEach(ac => {
            if (ac.tenant_name) {
                tenantNamesSet.add(ac.tenant_name);
            }
        });
    }
    const activeTenants = Array.from(tenantNamesSet);
    const isAviationAsset = ['hanggar', 'apron'].some(k => (asset.jenis_aset || '').toLowerCase().includes(k));

    return (
        <div className="flex flex-col">
            <div className="w-full h-32 bg-slate-900/80 rounded-lg border border-white/10 mb-4 flex items-center justify-center overflow-hidden">
                {asset.foto ? (
                    <img src={asset.foto} alt={asset.nama_aset} className="w-full h-full object-cover" />
                ) : (
                    <Building className="w-10 h-10 text-slate-600" />
                )}
            </div>

            <div className="flex items-center justify-between mb-4">
                <div>
                    <h3 className="font-mono font-black text-lg text-white leading-tight">{asset.kode_aset}</h3>
                    <p className="text-xs font-medium text-slate-300 mt-0.5">{asset.nama_aset}</p>
                </div>
                <StatusBadge status={status} />
            </div>

            <div className="space-y-4">
                <div>
                    <h4 className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-widest mb-1.5">Informasi Dasar</h4>
                    <ul className="text-xs text-slate-300 space-y-1.5 bg-white/[0.03] p-3 rounded-lg border border-white/10">
                        <li className="flex justify-between"><span className="text-slate-400">Jenis Aset</span> <span className="font-semibold text-white">{asset.jenis_aset}</span></li>
                        <li className="flex justify-between"><span className="text-slate-400">Luas</span> <span className="font-mono font-semibold text-white">{asset.luas} {asset.satuan}</span></li>
                        <li className="flex justify-between"><span className="text-slate-400">Lokasi</span> <span className="font-semibold text-white">{asset.lokasi || '-'}</span></li>
                    </ul>
                </div>

                <div>
                    <h4 className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-widest mb-1.5">Status Penyewaan</h4>
                    {activeTenants.length > 0 ? (
                        <div className="bg-white/[0.04] p-3 rounded-lg border border-white/10 space-y-1.5">
                            <div className="text-[10px] text-slate-400">
                                Disewa oleh ({activeTenants.length} Tenant Aktif):
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                                {activeTenants.map((name) => (
                                    <span
                                        key={name}
                                        className="font-semibold text-xs text-sky-300 bg-[#3c8dbc]/20 border border-[#3c8dbc]/40 px-2 py-0.5 rounded-md"
                                    >
                                        {name}
                                    </span>
                                ))}
                            </div>
                        </div>
                    ) : (
                        <div className="bg-white/[0.04] p-3 rounded-lg border border-white/10 text-center flex flex-col items-center justify-center">
                            <Info className="w-5 h-5 text-slate-500 mb-1" />
                            <span className="text-xs text-slate-400">Aset ini belum memiliki penyewa aktif.</span>
                        </div>
                    )}
                </div>

                {isAviationAsset && (
                    <>
                        {(() => {
                            const totalArea = Number(asset.capacity_summary?.totalArea ?? asset.luas ?? 0);
                            const usedArea = Number(
                                asset.capacity_summary?.usedArea ??
                                activeAircrafts.reduce((sum, item) => sum + Number(item.luas_efektif_m2 || 0), 0)
                            );
                            const remainingArea = Math.max(0, totalArea - usedArea);
                            const usedPct = totalArea > 0 ? Math.min(100, Math.round((usedArea / totalArea) * 100)) : 0;

                            return (
                                <div className="bg-white/[0.04] p-3 rounded-lg border border-white/10">
                                    <div className="flex items-center justify-between mb-2">
                                        <span className="text-xs font-bold text-slate-200">
                                            Kapasitas {asset.jenis_aset}
                                        </span>
                                        <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
                                            Sisa: {remainingArea.toLocaleString('id-ID')} m²
                                        </span>
                                    </div>
                                    <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden mb-2">
                                        <div
                                            className={`h-full transition-all duration-300 ${
                                                usedPct >= 90 ? 'bg-red-500' : usedPct >= 60 ? 'bg-amber-400' : 'bg-cyan-400'
                                            }`}
                                            style={{ width: `${usedPct}%` }}
                                        />
                                    </div>
                                    <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
                                        <span>Terpakai: <strong className="text-white">{usedArea.toLocaleString('id-ID')} m²</strong></span>
                                        <span>Total Luas: <strong className="text-white">{totalArea.toLocaleString('id-ID')} m²</strong></span>
                                    </div>
                                </div>
                            );
                        })()}

                        <div>
                            <div className="flex items-center justify-between mb-2">
                                <h4 className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                                    <Plane className="w-3.5 h-3.5 text-cyan-400" />
                                    Pesawat di {asset.jenis_aset}
                                </h4>
                                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
                                    {activeAircrafts.length} Unit
                                </span>
                            </div>
                            {activeAircrafts.length > 0 ? (
                                <div className="space-y-2">
                                    {activeAircrafts.map((ac, idx) => (
                                        <div key={`${ac.registration_number}-${idx}`} className="bg-white/[0.04] p-2.5 rounded-lg border border-white/10">
                                            <div className="flex items-center justify-between gap-2">
                                                <span className="font-mono font-bold text-xs text-white">{ac.registration_number}</span>
                                                <span className={`text-[9.5px] font-bold px-1.5 py-0.5 rounded ${
                                                    ac.status.includes('Terparkir')
                                                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                                                        : 'bg-sky-500/20 text-sky-300 border border-sky-500/30'
                                                }`}>
                                                    {ac.status}
                                                </span>
                                            </div>
                                            <div className="text-[11px] font-semibold text-slate-200 mt-1">
                                                {ac.jenis_pesawat}
                                                {Number(ac.luas_efektif_m2) > 0 && (
                                                    <span className="text-slate-400 font-normal"> ({ac.luas_efektif_m2} m²)</span>
                                                )}
                                            </div>
                                            <div className="text-[10px] text-slate-400 mt-0.5">{ac.tenant_name}</div>
                                            {ac.entry_time && (
                                                <div className="text-[10px] font-mono text-slate-500 mt-1">
                                                    Masuk: {new Date(ac.entry_time).toLocaleString('id-ID', { dateStyle: 'short', timeStyle: 'short' })}
                                                </div>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="bg-white/[0.04] p-3 rounded-lg border border-white/10 text-center text-xs text-slate-400">
                                    Belum ada pesawat terparkir atau terdaftar di {asset.jenis_aset} ini.
                                </div>
                            )}
                        </div>
                    </>
                )}
                
                {(['admin', 'superadmin', 'admin hanggar', 'admin apron', 'admin hanggar apron', 'admin ruangan', 'admin_hanggar_apron', 'admin_hanggar', 'admin_apron', 'admin_ruangan'].includes((useAuthStore.getState().user?.role || '').toLowerCase())) && (
                  <Link 
                      href={`/admin/aset`}
                      className="mt-4 flex items-center justify-center gap-2 w-full py-2.5 bg-[#3c8dbc] hover:bg-[#357ca5] text-white text-xs font-bold rounded-lg transition-colors shadow-lg shadow-[#3c8dbc]/20"
                  >
                      Kelola Aset <ExternalLink size={14} />
                  </Link>
                )}
            </div>
        </div>
    );
}

function TentangPanel() {
    return (
        <div className="text-xs text-slate-300 leading-relaxed space-y-3">
            <p>
                <strong className="text-white">MARS GIS (Geographic Information System)</strong> adalah modul visualisasi aset dari <em className="text-amber-300">Mimika Airport Revenue System</em>.
            </p>
            <p>
                Sistem ini memungkinkan Kepala Dinas dan jajaran manajemen untuk memantau status utilisasi aset (seperti Hanggar, Ruangan, Lahan) secara <em className="text-cyan-300">real-time</em> melalui representasi peta spasial 3D.
            </p>
            <div className="bg-amber-500/10 text-amber-200 p-3 rounded-lg border border-amber-500/30 text-[11px]">
                <AlertTriangle className="w-4 h-4 mb-1.5 text-amber-400" />
                Titik koordinat yang ditampilkan saat ini adalah estimasi untuk keperluan demonstrasi sistem.
            </div>
        </div>
    );
}
