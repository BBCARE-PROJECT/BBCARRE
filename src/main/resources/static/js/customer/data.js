function fixVietnameseEncoding(str) {
  if (!str) return '';
  let s = String(str);
  try {
    if (/[\u00C0-\u00FF]/.test(s) && (s.includes('Ãƒ') || s.includes('Ã¡Â»') || s.includes('Ã„') || s.includes('Ã¡Âº') || s.includes('Ã„â€˜') || s.includes('Nguyá»…n') || s.includes('NguyÃ¡Â»'))) {
      const decoded = decodeURIComponent(escape(s));
      if (decoded && !decoded.includes('')) s = decoded;
    }
  } catch (e) { }
  return s
    .replace(/ĐD\.\s*Nguy\?n\s*Th\?\s*Ánh\s*H\?ng/gi, 'ĐD. Nguyễn Thị Ánh Hồng')
    .replace(/Nguy\?n\s*Th\?\s*Ánh\s*H\?ng/gi, 'Nguyễn Thị Ánh Hồng')
    .replace(/Nguy\?n\s*Th\?/gi, 'Nguyễn Thị')
    .replace(/Nguy\?n\s*V\?n\s*An/gi, 'Nguyễn Văn An')
    .replace(/Nguy\?n/gi, 'Nguyễn')
    .replace(/Th\?/gi, 'Thị')
    .replace(/H\?ng/gi, 'Hồng')
    .replace(/V\?n/gi, 'Văn')
    .replace(/Đ\? N\?ng/gi, 'Đà Nẵng')
    .replace(/S\?p tr\?c/gi, 'Sắp trực')
    .replace(/ÐD/g, 'ĐD')
    .replace(/Nguy[Ã¡a]Â»[\.\s\?]*n/gi, 'Nguyễn')
    .replace(/Nguyá» n/gi, 'Nguyễn')
    .replace(/Nguyá»…n/gi, 'Nguyễn')
    .replace(/V[Ã„A]Æ’?n/gi, 'Văn')
    .replace(/VÄƒn/gi, 'Văn')
    .replace(/Ã„â€˜/gi, 'đ')
    .replace(/Ä‘/gi, 'đ')
    .replace(/Ä /gi, 'Đ')
    .replace(/ÃƒÂ¡/gi, 'á')
    .replace(/Ã¡/gi, 'á')
    .replace(/Ãƒ /gi, 'à')
    .replace(/Ã /gi, 'à')
    .replace(/ÃƒÂ£/gi, 'ã')
    .replace(/Ã£/gi, 'ã')
    .replace(/ÃƒÂ©/gi, 'é')
    .replace(/Ã©/gi, 'é')
    .replace(/ÃƒÂ¨/gi, 'è')
    .replace(/Ã¨/gi, 'è')
    .replace(/ÃƒÂ³/gi, 'ó')
    .replace(/Ã³/gi, 'ó')
    .replace(/ÃƒÂ²/gi, 'ò')
    .replace(/Ã²/gi, 'ò')
    .replace(/ÃƒÂº/gi, 'ú')
    .replace(/Ãº/gi, 'ú')
    .replace(/ÃƒÂ¹/gi, 'ù')
    .replace(/Ã¹/gi, 'ù')
    .replace(/ÃƒÂ½/gi, 'ý')
    .replace(/Ã½/gi, 'ý');
}
if (typeof window !== 'undefined') window.fixVietnameseEncoding = fixVietnameseEncoding;

// Tự động dọn dẹp các cache lịch hẹn và thông tin y tá lỗi thời trong localStorage
try {
  if (typeof localStorage !== 'undefined') {
    const nurseName = localStorage.getItem('bbcare_nurse_name');
    if (nurseName && (nurseName.includes('?') || nurseName.includes('H?ng') || nurseName.includes('ÐD') || nurseName.includes('Nguy?n'))) {
      localStorage.setItem('bbcare_nurse_name', 'ĐD. Nguyễn Thị Ánh Hồng');
    }
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && (key.startsWith('bbcare_appointments_') || key.startsWith('bbcare_current_days_'))) {
        const val = localStorage.getItem(key);
        if (val && (val.includes('ÐD') || val.includes('Nguy?n') || val.includes('H?ng') || val.includes('âš') || val.includes('Chờ điều phối'))) {
          const cleaned = val
            .replace(/ÐD\. Nguy\?n Th\? Ánh H\?ng/g, 'ĐD. Nguyễn Thị Ánh Hồng')
            .replace(/ĐD\. Nguy\?n Th\? Ánh H\?ng/g, 'ĐD. Nguyễn Thị Ánh Hồng')
            .replace(/Nguy\?n Th\? Ánh H\?ng/g, 'Nguyễn Thị Ánh Hồng')
            .replace(/ÐD/g, 'ĐD')
            .replace(/S\?p tr\?c/g, 'Sắp trực')
            .replace(/⚡ Chờ hệ thống điều phối/g, 'ĐD. Nguyễn Thị Ánh Hồng')
            .replace(/âš¡ Chá»  há»‡ thá»‘ng Ä‘iá» u phá»‘i/g, 'ĐD. Nguyễn Thị Ánh Hồng');
          localStorage.setItem(key, cleaned);
        }
      }
    }
  }
} catch (e) { }


function getApptStorageKey() {
  if (typeof localStorage === 'undefined') return 'bbcare_appointments_db_guest';
  const email = (localStorage.getItem('bbcare_user_email') || '').trim().toLowerCase();
  if (email) {
    return 'bbcare_appointments_db_' + email.replace(/[^a-z0-9]/g, '_');
  }
  const phone = (localStorage.getItem('bbcare_user_phone') || '').replace(/[^0-9]/g, '');
  if (phone) {
    return 'bbcare_appointments_db_' + phone;
  }
  return 'bbcare_appointments_db_guest';
}
if (typeof window !== 'undefined') window.getApptStorageKey = getApptStorageKey;
/* =========================================================
   1. DỮ LIỆU CƠ BẢN
========================================================= */
let isLoggedIn = (typeof localStorage !== 'undefined' && localStorage.getItem('bbcare_logged_in') === 'true');
let currentUser = isLoggedIn ? {
  name: (typeof localStorage !== 'undefined' ? (localStorage.getItem('bbcare_user_name') || localStorage.getItem('loggedUserName') || localStorage.getItem('bbcare_client_name')) : '') || '',
  phone: (typeof localStorage !== 'undefined' ? (localStorage.getItem('bbcare_user_phone') || localStorage.getItem('loggedUserPhone')) : '') || '',
  email: (typeof localStorage !== 'undefined' ? (localStorage.getItem('bbcare_user_email') || localStorage.getItem('loggedUserEmail')) : '') || '',
  address: (typeof localStorage !== 'undefined' ? (localStorage.getItem('bbcare_user_addr') || '') : '') || ''
} : null;

function isCustomerAuthenticated() {
  if (typeof localStorage === 'undefined') return false;
  return (localStorage.getItem('bbcare_logged_in') === 'true' || localStorage.getItem('bbcare_client_logged_in') === 'true');
}

function checkAuthBeforeAction(msg = 'Vui lòng đăng nhập tài khoản khách hàng để đặt ca y tá điều dưỡng!') {
  if (typeof B !== 'undefined' && (Number(B.step) >= 1 || B.officialScheduleConfirmed)) {
    return true;
  }
  if (!isCustomerAuthenticated()) {
    if (typeof showToast === 'function') {
      showToast(msg || 'Vui lòng đăng nhập tài khoản khách hàng để đặt ca y tá điều dưỡng!', 'warning');
    } else {
      alert(msg || 'Vui lòng đăng nhập tài khoản khách hàng để đặt ca y tá điều dưỡng!');
    }
    setTimeout(() => {
      window.location.href = '/login?redirect=booking';
    }, 250);
    return false;
  }
  return true;
}
if (typeof window !== 'undefined') {
  window.isCustomerAuthenticated = isCustomerAuthenticated;
  window.checkAuthBeforeAction = checkAuthBeforeAction;
}

const DEFAULT_SHIFTS_DATA = {
  CA_2H: { key: 'CA_2H', name: '07:00 – 09:00', timeRange: '07:00 – 09:00', price: 220000, unit: 'ca', period: 'MORNING', durationHours: 2 },
  CA_2H_2: { key: 'CA_2H_2', name: '09:30 – 11:30', timeRange: '09:30 – 11:30', price: 220000, unit: 'ca', period: 'MORNING', durationHours: 2 },
  CA_5H: { key: 'CA_5H', name: '07:00 – 12:00', timeRange: '07:00 – 12:00', price: 400000, unit: 'ca', period: 'MORNING', durationHours: 5 },
  CA_2H_3: { key: 'CA_2H_3', name: '13:00 – 15:00', timeRange: '13:00 – 15:00', price: 220000, unit: 'ca', period: 'AFTERNOON', durationHours: 2 },
  CA_2H_4: { key: 'CA_2H_4', name: '15:30 – 17:30', timeRange: '15:30 – 17:30', price: 220000, unit: 'ca', period: 'AFTERNOON', durationHours: 2 },
  CA_5H_2: { key: 'CA_5H_2', name: '13:00 – 18:00', timeRange: '13:00 – 18:00', price: 400000, unit: 'ca', period: 'AFTERNOON', durationHours: 5 },
  CA_TOI_1: { key: 'CA_TOI_1', name: '18:00 – 20:00', timeRange: '18:00 – 20:00', price: 250000, unit: 'ca', period: 'EVENING', durationHours: 2 },
  CA_TOI_2: { key: 'CA_TOI_2', name: '19:30 – 21:30', timeRange: '19:30 – 21:30', price: 250000, unit: 'ca', period: 'EVENING', durationHours: 2 },
  CA_5H_3: { key: 'CA_5H_3', name: '18:00 – 21:30', timeRange: '18:00 – 21:30', price: 420000, unit: 'ca', period: 'EVENING', durationHours: 3.5 },
  CA_DEM: { key: 'CA_DEM', name: '21:30 – 06:30', timeRange: '21:30 – 06:30', price: 850000, unit: 'ca', period: 'NIGHT', durationHours: 9 },
  CA_24H: { key: 'CA_24H', name: '07:00 – 07:00 (24h)', timeRange: '07:00 – 07:00 (24h)', price: 1500000, unit: 'ngày', is24hOnly: true, period: 'ALL_DAY', durationHours: 24 }
};
let SHIFTS_DATA = Object.assign({}, DEFAULT_SHIFTS_DATA);

function loadStoredShiftsData() {
  try {
    const raw = localStorage.getItem('bbcare_shifts_custom');
    if (raw) {
      const customShifts = JSON.parse(raw);
      if (customShifts && typeof customShifts === 'object') {
        Object.keys(customShifts).forEach(k => {
          if (customShifts[k]) {
            if (customShifts[k].timeRange) {
              customShifts[k].name = customShifts[k].timeRange;
            } else if (customShifts[k].name) {
              customShifts[k].name = customShifts[k].name
                .replace(/^(Ca\s+Sáng\s+sớm|Ca\s+Sáng\s+trễ|Nguyên\s+Buổi\s+Sáng|Ca\s+Chiều\s+sớm|Ca\s+Chiều\s+muộn|Nguyên\s+Buổi\s+Chiều|Ca\s+Tối\s+sớm|Ca\s+Tối\s+muộn|Nguyên\s+Buổi\s+Tối|Ca\s+Sáng|Ca\s+Chiều|Ca\s+Tối|Ca\s+Đêm)/gi, '')
                .replace(/\s*\(\d+h\)/gi, '')
                .trim();
            }
          }
        });
        Object.assign(SHIFTS_DATA, customShifts);
      }
    }
  } catch (_) { }
}
loadStoredShiftsData();
if (typeof window !== 'undefined') {
  window.DEFAULT_SHIFTS_DATA = DEFAULT_SHIFTS_DATA;
  window.SHIFTS_DATA = SHIFTS_DATA;
  window.loadStoredShiftsData = loadStoredShiftsData;
}
function resolveExactShiftDisplay(rawSlot, appt, day) {
  if (appt && appt.customStartTime && appt.customEndTime) {
    return appt.customStartTime + " – " + appt.customEndTime;
  }
  if (day && day.customStartTime && day.customEndTime) {
    return day.customStartTime + " – " + day.customEndTime;
  }

  const str = String(rawSlot || (day && day.slot) || (appt && (appt.timeRange || appt.time || appt.timeSlot || appt.duration)) || "").trim();
  if (!str) return "07:00 – 12:00";

  // Kiểm tra nếu là khóa trong SHIFTS_DATA
  if (typeof SHIFTS_DATA !== "undefined" && SHIFTS_DATA[str]) {
    const s = SHIFTS_DATA[str];
    return s.timeRange ? s.timeRange : s.name;
  }
  if (appt && appt.shiftKey && typeof SHIFTS_DATA !== "undefined" && SHIFTS_DATA[appt.shiftKey]) {
    const s = SHIFTS_DATA[appt.shiftKey];
    return s.timeRange ? s.timeRange : s.name;
  }

  // Kiểm tra nếu chuỗi đã chứa giờ HH:MM - HH:MM
  const matchHours = str.match(/(\d{1,2}:\d{2})\s*[-–—]\s*(\d{1,2}:\d{2})/);
  if (matchHours) {
    return matchHours[1] + " – " + matchHours[2];
  }

  const lower = str.toLowerCase();
  if (lower.includes("24h") || lower.includes("24/24") || lower.includes("trọn gói")) {
    return "07:00 – 07:00";
  }

  // Nếu chỉ lưu tên buổi (Ca Sáng, Ca Chiều...) thì quy đổi giờ chuẩn xác không kèm tên ca
  if (lower.includes("sáng") || lower.includes("sang")) {
    return "07:00 – 12:00";
  }
  if (lower.includes("chiều") || lower.includes("chieu")) {
    return "13:00 – 18:00";
  }
  if (lower.includes("tối") || lower.includes("toi")) {
    return "18:00 – 21:30";
  }
  if (lower.includes("đêm") || lower.includes("dem")) {
    return "21:30 – 06:30";
  }
  if (lower.includes("ngày") || lower.includes("ngay")) {
    return "07:00 – 19:00";
  }

  return str.replace(/\s*\([^)]*\)/g, "").trim() || str;
}
if (typeof window !== "undefined") {
  window.resolveExactShiftDisplay = resolveExactShiftDisplay;
}


const WZ_SKILLS = [
  { k: 'thay_bang', n: 'Thay băng & cắt chỉ', d: 'Rửa vết mổ, vết loét, cắt chỉ vô trùng', i: 'fa-bandage', basePrice: 220000, hourlyRate: 110000 },
  { k: 'truyen_dich', n: 'Tiêm & truyền dịch', d: 'Truyền nước, đạm, vitamin theo đơn bác sĩ', i: 'fa-syringe', basePrice: 260000, hourlyRate: 130000 },
  { k: 'cho_an_sonde', n: 'Cho ăn qua ống Sonde', d: 'Bơm thức ăn, rửa & vệ sinh ống sonde', i: 'fa-utensils', basePrice: 240000, hourlyRate: 120000 },
  { k: 'phuc_hoi', n: 'Phục hồi chức năng', d: 'Tập đi lại, vật lý trị liệu, xoa bóp cơ', i: 'fa-child-reaching', basePrice: 300000, hourlyRate: 150000 },
  { k: 'ho_tro_oxy', n: 'Theo dõi sinh hiệu & thở Oxy', d: 'Canh monitor, SpO2, huyết áp liên tục', i: 'fa-lungs', basePrice: 340000, hourlyRate: 170000, allows24h: true },
  { k: 'ho_ly_sinh_hoat', n: 'Hộ lý sinh hoạt', d: 'Tắm rửa, thay tã, dìu đi lại & cho ăn', i: 'fa-hands-holding-child', basePrice: 180000, hourlyRate: 90000, allows24h: true }
];

const WZ_PATIENT = [['WALK', '🚶 Tự đi lại được'], ['WHEELCHAIR', '🦽 Xe lăn / yếu sức'], ['BEDRIDDEN', '🛏️ Nằm liệt giường'], ['VENTILATOR', '🫁 Thở Oxy / có ống thông']];

const WZ_AGE_GROUPS = [
  { id: 'ELDER', name: 'Người cao tuổi (≥ 60 tuổi)', icon: 'fa-person-cane' },
  { id: 'ADULT', name: 'Người lớn (18 – 59 tuổi)', icon: 'fa-user' },
  { id: 'TEEN', name: 'Thanh thiếu niên (12 – 17 tuổi)', icon: 'fa-user-graduate' },
  { id: 'CHILD', name: 'Trẻ em (< 12 tuổi)', icon: 'fa-child' }
];

const WZ_PAYMENTS = [
  { id: 'VIETQR', name: 'VietQR / Chuyển khoản', desc: 'Quét mã QR mọi ứng dụng ngân hàng 24/7', icon: 'fa-qrcode', tag: 'Khuyên dùng' },
  { id: 'MOMO', name: 'Ví điện tử MoMo', desc: 'Thanh toán một chạm qua MoMo', icon: 'fa-wallet', tag: 'Nhanh chóng' },
  { id: 'CARD', name: 'Thẻ ATM / Visa / Master', desc: 'Liên kết tài khoản & cổng thanh toán', icon: 'fa-credit-card', tag: 'Bảo mật' },
  { id: 'COD', name: 'Tiền mặt sau ca', desc: 'Thanh toán trực tiếp cho Điều dưỡng', icon: 'fa-money-bill-1-wave', tag: 'Truyền thống' }
];

const NURSES_DATABASE = [
  {
    id: 'hong',
    code: 'DD08',
    name: 'ĐD. Nguyễn Thị Ánh Hồng', age: 32,
    email: 'anhhong.nurse@bbcare.vn',
    phone: '0905 678 899',
    spec: 'Hồi Sức Cấp Cứu & Chăm Sóc Người Cao Tuổi',
    exp: '8 năm kinh nghiệm',
    rating: 5.0,
    reviewsCount: 156,
    district: 'Liên Chiểu',
    station: 'Nguyễn Lương Bằng, Q. Liên Chiểu',
    lat: 16.0750,
    lng: 108.1450,
    avatar: '/images/nurses/nurse_hong.jpg',
    certs: 'Cử nhân Điều dưỡng ĐH Y Dược Đà Nẵng, Chứng chỉ Cấp cứu Ngoại viện',
    skills: 'Chăm sóc vết mổ khó, vận hành oxy/máy thở, truyền dịch y khoa, phục hồi sau tai biến',
    topReview: 'Cô Ánh Hồng rất tận tâm, nhẹ nhàng và chuyên nghiệp, gia đình hoàn toàn an tâm tin tưởng.',
    tag: 'Khuyên Dùng · Test Đặt Thành Công',
    isDesignatedTest: true
  },
  { id: 'minh', code: 'DD01', name: 'ĐD. Nguyễn Văn Minh', age: 35, email: 'minh@bbcare.vn', phone: '0905 111 222', spec: 'Chuyên Khoa Ngoại & Vết Thương Mổ', exp: '10 năm kinh nghiệm', rating: 4.9, reviewsCount: 128, district: 'Liên Chiểu', station: 'Hoàng Trung Thông, Q. Liên Chiểu', lat: 16.0680, lng: 108.1500, avatar: '/images/nurses/nurse_minh.jpg', certs: 'Cử nhân Điều dưỡng ĐH Y Dược', skills: 'Thạo cắt chỉ vết mổ, rửa vết thương, truyền dịch y khoa', topReview: '"Anh Minh làm rất mát tay, rửa vết thương không đau."' },
  { id: 'mai', code: 'DD02', name: 'ĐD. Trần Thị Mai', age: 29, email: 'mai@bbcare.vn', phone: '0905 222 333', spec: 'Chăm Sóc Hậu Phẫu & Người Già Liệt Giường', exp: '7 năm kinh nghiệm', rating: 5.0, reviewsCount: 95, district: 'Hải Châu', station: 'Bạch Đằng, Q. Hải Châu', lat: 16.0650, lng: 108.2250, avatar: '/images/nurses/nurse_mai.jpg', certs: 'Cử nhân Điều dưỡng Đa khoa', skills: 'Rửa vết thương, hậu phẫu, chăm sóc người già', topReview: '"Chị Mai làm rất nhẹ nhàng, chu đáo."' },
  { id: 'lan', code: 'DD03', name: 'ĐD. Trần Thị Lan', age: 30, email: 'lan@bbcare.vn', phone: '0905 333 444', spec: 'Nhi Khoa & Chăm Sóc Sơ Sinh Tại Nhà', exp: '8 năm kinh nghiệm', rating: 4.8, reviewsCount: 87, district: 'Hải Châu', station: 'Nguyễn Văn Linh, Q. Hải Châu', lat: 16.0600, lng: 108.2200, avatar: '/images/nurses/nurse_lan.jpg', certs: 'Chứng chỉ Nhi khoa nâng cao', skills: 'Cho ăn qua ống Sonde, truyền dịch, chăm sóc trẻ nhỏ', topReview: '"Chị Lan rất kiên nhẫn khi cho cụ ăn qua ống Sonde."' },
  { id: 'quan', code: 'DD04', name: 'BS. Lê Hoàng Quân', age: 38, email: 'quan@bbcare.vn', phone: '0905 444 555', spec: 'Phục Hồi Chức Năng & VLTL', exp: '15 năm kinh nghiệm', rating: 4.9, reviewsCount: 110, district: 'Thanh Khê', station: 'Điện Biên Phủ, Q. Thanh Khê', lat: 16.0630, lng: 108.1850, avatar: '/images/nurses/nurse_quan.jpg', certs: 'Bác sĩ Chuyên khoa PHCN', skills: 'Vật lý trị liệu, tập đi sau mổ, bấm huyệt', topReview: '"Bài tập của bác sĩ Quân giúp ông phục hồi tai biến rất nhanh."' },
  { id: 'ha', code: 'DD05', name: 'ĐD. Phạm Thanh Hà', age: 31, email: 'ha@bbcare.vn', phone: '0905 555 666', spec: 'Hồi Sức Cấp Cứu & Trực Đêm Oxy', exp: '7 năm kinh nghiệm', rating: 4.8, reviewsCount: 82, district: 'Sơn Trà', station: 'Võ Văn Kiệt, Q. Sơn Trà', lat: 16.0900, lng: 108.2400, avatar: '/images/nurses/nurse_ha.jpg', certs: 'Chứng chỉ BLS/ACLS', skills: 'Vận hành bình Oxy, máy thở, canh Monitor', topReview: '"Yên tâm khi giao ca đêm cho cô Hà."' },
  { id: 'thao', code: 'DD06', name: 'ĐD. Hoàng Thu Thảo', age: 28, email: 'thao@bbcare.vn', phone: '0905 666 777', spec: 'Chăm Sóc Người Già & Hộ Lý', exp: '6 năm kinh nghiệm', rating: 4.9, reviewsCount: 78, district: 'Ngũ Hành Sơn', station: 'Lê Văn Hiến, Q. Ngũ Hành Sơn', lat: 16.0150, lng: 108.2500, avatar: '/images/nurses/nurse_thao.jpg', certs: 'Cử nhân Điều dưỡng Đa khoa', skills: 'Chăm sóc người già suy nhược, xoa bóp, chế độ ăn kiêng', topReview: '"Cô Thảo rất chu đáo, chăm bà như người nhà."' },
  { id: 'bao', code: 'DD07', name: 'ĐD. Đặng Quốc Bảo', age: 33, email: 'bao@bbcare.vn', phone: '0905 777 888', spec: 'Điều Dưỡng Cấp Cứu Ban Đêm', exp: '9 năm kinh nghiệm', rating: 4.8, reviewsCount: 104, district: 'Cẩm Lệ', station: 'Cách Mạng Tháng 8, Q. Cẩm Lệ', lat: 16.0200, lng: 108.1900, avatar: '/images/nurses/nurse_bao.jpg', certs: 'Chứng chỉ Cấp cứu ngoại viện', skills: 'Theo dõi oxy, truyền dịch, xử lý sốt cao co giật', topReview: '"Anh Bảo trực đêm rất cẩn thận, túc trực liên tục."' }
];

function syncCustomerNursesWithCustomProfiles() {
  try {
    const raw = localStorage.getItem('bbcare_nurse_custom_profiles');
    if (!raw) return;
    const customMap = JSON.parse(raw);
    if (!customMap || typeof customMap !== 'object') return;
    
    // 1. Cập nhật thông tin cho 8 điều dưỡng mặc định
    NURSES_DATABASE.forEach(n => {
      const c = customMap[n.id];
      if (c) {
        if (c.name) n.name = c.name.startsWith('ĐD.') || c.name.startsWith('BS.') ? c.name : ('ĐD. ' + c.name);
        if (c.avatar) n.avatar = c.avatar;
        if (c.phone) n.phone = c.phone;
        if (c.email) n.email = c.email;
        if (c.district) n.district = c.district;
        if (c.expYears) n.exp = `${c.expYears} năm kinh nghiệm`;
        if (c.spec) n.spec = c.spec;
        if (c.skills) n.skills = c.skills;
      }
    });

    // 2. Thêm điều dưỡng mới ĐÃ CẬP NHẬT HỒ SƠ (profileCompleted === true)
    // Nếu chưa hoàn thiện hồ sơ (profileCompleted: false) thì KHÔNG hiện lên cho Khách hàng
    Object.keys(customMap).forEach(k => {
      const c = customMap[k];
      if (c && c.profileCompleted === true) {
        const exists = NURSES_DATABASE.some(n => n.id === k);
        if (!exists) {
          NURSES_DATABASE.push({
            id: k,
            code: c.code || ('DD-' + Math.floor(1000 + Math.random() * 9000)),
            name: (c.name && (c.name.startsWith('ĐD.') || c.name.startsWith('BS.'))) ? c.name : ('ĐD. ' + (c.name || k)),
            age: c.age || 30,
            email: c.email || (k + '@bbcare.vn'),
            phone: c.phone || '0905 xxx xxx',
            spec: c.spec || 'Chăm sóc y tế tại nhà',
            exp: `${c.expYears || 3} năm kinh nghiệm`,
            rating: 5.0,
            reviewsCount: 1,
            district: c.district || 'Hải Châu',
            station: c.address || 'Đà Nẵng',
            avatar: c.avatar || '/images/nurses/nurse_hong.jpg',
            certs: c.certs || 'Cử nhân Điều dưỡng Đa khoa',
            skills: c.skills || 'Chăm sóc y tế tại nhà, theo dõi sinh hiệu',
            topReview: '"Điều dưỡng nhiệt tình, chu đáo."',
            tag: 'Điều dưỡng mới'
          });
        }
      }
    });
  } catch (e) { }
}
syncCustomerNursesWithCustomProfiles();
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key === 'bbcare_nurse_custom_profiles' || e.key === 'bbcare_nurse_profile_sync_trigger') {
      syncCustomerNursesWithCustomProfiles();
    }
  });
}

let PRODUCTS = [
  // =========================================================
  // 1. THIẾT BỊ HỖ TRỢ THỞ & HÔ HẤP
  // =========================================================
  {
    id: 'p_oxy_machine',
    cat: 'hohap',
    title: 'Máy Tạo Oxy (5L / 10L)',
    full: 'Máy Tạo Oxy Y Tế Chuyên Dụng (5L / 10L Gia Đình)',
    desc: 'Tự lọc oxy tinh khiết từ không khí, cắm điện dùng liên tục 24/7 mà không lo hết khí như bình nén truyền thống.',
    tag: 'Thiết bị Hô hấp & Thở',
    hasDualAction: true,
    rentPrice: 350000,
    rentText: '350.000 VNĐ / ngày',
    buyPrice: 12500000,
    buyText: '12.500.000 VNĐ',
    price: 350000,
    priceText: '350.000 VNĐ / ngày',
    img: '/uploads/may_tho.png',
    detailContent: `<h4>Đặc Điểm & Thông Số Kỹ Thuật:</h4>
<ul>
  <li><strong>Lưu lượng oxy:</strong> Điều chỉnh từ 1.0 đến 5.0 Lít/phút (chuẩn y tế), đạt đến 10L/phút cho các bệnh nhân suy hô hấp nặng.</li>
  <li><strong>Nồng độ oxy đầu ra:</strong> Tinh khiết 93% ± 3% theo tiêu chuẩn y tế quốc tế ISO 13485 và Bộ Y Tế.</li>
  <li><strong>Công nghệ lọc:</strong> Màng lọc phân tử Lithium Pháp (Zeolite Molecular Sieve) tự động hấp thụ Nitơ và làm giàu Oxy liên tục.</li>
  <li><strong>Độ ồn vận hành:</strong> Dưới 43dB – siêu êm, vận hành ổn định 24/24 không gây ảnh hưởng giấc ngủ bệnh nhân.</li>
  <li><strong>Cảnh báo an toàn:</strong> Cảnh báo bằng âm thanh và đèn LED khi mất nguồn, áp suất thấp hoặc nồng độ oxy dưới 82%.</li>
</ul>
<h4>Hướng Dẫn Vận Hành & Lưu Ý Y Khoa:</h4>
<ul>
  <li>Đặt máy tại vị trí thông thoáng, khô ráo, cách tường và các vật cản tối thiểu 30cm.</li>
  <li>Đổ nước cất hoặc nước tinh khiết vào cốc làm ẩm ở mức giữa vạch Min và Max trước khi khởi động.</li>
  <li>Bật công tắc nguồn, xoay núm điều chỉnh lưu lượng theo đúng chỉ định của bác sĩ (thông thường 2.0 – 3.0 L/phút).</li>
  <li>Vệ sinh màng lọc bụi thô mỗi tuần 1 lần; thay nước cốc làm ẩm hàng ngày.</li>
</ul>
<h4>Chính Sách Giao Hàng & Bảo Hành BBCare:</h4>
<ul>
  <li>Miễn phí giao hàng, lắp đặt tận giường và hướng dẫn người nhà sử dụng trong 30 phút tại Đà Nẵng.</li>
  <li>Tiệt trùng vô khuẩn 100% bằng tia UV và cồn y tế trước khi giao. Tặng kèm bộ dây thở Cannula mới 100% nguyên seal.</li>
  <li>Hỗ trợ kỹ thuật 24/7. Cam kết 1 đổi 1 trong vòng 1 giờ nếu phát sinh trục trặc kỹ thuật.</li>
</ul>`
  },
  {
    id: 'p_cpap_bipap',
    cat: 'hohap',
    title: 'Bình OXI Y Tế 40L',
    full: 'Bình OXI Y Tế 40L (Kèm Đồng Hồ & Dây Thở)',
    desc: 'Bình oxy y tế tinh khiết 99.5%, có van điều áp và mặt nạ thở tại nhà.',
    tag: 'Thiết bị Hô hấp & Thở',
    hasDualAction: true,
    rentPrice: 400000,
    rentText: '400.000 VNĐ / ngày',
    buyPrice: 18000000,
    buyText: '18.000.000 VNĐ',
    price: 400000,
    priceText: '400.000 VNĐ / ngày',
    img: '/uploads/Screenshot_2026-10-14_090043_1791943286228.png',
    detailContent: `<h4>Đặc Điểm & Thông Số Kỹ Thuật:</h4>
<ul>
  <li><strong>Dung tích vỏ bình:</strong> 40 Lít (chứa tương đương 6.000 Lít khí oxy nén áp suất chuẩn).</li>
  <li><strong>Áp suất nạp:</strong> 150 Bar | Áp suất thử nghiệm an toàn: 250 Bar.</li>
  <li><strong>Độ tinh khiết:</strong> Khí Oxy y tế chuyên dùng điều trị đạt chuẩn Dược điển 99.5%.</li>
  <li><strong>Phụ kiện trọn gói:</strong> Đồng hồ giảm áp mạ crom y tế, cột đo lưu lượng 0 - 15 L/phút, cốc tạo ẩm và mặt nạ thở / dây canun.</li>
  <li><strong>Chứng nhận an toàn:</strong> Đầy đủ tem kiểm định an toàn áp lực còn thời hạn từ Trung tâm Kiểm định Y tế.</li>
</ul>
<h4>Quy Tắc An Toàn & Hướng Dẫn Sử Dụng:</h4>
<ul>
  <li>Đặt bình thẳng đứng tại góc phòng kiên cố, có giá đỡ hoặc chằng buộc chắc chắn chống đổ ngã.</li>
  <li>Tránh xa nguồn nhiệt, tia lửa, tàn thuốc lá và các vật dụng dầu mỡ bôi trơn tối thiểu 5m.</li>
  <li>Mở van chính từ từ theo ngược chiều kim đồng hồ, sau đó điều chỉnh lưu lượng kế theo y lệnh.</li>
</ul>
<h4>Dịch Vụ Đổi Bình Cấp Tốc 24/7:</h4>
<ul>
  <li>Đội ngũ BBCare trực đêm 24/7 giao bình oxy tận giường sau 15 - 20 phút khi gia đình yêu cầu.</li>
  <li>Hỗ trợ thu hồi vỏ bình và hoàn cọc 100% tận nhà khi hết thời hạn điều trị.</li>
</ul>`
  },
  {
    id: 'p_ventilator',
    cat: 'hohap',
    title: 'Máy Thở Xâm Nhập & Không Xâm Nhập',
    full: 'Máy Thở Đa Năng Ventilator Xâm Nhập / Không Xâm Nhập',
    desc: 'Dùng cho bệnh nhân nặng, mở khí quản hoặc liệt cơ hô hấp điều trị hồi sức tích cực tại nhà.',
    tag: 'Thiết bị Hô hấp & Thở',
    hasDualAction: true,
    rentPrice: 850000,
    rentText: '850.000 VNĐ / ngày',
    buyPrice: 45000000,
    buyText: '45.000.000 VNĐ',
    price: 850000,
    priceText: '850.000 VNĐ / ngày',
    img: '/uploads/Screenshot_2026-10-14_085901_1791943175245.png',
    detailContent: `<h4>Đặc Điểm & Thông Số Kỹ Thuật:</h4>
<ul>
  <li><strong>Chế độ thông khí toàn diện:</strong> Hỗ trợ thở xâm nhập (qua canun mở khí quản/ống nội khí quản) và không xâm nhập (qua Mask thở chuyên dụng).</li>
  <li><strong>Các mode thở chính:</strong> CPAP, S, S/T, T, PC (Kiểm soát áp lực), AVAPS (Tự động thích ứng thể tích mục tiêu).</li>
  <li><strong>Dải áp lực hỗ trợ:</strong> IPAP: 4 - 30 cmH2O | EPAP: 4 - 25 cmH2O | Tần số thở dự phòng: 0 - 40 nhịp/phút.</li>
  <li><strong>Màn hình cảm ứng LCD màu:</strong> Hiển thị đồ thị thời gian thực về áp lực, lưu lượng, thể tích khí lưu thông Vt và rò rỉ rãnh Mask.</li>
  <li><strong>Nguồn dự phòng:</strong> Tích hợp pin sạc Lithium bảo đảm vận hành liên tục 4 - 6 giờ khi mất điện.</li>
</ul>
<h4>Quy Trình Chăm Sóc Y Tế Đi Kèm:</h4>
<ul>
  <li>Được cài đặt thông số và bàn giao trực tiếp bởi Bác sĩ Hồi sức / Điều dưỡng trưởng BBCare theo hồ sơ bệnh án.</li>
  <li>Cung cấp dây thở silicone tiệt trùng chuẩn phòng mổ, dùng riêng biệt cho từng người bệnh.</li>
  <li>Đội ngũ y tá túc trực hỗ trợ theo dõi chỉ số và xử lý báo động 24/24.</li>
</ul>`
  },
  {
    id: 'p_suction_machine',
    cat: 'hohap',
    title: 'Máy Hút Dịch Y Tế Yuwell',
    full: 'Máy Hút Đờm / Hút Dịch Nhớ Họng Áp Lực Tiêu Chuẩn',
    desc: 'Giúp làm sạch đường thở thông thoáng cho người già, người nằm một chỗ hoặc bệnh nhân sau phẫu thuật.',
    tag: 'Thiết bị Hô hấp & Thở',
    hasDualAction: true,
    rentPrice: 120000,
    rentText: '120.000 VNĐ / ngày',
    buyPrice: 2200000,
    buyText: '2.200.000 VNĐ',
    price: 120000,
    priceText: '120.000 VNĐ / ngày',
    img: '/uploads/Screenshot_2026-10-14_083105_1791941547792.png',
    detailContent: `<h4>Đặc Điểm & Thông Số Kỹ Thuật:</h4>
<ul>
  <li><strong>Áp lực hút cực đại:</strong> ≥ 0.075 MPa (điều chỉnh mượt mà từ 0.02 MPa đến cực đại qua núm vặn).</li>
  <li><strong>Lưu lượng hút khí:</strong> ≥ 15 Lít/phút – làm sạch đờm nhớt sâu trong họng nhanh chóng.</li>
  <li><strong>Bình chứa dịch:</strong> Dung tích 1000ml bằng nhựa polycarbonate chịu nhiệt, có van phao chống tràn bảo vệ máy tuyệt đối.</li>
  <li><strong>Bơm không dầu (Oil-free pump):</strong> Không cần bảo dưỡng dầu mỡ, chạy êm và sạch môi trường xung quanh.</li>
</ul>
<h4>Hướng Dẫn Kỹ Thuật Hút Đờm An Toàn:</h4>
<ul>
  <li>Điều chỉnh mức áp lực nhẹ nhàng phù hợp với lứa tuổi (0.02 - 0.04 MPa cho người lớn tuổi).</li>
  <li>Đưa ống hút vào vùng hầu họng nhẹ nhàng; chỉ bịt lỗ hút và xoay ống khi bắt đầu rút ống ra ngoài.</li>
  <li>Mỗi đợt hút kéo dài tối đa 10 - 15 giây, để bệnh nhân thở đều giữa các lần hút. Tráng sạch dây bằng nước muối sau khi dùng.</li>
</ul>`
  },
  {
    id: 'p_spo2_monitor',
    cat: 'hohap',
    title: 'Máy Đo SpO2 Cầm Tay uPM50',
    full: 'Máy Đo Nồng Độ Oxy SpO2 & Monitor Theo Dõi Sinh Hiệu',
    desc: 'Theo dõi liên tục nhịp tim, huyết áp động mạch và nồng độ bão hòa oxy trong máu cảnh báo tự động.',
    tag: 'Thiết bị Hô hấp & Thở',
    hasDualAction: true,
    rentPrice: 150000,
    rentText: '150.000 VNĐ / ngày',
    buyPrice: 5800000,
    buyText: '5.800.000 VNĐ',
    price: 150000,
    priceText: '150.000 VNĐ / ngày',
    img: '/uploads/Screenshot_2026-10-14_083300_1791941608938.png',
    detailContent: `<h4>Đặc Điểm & Thông Số Kỹ Thuật:</h4>
<ul>
  <li><strong>Màn hình:</strong> TFT 3.5 inch màu độ phân giải cao, hiển thị rõ ràng chỉ số SpO2, nhịp tim (PR), thanh đo cường độ mạch và sóng Plethysmogram.</li>
  <li><strong>Dải đo SpO2:</strong> 0% - 100% (Sai số ±2% trong vùng 70% - 100%).</li>
  <li><strong>Dải đo nhịp tim:</strong> 30 - 250 nhịp/phút (Sai số ±2 bpm).</li>
  <li><strong>Hệ thống chuông cảnh báo:</strong> Tự động phát âm thanh cảnh báo khi SpO2 xuống dưới ngưỡng an toàn (< 90%) hoặc nhịp tim đập quá nhanh/quá chậm.</li>
  <li><strong>Bộ nhớ ghi dữ liệu:</strong> Lưu liên tục 72 giờ biểu đồ sinh tồn phục vụ theo dõi y tế của bác sĩ.</li>
</ul>
<h4>Bảng Chỉ Số Sinh Hiệu Tiêu Chuẩn:</h4>
<ul>
  <li><strong>SpO2 96% - 99%:</strong> Nồng độ oxy trong máu tối ưu.</li>
  <li><strong>SpO2 90% - 95%:</strong> Dấu hiệu thiếu oxy cần nghỉ ngơi và theo dõi sát.</li>
  <li><strong>SpO2 < 90%:</strong> Tình trạng khẩn cấp cần cho thở oxy và liên hệ ngay y tá BBCare.</li>
</ul>`
  },

  // =========================================================
  // 2. THIẾT BỊ HỖ TRỢ DI CHUYỂN & CHĂM SÓC NẰM TẠI CHỖ
  // =========================================================
  {
    id: 'p_hospital_bed',
    cat: 'dichuyen',
    title: 'Giường Bệnh Nhân Y Tế (Tay Quay / Điện)',
    full: 'Giường Bệnh Nhân Y Tế Đa Năng (1-2 Tay Quay / Giường Điện)',
    desc: 'Nâng hạ đầu, nâng hạ chân, tích hợp bô vệ sinh tại giường và thành chắn an toàn chống té ngã.',
    tag: 'Di chuyển & Chăm sóc nằm',
    hasDualAction: true,
    rentPrice: 250000,
    rentText: '250.000 VNĐ / ngày',
    buyPrice: 9500000,
    buyText: '9.500.000 VNĐ',
    price: 250000,
    priceText: '250.000 VNĐ / ngày',
    img: '/uploads/p_hospital_bed.jpg',
    detailContent: `<h4>Đặc Điểm & Cấu Tạo Kỹ Thuật:</h4>
<ul>
  <li><strong>Khung giường:</strong> Thép hộp chịu lực dập lỗ thoáng khí, phủ sơn tĩnh điện kháng khuẩn, chịu tải trọng tĩnh lên tới 250kg.</li>
  <li><strong>Chức năng vận hành đa dạng:</strong>
    <ul>
      <li>Nâng hạ tựa lưng: Từ 0° đến 85° giúp người bệnh ngồi dậy ăn uống, trò chuyện dễ dàng.</li>
      <li>Nâng hạ chân: Nâng chân 0° - 45° giảm phù nề tĩnh mạch; hạ chân 0° - 90° để tạo tư thế ngồi ghế thư giãn.</li>
      <li>Bô vệ sinh tại giường: Cần gạt mở nắp bô vệ sinh nhẹ nhàng, sạch sẽ và ngăn mùi hiệu quả.</li>
      <li>Lan can chắn 2 bên: Hợp kim nhôm gập mở linh hoạt, chống té ngã ban đêm cho người cao tuổi.</li>
    </ul>
  </li>
  <li><strong>Đệm y tế cao cấp:</strong> Đệm xơ dừa bọc mút 2 lớp không lún xẹp, bọc da PU chống thấm nước tiện lau chùi.</li>
  <li><strong>Phụ kiện bàn giao kèm theo:</strong> Bàn ăn di động gác giường, cây truyền dịch inox 4 móc và chậu gội đầu chuyên dụng tại giường.</li>
</ul>`
  },
  {
    id: 'p_anti_bedsore_mat',
    cat: 'dichuyen',
    title: 'Đệm Hơi Chống Loét Y Khoa',
    full: 'Đệm Hơi Y Tế Chống Loét Đảo Khí Tự Động',
    desc: 'Cơ chế luân chuyển múi khí liên tục giúp giảm áp lực tiếp xúc, chống hoại tử da cho người nằm liệt lâu ngày.',
    tag: 'Di chuyển & Chăm sóc nằm',
    hasDualAction: true,
    rentPrice: 80000,
    rentText: '80.000 VNĐ / ngày',
    buyPrice: 1150000,
    buyText: '1.150.000 VNĐ',
    price: 80000,
    priceText: '80.000 VNĐ / ngày',
    img: '/uploads/p_anti_bedsore_mat.jpg',
    detailContent: `<h4>Đặc Điểm & Thông Số Kỹ Thuật:</h4>
<ul>
  <li><strong>Cấu tạo múi hơi:</strong> 130 múi khí dạng bóng quả trám hoạt động luân phiên đổi múi phồng xẹp theo chu kỳ 10 - 12 phút.</li>
  <li><strong>Chất liệu nệm:</strong> Nhựa y tế PVC dẻo dai chuẩn EN-71 không mùi, bề mặt nhẵn bóng không thấm mồ hôi, dễ vệ sinh tiệt trùng.</li>
  <li><strong>Máy bơm hơi liên tục:</strong> Tiết kiệm điện (chỉ 7W), vận hành 24/24 siêu êm không rung lắc hay gây ồn (< 20dB).</li>
  <li><strong>Hiệu quả lâm sàng:</strong> Phân tán đều trọng lượng cơ thể, kích thích tuần hoàn mao mạch dưới da, phòng ngừa và hỗ trợ lành các vết loét tì đè vùng cùng cụt, gót chân và vai.</li>
</ul>`
  },
  {
    id: 'p_wheelchair',
    cat: 'dichuyen',
    title: 'Xe Lăn Y Tế Gấp Gọn',
    full: 'Xe Lăn Y Tế Gấp Gọn Đa Năng',
    desc: 'Hỗ trợ đưa bệnh nhân đi lại trong nhà, tắm rửa hoặc di chuyển ra ngoài hóng mát thuận tiện.',
    tag: 'Di chuyển & Chăm sóc nằm',
    hasDualAction: true,
    rentPrice: 100000,
    rentText: '100.000 VNĐ / ngày',
    buyPrice: 2800000,
    buyText: '2.800.000 VNĐ',
    price: 100000,
    priceText: '100.000 VNĐ / ngày',
    img: '/uploads/Screenshot_2026-10-14_085630_1791943067184.png',
    detailContent: `<h4>Đặc Điểm & Thông Số Kỹ Thuật:</h4>
<ul>
  <li><strong>Khung xe:</strong> Hợp kim nhôm siêu nhẹ và chắc chắn, tổng trọng lượng chỉ 12kg nhưng chịu tải trọng tới 120kg.</li>
  <li><strong>Khả năng gấp gọn:</strong> Thao tác gấp gọn chỉ trong 3 giây, đặt vừa cốp xe ô tô hoặc cất giữ gọn gàng trong góc nhà.</li>
  <li><strong>Hệ thống phanh đôi an toàn:</strong> Phanh tay hãm cho người chăm sóc đẩy sau và phanh gạt cố định bánh cho người ngồi tự chủ động.</li>
  <li><strong>Chất liệu nệm ghế:</strong> Vải dệt tổ ong 3D siêu thoáng khí, chống hầm nóng lưng khi ngồi lâu.</li>
  <li><strong>Lốp xe PU đặc:</strong> Bánh trước xoay 360 độ linh hoạt; bánh sau đặc chống xóc, không lo thủng săm hay xịt lốp.</li>
</ul>`
  },
  {
    id: 'p_commode_walker',
    cat: 'dichuyen',
    title: 'Ghế Bô Vệ Sinh / Khung Tập Đi / Nạng',
    full: 'Bộ Ghế Bô Vệ Sinh, Khung Tập Đi Inox & Nạng Y Tế',
    desc: 'Cho người phục hồi chức năng sau tai biến, gãy xương hoặc phẫu thuật khớp háng, khớp gối.',
    tag: 'Di chuyển & Chăm sóc nằm',
    hasDualAction: true,
    rentPrice: 50000,
    rentText: '50.000 VNĐ / ngày',
    buyPrice: 650000,
    buyText: '650.000 VNĐ',
    price: 50000,
    priceText: '50.000 VNĐ / ngày',
    img: '/uploads/p_commode_walker.jpg',
    detailContent: `<h4>Đặc Điểm & Cấu Tạo Kỹ Thuật:</h4>
<ul>
  <li><strong>Chất liệu Inox cao cấp:</strong> Thân khung inox 304 không gỉ sét, chịu lực đến 130kg, độ bền vượt trội trong môi trường ẩm ướt như nhà tắm.</li>
  <li><strong>Tăng giảm chiều cao:</strong> 5 nấc điều chỉnh bằng chốt bi bấm dễ dàng, thích hợp cho người từ 1m45 đến 1m85.</li>
  <li><strong>Bô vệ sinh thông minh:</strong> Bô có quai xách và nắp đậy kín mùi, dễ dàng tháo rời để vệ sinh hoặc đẩy trực tiếp lên bồn cầu gia đình.</li>
  <li><strong>Đệm ghế bọc da:</strong> Êm ái, có thể đóng nắp để làm ghế ngồi thư giãn hoặc ghế ngồi tắm an toàn chống trơn trượt.</li>
</ul>`
  },

  // =========================================================
  // 3. THIẾT BỊ HỖ TRỢ ĐIỀU TRỊ & PHỤC HỒI
  // =========================================================
  {
    id: 'p_syringe_pump',
    cat: 'dieutri',
    title: 'Bơm Tiêm Điện Terumo TE-SS700',
    full: 'Bơm Tiêm Điện Tự Động & Máy Kiểm Soát Tốc Độ Truyền Dịch',
    desc: 'Kiểm soát chính xác tuyệt đối tốc độ và liều lượng thuốc, dung dịch dinh dưỡng truyền vào cơ thể người bệnh.',
    tag: 'Điều trị & Phục hồi',
    hasDualAction: true,
    rentPrice: 180000,
    rentText: '180.000 VNĐ / ngày',
    buyPrice: 14000000,
    buyText: '14.000.000 VNĐ',
    price: 180000,
    priceText: '180.000 VNĐ / ngày',
    img: '/uploads/Screenshot_2026-10-14_085150_1791942745173.png',
    detailContent: `<h4>Đặc Điểm & Thông Số Kỹ Thuật:</h4>
<ul>
  <li><strong>Độ chính xác cao:</strong> Sai số cơ học chỉ ±1%, bảo đảm truyền thuốc hạ áp, trợ tim và hóa chất chuẩn xác từng giọt.</li>
  <li><strong>Dải tốc độ truyền:</strong> Từ 0.10 đến 1200.00 ml/h với bước nhảy siêu nhỏ 0.01 ml/h.</li>
  <li><strong>Nhận diện xi lanh tự động:</strong> Tự động phát hiện kích cỡ bơm tiêm 10ml, 20ml, 30ml, 50ml của các hãng y tế thông dụng.</li>
  <li><strong>Cảnh báo an toàn thông minh:</strong> Báo động tắc nghẽn áp lực đường truyền, phát hiện bọt khí, gần hết thuốc hoặc lỏng kẹp bơm tiêm.</li>
  <li><strong>Pin sạc tích hợp:</strong> Hoạt động liên tục trên 6 giờ khi không cắm nguồn điện lưới.</li>
</ul>`
  },
  {
    id: 'p_infrared_lamp',
    cat: 'dieutri',
    title: 'Đèn Hồng Ngoại / Máy Vật Lý Trị Liệu',
    full: 'Đèn Hồng Ngoại Sưởi Ấm & Máy Vật Lý Trị Liệu Di Động',
    desc: 'Hỗ trợ giảm đau nhức, tan bầm tím, giảm sưng và phục hồi chức năng cơ xương khớp tại nhà.',
    tag: 'Điều trị & Phục hồi',
    hasDualAction: true,
    rentPrice: 90000,
    rentText: '90.000 VNĐ / ngày',
    buyPrice: 1650000,
    buyText: '1.650.000 VNĐ',
    price: 90000,
    priceText: '90.000 VNĐ / ngày',
    img: '/uploads/p_infrared_lamp.jpg',
    detailContent: `<h4>Đặc Điểm & Thông Số Kỹ Thuật:</h4>
<ul>
  <li><strong>Bóng đèn y tế:</strong> Bóng Philips Infrared công suất 250W phát bức xạ nhiệt hồng ngoại sâu từ 780 đến 1400 nm.</li>
  <li><strong>Thân đèn cổ ngỗng:</strong> Linh hoạt uốn cong 360 độ điều chỉnh chính xác hướng rọi đến các khớp gối, vai, lưng hoặc vết mổ.</li>
  <li><strong>Chiết áp điều chỉnh:</strong> Có núm xoay điều chỉnh cường độ sáng ấm và hẹn giờ tự ngắt từ 5 đến 30 phút.</li>
  <li><strong>Tác dụng trị liệu:</strong> Giãn cơ, giảm co thắt, tăng tuần hoàn máu cục bộ, thúc đẩy quá trình lên da non và làm tan máu bầm.</li>
</ul>`
  },
  {
    id: 'p_jaundice_lamp',
    cat: 'dieutri',
    title: 'Máy Chiếu Đèn Trị Vàng Da Trẻ Sơ Sinh',
    full: 'Máy Chiếu Đèn LED Ánh Sáng Xanh Trị Vàng Da Sơ Sinh',
    desc: 'Dùng trong trường hợp trẻ sơ sinh bị vàng da sinh lý nhẹ theo chỉ định theo dõi của bác sĩ tại nhà.',
    tag: 'Điều trị & Phục hồi',
    hasDualAction: true,
    rentPrice: 200000,
    rentText: '200.000 VNĐ / ngày',
    buyPrice: 7200000,
    buyText: '7.200.000 VNĐ',
    price: 200000,
    priceText: '200.000 VNĐ / ngày',
    img: '/uploads/p_jaundice_lamp.jpg',
    detailContent: `<h4>Đặc Điểm & Thông Số Kỹ Thuật:</h4>
<ul>
  <li><strong>Bước sóng ánh sáng tối ưu:</strong> Ánh sáng xanh Blue LED bước sóng 450 - 475 nm đạt đỉnh hấp thụ của Bilirubin trong máu.</li>
  <li><strong>An toàn cho làn da bé:</strong> Không phát sinh tia cực tím (UV) hay nhiệt bức xạ cao, không làm khô da hay rát da trẻ sơ sinh.</li>
  <li><strong>Bàn giao đầy đủ phụ kiện:</strong> Tặng kèm 2 kính/băng che mắt vô trùng cho bé trong suốt thời gian chiếu đèn.</li>
  <li><strong>Hỗ trợ y tế:</strong> Có Điều dưỡng Nhi khoa BBCare đến tận nhà hướng dẫn gia đình tư thế đặt bé và kiểm tra màu da hàng ngày.</li>
</ul>`
  },

  // =========================================================
  // 4. THỰC PHẨM CHỨC NĂNG (TPCN) - PHÂN LOẠI RIÊNG
  // =========================================================
  {
    id: 'p_tpcn1',
    cat: 'tpcn',
    title: 'TPCN Bổ Khớp Blackmores Glucosamine 1500mg',
    full: 'TPCN Bổ Khớp Blackmores Glucosamine Sulfate 1500mg One-A-Day',
    desc: 'Bổ sung dịch khớp, giúp sụn khớp vận động linh hoạt và phòng ngừa thoái hóa ở người cao tuổi.',
    tag: 'Thực phẩm chức năng',
    hasDualAction: false,
    buyPrice: 480000,
    buyText: '480.000 VNĐ',
    price: 480000,
    priceText: '480.000 VNĐ',
    img: '/uploads/Screenshot_2026-10-14_084650_1791942441805.png',
    detailContent: `<h4>Thông Tin Chi Tiết & Thành Phần:</h4>
<ul>
  <li><strong>Thương hiệu:</strong> Blackmores (Úc) – Nhập khẩu chính hãng, đầy đủ tem phụ tiếng Việt và tem chống giả.</li>
  <li><strong>Hàm lượng:</strong> Glucosamine Sulfate Natri clorid 1884mg tương đương Glucosamine Sulfate 1500mg mỗi viên.</li>
  <li><strong>Quy cách:</strong> Lọ 180 viên nén tiện lợi dùng trong 6 tháng.</li>
  <li><strong>Công dụng:</strong> Hỗ trợ tái tạo chất nhờn khớp, giảm ma sát gây đau sụn khớp gối và thoái hóa cột sống ở người cao tuổi.</li>
  <li><strong>Liều dùng:</strong> Uống 1 viên mỗi ngày sau bữa ăn chính hoặc theo hướng dẫn của dược sĩ.</li>
</ul>`
  },
  {
    id: 'p_tpcn3',
    cat: 'tpcn',
    title: 'Viên Uống Hoạt Huyết Bổ Não Ginkgo Natto TTF',
    full: 'Viên Uống Bổ Não Ginkgo Natto TTF Tăng Tuần Hoàn Não',
    desc: 'Tăng cường tuần hoàn máu não, giảm hoa mắt, chóng mặt, đau đầu và hỗ trợ giấc ngủ ngon.',
    tag: 'Thực phẩm chức năng',
    hasDualAction: false,
    buyPrice: 360000,
    buyText: '360.000 VNĐ',
    price: 360000,
    priceText: '360.000 VNĐ',
    img: '/uploads/Screenshot_2026-10-14_085356_1791942877833.png',
    detailContent: `<h4>Thông Tin Chi Tiết & Thành Phần:</h4>
<ul>
  <li><strong>Thành phần chính:</strong> Chiết xuất Bạch quả (Ginkgo Biloba 120mg), Nattokinase, Coenzyme Q10, Magnesi và Vitamin B6.</li>
  <li><strong>Quy cách:</strong> Hộp 100 viên nang mềm.</li>
  <li><strong>Công dụng:</strong> Tăng cường lưu thông máu lên não, phòng ngừa cục máu đông, cải thiện trí nhớ và giảm chứng mất ngủ kéo dài.</li>
  <li><strong>Đối tượng sử dụng:</strong> Người bị thiểu năng tuần hoàn não, người sau tai biến mạch máu não đang trong giai đoạn hồi phục.</li>
</ul>`
  },
  {
    id: 'p_tpcn_omega',
    cat: 'tpcn',
    title: 'Dầu Cá Tinh Khiết Omega-3 Tim Mạch',
    full: 'Dầu Cá Hồi Tinh Khiết Omega-3 EPA & DHA (Hộp 100 viên)',
    desc: 'Bảo vệ thành mạch, hỗ trợ giảm cholesterol máu, tăng cường thị lực và tim mạch khỏe mạnh.',
    tag: 'Thực phẩm chức năng',
    hasDualAction: false,
    buyPrice: 420000,
    buyText: '420.000 VNĐ',
    price: 420000,
    priceText: '420.000 VNĐ',
    img: '/uploads/p_tpcn_omega.jpg',
    detailContent: `<h4>Thông Tin Chi Tiết & Thành Phần:</h4>
<ul>
  <li><strong>Thành phần:</strong> Dầu cá hồi tự nhiên 1000mg chứa EPA 180mg và DHA 120mg tinh khiết khử mùi tanh.</li>
  <li><strong>Quy cách:</strong> Hộp 100 viên nang mềm nhập khẩu.</li>
  <li><strong>Công dụng:</strong> Bổ mắt, hỗ trợ giảm triglyceride máu, ngăn ngừa xơ vữa động mạch và tăng cường sức khỏe tim mạch.</li>
</ul>`
  },
  {
    id: 'p_tpcn_calci',
    cat: 'tpcn',
    title: 'Canxi Nano & Vitamin D3 Chống Loãng Xương',
    full: 'Viên Uống Canxi Nano Hấp Thu Nhanh & Vitamin D3 MK7',
    desc: 'Bổ sung canxi hữu cơ không gây nóng, phòng ngừa giòn xương xốp xương cho phụ nữ và người già.',
    tag: 'Thực phẩm chức năng',
    hasDualAction: false,
    buyPrice: 250000,
    buyText: '250.000 VNĐ',
    price: 250000,
    priceText: '250.000 VNĐ',
    img: '/uploads/p_tpcn_calci.jpg',
    detailContent: `<h4>Thông Tin Chi Tiết & Thành Phần:</h4>
<ul>
  <li><strong>Thành phần:</strong> Canxi Carbonate Nano siêu mịn, Vitamin D3 400IU, Vitamin K2 (MK7) và Kẽm Gluconate.</li>
  <li><strong>Ưu điểm:</strong> Canxi nano hấp thu trực tiếp vào xương, không lắng cặn gây sỏi thận hoặc táo bón.</li>
  <li><strong>Công dụng:</strong> Giúp xương răng chắc khỏe, chống loãng xương, giòn xương ở người lớn tuổi và phụ nữ sau mãn kinh.</li>
</ul>`
  },

  // =========================================================
  // 5. THUỐC & VẬT TƯ TIÊU HAO Y TẾ
  // =========================================================
  {
    id: 'p_gac',
    cat: 'vattu',
    title: 'Nước Muối Sinh Lý Vĩnh Phúc 500ml & Gạc Y Tế',
    full: 'Bộ Gạc Tiệt Trùng Y Tế & Nước Muối Sinh Lý Vĩnh Phúc',
    desc: 'Dụng cụ thiết yếu để rửa và thay băng vết thương vô trùng hàng ngày tại gia đình.',
    tag: 'Vật tư & Thuốc y tế',
    hasDualAction: false,
    buyPrice: 85000,
    buyText: '85.000 VNĐ',
    price: 85000,
    priceText: '85.000 VNĐ',
    img: '/uploads/Screenshot_2026-10-14_074909_1791941518066.png',
    detailContent: `<h4>Bộ Sản Phẩm Bao Gồm:</h4>
<ul>
  <li>03 chai Nước muối sinh lý Natri Clorid 0.9% 500ml vô trùng Vĩnh Phúc.</li>
  <li>05 gói Gạc y tế tiệt trùng Bảo Thạch (gói 10 miếng, kích thước 8x10cm).</li>
  <li>01 cuộn băng dính lụa y tế Urgopore thoáng khí.</li>
</ul>
<h4>Hướng Dẫn Thay Băng Vết Thương Tại Nhà:</h4>
<ul>
  <li>Rửa tay sạch bằng xà phòng hoặc cồn 70 độ trước khi mở túi gạc.</li>
  <li>Rửa nhẹ nhàng vết thương bằng nước muối sinh lý từ trong ra ngoài mép.</li>
  <li>Đặt gạc vô trùng che kín vết thương và dán cố định mép băng gạc.</li>
</ul>`
  },
  {
    id: 'p_bang',
    cat: 'vattu',
    title: 'Băng Dán Vô Trùng Urgo Waterproof Chống Nước',
    full: 'Băng Dán Y Tế Cá Nhân Urgo Waterproof Chống Nước (Hộp 50 miếng)',
    desc: 'Băng dán vết thương chống thấm nước, vô trùng ngăn ngừa nhiễm khuẩn hiệu quả khi tắm rửa.',
    tag: 'Vật tư & Thuốc y tế',
    hasDualAction: false,
    buyPrice: 95000,
    buyText: '95.000 VNĐ',
    price: 95000,
    priceText: '95.000 VNĐ',
    img: '/uploads/Screenshot_2026-10-14_074443_1791938730848.png',
    detailContent: `<h4>Thông Tin Sản Phẩm:</h4>
<ul>
  <li><strong>Xuất xứ:</strong> Urgo Medical (Pháp) chính hãng.</li>
  <li><strong>Quy cách:</strong> Hộp 50 miếng vô trùng đóng gói riêng biệt từng miếng.</li>
  <li><strong>Đặc tính:</strong> Màng bán thấm chống nước 100%, bảo vệ vết thương khi tắm giặt mà vẫn đảm bảo vết thương thở thông thoáng.</li>
  <li><strong>Gạc không dính:</strong> Lớp gạc chống dính vào vết thương giúp bóc ra nhẹ nhàng không gây đau đớn.</li>
</ul>`
  }
];

// =========================================================
// QUẢN LÝ THIẾT BỊ & ĐƠN HÀNG ĐÃ MUA / THUÊ / ĐANG THUÊ
// =========================================================
let USER_EQUIPMENT_ORDERS = [];

const SERVICES_DATA = {
  xecuuThuong: {
    title: 'Dịch Vụ Xe Cứu Thương Chuyển Viện Khẩn Cấp',
    bannerTitle: '<i class="fa-solid fa-truck-medical"></i> ĐẶT XE CẤP CỨU CHUYỂN VIỆN KHẨN CẤP 24/7',
    content: `<p><strong>Homecare BBCare</strong> cung cấp dịch vụ xe cấp cứu và chuyển viện khẩn cấp 24/7 tại TP. Đà Nẵng và các tỉnh lân cận với trang thiết bị hồi sức hiện đại trên xe.</p><h3>Ưu Điểm Của Đội Xe Cấp Cứu BBCare:</h3><ul><li>Có mặt sau 10 - 15 phút gọi điện.</li><li>Trang bị máy thở, bình oxy y tế, máy Monitor theo dõi nhịp tim và cáng cứu thương chống xóc.</li><li>Có Y tá / Điều dưỡng đi kèm chăm sóc bệnh nhân suốt lộ trình.</li><li>Đưa đón bệnh nhân chuyển viện hoặc xuất viện về nhà an toàn.</li></ul>`
  },
  binhoxy: {
    title: 'Dịch Vụ Cho Thuê Bình Oxy & Máy Tạo Oxy Tận Nhà',
    bannerTitle: '<i class="fa-solid fa-cloud"></i> THUÊ BÌNH OXY & MÁY TẠO OXY TẬN NHÀ 24/7',
    content: `<p>Cung cấp giải pháp cho thuê bình oxy 10L - 40L tận nhà 24/7 tại Đà Nẵng.</p><h3>Ưu Điểm Dịch Vụ:</h3><ul><li>Oxy tinh khiết 99.5% chuẩn Bộ Y Tế.</li><li>Giao nhanh 15-30 phút tận nhà.</li><li>Lắp đặt và hướng dẫn vận hành chu đáo bởi Kỹ thuật viên y tế.</li></ul>`
  },
  dieuduong: {
    title: 'Dịch Vụ Đặt Ca Điều Dưỡng & Hộ Lý Chăm Sóc Tại Nhà',
    bannerTitle: '<i class="fa-solid fa-user-nurse"></i> ĐẶT CA Y TÁ TẠI NHÀ',
    content: `<p>Chăm sóc người bệnh tại nhà chuyên nghiệp chuẩn y khoa.</p>`
  },
  tuVanSucKhoe: {
    title: 'Dịch Vụ Tư Vấn Sức Khỏe & Chăm Sóc Y Tế Tận Nhà',
    bannerTitle: '<i class="fa-solid fa-comments"></i> TƯ VẤN SỨC KHỎE BỆNH NHÂN TRỰC TUYẾN',
    content: `<p>Đội ngũ Bác sĩ/Y tá tư vấn sức khỏe miễn phí 24/7 qua tổng đài và chat trực tuyến.</p>`
  }
};


const DEFAULT_AN_APPOINTMENTS = [
  {
    code: 'APP-102',
    patientName: 'Nguyễn Văn An',
    service: 'Theo dõi sinh hiệu & Thở Oxy tại nhà (Gói 3 ngày)',
    nurseName: 'ĐĐ. Trần Thị Mai',
    nurseTitle: 'Cử nhân Điều dưỡng ĐH Y Dược Đà Nẵng · 6 năm kinh nghiệm',
    nursePhone: '0905 123 456',
    nurseTasks: [
      'Đến đúng giờ tại địa chỉ bệnh nhân, chuẩn bị bình và dây thở Oxy vô khuẩn',
      'Gắn máy đo sinh hiệu SpO2 và theo dõi nhịp thở, độ bão hòa oxy trong máu',
      'Hỗ trợ cho người bệnh thở Oxy lưu lượng 2-3 lít/phút theo đúng chỉ định y khoa',
      'Đo kiểm tra huyết áp động mạch và thân nhiệt định kỳ trong suốt ca trực',
      'Vỗ rung lồng ngực nhẹ nhàng hỗ trợ giãn phế quản và lưu thông đường hô hấp',
      'Dặn dò người nhà cách chăm sóc và các dấu hiệu cần lưu ý khi thở oxy'
    ],
    duration: 'Ca 2 giờ (14:00 - 16:00)',
    time: '14:00 - 16:00 (10/10 - 12/10/2026)',
    dateStr: '2026-10-10',
    timeRange: '14:00 - 16:00 (Chiều)',
    addr: 'Lô 02-B2-05 Hoàng Trung Thông, Q. Liên Chiểu, TP. Đà Nẵng',
    notes: 'Bệnh nhân 70 tuổi, kiểm tra huyết áp và SpO2 định kỳ',
    status: 'COMPLETED',
    statusText: 'Đã kết thúc',
    amount: 960000,
    rating: 5,
    totalDays: 3,
    scheduleDays: [
      {
        dayIndex: 1,
        date: '2026-10-10',
        label: 'Ngày 1 - 10/10 (Chiều 14:00 - 16:00)',
        status: 'COMPLETED',
        statusText: 'Đã kết thúc',
        vitals: { bp: '125/82 mmHg', hr: '76 nhịp/phút', spo2: '97%' }
      },
      {
        dayIndex: 2,
        date: '2026-10-11',
        label: 'Ngày 2 - 11/10 (Chiều 14:00 - 16:00)',
        status: 'COMPLETED',
        statusText: 'Đã kết thúc',
        vitals: { bp: '122/80 mmHg', hr: '74 nhịp/phút', spo2: '98%' }
      },
      {
        dayIndex: 3,
        date: '2026-10-12',
        label: 'Ngày 3 - 12/10 (Chiều 14:00 - 16:00)',
        status: 'COMPLETED',
        statusText: 'Đã kết thúc',
        vitals: { bp: '120/80 mmHg', hr: '72 nhịp/phút', spo2: '99%' }
      }
    ]
  },
  {
    code: 'APP-101',
    patientName: 'Nguyễn Văn An',
    service: 'Thay băng & Rửa vết thương mổ',
    nurseName: 'ĐĐ. Nguyễn Văn Minh',
    nurseTitle: 'Điều dưỡng Chăm sóc Vết thương Ngoại khoa · 7 năm kinh nghiệm',
    nursePhone: '0908 786 168',
    nurseTasks: [
      'Mang hộp dụng cụ y tế tiệt trùng, gạc vô khuẩn và dung dịch sát khuẩn ngoại khoa',
      'Rửa và sát khuẩn vết mổ phẫu thuật đúng quy trình vô trùng Bộ Y tế',
      'Kiểm tra tình trạng liền miệng vết khâu, đảm bảo khô ráo, không có dấu hiệu sưng đỏ',
      'Thay băng gạc tiệt trùng mới và băng ép bảo vệ miệng vết mổ an toàn',
      'Đo kiểm tra 3 chỉ số sinh hiệu (Huyết áp 120/80 mmHg, Mạch 75 bpm, SpO2 98%)',
      'Dặn dò người nhà cách giữ khô vết thương khi vệ sinh thân thể và chế độ dinh dưỡng'
    ],
    duration: 'Ca 2 giờ (08:00 - 10:00)',
    time: '08:00 - 10:00 (Sáng 10/10/2026)',
    dateStr: '2026-10-10',
    timeRange: '08:00 - 10:00 (Sáng)',
    addr: 'Lô 02-B2-05 Hoàng Trung Thông, Q. Liên Chiểu, TP. Đà Nẵng',
    notes: 'Rửa vết mổ vô trùng, thay băng sạch sẽ',
    status: 'COMPLETED',
    statusText: 'Đã kết thúc',
    amount: 250000,
    rating: 5,
    totalDays: 1,
    scheduleDays: [
      {
        dayIndex: 1,
        date: '2026-10-10',
        label: 'Ca sáng 10/10 (08:00 - 10:00)',
        status: 'COMPLETED',
        statusText: 'Đã kết thúc',
        vitals: {
          bp: '120/80 mmHg',
          bpStatus: 'Ổn định',
          hr: '75 nhịp/phút',
          spo2: '98%',
          measuredAt: '09:15 (bởi ĐĐ. Nguyễn Văn Minh)'
        }
      }
    ]
  },
  {
    code: '#BK-8821',
    patientName: 'Nguyễn Văn An',
    service: 'Chăm sóc phục hồi sau phẫu thuật',
    nurseName: 'ĐĐ. Nguyễn Văn Quân',
    nurseTitle: 'Cử nhân Điều dưỡng ĐH Y Dược Đà Nẵng',
    nursePhone: '0905 123 456',
    duration: '08:00 - 10:30 (Sáng)',
    time: '08:00 - 10:30 (11/10/2026)',
    dateStr: '2026-10-11',
    timeRange: '08:00 - 10:30 (Sáng)',
    addr: 'Lô 02-B2-05 Hoàng Trung Thông, Q. Liên Chiểu, TP. Đà Nẵng',
    notes: 'Bệnh nhân cần tập đi và phục hồi nhẹ',
    status: 'COMPLETED',
    statusText: 'Đã kết thúc',
    amount: 350000,
    rating: 5,
    totalDays: 1,
    scheduleDays: [
      {
        dayIndex: 1,
        date: '2026-10-11',
        label: 'Ca sáng 11/10 (08:00 - 10:30)',
        status: 'COMPLETED',
        statusText: 'Đã kết thúc',
        vitals: { bp: '122/80 mmHg', hr: '74 nhịp/phút', spo2: '98%' }
      }
    ]
  },
  {
    code: '#BK-9520',
    patientName: 'Nguyễn Văn An',
    service: 'Chăm sóc người bệnh & vật lý trị liệu',
    nurseName: 'ĐĐ. Phạm Thanh Hà',
    nurseTitle: 'Điều dưỡng Chuyên khoa Phục hồi Chức năng',
    nursePhone: '0934 567 890',
    duration: 'Ca Chiều (13:00 – 18:00)',
    time: '13:00 – 18:00 (27/10/2026)',
    dateStr: '2026-10-27',
    timeRange: '13:00 – 18:00',
    addr: 'Lô 02-B2-05 Hoàng Trung Thông, Q. Liên Chiểu, TP. Đà Nẵng',
    notes: 'Hỗ trợ xoa bóp và tập cử động chân',
    status: 'COMPLETED',
    statusText: 'Đã kết thúc',
    amount: 400000,
    rating: 5,
    totalDays: 1,
    scheduleDays: [
      {
        dayIndex: 1,
        date: '2026-10-27',
        label: 'Ca chiều 27/10 (13:00 – 18:00)',
        status: 'COMPLETED',
        statusText: 'Đã kết thúc',
        vitals: { bp: '125/85 mmHg', hr: '78 nhịp/phút', spo2: '98%' }
      }
    ]
  },
  {
    code: '#BK-9481',
    patientName: 'Nguyễn Văn An',
    service: 'Chăm sóc y tế tại nhà & theo dõi sức khỏe',
    nurseName: 'ĐĐ. Nguyễn Thị Ánh Hồng',
    nurseTitle: 'Cử nhân Điều dưỡng ĐH Y Dược Đà Nẵng',
    nursePhone: '0908 786 168',
    duration: 'Ca Sáng (07:00 – 12:00)',
    time: '07:00 – 12:00 (08/11/2026)',
    dateStr: '2026-11-08',
    timeRange: '07:00 – 12:00',
    addr: 'Lô 02-B2-05 Hoàng Trung Thông, Q. Liên Chiểu, TP. Đà Nẵng',
    notes: 'Theo dõi chỉ số sinh hiệu định kỳ',
    status: 'confirmed',
    statusText: 'Sắp trực',
    amount: 400000,
    rating: 0,
    totalDays: 1,
    scheduleDays: [
      {
        dayIndex: 1,
        date: '2026-11-08',
        label: 'Ca sáng 08/11 (07:00 – 12:00)',
        slot: '07:00 – 12:00',
        status: 'confirmed',
        statusText: 'Sắp trực',
        nurseId: 'hong',
        nurseName: 'ĐĐ. Nguyễn Thị Ánh Hồng',
        nursePhone: '0908 786 168',
        nurseTitle: 'Cử nhân Điều dưỡng ĐH Y Dược Đà Nẵng'
      }
    ]
  },
  {
    code: '#BK-9650',
    patientName: 'Nguyễn Văn An',
    service: 'Theo dõi sinh hiệu & Chăm sóc tận nhà',
    nurseName: 'ĐĐ. Nguyễn Thị Hồng',
    nurseTitle: 'Cử nhân Điều dưỡng ĐH Y Dược Đà Nẵng',
    nursePhone: '0908 786 168',
    duration: 'Ca Sáng (07:00 – 12:00)',
    time: '07:00 – 12:00 (30/10/2026)',
    dateStr: '2026-10-30',
    timeRange: '07:00 – 12:00',
    addr: 'Lô 02-B2-05 Hoàng Trung Thông, Q. Liên Chiểu, TP. Đà Nẵng',
    notes: 'Chăm sóc sức khỏe định kỳ',
    status: 'CONFIRMED',
    statusText: 'Đã chốt ca · Y tá đã nhận',
    amount: 400000,
    rating: 0,
    totalDays: 1,
    scheduleDays: [
      {
        dayIndex: 1,
        date: '2026-10-30',
        label: 'Ca sáng 30/10 (07:00 – 12:00)',
        status: 'UPCOMING',
        statusText: 'Sắp trực',
        vitals: null
      }
    ]
  }
  ,
  {
    code: '#BK-4152',
    patientName: 'Nguyễn Văn An',
    service: 'Thay băng & cắt chỉ, Tiêm & truyền dịch',
    nurseName: 'ĐD. Nguyễn Thị Ánh Hồng',
    nurseTitle: 'Hồi Sức Cấp Cứu & Chăm Sóc Người Cao Tuổi',
    nursePhone: '0908 786 168',
    duration: 'Ca Sáng (07:00 – 09:00)',
    time: '07:00 – 09:00 (06/11/2026)',
    dateStr: '2026-11-06',
    timeRange: '07:00 – 09:00',
    addr: 'Lô 02-B2-05 Hoàng Trung Thông, Q. Liên Chiểu, TP. Đà Nẵng',
    notes: 'Theo dõi vết thương sau mổ, thay băng vô khuẩn',
    status: 'CONFIRMED',
    statusText: 'Sắp trực',
    amount: 220000,
    rating: 0,
    totalDays: 1,
    scheduleDays: [
      {
        dayIndex: 1,
        date: '2026-11-06',
        slot: '07:00 – 09:00',
        label: '06/11 (07:00 – 09:00)',
        status: 'UPCOMING',
        statusText: 'Sắp trực',
        nurseName: 'ĐD. Nguyễn Thị Ánh Hồng',
        nurseTitle: 'Hồi Sức Cấp Cứu & Chăm Sóc Người Cao Tuổi',
        nursePhone: '0908 786 168',
        vitals: null
      }
    ]
  },
  {
    code: '#BK-1201',
    patientName: 'Nguyễn Văn An',
    service: 'Theo dõi sinh hiệu & Đo huyết áp, SpO2 tại nhà',
    nurseName: 'ĐD. Nguyễn Thị Ánh Hồng',
    nurseTitle: 'Cử nhân Điều dưỡng ĐH Y Dược Đà Nẵng',
    nursePhone: '0908 786 168',
    duration: 'Ca Sáng (08:00 – 10:00)',
    time: '08:00 – 10:00 (01/12/2026)',
    dateStr: '2026-12-01',
    timeRange: '08:00 – 10:00',
    addr: 'Lô 02-B2-05 Hoàng Trung Thông, Q. Liên Chiểu, TP. Đà Nẵng',
    notes: 'Đo huyết áp, kiểm tra đường huyết sáng sớm',
    status: 'CONFIRMED',
    statusText: 'Sắp trực',
    amount: 220000,
    rating: 0,
    totalDays: 1,
    scheduleDays: [
      {
        dayIndex: 1,
        date: '2026-12-01',
        slot: '08:00 – 10:00',
        label: '01/12 (08:00 – 10:00)',
        status: 'UPCOMING',
        statusText: 'Sắp trực',
        nurseName: 'ĐD. Nguyễn Thị Ánh Hồng',
        nurseTitle: 'Cử nhân Điều dưỡng ĐH Y Dược Đà Nẵng',
        nursePhone: '0908 786 168',
        vitals: null
      }
    ]
  },
  {
    code: '#BK-9092',
    patientName: 'Nguyễn Văn An',
    service: 'Thay băng & cắt chỉ, Tiêm & truyền dịch',
    nurseName: 'ĐD. Nguyễn Thị Ánh Hồng',
    nurseTitle: 'Cử nhân Điều dưỡng ĐH Y Dược Đà Nẵng',
    nursePhone: '0908 786 168',
    duration: 'Ca Sáng (07:00 – 09:00)',
    time: '07:00 – 09:00 (05/12/2026)',
    dateStr: '2026-12-05',
    timeRange: '07:00 – 09:00',
    addr: 'Lô 02-B2-05 Hoàng Trung Thông, Q. Liên Chiểu, TP. Đà Nẵng',
    notes: 'Thay băng vô trùng, tiêm thuốc theo toa bác sĩ',
    status: 'CONFIRMED',
    statusText: 'Chờ tiếp nhận',
    amount: 220000,
    rating: 0,
    totalDays: 1,
    scheduleDays: [
      {
        dayIndex: 1,
        date: '2026-12-05',
        slot: '07:00 – 09:00',
        label: '05/12 (07:00 – 09:00)',
        status: 'UPCOMING',
        statusText: 'Chờ tiếp nhận',
        nurseName: 'ĐD. Nguyễn Thị Ánh Hồng',
        nurseTitle: 'Cử nhân Điều dưỡng ĐH Y Dược Đà Nẵng',
        nursePhone: '0908 786 168',
        vitals: null
      }
    ]
  },
  {
    code: '#BK-4460',
    patientName: 'Nguyễn Văn An',
    service: 'Thay băng & cắt chỉ, Cho ăn qua ống Sonde (Gói 2 buổi)',
    nurseName: 'ĐD. Nguyễn Thị Ánh Hồng',
    nurseTitle: 'Cử nhân Điều dưỡng ĐH Y Dược Đà Nẵng',
    nursePhone: '0908 786 168',
    duration: 'Ca Sáng (07:00 – 12:00)',
    time: '07:00 – 12:00 (24/12 – 25/12/2026)',
    dateStr: '2026-12-24',
    timeRange: '07:00 – 12:00',
    addr: 'Lô 02-B2-05 Hoàng Trung Thông, Q. Liên Chiểu, TP. Đà Nẵng',
    notes: 'Bệnh nhân cần hỗ trợ bơm ăn qua ống sonde và thay băng',
    status: 'CONFIRMED',
    statusText: 'Sắp trực',
    amount: 800000,
    rating: 0,
    totalDays: 2,
    shiftCount: 2,
    pricePerShift: 400000,
    scheduleDays: [
      {
        dayIndex: 1,
        date: '2026-12-24',
        slot: '07:00 – 12:00',
        label: '24/12 (07:00 – 12:00)',
        status: 'UPCOMING',
        statusText: 'Sắp trực',
        nurseName: 'ĐD. Nguyễn Thị Ánh Hồng',
        nurseTitle: 'Cử nhân Điều dưỡng ĐH Y Dược Đà Nẵng',
        nursePhone: '0908 786 168',
        vitals: null
      },
      {
        dayIndex: 2,
        date: '2026-12-25',
        slot: '07:00 – 12:00',
        label: '25/12 (07:00 – 12:00)',
        status: 'UPCOMING',
        statusText: 'Sắp trực',
        nurseName: 'ĐD. Nguyễn Thị Ánh Hồng',
        nurseTitle: 'Cử nhân Điều dưỡng ĐH Y Dược Đà Nẵng',
        nursePhone: '0908 786 168',
        vitals: null
      }
    ]
  }];

let APPOINTMENTS_HISTORY = [];


let cart = [];

const WZ_NEXT = ['Tiếp tục: Chọn thời gian', 'Tiếp tục: Chọn điều dưỡng', 'Đặt ca y tá & Trao đổi lịch', 'Xác nhận đặt ca & Tiếp tục', 'XÁC NHẬN ĐẶT CA HOÀN TẤT'];
const B = {};

const $ = id => document.getElementById(id);
const fmt = n => n ? n.toLocaleString('vi-VN') : '0';
function escapeHtml(s) { return String(s || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

const DEFAULT_NEWS_DATABASE = [
  {
    id: 'news_1',
    title: 'Cẩm nang theo dõi sinh hiệu tại nhà: Nhận biết dấu hiệu nguy hiểm ở người cao tuổi',
    category: 'Cẩm nang điều dưỡng',
    catSlug: 'dieuduong',
    author: 'BS. CK1 Lê Hoàng Quân',
    authorRole: 'Cố vấn Chuyên môn BBCare',
    date: '08/10/2026',
    readTime: '5 phút đọc',
    views: 1850,
    status: 'PUBLISHED',
    img: '/images/common/blog_main.jpg',
    summary: 'Hướng dẫn chuẩn Bộ Y tế cách theo dõi 3 chỉ số sinh hiệu vàng: Huyết áp, nhịp tim và nồng độ SpO2 tại nhà, cùng các dấu hiệu cảnh báo cần gọi điều dưỡng can thiệp ngay lập tức.',
    content: `
      <h4><i class="fa-solid fa-heart-pulse"></i> 1. Tại sao cần đo sinh hiệu định kỳ cho người lớn tuổi?</h4>
      <p>Sinh hiệu (dấu hiệu sinh tồn) gồm Huyết áp, Nhịp mạch, Nhiệt độ và Độ bão hòa Oxy trong máu (SpO2). Ở người cao tuổi hoặc bệnh nhân sau phẫu thuật, các biến chứng tim mạch và suy hô hấp thường diễn biến âm thầm nhưng rất nhanh chóng.</p>
      <h4><i class="fa-solid fa-shield-halved"></i> 2. Các ngưỡng chỉ số an toàn chuẩn y khoa:</h4>
      <ul>
        <li><strong>Huyết áp tâm thu/tâm trương:</strong> Lý tưởng từ 110/70 đến 130/80 mmHg. Nếu huyết áp tâm thu > 160 mmHg hoặc < 90 mmHg, cần báo ngay cho nhân viên y tế hoặc bác sĩ phụ trách.</li>
        <li><strong>Nhịp tim (Mạch):</strong> Dao động từ 60 – 90 nhịp/phút lúc nghỉ ngơi. Nhịp đập không đều hoặc > 100 nhịp/phút cần được đo điện tim kiểm tra.</li>
        <li><strong>Nồng độ Oxy trong máu (SpO2):</strong> Trên 95% là bình thường. Nếu SpO2 tụt dưới 93%, bệnh nhân đang thiếu oxy tổ chức mô, cần cho thở oxy bổ sung và gọi cấp cứu.</li>
      </ul>
      <h4><i class="fa-solid fa-user-doctor"></i> 3. Lời khuyên vàng từ Điều dưỡng BBCare:</h4>
      <p>Nên đo sinh hiệu vào 2 thời điểm cố định: Buổi sáng sau khi thức dậy 30 phút và buổi tối trước khi đi ngủ. Ghi chép nhật ký theo dõi sinh hiệu vào Sổ sức khỏe điện tử để bác sĩ điều trị có cơ sở điều chỉnh liều lượng thuốc chính xác.</p>
    `
  },
  {
    id: 'news_2',
    title: 'Kỹ thuật rửa & thay băng vết mổ vô trùng tại nhà: Phòng ngừa nhiễm trùng chuẩn y khoa',
    category: 'Chăm sóc vết thương',
    catSlug: 'vetthuong',
    author: 'ĐĐ. Nguyễn Văn Minh',
    authorRole: 'Điều dưỡng Chuyên khoa Ngoại',
    date: '06/10/2026',
    readTime: '4 phút đọc',
    views: 1420,
    status: 'PUBLISHED',
    img: 'https://images.unsplash.com/photo-1584515933487-779824d29309?auto=format&fit=crop&q=80&w=1200',
    summary: 'Quy trình 5 bước thay băng rửa vết thương phẫu thuật, mổ đẻ, vết loét tì đè đúng kỹ thuật vô trùng vô khuẩn, bảo đảm miệng vết mổ nhanh liền sẹo.',
    content: `
      <h4><i class="fa-solid fa-triangle-exclamation"></i> 1. Nguy cơ nhiễm trùng vết mổ tại gia đình</h4>
      <p>Theo thống kê y tế, hơn 65% trường hợp nhiễm trùng vết mổ sau xuất viện xuất phát từ việc thay băng bằng dụng cụ không được hấp tiệt trùng hoặc thao tác tay trần của người nhà mà không mang găng vô khuẩn.</p>
      <h4><i class="fa-solid fa-clipboard-check"></i> 2. Quy tắc vô trùng tuyệt đối khi thay băng:</h4>
      <ul>
        <li>Rửa tay sát khuẩn 6 bước bằng dung dịch cồn y tế hoặc xà phòng trước khi chạm vào gạc.</li>
        <li>Chỉ dùng nước muối sinh lý NaCl 0.9% hoặc dung dịch Povidine pha loãng theo chỉ định, tuyệt đối không rắc thuốc bột lạ hay đắp lá cây lên vết khâu.</li>
        <li>Rửa từ trong mép vết thương ra ngoài theo một chiều, không lau ngược lại tránh lây nhiễm chéo vi khuẩn.</li>
        <li>Băng ép vừa phải, dùng gạc xốp vô trùng bảo vệ miệng vết mổ luôn khô ráo, thoáng khí.</li>
      </ul>
      <h4><i class="fa-solid fa-bell"></i> 3. Dấu hiệu cảnh báo nhiễm trùng cần can thiệp:</h4>
      <p>Nếu thấy vết mổ sưng tấy đỏ lan rộng, đau nhức tăng dần, rỉ dịch vàng đục hoặc người bệnh sốt trên 38°C, hãy liên hệ ngay dịch vụ chăm sóc vết thương tại nhà của BBCare để được xử lý vô khuẩn kịp thời.</p>
    `
  },
  {
    id: 'news_3',
    title: 'Hướng dẫn sử dụng bình Oxy và máy tạo Oxy an toàn tuyệt đối cho người suy hô hấp',
    category: 'Thở Oxy & Hồi sức',
    catSlug: 'oxy',
    author: 'ĐĐ. Phạm Thanh Hà',
    authorRole: 'Điều dưỡng Hồi sức Cấp cứu',
    date: '04/10/2026',
    readTime: '6 phút đọc',
    views: 2150,
    status: 'PUBLISHED',
    img: 'https://images.unsplash.com/photo-1584516150909-c43483ee7932?auto=format&fit=crop&q=80&w=1200',
    summary: 'Cách vận hành đồng hồ áp suất, điều chỉnh lưu lượng lít/phút, bảo quản bình oxy gia đình chống cháy nổ và cách chăm sóc đường thở khi người bệnh thở oxy dài ngày.',
    content: `
      <h4><i class="fa-solid fa-fire-extinguisher"></i> 1. Nguyên tắc an toàn phòng chống cháy nổ với bình Oxy:</h4>
      <ul>
        <li>Đặt bình oxy ở nơi thoáng mát, cách xa nguồn nhiệt, bếp gas và ổ cắm điện ít nhất 3 mét.</li>
        <li>Tuyệt đối không hút thuốc lá hoặc thắp nhang trong phòng bệnh nhân đang thở oxy.</li>
        <li>Bình phải được cố định trên giá đỡ chuyên dụng, tránh đổ ngã làm gãy van áp lực cao.</li>
      </ul>
      <h4><i class="fa-solid fa-lungs"></i> 2. Cách điều chỉnh lưu lượng thở đúng y lệnh:</h4>
      <p>Chỉ cho thở đúng lưu lượng lít/phút mà bác sĩ chỉ định (thường từ 1.5 đến 3 lít/phút đối với ống thở gọng kính Canula). Thở quá liều oxy trong thời gian dài có thể gây ức chế trung tâm hô hấp ở bệnh nhân COPD.</p>
      <h4><i class="fa-solid fa-droplet"></i> 3. Làm ẩm đường thở tránh rát mũi:</h4>
      <p>Bình tạo ẩm phải luôn có nước cất hoặc nước tinh khiết ở mức giữa vạch Min và Max để tránh làm khô rát niêm mạc mũi họng của người bệnh.</p>
    `
  },
  {
    id: 'news_4',
    title: 'Chăm sóc dinh dưỡng cho bệnh nhân ăn qua ống Sonde dạ dày: Những điều cấm kỵ',
    category: 'Nhi & Dinh dưỡng',
    catSlug: 'dinhduong',
    author: 'ĐĐ. Trần Thị Lan',
    authorRole: 'Điều dưỡng Nhi & Nội khoa',
    date: '02/10/2026',
    readTime: '5 phút đọc',
    views: 1680,
    status: 'PUBLISHED',
    img: 'https://images.unsplash.com/photo-1576765608622-067973a79f53?auto=format&fit=crop&q=80&w=1200',
    summary: 'Quy trình kiểm tra vị trí ống thông dạ dày trước khi bơm thức ăn, tư thế nằm của người bệnh, nhiệt độ thức ăn và cách phòng tránh trào ngược hít sặc vào phổi.',
    content: `
      <h4><i class="fa-solid fa-stethoscope"></i> 1. Kiểm tra vị trí ống trước mỗi cữ ăn:</h4>
      <p>Luôn dùng bơm tiêm hút dịch dạ dày kiểm tra hoặc bơm 20ml khí nghe tiếng ùng ục ở vùng thượng vị để đảm bảo ống vẫn nằm đúng trong dạ dày, không bị tuột vào khí quản.</p>
      <h4><i class="fa-solid fa-bed"></i> 2. Tư thế chuẩn khi bơm thức ăn:</h4>
      <p>Nâng đầu giường hoặc kê gối cao từ 30 – 45 độ trong suốt quá trình ăn và giữ nguyên tư thế đó ít nhất 45 phút sau khi ăn để chống trào ngược thức ăn vào phổi gây viêm phổi hít sặc nguy hiểm.</p>
      <h4><i class="fa-solid fa-bottle-water"></i> 3. Tráng ống sạch sẽ:</h4>
      <p>Bơm tráng ống bằng 30 – 50ml nước ấm chín sau mỗi bữa ăn hoặc sau khi uống thuốc để tránh tắc ống và ngăn ngừa vi khuẩn lên men ôi thiu trong lòng ống.</p>
    `
  },
  {
    id: 'news_5',
    title: 'Quy tắc "3 Giờ Vàng" sơ cứu bệnh nhân đột quỵ tai biến mạch máu não tại gia đình',
    category: 'Sơ cấp cứu khẩn cấp',
    catSlug: 'socapcuu',
    author: 'BS. Đặng Quốc Bảo',
    authorRole: 'Bác sĩ Cấp cứu Ngoại viện',
    date: '29/09/2026',
    readTime: '7 phút đọc',
    views: 3410,
    status: 'PUBLISHED',
    img: 'https://images.unsplash.com/photo-1516549655169-df83a0774514?auto=format&fit=crop&q=80&w=1200',
    summary: 'Nhận diện quy tắc FAST trong chẩn đoán sớm đột quỵ, những việc nên làm và những sai lầm chết người (như cạo gió, chích máu đầu ngón tay) cần tuyệt đối tránh.',
    content: `
      <h4><i class="fa-solid fa-stopwatch"></i> 1. Nhận biết đột quỵ bằng quy tắc FAST:</h4>
      <ul>
        <li><strong>F (Face - Khuôn mặt):</strong> Miệng méo, nhân trung lệch sang một bên, một bên mặt bị xệ.</li>
        <li><strong>A (Arm - Tay):</strong> Một bên tay yếu, rơi thõng, không giơ lên song song được so với tay còn lại.</li>
        <li><strong>S (Speech - Giọng nói):</strong> Nói ngọng, phát âm khó khăn hoặc không nói được từ tròn vành rõ chữ.</li>
        <li><strong>T (Time - Thời gian):</strong> Gọi ngay cấp cứu 115 hoặc xe cấp cứu BBCare để đưa đến bệnh viện có đơn vị đột quỵ trong vòng 3 - 4.5 giờ vàng.</li>
      </ul>
      <h4><i class="fa-solid fa-ban"></i> 2. Những việc TUYỆT ĐỐI KHÔNG LÀM:</h4>
      <p>Không cạo gió, không chích lể 10 đầu ngón tay, không cho uống thuốc hạ áp ngậm dưới lưỡi hoặc uống nước/ăn cháo vì có thể gây sặc tắc đường thở dẫn đến tử vong ngay lập tức.</p>
    `
  },
  {
    id: 'news_6',
    title: 'Các bài tập vận động thụ động & phục hồi chức năng sau mổ xương khớp tại nhà',
    category: 'Phục hồi chức năng',
    catSlug: 'phuchoi',
    author: 'BS. CK1 Lê Hoàng Quân',
    authorRole: 'Chuyên gia Vật lý Trị liệu',
    date: '25/09/2026',
    readTime: '5 phút đọc',
    views: 1290,
    status: 'PUBLISHED',
    img: 'https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&q=80&w=1200',
    summary: 'Hướng dẫn các động tác xoa bóp, gập duỗi khớp gối, khớp háng và bài tập ngồi dậy an toàn cho bệnh nhân phẫu thuật gãy xương, thay khớp nhân tạo.',
    content: `
      <h4><i class="fa-solid fa-person-walking"></i> 1. Tầm quan trọng của vận động sớm:</h4>
      <p>Bệnh nhân nằm bất động quá 48 giờ sau mổ dễ đối mặt với nguy cơ huyết khối tĩnh mạch sâu, cứng khớp và teo cơ. Vận động thụ động nhẹ nhàng do kỹ thuật viên hướng dẫn giúp tăng lưu thông tuần hoàn máu.</p>
      <h4><i class="fa-solid fa-arrows-up-down"></i> 2. Bài tập cổ chân và ngón chân:</h4>
      <p>Gập duỗi mu bàn chân 20 lần mỗi giờ giúp bơm tĩnh mạch ngoại biên hoạt động, ngăn ngừa phù nề cẳng chân và chống cục máu đông.</p>
      <h4><i class="fa-solid fa-repeat"></i> 3. Kỹ thuật xoay trở tư thế:</h4>
      <p>Thay đổi tư thế nằm nghiêng trái, nghiêng phải 2 giờ một lần, chèn gối mềm ở các điểm tì đè (xương cùng cụt, gót chân, mắt cá) để chống loét ép da.</p>
    `
  },
  {
    id: 'news_7',
    title: 'Cẩm nang tắm bé sơ sinh & chăm sóc rốn đúng chuẩn y khoa cho mẹ mới sinh',
    category: 'Nhi & Dinh dưỡng',
    catSlug: 'dinhduong',
    author: 'ĐĐ. Nguyễn Thị Ánh Hồng',
    authorRole: 'Điều dưỡng Trưởng Chăm sóc Mẹ & Bé',
    date: '22/09/2026',
    readTime: '6 phút đọc',
    views: 2430,
    status: 'PUBLISHED',
    img: 'https://images.unsplash.com/photo-1555252333-9f8e92e65df9?auto=format&fit=crop&q=80&w=1200',
    summary: 'Hướng dẫn mẹ bỉm nhiệt độ nước tắm chuẩn 37-38 độ C, thao tác bế đỡ bé an toàn và quy trình sát khuẩn cuống rốn tránh nhiễm trùng uốn ván sơ sinh.',
    content: `
      <h4><i class="fa-solid fa-baby"></i> 1. Chuẩn bị phòng tắm và nhiệt độ nước:</h4>
      <p>Phòng tắm phải kín gió, nhiệt độ phòng duy trì 28-30 độ C. Nước tắm nên ở mức 37-38 độ C (dùng nhiệt kế đo hoặc thử bằng mặt trong cổ tay của người lớn).</p>
      <h4><i class="fa-solid fa-hands-holding-child"></i> 2. Chăm sóc cuống rốn sơ sinh:</h4>
      <p>Sau khi tắm xong, dùng gạc vô trùng thấm khô rốn. Sát khuẩn gốc rốn bằng dung dịch cồn y tế hoặc Povidine 10% từ trong ra ngoài. Để hở rốn thoáng mát, không băng kín để rốn nhanh khô và tự rụng tự nhiên.</p>
    `
  },
  {
    id: 'news_8',
    title: 'Giải pháp cải thiện giấc ngủ sâu cho người cao tuổi không dùng thuốc tây',
    category: 'Cẩm nang điều dưỡng',
    catSlug: 'dieuduong',
    author: 'ĐĐ. Trần Thị Lan',
    authorRole: 'Điều dưỡng Chuyên khoa Nội',
    date: '18/09/2026',
    readTime: '5 phút đọc',
    views: 1980,
    status: 'PUBLISHED',
    img: '/images/common/blog_sleep.jpg',
    summary: 'Phương pháp ngâm chân nước ấm thảo dược, bài tập thở 4-7-8 thư giãn hệ thần kinh và cách điều chỉnh ánh sáng giúp người già dễ đi vào giấc ngủ tự nhiên.',
    content: `
      <h4><i class="fa-solid fa-moon"></i> 1. Lý do người lớn tuổi thường xuyên mất ngủ:</h4>
      <p>Sự suy giảm hormone melatonin tự nhiên theo tuổi tác cộng với các cơn đau xương khớp ban đêm khiến người cao tuổi thường trằn trọc, ngủ chập chờn và dễ thức giấc giữa đêm.</p>
      <h4><i class="fa-solid fa-spa"></i> 2. Liệu pháp ngâm chân thảo dược trước giờ ngủ:</h4>
      <p>Ngâm chân nước ấm (khoảng 40 độ C) cùng gừng tươi và muối hạt trong 15-20 phút trước khi đi ngủ giúp giãn mao mạch, kích thích tuần hoàn máu và làm dịu hệ thần kinh trung ương.</p>
    `
  }
];

// Hàm lấy toàn bộ danh sách bài viết (kết hợp mặc định + bài viết do Admin thêm/sửa/xóa qua localStorage)
function getNewsDatabase() {
  if (typeof localStorage === 'undefined') return DEFAULT_NEWS_DATABASE;
  try {
    const raw = localStorage.getItem('bbcare_blogs_custom');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        parsed.forEach(item => {
          if (item && item.id === 'news_1' && (String(item.img).includes('1584515979956') || !item.img)) {
            item.img = '/images/common/blog_main.jpg';
          }
          if (item && item.id === 'news_8' && (String(item.img).includes('1512496015851') || !item.img)) {
            item.img = '/images/common/blog_sleep.jpg';
          }
        });
        return parsed;
      }
    }
  } catch (e) {
    console.error('Lỗi đọc bbcare_blogs_custom:', e);
  }
  return DEFAULT_NEWS_DATABASE;
}

// Lưu danh sách bài viết vào localStorage
function saveNewsDatabase(list) {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem('bbcare_blogs_custom', JSON.stringify(list));
    localStorage.setItem('bbcare_blogs_updated', String(Date.now()));
  } catch (e) {
    console.error('Lỗi lưu bbcare_blogs_custom:', e);
  }
}

// Biến NEWS_DATABASE luôn phản ánh dữ liệu mới nhất
let NEWS_DATABASE = getNewsDatabase();

// Đăng ký toàn cục
if (typeof window !== 'undefined') {
  window.getNewsDatabase = getNewsDatabase;
  window.saveNewsDatabase = saveNewsDatabase;
  window.NEWS_DATABASE = NEWS_DATABASE;
}



// =========================================================
// QUẢN LÝ PHÂN TÁCH HỒ SƠ ĐẶT CA THEO TỪNG TÀI KHOẢN (MULTI-USER)
// =========================================================
function getCurrentUserEmail() {
  if (typeof localStorage === 'undefined') return '';
  return (localStorage.getItem('bbcare_user_email') || localStorage.getItem('bbcare_client_email') || localStorage.getItem('loggedUserEmail') || (typeof currentUser !== 'undefined' && currentUser ? currentUser.email : '') || '').trim().toLowerCase();
}

function getCurrentUserPhone() {
  if (typeof localStorage === 'undefined') return '';
  return (localStorage.getItem('bbcare_user_phone') || localStorage.getItem('bbcare_client_phone') || localStorage.getItem('loggedUserPhone') || (typeof currentUser !== 'undefined' && currentUser ? currentUser.phone : '') || '').replace(/[^0-9]/g, '');
}

function getCurrentUserName() {
  if (typeof localStorage === 'undefined') return '';
  return (localStorage.getItem('bbcare_user_name') || localStorage.getItem('bbcare_client_name') || localStorage.getItem('bbcare_customer_persistent_name') || localStorage.getItem('loggedUserName') || (typeof currentUser !== 'undefined' && currentUser ? currentUser.name : '') || '').trim();
}

// Kiểm tra xem hiện tại có phải đang đăng nhập bằng tài khoản mẫu của ông Nguyễn Văn An không
function isDefaultDemoUser() {
  if (typeof localStorage === 'undefined') return false;
  const isLoggedIn = (typeof isCustomerAuthenticated === 'function') ? isCustomerAuthenticated() : (localStorage.getItem('bbcare_logged_in') === 'true');
  if (!isLoggedIn) return false;
  const email = (typeof getCurrentUserEmail === 'function' ? getCurrentUserEmail() : (localStorage.getItem('bbcare_user_email') || '')).trim().toLowerCase();
  const name = (typeof getCurrentUserName === 'function' ? getCurrentUserName() : (localStorage.getItem('bbcare_user_name') || '')).trim().toLowerCase();
  const phone = (typeof getCurrentUserPhone === 'function' ? getCurrentUserPhone() : (localStorage.getItem('bbcare_user_phone') || '')).replace(/[^0-9]/g, '');

  if (email === 'khachhang@gmail.com' || email === 'nguyenvanan@gmail.com') return true;
  if (email.includes('nguyenvanan') && !email.includes('bao') && !email.includes('anhtra')) return true;
  if ((name === 'nguyễn văn an' || name === 'nguyen van an') && phone === '0908786168') return true;
  return false;
}

// Kiểm tra ca trực có thuộc về tài khoản người dùng đang đăng nhập hay không
function isAppointmentForCurrentUser(appt) {
  if (!appt) return false;
  const isLoggedIn = (typeof localStorage !== 'undefined' && localStorage.getItem('bbcare_logged_in') === 'true');
  // CHƯA ĐĂNG NHẬP: KHÔNG HIỂN THỊ BẤT KỲ CA NÀO
  if (!isLoggedIn) return false;

  const aEmail = (appt.userEmail || (appt.user ? appt.user.email : '') || '').trim().toLowerCase();
  const aPhone = (appt.patientPhone || appt.phone || (appt.user ? appt.user.phone : '') || '').replace(/[^0-9]/g, '');
  const aName = (appt.patientName || (appt.user ? appt.user.fullName : '') || '').trim().toLowerCase();
  const aCode = (appt.code || '').replace(/#/g, '').trim().toUpperCase();

  // 1. Nếu là tài khoản mẫu của Nguyễn Văn An:
  if (isDefaultDemoUser()) {
    if (aEmail === 'khachhang@gmail.com' || aEmail === 'nguyenvanan@gmail.com') return true;
    if (aPhone === '0908786168') return true;
    if (aName.includes('nguyễn văn an') || aName.includes('nguyen van an')) return true;
    if (['APP-101', 'APP-102', 'BK-8821', 'BK-8819', 'BK-8825'].includes(aCode)) return true;
    if (!aEmail && !aPhone) return true; // Các ca mẫu cũ mặc định gắn cho An
    return false;
  }

  // 2. Nếu là TÀI KHOẢN KHÁC (khác Nguyễn Văn An):
  // Tuyệt đối KHÔNG hiển thị các ca mẫu của Nguyễn Văn An!
  if (aName.includes('nguyễn văn an') || aName.includes('nguyen van an')) return false;
  if (aPhone === '0908786168') return false;
  if (aEmail === 'khachhang@gmail.com' || aEmail === 'nguyenvanan@gmail.com') return false;
  if (['APP-101', 'APP-102', 'BK-8821', 'BK-8819', 'BK-8825'].includes(aCode)) return false;

  const curEmail = (typeof getCurrentUserEmail === 'function' ? getCurrentUserEmail() : (localStorage.getItem('bbcare_user_email') || '')).trim().toLowerCase();
  const curPhone = (typeof getCurrentUserPhone === 'function' ? getCurrentUserPhone() : (localStorage.getItem('bbcare_user_phone') || '')).replace(/[^0-9]/g, '');
  const curName = (typeof getCurrentUserName === 'function' ? getCurrentUserName() : (localStorage.getItem('bbcare_user_name') || '')).trim().toLowerCase();
  const aContact = (appt.contactPerson || '').trim().toLowerCase();

  // Ca vừa đặt trong phiên này của user
  if (appt.isLiveUserBooking) return true;
  // Khớp Email
  if (curEmail && aEmail && aEmail === curEmail) return true;
  // Khớp Số điện thoại
  if (curPhone && aPhone && curPhone === aPhone && curPhone !== '0908786168') return true;
  // Khớp Người liên hệ hoặc Người bệnh (chỉ khớp nếu ca không có email của user khác)
  if (!aEmail || aEmail === curEmail) {
    if (curName && aContact && (aContact.includes(curName) || curName.includes(aContact))) return true;
    if (curName && aName && !aName.includes('nguyễn văn an') && (aName.includes(curName) || curName.includes(aName))) return true;
  }

  return false;
}

// Lấy danh sách ca trực dành riêng cho tài khoản người dùng hiện tại
function getUserAppointments() {
  const isLoggedIn = (typeof localStorage !== 'undefined' && localStorage.getItem('bbcare_logged_in') === 'true');
  if (!isLoggedIn) return []; // CHƯA ĐĂNG NHẬP -> TRỐNG TRƠN 100%!
  const all = (typeof APPOINTMENTS_HISTORY !== 'undefined' && Array.isArray(APPOINTMENTS_HISTORY))
    ? APPOINTMENTS_HISTORY
    : (typeof loadStoredAppointments === 'function' ? loadStoredAppointments() : []);
  return all.filter(isAppointmentForCurrentUser);
}

// Kiểm tra đơn hàng thiết bị / mua hàng có thuộc về tài khoản người dùng đang đăng nhập hay không
function isEquipmentOrderForCurrentUser(order) {
  if (!order) return false;
  const isLoggedIn = (typeof localStorage !== 'undefined' && localStorage.getItem('bbcare_logged_in') === 'true');
  if (!isLoggedIn) return false; // CHƯA ĐĂNG NHẬP -> TRỐNG TRƠN 100%!
  if (isDefaultDemoUser()) return true;

  const curPhone = getCurrentUserPhone();
  const curName = getCurrentUserName();
  const oPhone = (order.customerPhone || '').replace(/[^0-9]/g, '');
  const oName = (order.customerName || '').trim().toLowerCase();

  if (curPhone && oPhone && curPhone === oPhone) return true;
  if (curName && oName && (oName.includes(curName) || curName.includes(oName))) return true;
  return false;
}

// Lấy danh sách đơn hàng thiết bị / mua hàng dành riêng cho tài khoản người dùng hiện tại
function getUserEquipmentOrders() {
  const isLoggedIn = (typeof localStorage !== 'undefined' && localStorage.getItem('bbcare_logged_in') === 'true');
  if (!isLoggedIn) return []; // CHƯA ĐĂNG NHẬP -> TRỐNG TRƠN 100%!
  const all = (typeof USER_EQUIPMENT_ORDERS !== 'undefined' && Array.isArray(USER_EQUIPMENT_ORDERS))
    ? USER_EQUIPMENT_ORDERS
    : (typeof loadStoredEquipmentOrders === 'function' ? loadStoredEquipmentOrders() : []);
  return all.filter(isEquipmentOrderForCurrentUser);
}

if (typeof window !== 'undefined') {
  window.getCurrentUserEmail = getCurrentUserEmail;
  window.getCurrentUserPhone = getCurrentUserPhone;
  window.getCurrentUserName = getCurrentUserName;
  window.isDefaultDemoUser = isDefaultDemoUser;
  window.isAppointmentForCurrentUser = isAppointmentForCurrentUser;
  window.getUserAppointments = getUserAppointments;
  window.isEquipmentOrderForCurrentUser = isEquipmentOrderForCurrentUser;
  window.getUserEquipmentOrders = getUserEquipmentOrders;
}

// =========================================================
// HỆ THỐNG ĐỒNG BỘ DỮ LIỆU LIÊN THÔNG (REAL-TIME LOCALSTORAGE)
// =========================================================
function loadStoredAppointments() {
  if (typeof localStorage === 'undefined') return APPOINTMENTS_HISTORY;
  try {
    const isLogged = localStorage.getItem('bbcare_logged_in') === 'true';
    if (!isLogged) {
      APPOINTMENTS_HISTORY = [];
      if (typeof window !== 'undefined') window.APPOINTMENTS_HISTORY = [];
      return [];
    }

    const isAn = (typeof isDefaultDemoUser === 'function') ? isDefaultDemoUser() : false;
    const raw = localStorage.getItem(getApptStorageKey());
    let stored = null;
    if (raw) {
      try { stored = JSON.parse(raw); } catch (_) { }
    }

    if (isAn) {
      // Đảm bảo dữ liệu ca của khách hàng Nguyễn Văn An luôn luôn được khôi phục đầy đủ 100% khi đăng nhập An
      const isRestored = localStorage.getItem('bbcare_an_restored_v7');
      if (!isRestored || !Array.isArray(stored) || stored.length === 0) {
        APPOINTMENTS_HISTORY = JSON.parse(JSON.stringify(DEFAULT_AN_APPOINTMENTS));
        localStorage.setItem(getApptStorageKey(), JSON.stringify(APPOINTMENTS_HISTORY));
        localStorage.setItem('bbcare_an_restored_v7', 'true');
        localStorage.removeItem('bbcare_clear_appointments_v3');
      } else {
        let cancelledList = [];
        try {
          cancelledList = JSON.parse(localStorage.getItem('bbcare_cancelled_appt_codes') || '[]');
        } catch (_) { }

        // Dọn dẹp dứt điểm các mã ca test đã hủy/hoàn tiền theo yêu cầu người dùng
        const purgeTestCodes = ['BK-6902', 'BK-7704', 'BK-6111', 'BK-8841', 'BK-4282', 'BK-1999', 'BK-9356'];
        APPOINTMENTS_HISTORY = APPOINTMENTS_HISTORY.filter(a => {
          const c = (a.code || '').replace(/#/g, '').trim().toUpperCase();
          return !purgeTestCodes.includes(c);
        });
        try {
          ['bbcare_appointments_db', 'bbcare_appointments_history_an'].forEach(k => {
            const raw = localStorage.getItem(k);
            if (raw) {
              const list = JSON.parse(raw);
              if (Array.isArray(list)) {
                const filtered = list.filter(x => !purgeTestCodes.includes((x.code || '').replace(/#/g, '').trim().toUpperCase()));
                localStorage.setItem(k, JSON.stringify(filtered));
              }
            }
          });
        } catch(_) {}

        DEFAULT_AN_APPOINTMENTS.forEach(defAppt => {
          const cleanDefCode = defAppt.code.replace(/#/g, '').trim().toLowerCase();
          const cleanNoPrefix = cleanDefCode.replace(/^bk-/, '');
          const isCancelled = cancelledList.includes(cleanDefCode) || cancelledList.includes(cleanNoPrefix);
          if (isCancelled) return;

          const exists = (stored || []).some(a => {
            if (!a || !a.code) return false;
            const aCode = a.code.replace(/#/g, '').trim().toLowerCase();
            return aCode === cleanDefCode || aCode.replace(/^bk-/, '') === cleanNoPrefix;
          });

          if (!exists) {
            if (!stored) stored = [];
            stored.push(JSON.parse(JSON.stringify(defAppt)));
          }
        });

        APPOINTMENTS_HISTORY = (stored || []).filter(a => {
          if (!a) return false;
          const st = String(a.status || '').toLowerCase();
          if (st === 'rejected' || st === 'cancelled' || st === 'da_huy') return false;
          const ac = String(a.code || '').replace(/#/g, '').trim().toLowerCase();
          const ai = String(a.id || '').toLowerCase();
          if (ac && (cancelledList.includes(ac) || cancelledList.includes(ac.replace(/^bk-/, '')))) return false;
          if (ai && cancelledList.includes(ai)) return false;
          if (ac && localStorage.getItem('bbcare_nurse_rejected_' + ac) === 'true') return false;
          if (ai && localStorage.getItem('bbcare_nurse_rejected_' + ai) === 'true') return false;
          return true;
        });
        localStorage.setItem(getApptStorageKey(), JSON.stringify(APPOINTMENTS_HISTORY));
      }
    } else {
      // TÀI KHOẢN NGƯỜI DÙNG KHÁC:
      // Lọc sạch triệt để mọi ca của Nguyễn Văn An và các ca đã từ chối / chưa tiếp nhận
      let cancelledListOther = [];
      try {
        cancelledListOther = JSON.parse(localStorage.getItem('bbcare_cancelled_appt_codes') || '[]');
      } catch (_) { }
      if (Array.isArray(stored)) {
        stored = stored.filter(a => {
          if (!isAppointmentForCurrentUser(a)) return false;
          const st = String(a.status || '').toLowerCase();
          if (st === 'rejected' || st === 'cancelled' || st === 'da_huy') return false;

          let sDays = a.scheduleDays;
          const hasActive = Array.isArray(sDays) && sDays.some(d => {
            const dst = String(d.status || '').trim().toLowerCase();
            return dst !== 'cancelled' && dst !== 'da_huy' && dst !== 'cancel' && dst !== 'compensated';
          });

          if (!hasActive) {
            const ac = String(a.code || '').replace(/#/g, '').trim().toLowerCase();
            const ai = String(a.id || '').toLowerCase();
            if (ac && (cancelledListOther.includes(ac) || cancelledListOther.includes(ac.replace(/^bk-/, '')))) return false;
            if (ai && cancelledListOther.includes(ai)) return false;
            if (ac && localStorage.getItem('bbcare_nurse_rejected_' + ac) === 'true') return false;
            if (ai && localStorage.getItem('bbcare_nurse_rejected_' + ai) === 'true') return false;
          }
          return true;
        });
      } else {
        stored = [];
      }
      APPOINTMENTS_HISTORY = stored;
      localStorage.setItem(getApptStorageKey(), JSON.stringify(APPOINTMENTS_HISTORY));
    }
  } catch (e) {
    console.error('Error loading appointments:', e);
    APPOINTMENTS_HISTORY = isDefaultDemoUser() ? JSON.parse(JSON.stringify(DEFAULT_AN_APPOINTMENTS)) : [];
  }
  if (typeof window !== 'undefined') {
    window.APPOINTMENTS_HISTORY = APPOINTMENTS_HISTORY;
  }
  return APPOINTMENTS_HISTORY;
}

function saveStoredAppointments() {
  if (typeof localStorage === 'undefined') return;
  try {
    const key = (typeof getApptStorageKey === 'function') ? getApptStorageKey() : 'bbcare_appointments_db';
    localStorage.setItem(key, JSON.stringify(APPOINTMENTS_HISTORY));
    localStorage.setItem('bbcare_appointments_db', JSON.stringify(APPOINTMENTS_HISTORY));
    localStorage.setItem('bbcare_appointments_history_an', JSON.stringify(APPOINTMENTS_HISTORY));
  } catch (e) { console.error(e); }
}

function loadStoredEquipmentOrders() {
  if (typeof localStorage === 'undefined') return USER_EQUIPMENT_ORDERS;
  try {
    const isLogged = localStorage.getItem('bbcare_logged_in') === 'true';
    if (!isLogged) {
      USER_EQUIPMENT_ORDERS = [];
      if (typeof window !== 'undefined') window.USER_EQUIPMENT_ORDERS = [];
      return [];
    }

    // Dọn dẹp storage mock cũ
    localStorage.removeItem('bbcare_equipment_orders_db');
    localStorage.removeItem('bbcare_equipment_orders');
    localStorage.removeItem('bbcare_equipment_orders_v3');

    const raw = localStorage.getItem('bbcare_equipment_orders_v4');
    if (raw) {
      USER_EQUIPMENT_ORDERS = JSON.parse(raw);
      if (Array.isArray(USER_EQUIPMENT_ORDERS)) {
        USER_EQUIPMENT_ORDERS.forEach(item => {
          if (item.type === 'RENT') {
            const st = String(item.status || '').toUpperCase();
            if (st === 'RETURNED' || st === 'COMPLETED' || item.returnStatus === 'CONFIRMED') {
              item.status = 'RETURNED';
            } else if (!['PENDING', 'PENDING_APPROVAL', 'DELIVERING', 'WAITING_RETURN', 'ACTIVE_RENT', 'ACTIVE_RENTING'].includes(st)) {
              item.status = 'ACTIVE_RENT';
            }
          }
        });
      }
    } else {
      USER_EQUIPMENT_ORDERS = [];
      localStorage.setItem('bbcare_equipment_orders_v4', JSON.stringify(USER_EQUIPMENT_ORDERS));
    }
  } catch (e) { console.error(e); }
  return USER_EQUIPMENT_ORDERS;
}

function saveStoredEquipmentOrders(customList) {
  if (typeof localStorage === 'undefined') return;
  try {
    const toSave = (customList && Array.isArray(customList)) ? customList : USER_EQUIPMENT_ORDERS;
    localStorage.setItem('bbcare_equipment_orders_v4', JSON.stringify(toSave));
    localStorage.setItem('bbcare_equipment_orders_v3', JSON.stringify(toSave));
  } catch (e) { console.error(e); }
}

// =========================================================
// QUẢN LÝ PHẢN HỒI & KHIẾU NẠI KHÁCH HÀNG (FEEDBACKS DB)
// =========================================================
let FEEDBACKS_DATABASE = [
  {
    id: 'FB-201',
    customerName: 'Anh Nguyễn Minh Khang',
    customerPhone: '0905 112 999',
    targetRef: 'Ca trực #CA-8876 (ĐD. Minh)',
    content: 'Điều dưỡng tới trễ 10 phút do kẹt xe nhưng thao tác thay băng rất cẩn thận, dặn dò gia đình kỹ lưỡng.',
    rating: 4,
    category: 'Góp ý dịch vụ',
    status: 'pending',
    createdAt: '10/10/2026 14:20'
  }
];

function loadStoredFeedbacks() {
  if (typeof localStorage === 'undefined') return FEEDBACKS_DATABASE;
  try {
    const raw = localStorage.getItem('bbcare_feedbacks_db');
    if (raw) {
      FEEDBACKS_DATABASE = JSON.parse(raw);
    } else {
      localStorage.setItem('bbcare_feedbacks_db', JSON.stringify(FEEDBACKS_DATABASE));
    }
  } catch (e) { console.error(e); }
  return FEEDBACKS_DATABASE;
}

function saveStoredFeedbacks() {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem('bbcare_feedbacks_db', JSON.stringify(FEEDBACKS_DATABASE));
  } catch (e) { console.error(e); }
}

function addNewFeedback(data) {
  loadStoredFeedbacks();
  const newId = 'FB-' + (Math.floor(200 + Math.random() * 800));
  const newFb = {
    id: newId,
    customerName: data.customerName || (typeof currentUser !== 'undefined' && currentUser ? currentUser.name : 'Khách hàng BBCare'),
    customerPhone: data.customerPhone || (typeof currentUser !== 'undefined' && currentUser ? currentUser.phone : '0908786168'),
    targetRef: data.targetRef || 'Dịch vụ y tế chăm sóc tại nhà',
    content: data.content || '',
    rating: Number(data.rating) || 5,
    category: data.category || 'Góp ý dịch vụ',
    status: 'pending',
    createdAt: new Date().toLocaleDateString('vi-VN') + ' ' + new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
  };
  FEEDBACKS_DATABASE.unshift(newFb);
  saveStoredFeedbacks();
  return newFb;
}


// =========================================================
// QUẢN LÝ KHO SẢN PHẨM & THIẾT BỊ Y TẾ (PRODUCTS DB)
// =========================================================
function loadStoredProducts() {
  if (typeof localStorage === 'undefined') return PRODUCTS;
  try {
    const raw = localStorage.getItem('bbcare_products_db');
    if (raw) {
      const customProds = JSON.parse(raw);
      if (Array.isArray(customProds)) {
        customProds.forEach(cp => {
          const idx = PRODUCTS.findIndex(p => p.id === cp.id);
          if (idx >= 0) {
            PRODUCTS[idx] = cp;
          } else {
            PRODUCTS.unshift(cp);
          }
        });
      }
    } else {
      localStorage.setItem('bbcare_products_db', JSON.stringify([]));
    }
  } catch (e) { console.error('loadStoredProducts error:', e); }
  return PRODUCTS;
}

function saveStoredProducts() {
  if (typeof localStorage === 'undefined') return;
  try {
    const customProds = PRODUCTS.filter(p => p.isCustomAdded);
    localStorage.setItem('bbcare_products_db', JSON.stringify(customProds));
  } catch (e) { console.error('saveStoredProducts error:', e); }
}

function addNewProduct(prodData) {
  loadStoredProducts();
  const newProd = {
    id: prodData.id || ('prod_' + Date.now()),
    cat: prodData.cat || 'hohap',
    title: prodData.title || prodData.name || 'Thiết bị y tế mới',
    full: prodData.full || prodData.title || prodData.name || 'Thiết bị y tế BBCare',
    desc: prodData.desc || 'Thiết bị y tế chính hãng đạt chuẩn chất lượng phục vụ chăm sóc tại nhà.',
    tag: prodData.tag || 'Thiết bị y tế',
    hasDualAction: prodData.hasDualAction !== false,
    rentPrice: Number(prodData.rentPrice) || 200000,
    rentText: prodData.rentText || ((Number(prodData.rentPrice) || 200000).toLocaleString('vi-VN') + ' VNĐ / ngày'),
    buyPrice: Number(prodData.buyPrice) || 2500000,
    buyText: prodData.buyText || ((Number(prodData.buyPrice) || 2500000).toLocaleString('vi-VN') + ' VNĐ'),
    price: Number(prodData.buyPrice || prodData.price) || 2500000,
    priceText: prodData.buyText || ((Number(prodData.buyPrice || prodData.price) || 2500000).toLocaleString('vi-VN') + ' VNĐ'),
    img: prodData.img || 'https://images.unsplash.com/photo-1584362917165-526a968579e8?auto=format&fit=crop&q=80&w=600',
    stock: Number(prodData.stock) || 10,
    isCustomAdded: true
  };

  const existingIdx = PRODUCTS.findIndex(p => p.id === newProd.id);
  if (existingIdx >= 0) {
    PRODUCTS[existingIdx] = newProd;
  } else {
    PRODUCTS.unshift(newProd);
  }
  saveStoredProducts();

  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
    try {
      window.dispatchEvent(new CustomEvent('bbcare_products_updated', { detail: newProd }));
    } catch (_) { }
  }
  return newProd;
}

loadStoredAppointments();
loadStoredEquipmentOrders();
loadStoredFeedbacks();
loadStoredProducts();

if (typeof window !== 'undefined') {
  window.$ = $;
  window.fmt = fmt;
  window.escapeHtml = escapeHtml;
  window.APPOINTMENTS_HISTORY = APPOINTMENTS_HISTORY;
  window.USER_EQUIPMENT_ORDERS = USER_EQUIPMENT_ORDERS;
  window.FEEDBACKS_DATABASE = FEEDBACKS_DATABASE;
  window.NEWS_DATABASE = NEWS_DATABASE;
  window.PRODUCTS = PRODUCTS;
  window.NURSES_DATABASE = NURSES_DATABASE;
  window.loadStoredAppointments = loadStoredAppointments;
  window.saveStoredAppointments = saveStoredAppointments;
  window.loadStoredEquipmentOrders = loadStoredEquipmentOrders;
  window.saveStoredEquipmentOrders = saveStoredEquipmentOrders;
  window.loadStoredFeedbacks = loadStoredFeedbacks;
  window.saveStoredFeedbacks = saveStoredFeedbacks;
  window.addNewFeedback = addNewFeedback;
  window.loadStoredProducts = loadStoredProducts;
  window.saveStoredProducts = saveStoredProducts;
  window.addNewProduct = addNewProduct;
}


// =========================================================
// ĐỒNG BỘ DỮ LIỆU TOÀN DIỆN VỚI SQL SERVER (bbcare_db)
// =========================================================
async function syncProductsFromSql() {
  try {
    const res = await fetch('/api/products');
    if (res.ok) {
      const sqlProds = await res.json();
      if (Array.isArray(sqlProds) && sqlProds.length > 0) {
        PRODUCTS = sqlProds.map(p => {
          const cat = p.category || (p.rentPrice > 0 ? 'hohap' : 'vattu');
          const catTag = cat === 'hohap' ? 'Thiết bị Hô hấp & Thở' :
            cat === 'dichuyen' ? 'Hỗ trợ Vận động & Chăm sóc' :
              cat === 'dieutri' ? 'Thiết bị Điều trị & Phục hồi' :
                cat === 'tpcn' ? 'Thực phẩm Chức năng' : 'Thuốc & Vật tư y tế';
          const rPrice = p.rentPrice || 0;
          const bPrice = p.buyPrice || 0;
          const dPrice = p.depositPrice || (rPrice >= 800000 ? 10000000 : (rPrice >= 350000 ? 3000000 : (rPrice >= 180000 ? 2000000 : (rPrice > 0 ? 1000000 : 0))));
          return {
            id: p.id,
            cat: cat,
            title: p.name,
            full: p.name,
            desc: p.description || '',
            tag: catTag,
            hasDualAction: (rPrice > 0 && bPrice > 0),
            rentPrice: rPrice,
            depositPrice: dPrice,
            rentText: rPrice > 0 ? (rPrice.toLocaleString('vi-VN') + ' VND / ngày') : '',
            buyPrice: bPrice,
            buyText: bPrice > 0 ? (bPrice.toLocaleString('vi-VN') + ' VND') : '',
            price: (rPrice > 0 ? rPrice : bPrice),
            priceText: (rPrice > 0 ? rPrice.toLocaleString('vi-VN') + ' VND / ngày' : bPrice.toLocaleString('vi-VN') + ' VND'),
            img: (p.imageUrl && !p.imageUrl.includes('photo-1584017911766')) ? p.imageUrl : '/uploads/Screenshot_2026-10-14_085150_1791942745173.png',
            stockQuantity: p.stockQuantity != null ? p.stockQuantity : 10,
            status: p.status || 'AVAILABLE',
            detailContent: p.detailContent || (PRODUCTS.find(x => x.id === p.id)?.detailContent) || ''
          };
        });
        if (typeof window !== 'undefined') {
          window.PRODUCTS = PRODUCTS;
          window.dispatchEvent(new CustomEvent('bbcare_products_updated', { detail: PRODUCTS }));
        }
      }
    }
  } catch (e) {
    console.warn('Lỗi đồng bộ sản phẩm từ SQL:', e);
  }
}

async function syncNursesFromSql() {
  try {
    const res = await fetch('/api/nurses');
    if (res.ok) {
      const sqlNurses = await res.json();
      if (Array.isArray(sqlNurses) && sqlNurses.length > 0) {
        sqlNurses.forEach(sn => {
          const existing = NURSES_DATABASE.find(n => n.id === sn.id || n.code === sn.code);
          if (existing) {
            existing.name = sn.fullName || existing.name;
            existing.phone = sn.phone || existing.phone;
            existing.spec = sn.specialty || existing.spec;
            existing.rating = sn.ratingAvg || existing.rating;
            existing.reviewsCount = sn.reviewsCount || existing.reviewsCount;
            if (sn.avatar) existing.avatar = sn.avatar;
          } else {
            NURSES_DATABASE.push({
              id: sn.id,
              code: sn.code,
              name: sn.fullName,
              phone: sn.phone,
              spec: sn.specialty,
              rating: sn.ratingAvg || 5.0,
              reviewsCount: sn.reviewsCount || 10,
              avatar: sn.avatar || 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&q=80&w=400'
            });
          }
        });
        if (typeof window !== 'undefined') window.NURSES_DATABASE = NURSES_DATABASE;
      }
    }
  } catch (e) { }
}

async function syncOrdersFromSql() {
  try {
    if (typeof window !== 'undefined' && window.location && window.location.pathname.indexOf('/staff') === 0) {
      return;
    }
    const isLogged = (typeof localStorage !== 'undefined' && localStorage.getItem('bbcare_logged_in') === 'true');
    if (!isLogged) {
      USER_EQUIPMENT_ORDERS = [];
      if (typeof window !== 'undefined') window.USER_EQUIPMENT_ORDERS = [];
      return;
    }

    const res = await fetch('/api/orders');
    if (res.ok) {
      const sqlOrders = await res.json();
      if (Array.isArray(sqlOrders)) {
        if (sqlOrders.length === 0) {
          USER_EQUIPMENT_ORDERS = [];
          if (typeof saveStoredEquipmentOrders === 'function') saveStoredEquipmentOrders([]);
          if (typeof window !== 'undefined') {
            window.USER_EQUIPMENT_ORDERS = USER_EQUIPMENT_ORDERS;
            if (typeof renderUserEquipmentList === 'function') renderUserEquipmentList();
          }
          return;
        }

        // Sắp xếp đơn hàng mới nhất lên đầu danh sách và loại bỏ hoàn toàn các đơn lỗi
        const sorted = [...sqlOrders]
          .filter(o => {
            if (!o) return false;
            const code = String(o.orderCode || '');
            const note = String(o.note || '');
            if (code.includes('7860') || code.includes('5688') || code.includes('2889') || code.includes('4363') || code.includes('2348') || code.includes('1081') || code.includes('6488')) return false;
            if (note.startsWith('Nghiệm thu & thu hồi') || note.startsWith('Nghiệm thu')) return false;
            return true;
          })
          .sort((a, b) => (b.id || 0) - (a.id || 0));

        USER_EQUIPMENT_ORDERS = sorted.map(o => {
          const rawNote = o.note || '';
          const rawCode = o.orderCode || '';
          const isRent = (o.orderType === 'RENT') || rawCode.includes('RNT') || rawNote.toLowerCase().includes('thuê');
          const isReturned = (o.status === 'RETURNED' || o.returnStatus === 'CONFIRMED' || (o.status === 'COMPLETED' && (o.earlyReturn || (o.refundAmount && o.refundAmount > 0) || (o.returnReason && o.returnReason.toLowerCase().includes('hoàn cọc')) || rawNote.toLowerCase().includes('nghiệm thu'))));
          const isEarlyReturn = (o.status === 'WAITING_RETURN' || o.status === 'WAITING_STAFF' || o.returnStatus === 'WAITING_STAFF');

          const existingLocal = (typeof USER_EQUIPMENT_ORDERS !== 'undefined' && Array.isArray(USER_EQUIPMENT_ORDERS))
            ? USER_EQUIPMENT_ORDERS.find(x => x.orderId === (o.orderCode || ('#ORD-' + o.id)) || (x.rawId && x.rawId === o.id))
            : null;

          let orderTitle = rawNote;
          if (!orderTitle || orderTitle.startsWith('Nghiệm thu') || orderTitle.startsWith('Thu hồi')) {
            if (existingLocal && existingLocal.title && !existingLocal.title.startsWith('Nghiệm thu') && !existingLocal.title.startsWith('Thu hồi')) {
              orderTitle = existingLocal.title;
            } else {
              // Khôi phục tên sản phẩm dựa vào số tiền / loại đơn nếu note bị ghi đè trước đây
              if (isRent) {
                if (o.totalAmount === 5950000) orderTitle = 'Máy Thở Đa Năng Ventilator (Thuê thiết bị)';
                else if (o.totalAmount === 2800000 || o.totalAmount === 5600000) orderTitle = 'Bình OXI Y Tế 40L (Kèm Đồng Hồ & Dây Thở) (Thuê thiết bị)';
                else if (o.totalAmount === 4800000) orderTitle = 'Máy Tạo Oxy (5L / 10L) (Thuê thiết bị)';
                else orderTitle = 'Máy Đo SpO2 Cầm Tay uPM50 (Thuê thiết bị)';
              } else {
                if (o.totalAmount === 85000) orderTitle = 'Nước Muối Sinh Lý (Mua mới)';
                else if (o.totalAmount === 95000 || o.totalAmount === 190000) orderTitle = 'Băng Dán Vô Trùng Urgo Chống Nước (Mua mới)';
                else orderTitle = 'Thuốc & Dụng cụ y tế BBCare';
              }
            }
          }

          const isTpcn = orderTitle.toLowerCase().includes('tpcn') || orderTitle.toLowerCase().includes('glucosamine') || orderTitle.toLowerCase().includes('ginkgo');
          const isVattu = orderTitle.toLowerCase().includes('băng') || orderTitle.toLowerCase().includes('que') || orderTitle.toLowerCase().includes('muối');

          let prodImg = (existingLocal && existingLocal.img && !existingLocal.img.includes('photo-1584017911766')) ? existingLocal.img : null;
          if (!prodImg && typeof PRODUCTS !== 'undefined' && Array.isArray(PRODUCTS)) {
            const cleanTitleSearch = orderTitle.replace(/\[.*?\]/gs, '').replace(/\(Thuê thiết bị\)/gi, '').replace(/\(Mua mới\)/gi, '').trim().toLowerCase();
            const matched = PRODUCTS.find(p => p.id === o.productId || (p.title && (cleanTitleSearch.includes(p.title.toLowerCase()) || p.title.toLowerCase().includes(cleanTitleSearch.slice(0, 10)))));
            if (matched && matched.img) prodImg = matched.img;
          }
          if (!prodImg) {
            if (isRent) {
              if (orderTitle.includes('SpO2')) prodImg = '/uploads/Screenshot_2026-10-14_083300_1791941608938.png';
              else if (orderTitle.includes('Ventilator') || orderTitle.includes('Thở')) prodImg = '/uploads/Screenshot_2026-10-14_085901_1791943175245.png';
              else if (orderTitle.includes('Yuwell') || orderTitle.includes('Hút')) prodImg = '/uploads/p_suction_yuwell.jpg';
              else prodImg = '/uploads/may_tho.png';
            } else {
              if (orderTitle.includes('Muối')) prodImg = '/uploads/p_gac.jpg';
              else if (orderTitle.includes('Băng') || orderTitle.includes('Urgo')) prodImg = '/uploads/p_bang.jpg';
              else if (isTpcn) prodImg = '/uploads/p_tpcn1.jpg';
              else prodImg = '/uploads/p_bang.jpg';
            }
          }

          const dateCreated = o.createdAt ? String(o.createdAt).slice(0, 10) : '14/10/2026';

          const rawSt = String(o.status || '').toUpperCase();
          let mappedStatus = 'PENDING';
          let mappedStatusText = isRent ? 'Chờ xuất kho & Kiểm tra máy' : 'Chờ duyệt xuất kho';

          if (isRent) {
            if (isReturned) {
              mappedStatus = 'RETURNED';
              mappedStatusText = 'Đã hoàn trả thiết bị & nhận cọc';
            } else if (isEarlyReturn) {
              mappedStatus = 'ACTIVE_RENT';
              mappedStatusText = 'Đang chờ thu hồi sớm';
            } else if (rawSt === 'ACTIVE_RENTING' || rawSt === 'ACTIVE_RENT') {
              mappedStatus = 'ACTIVE_RENT';
              mappedStatusText = 'Đang thuê tại nhà';
            } else if (rawSt === 'DELIVERING') {
              mappedStatus = 'DELIVERING';
              mappedStatusText = 'Đang vận chuyển tận nhà';
            } else {
              mappedStatus = 'PENDING';
              mappedStatusText = 'Chờ xuất kho & Kiểm tra máy';
            }
          } else {
            if (rawSt === 'COMPLETED' || rawSt === 'DELIVERED') {
              mappedStatus = 'DELIVERED';
              mappedStatusText = 'Đã giao hàng tận nhà';
            } else if (rawSt === 'DELIVERING') {
              mappedStatus = 'DELIVERING';
              mappedStatusText = 'Đang giao hàng tận nhà';
            } else {
              mappedStatus = 'PENDING';
              mappedStatusText = 'Chờ duyệt xuất kho';
            }
          }

          const ratingVal = (existingLocal && existingLocal.rating) || o.rating || null;
          const reviewTextVal = (existingLocal && existingLocal.reviewText) || o.reviewText || null;
          const reviewTagsVal = (existingLocal && existingLocal.reviewTags) || o.reviewTags || [];

          return {
            orderId: o.orderCode || ('#ORD-' + o.id),
            rawId: o.id,
            dbId: o.id,
            address: o.address || 'Đà Nẵng',
            phone: o.customerPhone || '0908 786 168',
            rentDays: o.rentDays || 7,
            productId: o.productId || null,
            type: isRent ? 'RENT' : 'BUY',
            orderType: isRent ? 'RENT' : 'BUY',
            itemType: isRent ? 'device' : (isTpcn ? 'tpcn' : (isVattu ? 'vattu' : 'device')),
            title: orderTitle,
            img: prodImg,
            startDate: o.startDate || dateCreated,
            endDate: o.endDate || '21/10/2026',
            orderDate: o.startDate || dateCreated,
            durationDays: o.rentDays || 7,
            dailyRate: isRent ? Math.round((o.totalAmount || 200000) / (o.rentDays || 7)) : 0,
            unitPrice: o.totalAmount || 0,
            quantity: 1,
            totalPrice: o.totalAmount || 0,
            deposit: 0,
            paymentMethod: o.paymentMethod || ((o.note && (o.note.includes('Chuyển khoản') || o.note.includes('VietQR'))) ? 'VIETQR' : 'COD'),
            paymentStatus: o.paymentStatus || ((o.note && (o.note.includes('Đã thanh toán') || o.note.includes('Chuyển khoản') || o.note.includes('VietQR'))) ? 'PAID' : 'UNPAID'),
            status: mappedStatus,
            statusText: mappedStatusText,
            deliveredDate: (mappedStatus === 'ACTIVE_RENT' || mappedStatus === 'DELIVERED' || mappedStatus === 'RETURNED') ? (o.startDate || dateCreated) : null,
            rating: ratingVal,
            reviewText: reviewTextVal,
            reviewTags: reviewTagsVal,
            returnStatus: isReturned ? 'CONFIRMED' : (isEarlyReturn ? 'WAITING_STAFF' : 'NOT_RETURNED'),
            earlyReturn: isEarlyReturn,
            returnReason: o.returnReason || (rawNote.startsWith('Nghiệm thu') ? rawNote : ''),
            assignedStaff: 'ĐĐ. Trần Thị Mai (KTV Kho BBCare)',
            staffPhone: '0905 123 456',
            serialNumber: isRent ? ('DEV-' + (100 + o.id)) : '',
            categoryName: isRent ? 'Thiết bị y tế thuê' : (isTpcn ? 'Thực phẩm chức năng (TPCN)' : 'Thuốc & Dụng cụ y tế'),
            notes: orderTitle,
            customerName: (o.customerName && !o.customerName.startsWith('ĐD.') && !o.customerName.startsWith('BS.') && !o.customerName.toLowerCase().includes('điều dưỡng') && !o.customerName.includes('Ánh Hồng')) ? o.customerName : 'Nguyễn Văn An',
            customerPhone: o.customerPhone || '0908 786 168'
          };
        });

        if (typeof saveStoredEquipmentOrders === 'function') {
          saveStoredEquipmentOrders(USER_EQUIPMENT_ORDERS);
        }
        if (typeof window !== 'undefined') {
          window.USER_EQUIPMENT_ORDERS = USER_EQUIPMENT_ORDERS;
          if (typeof renderUserEquipmentList === 'function') {
            renderUserEquipmentList();
          }
        }
      }
    }
  } catch (e) { }
}

let __lastSyncApptsTime = 0;
async function syncAppointmentsFromSql(forceSync = false) {
  try {
    const now = Date.now();
    if (!forceSync && now - __lastSyncApptsTime < 2500) return;
    __lastSyncApptsTime = now;

    const isLogged = (typeof localStorage !== 'undefined' && localStorage.getItem('bbcare_logged_in') === 'true');
    if (!isLogged) {
      APPOINTMENTS_HISTORY = [];
      if (typeof window !== 'undefined') window.APPOINTMENTS_HISTORY = [];
      return;
    }

    const curEmail = (typeof getCurrentUserEmail === 'function') ? getCurrentUserEmail() : (localStorage.getItem('bbcare_user_email') || '');
    const curPhone = (typeof getCurrentUserPhone === 'function') ? getCurrentUserPhone() : (localStorage.getItem('bbcare_user_phone') || '');
    const isAn = (typeof isDefaultDemoUser === 'function') ? isDefaultDemoUser() : false;

    let url = '/api/appointments/my-appointments';
    if (isAn) {
      url += '?email=khachhang@gmail.com';
    } else if (curEmail) {
      url += '?email=' + encodeURIComponent(curEmail);
    } else if (curPhone) {
      url += '?phone=' + encodeURIComponent(curPhone);
    }

    const res = await fetch(url);
    if (res.ok) {
      const sqlAppts = await res.json();
      if (Array.isArray(sqlAppts)) {
        const localSaved = (typeof loadStoredAppointments === 'function' ? loadStoredAppointments() : []).filter(isAppointmentForCurrentUser);

        if (sqlAppts.length === 0) {
          if (localSaved.length > 0) {
            APPOINTMENTS_HISTORY = localSaved;
            if (typeof window !== 'undefined') window.APPOINTMENTS_HISTORY = APPOINTMENTS_HISTORY;
            if (typeof renderProfilePage === 'function' && typeof document !== 'undefined') {
              renderProfilePage(true);
            }
          } else {
            // Không xóa trắng nếu đang có dữ liệu trong APPOINTMENTS_HISTORY
            if (typeof APPOINTMENTS_HISTORY !== 'undefined' && APPOINTMENTS_HISTORY.length > 0) {
              if (typeof saveStoredAppointments === 'function') saveStoredAppointments();
            }
          }
          return;
        }

        if (!isAn) {
          APPOINTMENTS_HISTORY = [];
        }

        const todayStr = (typeof ymd === 'function') ? ymd(0) : '2026-10-29';
        let cancelledList = [];
        try {
          cancelledList = JSON.parse(localStorage.getItem('bbcare_cancelled_appt_codes') || '[]');
        } catch (_) { }

        // Dọn dẹp dứt điểm các mã ca test đã hủy/hoàn tiền theo yêu cầu người dùng
        const purgeTestCodes = ['BK-6902', 'BK-7704', 'BK-6111', 'BK-8841', 'BK-4282', 'BK-1999', 'BK-9356'];
        APPOINTMENTS_HISTORY = APPOINTMENTS_HISTORY.filter(a => {
          const c = (a.code || '').replace(/#/g, '').trim().toUpperCase();
          return !purgeTestCodes.includes(c);
        });
        try {
          ['bbcare_appointments_db', 'bbcare_appointments_history_an'].forEach(k => {
            const raw = localStorage.getItem(k);
            if (raw) {
              const list = JSON.parse(raw);
              if (Array.isArray(list)) {
                const filtered = list.filter(x => !purgeTestCodes.includes((x.code || '').replace(/#/g, '').trim().toUpperCase()));
                localStorage.setItem(k, JSON.stringify(filtered));
              }
            }
          });
        } catch(_) {}

        sqlAppts.forEach(sa => {
          const saCode = sa.code ? (sa.code.startsWith('#') ? sa.code : '#' + sa.code) : ('#BK-' + sa.id);
          const cleanCode = saCode.replace(/#/g, '').trim().toLowerCase();
          const cleanNoPrefix = cleanCode.replace(/^bk-/, '');
          const cleanId = String(sa.id || '').toLowerCase();
          const saSt = (sa.status || '').toLowerCase();

          // NẾU LÀ TÀI KHOẢN KHÁC: BỎ QUA NGAY BẤT KỲ CA NÀO MANG TÊN HOẶC PHONE CỦA AN
          if (!isAn) {
            const pName = (sa.patientName || '').toLowerCase();
            const pPhone = (sa.patientPhone || '').replace(/[^0-9]/g, '');
            const rawCode = (sa.code || '').replace(/#/g, '').trim().toUpperCase();
            if (pName.includes('nguyễn văn an') || pName.includes('nguyen van an')) return;
            if (pPhone === '0908786168') return;
            if (['APP-101', 'APP-102', 'BK-8821', 'BK-8819', 'BK-8825'].includes(rawCode)) return;
          }

          const idx = APPOINTMENTS_HISTORY.findIndex(a =>
            a.code === saCode ||
            a.code === sa.code ||
            (a.code && a.code.replace(/#/g, '').trim().toLowerCase() === cleanCode) ||
            (sa.id && String(a.id) === String(sa.id))
          );

          let parsedDays = null;
          if (sa.scheduleDaysJson) {
            try {
              parsedDays = JSON.parse(sa.scheduleDaysJson);
            } catch (_) { }
          }
          if (isAn && (!parsedDays || parsedDays.length === 0)) {
            const defMatch = DEFAULT_AN_APPOINTMENTS.find(d => d.code === saCode || d.code === sa.code);
            if (defMatch && defMatch.scheduleDays) {
              parsedDays = defMatch.scheduleDays;
            }
          }

          const hasActiveScheduleDays = Array.isArray(parsedDays) && parsedDays.some(d => {
            const dst = String(d.status || '').trim().toLowerCase();
            return dst !== 'cancelled' && dst !== 'da_huy' && dst !== 'cancel' && dst !== 'compensated';
          });

          // Xử lý ca hủy hoặc hoàn tiền:
          // Nếu ca là gói nhiều buổi và vẫn còn buổi hoạt động -> TUYỆT ĐỐI KHÔNG XÓA cả gói, chỉ ẩn buổi đã hủy
          const isExplicitlyCancelled = Boolean(
            saSt === 'cancelled' || saSt === 'cancel' || saSt === 'da_huy' || saSt === 'rejected'
          );

          const isBlacklisted = Boolean(
            !hasActiveScheduleDays && (
              cancelledList.includes(cleanCode) || cancelledList.includes(cleanNoPrefix) || cancelledList.includes(cleanId) ||
              (cleanCode && localStorage.getItem('bbcare_nurse_rejected_' + cleanCode) === 'true') ||
              (cleanId && localStorage.getItem('bbcare_nurse_rejected_' + cleanId) === 'true')
            )
          );

          const isRefundWithoutActiveDays = Boolean(
            !hasActiveScheduleDays && (saSt === 'refunded' || sa.refundStatus === 'PENDING' || sa.refundStatus === 'REFUNDED')
          );

          const shouldDropAppt = isExplicitlyCancelled || isBlacklisted || isRefundWithoutActiveDays;

          if (shouldDropAppt) {
            if (idx >= 0) APPOINTMENTS_HISTORY.splice(idx, 1);
            return;
          }

          // Nếu ca vẫn còn các buổi hoạt động -> giải phóng mã khỏi danh sách đen
          if (hasActiveScheduleDays && cleanCode) {
            cancelledList = cancelledList.filter(c => c !== cleanCode && c !== cleanNoPrefix && c !== cleanId);
            try {
              localStorage.setItem('bbcare_cancelled_appt_codes', JSON.stringify(cancelledList));
            } catch (_) { }
          }

          const totalDaysCount = sa.shiftCount || (parsedDays ? parsedDays.length : 1);
          let parsedChangeShiftReq = null;
          if (sa.changeShiftRequestJson) {
            try {
              parsedChangeShiftReq = JSON.parse(sa.changeShiftRequestJson);
              if (parsedChangeShiftReq && (parsedChangeShiftReq.status === 'ACCEPTED' || parsedChangeShiftReq.status === 'CANCELLED')) {
                parsedChangeShiftReq = null;
              }
            } catch (_) { }
          }

          const mapped = {
            code: saCode,
            id: sa.id,
            changeShiftRequest: parsedChangeShiftReq,
            patientName: sa.patientName,
            patientPhone: sa.patientPhone,
            phone: sa.patientPhone,
            contactPerson: sa.contactPerson,
            patientAge: sa.patientAge,
            user: sa.user,
            userEmail: sa.user ? sa.user.email : curEmail,
            service: sa.serviceName,
            nurseName: sa.nurse ? sa.nurse.fullName : 'Chưa phân công',
            nursePhone: sa.nurse ? sa.nurse.phone : '',
            status: sa.status,
            dateStr: (parsedDays && parsedDays[0] && parsedDays[0].date) ? parsedDays[0].date : sa.appointmentDate,
            timeRange: (parsedDays && parsedDays[0] && parsedDays[0].slot) ? parsedDays[0].slot : sa.timeSlot,
            duration: (parsedDays && parsedDays[0] && parsedDays[0].slot) ? parsedDays[0].slot : sa.timeSlot,
            addr: sa.patientAddress,
            price: sa.totalAmount || sa.price,
            amount: sa.totalAmount || sa.price,
            pricePerShift: sa.pricePerShift || (sa.totalAmount && totalDaysCount ? Math.round(sa.totalAmount / totalDaysCount) : null),
            shiftCount: sa.shiftCount || totalDaysCount,
            paymentMethod: sa.paymentMethod || 'VIETQR',
            paymentStatus: sa.paymentStatus || 'PAID',
            refundAmount: sa.refundAmount,
            refundBankName: sa.refundBankName,
            refundAccountNumber: sa.refundAccountNumber,
            refundAccountHolder: sa.refundAccountHolder,
            refundQrImage: sa.refundQrImage,
            refundStatus: sa.refundStatus,
            refundedAt: sa.refundedAt,
            refundNote: sa.refundNote,
            cancelReason: sa.cancelReason || sa.nurseCancelReason,
            totalDays: (parsedDays && parsedDays.length > 0) ? parsedDays.length : totalDaysCount,
            scheduleDaysJson: sa.scheduleDaysJson,
            scheduleDays: (parsedDays && parsedDays.length > 0) ? parsedDays.map((d, i) => {
              const isDayCancelled = Boolean(d.status && (d.status === 'CANCELLED' || d.status === 'cancelled' || d.status === 'COMPENSATED' || d.status === 'compensated' || d.status === 'da_huy'));
              const isPassed = !isDayCancelled && (d.date < todayStr);
              let sStatus = isDayCancelled ? 'CANCELLED' : (isPassed ? 'COMPLETED' : ((sa.status === 'pending' || sa.status === 'PENDING') ? 'pending' : 'UPCOMING'));
              let sText = isDayCancelled ? (d.statusText || 'Đã hủy buổi này') : (isPassed ? 'Đã hoàn thành' : ((sa.status === 'pending' || sa.status === 'PENDING') ? 'Chờ tiếp nhận' : 'Sắp diễn ra'));
              const nId = (d.nurseId && d.nurseId !== 'auto' && d.nurseId !== 'none') ? String(d.nurseId).toLowerCase() : (sa.nurse ? String(sa.nurse.id).toLowerCase() : 'hong');
              let nurseObj = null;
              if (typeof NURSES_DATABASE !== 'undefined' && Array.isArray(NURSES_DATABASE)) {
                nurseObj = NURSES_DATABASE.find(n => n.id && n.id.toLowerCase() === nId);
              }
              if (!nurseObj && typeof STAFF_NURSES_LIST !== 'undefined' && Array.isArray(STAFF_NURSES_LIST)) {
                nurseObj = STAFF_NURSES_LIST.find(n => (n.key && n.key.toLowerCase() === nId) || (n.id && n.id.toLowerCase() === nId));
              }

              let nName = d.nurseName;
              if (nurseObj) {
                nName = nurseObj.fullName || nurseObj.name || nName;
              }
              if (!nName || nName.includes('?') || nName === 'auto' || nName.includes('Chờ') || nName.includes('phân công')) {
                nName = (sa.nurse && sa.nurse.fullName) ? sa.nurse.fullName : 'ĐD. Nguyễn Thị Ánh Hồng';
              }
              if (typeof fixVietnameseEncoding === 'function') nName = fixVietnameseEncoding(nName);

              let nPhone = d.nursePhone;
              if (nurseObj && nurseObj.phone) nPhone = nurseObj.phone;
              if (!nPhone || nPhone.includes('Hotline') || nPhone.length < 8) {
                nPhone = (sa.nurse && sa.nurse.phone) ? sa.nurse.phone : '0905 678 899';
              }

              let nTitle = d.nurseTitle;
              if (nurseObj && (nurseObj.specialty || nurseObj.spec || nurseObj.title)) {
                nTitle = nurseObj.specialty || nurseObj.spec || nurseObj.title;
              }
              if (!nTitle || nTitle.includes('?')) {
                nTitle = (sa.nurse && sa.nurse.specialty) ? sa.nurse.specialty : 'Cử nhân Điều dưỡng ĐH Y Dược Đà Nẵng';
              }
              if (typeof fixVietnameseEncoding === 'function') nTitle = fixVietnameseEncoding(nTitle);
              const nAvatar = nurseObj ? (nurseObj.avatar || '') : (d.nurseAvatar || '');
              return {
                dayIndex: d.dayIndex || (i + 1),
                date: d.date,
                slot: resolveExactShiftDisplay(d.slot || sa.timeSlot, sa, d),
                label: d.label || ('Buổi ' + (d.dayIndex || (i + 1)) + ' (' + d.date + ')'),
                status: sStatus,
                statusText: sText,
                cancelledDate: d.cancelledDate || null,
                cancelReason: d.cancelReason || null,
                refundAmount: d.refundAmount != null ? d.refundAmount : null,
                refundStatus: d.refundStatus || null,
                refundBankName: d.refundBankName || null,
                refundAccountNumber: d.refundAccountNumber || null,
                refundAccountHolder: d.refundAccountHolder || null,
                refundQrImage: d.refundQrImage || null,
                nurseId: nId,
                nurseName: nName,
                nursePhone: nPhone,
                nurseTitle: nTitle,
                nurseAvatar: nAvatar,
                vitals: d.vitals || null
              };
            }) : [{
              dayIndex: 1,
              date: sa.appointmentDate,
              slot: resolveExactShiftDisplay(sa.timeSlot, sa),
              label: ('Ca ' + (sa.timeSlot || 'chăm sóc') + ' (' + sa.appointmentDate + ')'),
              status: (sa.appointmentDate < todayStr || sa.status === 'completed') ? 'COMPLETED' : ((sa.status === 'pending' || sa.status === 'PENDING') ? 'pending' : 'UPCOMING'),
              statusText: (sa.appointmentDate < todayStr || sa.status === 'completed') ? 'Đã hoàn thành' : ((sa.status === 'pending' || sa.status === 'PENDING') ? 'Chờ tiếp nhận' : 'Sắp diễn ra'),
              nurseId: sa.nurse ? sa.nurse.id : 'hong',
              nurseName: sa.nurse ? sa.nurse.fullName : 'ĐD. Nguyễn Thị Ánh Hồng',
              nursePhone: sa.nurse ? sa.nurse.phone : '0908 786 168',
              nurseTitle: sa.nurse ? sa.nurse.specialty : 'Cử nhân Điều dưỡng ĐH Y Dược Đà Nẵng',
              vitals: (sa.bloodPressure || sa.heartRate || sa.spo2) ? {
                bp: sa.bloodPressure,
                hr: sa.heartRate,
                spo2: sa.spo2
              } : null
            }],
            rating: (sa.rating != null && sa.rating > 0) ? sa.rating : (idx >= 0 ? APPOINTMENTS_HISTORY[idx].rating : sa.rating),
            review: (sa.review != null && sa.review !== '') ? sa.review : (idx >= 0 ? (APPOINTMENTS_HISTORY[idx].review || APPOINTMENTS_HISTORY[idx].reviewText) : sa.review),
            vitals: (sa.bloodPressure || sa.heartRate || sa.spo2) ? {
              bp: sa.bloodPressure,
              hr: sa.heartRate,
              spo2: sa.spo2
            } : null
          };
          if (idx >= 0) {
            if (!parsedChangeShiftReq) {
              delete APPOINTMENTS_HISTORY[idx].changeShiftRequest;
              APPOINTMENTS_HISTORY[idx].changeShiftRequestJson = null;
            }
            APPOINTMENTS_HISTORY[idx] = { ...APPOINTMENTS_HISTORY[idx], ...mapped };
            if (!parsedChangeShiftReq) {
              delete APPOINTMENTS_HISTORY[idx].changeShiftRequest;
            }
          } else {
            APPOINTMENTS_HISTORY.unshift(mapped);
          }
        });

        if (!isAn) {
          APPOINTMENTS_HISTORY = APPOINTMENTS_HISTORY.filter(isAppointmentForCurrentUser);
        }

        if (typeof window !== 'undefined') window.APPOINTMENTS_HISTORY = APPOINTMENTS_HISTORY;
        try {
          localStorage.setItem(getApptStorageKey(), JSON.stringify(APPOINTMENTS_HISTORY));
          localStorage.setItem('bbcare_appointments_db', JSON.stringify(APPOINTMENTS_HISTORY));
        } catch (_) { }
        if (typeof selectedProfDate !== 'undefined') {
          const hasShiftOnDate = APPOINTMENTS_HISTORY.some(a => {
            if (a.scheduleDays && a.scheduleDays.length) {
              return a.scheduleDays.some(d => d.date === selectedProfDate && d.status !== 'CANCELLED');
            }
            return a.dateStr === selectedProfDate;
          });
          if (!hasShiftOnDate && selectedProfDate === '2026-12-02') {
            selectedProfDate = '2026-12-11';
            try { sessionStorage.setItem('bbcare_active_prof_date', '2026-12-11'); } catch(_) {}
          }
        }
        if (typeof renderProfilePage === 'function' && typeof document !== 'undefined') {
          renderProfilePage(true);
        }
      }
    }
  } catch (e) { }
}

async function syncServicesFromSql() {
  try {
    const res = await fetch('/api/services');
    if (res.ok) {
      const sqlServices = await res.json();
      if (Array.isArray(sqlServices) && sqlServices.length > 0) {
        sqlServices.forEach(s => {
          SERVICES_DATA[s.id] = {
            title: s.title,
            bannerTitle: s.bannerTitle || s.title,
            content: s.content || `<p>${s.shortDesc || ''}</p>`,
            price: s.price,
            icon: s.icon,
            category: s.category
          };
          if (s.category === 'NURSE_SKILL' && typeof WZ_SKILLS !== 'undefined') {
            const skillIdx = WZ_SKILLS.findIndex(sk => sk.k === s.id);
            if (skillIdx >= 0) {
              WZ_SKILLS[skillIdx].n = s.title;
              WZ_SKILLS[skillIdx].d = s.shortDesc;
              WZ_SKILLS[skillIdx].basePrice = s.price; WZ_SKILLS[skillIdx].hourlyRate = s.hourlyRate || (s.price ? Math.round(s.price / 2) : 120000);
            } else {
              WZ_SKILLS.push({
                k: s.id,
                n: s.title,
                d: s.shortDesc,
                i: s.icon || 'fa-briefcase-medical',
                basePrice: s.price
              });
            }
          }
        });
        if (typeof window !== 'undefined') {
          window.SERVICES_DATA = SERVICES_DATA;
          window.WZ_SKILLS = WZ_SKILLS;
          if (typeof renderStep === 'function' && typeof B !== 'undefined' && B.step === 1) {
            try { renderStep(); } catch (_) { }
          }
        }
      }
    }
  } catch (e) {
    console.warn('Lỗi đồng bộ dịch vụ từ SQL:', e);
  }
}

let CUSTOMER_REVIEWS = [];
async function syncReviewsFromSql() {
  try {
    const res = await fetch('/api/reviews');
    if (res.ok) {
      const sqlReviews = await res.json();
      if (Array.isArray(sqlReviews) && sqlReviews.length > 0) {
        CUSTOMER_REVIEWS = sqlReviews;
        if (typeof window !== 'undefined') window.CUSTOMER_REVIEWS = CUSTOMER_REVIEWS;
      }
    }
  } catch (e) {
    console.warn('Lỗi đồng bộ đánh giá từ SQL:', e);
  }
}

if (typeof document !== 'undefined') {
  document.addEventListener('DOMContentLoaded', function () {
    syncProductsFromSql();
    syncNursesFromSql();
    syncOrdersFromSql();
    syncAppointmentsFromSql();
    syncServicesFromSql();
    syncReviewsFromSql();
  });
}



function getSystemDiscountConfig() {
  try {
    const raw = (typeof localStorage !== 'undefined') ? localStorage.getItem('bbcare_discount_config') : null;
    if (raw) return JSON.parse(raw);
  } catch (_) { }
  return { week: 8, month: 15, tier3: 5 };
}

if (typeof window !== 'undefined') {
  window.getSystemDiscountConfig = getSystemDiscountConfig;
  window.addEventListener('storage', function (e) {
    if (e.key === 'bbcare_services_sync_event' || e.key === 'bbcare_discount_config') {
      if (typeof initServicesFromDatabase === 'function') {
        initServicesFromDatabase();
      }
      if (typeof renderStep === 'function') {
        try { renderStep(); } catch (_) { }
      }
    }
  });
}


function normalizeProductImageUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return '';
  let url = rawUrl.trim().replace(/^["']|["']$/g, '');
  if (!url) return '';

  // 1. Google Drive: /file/d/ID hoặc ?id=ID
  const driveMatch = url.match(/\/file\/d\/([a-zA-Z0-9_-]+)/) || url.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  if (driveMatch && driveMatch[1]) {
    return 'https://lh3.googleusercontent.com/d/' + driveMatch[1];
  }

  // 2. Google Search Images (chứa param imgurl)
  const imgUrlMatch = url.match(/[?&]imgurl=([^&]+)/);
  if (imgUrlMatch && imgUrlMatch[1]) {
    try {
      return decodeURIComponent(imgUrlMatch[1]);
    } catch (e) {
      return imgUrlMatch[1];
    }
  }

  // 3. Google URL redirect (chứa param url)
  const redirectUrlMatch = url.match(/[?&]url=([^&]+)/);
  if (redirectUrlMatch && redirectUrlMatch[1] && (redirectUrlMatch[1].startsWith('http') || redirectUrlMatch[1].includes('%3A%2F%2F'))) {
    try {
      const dec = decodeURIComponent(redirectUrlMatch[1]);
      if (dec.startsWith('http')) return dec;
    } catch (e) { }
  }

  return url;
}
if (typeof window !== 'undefined') {
  window.normalizeProductImageUrl = normalizeProductImageUrl;
}
