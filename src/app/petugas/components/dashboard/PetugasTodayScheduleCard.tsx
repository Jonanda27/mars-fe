"use client";

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import dayjs from 'dayjs';
import 'dayjs/locale/id';
import { Calendar, Clock, PlaneLanding, MapPin, ArrowRight } from 'lucide-react';
import { FlightSchedule } from '@/types/flightSchedule';
import StatusBadge from '@/components/StatusBadge';

dayjs.locale('id');

interface PetugasTodayScheduleCardProps {
  readonly schedules: FlightSchedule[];
  readonly isLoading: boolean;
}

type ScheduleTab = 'TODAY' | 'UPCOMING';

const ACTIVE_SCHEDULE_STATUSES = new Set([
  'Disetujui',
  'Menunggu Verifikasi Petugas',
  'Checked-In',
  'Checked-Out',
]);

export const PetugasTodayScheduleCard: React.FC<PetugasTodayScheduleCardProps> = ({
  schedules,
  isLoading,
}) => {
  const [activeTab, setActiveTab] = useState<ScheduleTab>('TODAY');

  const { todayList, upcomingList } = useMemo(() => {
    const todayStart = dayjs().startOf('day');
    const todayEnd = dayjs().endOf('day');
    const next7End = dayjs().add(7, 'day').endOf('day');

    const todayItems: FlightSchedule[] = [];
    const upcomingItems: FlightSchedule[] = [];

    for (const s of schedules) {
      if (!ACTIVE_SCHEDULE_STATUSES.has(s.status)) continue;
      if (!s.estimated_arrival) continue;

      const eta = dayjs(s.estimated_arrival);
      const etd = s.estimated_departure ? dayjs(s.estimated_departure) : eta;

      const arrivesToday = eta.isSame(todayStart, 'day');
      const spansToday = eta.isBefore(todayEnd) && etd.isAfter(todayStart);

      if (arrivesToday || spansToday) {
        todayItems.push(s);
      } else if (eta.isAfter(todayEnd) && eta.isBefore(next7End)) {
        upcomingItems.push(s);
      }
    }

    todayItems.sort((a, b) => dayjs(a.estimated_arrival).valueOf() - dayjs(b.estimated_arrival).valueOf());
    upcomingItems.sort((a, b) => dayjs(a.estimated_arrival).valueOf() - dayjs(b.estimated_arrival).valueOf());

    return { todayList: todayItems, upcomingList: upcomingItems };
  }, [schedules]);

  const displayedList = activeTab === 'TODAY' ? todayList : upcomingList;

  return (
    <section className="bg-white border-t-[3px] border-[#00a65a] shadow-sm">
      <div className="p-3 border-b border-[#f4f4f4] bg-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="flex items-center gap-2">
          <PlaneLanding className="w-4 h-4 text-[#00a65a]" />
          <div>
            <h3 className="text-[15px] text-[#333] font-bold">
              Jadwal Kedatangan &amp; Pergerakan Pesawat
            </h3>
            <p className="text-[11px] text-slate-500">
              Pantau rencana pendaratan hari ini dan 7 hari ke depan sebelum pesawat tiba di fasilitas.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="inline-flex border border-slate-200 bg-white p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setActiveTab('TODAY')}
              className={`px-2.5 py-1 font-bold transition-colors cursor-pointer ${
                activeTab === 'TODAY'
                  ? 'bg-[#00a65a] text-white'
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              Hari Ini ({todayList.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('UPCOMING')}
              className={`px-2.5 py-1 font-bold transition-colors cursor-pointer ${
                activeTab === 'UPCOMING'
                  ? 'bg-[#3c8dbc] text-white'
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              7 Hari Mendatang ({upcomingList.length})
            </button>
          </div>

          <Link
            href="/petugas/verifikasi-jadwal"
            className="text-xs font-bold text-[#3c8dbc] hover:underline flex items-center gap-1 ml-1"
          >
            Semua Jadwal <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      <div className="divide-y divide-[#f4f4f4]">
        {isLoading && (
          <div className="p-5 text-xs text-slate-400">Memuat jadwal kedatangan...</div>
        )}

        {!isLoading && displayedList.length === 0 && (
          <div className="p-6 text-center text-xs text-slate-500">
            <Calendar className="w-7 h-7 text-slate-300 mx-auto mb-1.5" />
            <p className="font-semibold text-slate-600">
              {activeTab === 'TODAY'
                ? 'Tidak ada jadwal pendaratan / pergerakan aktif untuk hari ini.'
                : 'Belum ada jadwal pendaratan terdaftar dalam 7 hari ke depan.'}
            </p>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Anda tetap dapat memantau pengajuan masuk di menu Verifikasi Jadwal Masuk.
            </p>
          </div>
        )}

        {!isLoading && displayedList.map((schedule) => {
          const eta = dayjs(schedule.estimated_arrival);
          const etd = schedule.estimated_departure ? dayjs(schedule.estimated_departure) : null;
          const isArrivingToday = eta.isSame(dayjs(), 'day');

          return (
            <div
              key={schedule.id}
              className="p-3 sm:px-4 flex flex-col md:flex-row md:items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors"
            >
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono font-bold text-sm text-[#3c8dbc]">
                    {schedule.registration_number}
                  </span>
                  {schedule.aircraft_type && (
                    <span className="text-[11px] px-1.5 py-0.5 bg-slate-100 text-slate-700 font-medium">
                      {schedule.aircraft_type}
                    </span>
                  )}
                  <StatusBadge status={schedule.status} />
                  {isArrivingToday && (
                    <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 bg-emerald-100 text-emerald-800 border border-emerald-200">
                      Landing Hari Ini
                    </span>
                  )}
                </div>

                <div className="text-xs text-slate-700 font-medium">
                  {schedule.tenant?.nama_perusahaan || 'Mitra Penerbangan'}
                  {schedule.schedule_number && (
                    <span className="text-[11px] text-slate-400 font-mono ml-2">
                      ({schedule.schedule_number})
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-500">
                  <span className="flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-[#00a65a]" />
                    <strong>ETA:</strong> {eta.format('DD MMM YYYY, HH:mm')} WIT
                  </span>
                  {etd && (
                    <span>
                      <strong>ETD:</strong> {etd.format('DD MMM YYYY, HH:mm')} WIT
                    </span>
                  )}
                  <span className="flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-[#3c8dbc]" />
                    {schedule.parking_location || 'Hanggar'}
                  </span>
                  {schedule.purpose && (
                    <span className="text-slate-500">· {schedule.purpose}</span>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {schedule.status === 'Disetujui' && (
                  <Link
                    href="/petugas/log-operasional"
                    className="px-3 py-1.5 bg-[#00a65a] hover:bg-[#008d4c] text-white text-xs font-bold transition-colors"
                  >
                    Proses Check-In
                  </Link>
                )}
                {schedule.status === 'Menunggu Verifikasi Petugas' && (
                  <Link
                    href="/petugas/verifikasi-jadwal"
                    className="px-3 py-1.5 bg-[#f39c12] hover:bg-[#d98200] text-white text-xs font-bold transition-colors"
                  >
                    Verifikasi Jadwal
                  </Link>
                )}
                {schedule.status === 'Checked-In' && (
                  <Link
                    href="/petugas/log-operasional"
                    className="px-3 py-1.5 bg-[#3c8dbc] hover:bg-[#367fa9] text-white text-xs font-bold transition-colors"
                  >
                    Pantau di Fasilitas
                  </Link>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
