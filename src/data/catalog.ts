import type { Branch, Doctor, Service, ServiceCategory, Settings, User } from './types';

/** Toàn bộ dữ liệu dưới đây là GIẢ LẬP cho bản demo – không phải bệnh viện, bác sĩ hay bệnh nhân thật. */

export const DEFAULT_SETTINGS: Settings = {
  advanceDays: 30,
  minLeadMinutes: 60,
  patientChangeDeadlineMinutes: 120,
  holdMinutes: 15,
  slotStep: 15,
  travelBufferMinutes: 60,
  noShowAfterMinutes: 30,
  refundPercent: 100,
  reminderOffsets: [1440, 120],
};

export const BRANCHES: Branch[] = [
  {
    id: 'b1', code: 'CS1', name: 'DermaBooking – Cơ sở Trung tâm', shortName: 'Cơ sở Trung tâm',
    address: 'Số 12 Phố Mẫu, phường Giả Định, Hà Nội', hotline: '1900 0001', email: 'cs1@dermabooking.demo',
    description: 'Cơ sở chính với đầy đủ chuyên khoa bệnh lý da và khu da liễu thẩm mỹ, phòng laser riêng.',
    workingHours: { 0: [['08:00', '12:00']], 1: [['07:30', '17:30']], 2: [['07:30', '17:30']], 3: [['07:30', '17:30']], 4: [['07:30', '17:30']], 5: [['07:30', '17:30']], 6: [['07:30', '17:30']] },
    holidays: [{ date: '2027-01-01', name: 'Tết Dương lịch' }],
    rooms: [
      { id: 'r101', code: 'P101', name: 'Phòng khám 101', branchId: 'b1' },
      { id: 'r102', code: 'P102', name: 'Phòng khám 102', branchId: 'b1' },
      { id: 'r103', code: 'P103', name: 'Phòng thẩm mỹ 103', branchId: 'b1' },
    ],
    active: true,
  },
  {
    id: 'b2', code: 'CS2', name: 'DermaBooking – Cơ sở Phía Tây', shortName: 'Cơ sở Phía Tây',
    address: 'Số 88 Đường Minh Họa, phường Thử Nghiệm, Hà Nội', hotline: '1900 0002', email: 'cs2@dermabooking.demo',
    description: 'Cơ sở mới, rộng rãi, thuận tiện đỗ xe; tập trung khám bệnh lý da và chăm sóc da y khoa.',
    workingHours: { 1: [['08:00', '17:30']], 2: [['08:00', '17:30']], 3: [['08:00', '17:30']], 4: [['08:00', '17:30']], 5: [['08:00', '17:30']], 6: [['08:00', '12:00']] },
    holidays: [{ date: '2027-01-01', name: 'Tết Dương lịch' }],
    rooms: [
      { id: 'r201', code: 'P201', name: 'Phòng khám 201', branchId: 'b2' },
      { id: 'r202', code: 'P202', name: 'Phòng khám 202', branchId: 'b2' },
      { id: 'r203', code: 'P203', name: 'Phòng chăm sóc da 203', branchId: 'b2' },
    ],
    active: true,
  },
];

export const CATEGORIES: ServiceCategory[] = [
  { id: 'c1', name: 'Khám bệnh lý da', description: 'Chẩn đoán và tư vấn điều trị các bệnh về da, tóc, móng.' },
  { id: 'c2', name: 'Da liễu thẩm mỹ', description: 'Tư vấn điều trị nám, sẹo, sắc tố, trẻ hóa và chăm sóc da y khoa.' },
];

const prep = {
  general: ['Không trang điểm vùng da cần khám', 'Mang theo đơn thuốc, kết quả khám cũ nếu có', 'Đến trước giờ hẹn 15 phút để làm thủ tục'],
  cosmetic: ['Không thoa kem, mỹ phẩm vùng điều trị trong ngày khám', 'Ngưng dùng retinoid 3 ngày trước khi khám (nếu có)', 'Đến trước giờ hẹn 15 phút'],
};

const s = (id: string, code: string, categoryId: string, name: string, short: string, price: number, duration: number, branchIds: string[], featured = false): Service => ({
  id, code, categoryId, name, short, price, duration, branchIds, featured, active: true,
  description: `${short} Bác sĩ chuyên khoa thăm khám trực tiếp, giải thích tình trạng và hướng dẫn chăm sóc phù hợp. Thời lượng khám dự kiến ${duration} phút.`,
  preparation: categoryId === 'c1' ? prep.general : prep.cosmetic,
});

export const SERVICES: Service[] = [
  s('s1', 'DV01', 'c1', 'Khám da liễu tổng quát', 'Khám toàn diện các vấn đề về da thường gặp.', 200000, 15, ['b1', 'b2'], true),
  s('s2', 'DV02', 'c1', 'Khám và tư vấn điều trị mụn', 'Đánh giá mức độ mụn, xây dựng phác đồ điều trị.', 300000, 30, ['b1', 'b2'], true),
  s('s3', 'DV03', 'c1', 'Khám viêm da, dị ứng', 'Khám viêm da cơ địa, viêm da tiếp xúc, mề đay.', 250000, 30, ['b1', 'b2']),
  s('s4', 'DV04', 'c1', 'Khám nấm da', 'Phát hiện và điều trị các bệnh nấm da, lang ben.', 200000, 15, ['b1', 'b2']),
  s('s5', 'DV05', 'c1', 'Khám tóc và da đầu', 'Rụng tóc, gàu, viêm da đầu, nấm da đầu.', 300000, 30, ['b1', 'b2']),
  s('s6', 'DV06', 'c1', 'Khám bệnh lý móng', 'Nấm móng, móng quặp, loạn dưỡng móng.', 200000, 15, ['b1']),
  s('s7', 'DV07', 'c2', 'Tư vấn điều trị nám', 'Soi da, xác định loại nám và tư vấn liệu trình.', 400000, 45, ['b1', 'b2'], true),
  s('s8', 'DV08', 'c2', 'Tư vấn điều trị sẹo', 'Sẹo rỗ, sẹo lồi, sẹo thâm sau mụn.', 400000, 45, ['b1']),
  s('s9', 'DV09', 'c2', 'Tư vấn laser', 'Tư vấn chỉ định và lựa chọn công nghệ laser phù hợp.', 350000, 30, ['b1'], true),
  s('s10', 'DV10', 'c2', 'Tư vấn sắc tố da', 'Tàn nhang, đồi mồi, tăng sắc tố sau viêm.', 350000, 30, ['b1', 'b2']),
  s('s11', 'DV11', 'c2', 'Tư vấn trẻ hóa da', 'Đánh giá lão hóa da, tư vấn giải pháp trẻ hóa.', 500000, 60, ['b1']),
  s('s12', 'DV12', 'c2', 'Chăm sóc da y khoa', 'Làm sạch, phục hồi da theo chỉ định bác sĩ.', 600000, 60, ['b1', 'b2'], true),
];

const d = (id: string, code: string, title: string, name: string, gender: 'Nam' | 'Nữ', years: number, specialties: string[], branchIds: string[], serviceIds: string[], featured = false): Doctor => ({
  id, code, title, name, gender, years, specialties, branchIds, serviceIds, featured, active: true,
  bio: `${title} ${name} có ${years} năm kinh nghiệm trong lĩnh vực ${specialties.join(', ').toLowerCase()}. (Nhân vật hư cấu phục vụ demo.)`,
  education: ['Bác sĩ Đa khoa – Trường Đại học Y (giả lập)', `Chuyên khoa ${specialties[0]} – Bệnh viện đào tạo (giả lập)`],
});

const BL = ['s1', 's2', 's3', 's4', 's5', 's6'];

export const DOCTORS: Doctor[] = [
  d('d1', 'BS001', 'TS.BS', 'Trần Minh Khang', 'Nam', 18, ['Da liễu tổng quát', 'Viêm da'], ['b1', 'b2'], [...BL], true),
  d('d2', 'BS002', 'ThS.BS', 'Lê Thu Hà', 'Nữ', 12, ['Điều trị mụn', 'Thẩm mỹ da'], ['b1'], ['s1', 's2', 's7', 's8', 's10'], true),
  d('d3', 'BS003', 'BSCKII', 'Phạm Quốc Bảo', 'Nam', 20, ['Laser', 'Sẹo'], ['b1'], ['s8', 's9', 's11', 's12'], true),
  d('d4', 'BS004', 'ThS.BS', 'Nguyễn Mai Anh', 'Nữ', 9, ['Nám', 'Sắc tố da'], ['b1', 'b2'], ['s1', 's7', 's10', 's12'], true),
  d('d5', 'BS005', 'BSCKI', 'Đỗ Hoàng Nam', 'Nam', 8, ['Nấm da', 'Bệnh lý móng'], ['b1'], ['s1', 's3', 's4', 's6']),
  d('d6', 'BS006', 'BS', 'Vũ Thanh Tâm', 'Nữ', 6, ['Tóc và da đầu'], ['b2'], ['s1', 's2', 's5']),
  d('d7', 'BS007', 'ThS.BS', 'Hoàng Đức Long', 'Nam', 11, ['Viêm da cơ địa', 'Dị ứng'], ['b2'], ['s1', 's3', 's4', 's5']),
  d('d8', 'BS008', 'BSCKI', 'Bùi Ngọc Lan', 'Nữ', 10, ['Chăm sóc da y khoa'], ['b2'], ['s2', 's7', 's10', 's12']),
  d('d9', 'BS009', 'BS', 'Đặng Gia Huy', 'Nam', 5, ['Da liễu tổng quát'], ['b1', 'b2'], ['s1', 's2', 's3', 's4', 's5']),
  d('d10', 'BS010', 'ThS.BS', 'Ngô Phương Linh', 'Nữ', 7, ['Trẻ hóa da'], ['b1'], ['s7', 's9', 's11', 's12']),
];

export const USERS: User[] = [
  { id: 'u-patient', name: 'Nguyễn Văn An', email: 'benhnhan@demo.vn', role: 'PATIENT', branchIds: [], note: 'Quản lý hồ sơ bản thân, con và mẹ' },
  { id: 'u-rec1', name: 'Phan Thị Hồng', email: 'letan.cs1@demo.vn', role: 'RECEPTIONIST', branchIds: ['b1'], note: 'Lễ tân Cơ sở Trung tâm' },
  { id: 'u-rec2', name: 'Lý Văn Quân', email: 'letan.cs2@demo.vn', role: 'RECEPTIONIST', branchIds: ['b2'], note: 'Lễ tân Cơ sở Phía Tây' },
  { id: 'u-doc1', name: 'TS.BS Trần Minh Khang', email: 'bs.khang@demo.vn', role: 'DOCTOR', branchIds: ['b1', 'b2'], doctorId: 'd1', note: 'Làm việc tại cả hai cơ sở' },
  { id: 'u-doc2', name: 'ThS.BS Lê Thu Hà', email: 'bs.ha@demo.vn', role: 'DOCTOR', branchIds: ['b1'], doctorId: 'd2', note: 'Cơ sở Trung tâm' },
  { id: 'u-ba1', name: 'Trịnh Văn Sơn', email: 'admin.cs1@demo.vn', role: 'BRANCH_ADMIN', branchIds: ['b1'], note: 'Quản trị Cơ sở Trung tâm' },
  { id: 'u-sa', name: 'Mai Thị Quỳnh', email: 'superadmin@demo.vn', role: 'SUPER_ADMIN', branchIds: ['b1', 'b2'], note: 'Quản trị toàn bệnh viện' },
];

export const ROLE_LABEL: Record<string, string> = {
  PATIENT: 'Bệnh nhân', RECEPTIONIST: 'Lễ tân', DOCTOR: 'Bác sĩ', BRANCH_ADMIN: 'Quản trị cơ sở', SUPER_ADMIN: 'Quản trị bệnh viện',
};

export const branchById = (id: string) => BRANCHES.find((b) => b.id === id)!;
export const serviceById = (id: string) => SERVICES.find((x) => x.id === id)!;
export const doctorById = (id: string) => DOCTORS.find((x) => x.id === id)!;
export const roomById = (id?: string) => BRANCHES.flatMap((b) => b.rooms).find((r) => r.id === id);
export const doctorLabel = (doc: Doctor) => `${doc.title} ${doc.name}`;
