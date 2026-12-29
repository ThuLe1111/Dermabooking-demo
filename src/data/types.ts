export type Role = 'PATIENT' | 'RECEPTIONIST' | 'DOCTOR' | 'BRANCH_ADMIN' | 'SUPER_ADMIN';

export type AppointmentStatus =
  | 'PENDING_PAYMENT' | 'CONFIRMED' | 'CHECKED_IN' | 'IN_PROGRESS'
  | 'COMPLETED' | 'CANCELLED' | 'EXPIRED' | 'NO_SHOW';

export type PaymentStatus = 'UNPAID' | 'PENDING' | 'PAID' | 'FAILED' | 'REFUND_PENDING' | 'REFUNDED';

export interface Room { id: string; code: string; name: string; branchId: string }

export interface Branch {
  id: string;
  code: string;
  name: string;
  shortName: string;
  address: string;
  hotline: string;
  email: string;
  description: string;
  /** 0 = Chủ nhật … 6 = Thứ bảy; mỗi ngày có thể nhiều khoảng mở cửa */
  workingHours: Record<number, [string, string][]>;
  holidays: { date: string; name: string }[];
  rooms: Room[];
  active: boolean;
}

export interface ServiceCategory { id: string; name: string; description: string }

export interface Service {
  id: string;
  code: string;
  categoryId: string;
  name: string;
  short: string;
  description: string;
  preparation: string[];
  price: number;
  duration: number;
  branchIds: string[];
  active: boolean;
  featured: boolean;
}

export interface Doctor {
  id: string;
  code: string;
  name: string;
  title: string;
  gender: 'Nam' | 'Nữ';
  years: number;
  specialties: string[];
  bio: string;
  education: string[];
  branchIds: string[];
  serviceIds: string[];
  active: boolean;
  featured: boolean;
}

export interface Shift { id: string; doctorId: string; branchId: string; roomId: string; date: string; start: string; end: string }

export interface Leave { id: string; doctorId: string; date: string; start: string; end: string; reason: string; createdAt: string }

export interface Patient {
  id: string;
  code: string;
  ownerUserId: string | null;
  relation: 'Bản thân' | 'Con' | 'Bố' | 'Mẹ' | 'Vợ/Chồng' | 'Khác';
  name: string;
  dob: string;
  gender: 'Nam' | 'Nữ';
  phone: string;
  address: string;
}

export interface MedicalRecord {
  findings: string;
  assessment: string;
  care: string;
  advice: string;
  followUpDate?: string;
  publishedAt?: string;
}

export interface HistoryEntry { at: string; by: string; action: string; note?: string }

export interface Appointment {
  id: string;
  code: string;
  patientId: string;
  doctorId: string;
  branchId: string;
  serviceId: string;
  roomId?: string;
  /** Giờ địa phương Việt Nam, dạng YYYY-MM-DDTHH:mm */
  start: string;
  end: string;
  duration: number;
  price: number;
  status: AppointmentStatus;
  paymentMethod: 'AT_HOSPITAL' | 'ONLINE';
  paymentStatus: PaymentStatus;
  channel: 'ONLINE' | 'COUNTER';
  reason: string;
  queueNo?: number;
  createdAt: string;
  cancelReason?: string;
  parentId?: string;
  record?: MedicalRecord;
  history: HistoryEntry[];
}

export interface Notification { id: string; userId: string; title: string; body: string; link?: string; createdAt: string; read: boolean; dedupKey?: string }

export interface User { id: string; name: string; email: string; role: Role; branchIds: string[]; doctorId?: string; note: string }

export interface Settings {
  advanceDays: number;
  minLeadMinutes: number;
  patientChangeDeadlineMinutes: number;
  holdMinutes: number;
  slotStep: number;
  travelBufferMinutes: number;
  noShowAfterMinutes: number;
  refundPercent: number;
  reminderOffsets: number[];
}
