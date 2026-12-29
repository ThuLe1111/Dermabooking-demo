import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { DEFAULT_SETTINGS, USERS, branchById, doctorById, doctorLabel, serviceById } from './data/catalog';
import { generateSeed, newCode } from './data/seed';
import type { Appointment, AppointmentStatus, Leave, MedicalRecord, Notification, Patient, Settings, User } from './data/types';
import { getSlots, isOccupying, pickDoctor, recheck, shiftFor } from './lib/scheduling';
import { addMinutes, diffMinutes, dt, fmtDateTime, nowVN, overlaps, todayVN } from './lib/time';

const KEY = 'dermabooking-demo-v1';

interface DemoState {
  userId: string | null;
  patients: Patient[];
  appointments: Appointment[];
  notifications: Notification[];
  leaves: Leave[];
  settings: Settings;
  queueCounters: Record<string, number>;
}

export type Result<T = undefined> = { ok: true; data: T } | { ok: false; error: string };
const fail = (error: string): { ok: false; error: string } => ({ ok: false, error });

/** Ma trận chuyển trạng thái hợp lệ (BR09). */
const TRANSITIONS: Record<AppointmentStatus, AppointmentStatus[]> = {
  PENDING_PAYMENT: ['CONFIRMED', 'EXPIRED', 'CANCELLED'],
  CONFIRMED: ['CHECKED_IN', 'CANCELLED', 'NO_SHOW'],
  CHECKED_IN: ['IN_PROGRESS'],
  IN_PROGRESS: ['COMPLETED'],
  COMPLETED: [], CANCELLED: [], EXPIRED: [], NO_SHOW: [],
};
export const canTransition = (from: AppointmentStatus, to: AppointmentStatus) => TRANSITIONS[from].includes(to);

function load(): DemoState {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw) as DemoState;
  } catch { /* dữ liệu hỏng → tạo lại */ }
  return fresh();
}

function fresh(): DemoState {
  const seed = generateSeed();
  return { userId: null, ...seed, leaves: [], settings: DEFAULT_SETTINGS, queueCounters: {} };
}

let idSeq = Date.now();
const uid = (p: string) => `${p}${(idSeq++).toString(36)}`;

/** Bộ lập lịch giả lập: ghi nhận không đến khám và tạo nhắc lịch (chạy khi mở trang và mỗi phút). */
function tick(s: DemoState): DemoState {
  const now = nowVN();
  let changed = false;
  const notifications = [...s.notifications];
  const appointments = s.appointments.map((a) => {
    if (a.status === 'CONFIRMED' && diffMinutes(a.start, now) >= s.settings.noShowAfterMinutes) {
      changed = true;
      return { ...a, status: 'NO_SHOW' as const, history: [...a.history, { at: now, by: 'Hệ thống', action: 'Ghi nhận không đến khám' }] };
    }
    return a;
  });
  const owner = (pid: string) => s.patients.find((p) => p.id === pid)?.ownerUserId;
  for (const a of appointments) {
    if (a.status !== 'CONFIRMED') continue;
    const userId = owner(a.patientId);
    if (!userId) continue;
    for (const off of s.settings.reminderOffsets) {
      const key = `REMIND_${off}_${a.id}`;
      const mins = diffMinutes(now, a.start);
      if (mins > 0 && mins <= off && !notifications.some((n) => n.dedupKey === key)) {
        notifications.push({ id: uid('n'), userId, dedupKey: key, title: 'Nhắc lịch khám', body: `Bạn có lịch khám lúc ${fmtDateTime(a.start)} tại ${branchById(a.branchId).shortName}. Vui lòng đến trước 15 phút.`, link: `/tai-khoan/lich-hen/${a.id}`, createdAt: now, read: false });
        changed = true;
        break;
      }
    }
  }
  for (const a of appointments) {
    const fu = a.record?.followUpDate;
    const userId = owner(a.patientId);
    if (!fu || !userId || a.status !== 'COMPLETED') continue;
    const key = `FOLLOWUP_${a.id}`;
    const booked = appointments.some((x) => x.parentId === a.id && isOccupying(x));
    if (!booked && diffMinutes(now, dt(fu, '00:00')) <= 3 * 1440 && !notifications.some((n) => n.dedupKey === key)) {
      notifications.push({ id: uid('n'), userId, dedupKey: key, title: 'Nhắc lịch tái khám', body: `Bác sĩ hẹn tái khám vào khoảng ngày ${fu.split('-').reverse().join('/')}. Đặt lịch ngay để giữ chỗ.`, link: `/dat-lich?taiKham=${a.id}`, createdAt: now, read: false });
      changed = true;
    }
  }
  return changed ? { ...s, appointments, notifications } : s;
}

interface BookInput {
  patientId: string; branchId: string; serviceId: string; doctorId: string | null; start: string;
  reason: string; channel: 'ONLINE' | 'COUNTER'; parentId?: string;
}

function useDemoStore() {
  const [state, setState] = useState<DemoState>(() => tick(load()));

  useEffect(() => { localStorage.setItem(KEY, JSON.stringify(state)); }, [state]);
  useEffect(() => {
    const t = setInterval(() => setState((s) => tick(s)), 60_000);
    return () => clearInterval(t);
  }, []);

  const user: User | null = USERS.find((u) => u.id === state.userId) ?? null;
  const actorName = user ? `${user.name}` : 'Khách';

  const notify = (list: Notification[], patientId: string, title: string, body: string, link: string, patients = state.patients) => {
    const ownerId = patients.find((p) => p.id === patientId)?.ownerUserId;
    if (ownerId) list.push({ id: uid('n'), userId: ownerId, title, body, link, createdAt: nowVN(), read: false });
  };

  /**
   * Mọi thao tác ghi tính trên trạng thái mới nhất và kiểm tra lại toàn bộ điều kiện trước khi ghi
   * (tương đương bước kiểm tra lại trong transaction ở backend thật). Lỗi thì không thay đổi gì.
   */
  const run = <T,>(fn: (s: DemoState) => { state: DemoState; result: Result<T> }): Result<T> => {
    const r = fn(state);
    if (r.result.ok) setState(r.state);
    return r.result;
  };

  const book = (input: BookInput): Result<Appointment> => run((s) => {
    let doctorId = input.doctorId;
    const service = serviceById(input.serviceId);
    if (!doctorId) {
      const slot = getSlots({ branchId: input.branchId, serviceId: input.serviceId, date: input.start.slice(0, 10), channel: input.channel, patientId: input.patientId }, s.appointments, s.leaves, s.settings).find((x) => x.start === input.start);
      doctorId = slot?.available ? pickDoctor(slot.doctorIds, input.start.slice(0, 10), s.appointments) : null;
      if (!doctorId) return { state: s, result: fail('Không còn bác sĩ phù hợp ở khung giờ này. Vui lòng chọn thời gian khác.') };
    }
    const err = recheck({ ...input, doctorId }, s.appointments, s.leaves, s.settings);
    if (err) return { state: s, result: fail(err) };
    const end = addMinutes(input.start, service.duration);
    const shift = shiftFor(doctorId, input.branchId, input.start, end)!;
    const appt: Appointment = {
      id: uid('a'), code: newCode(input.start), patientId: input.patientId, doctorId, branchId: input.branchId, serviceId: input.serviceId,
      roomId: shift.roomId, start: input.start, end, duration: service.duration, price: service.price,
      status: 'CONFIRMED', paymentMethod: 'AT_HOSPITAL', paymentStatus: 'UNPAID', channel: input.channel, reason: input.reason,
      parentId: input.parentId, createdAt: nowVN(),
      history: [{ at: nowVN(), by: actorName, action: input.channel === 'COUNTER' ? 'Đặt lịch tại quầy' : 'Đặt lịch online', note: input.doctorId ? undefined : `Hệ thống tự phân công ${doctorLabel(doctorById(doctorId))}` }],
    };
    const notifications = [...s.notifications];
    notify(notifications, appt.patientId, 'Đặt lịch thành công', `Lịch hẹn ${appt.code} lúc ${fmtDateTime(appt.start)} tại ${branchById(appt.branchId).shortName} đã được xác nhận.`, `/tai-khoan/lich-hen/${appt.id}`, s.patients);
    return { state: { ...s, appointments: [...s.appointments, appt], notifications }, result: { ok: true, data: appt } };
  });

  const update = (s: DemoState, id: string, patch: (a: Appointment) => Appointment) => ({ ...s, appointments: s.appointments.map((a) => (a.id === id ? patch(a) : a)) });
  const isStaff = user && user.role !== 'PATIENT';

  const cancel = (id: string, reason: string): Result => run((s) => {
    const a = s.appointments.find((x) => x.id === id);
    if (!a) return { state: s, result: fail('Không tìm thấy lịch hẹn') };
    if (!canTransition(a.status, 'CANCELLED')) return { state: s, result: fail('Lịch hẹn ở trạng thái hiện tại không thể hủy') };
    if (!isStaff && diffMinutes(nowVN(), a.start) < s.settings.patientChangeDeadlineMinutes) return { state: s, result: fail(`Chỉ được tự hủy trước giờ khám ít nhất ${s.settings.patientChangeDeadlineMinutes / 60} giờ. Vui lòng liên hệ hotline.`) };
    if (isStaff && !reason.trim()) return { state: s, result: fail('Nhân viên phải nhập lý do hủy') };
    const notifications = [...s.notifications];
    notify(notifications, a.patientId, 'Lịch hẹn đã hủy', `Lịch hẹn ${a.code} lúc ${fmtDateTime(a.start)} đã được hủy.`, `/tai-khoan/lich-hen/${a.id}`, s.patients);
    const next = update(s, id, (x) => ({ ...x, status: 'CANCELLED', cancelReason: reason || 'Bệnh nhân tự hủy', paymentStatus: x.paymentStatus === 'PAID' ? 'REFUND_PENDING' : x.paymentStatus, history: [...x.history, { at: nowVN(), by: actorName, action: 'Hủy lịch', note: reason }] }));
    return { state: { ...next, notifications }, result: { ok: true, data: undefined } };
  });

  const reschedule = (id: string, p: { branchId: string; doctorId: string | null; start: string; note?: string; consent?: boolean }): Result => run((s) => {
    const a = s.appointments.find((x) => x.id === id);
    if (!a) return { state: s, result: fail('Không tìm thấy lịch hẹn') };
    if (a.status !== 'CONFIRMED') return { state: s, result: fail('Chỉ đổi được lịch đã xác nhận, chưa check-in') };
    if (!isStaff && diffMinutes(nowVN(), a.start) < s.settings.patientChangeDeadlineMinutes) return { state: s, result: fail(`Chỉ được tự đổi lịch trước giờ khám ít nhất ${s.settings.patientChangeDeadlineMinutes / 60} giờ.`) };
    const changingDoctorByHospital = isStaff && p.doctorId && p.doctorId !== a.doctorId;
    if (changingDoctorByHospital && !p.consent) return { state: s, result: fail('Cần ghi nhận xác nhận của bệnh nhân trước khi đổi bác sĩ') };
    let doctorId = p.doctorId;
    if (!doctorId) {
      const slot = getSlots({ branchId: p.branchId, serviceId: a.serviceId, date: p.start.slice(0, 10), channel: isStaff ? 'COUNTER' : 'ONLINE', patientId: a.patientId, excludeAppointmentId: a.id }, s.appointments, s.leaves, s.settings).find((x) => x.start === p.start);
      doctorId = slot?.available ? pickDoctor(slot.doctorIds, p.start.slice(0, 10), s.appointments.filter((x) => x.id !== a.id)) : null;
      if (!doctorId) return { state: s, result: fail('Khung giờ mới không còn bác sĩ phù hợp. Lịch cũ được giữ nguyên.') };
    }
    const err = recheck({ patientId: a.patientId, doctorId, branchId: p.branchId, serviceId: a.serviceId, start: p.start, channel: isStaff ? 'COUNTER' : 'ONLINE', excludeId: a.id }, s.appointments, s.leaves, s.settings);
    if (err) return { state: s, result: fail(`${err} Lịch cũ được giữ nguyên.`) };
    const end = addMinutes(p.start, a.duration);
    const shift = shiftFor(doctorId, p.branchId, p.start, end)!;
    const changes = [
      a.start !== p.start && `giờ ${fmtDateTime(a.start)} → ${fmtDateTime(p.start)}`,
      a.doctorId !== doctorId && `bác sĩ → ${doctorLabel(doctorById(doctorId))}`,
      a.branchId !== p.branchId && `cơ sở → ${branchById(p.branchId).shortName}`,
    ].filter(Boolean).join('; ');
    const notifications = [...s.notifications];
    notify(notifications, a.patientId, 'Lịch hẹn đã thay đổi', `Lịch ${a.code}: ${changes}.`, `/tai-khoan/lich-hen/${a.id}`, s.patients);
    const next = update(s, id, (x) => ({ ...x, start: p.start, end, doctorId: doctorId!, branchId: p.branchId, roomId: shift.roomId, history: [...x.history, { at: nowVN(), by: actorName, action: 'Đổi lịch', note: [changes, p.note, changingDoctorByHospital ? 'Đã có xác nhận của bệnh nhân' : ''].filter(Boolean).join(' · ') }] }));
    return { state: { ...next, notifications }, result: { ok: true, data: undefined } };
  });

  const checkIn = (code: string, branchId: string, roomId?: string): Result<Appointment> => run((s) => {
    const a = s.appointments.find((x) => x.code.toUpperCase() === code.trim().toUpperCase());
    if (!a) return { state: s, result: fail('Không tìm thấy lịch hẹn với mã này') };
    if (a.branchId !== branchId) return { state: s, result: fail(`Lịch hẹn thuộc ${branchById(a.branchId).shortName}, không thể check-in tại cơ sở này`) };
    if (a.status === 'CHECKED_IN' || a.status === 'IN_PROGRESS') return { state: s, result: fail('Lịch hẹn đã được check-in trước đó') };
    if (!a.start.startsWith(todayVN())) return { state: s, result: fail('Chỉ check-in được trong ngày khám') };
    if (!canTransition(a.status, 'CHECKED_IN')) return { state: s, result: fail('Trạng thái lịch hẹn không cho phép check-in') };
    const room = roomId || a.roomId;
    if (room && !branchById(branchId).rooms.some((r) => r.id === room)) return { state: s, result: fail('Phòng không thuộc cơ sở này') };
    const qKey = `${branchId}-${a.doctorId}-${todayVN()}`;
    const used = s.appointments.filter((x) => x.doctorId === a.doctorId && x.start.startsWith(todayVN()) && x.queueNo).map((x) => x.queueNo!);
    const queueNo = Math.max(s.queueCounters[qKey] ?? 0, ...used, 0) + 1;
    const next = update(s, a.id, (x) => ({ ...x, status: 'CHECKED_IN', queueNo, roomId: room, history: [...x.history, { at: nowVN(), by: actorName, action: 'Check-in', note: `Số thứ tự ${queueNo}` }] }));
    return { state: { ...next, queueCounters: { ...s.queueCounters, [qKey]: queueNo } }, result: { ok: true, data: next.appointments.find((x) => x.id === a.id)! } };
  });

  const simpleTransition = (id: string, to: AppointmentStatus, action: string, extra?: (a: Appointment) => Partial<Appointment>, guard?: (a: Appointment) => string | null): Result => run((s) => {
    const a = s.appointments.find((x) => x.id === id);
    if (!a) return { state: s, result: fail('Không tìm thấy lịch hẹn') };
    if (!canTransition(a.status, to)) return { state: s, result: fail(`Không thể chuyển từ trạng thái hiện tại sang ${to}`) };
    const g = guard?.(a);
    if (g) return { state: s, result: fail(g) };
    return { state: update(s, id, (x) => ({ ...x, ...extra?.(x), status: to, history: [...x.history, { at: nowVN(), by: actorName, action }] })), result: { ok: true, data: undefined } };
  });

  const markNoShow = (id: string) => simpleTransition(id, 'NO_SHOW', 'Ghi nhận không đến', undefined, (a) => (nowVN() < a.start ? 'Chưa đến giờ hẹn, chưa thể ghi nhận không đến' : null));
  const startExam = (id: string) => simpleTransition(id, 'IN_PROGRESS', 'Bắt đầu khám', undefined, (a) => (user?.doctorId && a.doctorId !== user.doctorId ? 'Bạn không phải bác sĩ được phân công' : null));

  const saveRecord = (id: string, record: MedicalRecord): Result => run((s) => {
    const a = s.appointments.find((x) => x.id === id);
    if (!a || a.status !== 'IN_PROGRESS') return { state: s, result: fail('Chỉ ghi kết quả khi đang khám') };
    return { state: update(s, id, (x) => ({ ...x, record })), result: { ok: true, data: undefined } };
  });

  const complete = (id: string, record: MedicalRecord): Result => run((s) => {
    const a = s.appointments.find((x) => x.id === id);
    if (!a) return { state: s, result: fail('Không tìm thấy lịch hẹn') };
    if (!canTransition(a.status, 'COMPLETED')) return { state: s, result: fail('Chỉ hoàn thành được lượt đang khám') };
    if (!record.assessment.trim() || !record.findings.trim()) return { state: s, result: fail('Cần ghi tình trạng da và nhận định của bác sĩ trước khi hoàn thành') };
    const now = nowVN();
    const notifications = [...s.notifications];
    notify(notifications, a.patientId, 'Có kết quả khám mới', `Kết quả lượt khám ${a.code} đã được công bố.`, `/tai-khoan/lich-hen/${a.id}`, s.patients);
    if (record.followUpDate) notify(notifications, a.patientId, 'Bác sĩ hẹn tái khám', `Ngày tái khám dự kiến: ${record.followUpDate.split('-').reverse().join('/')}. Bạn cần đặt lịch để giữ chỗ.`, `/dat-lich?taiKham=${a.id}`, s.patients);
    const next = update(s, id, (x) => ({ ...x, status: 'COMPLETED', record: { ...record, publishedAt: now }, history: [...x.history, { at: now, by: actorName, action: 'Hoàn thành lượt khám, công bố kết quả' }] }));
    return { state: { ...next, notifications }, result: { ok: true, data: undefined } };
  });

  const collectPayment = (id: string): Result => run((s) => {
    const a = s.appointments.find((x) => x.id === id);
    if (!a) return { state: s, result: fail('Không tìm thấy lịch hẹn') };
    if (a.paymentStatus === 'PAID') return { state: s, result: fail('Lịch hẹn đã thanh toán') };
    if (!['CONFIRMED', 'CHECKED_IN', 'IN_PROGRESS', 'COMPLETED'].includes(a.status)) return { state: s, result: fail('Trạng thái lịch không cho phép thu phí') };
    return { state: update(s, id, (x) => ({ ...x, paymentStatus: 'PAID', history: [...x.history, { at: nowVN(), by: actorName, action: 'Thu phí tại quầy', note: `${x.price.toLocaleString('vi-VN')} đ` }] })), result: { ok: true, data: undefined } };
  });

  const savePatient = (p: Omit<Patient, 'id' | 'code'> & { id?: string }): Result<Patient> => run((s) => {
    if (!p.name.trim() || !p.dob || !/^0\d{9}$/.test(p.phone)) return { state: s, result: fail('Vui lòng nhập họ tên, ngày sinh và số điện thoại hợp lệ (10 số, bắt đầu bằng 0)') };
    if (p.id) {
      const patients = s.patients.map((x) => (x.id === p.id ? { ...x, ...p } as Patient : x));
      return { state: { ...s, patients }, result: { ok: true, data: patients.find((x) => x.id === p.id)! } };
    }
    if (p.ownerUserId && p.relation === 'Bản thân' && s.patients.some((x) => x.ownerUserId === p.ownerUserId && x.relation === 'Bản thân')) return { state: s, result: fail('Mỗi tài khoản chỉ có một hồ sơ bản thân') };
    if (s.patients.some((x) => x.ownerUserId === p.ownerUserId && x.name.toLowerCase() === p.name.trim().toLowerCase() && x.dob === p.dob)) return { state: s, result: fail('Hồ sơ này đã tồn tại trong tài khoản') };
    const n = s.patients.length + 1;
    const created: Patient = { ...p, name: p.name.trim(), id: uid('p'), code: `BN${String(n).padStart(8, '0')}` } as Patient;
    return { state: { ...s, patients: [...s.patients, created] }, result: { ok: true, data: created } };
  });

  const addLeave = (leave: Omit<Leave, 'id' | 'createdAt'>): Result<Appointment[]> => run((s) => {
    if (leave.start >= leave.end) return { state: s, result: fail('Giờ kết thúc phải sau giờ bắt đầu') };
    const l: Leave = { ...leave, id: uid('l'), createdAt: nowVN() };
    const affected = s.appointments.filter((a) => a.doctorId === l.doctorId && ['CONFIRMED', 'PENDING_PAYMENT'].includes(a.status) && overlaps(a.start, a.end, dt(l.date, l.start), dt(l.date, l.end)));
    const notifications = [...s.notifications];
    affected.forEach((a) => notify(notifications, a.patientId, 'Bác sĩ nghỉ đột xuất', `Bác sĩ phụ trách lịch ${a.code} nghỉ đột xuất. Bệnh viện sẽ liên hệ để đổi bác sĩ hoặc đổi giờ; lịch của bạn vẫn được giữ cho đến khi bạn xác nhận.`, `/tai-khoan/lich-hen/${a.id}`, s.patients));
    return { state: { ...s, leaves: [...s.leaves, l], notifications }, result: { ok: true, data: affected } };
  });

  const removeLeave = (id: string) => setState((s) => ({ ...s, leaves: s.leaves.filter((l) => l.id !== id) }));
  const markRead = (id: string) => setState((s) => ({ ...s, notifications: s.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)) }));
  const markAllRead = () => setState((s) => ({ ...s, notifications: s.notifications.map((n) => (n.userId === s.userId ? { ...n, read: true } : n)) }));
  const login = (userId: string) => setState((s) => ({ ...s, userId }));
  const logout = () => setState((s) => ({ ...s, userId: null }));
  const updateSettings = (settings: Settings) => setState((s) => ({ ...s, settings }));
  const reset = () => setState({ ...fresh(), userId: state.userId });

  return {
    ...state, user, book, cancel, reschedule, checkIn, markNoShow, startExam, saveRecord, complete, collectPayment,
    savePatient, addLeave, removeLeave, markRead, markAllRead, login, logout, updateSettings, reset,
  };
}

type Store = ReturnType<typeof useDemoStore>;
const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const store = useDemoStore();
  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}

export function useStore() {
  const s = useContext(Ctx);
  if (!s) throw new Error('StoreProvider missing');
  return s;
}

export const STATUS_LABEL: Record<AppointmentStatus, string> = {
  PENDING_PAYMENT: 'Chờ thanh toán', CONFIRMED: 'Đã xác nhận', CHECKED_IN: 'Đã tiếp đón', IN_PROGRESS: 'Đang khám',
  COMPLETED: 'Hoàn thành', CANCELLED: 'Đã hủy', EXPIRED: 'Hết hạn giữ chỗ', NO_SHOW: 'Không đến',
};
export const PAYMENT_LABEL: Record<string, string> = {
  UNPAID: 'Chưa thanh toán', PENDING: 'Đang xử lý', PAID: 'Đã thanh toán', FAILED: 'Thất bại', REFUND_PENDING: 'Chờ hoàn tiền', REFUNDED: 'Đã hoàn tiền',
};
