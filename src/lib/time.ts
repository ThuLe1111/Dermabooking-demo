/** Mọi thời điểm trong bản demo dùng giờ Việt Nam (Asia/Ho_Chi_Minh) dạng chuỗi để tránh lệch múi giờ của trình duyệt. */
const TZ = 'Asia/Ho_Chi_Minh';

export function nowVN(): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(new Date());
  const get = (t: string) => parts.find((p) => p.type === t)!.value;
  return `${get('year')}-${get('month')}-${get('day')}T${get('hour')}:${get('minute')}`;
}

export const todayVN = () => nowVN().slice(0, 10);
export const toMin = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));
export const fromMin = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
export const dt = (date: string, hhmm: string) => `${date}T${hhmm}`;
export const datePart = (iso: string) => iso.slice(0, 10);
export const timePart = (iso: string) => iso.slice(11, 16);

export function addDays(date: string, n: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export function addMinutes(iso: string, n: number): string {
  const d = new Date(`${iso}:00Z`);
  d.setUTCMinutes(d.getUTCMinutes() + n);
  return d.toISOString().slice(0, 16);
}

/** Số phút giữa hai thời điểm (b - a). */
export function diffMinutes(a: string, b: string): number {
  return (new Date(`${b}:00Z`).getTime() - new Date(`${a}:00Z`).getTime()) / 60000;
}

/** 0 = Chủ nhật */
export const dayOfWeek = (date: string) => new Date(`${date.slice(0, 10)}T00:00:00Z`).getUTCDay();

const DOW = ['Chủ nhật', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];
export const dowLabel = (date: string) => DOW[dayOfWeek(date)];
export const dowName = (i: number) => DOW[i];

export function fmtDate(date: string): string {
  const [y, m, d] = date.slice(0, 10).split('-');
  return `${d}/${m}/${y}`;
}
export const fmtDateLong = (date: string) => `${dowLabel(date)}, ${fmtDate(date)}`;
export const fmtDateTime = (iso: string) => `${timePart(iso)} · ${fmtDate(iso)}`;
export const fmtMoney = (v: number) => `${v.toLocaleString('vi-VN')} đ`;

/** A và B giao nhau ⇔ startA < endB AND endA > startB (khoảng nửa mở). */
export const overlaps = (aStart: string, aEnd: string, bStart: string, bEnd: string) => aStart < bEnd && aEnd > bStart;

export function weekStart(date: string): string {
  const dow = dayOfWeek(date);
  return addDays(date, dow === 0 ? -6 : 1 - dow);
}
