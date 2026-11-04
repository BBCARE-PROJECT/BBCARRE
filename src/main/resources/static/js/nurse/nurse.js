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
    return "24/24 Giờ";
  }

  // Nếu chỉ lưu tên buổi (Ca Sáng, Ca Chiều...) thì quy đổi giờ chuẩn xác không kèm tên ca
  if (lower.includes("sáng") || lower.includes("sang")) {
    return "07:00 – 12:00";
  }
  if (lower.includes("chiều") || lower.includes("chieu")) {
    return "13:00 – 18:00";
  }
  if (lower.includes("tối") || lower.includes("toi")) {
    return "18:00 – 23:00";
  }
  if (lower.includes("đêm") || lower.includes("dem")) {
    return "19:00 – 07:00";
  }
  if (lower.includes("ngày") || lower.includes("ngay")) {
    return "07:00 – 19:00";
  }

  return str.replace(/\s*\([^)]*\)/g, "").trim() || str;
}
if (typeof window !== "undefined") {
  window.resolveExactShiftDisplay = resolveExactShiftDisplay;
}

// =========================================================================
// CÁC HÀM XỬ LÝ GIAO DIỆN ĐỘC LẬP CỦA NURSE PORTAL (KHÔNG PHỤ THUỘC PORTAL.JS)
// =========================================================================
function viewPatientDetail(patient) {
    if (!patient) return;
    const setTxt = (id, val) => { const el = document.getElementById(id); if (el) el.innerText = val || ''; };
    setTxt('pDetailName', patient.name);
    setTxt('pDetailAgeGender', (patient.age ? patient.age + ' tuổi • ' : '') + (patient.gender || ''));
    setTxt('pDetailPhone', patient.phone);
    setTxt('pDetailAddress', patient.address);
    setTxt('pDetailCondition', patient.condition);
    setTxt('pDetailInstructions', patient.instructions);
    setTxt('pDetailDoctor', patient.doctor || 'BS. Chuyên khoa BBcare');
    setTxt('pDetailContactPerson', patient.contactPerson || 'Gia đình bệnh nhân');

    const callBtn = document.getElementById('pDetailCallBtn');
    if (callBtn) callBtn.href = 'tel:' + (patient.phone || '');

    if (typeof openModal === 'function') openModal('patientDetailModal');
}
window.viewPatientDetail = viewPatientDetail;

function openContactClientModal(clientName, phone) {
    const nameEl = document.getElementById('contactModalClientName');
    const phoneEl = document.getElementById('contactModalPhone');
    const linkEl = document.getElementById('contactCallLink');
    if (nameEl) nameEl.innerText = clientName || 'Khách Hàng';
    if (phoneEl) phoneEl.innerText = phone || '0905 123 456';
    if (linkEl) linkEl.href = 'tel:' + (phone || '0905123456');
    if (typeof openModal === 'function') openModal('contactClientModal');
}
window.openContactClientModal = openContactClientModal;

function sendQuickMessage(msg) {
    if (typeof showToast === 'function') showToast('Đã gửi tin nhắn tới người nhà: "' + msg + '"', 'success');
    if (typeof closeModal === 'function') closeModal('contactClientModal');
}
window.sendQuickMessage = sendQuickMessage;

function openHealthStatusModal(shiftId, patientName) {
    const idEl = document.getElementById('healthModalShiftId');
    const nameEl = document.getElementById('healthModalPatientName');
    if (idEl) idEl.value = shiftId || '';
    if (nameEl) nameEl.innerText = patientName || '';
    if (typeof openModal === 'function') openModal('updateHealthModal');
}
window.openHealthStatusModal = openHealthStatusModal;

function submitHealthStatus(e) {
    if (e && typeof e.preventDefault === 'function') e.preventDefault();
    const patientName = document.getElementById('healthModalPatientName')?.innerText || 'Bệnh nhân';
    const bp = document.getElementById('healthBP')?.value || '';
    const hr = document.getElementById('healthHR')?.value || '';
    const spo2 = document.getElementById('healthSpO2')?.value || '';
    const temp = document.getElementById('healthTemp')?.value || '';

    const dispBp = document.getElementById('vitalDisplayBp');
    const dispHr = document.getElementById('vitalDisplayHr');
    const dispSpo2 = document.getElementById('vitalDisplaySpo2');
    const dispTemp = document.getElementById('vitalDisplayTemp');

    if (dispBp && bp) dispBp.innerText = bp;
    if (dispHr && hr) dispHr.innerText = hr;
    if (dispSpo2 && spo2) dispSpo2.innerText = spo2;
    if (dispTemp && temp) dispTemp.innerText = temp;

    if (typeof closeModal === 'function') closeModal('updateHealthModal');
    if (typeof showToast === 'function') {
        showToast('Đã cập nhật sinh hiệu cho ' + patientName + ': Huyết áp ' + bp + ', Mạch ' + hr + ' bpm, SpO2 ' + spo2 + '%, Thân nhiệt ' + temp + '°C', 'success');
    }
}
window.submitHealthStatus = submitHealthStatus;

function directCancelNurseShift(id, patientName, code) {
    const shiftCode = code || ('#CA-' + id);
    const name = patientName || 'Bệnh nhân';
    if (!confirm('Bạn có chắc chắn muốn HỦY ca trực ' + shiftCode + ' của ' + name + '?')) return;

    const row = document.getElementById('request-row-' + id);
    if (row) row.style.display = 'none';

    const targetBadge = document.getElementById('status-badge-' + id) || document.getElementById('status-badge-current');
    if (targetBadge) {
        targetBadge.className = 'shift-status-pill';
        targetBadge.style.background = '#fef2f2';
        targetBadge.style.color = '#ef4444';
        targetBadge.innerHTML = '<i class="fa-solid fa-ban" style="color: #ef4444;"></i> <span>Ca trực đã được hủy</span>';
    }

    if (typeof showToast === 'function') showToast('Đã hủy ca trực ' + shiftCode + ' (' + name + ') thành công!', 'success');
}
window.directCancelNurseShift = directCancelNurseShift;
window.openNurseCancelShiftModal = directCancelNurseShift;


// Fallback an toàn đảm bảo Nurse Portal hoạt động 100% độc lập
if (typeof window.switchTab !== 'function') {
    window.switchTab = function(tabId, el) {
        document.querySelectorAll('.tab-pane').forEach(p => p.classList.remove('active'));
        const target = document.getElementById(tabId);
        if (target) target.classList.add('active');

        document.querySelectorAll('.sidebar-link').forEach(link => link.classList.remove('active'));
        if (el && el.classList) {
            el.classList.add('active');
        } else {
            const match = document.querySelector('.sidebar-link[onclick*="' + tabId + '"]');
            if (match) match.classList.add('active');
        }
        if (typeof updateNurseTopbarMode === 'function') updateNurseTopbarMode(tabId);
        if (tabId === 'tab-requests' && typeof renderPendingNurseRequestsList === 'function') renderPendingNurseRequestsList(liveNursePendingList);
        else if (tabId === 'tab-active-shifts' && typeof loadNurseRealAppointments === 'function') loadNurseRealAppointments();
        else if (tabId === 'tab-dashboard' && typeof renderNurseDashboardBanner === 'function') renderNurseDashboardBanner();
    };
}
if (typeof window.openModal !== 'function') {
    window.openModal = function(id) {
        const m = document.getElementById(id);
        if (m) m.classList.add('active');
    };
}
if (typeof window.closeModal !== 'function') {
    window.closeModal = function(id) {
        const m = document.getElementById(id);
        if (m) m.classList.remove('active');
    };
}

try {
    if (!sessionStorage.getItem('bbcare_nurse_cleaned_v5')) {
        sessionStorage.setItem('bbcare_nurse_cleaned_v5', 'true');
        localStorage.removeItem('bbcare_live_nurse_response');
        localStorage.removeItem('bbcare_appointments_db');
        Object.keys(localStorage).forEach(k => {
            if (k.startsWith('bbcare_nurse_confirmed_') || k.startsWith('bbcare_popup_dismissed_')) {
                localStorage.removeItem(k);
            }
        });
    }
} catch(e) {}

// ĐỒNG BỘ ĐA TAB CHO Y TÁ: KHI 1 Y TÁ BẤM GỬI & CHỐT CA, CA ĐÓ BIẾN MẤT NGAY LẬP TỨC TRÊN MÀN HÌNH CÁC Y TÁ KHÁC
const nurseSyncChannel = (typeof BroadcastChannel !== 'undefined') ? new BroadcastChannel('bbcare_nurse_sync') : null;

function handleShiftClaimedRemotely(claimedApptId, claimedCode, claimerNurseName) {
    if (!claimedApptId && !claimedCode) return;
    try {
        const rawLive = localStorage.getItem('bbcare_live_nurse_request');
        if (rawLive) {
            const parsed = JSON.parse(rawLive);
            if (String(parsed.id) === String(claimedApptId) || parsed.code === claimedCode) {
                localStorage.removeItem('bbcare_live_nurse_request');
            }
        }
    } catch(e) {}

    const cleanId = String(claimedApptId || '').replace(/^#/, '');
    const cleanCode = String(claimedCode || '').replace(/^#/, '');

    const card = document.getElementById('nurse-request-card-' + cleanId) || 
                 document.querySelector('[id*="' + cleanCode + '"]');
    if (card) {
        card.style.transition = 'all 0.3s ease';
        card.style.opacity = '0';
        card.style.transform = 'scale(0.95)';
        setTimeout(() => card.remove(), 300);
    }

    if (typeof closeOldestPendingModal === 'function') {
        closeOldestPendingModal(cleanId);
    }

    liveNursePendingList = (liveNursePendingList || []).filter(a => 
        String(a.id) !== cleanId && 
        String(a.code || '').replace(/^#/, '') !== cleanCode
    );
    window._lastRenderedPendingSig = '';

    const elCountPending = document.getElementById('nurseCountPending');
    if (elCountPending) elCountPending.innerText = liveNursePendingList.length;
    document.querySelectorAll('.request-count-badge').forEach(b => {
        b.innerText = liveNursePendingList.length;
        b.style.display = liveNursePendingList.length > 0 ? 'inline-block' : 'none';
    });
    const elPending = document.getElementById('nurse-stat-pending');
    if (elPending) elPending.innerText = liveNursePendingList.length;

    if (liveNursePendingList.length === 0 && typeof renderPendingNurseRequestsList === 'function') {
        renderPendingNurseRequestsList([]);
    }

    if (typeof showToast === 'function' && claimerNurseName) {
        showToast('ℹ️ Ca trực ' + (claimedCode || ('#' + cleanId)) + ' đã được ' + claimerNurseName + ' tiếp nhận trước.', 'info');
    }
}

window.addEventListener('storage', function(e) {
    if (e.key === 'bbcare_live_nurse_request_claimed' && e.newValue) {
        try {
            const data = JSON.parse(e.newValue);
            handleShiftClaimedRemotely(data.appointmentId, data.code, data.nurseName);
        } catch(err) {}
    }
});

if (nurseSyncChannel) {
    nurseSyncChannel.onmessage = function(ev) {
        if (ev.data && ev.data.type === 'SHIFT_CLAIMED') {
            handleShiftClaimedRemotely(ev.data.appointmentId, ev.data.code, ev.data.nurseName);
        }
    };
}


function fixVietnameseEncoding(str) {
    if (!str) return '';
    let s = String(str);
    const dict = [
        ['Tr?n', 'Trần'],
        ['Nguy?n', 'Nguyễn'],
        ['tu?i', 'tuổi'],
        ['H?i Châu', 'Hải Châu'],
        ['mui h?ng', 'mũi họng'],
        ['vi?m ph? qu?n', 'viêm phế quản'],
        ['c?n', 'cần'],
        ['th?n nhi?t', 'thân nhiệt'],
        ['Ðà N?ng', 'Đà Nẵng'],
        ['Ðà Nẵng', 'Đà Nẵng'],
        ['Ð', 'Đ'],
        ['Ði?u du?ng', 'Điều dưỡng'],
        ['Ánh H?ng', 'Ánh Hồng'],
        ['dã nh?n', 'đã nhận'],
        ['cham sóc', 'chăm sóc'],
        ['s? có m?t', 'sẽ có mặt'],
        ['dúng gi?', 'đúng giờ'],
        ['Th? Hoa', 'Thị Hoa'],
        ['Th? Hòa', 'Thị Hòa'],
        ['Th? Mai', 'Thị Mai'],
        ['v?t loét', 'vết loét'],
        ['v?t loAct', 'vết loét'],
        ['Ð?t ?ng', 'Đặt ống'],
        ['d? dày', 'dạ dày'],
        ['li?t giu?ng', 'liệt giường'],
        ['Ð? Van H?o', 'Đỗ Văn Hảo'],
        ['Đ? Van H?o', 'Đỗ Văn Hảo'],
        ['C? ông', 'Cụ ông'],
        ['C? bà', 'Cụ bà'],
        ['Luong B?ng', 'Lương Bằng'],
        ['Ti?u du?ng', 'Tiểu đường'],
        ['thoái hóa kh?p', 'thoái hóa khớp'],
        ['M?:', 'Mẹ:'],
        ['Ch? Lan', 'Chị Lan'],
        ['Ch? Hà', 'Chị Hà'],
        ['Anh Tu?n', 'Anh Tuấn']
    ];
    dict.forEach(([k, v]) => {
        s = s.split(k).join(v);
    });
    return s;
}

let TODAY_NURSE_DATE = '2026-10-14';
let currentNurseSelectedDate = TODAY_NURSE_DATE;
let NURSE_SHIFTS_DATA = {};
let allNurseLoadedAppointments = [];

// Thông tin cố định chuẩn của đội ngũ Điều dưỡng BBCare (Tránh bị đè tên Khách hàng từ localStorage)
const NURSE_INFO_MAP = {
    'hong': { name: 'ĐD. Nguyễn Thị Ánh Hồng', email: 'anhhong.nurse@bbcare.vn', avatar: '/images/nurses/nurse_hong.jpg', code: 'DD-0808' },
    'minh': { name: 'ĐD. Nguyễn Văn Minh', email: 'vanminh.nurse@bbcare.vn', avatar: '/images/nurses/nurse_minh.jpg', code: 'DD-0801' },
    'mai': { name: 'ĐD. Trần Thị Mai', email: 'thimai.nurse@bbcare.vn', avatar: '/images/nurses/nurse_mai.jpg', code: 'DD-0802' },
    'lan': { name: 'ĐD. Trần Thị Lan', email: 'thilan.nurse@bbcare.vn', avatar: '/images/nurses/nurse_lan.jpg', code: 'DD-0803' },
    'ha': { name: 'ĐD. Phạm Thanh Hà', email: 'thanhha.nurse@bbcare.vn', avatar: '/images/nurses/nurse_ha.jpg', code: 'DD-0804' },
    'quan': { name: 'BS. Lê Hoàng Quân', email: 'hoangquan.doc@bbcare.vn', avatar: '/images/nurses/nurse_quan.jpg', code: 'BS-0805' },
    'thao': { name: 'ĐD. Vũ Phương Thảo', email: 'phuongthao.nurse@bbcare.vn', avatar: '/images/nurses/nurse_thao.jpg', code: 'DD-0806' },
    'bao': { name: 'ĐD. Đỗ Quốc Bảo', email: 'quocbao.nurse@bbcare.vn', avatar: '/images/nurses/nurse_bao.jpg', code: 'DD-0807' }
};

function getActiveNurseId() {
    return (typeof localStorage !== 'undefined' ? localStorage.getItem('bbcare_nurse_id') : '') || 'hong';
}
function getActiveNurseName() {
    const id = getActiveNurseId();
    let saved = typeof localStorage !== 'undefined' ? (localStorage.getItem('bbcare_nurse_name') || '') : '';
    if (saved && !saved.includes('?') && (saved.startsWith('ĐD.') || saved.startsWith('BS.'))) {
        return (typeof fixVietnameseEncoding === 'function') ? fixVietnameseEncoding(saved) : saved;
    }
    return 'ĐD. Nguyễn Thị Ánh Hồng';
}
function isMatchCurrentNurse(a) {
    if (!a) return false;
    const curId = getActiveNurseId();
    const curName = getActiveNurseName();
    const nId = String((a.nurse && a.nurse.id) ? a.nurse.id : (a.nurseId || a.nurseKey || ''));
    const nName = String((a.nurse && a.nurse.fullName) ? a.nurse.fullName : (a.nurseName || ''));
    if (nId && nId === curId) return true;
    if (curId === 'hong' && (nId === 'hong' || nName.includes('Hồng'))) return true;
    if (curName && nName && (nName.includes(curName) || curName.includes(nName))) return true;
    return false;
}

const NURSE_AVATARS_MAP = {
    'bao': '/images/nurses/nurse_bao.jpg',
    'ha': '/images/nurses/nurse_ha.jpg',
    'hong': '/images/nurses/nurse_hong.jpg',
    'lan': '/images/nurses/nurse_lan.jpg',
    'mai': '/images/nurses/nurse_mai.jpg',
    'minh': '/images/nurses/nurse_minh.jpg',
    'quan': '/images/nurses/nurse_quan.jpg',
    'thao': '/images/nurses/nurse_thao.jpg'
};

function updateNurseSidebarProfile() {
    const id = getActiveNurseId();
    const info = NURSE_INFO_MAP[id] || NURSE_INFO_MAP['hong'];
    const name = getActiveNurseName();

    const elName = document.querySelector('.sidebar-user-card h4');
    if (elName) elName.textContent = name;

    const elSub = document.querySelector('.sidebar-user-card p');
    if (elSub) {
        elSub.textContent = `${info.email} • Mã: ${info.code}`;
    }

    const elImg = document.querySelector('.sidebar-user-card img');
    if (elImg) {
        elImg.src = info.avatar;
        elImg.alt = name;
        elImg.onerror = function() {
            this.src = '/images/nurses/nurse_hong.jpg';
        };
    }
}

// Khởi tạo ngày hôm nay theo hệ thống
function initNurseTodayDate() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    TODAY_NURSE_DATE = `${y}-${m}-${day}`;
    currentNurseSelectedDate = TODAY_NURSE_DATE;
    updateNurseSidebarProfile();
}
initNurseTodayDate();

// Hàm xác định xem ca trực theo ngày & khung giờ đã kết thúc chưa
function isShiftDateTimePassed(dateStr, slotStr) {
    if (!dateStr) return false;
    if (dateStr < TODAY_NURSE_DATE) return true;
    if (dateStr > TODAY_NURSE_DATE) return false;

    // Cùng ngày hôm nay -> kiểm tra giờ kết thúc ca
    if (!slotStr) return false;
    const now = new Date();
    const currentMinutes = now.getHours() * 60 + now.getMinutes();

    // Tìm giờ kết thúc, ví dụ "08:00 – 12:00" -> endTime "12:00"
    const match = slotStr.match(/(\d{1,2}):(\d{2})\s*[–\-]\s*(\d{1,2}):(\d{2})/);
    if (match) {
        const endHour = parseInt(match[3], 10);
        const endMinute = parseInt(match[4], 10);
        const endMinutes = endHour * 60 + endMinute;
        return currentMinutes >= endMinutes;
    }
    return false;
}
window.isShiftDateTimePassed = isShiftDateTimePassed;

// Đồng bộ ca trực thực tế của Điều dưỡng từ Backend SQL Server
async function loadNurseRealAppointments() {
    try {
        const res = await fetch('/api/appointments');
        if (!res.ok) return;
        const apiList = await res.json();
        if (!Array.isArray(apiList)) return;

        allNurseLoadedAppointments = apiList;

        // Lọc các ca phân công cho Điều dưỡng đang trực
        const myAppts = apiList.filter(isMatchCurrentNurse);

        // Xây dựng lại NURSE_SHIFTS_DATA từ SQL Server
        NURSE_SHIFTS_DATA = {};

        myAppts.forEach(apt => {
            const rawCode = apt.code ? (apt.code.startsWith('#') ? apt.code : '#' + apt.code) : ('#BK-' + apt.id);
            const pName = fixVietnameseEncoding(apt.patientName || 'Khách hàng');
            const pPhone = apt.patientPhone || '0905 123 456';
            const pAddr = fixVietnameseEncoding(apt.patientAddress || 'Đà Nẵng');
            const sName = fixVietnameseEncoding(apt.serviceName || 'Chăm sóc y tế tại nhà');

            // Parse scheduleDaysJson nếu là gói đa ngày
            let scheduleDays = [];
            if (apt.scheduleDaysJson) {
                try {
                    const parsed = JSON.parse(apt.scheduleDaysJson);
                    if (Array.isArray(parsed) && parsed.length > 0) {
                        scheduleDays = parsed;
                    }
                } catch(e) {}
            }

            if (scheduleDays.length > 1) {
                // Tách từng buổi vào từng ngày
                scheduleDays.forEach((sd, idx) => {
                    const sDate = sd.date || apt.appointmentDate;
                    const sSlot = resolveExactShiftDisplay(sd.slot || apt.timeSlot, apt, sd);
                    const shiftCode = `${rawCode} (Buổi ${idx+1}/${scheduleDays.length})`;
                    
                    const isPassed = typeof isShiftDateTimePassed === 'function' 
                        ? isShiftDateTimePassed(sDate, sSlot) 
                        : (sDate < TODAY_NURSE_DATE);

                    let shiftStatus = 'active';
                    let shiftStatusText = 'Đang thực hiện ca trực';

                    // XÁC ĐỊNH CHUẨN XÁC THEO THỜI GIAN: TƯƠNG LAI -> SẮP TRỰC, QUÁ KHỨ -> ĐÃ KẾT THÚC, HÔM NAY -> ĐANG/SẮP/ĐÃ
                    if (sDate > TODAY_NURSE_DATE) {
                        shiftStatus = 'upcoming';
                        shiftStatusText = 'Ca sắp tới (Chưa diễn ra)';
                    } else if (apt.status === 'cancelled') {
                        shiftStatus = 'cancelled';
                        shiftStatusText = 'Ca trực đã hủy';
                    } else if (sDate < TODAY_NURSE_DATE) {
                        shiftStatus = 'completed';
                        shiftStatusText = 'Đã hoàn tất ca trực';
                    } else {
                        // Ngày hôm nay (sDate === TODAY_NURSE_DATE)
                        if (isPassed || apt.status === 'completed' || sd.status === 'COMPLETED') {
                            shiftStatus = 'completed';
                            shiftStatusText = 'Đã kết thúc ca hôm nay';
                        } else {
                            shiftStatus = 'active';
                            shiftStatusText = 'Đang thực hiện ca trực';
                        }
                    }

                    // Lưu ca trực theo ngày
                    if (!NURSE_SHIFTS_DATA[sDate] || shiftStatus === 'active') {
                        NURSE_SHIFTS_DATA[sDate] = {
                            id: apt.id + '_day_' + (idx+1),
                            rawId: apt.id,
                            code: shiftCode,
                            parentCode: rawCode,
                            patient: pName,
                            gender: apt.patientAge ? `${apt.patientAge} tuổi` : 'Bệnh nhân',
                            shiftName: sSlot,
                            frequency: `Gói ${scheduleDays.length} buổi (Buổi ${idx+1})`,
                            package: sName,
                            time: sSlot,
                            status: shiftStatus,
                            statusText: shiftStatusText,
                            address: pAddr,
                            contactPerson: fixVietnameseEncoding(apt.contactPerson || 'Gia đình bệnh nhân'),
                            phone: pPhone,
                            vitals: { hr: apt.heartRate || '78', bp: apt.bloodPressure || '120/80', spo2: apt.spo2 || '98', temp: '36.8' },
                            note: fixVietnameseEncoding(apt.reason || apt.nurseNotes || 'ĐD. Ánh Hồng trực ca chăm sóc'),
                            date: sDate
                        };
                    }
                });
            } else {
                // Ca đơn 1 ngày
                const sDate = apt.appointmentDate || TODAY_NURSE_DATE;
                const sSlot = resolveExactShiftDisplay(apt.timeSlot, apt);
                
                const isPassed = typeof isShiftDateTimePassed === 'function' 
                    ? isShiftDateTimePassed(sDate, sSlot) 
                    : (sDate < TODAY_NURSE_DATE);

                let shiftStatus = 'active';
                let shiftStatusText = 'Đang thực hiện ca trực';

                // XÁC ĐỊNH CHUẨN XÁC THEO THỜI GIAN: TƯƠNG LAI -> SẮP TRỰC, QUÁ KHỨ -> ĐÃ KẾT THÚC, HÔM NAY -> ĐANG/SẮP/ĐÃ
                if (sDate > TODAY_NURSE_DATE) {
                    shiftStatus = 'upcoming';
                    shiftStatusText = 'Ca sắp tới (Chưa diễn ra)';
                } else if (apt.status === 'cancelled') {
                    shiftStatus = 'cancelled';
                    shiftStatusText = 'Ca trực đã hủy';
                } else if (sDate < TODAY_NURSE_DATE) {
                    shiftStatus = 'completed';
                    shiftStatusText = 'Đã hoàn tất ca trực';
                } else {
                    // Ngày hôm nay (sDate === TODAY_NURSE_DATE)
                    if (isPassed || apt.status === 'completed') {
                        shiftStatus = 'completed';
                        shiftStatusText = 'Đã kết thúc ca hôm nay';
                    } else {
                        shiftStatus = 'active';
                        shiftStatusText = 'Đang thực hiện ca trực';
                    }
                }

                if (!NURSE_SHIFTS_DATA[sDate] || shiftStatus === 'active') {
                    NURSE_SHIFTS_DATA[sDate] = {
                        id: apt.id,
                        rawId: apt.id,
                        code: rawCode,
                        parentCode: rawCode,
                        patient: pName,
                        gender: apt.patientAge ? `${apt.patientAge} tuổi` : 'Bệnh nhân',
                        shiftName: sSlot,
                        frequency: 'Đặt theo buổi',
                        package: sName,
                        time: sSlot,
                        status: shiftStatus,
                        statusText: shiftStatusText,
                        address: pAddr,
                        contactPerson: fixVietnameseEncoding(apt.contactPerson || 'Gia đình bệnh nhân'),
                        phone: pPhone,
                        vitals: { hr: apt.heartRate || '78', bp: apt.bloodPressure || '120/80', spo2: apt.spo2 || '98', temp: '36.8' },
                        note: fixVietnameseEncoding(apt.reason || apt.nurseNotes || 'ĐD. Ánh Hồng trực ca chăm sóc'),
                        date: sDate
                    };
                }
            }
        });

        // Vẽ lại dải tuần và thẻ ca trực
        renderNurseWeeklyStrip();
        renderNurseActiveShiftCard(currentNurseSelectedDate);
        renderNurseDashboardBanner();
        renderNurseDashboardRecentAppointments();
        if (typeof renderNurseWeeklyTimetable === 'function') {
            renderNurseWeeklyTimetable();
        }
    } catch(err) {
        console.warn('Lỗi loadNurseRealAppointments:', err);
    }
}

// Vẽ dải 7 ngày của tuần chứa ngày được chọn
function renderNurseWeeklyStrip() {
    const strip = document.getElementById('nurseWeeklyStrip');
    if (!strip) return;

    const baseDate = new Date(currentNurseSelectedDate || TODAY_NURSE_DATE);
    const dayOfWeek = baseDate.getDay(); // 0 is Sunday
    // Tính ngày Thứ 2 đầu tuần (hoặc Chủ Nhật)
    const startOfWeek = new Date(baseDate);
    const diff = (dayOfWeek === 0 ? -6 : 1) - dayOfWeek;
    startOfWeek.setDate(baseDate.getDate() + diff);

    const dayNames = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];

    let html = '';
    for (let i = 0; i < 7; i++) {
        const cur = new Date(startOfWeek);
        cur.setDate(startOfWeek.getDate() + i);
        const y = cur.getFullYear();
        const m = String(cur.getMonth() + 1).padStart(2, '0');
        const d = String(cur.getDate()).padStart(2, '0');
        const dateStr = `${y}-${m}-${d}`;

        const isSelected = (dateStr === currentNurseSelectedDate);
        const isToday = (dateStr === TODAY_NURSE_DATE);
        const shift = NURSE_SHIFTS_DATA[dateStr];

        let badgeText = 'Trống ca';
        let extraClass = '';
        if (shift) {
            if (dateStr > TODAY_NURSE_DATE) {
                // TƯƠNG LAI -> TUYỆT ĐỐI CHỈ LÀ SẮP TRỰC
                badgeText = 'Sắp trực';
                extraClass = 'has-shift';
            } else if (dateStr < TODAY_NURSE_DATE) {
                // QUÁ KHỨ -> ĐÃ KẾT THÚC
                badgeText = 'Đã kết thúc';
                extraClass = 'completed-shift';
            } else {
                // HÔM NAY
                if (shift.status === 'completed') {
                    badgeText = 'Đã kết thúc';
                    extraClass = 'completed-shift';
                } else {
                    badgeText = 'Đang trực';
                    extraClass = 'has-shift active-today';
                }
            }
        } else if (isToday) {
            badgeText = 'Hôm nay';
        }

        html += `
            <div class="nurse-day-pill ${isSelected ? 'active' : ''} ${extraClass}" onclick="selectNurseShiftDate('${dateStr}')">
                <span class="day-name">${dayNames[cur.getDay()]}</span>
                <span class="day-number">${d}</span>
                <span class="day-badge">${badgeText}</span>
            </div>
        `;
    }
    strip.innerHTML = html;

    // Cập nhật nhãn top bar
    const labelDateEl = document.getElementById('nurseCalSelectedDateText');
    if (labelDateEl) {
        const parts = currentNurseSelectedDate.split('-');
        if (parts.length === 3) {
            const dObj = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]));
            const fullDays = ['Chủ Nhật', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];
            labelDateEl.innerText = `${fullDays[dObj.getDay()]}, ${parts[2]}/${parts[1]}/${parts[0]}`;
        }
    }

    const relBadge = document.getElementById('nurseCalDayRelativeBadge');
    if (relBadge) {
        if (currentNurseSelectedDate === TODAY_NURSE_DATE) {
            relBadge.style.display = 'inline-block';
            relBadge.className = 'badge-status badge-confirmed';
            relBadge.innerText = 'Hôm nay';
        } else if (currentNurseSelectedDate < TODAY_NURSE_DATE) {
            relBadge.style.display = 'inline-block';
            relBadge.className = 'badge-status badge-completed';
            relBadge.innerText = 'Ngày trước';
        } else {
            relBadge.style.display = 'inline-block';
            relBadge.className = 'badge-status badge-pending';
            relBadge.innerText = 'Tương lai';
        }
    }

    const picker = document.getElementById('nurseShiftDatePicker');
    if (picker) picker.value = currentNurseSelectedDate;
}

// Chọn ngày trên lịch
function selectNurseShiftDate(dateStr) {
    if (!dateStr) return;
    currentNurseSelectedDate = dateStr;
    renderNurseWeeklyStrip();
    renderNurseActiveShiftCard(dateStr);
}

// Quay lại hôm nay
function selectNurseToday() {
    selectNurseShiftDate(TODAY_NURSE_DATE);
}

// Tiến / Lùi 1 ngày
function navigateNurseDate(delta) {
    const cur = new Date(currentNurseSelectedDate || TODAY_NURSE_DATE);
    cur.setDate(cur.getDate() + delta);
    const y = cur.getFullYear();
    const m = String(cur.getMonth() + 1).padStart(2, '0');
    const d = String(cur.getDate()).padStart(2, '0');
    selectNurseShiftDate(`${y}-${m}-${d}`);
}

// Tiến / Lùi 1 tuần
function navigateNurseWeek(weekDelta) {
    const cur = new Date(currentNurseSelectedDate || TODAY_NURSE_DATE);
    cur.setDate(cur.getDate() + (weekDelta * 7));
    const y = cur.getFullYear();
    const m = String(cur.getMonth() + 1).padStart(2, '0');
    const d = String(cur.getDate()).padStart(2, '0');
    selectNurseShiftDate(`${y}-${m}-${d}`);
}
window.navigateNurseWeek = navigateNurseWeek;

// Hiển thị nội dung ca trực tại Tab 3 cho ngày dateStr
function renderNurseActiveShiftCard(dateStr) {
    const container = document.getElementById('nurseActiveShiftContainer');
    if (!container) return;

    const shift = NURSE_SHIFTS_DATA[dateStr];

    if (!shift) {
        container.innerHTML = `
            <div style="text-align: center; padding: 56px 20px; background: #ffffff; border-radius: 18px; border: 2px dashed #cbd5e1; margin-top: 10px;">
                <div style="width: 72px; height: 72px; background: #f1f5f9; border-radius: 50%; display: flex; align-items: center; justify-content: center; margin: 0 auto 16px; font-size: 32px; color: #94a3b8;">
                    <i class="fa-regular fa-calendar-xmark"></i>
                </div>
                <h4 style="margin: 0 0 8px; color: #1e293b; font-size: 17px; font-weight: 800;">Không có ca trực nào trong ngày ${dateStr}</h4>
                <p style="margin: 0 0 18px; color: #64748b; font-size: 14px;">Bạn không có lịch hẹn hoặc ca khám nào được phân công vào ngày này.</p>
                <button type="button" class="btn-action-sm btn-primary-sm" onclick="selectNurseToday()" style="background: #0284c7; color: #fff; padding: 9px 20px; border-radius: 9px; font-weight: 700; border: none; cursor: pointer;">
                    <i class="fa-solid fa-calendar-check"></i> Quay lại ca trực hôm nay
                </button>
            </div>
        `;
        return;
    }

    // Xác định huy hiệu trạng thái & thông điệp tự động kết thúc
    let statusPillHtml = '';
    let autoCompletionNotice = '';

    if (shift.status === 'completed') {
        statusPillHtml = `
            <div class="shift-status-pill completed" style="background: #ecfdf5; border: 1.5px solid #a7f3d0; color: #047857; padding: 6px 14px; border-radius: 20px; font-weight: 800; display: inline-flex; align-items: center; gap: 6px;">
                <i class="fa-solid fa-circle-check" style="color: #10b981;"></i>
                <span>Đã kết thúc ca trực</span>
            </div>
        `;
        autoCompletionNotice = ''; // Bỏ hoàn toàn thông báo ca trực tự động kết thúc theo yêu cầu người dùng
    } else if (shift.status === 'upcoming') {
        statusPillHtml = `
            <div class="shift-status-pill upcoming" style="background: #eff6ff; border: 1.5px solid #bfdbfe; color: #1d4ed8; padding: 6px 14px; border-radius: 20px; font-weight: 800; display: inline-flex; align-items: center; gap: 6px;">
                <i class="fa-solid fa-clock" style="color: #2563eb;"></i>
                <span>Chưa tới ngày thực hiện (Ca sắp tới)</span>
            </div>
        `;
        autoCompletionNotice = `
            <div style="background: #eff6ff; border: 1.5px solid #bfdbfe; border-radius: 14px; padding: 14px 18px; margin: 18px 0; display: flex; align-items: center; gap: 10px;">
                <i class="fa-solid fa-calendar-day" style="font-size: 22px; color: #2563eb;"></i>
                <div>
                    <strong style="color: #1e40af; font-size: 14px;">Ca trực thuộc gói theo dõi theo tuần / định kỳ</strong>
                    <div style="font-size: 12.5px; color: #475569; margin-top: 2px;">Vui lòng chuẩn bị dụng cụ y tế và có mặt đúng ngày hẹn ${shift.date}. Ca trực sẽ tự động hoàn thành khi hết giờ trực.</div>
                </div>
            </div>
        `;
    } else {
        statusPillHtml = `
            <div id="status-badge-current" class="shift-status-pill" style="background: #ecfdf5; border: 1.5px solid #6ee7b7; color: #047857; padding: 6px 14px; border-radius: 20px; font-weight: 800; display: inline-flex; align-items: center; gap: 6px;">
                <span class="pulse-dot"></span>
                <span>Đang trong khung giờ ca trực</span>
            </div>
        `;
        autoCompletionNotice = `
            <div style="background: #f8fafc; border: 1.5px solid #e2e8f0; border-radius: 14px; padding: 14px 18px; margin: 18px 0; display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 10px;">
                <div style="display: flex; align-items: center; gap: 10px;">
                    <i class="fa-solid fa-shield-heart" style="font-size: 22px; color: #0284c7;"></i>
                    <div>
                        <strong style="color: #0f172a; font-size: 14px;">Quy trình ca trực tự động kết thúc</strong>
                        <div style="font-size: 12.5px; color: #64748b; margin-top: 2px;">Khi hết khung giờ trực, hệ thống sẽ tự động hoàn tất ca mà không cần xác nhận thủ công.</div>
                    </div>
                </div>

            </div>
        `;
    }

    const cleanCode = '#' + (shift.code || 'BK-CA').replace(/#/g, '');
    const rawContact = shift.contactPerson || 'Gia đình bệnh nhân';
    const cleanContact = rawContact.replace(/^ĐD\.?\s*/i, '').trim();
    const isShiftFullyFinished = (dateStr < TODAY_NURSE_DATE) || 
                                 (dateStr === TODAY_NURSE_DATE && (shift.status === 'completed' || isShiftDateTimePassed(dateStr, shift.time)));

    container.innerHTML = `
        <div class="active-shift-hero-card modern-active-card">
            <!-- Top Profile Header -->
            <div class="shift-hero-top">
                <div class="patient-profile-large">
                    <div class="patient-avatar-modern">
                        <i class="fa-solid fa-user-injured"></i>
                    </div>
                    <div class="patient-header-details">
                        <h3>
                            <span>${shift.patient}</span>
                            <span class="shift-code-tag">${cleanCode}</span>
                        </h3>
                        <div class="patient-header-meta">
                            <span><i class="fa-solid fa-venus-mars" style="color: #0284c7;"></i> ${shift.gender}</span>
                            <span><i class="fa-solid fa-clock" style="color: #0284c7;"></i> Ca trực: ${shift.time} (${shift.date})</span>
                            <span><i class="fa-solid fa-shield-halved" style="color: #10b981;"></i> ${shift.frequency}</span>
                        </div>
                    </div>
                </div>
                <div>${statusPillHtml}</div>
            </div>

            <!-- Compact Information Strip -->
            <div class="modern-shift-info-strip">
                <div class="modern-info-item">
                    <span class="modern-info-lbl"><i class="fa-solid fa-location-dot" style="color: #ef4444;"></i> Địa chỉ:</span>
                    <span class="modern-info-val">${shift.address}</span>
                </div>
                <div class="modern-info-item">
                    <span class="modern-info-lbl"><i class="fa-solid fa-phone" style="color: #10b981;"></i> Người đặt ca:</span>
                    <span class="modern-info-val"><strong>${cleanContact}</strong> • SĐT: <a href="tel:${shift.phone}">${shift.phone}</a></span>
                </div>
            </div>

            <!-- Auto Completion Notice Banner -->
            ${autoCompletionNotice}

            <!-- Đánh Giá Của Khách Hàng / User: CHỈ HIỂN THỊ KHI ĐÃ HOÀN TẤT CA TRỰC -->
            ${isShiftFullyFinished ? `
            <div class="user-review-card-box">
                <div class="user-review-header">
                    <span style="font-size: 13.5px; font-weight: 800; color: #1e293b; display: flex; align-items: center; gap: 6px;">
                        <i class="fa-solid fa-star" style="color: #f59e0b;"></i> Đánh Giá Từ Gia Đình & Bệnh Nhân
                    </span>
                    <span class="user-review-rating-stars">
                        5.0 <i class="fa-solid fa-star" style="font-size: 10px;"></i> (Rất hài lòng)
                    </span>
                </div>
                <div class="user-review-quote">
                    "${shift.note && !shift.note.includes('trực ca') ? shift.note : 'Điều dưỡng đến rất đúng giờ, thao tác y tế nhẹ nhàng, chu đáo và tận tâm. Gia đình rất an tâm và cảm ơn!'}"
                </div>
                <div class="user-review-meta">
                    <span><i class="fa-solid fa-user-check" style="color: #16a34a; margin-right: 4px;"></i>Người đánh giá: <strong>${cleanContact}</strong></span>
                    <span><i class="fa-regular fa-clock" style="margin-right: 4px;"></i>${shift.date} • Đã đồng bộ sang hồ sơ</span>
                </div>
            </div>` : ''}</div>
        </div>
    `;
}


function removeNurseIncomingModal() {
    const modal = document.getElementById('nurseIncomingCallModal');
    if (modal) {
        modal.remove();
    }
}

let lastHandledLiveRequestId = null;

let liveNursePendingList = [];
let nurseLastAlertedApptId = null;


async function updateNurseDashboardStats(pendingList) {
    try {
        const pList = (pendingList && Array.isArray(pendingList)) ? pendingList : (liveNursePendingList || []);
        const pendingCount = pList.length;

        // 1. Cập nhật Yêu cầu chờ nhận
        const elPending = document.getElementById('nurse-stat-pending');
        if (elPending) elPending.innerText = pendingCount;
        const badges = document.querySelectorAll('.request-count-badge');
        badges.forEach(b => { b.innerText = pendingCount; });

        const elPendingTrend = document.getElementById('nurse-stat-pending-trend');
        if (elPendingTrend) {
            elPendingTrend.innerHTML = pendingCount > 0 
                ? '<i class="fa-solid fa-arrow-up"></i> ' + pendingCount + ' ca cần phản hồi ngay' 
                : '<i class="fa-solid fa-circle-check"></i> Đã phản hồi toàn bộ';
        }

        // 2. Fetch danh sách appointments từ API để tính ca đang thực hiện, hoàn thành, thu nhập
        let allAppts = [];
        try {
            const res = await fetch('/api/appointments');
            if (res.ok) allAppts = await res.json() || [];
        } catch(e) {}

        const myAppts = allAppts.filter(isMatchCurrentNurse);

        // Đọc thêm từ localStorage nếu có ca đã nhận lịch
        let localConfirmedCount = 0;
        let localConfirmedIncome = 0;
        try {
            const rawResp = localStorage.getItem('bbcare_live_nurse_response');
            if (rawResp) {
                const respObj = JSON.parse(rawResp);
                if (respObj && respObj.scheduleConfirmed) {
                    localConfirmedCount++;
                    localConfirmedIncome += 350000;
                }
            }
        } catch(e) {}

        // 3. Ca đang thực hiện: 1 (ca trọng điểm hôm nay) + số ca confirmed
        const confirmedApi = myAppts.filter(a => a.status === 'confirmed' || a.status === 'active' || a.status === 'CONFIRMED');
        const activeCount = 1 + confirmedApi.length + (confirmedApi.length === 0 ? localConfirmedCount : 0);
        const elActive = document.getElementById('nurse-stat-active');
        if (elActive) elActive.innerText = activeCount;

        const elCountPending = document.getElementById('nurseCountPending');
        if (elCountPending) elCountPending.innerText = pendingCount;
        const elCountConfirmed = document.getElementById('nurseCountConfirmed');
        if (elCountConfirmed) elCountConfirmed.innerText = confirmedApi.length;

        // 4. Ca hoàn thành tháng này: 48 (cơ sở) + ca hoàn thành API
        const completedApi = myAppts.filter(a => a.status === 'completed' || a.status === 'COMPLETED');
        const completedCount = 48 + completedApi.length;
        const elCompleted = document.getElementById('nurse-stat-completed');
        if (elCompleted) elCompleted.innerText = completedCount;

        // 5. Thu nhập tạm tính: 14.400.000 + tổng tiền các ca confirmed & completed
        let extraIncome = 0;
        confirmedApi.forEach(a => { extraIncome += (Number(a.price) || 350000); });
        completedApi.forEach(a => { extraIncome += (Number(a.price) || 350000); });
        if (confirmedApi.length === 0 && localConfirmedCount > 0) {
            extraIncome += localConfirmedIncome;
        }
        const totalIncome = 14400000 + extraIncome;
        const elIncome = document.getElementById('nurse-stat-income');
        if (elIncome) elIncome.innerText = totalIncome.toLocaleString('vi-VN') + 'đ';
    } catch(err) {
        console.warn('Error updating nurse dashboard stats:', err);
    }
}

async function checkIncomingLiveNurseRequest() {
    try {
        let liveReq = null;
        try {
            const raw = localStorage.getItem('bbcare_live_nurse_request');
            if (raw) {
                liveReq = JSON.parse(raw);
            }
        } catch(e) {}

        // 1. Kiểm tra dọn sạch liveReq nếu không hợp lệ hoặc đã được xác nhận / đã được nhận trước bởi y tá khác
        if (liveReq) {
            const cleanCode = String(liveReq.code || '').replace(/^#/, '');
            const isInvalid = !liveReq.id || String(liveReq.id) === 'undefined' || (liveReq.code && String(liveReq.code).includes('undefined'));
            const isConfirmed = (liveReq.status && liveReq.status.toLowerCase() === 'confirmed') ||
                                (liveReq.scheduleConfirmed === true) ||
                                (liveReq.id && localStorage.getItem('bbcare_popup_confirmed_' + liveReq.id)) ||
                                (liveReq.id && localStorage.getItem('bbcare_nurse_confirmed_' + liveReq.id)) ||
                                localStorage.getItem('bbcare_shift_claimed_' + cleanCode) ||
                                localStorage.getItem('bbcare_shift_claimed_' + liveReq.id);
            if (isInvalid || isConfirmed) {
                localStorage.removeItem('bbcare_live_nurse_request');
                liveReq = null;
            }
        }

        // 2. Lấy danh sách ca pending thực tế từ SQL Server (CHỈ LẤY status = pending)
        const curNId = getActiveNurseId();
        const res = await fetch('/api/appointments/pending' + (curNId ? ('?nurseId=' + encodeURIComponent(curNId)) : ''));
        let list = [];
        if (res.ok) {
            list = await res.json() || [];
        }

        // Chỉ giữ các ca hợp lệ từ SQL có status là pending và chưa được y tá này xác nhận
        list = list.filter(a => a && a.id && String(a.id) !== 'undefined' && a.status === 'pending' && !localStorage.getItem('bbcare_nurse_confirmed_' + a.id));

        // 3. Nếu có liveReq hợp lệ, đối chiếu với danh sách SQL
        if (liveReq && liveReq.id) {
            const cleanCode = String(liveReq.code || '').replace(/^#/, '');
            const isAlreadyClaimed = localStorage.getItem('bbcare_shift_claimed_' + cleanCode) ||
                                     localStorage.getItem('bbcare_shift_claimed_' + liveReq.id) ||
                                     localStorage.getItem('bbcare_nurse_confirmed_' + liveReq.id);
            if (isAlreadyClaimed) {
                localStorage.removeItem('bbcare_live_nurse_request');
                liveReq = null;
            } else {
                const existIdx = list.findIndex(a => String(a.id) === String(liveReq.id) || (a.code && a.code === liveReq.code));
                if (existIdx >= 0) {
                    list[existIdx] = { ...list[existIdx], ...liveReq };
                    const item = list.splice(existIdx, 1)[0];
                    list.unshift(item);
                } else {
                    // Nếu ca liveReq gửi quá 30 giây mà SQL không còn trả về pending, chứng tỏ y tá khác đã chốt hoặc hủy -> Xóa!
                    const reqAge = Date.now() - (liveReq.timestamp || (Date.now() - 45000));
                    if (reqAge > 30000) {
                        localStorage.removeItem('bbcare_live_nurse_request');
                        liveReq = null;
                    } else {
                        list.unshift(liveReq);
                    }
                }
            }
        }

        liveNursePendingList = list;
        updateNurseDashboardStats(liveNursePendingList);

        // LUÔN CẬP NHẬT ĐỒNG BỘ SỐ ĐẾM CA CHỜ TRÊN SUBTAB VÀ BADGE CHÍNH XÁC 100%
        const countPendingEl = document.getElementById('nurseCountPending');
        if (countPendingEl) countPendingEl.innerText = list.length;
        document.querySelectorAll('.request-count-badge').forEach(b => {
            b.innerText = list.length;
            b.style.display = list.length > 0 ? 'inline-block' : 'none';
        });
        const elPending = document.getElementById('nurse-stat-pending');
        if (elPending) elPending.innerText = list.length;

        const tabReq = document.getElementById('tab-requests');
        if (tabReq && tabReq.classList.contains('active')) {
            if (tabReq.querySelector('input:focus, select:focus, textarea:focus')) {
                return; // Đang tương tác, không re-render làm giật màn hình
            }
            const container = document.getElementById('nurseShiftRequestsContainer');
            const hasCards = container && container.querySelector('[id^="nurse-request-card-"]');
            const newSig = list.map(a => `${a.id}_${a.status}_${a.code}_${a.scheduleDaysJson || ''}`).join('|');
            if (window._lastRenderedPendingSig !== newSig || (list.length > 0 && !hasCards)) {
                window._lastRenderedPendingSig = newSig;
                renderPendingNurseRequestsList(liveNursePendingList);
            }
        }

        // 4. Quản lý Popup Modal: Chỉ hiện khi có ca trực pending thực sự
        if (liveNursePendingList.length > 0) {
            const targetAppt = liveNursePendingList[0];
            const isConfirmed = targetAppt.status === 'confirmed' || localStorage.getItem('bbcare_popup_confirmed_' + targetAppt.id);
            const isDismissed = sessionStorage.getItem('bbcare_popup_dismissed_' + targetAppt.id) ||
                                localStorage.getItem('bbcare_popup_dismissed_' + targetAppt.id);
            if (!isConfirmed && !isDismissed && nurseLastAlertedApptId !== targetAppt.id) {
                nurseLastAlertedApptId = targetAppt.id;
                playNurseNotificationChime(); showNurseNewShiftToast(targetAppt); showOldestPendingNurseModal(targetAppt);
            }
        } else {
            // Đã hết ca chờ xác nhận -> Tự động đóng popup
            const modal = document.getElementById('nurseOldestPendingModal');
            if (modal) modal.remove();
        }
    } catch(err) {
        console.warn('Bcare Nurse Error checking pending requests:', err);
    }
}

function showOldestPendingNurseModal(appt) {
    let modal = document.getElementById('nurseOldestPendingModal');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'nurseOldestPendingModal';
        modal.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,0.75);backdrop-filter:blur(6px);z-index:999999;display:flex;align-items:center;justify-content:center;padding:16px;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;-webkit-font-smoothing:antialiased;animation:fadeIn 0.25s ease;';
        document.body.appendChild(modal);
    }

    const createdTimeStr = appt.createdAt || 'Vừa xong';
    const rawPhone = appt.patientPhone || appt.rawPhone || '0934 567 890';
    const cleanPhone = String(rawPhone).replace(/\D/g, '') || '0934567890';
    const contactName = fixVietnameseEncoding(appt.contactPerson || 'Gia đình bệnh nhân');
    const code = appt.code || ('#BK-' + appt.id);
    const rawPName = appt.patientName || 'Bệnh nhân';
    const cleanPName = rawPName.replace(/\s*\(\d+\s*tuổi\)/gi, '').trim();
    const pAge = appt.patientAge ? (' (' + appt.patientAge + ' tuổi)') : '';
    const displayPatientName = fixVietnameseEncoding(cleanPName) + pAge;
    const pAddr = fixVietnameseEncoding(appt.patientAddress || 'TP. Đà Nẵng');
    const sName = fixVietnameseEncoding(appt.serviceName || 'Chăm sóc y tế tại nhà');
    const rNote = appt.reason ? ('<div style="font-size:12.5px;color:#64748b;margin-top:8px;line-height:1.4;"><i class="fa-solid fa-circle-info" style="color:#f59e0b;"></i> <strong>Ghi chú:</strong> ' + fixVietnameseEncoding(appt.reason) + '</div>') : '';

    modal.innerHTML = '<div style="background:#ffffff;border-radius:22px;max-width:540px;width:100%;box-shadow:0 25px 50px -12px rgba(0,0,0,0.5);overflow:hidden;border:2.5px solid #0284c7;font-family:-apple-system,BlinkMacSystemFont,\'Segoe UI\',Roboto,\'Helvetica Neue\',Arial,sans-serif;">' +
        '<div style="background:linear-gradient(135deg,#0284c7 0%,#0369a1 100%);color:#fff;padding:22px;text-align:center;position:relative;">' +
        '<button type="button" onclick="closeOldestPendingModal(\'' + appt.id + '\')" style="position:absolute;top:16px;right:16px;background:rgba(255,255,255,0.2);border:none;color:#fff;width:32px;height:32px;border-radius:50%;cursor:pointer;font-size:16px;">✕</button>' +
        '<div style="width:64px;height:64px;background:#fff;color:#0284c7;border-radius:50%;margin:0 auto 10px;display:flex;align-items:center;justify-content:center;font-size:30px;box-shadow:0 0 0 6px rgba(255,255,255,0.25);"><i class="fa-solid fa-bell fa-shake"></i></div>' +
        '<h3 style="margin:0 0 4px;font-size:20px;font-weight:800;letter-spacing:-0.2px;">CÓ YÊU CẦU ĐẶT CA TRỰC MỚI!</h3>' +
        '<div style="display:inline-flex;align-items:center;gap:6px;background:rgba(254,240,138,0.25);border:1px solid #fef08a;color:#fef08a;padding:4px 12px;border-radius:20px;font-size:12px;font-weight:700;margin-top:6px;"><i class="fa-solid fa-triangle-exclamation"></i> Ca trực mới tiếp nhận (Gửi lúc ' + createdTimeStr + ')</div>' +
        '</div>' +
        '<div style="padding:20px 24px;">' +
        '<div style="background:#f8fafc;border-radius:14px;padding:16px;border:1.5px solid #e2e8f0;margin-bottom:18px;">' +
        '<div style="display:flex;justify-content:space-between;margin-bottom:8px;font-size:13.5px;"><span style="color:#64748b;"><i class="fa-solid fa-hashtag" style="color:#0284c7;"></i> Mã đơn khám:</span><strong style="color:#0284c7;font-weight:800;">' + code + '</strong></div>' +
        '<div style="display:flex;justify-content:space-between;margin-bottom:8px;font-size:13.5px;"><span style="color:#64748b;"><i class="fa-solid fa-user-injured" style="color:#0284c7;"></i> Người Bệnh:</span><strong style="color:#0f172a;font-weight:700;">' + displayPatientName + '</strong></div>' +
        '<div style="display:flex;justify-content:space-between;margin-bottom:8px;font-size:13.5px;"><span style="color:#64748b;"><i class="fa-solid fa-phone" style="color:#0284c7;"></i> Khách hàng & SĐT:</span><strong style="color:#047857;font-weight:800;">' + contactName + ' · ' + rawPhone + '</strong></div>' +
        '<div style="display:flex;justify-content:space-between;margin-bottom:8px;font-size:13.5px;"><span style="color:#64748b;"><i class="fa-solid fa-location-dot" style="color:#0284c7;"></i> Địa chỉ tận nhà:</span><strong style="color:#334155;text-align:right;max-width:65%;font-size:13px;">' + pAddr + '</strong></div>' +
        '<div style="margin-top:10px;padding-top:10px;border-top:1px dashed #cbd5e1;"><span style="color:#64748b;font-size:12.5px;"><i class="fa-solid fa-notes-medical" style="color:#0284c7;"></i> Dịch vụ yêu cầu:</span><div style="background:#fff;border:1px solid #cbd5e1;padding:8px 12px;border-radius:8px;margin-top:4px;font-size:13px;color:#0f172a;font-weight:700;">' + sName + '</div></div>' +
        rNote +
        '</div>' +
        '<div style="display:flex;flex-direction:column;gap:10px;">' +
        '<button type="button" onclick="navigateToNewRequestsTab(\'' + appt.id + '\')" style="padding:14px;background:linear-gradient(135deg,#0284c7 0%,#0369a1 100%);color:#fff;border:none;border-radius:12px;font-weight:800;font-size:15px;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:8px;box-shadow:0 4px 12px rgba(2,132,199,0.3);"><i class="fa-solid fa-list-check"></i> XEM DANH SÁCH CA MỚI & XÁC NHẬN LỊCH</button>' +
        '<button type="button" onclick="closeOldestPendingModal(\'' + appt.id + '\'); openNurseChatWithCustomer(\'' + cleanPhone + '\', \'' + contactName + '\');" style="padding:12px;background:#f0fdf4;border:1.5px solid #86efac;color:#166534;border-radius:10px;font-weight:700;font-size:14px;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:6px;"><i class="fa-solid fa-comments"></i> Khung chat với khách hàng</button>' +
        '</div>' +
        '</div>' +
        '</div>';
}

function closeOldestPendingModal(apptId) {
    if (apptId) {
        sessionStorage.setItem('bbcare_popup_dismissed_' + apptId, 'true');
        localStorage.setItem('bbcare_popup_dismissed_' + apptId, 'true');
    }
    const modal = document.getElementById('nurseOldestPendingModal');
    if (modal) modal.remove();
}

function navigateToNewRequestsTab(apptId) {
    closeOldestPendingModal(apptId);
    if (typeof switchTab === 'function') {
        const link = document.querySelector('.sidebar-link[onclick*="tab-requests"]');
        switchTab('tab-requests', link);
    }
    renderPendingNurseRequestsList(liveNursePendingList);
    setTimeout(function() {
        const target = document.getElementById('nurse-request-card-' + apptId);
        if (target) {
            target.scrollIntoView({ behavior: 'smooth', block: 'center' });
            target.style.boxShadow = '0 0 0 4px #0284c7';
            setTimeout(function() { target.style.boxShadow = ''; }, 3000);
        }
    }, 250);
}

let currentNurseSubtab = 'pending';

async function switchNurseSubtab(type) {
    currentNurseSubtab = type;
    const btnPending = document.getElementById('btn-nurse-subtab-pending');
    const btnConfirmed = document.getElementById('btn-nurse-subtab-confirmed');

    if (type === 'confirmed') {
        if (btnPending) btnPending.classList.remove('active');
        if (btnConfirmed) btnConfirmed.classList.add('active');
        renderConfirmedNurseAppointmentsList();
    } else {
        if (btnConfirmed) btnConfirmed.classList.remove('active');
        if (btnPending) btnPending.classList.add('active');
        renderPendingNurseRequestsList(liveNursePendingList);
    }
}

function updateNurseTopbarMode(tabId) {
    const isRequests = (tabId === 'tab-requests');
    const isShifts = (tabId === 'tab-active-shifts');
    
    // XÓA TIÊU ĐỀ TRÊN ĐẦU Ở TẤT CẢ CÁC TRANG VÌ BÊN TRÁI SIDEBAR ĐÃ CÓ TIÊU ĐỀ RÕ RÀNG
    const pageInfo = document.getElementById('topbarPageInfoWrapper');
    const pageTitle = document.getElementById('topbarPageTitle');
    if (pageInfo) pageInfo.style.display = 'none';
    if (pageTitle) pageTitle.textContent = '';
    
    const reqToolbar = document.getElementById('nurseTopbarRequestsToolbar');
    const reqActions = document.getElementById('nurseTopbarRequestsActions');
    const shiftsToolbar = document.getElementById('nurseTopbarShiftsToolbar');
    const shiftsActions = document.getElementById('nurseTopbarShiftsActions');
    
    // Tab 2 (Danh sách ca mới)
    if (reqToolbar) reqToolbar.style.display = isRequests ? 'flex' : 'none';
    if (reqActions) reqActions.style.display = isRequests ? 'flex' : 'none';
    
    // Tab 3 (Ca trực đang thực hiện - Gộp thanh điều hướng trực tiếp trên topbar)
    if (shiftsToolbar) {
        shiftsToolbar.style.display = isShifts ? 'flex' : 'none';
        if (isShifts && typeof switchShiftViewMode === 'function') {
            switchShiftViewMode(currentShiftViewMode || 'week');
        }
    }
    if (shiftsActions) shiftsActions.style.display = isShifts ? 'flex' : 'none';
}
window.updateNurseTopbarMode = updateNurseTopbarMode;

window.switchNurseSubtab = switchNurseSubtab;

async function renderConfirmedNurseAppointmentsList() {
    const container = document.getElementById('nurseShiftRequestsContainer');
    if (!container) return;

    container.innerHTML = '<div style="text-align:center;padding:36px;color:#0284c7;"><i class="fa-solid fa-spinner fa-spin" style="font-size:24px;"></i> Đang tải danh sách ca đã tiếp nhận...</div>';

    let list = [];
    try {
        const res = await fetch('/api/appointments');
        if (res.ok) {
            const all = await res.json() || [];
            list = all.filter(a => {
                return isMatchCurrentNurse(a) && a.status !== 'pending' && a.status !== 'cancelled';
            });
        }
    } catch(e) {
        console.warn('Lỗi load confirmed nurse appointments:', e);
    }

    const countConfirmedBadge = document.getElementById('nurseCountConfirmed');
    if (countConfirmedBadge) countConfirmedBadge.innerText = list.length;

    if (list.length === 0) {
        container.innerHTML = `
            <div style="text-align:center;padding:48px 20px;background:#f8fafc;border-radius:16px;border:2px dashed #cbd5e1;margin:16px 0;">
                <div style="width:64px;height:64px;background:#e2e8f0;border-radius:50%;display:flex;align-items:center;justify-content:center;margin:0 auto 12px;font-size:26px;color:#94a3b8;"><i class="fa-solid fa-calendar-check"></i></div>
                <h4 style="margin:0 0 6px;color:#1e293b;font-size:16px;">Chưa có ca trực nào đã chốt</h4>
                <p style="margin:0;color:#64748b;font-size:13.5px;">Các ca trực được xác nhận lịch hẹn sẽ hiển thị đầy đủ tại đây.</p>
            </div>
        `;
        return;
    }

    let html = '';
    list.forEach(function(appt) {
        const code = appt.code || ('#BK-' + appt.id);
        const pName = fixVietnameseEncoding(appt.patientName || 'Khách hàng');
        const pPhone = appt.patientPhone || '0905 123 456';
        const pAddr = fixVietnameseEncoding(appt.patientAddress || 'Đà Nẵng');
        const sName = fixVietnameseEncoding(appt.serviceName || 'Chăm sóc y tế tại nhà');
        const contactPerson = fixVietnameseEncoding(appt.contactPerson || 'Gia đình bệnh nhân');

        let scheduleDays = [];
        if (appt.scheduleDaysJson) {
            try {
                const parsed = JSON.parse(appt.scheduleDaysJson);
                if (Array.isArray(parsed)) scheduleDays = parsed;
            } catch(e) {}
        }
        if (scheduleDays.length === 0) {
            scheduleDays = [{ date: appt.appointmentDate, slot: appt.timeSlot }];
        }

        const isPackage = scheduleDays.length > 1;
        const totalFee = appt.price || (appt.pricePerShift ? appt.pricePerShift * scheduleDays.length : 350000);

        html += `
            <div style="background:#fff;border-radius:16px;border:1.5px solid #cbd5e1;box-shadow:0 4px 14px rgba(0,0,0,0.04);padding:20px;margin-bottom:18px;">
                <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px;flex-wrap:wrap;gap:8px;">
                    <div style="display:flex;align-items:center;gap:10px;">
                        <strong style="font-size:16px;color:#0284c7;">${code}</strong>
                        <span style="background:#ecfdf5;color:#047857;border:1px solid #a7f3d0;padding:3px 10px;border-radius:20px;font-size:12px;font-weight:800;">
                            <i class="fa-solid fa-circle-check"></i> Đã tiếp nhận & chốt lịch
                        </span>
                        ${isPackage ? `<span style="background:#f0f9ff;color:#0369a1;border:1px solid #bae6fd;padding:3px 10px;border-radius:20px;font-size:12px;font-weight:800;"><i class="fa-solid fa-repeat"></i> Gói đa ngày (${scheduleDays.length} buổi)</span>` : ''}
                    </div>
                    <div style="font-size:15px;font-weight:900;color:#10b981;">
                        <i class="fa-solid fa-money-bill-wave"></i> ${totalFee.toLocaleString('vi-VN')}đ
                    </div>
                </div>

                <div style="display:grid;grid-template-columns:1.8fr 1.2fr;gap:16px;margin-bottom:14px;">
                    <div style="background:#f8fafc;padding:14px;border-radius:12px;border:1px solid #e2e8f0;">
                        <div style="font-size:14.5px;font-weight:800;color:#0f172a;margin-bottom:4px;"><i class="fa-solid fa-user-injured" style="color:#0284c7;"></i> ${pName}</div>
                        <div style="font-size:12.5px;color:#475569;margin-bottom:3px;"><i class="fa-solid fa-kit-medical" style="color:#0284c7;"></i> <strong>Dịch vụ:</strong> ${sName}</div>
                        <div style="font-size:12.5px;color:#475569;"><i class="fa-solid fa-location-dot" style="color:#ef4444;"></i> <strong>Địa chỉ:</strong> ${pAddr}</div>
                    </div>

                    <div style="background:#f0fdf4;padding:14px;border-radius:12px;border:1px solid #bbf7d0;display:flex;flex-direction:column;justify-content:space-between;">
                        <div>
                            <div style="font-size:11.5px;color:#166534;font-weight:700;"><i class="fa-solid fa-user"></i> Người liên hệ: <strong>${contactPerson}</strong></div>
                            <div style="font-size:13.5px;font-weight:800;color:#15803d;margin-top:2px;"><i class="fa-solid fa-phone"></i> SĐT: ${pPhone}</div>
                        </div>
                        <button type="button" onclick="openNurseChatWithCustomer('${pPhone}', '${contactPerson}')" style="margin-top:8px;padding:7px 12px;background:#0284c7;color:#fff;border:none;border-radius:8px;font-size:12px;font-weight:700;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:6px;">
                            <i class="fa-solid fa-comments"></i> Nhắn tin trao đổi
                        </button>
                    </div>
                </div>

                <!-- Lịch các ngày trực trong gói -->
                <div style="background:#f1f5f9;padding:12px 14px;border-radius:12px;margin-bottom:12px;">
                    <div style="font-size:12px;font-weight:800;color:#334155;margin-bottom:8px;"><i class="fa-solid fa-calendar-days" style="color:#0284c7;"></i> LỊCH TRỰC CÁC BUỔI (${scheduleDays.length} buổi):</div>
                    <div style="display:flex;flex-wrap:wrap;gap:8px;">
                        ${scheduleDays.map((sd, i) => {
                            const dStr = sd.date;
                            const slotStr = sd.slot || appt.timeSlot || 'Ca Sáng';
                            const isToday = (dStr === TODAY_NURSE_DATE);
                            const isPassed = typeof isShiftDateTimePassed === 'function' ? isShiftDateTimePassed(dStr, slotStr) : (dStr < TODAY_NURSE_DATE);
                            const badgeBg = isPassed ? '#ecfdf5' : (isToday ? '#fef3c7' : '#fff');
                            const badgeBorder = isPassed ? '#a7f3d0' : (isToday ? '#fde68a' : '#cbd5e1');
                            const badgeColor = isPassed ? '#047857' : (isToday ? '#b45309' : '#0f172a');
                            const statusText = isPassed ? '✓ Đã kết thúc' : (isToday ? 'Đang trực hôm nay' : 'Sắp tới');
                            return `
                                <div onclick="switchTab('tab-active-shifts'); selectNurseShiftDate('${dStr}');" style="background:${badgeBg};border:1.5px solid ${badgeBorder};color:${badgeColor};padding:6px 12px;border-radius:10px;font-size:12px;cursor:pointer;display:flex;align-items:center;gap:6px;transition:transform 0.1s;" title="Nhấn để xem trên tờ lịch">
                                    <strong>Buổi ${i+1}:</strong> ${dStr} (${slotStr.split('·')[0].trim()}) • <span style="font-weight:800;">${statusText}</span>
                                </div>
                            `;
                        }).join('')}
                    </div>
                </div>

                <div style="display:flex;justify-content:flex-end;gap:8px;">
                    <button type="button" class="btn-action-sm btn-primary-sm" onclick="switchTab('tab-active-shifts'); selectNurseShiftDate('${scheduleDays[0].date}');" style="background:#0284c7;color:#fff;padding:8px 16px;border-radius:8px;font-weight:700;border:none;cursor:pointer;">
                        <i class="fa-solid fa-calendar-day"></i> Xem chi tiết trên tờ lịch
                    </button>
                </div>
            </div>
        `;
    });

    container.innerHTML = html;
}
window.renderConfirmedNurseAppointmentsList = renderConfirmedNurseAppointmentsList;

async function renderPendingNurseRequestsList(providedList) {
    const container = document.getElementById('nurseShiftRequestsContainer');
    if (!container) return;

    let list = providedList;
    if (!list || !list.length) {
        if (Array.isArray(liveNursePendingList) && liveNursePendingList.length > 0) {
            list = [...liveNursePendingList];
        } else {
            try {
                const curNId = getActiveNurseId();
                const res = await fetch('/api/appointments/pending' + (curNId ? ('?nurseId=' + encodeURIComponent(curNId)) : ''));
                if (res.ok) list = await res.json() || [];
            } catch(e) {}

            try {
                const raw = localStorage.getItem('bbcare_live_nurse_request');
                if (raw) {
                    const liveReq = JSON.parse(raw);
                    if (liveReq && liveReq.id) {
                        const isConfirmed = (liveReq.status && liveReq.status.toLowerCase() === 'confirmed') ||
                                            (liveReq.scheduleConfirmed === true) ||
                                            localStorage.getItem('bbcare_popup_confirmed_' + liveReq.id) ||
                                            localStorage.getItem('bbcare_nurse_confirmed_' + liveReq.id);
                        if (!isConfirmed) {
                            const existIdx = list.findIndex(a => String(a.id) === String(liveReq.id) || (a.code && a.code === liveReq.code));
                            if (existIdx >= 0) {
                                list[existIdx] = { ...list[existIdx], ...liveReq };
                            } else {
                                list.unshift(liveReq);
                            }
                        }
                    }
                }
            } catch(e) {}
        }
    }

    // LỌC KHỬ TRÙNG LẶP THEO MÃ CA HẸN (Chỉ giữ 1 bản ghi mới nhất cho mỗi mã ca #BK-...)
    if (Array.isArray(list) && list.length > 0) {
        const seenCodes = new Set();
        const uniqueList = [];
        for (let i = list.length - 1; i >= 0; i--) {
            const item = list[i];
            const normCode = (item.code || ('#BK-' + item.id)).replace(/#/g, '').trim().toLowerCase();
            if (!seenCodes.has(normCode)) {
                seenCodes.add(normCode);
                uniqueList.unshift(item);
            }
        }
        list = uniqueList;
    }

    // LUÔN CẬP NHẬT ĐỒNG BỘ SỐ ĐẾM TRÊN SUBTAB VÀ BADGE VỚI SỐ LƯỢNG CA THỰC TẾ
    const elCountPending = document.getElementById('nurseCountPending');
    if (elCountPending) elCountPending.innerText = (list ? list.length : 0);
    document.querySelectorAll('.request-count-badge').forEach(b => {
        b.innerText = (list ? list.length : 0);
        b.style.display = (list && list.length > 0) ? 'inline-block' : 'none';
    });
    const elPending = document.getElementById('nurse-stat-pending');
    if (elPending) elPending.innerText = (list ? list.length : 0);

    if (!list || list.length === 0) {
        document.querySelectorAll('.request-count-badge').forEach(b => { b.innerText = '0'; b.style.display = 'none'; });
        const elPending = document.getElementById('nurse-stat-pending');
        if (elPending) elPending.innerText = '0';

        container.innerHTML = 
            '<div style="text-align:center;padding:48px 20px;background:#f8fafc;border-radius:16px;border:2px dashed #cbd5e1;margin:16px 0;">' +
                '<div style="width:64px;height:64px;background:#e2e8f0;border-radius:50%;display:flex;align-items:center;justify-content:center;margin:0 auto 12px;font-size:26px;color:#94a3b8;"><i class="fa-solid fa-calendar-check"></i></div>' +
                '<h4 style="margin:0 0 6px;color:#1e293b;font-size:16px;">Hiện không có yêu cầu đặt ca mới nào</h4>' +
                '<p style="margin:0;color:#64748b;font-size:13.5px;">Tất cả ca trực đã được tiếp nhận và xác nhận lịch thành công.</p>' +
            '</div>';
        return;
    }

    function parseScheduleDaysForAppt(appt) {
        const origDateRaw = appt.appointmentDate || '2026-10-14';
        const origSlotRaw = fixVietnameseEncoding(appt.timeSlot || 'Ca Sáng · 08:00 – 12:00');
        const curNId = (typeof getActiveNurseId === 'function') ? getActiveNurseId() : 'hong';

        let daysList = [];
        if (appt.scheduleDaysJson) {
            try {
                const parsed = typeof appt.scheduleDaysJson === 'string' ? JSON.parse(appt.scheduleDaysJson) : appt.scheduleDaysJson;
                if (Array.isArray(parsed) && parsed.length > 0) {
                    daysList = parsed.map(item => {
                        const isClaimedByOther = item.nurseId && item.nurseId !== 'auto' && item.nurseId !== 'none' && item.nurseId !== curNId;
                        const isClaimedByMe = item.nurseId && item.nurseId === curNId;
                        return {
                            date: item.date || origDateRaw,
                            slot: fixVietnameseEncoding(item.slot || origSlotRaw),
                            nurseId: item.nurseId || 'auto',
                            nurseName: item.nurseName || 'Chờ điều phối',
                            status: item.status || 'pending',
                            claimedByOther: !!isClaimedByOther,
                            claimedByMe: !!isClaimedByMe,
                            selected: isClaimedByMe ? true : (!isClaimedByOther)
                        };
                    });
                }
            } catch(e) {}
        }
        if (daysList.length === 0 && appt.dates && Array.isArray(appt.dates) && appt.dates.length > 0) {
            daysList = appt.dates.map(d => ({
                date: d,
                slot: origSlotRaw,
                selected: true
            }));
        }
        if (daysList.length === 0) {
            daysList = [{
                date: origDateRaw,
                slot: origSlotRaw,
                selected: true
            }];
        }
        return daysList;
    }

    function generateNurseScheduleRowsHtml(apptId, days) {
        if (!days || days.length === 0) {
            return '<div style="text-align:center;padding:6px;color:#94a3b8;font-size:11.5px;">Chưa có ngày trực nào. Bấm <strong>+ Thêm ngày</strong> để bổ sung.</div>';
        }
        let rowsHtml = '';
        days.forEach(function(d, idx) {
            const isChecked = (d.selected !== false);
            const weekdayStr = getWeekdayVietnamese(d.date);
            const slotVal = String(d.slot || 'Ca Sáng');
            const isSang = slotVal.includes('Sáng') || slotVal.includes('Sng');
            const isChieu = slotVal.includes('Chiều') || slotVal.includes('Chiu');
            const isToi = slotVal.includes('Tối') || slotVal.includes('Ti');
            const is24 = slotVal.includes('24');

            if (d.claimedByOther) {
                rowsHtml += 
                    '<div class="n-day-item" style="background:#f1f5f9;border:1px solid #cbd5e1;opacity:0.9;cursor:not-allowed;padding:8px 12px;border-radius:10px;display:flex;align-items:center;gap:10px;">' +
                        '<input type="checkbox" disabled checked style="cursor:not-allowed;accent-color:#94a3b8;">' +
                        '<span class="n-day-name" style="color:#64748b;font-weight:700;">Buổi ' + (idx + 1) + ' (' + weekdayStr + ' ' + (d.date || '') + ')</span>' +
                        '<span style="font-size:12px;font-weight:750;color:#0369a1;background:#e0f2fe;padding:3px 10px;border-radius:12px;margin-left:auto;"><i class="fa-solid fa-user-check"></i> ' + (d.nurseName || 'Điều dưỡng khác') + ' đã nhận</span>' +
                    '</div>';
                return;
            }

            rowsHtml += 
                '<div class="n-day-item ' + (isChecked ? 'checked' : '') + '">' +
                    '<input type="checkbox" id="chk-day-' + apptId + '-' + idx + '" ' + (isChecked ? 'checked' : '') + ' onchange="toggleNurseDayCheckbox(\'' + apptId + '\', ' + idx + ', this.checked)">' +
                    '<span class="n-day-name">Buổi ' + (idx + 1) + ' (' + weekdayStr + ')</span>' +
                    '<input type="date" value="' + (d.date || '2026-10-14') + '" onchange="changeNurseDayDate(\'' + apptId + '\', ' + idx + ', this.value)" class="n-day-date">' +
                    '<select onchange="changeNurseDaySlot(\'' + apptId + '\', ' + idx + ', this.value)" class="n-day-slot">' +
                        '<option value="Ca Sáng · 08:00 – 12:00" ' + (isSang ? 'selected' : '') + '>Ca Sáng (08:00 – 12:00)</option>' +
                        '<option value="Ca Chiều · 13:30 – 17:30" ' + (isChieu ? 'selected' : '') + '>Ca Chiều (13:30 – 17:30)</option>' +
                        '<option value="Ca Tối · 18:00 – 21:00" ' + (isToi ? 'selected' : '') + '>Ca Tối (18:00 – 21:00)</option>' +
                        '<option value="Ca Trọn Gói 24/7" ' + (is24 ? 'selected' : '') + '>Ca Trọn Gói 24/7</option>' +
                    '</select>' +
                    '<button type="button" onclick="removeNurseScheduleDayItem(\'' + apptId + '\', ' + idx + ')" title="Xóa ngày này" class="n-btn-del-day">✕</button>' +
                '</div>';
        });
        return rowsHtml;
    }
    window.generateNurseScheduleRowsHtml = generateNurseScheduleRowsHtml;

    let html = '';
    list.forEach(function(appt, idx) {
        const isLongestWaiting = (idx === 0);
        const code = appt.code || ('#BK-' + appt.id);
        const rawPName = appt.patientName || 'Bệnh nhân';
        const cleanPName = rawPName.replace(/\s*\(\d+\s*tuổi\)/gi, '').trim();
        const pAge = appt.patientAge ? (' (' + appt.patientAge + ' tuổi)') : '';
        const displayPatientName = fixVietnameseEncoding(cleanPName) + pAge;
        const pAddr = fixVietnameseEncoding(appt.patientAddress || 'TP. Đà Nẵng');
        const sName = fixVietnameseEncoding(appt.serviceName || 'Chăm sóc y tế tại nhà');
        const rawContact = fixVietnameseEncoding(appt.contactPerson || 'Gia đình bệnh nhân');
        const contactName = rawContact.replace(/^ĐD\.?\s*/i, '');
        const phone = appt.patientPhone || '0934 567 890';
        const createdTimeStr = appt.createdAt ? String(appt.createdAt).slice(11, 16) : 'Hôm nay';

        const origSlotRaw = fixVietnameseEncoding(appt.timeSlot || 'Ca Sáng · 08:00 – 12:00');

        const daysList = parseScheduleDaysForAppt(appt);
        window['bbcare_orig_days_' + appt.id] = JSON.parse(JSON.stringify(daysList));
        window['bbcare_current_days_' + appt.id] = JSON.parse(JSON.stringify(daysList));

        const summaryText = 'Khách đề xuất: <strong>' + daysList.length + ' buổi</strong> (' + daysList.map(d => d.date).join(', ') + ') · <strong>' + origSlotRaw + '</strong>';
        const initialRowsHtml = generateNurseScheduleRowsHtml(appt.id, daysList);
        const initialBadgeHtml = '<i class="fa-solid fa-check"></i> Đã chọn: <strong>' + daysList.length + '</strong>/' + daysList.length + ' buổi';

        html += 
            '<div id="nurse-request-card-' + appt.id + '" class="n-card ' + (isLongestWaiting ? 'longest-waiting' : '') + '">' +
                '<div class="n-card-grid">' +
                    
                    // CỘT TRÁI: THÔNG TIN CA TRỰC & BỆNH NHÂN (PHẲNG, GỌN, SANG TRỌNG)
                    '<div class="n-col-info">' +
                        '<div class="n-top-badges">' +
                            '<span class="n-code-badge">' + code + '</span>' +
                            '<span class="n-time-tag"><i class="fa-regular fa-clock"></i> ' + (appt.createdAt || createdTimeStr) + '</span>' +
                            '<span class="n-status-pill-wait"><i class="fa-solid fa-hourglass-half"></i> Chờ duyệt</span>' +
                        '</div>' +

                        '<div>' +
                            '<div class="n-patient-title-row">' +
                                '<span class="n-patient-name"><i class="fa-solid fa-user-injured" style="color:#0284c7;font-size:14px;"></i> ' + displayPatientName + '</span>' +
                            '</div>' +
                            '<div class="n-patient-addr"><i class="fa-solid fa-location-dot" style="color:#0284c7;font-size:12px;"></i> ' + pAddr + '</div>' +
                        '</div>' +

                        '<div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;">' +
                            '<span class="n-service-pill"><i class="fa-solid fa-kit-medical" style="color:#0284c7;"></i> ' + sName + '</span>' +
                            (appt.reason ? ('<span class="n-reason-pill"><i class="fa-solid fa-circle-info" style="color:#d97706;"></i> ' + fixVietnameseEncoding(appt.reason) + '</span>') : '') +
                        '</div>' +

                        '<div class="n-contact-strip">' +
                            '<span><i class="fa-solid fa-user" style="color:#64748b;font-size:11px;"></i> Người đặt: <strong>' + contactName + '</strong></span>' +
                            '<span><i class="fa-solid fa-phone" style="color:#059669;font-size:11px;"></i> <a href="tel:' + phone + '">' + phone + '</a></span>' +
                        '</div>' +
                    '</div>' +

                    // CỘT PHẢI: DUYỆT LỊCH TRỰC & HÀNH ĐỘNG
                    '<div class="n-col-action">' +
                        '<div class="n-sched-header">' +
                            '<span><i class="fa-regular fa-calendar-check"></i> <span id="nurse-orig-summary-' + appt.id + '">' + summaryText + '</span></span>' +
                            '<button type="button" class="n-btn-restore" onclick="resetNurseMultiDaySchedule(\'' + appt.id + '\')"><i class="fa-solid fa-rotate-left"></i> Khôi phục</button>' +
                        '</div>' +

                        '<div class="n-days-container" id="nurse-days-container-' + appt.id + '">' +
                            initialRowsHtml +
                        '</div>' +

                        '<div class="n-sub-tools">' +
                            '<button type="button" class="n-btn-add-mini" onclick="addNurseScheduleDay(\'' + appt.id + '\')"><i class="fa-solid fa-plus"></i> Thêm ngày</button>' +
                            '<span id="nurse-days-count-badge-' + appt.id + '">' + initialBadgeHtml + '</span>' +
                        '</div>' +

                        '<div class="n-action-bottom-row">' +
                            '<input type="text" id="sched-note-' + appt.id + '" value="Điều dưỡng đã nhận ca và sẽ có mặt đúng giờ trực" placeholder="Dặn dò y khoa..." class="n-note-input">' +
                            '<button type="button" class="n-btn-chat-alt" onclick="openNurseChatWithCustomer(\'' + phone + '\', \'' + contactName.replace(/'/g, "\\'") + '\')" title="Nhắn tin trực tiếp"><i class="fa-solid fa-comments"></i> Chat</button>' +
                            '<button type="button" id="btn-confirm-' + appt.id + '" class="n-btn-confirm-main" onclick="confirmAndSendMultiDaySchedule(\'' + appt.id + '\', \'' + phone + '\', \'' + contactName.replace(/'/g, "\\'") + '\', \'' + code + '\')"><i class="fa-solid fa-paper-plane"></i> Gửi & Chốt ca</button>' +
                        '</div>' +
                    '</div>' +

                '</div>' +
            '</div>';
    });

    container.innerHTML = html;
}

// KHỞI TẠO BẢNG NGÀY CHO TỪNG CA HẸN
function initNurseMultiDaySchedule(appt) {
    if (!appt || !appt.id) return;
    const daysList = parseScheduleDaysForAppt(appt);
    window['bbcare_orig_days_' + appt.id] = JSON.parse(JSON.stringify(daysList));
    window['bbcare_current_days_' + appt.id] = JSON.parse(JSON.stringify(daysList));

    const origSlotRaw = fixVietnameseEncoding(appt.timeSlot || 'Ca Sáng · 08:00 – 12:00');
    const summaryEl = document.getElementById('nurse-orig-summary-' + appt.id);
    if (summaryEl) {
        summaryEl.innerHTML = 'Khách hàng đề xuất: <strong>' + daysList.length + ' ngày trực</strong> (' + daysList.map(d => d.date).join(', ') + ') · Khung giờ: <strong>' + origSlotRaw + '</strong>';
    }

    renderNurseScheduleDaysRows(appt.id);
}

// VẼ CÁC DÒNG NGÀY TRỰC KÈM CHECKBOX
function renderNurseScheduleDaysRows(apptId) {
    const container = document.getElementById('nurse-days-container-' + apptId);
    if (!container) return;

    const days = window['bbcare_current_days_' + apptId] || [];
    container.innerHTML = generateNurseScheduleRowsHtml(apptId, days);
    updateNurseDaysCountBadge(apptId);
}

function getWeekdayVietnamese(dateStr) {
    if (!dateStr) return 'Ngày hẹn';
    try {
        const d = new Date(dateStr);
        const day = d.getDay();
        const days = ['Chủ Nhật', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];
        return days[day] || 'Ngày hẹn';
    } catch(e) {
        return 'Ngày hẹn';
    }
}

function updateNurseDaysCountBadge(apptId) {
    const badge = document.getElementById('nurse-days-count-badge-' + apptId);
    if (!badge) return;
    const days = window['bbcare_current_days_' + apptId] || [];
    const selectedCount = days.filter(d => d.selected !== false).length;
    badge.innerHTML = '<i class="fa-solid fa-check"></i> Đã chọn: <strong>' + selectedCount + '</strong>/' + days.length + ' buổi';
    if (selectedCount === 0) {
        badge.style.background = '#fee2e2';
        badge.style.color = '#b91c1c';
        badge.style.borderColor = '#fca5a5';
    } else {
        badge.style.background = '#dcfce7';
        badge.style.color = '#166534';
        badge.style.borderColor = '#bbf7d0';
    }
}

// BẬT / TẮT CHECKBOX 1 NGÀY
function toggleNurseDayCheckbox(apptId, idx, isChecked) {
    const days = window['bbcare_current_days_' + apptId];
    if (days && days[idx]) {
        days[idx].selected = isChecked;
        renderNurseScheduleDaysRows(apptId);
    }
}

// SỬA NGÀY TRỰC
function changeNurseDayDate(apptId, idx, newDate) {
    const days = window['bbcare_current_days_' + apptId];
    if (days && days[idx]) {
        days[idx].date = newDate;
        renderNurseScheduleDaysRows(apptId);
    }
}

// SỬA CA TRỰC
function changeNurseDaySlot(apptId, idx, newSlot) {
    const days = window['bbcare_current_days_' + apptId];
    if (days && days[idx]) {
        days[idx].slot = newSlot;
    }
}

// THÊM 1 NGÀY MỚI VÀO DANH SÁCH
function addNurseScheduleDay(apptId) {
    const days = window['bbcare_current_days_' + apptId] || [];
    let nextDateStr = '2026-10-15';
    if (days.length > 0) {
        const lastDate = new Date(days[days.length - 1].date);
        lastDate.setDate(lastDate.getDate() + 1);
        nextDateStr = lastDate.toISOString().slice(0, 10);
    }
    const lastSlot = days.length > 0 ? days[days.length - 1].slot : 'Ca Sáng · 08:00 – 12:00';
    days.push({
        date: nextDateStr,
        slot: lastSlot,
        selected: true
    });
    window['bbcare_current_days_' + apptId] = days;
    renderNurseScheduleDaysRows(apptId);
}

// XÓA 1 NGÀY KHỎI DANH SÁCH
function removeNurseScheduleDayItem(apptId, idx) {
    const days = window['bbcare_current_days_' + apptId];
    if (days && days[idx]) {
        days.splice(idx, 1);
        renderNurseScheduleDaysRows(apptId);
    }
}

// KHÔI PHỤC TOÀN BỘ NGÀY GỐC CỦA KHÁCH
function resetNurseMultiDaySchedule(apptId) {
    const orig = window['bbcare_orig_days_' + apptId];
    if (orig) {
        window['bbcare_current_days_' + apptId] = JSON.parse(JSON.stringify(orig));
        renderNurseScheduleDaysRows(apptId);
        const noteInp = document.getElementById('sched-note-' + apptId);
        if (noteInp) noteInp.value = 'Điều dưỡng đã nhận ca theo đúng lịch hẹn của bạn và sẽ có mặt đúng giờ.';
        if (typeof showToast === 'function') {
            showToast('✓ Đã khôi phục về toàn bộ ngày gốc của khách (' + orig.length + ' ngày)!', 'info');
        } else {
            alert('✓ Đã khôi phục về toàn bộ ngày gốc của khách (' + orig.length + ' ngày)!');
        }
    }
}

// HÀM Y TÁ BẤM XÁC NHẬN VÀ GỬI LỊCH CHÍNH THỨC ĐA NGÀY
async function confirmAndSendMultiDaySchedule(apptId, customerPhone, customerName, apptCode) {
    const btn = document.getElementById('btn-confirm-' + apptId);
    if (btn) {
        btn.disabled = true;
        btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Đang gửi...';
    }

    const currentDays = window['bbcare_current_days_' + apptId] || [];
    const selectedDays = currentDays.filter(d => d.selected !== false);

    if (selectedDays.length === 0) {
        alert('⚠️ Vui lòng tích chọn ít nhất 1 buổi trực trước khi gửi lịch chính thức cho khách hàng!');
        if (btn) {
            btn.disabled = false;
            btn.innerHTML = '<i class="fa-solid fa-paper-plane"></i> Xác nhận & Gửi lịch chính thức';
        }
        return;
    }

    const activeNId = getActiveNurseId();
    const activeNName = getActiveNurseName();
    const finalMergedDays = currentDays.map(d => {
        // NẾU BUỔI NÀY ĐÃ CÓ Y TÁ KHÁC NHẬN TỪ TRƯỚC -> GIỮ NGUYÊN 100%, KHÔNG ĐƯỢC GHI ĐÈ!
        if (d.nurseId && d.nurseId !== 'auto' && d.nurseId !== 'none' && d.nurseId !== activeNId) {
            return d;
        }
        if (d.selected !== false) {
            return {
                ...d,
                selected: true,
                nurseId: activeNId,
                nurseName: activeNName,
                status: 'confirmed',
                statusText: 'Sắp trực'
            };
        } else {
            return {
                ...d,
                selected: true,
                nurseId: 'auto',
                nurseName: 'Chờ điều phối',
                status: 'pending',
                statusText: 'Chờ điều phối'
            };
        }
    });
    const noteVal = (document.getElementById('sched-note-' + apptId) || {}).value || 'Điều dưỡng đã nhận ca và sẽ có mặt đúng giờ trực';
    const scheduleDaysJsonStr = JSON.stringify(finalMergedDays);
    const cleanCustomerPhone = String(customerPhone || '').replace(/\D/g, '');
    const shiftCount = selectedDays.length;

    const matchedAppt = (liveNursePendingList || []).find(a => String(a.id) === String(apptId) || (a.code && a.code === apptCode)) || {};
    const patientNameVal = matchedAppt.patientName || (document.querySelector('#nurse-request-card-' + apptId + ' .n-patient-name') ? document.querySelector('#nurse-request-card-' + apptId + ' .n-patient-name').innerText.trim() : 'Bệnh nhân');
    const patientAddrVal = matchedAppt.patientAddress || (document.querySelector('#nurse-request-card-' + apptId + ' .n-patient-addr') ? document.querySelector('#nurse-request-card-' + apptId + ' .n-patient-addr').innerText.trim() : 'Đà Nẵng');
    const serviceNameVal = matchedAppt.serviceName || 'Chăm sóc sức khỏe tại nhà';
    const priceVal = matchedAppt.price || (shiftCount * 350000);

    const payload = {
        code: apptCode,
        scheduleDaysJson: scheduleDaysJsonStr,
        nurseNotes: noteVal,
        nurseName: getActiveNurseName(),
        nurseId: getActiveNurseId(),
        shiftCount: shiftCount,
        patientName: patientNameVal,
        patientPhone: cleanCustomerPhone,
        patientAddress: patientAddrVal,
        serviceName: serviceNameVal,
        price: priceVal
    };

    try {
        const res = await fetch('/api/appointments/' + apptId + '/confirm-schedule', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        if (res.ok) {
            const datesSummary = selectedDays.map(d => d.date + ' (' + d.slot.split('·')[0].trim() + ')').join(', ');
            try {
                localStorage.setItem('bbcare_live_nurse_response', JSON.stringify({
                    requestId: 'APP_' + apptId,
                    appointmentId: apptId,
                    status: 'ACCEPTED',
                    scheduleConfirmed: true,
                    shiftCount: shiftCount,
                    scheduleDaysJson: scheduleDaysJsonStr,
                    nurseId: getActiveNurseId(),
                    nurseName: getActiveNurseName(),
                    confirmedDate: selectedDays[0].date,
                    confirmedSlot: selectedDays[0].slot,
                    nurseNotes: noteVal,
                    customerPhone: cleanCustomerPhone,
                    timestamp: Date.now()
                }));
                localStorage.setItem('bbcare_nurse_confirmed_' + apptId, 'true');
                if (apptCode) localStorage.setItem('bbcare_nurse_confirmed_' + apptCode.replace(/#/g, ''), 'true');
                localStorage.setItem('bbcare_nurse_confirmed_' + cleanCustomerPhone, 'true');
                localStorage.setItem('bbcare_popup_confirmed_' + apptId, 'true');
                sessionStorage.setItem('bbcare_popup_dismissed_' + apptId, 'true');
                localStorage.setItem('bbcare_popup_dismissed_' + apptId, 'true');
                localStorage.removeItem('bbcare_live_nurse_request');

                // PHÁT TÍN HIỆU ĐỒNG BỘ: Y TÁ NÀY ĐÃ NHẬN CA -> CÁC Y TÁ KHÁC XÓA NGAY LẬP TỨC
                const cleanCodeStr = String(apptCode || '').replace(/#/g, '');
                const claimMsg = {
                    type: 'SHIFT_CLAIMED',
                    appointmentId: apptId,
                    code: apptCode,
                    nurseId: getActiveNurseId(),
                    nurseName: getActiveNurseName(),
                    timestamp: Date.now()
                };
                localStorage.setItem('bbcare_shift_claimed_' + cleanCodeStr, 'true');
                localStorage.setItem('bbcare_shift_claimed_' + apptId, 'true');
                localStorage.setItem('bbcare_live_nurse_request_claimed', JSON.stringify(claimMsg));
                if (typeof nurseSyncChannel !== 'undefined' && nurseSyncChannel) {
                    nurseSyncChannel.postMessage(claimMsg);
                }
            } catch(e) {}
            const modalToClose = document.getElementById('nurseOldestPendingModal');
            if (modalToClose) modalToClose.remove();

            // 1. Hiệu ứng xóa ngay lập tức card khỏi DOM danh sách Ca Trực Mới
            const cardEl = document.getElementById('nurse-request-card-' + apptId);
            if (cardEl) {
                cardEl.style.transition = 'all 0.35s ease';
                cardEl.style.opacity = '0';
                cardEl.style.transform = 'scale(0.96)';
                setTimeout(() => {
                    cardEl.remove();
                    const container = document.getElementById('nurseShiftRequestsContainer');
                    if (container && (!container.children.length || !container.querySelector('[id^="nurse-request-card-"]'))) {
                        renderPendingNurseRequestsList([]);
                    }
                }, 350);
            }

            // 2. Lọc bỏ khỏi liveNursePendingList
            liveNursePendingList = (liveNursePendingList || []).filter(a => String(a.id) !== String(apptId) && a.code !== apptCode);
            window._lastRenderedPendingSig = '';

            // 3. Cập nhật số đếm badge
            const countPendingEl = document.getElementById('nurseCountPending');
            if (countPendingEl) countPendingEl.innerText = liveNursePendingList.length;

            const badgeEl = document.querySelector('.request-count-badge');
            if (badgeEl) {
                badgeEl.innerText = liveNursePendingList.length;
                badgeEl.style.display = liveNursePendingList.length > 0 ? 'inline-block' : 'none';
            }

            if (typeof updateNurseDashboardStats === 'function') updateNurseDashboardStats(liveNursePendingList);
            if (typeof loadNurseAppointmentsData === 'function') loadNurseAppointmentsData();

            // Tự động gửi tin nhắn thẻ Lịch Hẹn Chính Thức vào Khung Chat
            try {
                await fetch('/api/chat', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        nurseId: getActiveNurseId(),
                        nurseName: getActiveNurseName(),
                        customerPhone: cleanCustomerPhone,
                        senderType: 'NURSE',
                        senderName: getActiveNurseName(),
                        messageType: 'OFFICIAL_SCHEDULE',
                        message: 'ĐIỀU DƯỠNG ĐÃ GỬI LỊCH CHÍNH THỨC: Đã xác nhận ' + shiftCount + ' buổi trực: ' + datesSummary + '. Dặn dò y khoa: ' + noteVal
                    })
                });
                localStorage.setItem('bbcare_live_chat_event', JSON.stringify({
                    sender: 'NURSE',
                    nurseId: getActiveNurseId(),
                    customerPhone: cleanCustomerPhone,
                    timestamp: Date.now()
                }));
            } catch(chatErr) {}

            if (typeof showToast === 'function') {
                showToast('✓ Đã xác nhận & gửi lịch chính thức gồm ' + shiftCount + ' buổi cho khách hàng ' + customerName + ' thành công!', 'success');
            } else {
                alert('✓ Đã xác nhận & gửi lịch chính thức gồm ' + shiftCount + ' buổi cho khách hàng ' + customerName + ' thành công! Hệ thống đã gửi vào Hồ sơ đặt ca của khách.');
            }

            checkIncomingLiveNurseRequest();
        } else {
            if (typeof showToast === 'function') showToast('Có lỗi xảy ra khi xác nhận lịch.', 'error');
            if (btn) {
                btn.disabled = false;
                btn.innerHTML = '<i class="fa-solid fa-circle-check"></i> Thử lại';
            }
        }
    } catch(err) {
        console.error('confirmAndSendMultiDaySchedule err:', err);
        if (typeof showToast === 'function') showToast('Không thể kết nối đến máy chủ.', 'error');
        if (btn) {
            btn.disabled = false;
            btn.innerHTML = '<i class="fa-solid fa-circle-check"></i> Thử lại';
        }
    }
}


// ==========================================
// KHUNG CHAT 2 CHIỀU ĐIỀU DƯỠNG <-> KHÁCH HÀNG
// ==========================================
function openNurseChatWithCustomer(phone, name) {
    const cleanPhone = String(phone || '').replace(/\D/g, '') || '0934567890';
    activeNurseChatPhone = cleanPhone;
    activeNurseChatClientName = name;

    let modal = document.getElementById('nurseFloatingChatModal');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'nurseFloatingChatModal';
        modal.style.cssText = 'position:fixed;bottom:20px;right:20px;width:390px;height:540px;background:#ffffff;border-radius:18px;box-shadow:0 20px 40px rgba(0,0,0,0.25);z-index:999999;display:flex;flex-direction:column;overflow:hidden;border:2px solid #0284c7;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;-webkit-font-smoothing:antialiased;animation:slideUp 0.25s ease;';
        document.body.appendChild(modal);
    }

    const displayPhone = phone || cleanPhone;

    modal.innerHTML = 
        '<div style="background:linear-gradient(135deg,#0284c7 0%,#0369a1 100%);color:#fff;padding:12px 16px;display:flex;align-items:center;justify-content:space-between;">' +
            '<div style="display:flex;align-items:center;gap:10px;">' +
                '<div style="width:38px;height:38px;background:#fff;color:#0284c7;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:18px;"><i class="fa-solid fa-user"></i></div>' +
                '<div>' +
                    '<h5 style="margin:0;font-size:14px;font-weight:800;">' + (name || 'Khách hàng') + '</h5>' +
                    '<div style="font-size:11.5px;opacity:0.9;"><i class="fa-solid fa-phone"></i> ' + displayPhone + ' · <span style="color:#86efac;">Trực tuyến</span></div>' +
                '</div>' +
            '</div>' +
            '<div style="display:flex;align-items:center;gap:6px;">' +
                '<button type="button" onclick="closeNurseChatModalWindow()" style="background:rgba(255,255,255,0.2);border:none;color:#fff;width:28px;height:28px;border-radius:50%;cursor:pointer;">✕</button>' +
            '</div>' +
        '</div>' +
        '<div id="nurseChatScrollArea" style="flex:1;padding:14px;overflow-y:auto;background:#f8fafc;display:flex;flex-direction:column;gap:10px;">' +
            '<div id="nurseChatMessagesArea" style="display:flex;flex-direction:column;gap:10px;"><div style="text-align:center;color:#94a3b8;font-size:12px;padding:20px;"><i class="fa-solid fa-spinner fa-spin"></i> Đang tải tin nhắn...</div></div>' +
        '</div>' +
        '<div style="display:flex;gap:6px;padding:6px 12px;background:#f1f5f9;border-top:1px solid #e2e8f0;overflow-x:auto;">' +
            '<button type="button" onclick="quickSendNurseReply(\'Chào quý khách, tôi là ĐD. Ánh Hồng. Tôi đã nhận yêu cầu và đang xem hồ sơ bệnh án.\')" style="white-space:nowrap;padding:4px 8px;background:#fff;border:1px solid #cbd5e1;border-radius:14px;font-size:11px;color:#334155;cursor:pointer;">Chào khách</button>' +
            '<button type="button" onclick="quickSendNurseReply(\'Tôi đã chuẩn bị dụng cụ y tế và sẽ có mặt đúng giờ trực.\')" style="white-space:nowrap;padding:4px 8px;background:#fff;border:1px solid #cbd5e1;border-radius:14px;font-size:11px;color:#334155;cursor:pointer;">Sẽ đến đúng giờ</button>' +
            '<button type="button" onclick="quickSendNurseReply(\'Tôi vừa gửi bảng lịch trực chính thức lên hệ thống, quý khách vui lòng kiểm tra hồ sơ nhé!\')" style="white-space:nowrap;padding:4px 8px;background:#ecfdf5;border:1px solid #a7f3d0;border-radius:14px;font-size:11px;color:#047857;font-weight:700;cursor:pointer;">Đã gửi lịch</button>' +
        '</div>' +
        '<div style="padding:10px 12px;background:#fff;border-top:1px solid #e2e8f0;display:flex;gap:8px;align-items:center;">' +
            '<input type="text" id="nurseReplyInput" placeholder="Nhập tin nhắn trao đổi với khách..." onkeydown="if(event.key===\'Enter\') sendNurseReplyMessage()" style="flex:1;padding:9px 12px;border:1.5px solid #cbd5e1;border-radius:10px;font-size:13px;outline:none;">' +
            '<button type="button" onclick="sendNurseReplyMessage()" style="padding:9px 14px;background:#0284c7;color:#fff;border:none;border-radius:10px;font-weight:700;cursor:pointer;"><i class="fa-solid fa-paper-plane"></i></button>' +
        '</div>';

    loadNurseChatMessages();
    if (nurseChatTimer) clearInterval(nurseChatTimer);
    nurseChatTimer = setInterval(loadNurseChatMessages, 2000);
}

function closeNurseChatModalWindow() {
    const modal = document.getElementById('nurseFloatingChatModal');
    if (modal) modal.remove();
    if (nurseChatTimer) clearInterval(nurseChatTimer);
}

function quickSendNurseReply(text) {
    const inp = document.getElementById('nurseReplyInput');
    if (inp) {
        inp.value = text;
        sendNurseReplyMessage();
    }
}

async function loadNurseChatMessages() {
    if (!activeNurseChatPhone) return;
    const area = document.getElementById('nurseChatMessagesArea');
    if (!area) return;

    const cleanPhone = String(activeNurseChatPhone).replace(/\D/g, '');

    try {
        const res = await fetch('/api/chat?nurseId=' + encodeURIComponent(getActiveNurseId()) + '&customerPhone=' + encodeURIComponent(cleanPhone));
        if (res.ok) {
            const list = await res.json();
            if (!list || list.length === 0) {
                area.innerHTML = '<div style="text-align:center;color:#94a3b8;font-size:12px;padding:20px;">Chưa có tin nhắn nào. Hãy gửi lời chào đến người nhà bệnh nhân!</div>';
                return;
            }

            let msgHtml = '';
            list.forEach(function(m) {
                const isNurse = (m.senderType === 'NURSE');
                const isOfficial = (m.messageType === 'OFFICIAL_SCHEDULE');

                if (isOfficial) {
                    msgHtml += 
                        '<div style="background:#ecfdf5;border:1.5px solid #10b981;border-radius:12px;padding:10px 12px;margin:4px 0;font-size:12.5px;color:#065f46;">' +
                            '<div style="font-weight:800;color:#047857;margin-bottom:4px;"><i class="fa-solid fa-calendar-check"></i> ĐÃ GỬI LỊCH CHÍNH THỨC</div>' +
                            '<div>' + (m.message || '') + '</div>' +
                        '</div>';
                } else {
                    msgHtml += 
                        '<div style="display:flex;justify-content:' + (isNurse ? 'flex-end' : 'flex-start') + ';">' +
                            '<div style="max-width:82%;padding:8px 12px;border-radius:12px;font-size:13px;line-height:1.4;' + (isNurse ? 'background:#0284c7;color:#fff;border-bottom-right-radius:2px;' : 'background:#fff;color:#1e293b;border:1px solid #e2e8f0;border-bottom-left-radius:2px;') + '">' +
                                '<div style="font-size:10px;opacity:0.8;margin-bottom:2px;font-weight:700;">' + (m.senderName || (isNurse ? 'Điều dưỡng' : 'Khách')) + ' · ' + (m.createdAt || '').slice(11, 16) + '</div>' +
                                '<div>' + (m.message || '') + '</div>' +
                            '</div>' +
                        '</div>';
                }
            });

            area.innerHTML = msgHtml;
            const scrollArea = document.getElementById('nurseChatScrollArea');
            if (scrollArea) scrollArea.scrollTop = scrollArea.scrollHeight;
        }
    } catch(e) {}
}

async function sendNurseReplyMessage() {
    const inp = document.getElementById('nurseReplyInput');
    if (!inp || !inp.value.trim() || !activeNurseChatPhone) return;

    const text = inp.value.trim();
    inp.value = '';
    const cleanPhone = String(activeNurseChatPhone).replace(/\D/g, '');

    try {
        await fetch('/api/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                senderType: 'NURSE',
                senderName: getActiveNurseName(),
                senderPhone: (typeof localStorage !== 'undefined' ? localStorage.getItem('bbcare_user_phone') : '') || '0905 678 899',
                nurseId: getActiveNurseId(),
                customerPhone: cleanPhone,
                message: text,
                messageType: 'TEXT'
            })
        });
        loadNurseChatMessages();
        try {
            localStorage.setItem('bbcare_live_chat_event', JSON.stringify({
                sender: 'NURSE',
                nurseId: getActiveNurseId(),
                customerPhone: cleanPhone,
                timestamp: Date.now()
            }));
        } catch(e) {}
    } catch(e) {}
}

// Lắng nghe sự kiện đồng bộ từ trình duyệt (0ms latency giữa 2 tab)
window.addEventListener('storage', function(e) {
    if (e.key === 'bbcare_live_chat_event') {
        if (activeNurseChatPhone) {
            loadNurseChatMessages();
        }
    }
    if (e.key === 'bbcare_live_nurse_request' || e.key === 'bbcare_live_nurse_request_event') {
        checkIncomingLiveNurseRequest();
    }
    if (e.key === 'bbcare_appointment_cancelled_event' || e.key === 'bbcare_appointments_db') {
        if (typeof syncIncomingBookingsFromClient === 'function') syncIncomingBookingsFromClient();
        if (typeof renderNurseTodaySchedule === 'function') renderNurseTodaySchedule();
    }
});

function renderNurseDashboardRecentAppointments() {
    const tbody = document.getElementById('nurseDashboardRecentTbody');
    if (!tbody) return;

    if (!allNurseLoadedAppointments || allNurseLoadedAppointments.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;padding:24px;color:#94a3b8;">Chưa có ca trực nào được phân công.</td></tr>';
        return;
    }

    const myAppts = allNurseLoadedAppointments.filter(a => isMatchCurrentNurse(a) && a.status !== 'cancelled');

    if (myAppts.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;padding:24px;color:#94a3b8;">Không có ca trực nào.</td></tr>';
        return;
    }

    let shiftRows = [];
    myAppts.forEach(a => {
        const rawCode = a.code || ('#BK-' + a.id);
        const pName = fixVietnameseEncoding(a.patientName || 'Khách hàng');
        const pAge = a.patientAge ? (' (' + a.patientAge + ' tuổi)') : '';
        const pPhone = a.patientPhone || '0905 123 456';
        const pAddr = fixVietnameseEncoding(a.patientAddress || 'Đà Nẵng');
        const sName = fixVietnameseEncoding(a.serviceName || 'Chăm sóc y tế tại nhà');
        const contactPerson = fixVietnameseEncoding(a.contactPerson || 'Gia đình bệnh nhân');
        const reason = fixVietnameseEncoding(a.reason || 'Chăm sóc y tế');

        let scheduleDays = [];
        if (a.scheduleDaysJson) {
            try {
                const parsed = JSON.parse(a.scheduleDaysJson);
                if (Array.isArray(parsed) && parsed.length > 0) scheduleDays = parsed;
            } catch(e) {}
        }

        if (scheduleDays.length > 1) {
            scheduleDays.forEach((sd, idx) => {
                const sDate = sd.date || a.appointmentDate;
                const sSlot = sd.slot || a.timeSlot;
                const shiftCode = `${rawCode} (Buổi ${idx+1}/${scheduleDays.length})`;
                const fee = a.pricePerShift || Math.round((a.price || 700000) / scheduleDays.length);
                shiftRows.push({
                    id: a.id + '_' + (idx+1),
                    rawId: a.id,
                    code: shiftCode,
                    patient: pName + pAge,
                    phone: pPhone,
                    service: sName,
                    time: sSlot,
                    date: sDate,
                    address: pAddr,
                    fee: fee,
                    dayIndex: idx + 1,
                    totalDays: scheduleDays.length,
                    contactPerson: contactPerson,
                    reason: reason,
                    status: a.status
                });
            });
        } else {
            const fee = a.price || 350000;
            shiftRows.push({
                id: a.id,
                rawId: a.id,
                code: rawCode,
                patient: pName + pAge,
                phone: pPhone,
                service: sName,
                time: a.timeSlot,
                date: a.appointmentDate,
                address: pAddr,
                fee: fee,
                dayIndex: 1,
                totalDays: 1,
                contactPerson: contactPerson,
                reason: reason,
                status: a.status
            });
        }
    });

    shiftRows.sort((a, b) => (a.date || '').localeCompare(b.date || ''));

    tbody.innerHTML = shiftRows.slice(0, 8).map(item => {
        const sessionBadge = (item.totalDays > 1) 
            ? `<div style="font-size:11px;color:#0284c7;font-weight:800;margin-top:2px;"><i class="fa-solid fa-repeat"></i> Gói tuần: Buổi ${item.dayIndex}/${item.totalDays} (${item.date})</div>` 
            : `<div style="font-size:11px;color:#15803d;font-weight:700;margin-top:2px;"><i class="fa-solid fa-calendar-day"></i> Ngày: ${item.date}</div>`;

        return `
            <tr id="nurse-dash-row-${item.id}">
                <td><strong style="color:#0284c7;">${item.code}</strong></td>
                <td>
                    <div style="font-weight:700;">${item.patient}</div>
                    <small style="color:var(--text-muted);">${item.phone}</small>
                </td>
                <td><span class="badge-status badge-confirmed"><i class="fa-solid fa-syringe"></i> ${item.service}</span></td>
                <td>
                    <div><strong style="color:#0369a1;"><i class="fa-regular fa-clock"></i> ${item.time}</strong></div>
                    ${sessionBadge}
                    <small style="color:var(--text-muted);"><i class="fa-solid fa-location-dot"></i> ${item.address}</small>
                </td>
                <td><strong style="color:var(--primary);">${(item.fee || 350000).toLocaleString('vi-VN')}đ</strong></td>
                <td style="text-align:right;">
                    <button class="btn-action-sm btn-outline-sm" onclick="viewPatientDetail({name: '${item.patient.replace(/['"]/g, '')}', phone: '${item.phone}', address: '${item.address.replace(/['"]/g, '')}', condition: '${item.reason.replace(/['"]/g, '')}', contactPerson: '${item.contactPerson.replace(/['"]/g, '')}'})">
                        <i class="fa-solid fa-eye"></i> Xem HS
                    </button>
                    <button class="btn-action-sm btn-primary-sm" style="background:#0284c7;color:#fff;border:none;border-radius:6px;padding:6px 14px;font-weight:700;cursor:pointer;" onclick="switchTab('tab-active-shifts'); selectNurseShiftDate('${item.date}');">
                        <i class="fa-solid fa-calendar-day"></i> Xem lịch
                    </button>
                </td>
            </tr>
        `;
    }).join('');
}
window.renderNurseDashboardRecentAppointments = renderNurseDashboardRecentAppointments;

// Khởi chạy khi DOM load

// =========================================================================
// THỜI KHÓA BIỂU TUẦN TỔNG HỢP: CA TRỰC BỆNH NHÂN + GIỜ NGHỈ/BẬN CÁ NHÂN
// =========================================================================
let currentShiftViewMode = 'week';
let nurseTimetableBaseDate = new Date();

function getShiftCodeFromSlot(slotStr) {
    if (!slotStr) return 'MORNING';
    const s = String(slotStr).toLowerCase();
    if (s.includes('sáng') || s.includes('morning') || s.includes('ca_sang') || s.includes('ca_1')) return 'MORNING';
    if (s.includes('chiều') || s.includes('afternoon') || s.includes('ca_chieu') || s.includes('ca_2')) return 'AFTERNOON';
    if (s.includes('tối') || s.includes('evening') || s.includes('ca_toi') || s.includes('ca_3')) return 'EVENING';
    if (s.includes('khuya') || s.includes('night') || s.includes('ca_khuya') || s.includes('ca_4')) return 'NIGHT';
    const m = s.match(/(\d{1,2}):(\d{2})/);
    if (m) {
        const h = parseInt(m[1], 10);
        if (h >= 6 && h < 12) return 'MORNING';
        if (h >= 12 && h < 18) return 'AFTERNOON';
        if (h >= 18 && h < 23) return 'EVENING';
        return 'NIGHT';
    }
    return 'MORNING';
}
window.getShiftCodeFromSlot = getShiftCodeFromSlot;

function switchShiftViewMode(mode) {
    currentShiftViewMode = mode;
    const btnWeek = document.getElementById('btnShiftViewWeek');
    const btnDay = document.getElementById('btnShiftViewDay');
    const weekContainer = document.getElementById('nurseTimetableWeekContainer');
    const dayContainer = document.getElementById('nurseDayDetailViewContainer');
    const weekNav = document.getElementById('nurseTimetableWeekNav');
    const dayNav = document.getElementById('nurseDayNavGroup');
    const topbarToolbar = document.getElementById('nurseTopbarShiftsToolbar');

    if (topbarToolbar) topbarToolbar.style.display = 'flex';

    if (mode === 'week') {
        if (btnWeek) {
            btnWeek.style.background = '#0284c7';
            btnWeek.style.color = '#fff';
            btnWeek.style.boxShadow = '0 2px 6px rgba(2,132,199,0.25)';
            btnWeek.classList.add('active');
        }
        if (btnDay) {
            btnDay.style.background = 'transparent';
            btnDay.style.color = '#475569';
            btnDay.style.boxShadow = 'none';
            btnDay.classList.remove('active');
        }
        if (weekContainer) weekContainer.style.display = 'block';
        if (dayContainer) dayContainer.style.display = 'none';
        if (weekNav) weekNav.style.display = 'flex';
        if (dayNav) dayNav.style.display = 'none';
        renderNurseWeeklyTimetable();
    } else {
        if (btnDay) {
            btnDay.style.background = '#0284c7';
            btnDay.style.color = '#fff';
            btnDay.style.boxShadow = '0 2px 6px rgba(2,132,199,0.25)';
            btnDay.classList.add('active');
        }
        if (btnWeek) {
            btnWeek.style.background = 'transparent';
            btnWeek.style.color = '#475569';
            btnWeek.style.boxShadow = 'none';
            btnWeek.classList.remove('active');
        }
        if (weekContainer) weekContainer.style.display = 'none';
        if (dayContainer) dayContainer.style.display = 'block';
        if (weekNav) weekNav.style.display = 'none';
        if (dayNav) dayNav.style.display = 'flex';
        renderNurseWeeklyStrip();
        renderNurseActiveShiftCard(currentNurseSelectedDate || TODAY_NURSE_DATE);
    }
}
window.switchShiftViewMode = switchShiftViewMode;

function navigateNurseTimetableWeek(delta) {
    nurseTimetableBaseDate.setDate(nurseTimetableBaseDate.getDate() + delta * 7);
    renderNurseWeeklyTimetable();
}
window.navigateNurseTimetableWeek = navigateNurseTimetableWeek;

function resetNurseTimetableToThisWeek() {
    nurseTimetableBaseDate = new Date();
    renderNurseWeeklyTimetable();
}
window.resetNurseTimetableToThisWeek = resetNurseTimetableToThisWeek;

function renderNurseWeeklyTimetable() {
    const headRow = document.getElementById('nurseTimetableHeadRow');
    const tbody = document.getElementById('nurseTimetableBody');
    const rangeText = document.getElementById('nurseTimetableWeekRangeText');
    if (!headRow || !tbody) return;

    // 1. Calculate Monday of the selected week
    const base = new Date(nurseTimetableBaseDate);
    const day = base.getDay();
    const diff = (day === 0 ? -6 : 1) - day;
    const monday = new Date(base);
    monday.setDate(base.getDate() + diff);

    const dayLabels = ['Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7', 'Chủ Nhật'];
    const weekDays = [];
    for (let i = 0; i < 7; i++) {
        const cur = new Date(monday);
        cur.setDate(monday.getDate() + i);
        const y = cur.getFullYear();
        const m = String(cur.getMonth() + 1).padStart(2, '0');
        const d = String(cur.getDate()).padStart(2, '0');
        const dateStr = `${y}-${m}-${d}`;
        const dow = (i === 6) ? 8 : (i + 2); // 2=T2 ... 8=CN
        const isToday = (dateStr === TODAY_NURSE_DATE);
        weekDays.push({
            index: i,
            label: dayLabels[i],
            dateStr: dateStr,
            displayDate: `${d}/${m}`,
            dow: dow,
            isToday: isToday
        });
    }

    if (rangeText) {
        rangeText.textContent = `Tuần: ${weekDays[0].displayDate} - ${weekDays[6].displayDate}/${weekDays[6].dateStr.split('-')[0]}`;
    }

    // 2. Render Header Row
    headRow.innerHTML = `
        <th class="col-shift" style="width: 108px; min-width: 108px; max-width: 108px; text-align: center; padding: 7px 6px; font-size: 12px; font-weight: 800; color: #475569; background: #f8fafc; border-right: 1px solid #e2e8f0;">
            Buổi / Khung giờ
        </th>
        ${weekDays.map(wd => `
            <th class="col-day" style="text-align: center; padding: 6px 3px; border-right: 1px solid #f1f5f9; background: ${wd.isToday ? '#eff6ff' : '#f8fafc'};">
                <div style="font-size: 12px; font-weight: 800; color: ${wd.isToday ? '#0284c7' : '#1e293b'};">${wd.label}</div>
                <div style="font-size: 10.5px; font-weight: 700; color: ${wd.isToday ? '#2563eb' : '#64748b'}; margin-top: 1px;">
                    ${wd.displayDate}
                    ${wd.isToday ? '<span style="display:inline-block; padding:0 3px; border-radius:4px; background:#0284c7; color:#fff; font-size:8.5px; font-weight:800;">Nay</span>' : ''}
                </div>
            </th>
        `).join('')}
    `;

    // 3. Define 4 shifts
    const shifts = [
        { code: 'MORNING', label: '🌅 Sáng', sub: '07:00 – 12:00', minStart: 300, minEnd: 750 },
        { code: 'AFTERNOON', label: '🌤️ Chiều', sub: '12:30 – 18:00', minStart: 750, minEnd: 1080 },
        { code: 'EVENING', label: '🌆 Tối', sub: '18:00 – 23:00', minStart: 1080, minEnd: 1440 },
        { code: 'NIGHT', label: '🌙 Khuya', sub: '00:00 – 05:00', minStart: 0, minEnd: 300 }
    ];

    function toMinLocal(hhmm) {
        if (!hhmm || !hhmm.includes(':')) return 480;
        const p = hhmm.split(':');
        return parseInt(p[0], 10) * 60 + parseInt(p[1], 10);
    }

    const activeNurseAppts = (allNurseLoadedAppointments || []).filter(isMatchCurrentNurse).filter(a => a.status !== 'cancelled');

    // 4. Render Body Rows
    tbody.innerHTML = shifts.map(sh => {
        const cellsHtml = weekDays.map(wd => {
            // A. Find appointments in this cell
            const matchedAppts = [];
            activeNurseAppts.forEach(apt => {
                let sDays = [];
                if (apt.scheduleDaysJson) {
                    try {
                        const parsed = JSON.parse(apt.scheduleDaysJson);
                        if (Array.isArray(parsed) && parsed.length > 0) sDays = parsed;
                    } catch(e) {}
                }

                if (sDays.length > 1) {
                    sDays.forEach((sd, idx) => {
                        const sDate = sd.date || apt.appointmentDate;
                        if (sDate === wd.dateStr) {
                            const exactSlot = resolveExactShiftDisplay(sd.slot || apt.timeSlot, apt, sd);
                            if (getShiftCodeFromSlot(exactSlot) === sh.code) {
                                matchedAppts.push({
                                    appt: apt,
                                    date: sDate,
                                    slot: exactSlot,
                                    dayIndex: idx + 1,
                                    totalDays: sDays.length
                                });
                            }
                        }
                    });
                } else {
                    const sDate = apt.appointmentDate;
                    if (sDate === wd.dateStr) {
                        const exactSlot = resolveExactShiftDisplay(apt.timeSlot, apt);
                        if (getShiftCodeFromSlot(exactSlot) === sh.code) {
                            matchedAppts.push({
                                appt: apt,
                                date: sDate,
                                slot: exactSlot,
                                dayIndex: 1,
                                totalDays: 1
                            });
                        }
                    }
                }
            });

            // B. Find busy schedules in this cell
            const matchedBusy = (currentNurseBusyList || []).filter(item => {
                if (Number(item.dayOfWeek) !== wd.dow) return false;
                if (item.busyType === 'ALL_SHIFT') {
                    return (item.shiftSlot || '').toUpperCase() === sh.code;
                }
                const st = toMinLocal(item.startTime);
                return st >= sh.minStart && st < sh.minEnd;
            });

            // C. Build cell content
            let cellContent = '';

            // Render Compact Appointment Cards
            matchedAppts.forEach(item => {
                const a = item.appt;
                const pName = fixVietnameseEncoding(a.patientName || 'Bệnh nhân');
                const sName = fixVietnameseEncoding(a.serviceName || 'Chăm sóc tại nhà');
                const pDist = fixVietnameseEncoding(a.patientAddress || 'Đà Nẵng').split(',')[0].trim();
                const isUpcoming = (item.date > TODAY_NURSE_DATE);
                const isPast = (item.date < TODAY_NURSE_DATE);
                const isDone = isPast || (item.date === TODAY_NURSE_DATE && (a.status === 'completed' || isShiftDateTimePassed(item.date, item.slot)));

                let badgeText = isUpcoming ? 'Sắp trực' : (isDone ? 'Đã xong' : 'Đang trực');
                let badgeBg = isUpcoming ? '#eff6ff' : (isDone ? '#f1f5f9' : '#fef3c7');
                let badgeColor = isUpcoming ? '#1d4ed8' : (isDone ? '#475569' : '#b45309');
                const slotTime = (item.slot || '').split('–')[0].split('-')[0].trim();

                cellContent += `
                    <div class="nurse-appt-card-compact" onclick="selectNurseShiftDate('${item.date}'); switchShiftViewMode('day');" title="${pName} - ${sName} (${pDist})">
                        <div class="n-card-row-1">
                            <span class="n-card-time"><i class="fa-solid fa-stethoscope" style="font-size: 8.5px;"></i> ${slotTime}</span>
                            <span class="n-card-badge" style="background: ${badgeBg}; color: ${badgeColor};">${badgeText}</span>
                        </div>
                        <div class="n-card-name">${pName}</div>
                        <div class="n-card-sub"><i class="fa-solid fa-notes-medical" style="font-size: 8px; color: #0284c7; margin-right: 2px;"></i>${sName}</div>
                        <div class="n-card-loc">
                            <span><i class="fa-solid fa-location-dot" style="font-size: 8px; color: #ef4444; margin-right: 2px;"></i>${pDist}</span>
                            <span style="color: #0284c7; font-weight: 700; font-size: 8.5px;">Chi tiết &rarr;</span>
                        </div>
                    </div>
                `;
            });

            // Render Compact Busy Cards
            matchedBusy.forEach(b => {
                const isAll = (b.busyType === 'ALL_SHIFT');
                const timeStr = isAll ? 'Nghỉ cả buổi' : `${b.startTime} - ${b.endTime}`;
                const noteStr = b.note ? fixVietnameseEncoding(b.note) : 'Bận việc riêng';
                cellContent += `
                    <div class="nurse-busy-card-compact" title="${noteStr}">
                        <div style="display: flex; justify-content: space-between; align-items: center;">
                            <span style="font-size: 9.5px; font-weight: 800; color: #c2410c; display: inline-flex; align-items: center; gap: 3px;">
                                <i class="fa-solid fa-mug-hot" style="font-size: 8.5px;"></i> ${timeStr}
                            </span>
                            <button type="button" onclick="event.stopPropagation(); deleteNurseBusyScheduleItem(${b.id})" title="Xóa giờ nghỉ / Mở lại rảnh" style="background: rgba(234,88,12,0.15); border: none; border-radius: 50%; width: 14px; height: 14px; color: #c2410c; font-weight: 800; font-size: 8.5px; cursor: pointer; display: flex; align-items: center; justify-content: center; line-height: 1;">✕</button>
                        </div>
                        <div style="font-size: 9px; font-weight: 600; color: #9a3412; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; margin-top: 1px;">
                            ${noteStr}
                        </div>
                    </div>
                `;
            });

            // Lưới ô liền mạch, không tách rời
            if (matchedAppts.length === 0 && matchedBusy.length === 0) {
                cellContent = `
                    <div class="full-grid-slot free" style="min-height: 44px;" onclick="quickToggleNurseBusySlot(${wd.dow}, '${sh.code}')" title="Buổi này đang RẢNH (Nhấn để báo bận)">
                        <i class="fa-solid fa-check" style="font-size: 10px; margin-right: 3px;"></i> Rảnh
                    </div>
                `;
            }

            return `
                <td class="col-day" style="padding: 2px !important; vertical-align: top; border: 1px solid #e2e8f0; background: ${wd.isToday ? '#fafcff' : '#ffffff'};">
                    ${cellContent}
                </td>
            `;
        }).join('');

        return `
            <tr>
                <td class="col-shift" style="width: 108px; min-width: 108px; max-width: 108px; padding: 6px 8px; background: #f8fafc; border-right: 1px solid #e2e8f0; border-bottom: 1px solid #f1f5f9; vertical-align: middle; text-align: center;">
                    <div style="font-size: 12px; font-weight: 800; color: #0f172a;">${sh.label}</div>
                    <div style="font-size: 10px; color: #64748b; font-weight: 600; margin-top: 2px;">${sh.sub}</div>
                </td>
                ${cellsHtml}
            </tr>
        `;
    }).join('');
}
window.renderNurseWeeklyTimetable = renderNurseWeeklyTimetable;

document.addEventListener('DOMContentLoaded', function() {
    initNurseTodayDate();
    loadNurseRealAppointments();
    if (typeof switchShiftViewMode === 'function') switchShiftViewMode('week');

    // Kiểm tra tab active ban đầu để bật đúng mode Topbar
    const initActivePane = document.querySelector('.tab-pane.active');
    if (initActivePane && typeof updateNurseTopbarMode === 'function') {
        updateNurseTopbarMode(initActivePane.id);
    }

    // Bắt đầu kiểm tra ca mới
    checkIncomingLiveNurseRequest();
    updateNurseDashboardStats();
    setInterval(checkIncomingLiveNurseRequest, 2500);
    setInterval(loadNurseRealAppointments, 10000); // Tự động đồng bộ ca mới/cập nhật định kỳ 10s

    // Bắt sự kiện chuyển tab để tự động render ca mới hoặc ca đang nhận
    const origSwitchTab = window.switchTab;
    window.switchTab = function(tabId, el) {
        if (typeof origSwitchTab === 'function') {
            try { origSwitchTab(tabId, el); } catch(e) {}
        }
        document.querySelectorAll('.tab-pane').forEach(p => p.classList.remove('active'));
        const target = document.getElementById(tabId);
        if (target) target.classList.add('active');

        document.querySelectorAll('.sidebar-link').forEach(link => link.classList.remove('active'));
        if (el && el.classList) {
            el.classList.add('active');
        } else {
            const match = document.querySelector('.sidebar-link[onclick*="' + tabId + '"]');
            if (match) match.classList.add('active');
        }

        if (typeof updateNurseTopbarMode === 'function') {
            updateNurseTopbarMode(tabId);
        }
        if (tabId === 'tab-requests') {
            if (typeof renderPendingNurseRequestsList === 'function') renderPendingNurseRequestsList(liveNursePendingList);
        } else if (tabId === 'tab-active-shifts') {
            if (typeof loadNurseRealAppointments === 'function') loadNurseRealAppointments();
        } else if (tabId === 'tab-dashboard') {
            if (typeof renderNurseDashboardBanner === 'function') renderNurseDashboardBanner();
        } else if (tabId === 'tab-busy-schedule') {
            if (typeof loadNurseBusySchedules === 'function') loadNurseBusySchedules();
        }
    };
    if (typeof loadNurseBusySchedules === 'function') loadNurseBusySchedules();
    console.log("BBCare Nurse Portal: Sẵn sàng");
});

// =========================================================================
// QUẢN LÝ LỊCH BẬN CỐ ĐỊNH TUẦN CỦA ĐIỀU DƯỠNG (ĐỒNG BỘ SQL SERVER)
// =========================================================================
let currentNurseBusyList = [];

function toggleNurseBusyTimeInputs() {
    const typeSel = document.getElementById('busyTypeSelect');
    const shiftWrap = document.getElementById('busyShiftSlotWrap');
    const timeWrap = document.getElementById('busyTimeRangeWrap');
    if (!typeSel) return;
    if (typeSel.value === 'TIME_RANGE') {
        if (shiftWrap) shiftWrap.style.display = 'none';
        if (timeWrap) timeWrap.style.display = 'flex';
    } else {
        if (shiftWrap) shiftWrap.style.display = 'block';
        if (timeWrap) timeWrap.style.display = 'none';
    }
}
window.toggleNurseBusyTimeInputs = toggleNurseBusyTimeInputs;

async function loadNurseBusySchedules() {
    const nurseId = getActiveNurseId();
    try {
        const res = await fetch('/api/nurses/busy-schedules?nurseId=' + encodeURIComponent(nurseId));
        if (res.ok) {
            currentNurseBusyList = await res.json() || [];
        }
    } catch (e) {
        console.warn('Lỗi tải lịch bận tuần:', e);
    }
    renderNurseWeeklyBusyMatrix();
    if (typeof renderNurseWeeklyTimetable === 'function') {
        renderNurseWeeklyTimetable();
    }
}
window.loadNurseBusySchedules = loadNurseBusySchedules;

function renderNurseWeeklyBusyMatrix() {
    const tbody = document.getElementById('nurseWeeklyBusyMatrixBody');
    if (!tbody) return;

    const shifts = [
        { code: 'MORNING', label: '🌅 Sáng', sub: '07:00 – 12:00', minStart: 300, minEnd: 750 },
        { code: 'AFTERNOON', label: '🌤️ Chiều', sub: '12:30 – 18:00', minStart: 750, minEnd: 1080 },
        { code: 'EVENING', label: '🌆 Tối', sub: '18:00 – 23:00', minStart: 1080, minEnd: 1440 },
        { code: 'NIGHT', label: '🌙 Khuya', sub: '00:00 – 05:00', minStart: 0, minEnd: 300 }
    ];
    const days = [2, 3, 4, 5, 6, 7, 8];

    function toMin(hhmm) {
        if (!hhmm || !hhmm.includes(':')) return 480;
        const p = hhmm.split(':');
        return parseInt(p[0], 10) * 60 + parseInt(p[1], 10);
    }

    tbody.innerHTML = shifts.map(sh => {
        const cells = days.map(dow => {
            const matched = currentNurseBusyList.filter(item => {
                if (Number(item.dayOfWeek) !== dow) return false;
                if (item.busyType === 'ALL_SHIFT') return (item.shiftSlot || '').toUpperCase() === sh.code;
                const st = toMin(item.startTime);
                return st >= sh.minStart && st < sh.minEnd;
            });

            if (matched.length === 0) {
                return `
                    <td class="col-day" style="padding: 0 !important; vertical-align: middle; border: 1px solid #e2e8f0;">
                        <div class="full-grid-slot free" onclick="quickToggleNurseBusySlot(${dow}, '${sh.code}')" title="Buổi này đang RẢNH (Nhấn để chuyển sang BẬN)">
                            <i class="fa-solid fa-check" style="font-size: 11px; margin-right: 4px;"></i> Rảnh
                        </div>
                    </td>
                `;
            }

            const badges = matched.map(m => {
                const isAll = (m.busyType === 'ALL_SHIFT');
                const text = isAll ? '⛔ Bận cả buổi' : `⏰ ${m.startTime} - ${m.endTime}`;
                const cls = isAll ? 'busy-shift' : 'busy-time';
                return `
                    <div class="full-grid-slot ${cls}">
                        <span>${text}</span>
                        <button type="button" onclick="event.stopPropagation(); deleteNurseBusyScheduleItem(${m.id})" title="Xóa giờ nghỉ / Mở lại rảnh" style="background: rgba(0,0,0,0.08); border: none; border-radius: 50%; width: 18px; height: 18px; color: inherit; font-size: 10px; font-weight: 900; cursor: pointer; display: flex; align-items: center; justify-content: center; line-height: 1;">✕</button>
                    </div>
                `;
            }).join('');

            return `
                <td class="col-day" style="padding: 0 !important; vertical-align: middle; border: 1px solid #e2e8f0;">
                    ${badges}
                </td>
            `;
        }).join('');

        return `
            <tr>
                <td class="col-shift" style="width: 100px; padding: 8px 6px; background: #f8fafc; border: 1px solid #e2e8f0; border-right: 1.5px solid #cbd5e1; text-align: center; vertical-align: middle;">
                    <div style="font-size: 12.5px; font-weight: 800; color: #0f172a;">${sh.label}</div>
                    <div style="font-size: 10px; color: #64748b; font-weight: 600; margin-top: 2px;">${sh.sub}</div>
                </td>
                ${cells}
            </tr>
        `;
    }).join('');
}



// ==================== CÁC HÀM XỬ LÝ LỊCH BẬN TUẦN CỦA ĐIỀU DƯỠNG ====================

// 1. Thêm lịch bận từ Form
async function submitNurseBusySchedule() {
    const daySelect = document.getElementById('busyDaySelect');
    const typeSelect = document.getElementById('busyTypeSelect');
    const slotSelect = document.getElementById('busyShiftSlotSelect');
    const startInput = document.getElementById('busyStartTimeInput');
    const endInput = document.getElementById('busyEndTimeInput');
    const noteInput = document.getElementById('busyNoteInput');

    if (!daySelect || !typeSelect) return;

    const dayOfWeek = parseInt(daySelect.value, 10);
    const busyType = typeSelect.value;
    const shiftSlot = (busyType === 'ALL_SHIFT') ? (slotSelect ? slotSelect.value : 'MORNING') : null;
    const startTime = (busyType === 'TIME_RANGE') ? (startInput ? startInput.value : '08:00') : null;
    const endTime = (busyType === 'TIME_RANGE') ? (endInput ? endInput.value : '11:00') : null;
    const note = noteInput && noteInput.value.trim() ? noteInput.value.trim() : 'Bận việc riêng';
    const nurseId = getActiveNurseId();

    const payload = {
        nurseId: nurseId,
        dayOfWeek: dayOfWeek,
        busyType: busyType,
        shiftSlot: shiftSlot,
        startTime: startTime,
        endTime: endTime,
        note: note
    };

    try {
        const res = await fetch('/api/nurses/busy-schedules', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        if (res.ok) {
            if (noteInput) noteInput.value = '';
            await loadNurseBusySchedules();
            if (typeof renderNurseWeeklyTimetable === 'function') renderNurseWeeklyTimetable();
            try {
                localStorage.setItem('bbcare_busy_sync_event', Date.now().toString());
            } catch(e) {}
            if (typeof showToast === 'function') {
                showToast('Đã lưu lịch bận thành công!', 'success');
            } else {
                alert('Đã lưu lịch bận thành công!');
            }
        } else {
            alert('Không thể lưu lịch bận, vui lòng thử lại!');
        }
    } catch(err) {
        console.error('Lỗi khi lưu lịch bận:', err);
        alert('Lỗi kết nối khi lưu lịch bận!');
    }
}
window.submitNurseBusySchedule = submitNurseBusySchedule;

// 2. Xóa lịch bận (Mở lại giờ rảnh)
async function deleteNurseBusyScheduleItem(id) {
    if (!id) return;
    if (!confirm('Bạn có chắc muốn xóa lịch bận này và mở lại trạng thái SẴN SÀNG?')) return;

    try {
        const res = await fetch('/api/nurses/busy-schedules/' + id, {
            method: 'DELETE'
        });

        if (res.ok) {
            await loadNurseBusySchedules();
            if (typeof renderNurseWeeklyTimetable === 'function') renderNurseWeeklyTimetable();
            try {
                localStorage.setItem('bbcare_busy_sync_event', Date.now().toString());
            } catch(e) {}
            if (typeof showToast === 'function') {
                showToast('Đã xóa lịch bận, mở lại giờ sẵn sàng!', 'success');
            }
        } else {
            alert('Không thể xóa lịch bận!');
        }
    } catch(err) {
        console.error('Lỗi khi xóa lịch bận:', err);
    }
}
window.deleteNurseBusyScheduleItem = deleteNurseBusyScheduleItem;

// 3. Click nhanh vào ô 'Rảnh' trên bảng ma trận để báo bận cả buổi
async function quickToggleNurseBusySlot(dow, shiftCode) {
    const shiftNames = {
        'MORNING': 'Sáng',
        'AFTERNOON': 'Chiều',
        'EVENING': 'Tối',
        'NIGHT': 'Khuya'
    };
    const dayNames = { 2: 'Thứ 2', 3: 'Thứ 3', 4: 'Thứ 4', 5: 'Thứ 5', 6: 'Thứ 6', 7: 'Thứ 7', 8: 'Chủ Nhật' };
    const label = `${dayNames[dow] || 'Thứ ' + dow} - Buổi ${shiftNames[shiftCode] || shiftCode}`;

    if (!confirm(`Bạn muốn đánh dấu BẬN cả buổi cho [${label}]?`)) return;

    const payload = {
        nurseId: getActiveNurseId(),
        dayOfWeek: parseInt(dow, 10),
        busyType: 'ALL_SHIFT',
        shiftSlot: shiftCode,
        note: 'Báo bận nhanh cả buổi'
    };

    try {
        const res = await fetch('/api/nurses/busy-schedules', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        if (res.ok) {
            await loadNurseBusySchedules();
            if (typeof renderNurseWeeklyTimetable === 'function') renderNurseWeeklyTimetable();
            try {
                localStorage.setItem('bbcare_busy_sync_event', Date.now().toString());
            } catch(e) {}
            if (typeof showToast === 'function') {
                showToast(`Đã ghi nhận BẬN cho [${label}]!`, 'success');
            }
        }
    } catch(err) {
        console.error('Lỗi báo bận nhanh:', err);
    }
}
window.quickToggleNurseBusySlot = quickToggleNurseBusySlot;


// ==================== HỆ THỐNG ÂM THANH CHUÔNG BÁO & THÔNG BÁO CA MỚI ====================
function playNurseNotificationChime() {
    try {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (!AudioContext) return;
        const ctx = new AudioContext();
        if (ctx.state === 'suspended') {
            ctx.resume();
        }
        const now = ctx.currentTime;
        // Nốt 1: E5 (659.25 Hz)
        const osc1 = ctx.createOscillator();
        const gain1 = ctx.createGain();
        osc1.type = 'sine';
        osc1.frequency.setValueAtTime(659.25, now);
        gain1.gain.setValueAtTime(0.35, now);
        gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
        osc1.connect(gain1);
        gain1.connect(ctx.destination);
        osc1.start(now);
        osc1.stop(now + 0.5);

        // Nốt 2: G#5 (830.61 Hz)
        const osc2 = ctx.createOscillator();
        const gain2 = ctx.createGain();
        osc2.type = 'sine';
        osc2.frequency.setValueAtTime(830.61, now + 0.18);
        gain2.gain.setValueAtTime(0.4, now + 0.18);
        gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.85);
        osc2.connect(gain2);
        gain2.connect(ctx.destination);
        osc2.start(now + 0.18);
        osc2.stop(now + 0.85);
    } catch(e) {
        console.warn('Audio notification chime not supported or muted by browser policy:', e);
    }
}
window.playNurseNotificationChime = playNurseNotificationChime;

function showNurseNewShiftToast(appt) {
    playNurseNotificationChime();
    const code = appt.code || ('#BK-' + appt.id);
    const pName = appt.patientName || 'Bệnh nhân mới';
    const sName = appt.serviceName || 'Dịch vụ y tế tại nhà';
    const msg = '🔔 CÓ CA TRỰC MỚI CẦN DUYỆT: ' + code + ' - ' + pName;
    if (typeof showToast === 'function') {
        showToast(msg, 'warning');
    }
}
window.showNurseNewShiftToast = showNurseNewShiftToast;

// Lắng nghe tín hiệu thời gian thực từ tab Khách Hàng đặt ca (0ms delay)
window.addEventListener('storage', function(e) {
    if (e.key === 'bbcare_live_nurse_request' || e.key === 'bbcare_new_booking_timestamp' || e.key === 'bbcare_live_nurse_request_event') {
        console.log('>> [NURSE EVENT] Nhận tín hiệu ca trực mới thời gian thực từ Khách hàng!');
        playNurseNotificationChime();
        if (typeof checkNewNurseRequests === 'function') {
            checkNewNurseRequests();
        }
        if (typeof renderPendingNurseRequestsList === 'function') {
            renderPendingNurseRequestsList();
        }
    }
});
