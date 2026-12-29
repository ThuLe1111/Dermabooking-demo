import { BRANCHES, DOCTORS, SERVICES, branchById, doctorById, serviceById } from '../data/catalog';
import type { Appointment, AppointmentStatus, Leave, Settings, Shift } from '../data/types';
import { addDays, addMinutes, dayOfWeek, diffMinutes, dt, fromMin, nowVN, overlaps, toMin, todayVN } from './time';

/** Trạng thái đang chiếm công suất khám của bác sĩ (BR05.05). */
export const OCCUPYING: AppointmentStatus[] = ['PENDING_PAYMENT', 'CONFIRMED', 'CHECKED_IN', 'IN_PROGRESS', 'COMPLETED'];
export const isOccupying = (a: Appointment) => OCCUPYING.includes(a.status);

const SESSIONS: [string, string][] = [['08:00', '12:00'], ['13:30', '17:00']];
const dayIndex = (date: string) => Math.round(new Date(`${date}T00:00:00Z`).getTime() / 86400000);

/** Cắt một ca theo giờ mở cửa của cơ sở. */
function clipToBranch(branchId: string, date: string, [s, e]: [string, string]): [string, string] | null {
  const branch = branchById(branchId);
  if (branch.holidays.some((h) => h.date === date)) return null;
  for (const [o, c] of branch.workingHours[dayOfWeek(date)] ?? []) {
    const start = Math.max(toMin(s), toMin(o));
    const end = Math.min(toMin(e), toMin(c));
    if (end - start >= 60) return [fromMin(start), fromMin(end)];
  }
  return null;
}

/**
 * Lịch làm việc mẫu (giả lập) được sinh tất định theo ngày:
 * – bác sĩ làm hai cơ sở: sáng một cơ sở, chiều cơ sở còn lại (cách nhau 90 phút ≥ khoảng đệm 60 phút);
 * – mỗi bác sĩ nghỉ một ngày trong tuần; mỗi buổi tối đa số bác sĩ = số phòng của cơ sở.
 */
const shiftCache = new Map<string, Shift[]>();
export function shiftsOn(date: string): Shift[] {
  const cached = shiftCache.get(date);
  if (cached) return cached;
  const n = dayIndex(date);
  const dow = dayOfWeek(date);
  const result: Shift[] = [];
  const roomUse = new Map<string, number>();
  const order = DOCTORS.map((_, i) => DOCTORS[(i + n) % DOCTORS.length]);
  for (const doc of order) {
    const i = DOCTORS.indexOf(doc);
    if (!doc.active) continue;
    if (dow === 0 && i % 3 !== 0) continue;
    if (dow !== 0 && dow === (i % 6) + 1) continue;
    SESSIONS.forEach((session, si) => {
      const branchId = doc.branchIds.length > 1 ? doc.branchIds[(n + si) % 2] : doc.branchIds[0];
      const clipped = clipToBranch(branchId, date, session);
      if (!clipped) return;
      const key = `${branchId}-${si}`;
      const used = roomUse.get(key) ?? 0;
      const rooms = branchById(branchId).rooms;
      if (used >= rooms.length) return;
      roomUse.set(key, used + 1);
      result.push({ id: `${doc.id}-${date}-${si}`, doctorId: doc.id, branchId, roomId: rooms[used].id, date, start: clipped[0], end: clipped[1] });
    });
  }
  shiftCache.set(date, result);
  return result;
}

export interface Slot { start: string; end: string; doctorIds: string[]; available: boolean; reason?: string }

export interface SlotQuery {
  branchId: string;
  serviceId: string;
  doctorId?: string | null;
  date: string;
  channel: 'ONLINE' | 'COUNTER';
  patientId?: string;
  excludeAppointmentId?: string;
}

/** Bác sĩ phù hợp: đang hoạt động, được phân công tại cơ sở, thực hiện được dịch vụ. */
export function eligibleDoctors(branchId: string, serviceId: string) {
  return DOCTORS.filter((d) => d.active && d.branchIds.includes(branchId) && d.serviceIds.includes(serviceId));
}

function doctorBusy(doctorId: string, start: string, end: string, appts: Appointment[], leaves: Leave[], excludeId?: string) {
  if (appts.some((a) => a.id !== excludeId && a.doctorId === doctorId && isOccupying(a) && overlaps(start, end, a.start, a.end))) return 'Bác sĩ đã có lịch';
  if (leaves.some((l) => l.doctorId === doctorId && overlaps(start, end, dt(l.date, l.start), dt(l.date, l.end)))) return 'Bác sĩ nghỉ';
  return null;
}

/** Thuật toán tính khung giờ khả dụng (mục 7.1 Master Prompt). */
export function getSlots(q: SlotQuery, appts: Appointment[], leaves: Leave[], settings: Settings): Slot[] {
  const branch = branchById(q.branchId);
  const service = serviceById(q.serviceId);
  if (!branch.active || !service.active || !service.branchIds.includes(q.branchId)) return [];
  const now = nowVN();
  const earliest = q.channel === 'ONLINE' ? addMinutes(now, settings.minLeadMinutes) : now;
  const lastDate = addDays(todayVN(), settings.advanceDays);
  if (q.date > lastDate) return [];

  const doctors = eligibleDoctors(q.branchId, q.serviceId).filter((d) => !q.doctorId || d.id === q.doctorId);
  const byStart = new Map<string, Slot>();
  for (const doc of doctors) {
    for (const shift of shiftsOn(q.date).filter((s) => s.doctorId === doc.id && s.branchId === q.branchId)) {
      for (let t = toMin(shift.start); t + service.duration <= toMin(shift.end); t += settings.slotStep) {
        const start = dt(q.date, fromMin(t));
        const end = addMinutes(start, service.duration);
        const slot = byStart.get(start) ?? { start, end, doctorIds: [], available: false };
        if (!doctorBusy(doc.id, start, end, appts, leaves, q.excludeAppointmentId)) slot.doctorIds.push(doc.id);
        byStart.set(start, slot);
      }
    }
  }
  const patientAppts = q.patientId ? appts.filter((a) => a.patientId === q.patientId && a.id !== q.excludeAppointmentId && isOccupying(a)) : [];
  return [...byStart.values()]
    .map((slot) => {
      if (slot.start < earliest) return { ...slot, available: false, reason: 'Đã quá hạn đặt' };
      if (slot.doctorIds.length === 0) return { ...slot, available: false, reason: 'Đã kín lịch' };
      if (patientAppts.some((a) => overlaps(slot.start, slot.end, a.start, a.end))) return { ...slot, available: false, reason: 'Hồ sơ đã có lịch trùng giờ' };
      return { ...slot, available: true };
    })
    .sort((a, b) => a.start.localeCompare(b.start));
}

/** Tổng phút đã đặt trong ngày của bác sĩ. */
export const bookedMinutes = (doctorId: string, date: string, appts: Appointment[]) =>
  appts.filter((a) => a.doctorId === doctorId && a.start.startsWith(date) && isOccupying(a)).reduce((s, a) => s + a.duration, 0);

/** Tự động phân công (mục 7.3): ít phút đã đặt nhất, bằng nhau thì theo mã bác sĩ. */
export function pickDoctor(doctorIds: string[], date: string, appts: Appointment[]): string | null {
  const ranked = doctorIds
    .map((id) => ({ id, load: bookedMinutes(id, date, appts), code: doctorById(id).code }))
    .sort((a, b) => a.load - b.load || a.code.localeCompare(b.code));
  return ranked[0]?.id ?? null;
}

export function shiftFor(doctorId: string, branchId: string, start: string, end: string): Shift | undefined {
  return shiftsOn(start.slice(0, 10)).find((s) => s.doctorId === doctorId && s.branchId === branchId && dt(s.date, s.start) <= start && end <= dt(s.date, s.end));
}

/**
 * Kiểm tra lại toàn bộ điều kiện ngay trước khi ghi (tương đương bước kiểm tra trong transaction ở backend).
 * Trả về thông báo lỗi hoặc null nếu hợp lệ.
 */
export function recheck(p: { patientId: string; doctorId: string; branchId: string; serviceId: string; start: string; channel: 'ONLINE' | 'COUNTER'; excludeId?: string }, appts: Appointment[], leaves: Leave[], settings: Settings): string | null {
  const service = serviceById(p.serviceId);
  const doc = doctorById(p.doctorId);
  const end = addMinutes(p.start, service.duration);
  if (!service.active || !service.branchIds.includes(p.branchId)) return 'Dịch vụ không còn cung cấp tại cơ sở này';
  if (!doc.active || !doc.branchIds.includes(p.branchId) || !doc.serviceIds.includes(p.serviceId)) return 'Bác sĩ không thực hiện dịch vụ tại cơ sở này';
  const now = nowVN();
  if (p.start < now) return 'Không thể đặt lịch trong quá khứ';
  if (p.channel === 'ONLINE' && diffMinutes(now, p.start) < settings.minLeadMinutes) return `Lịch online phải đặt trước giờ khám ít nhất ${settings.minLeadMinutes} phút`;
  if (p.start.slice(0, 10) > addDays(todayVN(), settings.advanceDays)) return `Chỉ được đặt trước tối đa ${settings.advanceDays} ngày`;
  if (!shiftFor(p.doctorId, p.branchId, p.start, end)) return 'Khung giờ nằm ngoài ca làm việc của bác sĩ';
  const busy = doctorBusy(p.doctorId, p.start, end, appts, leaves, p.excludeId);
  if (busy) return 'Khung giờ vừa có người đặt. Vui lòng chọn khung giờ khác.';
  if (appts.some((a) => a.patientId === p.patientId && a.id !== p.excludeId && isOccupying(a) && overlaps(p.start, end, a.start, a.end))) return 'Hồ sơ bệnh nhân đã có lịch khám khác giao giờ';
  return null;
}

export const ALL_SERVICES = SERVICES;
export const ALL_BRANCHES = BRANCHES;
