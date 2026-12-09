const demoServices = [
  { id: 1, name: "Khám & Tư vấn tổng quát", price: 200000, description: "Kiểm tra răng miệng định kỳ", durationMinutes: 30 },
  { id: 2, name: "Cạo vôi & Đánh bóng răng", price: 450000, description: "Làm sạch cao răng bằng sóng siêu âm", durationMinutes: 45 },
  { id: 3, name: "Tẩy trắng răng Laser", price: 2800000, description: "Tẩy trắng răng công nghệ cao an toàn", durationMinutes: 60 },
  { id: 4, name: "Trám răng thẩm mỹ Composite", price: 650000, description: "Trám răng sâu, sứt mẻ thẩm mỹ", durationMinutes: 45 },
  { id: 5, name: "Nhổ răng khôn không đau", price: 1800000, description: "Tiểu phẫu nhổ răng khôn công nghệ Piezotome", durationMinutes: 60 },
  { id: 6, name: "Bọc răng sứ Zirconia", price: 4500000, description: "Phục hình răng sứ thẩm mỹ cao cấp", durationMinutes: 90 },
  { id: 7, name: "Niềng răng mắc cài sứ", price: 32000000, description: "Chỉnh nha thẩm mỹ toàn hàm", durationMinutes: 60 },
  { id: 8, name: "Cấy ghép Implant Hàn Quốc", price: 16500000, description: "Trồng răng Implant tiêu chuẩn quốc tế", durationMinutes: 90 },
];

const demoServiceUsage: Record<string, number> = {
  "Khám & Tư vấn tổng quát": 42,
  "Cạo vôi & Đánh bóng răng": 58,
  "Tẩy trắng răng Laser": 24,
  "Trám răng thẩm mỹ Composite": 36,
  "Nhổ răng khôn không đau": 19,
  "Bọc răng sứ Zirconia": 14,
  "Niềng răng mắc cài sứ": 9,
  "Cấy ghép Implant Hàn Quốc": 7,
};

const demoDentists = [
  { id: 1, userId: 1, fullName: "BS. Nguyễn Minh Hoàng", name: "BS. Nguyễn Minh Hoàng", specialization: "Chỉnh nha", phone: "0901234567", email: "hoang.bs@nhakhoa.local", departmentId: 2, departmentName: "Khoa Chỉnh Nha", branchIds: [1], branchNames: ["Chi nhánh Quận 1"], startDate: "2023-03-15", address: "45 Nguyễn Thị Minh Khai, Q.1, TP.HCM", active: true },
  { id: 2, userId: 2, fullName: "BS. Trần Thảo Vy", name: "BS. Trần Thảo Vy", specialization: "Nha khoa thẩm mỹ", phone: "0902345678", email: "vy.bs@nhakhoa.local", departmentId: 1, departmentName: "Khoa Tổng Quát", branchIds: [1, 2], branchNames: ["Chi nhánh Quận 1", "Chi nhánh Quận 3"], startDate: "2023-07-01", address: "120 Trần Hưng Đạo, Q.1, TP.HCM", active: true },
  { id: 3, userId: 3, fullName: "BS. Lê Quốc Bảo", name: "BS. Lê Quốc Bảo", specialization: "Phẫu thuật & Implant", phone: "0903456789", email: "bao.bs@nhakhoa.local", departmentId: 3, departmentName: "Khoa Phẫu Thuật", branchIds: [2], branchNames: ["Chi nhánh Quận 3"], startDate: "2022-11-10", address: "88 Lê Văn Sỹ, Q.3, TP.HCM", active: true },
  { id: 4, userId: 4, fullName: "Phạm Ngọc Hân", name: "Phạm Ngọc Hân", specialization: "Quản lý phòng khám", phone: "0904567890", email: "han.ql@nhakhoa.local", departmentId: 1, departmentName: "Khoa Tổng Quát", branchIds: [1], branchNames: ["Chi nhánh Quận 1"], startDate: "2022-01-20", address: "15 Hai Bà Trưng, Q.1, TP.HCM", active: true },
  { id: 5, userId: 5, fullName: "Nguyễn Thu Trang", name: "Nguyễn Thu Trang", specialization: "Phụ tá nha khoa", phone: "0905678901", email: "trang.pt@nhakhoa.local", departmentId: 1, departmentName: "Khoa Tổng Quát", branchIds: [1, 2], branchNames: ["Chi nhánh Quận 1", "Chi nhánh Quận 3"], startDate: "2024-02-01", address: "210 Điện Biên Phủ, Q.3, TP.HCM", active: true },
  { id: 6, userId: 6, fullName: "Đỗ Minh Khang", name: "Đỗ Minh Khang", specialization: "Lễ tân & CSKH", phone: "0906789012", email: "khang.lt@nhakhoa.local", departmentId: 1, departmentName: "Khoa Tổng Quát", branchIds: [2], branchNames: ["Chi nhánh Quận 3"], startDate: "2024-05-12", address: "77 Cách Mạng Tháng 8, Q.3, TP.HCM", active: false },
];

const demoUsageByDentist = [
  {
    dentistId: 1,
    dentistName: "BS. Nguyễn Minh Hoàng",
    totalAppointments: 74,
    serviceCounts: { "Khám & Tư vấn tổng quát": 20, "Cạo vôi & Đánh bóng răng": 25, "Trám răng thẩm mỹ Composite": 20, "Niềng răng mắc cài sứ": 9 },
  },
  {
    dentistId: 2,
    dentistName: "BS. Trần Thảo Vy",
    totalAppointments: 76,
    serviceCounts: { "Cạo vôi & Đánh bóng răng": 33, "Tẩy trắng răng Laser": 24, "Bọc răng sứ Zirconia": 14, "Khám & Tư vấn tổng quát": 5 },
  },
  {
    dentistId: 3,
    dentistName: "BS. Lê Quốc Bảo",
    totalAppointments: 59,
    serviceCounts: { "Khám & Tư vấn tổng quát": 17, "Trám răng thẩm mỹ Composite": 16, "Nhổ răng khôn không đau": 19, "Cấy ghép Implant Hàn Quốc": 7 },
  },
];

const currentYm = new Date().toISOString().slice(0, 7);
const todayDate = new Date();
const pad2 = (n: number) => String(n).padStart(2, "0");
const todayYmd = `${todayDate.getFullYear()}-${pad2(todayDate.getMonth() + 1)}-${pad2(todayDate.getDate())}`;
const yesterdayDate = new Date(todayDate.getTime() - 86400000);
const yesterdayYmd = `${yesterdayDate.getFullYear()}-${pad2(yesterdayDate.getMonth() + 1)}-${pad2(yesterdayDate.getDate())}`;
const tomorrowDate = new Date(todayDate.getTime() + 86400000);
const tomorrowYmd = `${tomorrowDate.getFullYear()}-${pad2(tomorrowDate.getMonth() + 1)}-${pad2(tomorrowDate.getDate())}`;

const demoAppointments = [
  { id: 101, label: "Định kỳ", customerId: 2, customerName: "Phạm Thị Lan", customerPhone: "0912345678", customerEmail: "lan.pham@example.com", dentistId: 1, dentistName: "BS. Nguyễn Minh Hoàng", assistantName: "Nguyễn Thu Trang", branchId: 1, branchName: "Chi nhánh Quận 1", serviceId: 2, serviceName: "Cạo vôi & Đánh bóng răng", scheduledTime: `${todayYmd}T08:30:00`, endTime: `${todayYmd}T09:15:00`, durationMinutes: 45, status: "COMPLETED", price: 450000, servicePrice: 450000, serviceTotalPrice: 450000, notes: "Khách khám định kỳ 6 tháng" },
  { id: 102, label: "Thẩm mỹ", customerId: 3, customerName: "Nguyễn Văn Hùng", customerPhone: "0987654321", customerEmail: "hung.nguyen@example.com", dentistId: 2, dentistName: "BS. Trần Thảo Vy", assistantName: "Nguyễn Thu Trang", branchId: 1, branchName: "Chi nhánh Quận 1", serviceId: 3, serviceName: "Tẩy trắng răng Laser", scheduledTime: `${todayYmd}T09:30:00`, endTime: `${todayYmd}T10:30:00`, durationMinutes: 60, status: "COMPLETED", price: 2800000, servicePrice: 2800000, serviceTotalPrice: 2800000, notes: "Tẩy trắng răng gói tiêu chuẩn" },
  { id: 103, label: "Tiểu phẫu", customerId: 4, customerName: "Trần Minh Anh", customerPhone: "0903112233", customerEmail: "anh.tran@example.com", dentistId: 3, dentistName: "BS. Lê Quốc Bảo", assistantName: "Nguyễn Thu Trang", branchId: 2, branchName: "Chi nhánh Quận 3", serviceId: 5, serviceName: "Nhổ răng khôn không đau", scheduledTime: `${todayYmd}T10:00:00`, endTime: `${todayYmd}T11:00:00`, durationMinutes: 60, status: "CONFIRMED", price: 1800000, servicePrice: 1800000, serviceTotalPrice: 1800000, notes: "Răng khôn hàm dưới mọc lệch nhẹ" },
  { id: 104, label: "Tổng quát", customerId: 2, customerName: "Lê Hoàng Nam", customerPhone: "0908111222", customerEmail: "nam.le@example.com", dentistId: 1, dentistName: "BS. Nguyễn Minh Hoàng", assistantName: "Nguyễn Thu Trang", branchId: 1, branchName: "Chi nhánh Quận 1", serviceId: 1, serviceName: "Khám & Tư vấn tổng quát", scheduledTime: `${todayYmd}T11:00:00`, endTime: `${todayYmd}T11:30:00`, durationMinutes: 30, status: "PENDING", price: 200000, servicePrice: 200000, serviceTotalPrice: 200000, notes: "Khám kiểm tra ê buốt răng hàm" },
  { id: 105, label: "Chỉnh nha", customerId: 5, customerName: "Đặng Thu Hà", customerPhone: "0938445566", customerEmail: "ha.dang@example.com", dentistId: 1, dentistName: "BS. Nguyễn Minh Hoàng", assistantName: "Nguyễn Thu Trang", branchId: 1, branchName: "Chi nhánh Quận 1", serviceId: 7, serviceName: "Niềng răng mắc cài sứ", scheduledTime: `${todayYmd}T14:00:00`, endTime: `${todayYmd}T15:00:00`, durationMinutes: 60, status: "CONFIRMED", price: 32000000, servicePrice: 32000000, serviceTotalPrice: 32000000, notes: "Gắn mắc cài sứ hàm trên" },
  { id: 106, label: "Phục hình", customerId: 6, customerName: "Võ Quốc Tuấn", customerPhone: "0979667788", customerEmail: "tuan.vo@example.com", dentistId: 2, dentistName: "BS. Trần Thảo Vy", assistantName: "Nguyễn Thu Trang", branchId: 2, branchName: "Chi nhánh Quận 3", serviceId: 6, serviceName: "Bọc răng sứ Zirconia", scheduledTime: `${todayYmd}T15:00:00`, endTime: `${todayYmd}T16:30:00`, durationMinutes: 90, status: "CONFIRMED", price: 4500000, servicePrice: 4500000, serviceTotalPrice: 4500000, notes: "Lắp mão sứ răng cửa" },
  { id: 107, label: "Implant", customerId: 3, customerName: "Bùi Thanh Tâm", customerPhone: "0919334455", customerEmail: "tam.bui@example.com", dentistId: 3, dentistName: "BS. Lê Quốc Bảo", assistantName: "Nguyễn Thu Trang", branchId: 2, branchName: "Chi nhánh Quận 3", serviceId: 8, serviceName: "Cấy ghép Implant Hàn Quốc", scheduledTime: `${todayYmd}T15:30:00`, endTime: `${todayYmd}T17:00:00`, durationMinutes: 90, status: "PENDING", price: 16500000, servicePrice: 16500000, serviceTotalPrice: 16500000, notes: "Cấy trụ Implant vị trí R46" },
  { id: 108, label: "Trám răng", customerId: 4, customerName: "Ngô Bảo Ngọc", customerPhone: "0907556677", customerEmail: "ngoc.ngo@example.com", dentistId: 2, dentistName: "BS. Trần Thảo Vy", assistantName: "Nguyễn Thu Trang", branchId: 1, branchName: "Chi nhánh Quận 1", serviceId: 4, serviceName: "Trám răng thẩm mỹ Composite", scheduledTime: `${todayYmd}T17:00:00`, endTime: `${todayYmd}T17:45:00`, durationMinutes: 45, status: "CANCELLED", price: 650000, servicePrice: 650000, serviceTotalPrice: 650000, notes: "Khách báo dời lịch sang tuần sau" },
  { id: 109, label: "Định kỳ", customerId: 2, customerName: "Huỳnh Tấn Phát", customerPhone: "0933221100", customerEmail: "phat.huynh@example.com", dentistId: 1, dentistName: "BS. Nguyễn Minh Hoàng", assistantName: "Nguyễn Thu Trang", branchId: 1, branchName: "Chi nhánh Quận 1", serviceId: 2, serviceName: "Cạo vôi & Đánh bóng răng", scheduledTime: `${yesterdayYmd}T09:00:00`, endTime: `${yesterdayYmd}T09:45:00`, durationMinutes: 45, status: "COMPLETED", price: 450000, servicePrice: 450000, serviceTotalPrice: 450000, notes: "Hoàn thành tốt" },
  { id: 110, label: "Thẩm mỹ", customerId: 5, customerName: "Trương Mỹ Linh", customerPhone: "0944556677", customerEmail: "linh.truong@example.com", dentistId: 2, dentistName: "BS. Trần Thảo Vy", assistantName: "Nguyễn Thu Trang", branchId: 1, branchName: "Chi nhánh Quận 1", serviceId: 3, serviceName: "Tẩy trắng răng Laser", scheduledTime: `${yesterdayYmd}T14:30:00`, endTime: `${yesterdayYmd}T15:30:00`, durationMinutes: 60, status: "COMPLETED", price: 2800000, servicePrice: 2800000, serviceTotalPrice: 2800000, notes: "Bật 3 tông màu" },
  { id: 111, label: "Tiểu phẫu", customerId: 6, customerName: "Phan Văn Khải", customerPhone: "0966778899", customerEmail: "khai.phan@example.com", dentistId: 3, dentistName: "BS. Lê Quốc Bảo", assistantName: "Nguyễn Thu Trang", branchId: 2, branchName: "Chi nhánh Quận 3", serviceId: 5, serviceName: "Nhổ răng khôn không đau", scheduledTime: `${tomorrowYmd}T09:30:00`, endTime: `${tomorrowYmd}T10:30:00`, durationMinutes: 60, status: "CONFIRMED", price: 1800000, servicePrice: 1800000, serviceTotalPrice: 1800000, notes: "Đã chụp CT ConeBeam" },
  { id: 112, label: "Chỉnh nha", customerId: 4, customerName: "Lý Gia Bảo", customerPhone: "0988990011", customerEmail: "bao.ly@example.com", dentistId: 1, dentistName: "BS. Nguyễn Minh Hoàng", assistantName: "Nguyễn Thu Trang", branchId: 1, branchName: "Chi nhánh Quận 1", serviceId: 7, serviceName: "Niềng răng mắc cài sứ", scheduledTime: `${currentYm}-03T10:00:00`, endTime: `${currentYm}-03T11:00:00`, durationMinutes: 60, status: "COMPLETED", price: 32000000, servicePrice: 32000000, serviceTotalPrice: 32000000, notes: "Tái khám siết dây cung định kỳ" },
];

const fullWeekScheduleJson = (start: string, end: string) =>
  JSON.stringify([
    { day: "MONDAY", shifts: [{ start, end }] },
    { day: "TUESDAY", shifts: [{ start, end }] },
    { day: "WEDNESDAY", shifts: [{ start, end }] },
    { day: "THURSDAY", shifts: [{ start, end }] },
    { day: "FRIDAY", shifts: [{ start, end }] },
    { day: "SATURDAY", shifts: [{ start, end: "12:00" }] },
  ]);

const demoDentistAssignments = [
  { id: 1, dentistId: 1, dentistName: "BS. Nguyễn Minh Hoàng", serviceId: 7, branchId: 1, weekStart: `${currentYm}-01`, createdAt: `${currentYm}-01T08:00:00`, scheduleJson: fullWeekScheduleJson("08:00", "17:30"), status: "ACTIVE" },
  { id: 2, dentistId: 2, dentistName: "BS. Trần Thảo Vy", serviceId: 3, branchId: 1, weekStart: `${currentYm}-01`, createdAt: `${currentYm}-01T08:00:00`, scheduleJson: fullWeekScheduleJson("08:30", "18:00"), status: "ACTIVE" },
  { id: 3, dentistId: 3, dentistName: "BS. Lê Quốc Bảo", serviceId: 5, branchId: 2, weekStart: `${currentYm}-01`, createdAt: `${currentYm}-01T08:00:00`, scheduleJson: fullWeekScheduleJson("09:00", "18:30"), status: "ACTIVE" },
];

const demoTransactions = [
  { id: 1, transactionId: "TXN2026120201", appointmentId: 101, amount: 450000, status: "SUCCESS", paymentMethod: "CASH", transactionTime: `${currentYm}-02T09:50:00`, appointment: demoAppointments[0] },
  { id: 2, transactionId: "VNP2026120302", appointmentId: 102, amount: 2800000, status: "SUCCESS", paymentMethod: "VNPAY", transactionTime: `${currentYm}-03T11:30:00`, appointment: demoAppointments[1] },
  { id: 3, transactionId: "VNP2026120503", appointmentId: 103, prescriptionId: 2, amount: 2005000, status: "SUCCESS", paymentMethod: "VNPAY", transactionTime: `${currentYm}-05T15:00:00`, appointment: demoAppointments[2] },
  { id: 4, transactionId: "VNP2026120604", appointmentId: 106, amount: 4500000, status: "SUCCESS", paymentMethod: "VNPAY", transactionTime: `${currentYm}-06T17:00:00`, appointment: demoAppointments[5] },
  { id: 5, transactionId: "TXN2026120905", appointmentId: 107, amount: 16500000, status: "SUCCESS", paymentMethod: "CASH", transactionTime: `${currentYm}-09T12:30:00`, appointment: demoAppointments[6] },
];

const demoDentalInfo = [
  { id: 1, name: "Nha Khoa Quốc Tế", code: "NKQT-01", address: "123 Nguyễn Huệ, Quận 1, TP.HCM", description: "Phòng khám nha khoa tiêu chuẩn quốc tế", active: true },
];

const demoBranches = [
  { id: 1, code: "CN-Q1", name: "Chi nhánh Quận 1", address: "123 Nguyễn Huệ, Q.1, TP.HCM", phone: "028 3822 1111", description: "Cơ sở trung tâm Quận 1", status: "ACTIVE" },
  { id: 2, code: "CN-Q3", name: "Chi nhánh Quận 3", address: "456 Võ Văn Tần, Q.3, TP.HCM", phone: "028 3822 2222", description: "Cơ sở chuyên khoa Quận 3", status: "ACTIVE" },
];

const demoDrugs = [
  { id: 1, name: "Amoxicillin 500mg", tag: "Kháng sinh", description: "Kháng sinh điều trị nhiễm khuẩn răng miệng", quantity: 120, status: "in_stock", price: 35000, priceUnit: "Hộp", importedAt: `${currentYm}-01`, expiryDate: "2028-06-30" },
  { id: 2, name: "Paracetamol 500mg", tag: "Giảm đau", description: "Giảm đau hạ sốt sau tiểu phẫu", quantity: 200, status: "in_stock", price: 25000, priceUnit: "Hộp", importedAt: `${currentYm}-01`, expiryDate: "2028-12-31" },
  { id: 3, name: "Nước súc miệng Chlorhexidine", tag: "Sát khuẩn", description: "Sát khuẩn khoang miệng chuyên dụng", quantity: 18, status: "low_stock", price: 85000, priceUnit: "Chai", importedAt: `${currentYm}-03`, expiryDate: "2027-09-15" },
];

const demoUsers = [
  { id: 1, username: "admin_demo", fullName: "Quản trị viên Demo", email: "demo@nhakhoa.local", phone: "0909000111", role: "ROLE_ADMIN", enabled: true, createdAt: `${currentYm}-01T08:00:00`, profile: { phone: "0909000111", address: "123 Nguyễn Huệ, Q.1, TP.HCM", branchId: 1 } },
  { id: 2, username: "khach_lan", fullName: "Phạm Thị Lan", email: "lan.pham@example.com", phone: "0912345678", role: "ROLE_CUSTOMER", enabled: true, createdAt: `${currentYm}-02T09:15:00`, profile: { phone: "0912345678", address: "45 Lê Lợi, Q.1, TP.HCM", branchId: 1 } },
  { id: 3, username: "khach_hung", fullName: "Nguyễn Văn Hùng", email: "hung.nguyen@example.com", phone: "0987654321", role: "ROLE_CUSTOMER", enabled: true, createdAt: `${currentYm}-03T10:30:00`, profile: { phone: "0987654321", address: "88 Pasteur, Q.1, TP.HCM", branchId: 1 } },
  { id: 4, username: "khach_anh", fullName: "Trần Minh Anh", email: "anh.tran@example.com", phone: "0903112233", role: "ROLE_CUSTOMER", enabled: true, createdAt: `${currentYm}-04T14:00:00`, profile: { phone: "0903112233", address: "210 Võ Văn Tần, Q.3, TP.HCM", branchId: 2 } },
  { id: 5, username: "khach_ha", fullName: "Đặng Thu Hà", email: "ha.dang@example.com", phone: "0938445566", role: "ROLE_CUSTOMER", enabled: true, createdAt: `${currentYm}-05T15:20:00`, profile: { phone: "0938445566", address: "12 Hai Bà Trưng, Q.1, TP.HCM", branchId: 1 } },
  { id: 6, username: "khach_tuan", fullName: "Võ Quốc Tuấn", email: "tuan.vo@example.com", phone: "0979667788", role: "ROLE_CUSTOMER", enabled: true, createdAt: `${currentYm}-06T11:10:00`, profile: { phone: "0979667788", address: "305 Cách Mạng Tháng 8, Q.3, TP.HCM", branchId: 2 } },
];

const demoDiscounts = [
  { id: 1, name: "Ưu đãi khách hàng mới", code: "WELCOME10", percent: 10, amount: undefined, status: "ACTIVE", expiresAt: "2027-12-31T23:59:59" },
  { id: 2, name: "Ưu đãi tẩy trắng răng", code: "SUMMER20", percent: 20, amount: undefined, status: "ACTIVE", expiresAt: "2027-08-31T23:59:59" },
  { id: 3, name: "Giảm trực tiếp 50.000đ", code: "OFF50K", percent: undefined, amount: 50000, status: "ACTIVE", expiresAt: "2027-10-30T23:59:59" },
];

const demoSuppliers = [
  { id: 1, code: "NCC-01", name: "Công ty Vật tư Nha khoa Việt", representative: "Nguyễn Hoàng Nam", phone: "0283999888", email: "contact@vattunhakhoa.vn", address: "245 Lý Thường Kiệt, Quận 10, TP.HCM" },
  { id: 2, code: "NCC-02", name: "MedDent Supply", representative: "Lê Minh Châu", phone: "0283777666", email: "sales@meddent.vn", address: "18 Cộng Hòa, Quận Tân Bình, TP.HCM" },
];

const demoPrescriptionSamples = [
  {
    id: 1,
    name: "Đơn giảm đau sau nhổ răng khôn",
    description: "Kháng sinh, giảm đau và nước súc miệng sát khuẩn sau tiểu phẫu",
    status: "ACTIVE",
    drugIds: [1, 2, 3],
    lines: [
      { drugId: 1, quantity: 1 },
      { drugId: 2, quantity: 1 },
      { drugId: 3, quantity: 1 },
    ],
    totalAmount: 145000,
  },
  {
    id: 2,
    name: "Đơn chăm sóc sau cạo vôi răng",
    description: "Sát khuẩn nhẹ và giảm ê buốt sau lấy cao răng",
    status: "ACTIVE",
    drugIds: [3],
    lines: [{ drugId: 3, quantity: 1 }],
    totalAmount: 85000,
  },
];

const demoPrescriptions: Array<Record<string, unknown>> = [
  {
    id: 1,
    appointmentId: 105,
    patientId: 5,
    patientName: "Đặng Thu Hà",
    patientEmail: "ha.dang@example.com",
    doctorId: 1,
    doctorName: "BS. Nguyễn Minh Hoàng",
    content: "Niềng răng mắc cài sứ - chăm sóc vệ sinh răng miệng",
    note: "Súc miệng 2 lần/ngày sau đánh răng",
    drugs: [
      { id: 1, drugId: 3, drugName: "Nước súc miệng Chlorhexidine", quantity: 1, drugPrice: 85000, lineTotal: 85000, priceUnit: "Chai", note: "Súc miệng sáng tối" },
      { id: 2, drugId: 2, drugName: "Paracetamol 500mg", quantity: 1, drugPrice: 25000, lineTotal: 25000, priceUnit: "Hộp", note: "Uống khi ê buốt" },
    ],
    totalAmount: 110000,
    discountPercent: 0,
    discountAmount: 0,
    finalAmount: 110000,
    createdAt: `${todayYmd}T09:30:00`,
  },
  {
    id: 2,
    appointmentId: 103,
    patientId: 4,
    patientName: "Trần Minh Anh",
    patientEmail: "anh.tran@example.com",
    doctorId: 3,
    doctorName: "BS. Lê Quốc Bảo",
    content: "Sau nhổ răng khôn hàm dưới không đau",
    note: "Uống thuốc đúng giờ sau ăn, tái khám cắt chỉ sau 7 ngày",
    drugs: [
      { id: 3, drugId: 1, drugName: "Amoxicillin 500mg", quantity: 2, drugPrice: 35000, lineTotal: 70000, priceUnit: "Hộp", note: "Sáng 1 viên, tối 1 viên" },
      { id: 4, drugId: 2, drugName: "Paracetamol 500mg", quantity: 2, drugPrice: 25000, lineTotal: 50000, priceUnit: "Hộp", note: "Uống khi đau" },
      { id: 5, drugId: 3, drugName: "Nước súc miệng Chlorhexidine", quantity: 1, drugPrice: 85000, lineTotal: 85000, priceUnit: "Chai", note: "Súc miệng nhẹ" },
    ],
    totalAmount: 205000,
    discountPercent: 0,
    discountAmount: 0,
    finalAmount: 205000,
    createdAt: `${todayYmd}T14:30:00`,
  },
  {
    id: 3,
    appointmentId: 0,
    patientId: 2,
    patientName: "Phạm Thị Lan",
    patientEmail: "lan.pham@example.com",
    doctorId: 2,
    doctorName: "BS. Trần Thảo Vy",
    content: "Đơn thuốc mua lẻ tại quầy",
    note: "Bảo quản nơi khô ráo",
    drugs: [
      { id: 6, drugId: 3, drugName: "Nước súc miệng Chlorhexidine", quantity: 2, drugPrice: 85000, lineTotal: 170000, priceUnit: "Chai", note: "Dùng hàng ngày" },
    ],
    totalAmount: 170000,
    discountPercent: 10,
    discountAmount: 17000,
    finalAmount: 153000,
    createdAt: `${yesterdayYmd}T16:15:00`,
  },
];

const demoConsultations = [
  {
    id: 501,
    customerName: "Hoàng Gia Huy",
    customerPhone: "0905123456",
    customerEmail: "huy.hoang@example.com",
    dentistId: 2,
    dentistName: "BS. Trần Thảo Vy",
    dentist: demoDentists[1],
    serviceId: 6,
    service: demoServices[5],
    branchId: 1,
    branch: demoBranches[0],
    scheduledTime: `${todayYmd}T13:30:00`,
    endTime: `${todayYmd}T14:15:00`,
    durationMinutes: 45,
    status: "CONFIRMED",
    notes: "Tư vấn bọc răng sứ Zirconia",
    createdAt: `${yesterdayYmd}T10:00:00`,
  },
  {
    id: 502,
    customerName: "Nguyễn Minh Thư",
    customerPhone: "0918765432",
    customerEmail: "thu.nguyen@example.com",
    dentistId: 1,
    dentistName: "BS. Nguyễn Minh Hoàng",
    dentist: demoDentists[0],
    serviceId: 7,
    service: demoServices[6],
    branchId: 2,
    branch: demoBranches[1],
    scheduledTime: `${todayYmd}T16:00:00`,
    endTime: `${todayYmd}T16:45:00`,
    durationMinutes: 45,
    status: "PENDING",
    notes: "Tư vấn niềng răng mắc cài sứ",
    createdAt: `${todayYmd}T08:15:00`,
  },
  {
    id: 503,
    customerName: "Trần Quốc Khánh",
    customerPhone: "0903344556",
    customerEmail: "khanh.tran@example.com",
    dentistId: 3,
    dentistName: "BS. Lê Quốc Bảo",
    dentist: demoDentists[2],
    serviceId: 8,
    service: demoServices[7],
    branchId: 1,
    branch: demoBranches[0],
    scheduledTime: `${todayYmd}T11:15:00`,
    endTime: `${todayYmd}T12:00:00`,
    durationMinutes: 45,
    status: "COMPLETED",
    notes: "Đã tư vấn lộ trình cấy ghép Implant 2 răng hàm dưới",
    createdAt: `${yesterdayYmd}T14:20:00`,
  },
  {
    id: 504,
    customerName: "Lê Bảo Yến",
    customerPhone: "0934567890",
    customerEmail: "yen.le@example.com",
    dentistId: 2,
    dentistName: "BS. Trần Thảo Vy",
    dentist: demoDentists[1],
    serviceId: 3,
    service: demoServices[2],
    branchId: 1,
    branch: demoBranches[0],
    scheduledTime: `${tomorrowYmd}T09:00:00`,
    endTime: `${tomorrowYmd}T09:30:00`,
    durationMinutes: 30,
    status: "CONFIRMED",
    notes: "Tư vấn tẩy trắng răng Laser trước ngày cưới",
    createdAt: `${todayYmd}T09:00:00`,
  },
  {
    id: 505,
    customerName: "Đinh Tuấn Kiệt",
    customerPhone: "0977889900",
    customerEmail: "kiet.dinh@example.com",
    dentistId: 1,
    dentistName: "BS. Nguyễn Minh Hoàng",
    dentist: demoDentists[0],
    serviceId: 1,
    service: demoServices[0],
    branchId: 2,
    branch: demoBranches[1],
    scheduledTime: `${yesterdayYmd}T15:00:00`,
    endTime: `${yesterdayYmd}T15:30:00`,
    durationMinutes: 30,
    status: "COMPLETED",
    notes: "Khám tổng quát và chụp phim X-quang",
    createdAt: `${currentYm}-02T11:00:00`,
  },
  {
    id: 506,
    customerName: "Vũ Hoàng Mai",
    customerPhone: "0911223344",
    customerEmail: "mai.vu@example.com",
    dentistId: 3,
    dentistName: "BS. Lê Quốc Bảo",
    dentist: demoDentists[2],
    serviceId: 5,
    service: demoServices[4],
    branchId: 2,
    branch: demoBranches[1],
    scheduledTime: `${tomorrowYmd}T14:30:00`,
    endTime: `${tomorrowYmd}T15:00:00`,
    durationMinutes: 30,
    status: "PENDING",
    notes: "Tư vấn nhổ 2 răng khôn mọc lệch",
    createdAt: `${todayYmd}T09:40:00`,
  },
];

export function getDemoResponse(rawUrl?: string, params?: Record<string, unknown>): unknown {
  const path = (rawUrl || "").split("?")[0].toLowerCase();

  // Direct array endpoints
  if (path === "/api/dental-info") return demoDentalInfo;
  if (path.startsWith("/api/dental-info/")) return demoDentalInfo[0];
  if (path === "/api/branches") return demoBranches;
  if (path.startsWith("/api/branches/")) return demoBranches[0];
  if (path === "/api/departments") return [{ id: 1, name: "Khoa Tổng Quát" }, { id: 2, name: "Khoa Chỉnh Nha" }, { id: 3, name: "Khoa Phẫu Thuật" }];

  // Wrapped ApiResponse endpoints
  if (path === "/api/services") return { success: true, message: "OK", data: demoServices };
  if (path === "/api/admin/services/service-usage" || path === "/api/admin/services/usage-between" || path === "/api/admin/services/usage-by-range") {
    return { success: true, message: "OK", data: demoServiceUsage };
  }
  if (path === "/api/admin/services/by-dentist") return { success: true, message: "OK", data: demoUsageByDentist };
  if (path === "/api/appointments/dentists/day") {
    const dateParam = String(params?.date || todayYmd);
    const data = demoDentists.map((d) => ({
      dentistId: d.id,
      dentistName: d.name,
      appointments: demoAppointments.filter(
        (a) => a.dentistId === d.id && String(a.scheduledTime || "").startsWith(dateParam)
      ),
    }));
    return { success: true, date: dateParam, totalDentists: data.length, data };
  }
  const dentistDayMatch = path.match(/^\/api\/appointments\/dentist\/(\d+)\/day$/);
  if (dentistDayMatch) {
    const did = Number(dentistDayMatch[1]);
    const dateParam = String(params?.date || todayYmd);
    const filtered = demoAppointments.filter(
      (a) => a.dentistId === did && String(a.scheduledTime || "").startsWith(dateParam)
    );
    return { success: true, message: "OK", data: filtered };
  }
  if (path.startsWith("/api/appointments")) return { success: true, message: "OK", data: demoAppointments };
  if (path.startsWith("/api/consultations")) return { success: true, message: "OK", data: demoConsultations };
  if (path.startsWith("/api/dentist-assignments")) return { success: true, message: "OK", data: demoDentistAssignments };
  const txDetailMatch = path.match(/^\/api\/payments\/vnpay\/transactions\/(\d+)$/);
  if (txDetailMatch) {
    const id = Number(txDetailMatch[1]);
    const found = demoTransactions.find((t) => t.id === id) || demoTransactions[0];
    return { success: true, message: "OK", data: found };
  }
  if (path.startsWith("/api/payments/vnpay/transactions")) return { success: true, message: "OK", data: demoTransactions };
  if (path.startsWith("/api/dentists")) return { success: true, message: "OK", data: demoDentists };
  if (path === "/api/users/me") return { success: true, message: "OK", data: demoUsers[0] };
  if (path === "/api/users/customers") return { success: true, message: "OK", data: demoUsers.filter((u) => u.role === "ROLE_CUSTOMER") };
  if (path.startsWith("/api/users")) return { success: true, message: "OK", data: demoUsers };
  if (path.startsWith("/api/drugs")) return { success: true, message: "OK", data: demoDrugs };
  if (path.startsWith("/api/discounts")) return { success: true, message: "OK", data: demoDiscounts };
  if (path.startsWith("/api/suppliers")) return { success: true, message: "OK", data: demoSuppliers };
  const sampleMatch = path.match(/^\/api\/prescription-samples\/(\d+)$/);
  if (sampleMatch) {
    const id = Number(sampleMatch[1]);
    const found = demoPrescriptionSamples.find((s) => s.id === id) || demoPrescriptionSamples[0];
    return { success: true, message: "OK", data: found };
  }
  if (path.startsWith("/api/prescription-samples")) return { success: true, message: "OK", data: demoPrescriptionSamples };
  const presMatch = path.match(/^\/api\/prescriptions\/(\d+)$/);
  if (presMatch) {
    const id = Number(presMatch[1]);
    const found = demoPrescriptions.find((p) => Number(p.id) === id) || demoPrescriptions[0];
    return { success: true, message: "OK", data: found };
  }
  if (path.startsWith("/api/prescriptions")) return { success: true, message: "OK", data: demoPrescriptions };
  if (path.startsWith("/api/roles")) return { success: true, message: "OK", data: [{ id: 1, name: "ROLE_ADMIN" }, { id: 2, name: "ROLE_DENTIST" }, { id: 3, name: "ROLE_RECEPTIONIST" }] };

  return { success: true, message: "Demo mode: sample data", data: [] };
}

export function handleDemoMutation(method: string, rawUrl?: string, payload?: unknown): unknown {
  const path = (rawUrl || "").split("?")[0].toLowerCase();
  const body = (typeof payload === "string" ? (() => { try { return JSON.parse(payload); } catch { return {}; } })() : payload) as Record<string, unknown> | undefined;

  if (path === "/api/services" && method === "post") {
    const nextId = demoServices.reduce((m, s) => Math.max(m, s.id), 0) + 1;
    const created = {
      id: nextId,
      name: String(body?.name || "Dịch vụ mới"),
      price: Number(body?.price || 0),
      description: String(body?.description || ""),
      durationMinutes: Number(body?.durationMinutes || 30),
    };
    demoServices.unshift(created);
    return { success: true, message: "Đã thêm dịch vụ (Demo)", data: created };
  }

  if (path.startsWith("/api/services/") && (method === "put" || method === "patch")) {
    const id = Number(path.split("/").pop());
    const idx = demoServices.findIndex((s) => s.id === id);
    if (idx !== -1) {
      demoServices[idx] = {
        ...demoServices[idx],
        name: body?.name !== undefined ? String(body.name) : demoServices[idx].name,
        price: body?.price !== undefined ? Number(body.price) : demoServices[idx].price,
        description: body?.description !== undefined ? String(body.description) : demoServices[idx].description,
        durationMinutes: body?.durationMinutes !== undefined ? Number(body.durationMinutes) : demoServices[idx].durationMinutes,
      };
      return { success: true, message: "Đã cập nhật dịch vụ (Demo)", data: demoServices[idx] };
    }
  }

  if (path.startsWith("/api/services/") && method === "delete") {
    const id = Number(path.split("/").pop());
    const idx = demoServices.findIndex((s) => s.id === id);
    if (idx !== -1) demoServices.splice(idx, 1);
    return { success: true, message: "Đã xóa dịch vụ (Demo)", data: null };
  }

  if ((path === "/api/appointments" || path === "/api/consultations") && method === "post") {
    const nextId = demoAppointments.reduce((m, a) => Math.max(m, a.id), 100) + 1;
    const dentist = demoDentists.find((d) => d.id === Number(body?.dentistId)) || demoDentists[0];
    const service = demoServices.find((s) => s.id === Number(body?.serviceId)) || demoServices[0];
    const startIso = String(body?.scheduledTime || `${todayYmd}T10:00:00`);
    const dur = Number(body?.durationMinutes || service.durationMinutes || 30);
    const endDate = new Date(new Date(startIso).getTime() + dur * 60000);
    const pad = (n: number) => String(n).padStart(2, "0");
    const endIso = !Number.isNaN(endDate.getTime())
      ? `${endDate.getFullYear()}-${pad(endDate.getMonth() + 1)}-${pad(endDate.getDate())}T${pad(endDate.getHours())}:${pad(endDate.getMinutes())}:00`
      : startIso;
    const branch = demoBranches.find((b) => b.id === Number(body?.branchId)) || demoBranches[0];
    const created = {
      id: nextId,
      label: String(body?.label || "Mới"),
      customerId: Number(body?.customerId || 0),
      customerName: String(body?.customerName || body?.fullName || "Khách hàng mới"),
      customerPhone: String(body?.customerPhone || body?.phone || ""),
      customerEmail: String(body?.customerEmail || body?.email || ""),
      dentistId: dentist.id,
      dentistName: dentist.name,
      assistantName: String(body?.assistantName || ""),
      branchId: branch.id,
      branchName: branch.name,
      serviceId: service.id,
      serviceName: service.name,
      scheduledTime: startIso,
      endTime: endIso,
      durationMinutes: dur,
      status: "CONFIRMED",
      price: service.price,
      servicePrice: service.price,
      serviceTotalPrice: service.price,
      notes: String(body?.notes || ""),
    };
    demoAppointments.unshift(created);
    return { success: true, message: "Đã tạo lịch hẹn (Demo)", data: created };
  }

  if (path.startsWith("/api/appointments/") && (method === "patch" || method === "put")) {
    const id = Number(path.split("/").pop());
    const idx = demoAppointments.findIndex((a) => a.id === id);
    if (idx !== -1) {
      const dentist = body?.dentistId ? demoDentists.find((d) => d.id === Number(body.dentistId)) : undefined;
      const service = body?.serviceId ? demoServices.find((s) => s.id === Number(body.serviceId)) : undefined;
      const branch = body?.branchId ? demoBranches.find((b) => b.id === Number(body.branchId)) : undefined;
      demoAppointments[idx] = {
        ...demoAppointments[idx],
        ...(dentist ? { dentistId: dentist.id, dentistName: dentist.name } : {}),
        ...(service ? { serviceId: service.id, serviceName: service.name, price: service.price } : {}),
        ...(branch ? { branchName: branch.name } : {}),
        ...(body?.scheduledTime ? { scheduledTime: String(body.scheduledTime) } : {}),
        ...(body?.estimatedMinutes !== undefined ? { durationMinutes: Number(body.estimatedMinutes) } : {}),
        ...(body?.status ? { status: String(body.status) } : {}),
      };
      return { success: true, message: "Đã cập nhật lịch hẹn (Demo)", data: demoAppointments[idx] };
    }
  }

  if (path.startsWith("/api/appointments/") && method === "delete") {
    const id = Number(path.split("/").pop());
    const idx = demoAppointments.findIndex((a) => a.id === id);
    if (idx !== -1) demoAppointments[idx].status = "CANCELLED";
    return { success: true, message: "Đã hủy lịch hẹn (Demo)", data: null };
  }

  if ((path === "/api/users" || path === "/api/auth/register") && method === "post") {
    const nextId = demoUsers.reduce((m, u) => Math.max(m, u.id), 0) + 1;
    const phoneStr = String(body?.phone || "");
    const created = {
      id: nextId,
      username: String(body?.username || `khach_${nextId}`),
      fullName: String(body?.fullName || body?.username || "Khách hàng mới"),
      email: String(body?.email || ""),
      phone: phoneStr,
      role: "ROLE_CUSTOMER",
      enabled: true,
      createdAt: new Date().toISOString(),
      profile: {
        phone: phoneStr,
        address: String(body?.address || ""),
        branchId: Number(body?.branchId || 1),
      },
    };
    demoUsers.unshift(created);
    return { success: true, message: "Đã tạo khách hàng (Demo)", data: created };
  }

  if (path.startsWith("/api/users/") && (method === "put" || method === "patch")) {
    const id = Number(path.split("/").pop());
    const idx = demoUsers.findIndex((u) => u.id === id);
    if (idx !== -1) {
      demoUsers[idx] = {
        ...demoUsers[idx],
        ...(body?.fullName !== undefined ? { fullName: String(body.fullName) } : {}),
        ...(body?.email !== undefined ? { email: String(body.email) } : {}),
        ...(body?.phone !== undefined ? { phone: String(body.phone), profile: { ...demoUsers[idx].profile, phone: String(body.phone) } } : {}),
      };
      return { success: true, message: "Đã cập nhật khách hàng (Demo)", data: demoUsers[idx] };
    }
  }

  if (path.startsWith("/api/users/") && method === "delete") {
    const id = Number(path.split("/").pop());
    const idx = demoUsers.findIndex((u) => u.id === id);
    if (idx !== -1) demoUsers.splice(idx, 1);
    return { success: true, message: "Đã xóa khách hàng (Demo)", data: null };
  }

  // Prescription samples CRUD
  if (path === "/api/prescription-samples" && method === "post") {
    const nextId = demoPrescriptionSamples.reduce((m, s) => Math.max(m, s.id), 0) + 1;
    const created = {
      id: nextId,
      name: String(body?.name || "Mẫu mới"),
      description: String(body?.description || ""),
      status: String(body?.status || "DRAFT"),
      drugIds: Array.isArray(body?.drugIds) ? (body.drugIds as number[]) : [],
      lines: Array.isArray(body?.lines) ? (body.lines as Array<{ drugId: number; quantity: number }>) : [],
      totalAmount: Number(body?.totalAmount || 0),
    };
    demoPrescriptionSamples.unshift(created);
    return { success: true, message: "Đã tạo mẫu đơn thuốc (Demo)", data: created };
  }
  if (path.startsWith("/api/prescription-samples/") && (method === "put" || method === "patch")) {
    const id = Number(path.split("/").pop());
    const idx = demoPrescriptionSamples.findIndex((s) => s.id === id);
    if (idx !== -1) {
      demoPrescriptionSamples[idx] = { ...demoPrescriptionSamples[idx], ...(body as Record<string, unknown>) };
      return { success: true, message: "Đã cập nhật mẫu (Demo)", data: demoPrescriptionSamples[idx] };
    }
  }
  if (path.startsWith("/api/prescription-samples/") && method === "delete") {
    const id = Number(path.split("/").pop());
    const idx = demoPrescriptionSamples.findIndex((s) => s.id === id);
    if (idx !== -1) demoPrescriptionSamples.splice(idx, 1);
    return { success: true, message: "Đã xóa mẫu (Demo)", data: null };
  }

  // Prescriptions CRUD
  if (path === "/api/prescriptions" && method === "post") {
    const nextId = demoPrescriptions.reduce((m, p) => Math.max(m, Number(p.id) || 0), 0) + 1;
    const rawDrugs = Array.isArray(body?.drugs) ? (body.drugs as Array<Record<string, unknown>>) : [];
    const enrichedDrugs = rawDrugs.map((d, i) => {
      const cat = demoDrugs.find((x) => x.id === Number(d.drugId));
      const qty = Number(d.quantity || 1);
      const unit = Number(d.drugPrice ?? cat?.price ?? 0);
      return {
        id: i + 1,
        drugId: Number(d.drugId),
        drugName: String(d.drugName || cat?.name || ""),
        quantity: qty,
        drugPrice: unit,
        lineTotal: unit * qty,
        priceUnit: String(d.priceUnit || cat?.priceUnit || "đ"),
        note: String(d.note || ""),
      };
    });
    const created = {
      id: nextId,
      appointmentId: Number(body?.appointmentId || 0),
      patientId: Number(body?.patientId || 0),
      patientName: String(body?.patientName || "Khách hàng"),
      doctorId: Number(body?.doctorId || 0),
      doctorName: String(body?.doctorName || "Bác sĩ"),
      content: String(body?.content || ""),
      note: String(body?.note || ""),
      drugs: enrichedDrugs,
      totalAmount: Number(body?.totalAmount || 0),
      discountAmount: Number(body?.discountAmount || 0),
      discountPercent: body?.discountPercent != null ? Number(body.discountPercent) : 0,
      discountCode: body?.discountCode ? String(body.discountCode) : undefined,
      finalAmount: Number(body?.finalAmount ?? body?.totalAmount ?? 0),
      createdAt: new Date().toISOString(),
    };
    demoPrescriptions.unshift(created);
    return { success: true, message: "Đã tạo đơn thuốc (Demo)", data: created };
  }
  if (path.startsWith("/api/prescriptions/") && (method === "put" || method === "patch")) {
    const id = Number(path.split("/").pop());
    const idx = demoPrescriptions.findIndex((p) => Number(p.id) === id);
    if (idx !== -1) {
      demoPrescriptions[idx] = { ...demoPrescriptions[idx], ...(body as Record<string, unknown>) };
      return { success: true, message: "Đã cập nhật đơn thuốc (Demo)", data: demoPrescriptions[idx] };
    }
  }
  if (path.startsWith("/api/prescriptions/") && method === "delete") {
    const id = Number(path.split("/").pop());
    const idx = demoPrescriptions.findIndex((p) => Number(p.id) === id);
    if (idx !== -1) demoPrescriptions.splice(idx, 1);
    return { success: true, message: "Đã xóa đơn thuốc (Demo)", data: null };
  }

  // Drugs CRUD
  if (path === "/api/drugs" && method === "post") {
    const nextId = demoDrugs.reduce((m, d) => Math.max(m, d.id), 0) + 1;
    const created = {
      id: nextId,
      name: String(body?.name || "Thuốc mới"),
      tag: String(body?.tag || ""),
      description: String(body?.description || ""),
      quantity: Number(body?.quantity || 0),
      status: String(body?.status || "in_stock"),
      price: Number(body?.price || 0),
      priceUnit: String(body?.priceUnit || "Viên"),
      importedAt: String(body?.importedAt || todayYmd),
      expiryDate: String(body?.expiryDate || "2028-12-31"),
    };
    demoDrugs.unshift(created);
    return { success: true, message: "Đã thêm thuốc (Demo)", data: created };
  }
  if (path.startsWith("/api/drugs/") && (method === "put" || method === "patch")) {
    const id = Number(path.split("/").pop());
    const idx = demoDrugs.findIndex((d) => d.id === id);
    if (idx !== -1) {
      demoDrugs[idx] = { ...demoDrugs[idx], ...(body as Record<string, unknown>) };
      return { success: true, message: "Đã cập nhật thuốc (Demo)", data: demoDrugs[idx] };
    }
  }
  if (path.startsWith("/api/drugs/") && method === "delete") {
    const id = Number(path.split("/").pop());
    const idx = demoDrugs.findIndex((d) => d.id === id);
    if (idx !== -1) demoDrugs.splice(idx, 1);
    return { success: true, message: "Đã xóa thuốc (Demo)", data: null };
  }

  // Discounts CRUD
  if (path === "/api/discounts" && method === "post") {
    const nextId = demoDiscounts.reduce((m, d) => Math.max(m, d.id), 0) + 1;
    const created = {
      id: nextId,
      name: String(body?.name || "Mã giảm giá mới"),
      code: String(body?.code || `CODE${nextId}`),
      percent: body?.percent != null ? Number(body.percent) : undefined,
      amount: body?.amount != null ? Number(body.amount) : undefined,
      status: String(body?.status || "ACTIVE"),
      expiresAt: String(body?.expiresAt || "2027-12-31T23:59:59"),
    };
    demoDiscounts.unshift(created as (typeof demoDiscounts)[number]);
    return { success: true, message: "Đã tạo mã giảm giá (Demo)", data: created };
  }
  if (path.startsWith("/api/discounts/") && (method === "put" || method === "patch")) {
    const id = Number(path.split("/").pop());
    const idx = demoDiscounts.findIndex((d) => d.id === id);
    if (idx !== -1) {
      demoDiscounts[idx] = { ...demoDiscounts[idx], ...(body as Record<string, unknown>) } as (typeof demoDiscounts)[number];
      return { success: true, message: "Đã cập nhật mã giảm giá (Demo)", data: demoDiscounts[idx] };
    }
  }
  if (path.startsWith("/api/discounts/") && method === "delete") {
    const id = Number(path.split("/").pop());
    const idx = demoDiscounts.findIndex((d) => d.id === id);
    if (idx !== -1) demoDiscounts.splice(idx, 1);
    return { success: true, message: "Đã xóa mã giảm giá (Demo)", data: null };
  }

  // Branches CRUD
  if (path === "/api/branches" && method === "post") {
    const nextId = demoBranches.reduce((m, b) => Math.max(m, b.id), 0) + 1;
    const created = {
      id: nextId,
      code: String(body?.code || `CN-${nextId}`),
      name: String(body?.name || "Chi nhánh mới"),
      address: String(body?.address || ""),
      phone: String(body?.phone || ""),
      description: String(body?.description || ""),
      status: String(body?.status || "ACTIVE"),
    };
    demoBranches.unshift(created);
    return { success: true, message: "Đã tạo chi nhánh (Demo)", data: created };
  }
  if (path.startsWith("/api/branches/") && (method === "put" || method === "patch")) {
    const parts = path.split("/");
    const id = Number(parts[3]);
    const idx = demoBranches.findIndex((b) => b.id === id);
    if (idx !== -1) {
      demoBranches[idx] = { ...demoBranches[idx], ...(body as Record<string, unknown>) };
      return { success: true, message: "Đã cập nhật chi nhánh (Demo)", data: demoBranches[idx] };
    }
  }
  if (path.startsWith("/api/branches/") && method === "delete") {
    const id = Number(path.split("/").pop());
    const idx = demoBranches.findIndex((b) => b.id === id);
    if (idx !== -1) demoBranches.splice(idx, 1);
    return { success: true, message: "Đã xóa chi nhánh (Demo)", data: null };
  }

  // Suppliers CRUD
  if (path === "/api/suppliers" && method === "post") {
    const nextId = demoSuppliers.reduce((m, s) => Math.max(m, s.id), 0) + 1;
    const created = {
      id: nextId,
      code: String(body?.code || `NCC-${nextId}`),
      name: String(body?.name || "Nhà cung cấp mới"),
      representative: String(body?.representative || ""),
      phone: String(body?.phone || ""),
      email: String(body?.email || ""),
      address: String(body?.address || ""),
    };
    demoSuppliers.unshift(created);
    return { success: true, message: "Đã tạo nhà cung cấp (Demo)", data: created };
  }
  if (path.startsWith("/api/suppliers/") && (method === "put" || method === "patch")) {
    const id = Number(path.split("/").pop());
    const idx = demoSuppliers.findIndex((s) => s.id === id);
    if (idx !== -1) {
      demoSuppliers[idx] = { ...demoSuppliers[idx], ...(body as Record<string, unknown>) };
      return { success: true, message: "Đã cập nhật nhà cung cấp (Demo)", data: demoSuppliers[idx] };
    }
  }
  if (path.startsWith("/api/suppliers/") && method === "delete") {
    const id = Number(path.split("/").pop());
    const idx = demoSuppliers.findIndex((s) => s.id === id);
    if (idx !== -1) demoSuppliers.splice(idx, 1);
    return { success: true, message: "Đã xóa nhà cung cấp (Demo)", data: null };
  }

  // Dentists CRUD
  if (path === "/api/dentists" && method === "post") {
    const nextId = demoDentists.reduce((m, d) => Math.max(m, d.id), 0) + 1;
    const created = {
      id: nextId,
      userId: Number(body?.userId || 0),
      name: String(body?.name || "Nhân viên mới"),
      email: String(body?.email || ""),
      phone: String(body?.phone || ""),
      specialization: String(body?.specialization || "Nha khoa tổng quát"),
      departmentId: Number(body?.departmentId || 1),
      departmentName: "Khoa Tổng Quát",
      branchIds: Array.isArray(body?.branchIds) ? (body.branchIds as number[]) : [1],
      branchNames: ["Chi nhánh Quận 1"],
      active: body?.active !== undefined ? Boolean(body.active) : true,
    };
    demoDentists.unshift(created as (typeof demoDentists)[number]);
    return { success: true, message: "Đã thêm nhân viên (Demo)", data: created };
  }
  if (path.startsWith("/api/dentists/") && (method === "put" || method === "patch")) {
    const parts = path.split("/");
    const id = Number(parts[3]);
    const idx = demoDentists.findIndex((d) => d.id === id);
    if (idx !== -1) {
      const nextBranchIds = Array.isArray(body?.branchIds) ? (body.branchIds as number[]) : demoDentists[idx].branchIds;
      const nextBranchNames = nextBranchIds.map((bid) => demoBranches.find((b) => b.id === bid)?.name || `Chi nhánh ${bid}`);
      demoDentists[idx] = {
        ...demoDentists[idx],
        ...(body as Record<string, unknown>),
        branchIds: nextBranchIds,
        branchNames: nextBranchNames,
      };
      return { success: true, message: "Đã cập nhật nhân viên (Demo)", data: demoDentists[idx] };
    }
  }
  if (path.startsWith("/api/dentists/") && method === "delete") {
    const id = Number(path.split("/").pop());
    const idx = demoDentists.findIndex((d) => d.id === id);
    if (idx !== -1) demoDentists.splice(idx, 1);
    return { success: true, message: "Đã xóa nhân viên (Demo)", data: null };
  }

  // Dentist Assignments CRUD
  if (path === "/api/dentist-assignments" && method === "post") {
    const nextId = demoDentistAssignments.reduce((m, a) => Math.max(m, a.id), 0) + 1;
    const dent = demoDentists.find((d) => d.id === Number(body?.dentistId));
    const created = {
      id: nextId,
      dentistId: Number(body?.dentistId || 0),
      dentistName: dent?.name || "",
      serviceId: body?.serviceId ? Number(body.serviceId) : null,
      branchId: body?.branchId ? Number(body.branchId) : null,
      scheduleJson: body?.scheduleJson ? String(body.scheduleJson) : null,
      weekStart: body?.weekStart ? String(body.weekStart) : todayYmd,
      createdAt: new Date().toISOString(),
    };
    demoDentistAssignments.unshift(created as unknown as (typeof demoDentistAssignments)[number]);
    return { success: true, message: "Đã tạo phân công (Demo)", data: created };
  }
  if (path.startsWith("/api/dentist-assignments/") && (method === "put" || method === "patch")) {
    const id = Number(path.split("/").pop());
    const idx = demoDentistAssignments.findIndex((a) => a.id === id);
    if (idx !== -1) {
      demoDentistAssignments[idx] = { ...demoDentistAssignments[idx], ...(body as Record<string, unknown>) };
      return { success: true, message: "Đã cập nhật phân công (Demo)", data: demoDentistAssignments[idx] };
    }
  }
  if (path.startsWith("/api/dentist-assignments/") && method === "delete") {
    const id = Number(path.split("/").pop());
    const idx = demoDentistAssignments.findIndex((a) => a.id === id);
    if (idx !== -1) demoDentistAssignments.splice(idx, 1);
    return { success: true, message: "Đã xóa phân công (Demo)", data: null };
  }

  // Payments (Cash / VNPay)
  if ((path === "/api/payments/cash" || path === "/api/payments/vnpay/create") && method === "post") {
    const nextId = demoTransactions.reduce((m, t) => Math.max(m, t.id), 0) + 1;
    const apptId = body?.appointmentId ? Number(body.appointmentId) : undefined;
    const presId = body?.prescriptionId ? Number(body.prescriptionId) : undefined;
    const appt = apptId ? demoAppointments.find((a) => a.id === apptId) : undefined;
    if (appt) appt.status = "COMPLETE";
    const created = {
      id: nextId,
      amount: Number(body?.amount || 0),
      status: "SUCCESS",
      paymentMethod: path.includes("cash") ? "CASH" : "VNPAY",
      transactionTime: new Date().toISOString(),
      appointmentId: apptId,
      prescriptionId: presId,
      appointment: appt as (typeof demoAppointments)[number],
    };
    demoTransactions.unshift(created as (typeof demoTransactions)[number]);
    return { success: true, message: "Thanh toán thành công (Demo)", data: created };
  }

  // Dental Info CRUD
  if (path === "/api/dental-info" && method === "post") {
    const nextId = demoDentalInfo.reduce((m, d) => Math.max(m, d.id), 0) + 1;
    const created = {
      id: nextId,
      name: String(body?.name || "Phòng khám mới"),
      code: String(body?.code || `PK-${nextId}`),
      address: String(body?.address || ""),
      description: String(body?.description || ""),
      active: body?.active !== undefined ? Boolean(body.active) : true,
    };
    demoDentalInfo.unshift(created);
    return { success: true, message: "Đã thêm phòng khám (Demo)", data: created };
  }
  if (path.startsWith("/api/dental-info/") && (method === "put" || method === "patch")) {
    const id = Number(path.split("/").pop());
    const idx = demoDentalInfo.findIndex((d) => d.id === id);
    if (idx !== -1) {
      demoDentalInfo[idx] = { ...demoDentalInfo[idx], ...(body as Record<string, unknown>) };
      return { success: true, message: "Đã cập nhật phòng khám (Demo)", data: demoDentalInfo[idx] };
    }
  }
  if (path.startsWith("/api/dental-info/") && method === "delete") {
    const id = Number(path.split("/").pop());
    const idx = demoDentalInfo.findIndex((d) => d.id === id);
    if (idx !== -1) demoDentalInfo.splice(idx, 1);
    return { success: true, message: "Đã xóa phòng khám (Demo)", data: null };
  }

  return { success: true, message: "Demo mode: thao tác thành công", data: body ?? null };
}
