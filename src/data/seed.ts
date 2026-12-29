import { DOCTORS, serviceById } from './catalog';
import type { Appointment, AppointmentStatus, Notification, Patient } from './types';
import { addDays, addMinutes, dt, fromMin, nowVN, overlaps, toMin, todayVN } from '../lib/time';
import { shiftsOn } from '../lib/scheduling';

function rng(seed: number) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const FAMILY = ['Nguyễn', 'Trần', 'Lê', 'Phạm', 'Hoàng', 'Vũ', 'Đặng', 'Bùi', 'Đỗ', 'Ngô'];
const GIVEN_F = ['Hạnh', 'Lan', 'Trang', 'Yến', 'Nhung', 'Thảo', 'Chi', 'Hương', 'My', 'Ngân', 'Phương', 'Linh'];
const GIVEN_M = ['Tuấn', 'Dũng', 'Phúc', 'Kiên', 'Hiếu', 'Bình', 'Đạt', 'Khoa', 'Sơn', 'Quang', 'Hải', 'Thắng'];
const REASONS = ['Nổi mụn nhiều vùng má', 'Ngứa, nổi mẩn đỏ sau khi dùng mỹ phẩm mới', 'Da có mảng bong vảy', 'Rụng tóc nhiều 2 tháng gần đây', 'Nám vùng gò má', 'Sẹo rỗ sau mụn', 'Móng tay đổi màu, dày lên', 'Khám da định kỳ', 'Da khô, nứt nẻ', 'Tàn nhang tăng sau mùa hè'];

export const DEMO_PATIENTS: Patient[] = [
  { id: 'p1', code: 'BN00000001', ownerUserId: 'u-patient', relation: 'Bản thân', name: 'Nguyễn Văn An', dob: '1992-04-18', gender: 'Nam', phone: '0900000001', address: 'Hà Nội (địa chỉ giả lập)' },
  { id: 'p2', code: 'BN00000002', ownerUserId: 'u-patient', relation: 'Con', name: 'Nguyễn Minh Khôi', dob: '2016-09-02', gender: 'Nam', phone: '0900000001', address: 'Hà Nội (địa chỉ giả lập)' },
  { id: 'p3', code: 'BN00000003', ownerUserId: 'u-patient', relation: 'Mẹ', name: 'Lê Thị Hoa', dob: '1965-12-11', gender: 'Nữ', phone: '0900000003', address: 'Hà Nội (địa chỉ giả lập)' },
];

let codeSeq = 0;
export const newCode = (date: string) => {
  codeSeq = (codeSeq + 1) % 100000;
  const rand = Math.floor(Math.random() * 1e5).toString(36).toUpperCase().padStart(4, '0');
  return `DB${date.slice(2, 4)}${date.slice(5, 7)}${date.slice(8, 10)}-${rand}${codeSeq % 10}`;
};

export function generateSeed() {
  const r = rng(20261214);
  const pick = <T,>(arr: T[]) => arr[Math.floor(r() * arr.length)];
  const now = nowVN();
  const today = todayVN();

  const patients: Patient[] = [...DEMO_PATIENTS];
  for (let i = 4; i <= 260; i++) {
    const gender = r() < 0.55 ? 'Nữ' : 'Nam';
    patients.push({
      id: `p${i}`, code: `BN${String(i).padStart(8, '0')}`, ownerUserId: i % 4 === 0 ? null : `u-other-${i}`, relation: 'Bản thân',
      name: `${pick(FAMILY)} ${gender === 'Nữ' ? pick(['Thị', 'Ngọc', 'Thu']) : pick(['Văn', 'Minh', 'Đức', 'Hữu'])} ${gender === 'Nữ' ? pick(GIVEN_F) : pick(GIVEN_M)}`,
      dob: `${1960 + Math.floor(r() * 45)}-${String(1 + Math.floor(r() * 12)).padStart(2, '0')}-${String(1 + Math.floor(r() * 28)).padStart(2, '0')}`,
      gender, phone: `09${String(10000000 + Math.floor(r() * 89999999))}`, address: 'Hà Nội (địa chỉ giả lập)',
    });
  }
  const others = patients.filter((p) => p.ownerUserId !== 'u-patient');
  const appointments: Appointment[] = [];
  const patientBusy = (pid: string, s: string, e: string) => appointments.some((a) => a.patientId === pid && a.status !== 'CANCELLED' && overlaps(s, e, a.start, a.end));

  const push = (a: Omit<Appointment, 'id' | 'code' | 'history' | 'createdAt'> & { createdAt?: string }) => {
    const created = a.createdAt ?? addMinutes(a.start, -60 * 24 * (1 + Math.floor(r() * 5)));
    const appt: Appointment = { ...a, id: `a${appointments.length + 1}`, code: newCode(a.start), createdAt: created, history: [{ at: created, by: a.channel === 'COUNTER' ? 'Lễ tân' : 'Bệnh nhân', action: 'Đặt lịch' }] };
    appointments.push(appt);
    return appt;
  };

  for (let off = -30; off <= 14; off++) {
    const date = addDays(today, off);
    const fill = off < 0 ? 0.42 : off === 0 ? 0.6 : Math.max(0.08, 0.4 - off * 0.025);
    for (const shift of shiftsOn(date)) {
      const doc = DOCTORS.find((d) => d.id === shift.doctorId)!;
      let t = toMin(shift.start);
      while (t < toMin(shift.end)) {
        if (r() > fill) { t += 15; continue; }
        const sid = pick(doc.serviceIds.filter((id) => serviceById(id).branchIds.includes(shift.branchId)));
        if (!sid) break;
        const svc = serviceById(sid);
        if (t + svc.duration > toMin(shift.end)) break;
        const start = dt(date, fromMin(t));
        const end = addMinutes(start, svc.duration);
        const patient = pick(others);
        if (patientBusy(patient.id, start, end)) { t += 15; continue; }
        let status: AppointmentStatus = 'CONFIRMED';
        let paymentStatus: Appointment['paymentStatus'] = 'UNPAID';
        const roll = r();
        if (end <= now) {
          status = roll < 0.78 ? 'COMPLETED' : roll < 0.9 ? 'CANCELLED' : 'NO_SHOW';
          if (status === 'COMPLETED') paymentStatus = 'PAID';
        } else if (start <= now) {
          status = 'IN_PROGRESS'; paymentStatus = 'PAID';
        } else if (off === 0 && roll < 0.25 && start <= addMinutes(now, 90)) {
          status = 'CHECKED_IN'; paymentStatus = 'PAID';
        } else if (roll < 0.07) {
          status = 'CANCELLED';
        }
        const appt = push({
          patientId: patient.id, doctorId: doc.id, branchId: shift.branchId, serviceId: sid, roomId: shift.roomId,
          start, end, duration: svc.duration, price: svc.price, status, paymentMethod: 'AT_HOSPITAL', paymentStatus,
          channel: r() < 0.7 ? 'ONLINE' : 'COUNTER', reason: pick(REASONS),
          cancelReason: status === 'CANCELLED' ? 'Bệnh nhân bận việc đột xuất' : undefined,
        });
        if (status === 'COMPLETED') {
          appt.record = { findings: 'Ghi nhận tổn thương da theo lý do khám (dữ liệu mẫu).', assessment: 'Tình trạng nhẹ, đáp ứng tốt với chăm sóc tại nhà.', care: 'Làm sạch da dịu nhẹ, dưỡng ẩm, chống nắng hằng ngày.', advice: 'Theo dõi 2–4 tuần.', publishedAt: end };
        }
        if (['CHECKED_IN', 'IN_PROGRESS', 'COMPLETED'].includes(status) && off === 0) appt.queueNo = appointments.filter((a) => a.doctorId === doc.id && a.start.startsWith(date) && a.queueNo).length + 1;
        t += svc.duration;
      }
    }
  }

  // Lịch của tài khoản demo bệnh nhân
  const placeFor = (patientId: string, dayOffset: number, sid: string, status: AppointmentStatus) => {
    for (let k = 0; k < 6; k++) {
      const date = addDays(today, dayOffset + k);
      for (const shift of shiftsOn(date)) {
        const doc = DOCTORS.find((d) => d.id === shift.doctorId)!;
        if (!doc.serviceIds.includes(sid) || !serviceById(sid).branchIds.includes(shift.branchId)) continue;
        const svc = serviceById(sid);
        for (let t = toMin(shift.start); t + svc.duration <= toMin(shift.end); t += 15) {
          const start = dt(date, fromMin(t));
          const end = addMinutes(start, svc.duration);
          if (status === 'CONFIRMED' && start <= addMinutes(now, 180)) continue;
          if (appointments.some((a) => a.doctorId === doc.id && a.status !== 'CANCELLED' && overlaps(start, end, a.start, a.end))) continue;
          if (patientBusy(patientId, start, end)) continue;
          return push({ patientId, doctorId: doc.id, branchId: shift.branchId, serviceId: sid, roomId: shift.roomId, start, end, duration: svc.duration, price: svc.price, status, paymentMethod: 'AT_HOSPITAL', paymentStatus: status === 'COMPLETED' ? 'PAID' : 'UNPAID', channel: 'ONLINE', reason: status === 'COMPLETED' ? 'Nổi mụn viêm vùng trán và má' : 'Tái khám mụn theo hẹn' });
        }
      }
    }
    return null;
  };
  const past = placeFor('p1', -12, 's2', 'COMPLETED');
  if (past) {
    past.record = {
      findings: 'Mụn viêm mức độ trung bình vùng trán, má; da dầu.',
      assessment: 'Mụn trứng cá thông thường, mức độ trung bình (dữ liệu mẫu).',
      care: 'Rửa mặt 2 lần/ngày với sữa rửa mặt dịu nhẹ; không nặn mụn; chống nắng.',
      advice: 'Tái khám sau khoảng 2 tuần để đánh giá đáp ứng.',
      followUpDate: addDays(today, 4),
      publishedAt: past.end,
    };
    past.history.push({ at: past.end, by: 'Bác sĩ', action: 'Hoàn thành lượt khám, công bố kết quả' });
  }
  const upcoming = placeFor('p1', 3, 's7', 'CONFIRMED');
  placeFor('p2', 6, 's1', 'CONFIRMED');
  placeFor('p3', -25, 's3', 'COMPLETED')?.history.push({ at: now, by: 'Hệ thống', action: 'Dữ liệu mẫu' });

  const notifications: Notification[] = [];
  if (upcoming) notifications.push({ id: 'n1', userId: 'u-patient', title: 'Đặt lịch thành công', body: `Lịch hẹn ${upcoming.code} đã được xác nhận.`, link: `/tai-khoan/lich-hen/${upcoming.id}`, createdAt: upcoming.createdAt, read: false });
  if (past) notifications.push({ id: 'n2', userId: 'u-patient', title: 'Có kết quả khám mới', body: `Kết quả lượt khám ${past.code} đã được bác sĩ công bố.`, link: `/tai-khoan/lich-hen/${past.id}`, createdAt: past.end, read: true });

  return { patients, appointments, notifications };
}
