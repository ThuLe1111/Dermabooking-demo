import { useMemo } from 'react';
import { CalendarX2 } from 'lucide-react';
import { useStore } from '../store';
import { getSlots, type Slot } from '../lib/scheduling';
import { addDays, dayOfWeek, fmtDate, timePart, todayVN } from '../lib/time';
import { EmptyState } from './ui';
import { branchById } from '../data/catalog';

interface Props {
  branchId: string;
  serviceId: string;
  doctorId: string | null;
  patientId?: string;
  channel: 'ONLINE' | 'COUNTER';
  excludeAppointmentId?: string;
  date: string;
  start: string | null;
  onDate: (d: string) => void;
  onSlot: (s: Slot) => void;
  days?: number;
}

const DOW_SHORT = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];

export default function SlotPicker(p: Props) {
  const { appointments, leaves, settings } = useStore();
  const days = useMemo(() => {
    const n = Math.min(p.days ?? settings.advanceDays, settings.advanceDays);
    return Array.from({ length: n + 1 }, (_, i) => addDays(todayVN(), i)).map((date) => {
      const slots = getSlots({ branchId: p.branchId, serviceId: p.serviceId, doctorId: p.doctorId, date, channel: p.channel, patientId: p.patientId, excludeAppointmentId: p.excludeAppointmentId }, appointments, leaves, settings);
      return { date, free: slots.filter((s) => s.available).length, slots };
    });
  }, [p.branchId, p.serviceId, p.doctorId, p.patientId, p.channel, p.excludeAppointmentId, p.days, appointments, leaves, settings]);
  const current = days.find((d) => d.date === p.date) ?? days[0];
  const holiday = branchById(p.branchId).holidays.find((h) => h.date === current.date);
  const groups: [string, Slot[]][] = [['Buổi sáng', current.slots.filter((s) => timePart(s.start) < '12:00')], ['Buổi chiều', current.slots.filter((s) => timePart(s.start) >= '12:00')]];

  return (
    <div>
      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-2" role="listbox" aria-label="Chọn ngày khám">
        {days.map((d) => {
          const selected = d.date === current.date;
          return (
            <button key={d.date} role="option" aria-selected={selected} onClick={() => p.onDate(d.date)} disabled={d.free === 0}
              className={`flex w-16 shrink-0 flex-col items-center rounded-xl border px-2 py-2 text-sm transition disabled:cursor-not-allowed disabled:opacity-40 ${selected ? 'border-primary bg-primary text-white' : 'border-slate-200 bg-white hover:border-primary'}`}>
              <span className="text-xs">{DOW_SHORT[dayOfWeek(d.date)]}</span>
              <span className="text-lg font-bold">{d.date.slice(8)}</span>
              <span className={`text-[10px] ${selected ? 'text-teal-100' : 'text-muted'}`}>{d.free ? `${d.free} giờ` : 'Hết'}</span>
            </button>
          );
        })}
      </div>
      <p className="mb-3 mt-2 text-sm font-semibold">Ngày {fmtDate(current.date)}</p>
      {holiday ? <EmptyState title={`Cơ sở nghỉ: ${holiday.name}`} hint="Vui lòng chọn ngày khác." /> : current.slots.length === 0 ? (
        <div className="flex items-center gap-2 rounded-xl border border-dashed border-slate-300 bg-white p-6 text-sm text-muted"><CalendarX2 className="size-5" />Không có ca làm việc phù hợp trong ngày này. Vui lòng chọn ngày khác hoặc bác sĩ khác.</div>
      ) : groups.map(([label, list]) => list.length > 0 && (
        <div key={label} className="mb-4">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">{label}</p>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-6">
            {list.map((s) => {
              const sel = s.start === p.start;
              return (
                <button key={s.start} disabled={!s.available} title={s.reason ?? `${s.doctorIds.length} bác sĩ còn trống`} onClick={() => p.onSlot(s)}
                  className={`rounded-lg border px-2 py-2 text-sm font-semibold transition disabled:cursor-not-allowed disabled:border-slate-100 disabled:bg-slate-50 disabled:text-slate-300 disabled:line-through ${sel ? 'border-primary bg-primary text-white' : 'border-slate-200 bg-white hover:border-primary hover:text-primary'}`}>
                  {timePart(s.start)}
                  <span className="block text-[10px] font-normal opacity-70">→ {timePart(s.end)}</span>
                </button>
              );
            })}
          </div>
        </div>
      ))}
      <p className="text-xs text-muted">Giờ đã gạch: đã kín lịch, bác sĩ nghỉ, trùng lịch khác của hồ sơ hoặc quá hạn đặt online (trước {settings.minLeadMinutes} phút).</p>
    </div>
  );
}
