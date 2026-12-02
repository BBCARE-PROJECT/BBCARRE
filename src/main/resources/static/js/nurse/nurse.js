
function getYesterdayNurseDate() {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
}
window.getYesterdayNurseDate = getYesterdayNurseDate;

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

function openActiveShiftContactModal() {
    const curDate = (typeof currentNurseSelectedDate !== 'undefined' ? currentNurseSelectedDate : '') || (typeof TODAY_NURSE_DATE !== 'undefined' ? TODAY_NURSE_DATE : '');
    let target = null;
    if (typeof allNurseLoadedAppointments !== 'undefined' && Array.isArray(allNurseLoadedAppointments)) {
        target = allNurseLoadedAppointments.find(a => (a.appointmentDate === curDate || a.date === curDate) && a.status === 'confirmed');
        if (!target) target = allNurseLoadedAppointments.find(a => a.status === 'confirmed');
    }
    if (target) {
        const pName = target.patientName || target.contactPerson || 'Gia đình người nhà';
        const pPhone = target.patientPhone || target.phone || (target.user ? target.user.phone : '') || '0905 123 456';
        openContactClientModal(pName, pPhone);
    } else {
        openContactClientModal('Gia đình bệnh nhân', '0905 123 456');
    }
}
window.openActiveShiftContactModal = openActiveShiftContactModal;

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

function showNurseAppointmentCancelledPopup(data) {
    if (!data) return;
    const cancelCode = data.code ? String(data.code).replace(/#/g, '') : '';
    const cDate = data.cancelledDate || '';
    const cDay = data.dayIndex;
    const cPatient = data.patientName || 'Bệnh nhân';
    const cReason = data.reason || 'Khách hàng báo bận đột xuất';

    // Xóa popup cũ nếu đang mở
    const oldModal = document.getElementById('nurseApptCancelledModal');
    if (oldModal) oldModal.remove();

    const isSessionCancel = Boolean(cDay);
    const cancelTypeTitle = isSessionCancel ? ('HỦY BUỔI ' + cDay) : 'HỦY TOÀN BỘ GÓI TRỰC';
    const cancelDateInfo = cDate ? (' (Ngày ' + cDate + ')') : '';

    const modal = document.createElement('div');
    modal.id = 'nurseApptCancelledModal';
    modal.style.cssText = 'position:fixed;inset:0;z-index:999999;background:rgba(15,23,42,0.72);backdrop-filter:blur(4px);display:flex;align-items:center;justify-content:center;padding:16px;';

    modal.innerHTML = 
        '<div style="background:#ffffff;border-radius:20px;max-width:480px;width:100%;box-shadow:0 25px 50px -12px rgba(220,38,38,0.35);overflow:hidden;border:2.5px solid #ef4444;font-family:-apple-system,BlinkMacSystemFont,\'Segoe UI\',Roboto,sans-serif;">' +
            '<!-- HEADER CẢNH BÁO -->' +
            '<div style="background:linear-gradient(135deg,#ef4444 0%,#b91c1c 100%);color:#fff;padding:18px 20px;text-align:center;position:relative;">' +
                '<div style="width:48px;height:48px;background:#fff;color:#ef4444;border-radius:50%;margin:0 auto 8px;display:flex;align-items:center;justify-content:center;font-size:22px;box-shadow:0 0 0 5px rgba(255,255,255,0.25);"><i class="fa-solid fa-bell-slash fa-shake"></i></div>' +
                '<h3 style="margin:0 0 4px;font-size:17px;font-weight:900;letter-spacing:0.3px;">THÔNG BÁO HỦY CA TRỰC</h3>' +
                '<div style="font-size:12.5px;opacity:0.95;font-weight:600;">Khách hàng vừa hủy ca trực trên hệ thống</div>' +
            '</div>' +

            '<!-- NỘI DUNG CHI TIẾT -->' +
            '<div style="padding:18px 20px;">' +
                '<div style="background:#fef2f2;border:1.5px solid #fecaca;border-radius:12px;padding:14px;margin-bottom:14px;">' +
                    '<div style="display:flex;justify-content:space-between;margin-bottom:7px;font-size:13px;">' +
                        '<span style="color:#64748b;"><i class="fa-solid fa-hashtag" style="color:#ef4444;"></i> Mã ca trực:</span>' +
                        '<strong style="color:#b91c1c;font-weight:800;font-size:14px;">#' + cancelCode + '</strong>' +
                    '</div>' +
                    '<div style="display:flex;justify-content:space-between;margin-bottom:7px;font-size:13px;">' +
                        '<span style="color:#64748b;"><i class="fa-solid fa-user-injured" style="color:#ef4444;"></i> Bệnh nhân:</span>' +
                        '<strong style="color:#0f172a;font-weight:700;">' + cPatient + '</strong>' +
                    '</div>' +
                    '<div style="display:flex;justify-content:space-between;margin-bottom:7px;font-size:13px;">' +
                        '<span style="color:#64748b;"><i class="fa-regular fa-calendar-xmark" style="color:#ef4444;"></i> Hình thức:</span>' +
                        '<strong style="color:#dc2626;font-weight:800;">' + cancelTypeTitle + cancelDateInfo + '</strong>' +
                    '</div>' +
                    (cReason ? ('<div style="margin-top:8px;padding-top:8px;border-top:1px dashed #fca5a5;font-size:12.5px;color:#991b1b;line-height:1.4;"><i class="fa-solid fa-circle-info" style="color:#ef4444;"></i> <strong>Lý do:</strong> ' + cReason + '</div>') : '') +
                '</div>' +

                '<div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:10px 14px;font-size:12.5px;color:#475569;display:flex;align-items:flex-start;gap:8px;margin-bottom:16px;">' +
                    '<i class="fa-solid fa-circle-check" style="color:#16a34a;margin-top:2px;font-size:14px;"></i>' +
                    '<span>Lịch trực này <strong>đã được tự động xóa</strong> khỏi lịch làm việc của bạn. Bạn không cần đến địa chỉ của bệnh nhân vào thời gian trên.</span>' +
                '</div>' +

                '<!-- NÚT DUY NHẤT: ĐÃ HIỂU & ĐÓNG -->' +
                '<button type="button" onclick="document.getElementById(\'nurseApptCancelledModal\').remove()" ' +
                        'style="width:100%;padding:12px;background:linear-gradient(135deg,#ef4444 0%,#dc2626 100%);color:#fff;border:none;border-radius:10px;font-weight:800;font-size:14px;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:8px;box-shadow:0 4px 12px rgba(239,68,68,0.3);">' +
                    '<i class="fa-solid fa-check"></i> ĐÃ HIỂU & ĐÓNG THÔNG BÁO' +
                '</button>' +
            '</div>' +
        '</div>';

    document.body.appendChild(modal);
}
window.showNurseAppointmentCancelledPopup = showNurseAppointmentCancelledPopup;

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

function isCancellationRelevantToCurrentNurse(cData) {
    if (!cData) return false;
    const curId = String(typeof getActiveNurseId === 'function' ? getActiveNurseId() : 'hong').toLowerCase().trim();
    const curName = (typeof getActiveNurseName === 'function' ? getActiveNurseName() : '').toLowerCase();

    // 1. Kiểm tra targetNurseId (nếu sự kiện gửi rõ đích danh ID y tá của buổi)
    if (cData.targetNurseId) {
        const tId = String(cData.targetNurseId).toLowerCase().trim();
        if (tId && tId !== 'auto' && tId !== 'none') {
            if (tId === curId) return true;
            if (curId === 'hong' && (tId.includes('hong') || tId === '1')) return true;
            if (curId === 'minh' && (tId.includes('minh') || tId === '2')) return true;
            if (curId === 'lan' && (tId.includes('lan') || tId === '3')) return true;
            if (curId === 'mai' && (tId.includes('mai') || tId === '4')) return true;
            if (curId === 'quan' && (tId.includes('quan') || tId === '5')) return true;
            if (curId === 'ha' && (tId.includes('ha') || tId === '6')) return true;
            if (curId === 'thao' && (tId.includes('thao') || tId === '7')) return true;
            if (curId === 'bao' && (tId.includes('bao') || tId === '8')) return true;
            return false;
        }
    }

    // 2. Kiểm tra targetNurseName (nếu sự kiện gửi rõ tên y tá)
    if (cData.targetNurseName && curName) {
        const tName = String(cData.targetNurseName).toLowerCase();
        if (tName && tName !== 'chờ điều phối') {
            if (tName.includes(curName) || curName.includes(tName)) return true;
            if (curId === 'hong' && (tName.includes('hồng') || tName.includes('hong'))) return true;
            if (curId === 'minh' && tName.includes('minh')) return true;
            if (curId === 'lan' && tName.includes('lan')) return true;
            if (curId === 'mai' && tName.includes('mai')) return true;
            if (curId === 'quan' && (tName.includes('quân') || tName.includes('quan'))) return true;
            if (curId === 'ha' && (tName.includes('hà') || tName.includes('ha'))) return true;
            if (curId === 'thao' && (tName.includes('thảo') || tName.includes('thao'))) return true;
            if (curId === 'bao' && (tName.includes('bảo') || tName.includes('bao'))) return true;
            return false;
        }
    }

    // 3. Kiểm tra mảng targetNurseIds (khi hủy cả gói hợp đồng)
    if (Array.isArray(cData.targetNurseIds) && cData.targetNurseIds.length > 0) {
        const match = cData.targetNurseIds.some(tId => {
            const cleanTId = String(tId).toLowerCase().trim();
            if (cleanTId === curId) return true;
            if (curId === 'hong' && (cleanTId.includes('hong') || cleanTId === '1')) return true;
            if (curId === 'minh' && (cleanTId.includes('minh') || cleanTId === '2')) return true;
            if (curId === 'lan' && (cleanTId.includes('lan') || cleanTId === '3')) return true;
            if (curId === 'mai' && (cleanTId.includes('mai') || cleanTId === '4')) return true;
            if (curId === 'quan' && (cleanTId.includes('quan') || cleanTId === '5')) return true;
            if (curId === 'ha' && (cleanTId.includes('ha') || cleanTId === '6')) return true;
            if (curId === 'thao' && (cleanTId.includes('thao') || cleanTId === '7')) return true;
            if (curId === 'bao' && (cleanTId.includes('bao') || cleanTId === '8')) return true;
            return false;
        });
        if (match) return true;
        return false;
    }

    // 4. Fallback tra cứu trong danh sách ca đã load của hệ thống
    const cancelCode = cData.code ? String(cData.code).replace(/#/g, '').toLowerCase().trim() : '';
    if (cancelCode && typeof allNurseLoadedAppointments !== 'undefined' && Array.isArray(allNurseLoadedAppointments)) {
        const matchApt = allNurseLoadedAppointments.find(a => {
            const aCode = String(a.code || ('#BK-' + a.id)).replace(/#/g, '').toLowerCase().trim();
            return aCode === cancelCode;
        });
        if (matchApt) {
            return isMatchCurrentNurse(matchApt);
        }
    }

    return false;
}

let _lastHandledCancelSig = '';
function handleAppointmentCancelledNotification(cData) {
    if (!cData) return;
    const cancelCode = cData.code ? String(cData.code).replace(/#/g, '').trim() : '';
    const cDay = cData.dayIndex || '';
    const cTime = cData.time || 0;
    const sig = `${cancelCode}_${cDay}_${Math.floor(cTime / 2000)}`;

    if (_lastHandledCancelSig === sig) return;
    _lastHandledCancelSig = sig;

    // QUAN TRỌNG NHẤT: CHỈ HIỂN THỊ KHI CA HỦY NÀY THỰC SỰ THUỘC VỀ Y TÁ Ở TAB NÀY!
    if (!isCancellationRelevantToCurrentNurse(cData)) {
        console.log(`[Nurse Sync] Ca #${cancelCode} không thuộc về Y tá ${getActiveNurseId()} -> Bỏ qua.`);
        return;
    }

    // Tự động gỡ ca khỏi lịch làm việc của Y tá
    loadNurseRealAppointments().then(() => {
        renderNurseWeeklyStrip();
        renderNurseActiveShiftCard(currentNurseSelectedDate);
        renderNurseWeeklyTimetable();
        renderNurseDashboardBanner();
    });

    // Phát chuông báo động
    if (typeof playNurseNotificationChime === 'function') {
        try { playNurseNotificationChime(); } catch(_) {}
    }

    // BẬT POPUP DUY NHẤT (Không hiển thị toast góc dưới)
    showNurseAppointmentCancelledPopup(cData);
}

window.addEventListener('storage', function(e) {
    if (e.key === 'bbcare_appointment_cancelled_event' && e.newValue) {
        try {
            const cData = JSON.parse(e.newValue);
            handleAppointmentCancelledNotification(cData);
        } catch(_) {}
    }
    if (e.key === 'bbcare_live_nurse_request_claimed' && e.newValue) {
        try {
            const data = JSON.parse(e.newValue);
            handleShiftClaimedRemotely(data.appointmentId, data.code, data.nurseName);
        } catch(err) {}
    }
    if (e.key === 'bbcare_shift_change_event' && e.newValue) {
        try {
            const data = JSON.parse(e.newValue);
            handleIncomingShiftChangeRequest(data);
        } catch(err) {}
    }
    if (e.key === 'bbcare_feedback_updated_event') {
        loadNurseRealAppointments().then(() => {
            renderNurseActiveShiftCard(currentNurseSelectedDate);
        });
    }
    if (e.key === 'bbcare_live_chat_event') {
        if (typeof activeNurseChatPhone !== 'undefined' && activeNurseChatPhone) {
            loadNurseChatMessages();
        }
    }
});

if (nurseSyncChannel) {
    nurseSyncChannel.onmessage = function(ev) {
        if (!ev.data) return;
        if (ev.data.type === 'SHIFT_CLAIMED') {
            handleShiftClaimedRemotely(ev.data.appointmentId, ev.data.code, ev.data.nurseName);
        } else if (ev.data.type === 'SHIFT_CHANGE_REQUEST' || ev.data.type === 'PACKAGE_CHANGE_REQUEST') {
            handleIncomingShiftChangeRequest(ev.data);
        } else if (ev.data.type === 'APPOINTMENT_CANCELLED' || ev.data.type === 'SHIFT_CANCELLED') {
            const cData = ev.data || {};
            handleAppointmentCancelledNotification(cData);
        } else if (ev.data.type === 'CHAT_MESSAGE') {
            if (typeof activeNurseChatPhone !== 'undefined' && activeNurseChatPhone) {
                loadNurseChatMessages();
            }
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
    'minh': { name: 'ĐD. Nguyễn Văn Minh', email: 'minh@bbcare.vn', avatar: '/images/nurses/nurse_minh.jpg', code: 'DD-0801' },
    'mai': { name: 'ĐD. Trần Thị Mai', email: 'mai@bbcare.vn', avatar: '/images/nurses/nurse_mai.jpg', code: 'DD-0802' },
    'lan': { name: 'ĐD. Trần Thị Lan', email: 'lan@bbcare.vn', avatar: '/images/nurses/nurse_lan.jpg', code: 'DD-0803' },
    'ha': { name: 'ĐD. Phạm Thanh Hà', email: 'ha@bbcare.vn', avatar: '/images/nurses/nurse_ha.jpg', code: 'DD-0804' },
    'quan': { name: 'BS. Lê Hoàng Quân', email: 'quan@bbcare.vn', avatar: '/images/nurses/nurse_quan.jpg', code: 'BS-0805' },
    'thao': { name: 'ĐD. Hoàng Thu Thảo', email: 'thao@bbcare.vn', avatar: '/images/nurses/nurse_thao.jpg', code: 'DD-0806' },
    'bao': { name: 'ĐD. Đặng Quốc Bảo', email: 'bao@bbcare.vn', avatar: '/images/nurses/nurse_bao.jpg', code: 'DD-0807' }
};

function getActiveNurseId() {
    try {
        // 0. Uu tien bien nho window.CURRENT_NURSE_ID trong tab nay
        if (typeof window !== 'undefined' && window.CURRENT_NURSE_ID && String(window.CURRENT_NURSE_ID).trim()) {
            return String(window.CURRENT_NURSE_ID).trim().toLowerCase();
        }

        // 1. Uu tien cao nhat: URL query param (Vi du: /nurse?id=hong hoac /nurse?nurseId=hong)
        if (typeof window !== 'undefined' && window.location && window.location.search) {
            const params = new URLSearchParams(window.location.search);
            const urlId = params.get('nurseId') || params.get('id');
            if (urlId && urlId.trim()) {
                const cleanId = urlId.trim().toLowerCase();
                window.CURRENT_NURSE_ID = cleanId;
                if (typeof sessionStorage !== 'undefined') sessionStorage.setItem('bbcare_nurse_id', cleanId);
                return cleanId;
            }
        }

        // 2. Kiem tra DOM truc tiep tren Sidebar cua chinh Tab nay (Khong bao gio bi ghi de boi tab khac)
        if (typeof document !== 'undefined') {
            const subEl = document.getElementById('nurseSidebarSub');
            if (subEl && subEl.textContent) {
                const txt = subEl.textContent.toLowerCase();
                if (txt.includes('hong') || txt.includes('0808') || txt.includes('anhhong')) {
                    window.CURRENT_NURSE_ID = 'hong';
                    if (typeof sessionStorage !== 'undefined') sessionStorage.setItem('bbcare_nurse_id', 'hong');
                    return 'hong';
                }
                if (txt.includes('minh') || txt.includes('0824')) {
                    window.CURRENT_NURSE_ID = 'minh';
                    if (typeof sessionStorage !== 'undefined') sessionStorage.setItem('bbcare_nurse_id', 'minh');
                    return 'minh';
                }
                if (txt.includes('lan') || txt.includes('0825')) {
                    window.CURRENT_NURSE_ID = 'lan';
                    if (typeof sessionStorage !== 'undefined') sessionStorage.setItem('bbcare_nurse_id', 'lan');
                    return 'lan';
                }
                if (txt.includes('mai') || txt.includes('0828')) {
                    window.CURRENT_NURSE_ID = 'mai';
                    if (typeof sessionStorage !== 'undefined') sessionStorage.setItem('bbcare_nurse_id', 'mai');
                    return 'mai';
                }
                if (txt.includes('quan') || txt.includes('0412')) {
                    window.CURRENT_NURSE_ID = 'quan';
                    if (typeof sessionStorage !== 'undefined') sessionStorage.setItem('bbcare_nurse_id', 'quan');
                    return 'quan';
                }
                if (txt.includes('ha') || txt.includes('0915')) {
                    window.CURRENT_NURSE_ID = 'ha';
                    if (typeof sessionStorage !== 'undefined') sessionStorage.setItem('bbcare_nurse_id', 'ha');
                    return 'ha';
                }
                if (txt.includes('thao') || txt.includes('0733')) {
                    window.CURRENT_NURSE_ID = 'thao';
                    if (typeof sessionStorage !== 'undefined') sessionStorage.setItem('bbcare_nurse_id', 'thao');
                    return 'thao';
                }
                if (txt.includes('bao') || txt.includes('0654')) {
                    window.CURRENT_NURSE_ID = 'bao';
                    if (typeof sessionStorage !== 'undefined') sessionStorage.setItem('bbcare_nurse_id', 'bao');
                    return 'bao';
                }
            }
            const nameEl = document.getElementById('nurseSidebarName');
            if (nameEl && nameEl.textContent) {
                const ntxt = nameEl.textContent.toLowerCase();
                if (ntxt.includes('hồng') || ntxt.includes('hong')) {
                    window.CURRENT_NURSE_ID = 'hong';
                    return 'hong';
                }
                if (ntxt.includes('minh')) {
                    window.CURRENT_NURSE_ID = 'minh';
                    return 'minh';
                }
                if (ntxt.includes('lan')) {
                    window.CURRENT_NURSE_ID = 'lan';
                    return 'lan';
                }
                if (ntxt.includes('mai')) {
                    window.CURRENT_NURSE_ID = 'mai';
                    return 'mai';
                }
                if (ntxt.includes('quân') || ntxt.includes('quan')) {
                    window.CURRENT_NURSE_ID = 'quan';
                    return 'quan';
                }
                if (ntxt.includes('hà') || ntxt.includes('ha')) {
                    window.CURRENT_NURSE_ID = 'ha';
                    return 'ha';
                }
                if (ntxt.includes('thảo') || ntxt.includes('thao')) {
                    window.CURRENT_NURSE_ID = 'thao';
                    return 'thao';
                }
                if (ntxt.includes('bảo') || ntxt.includes('bao')) {
                    window.CURRENT_NURSE_ID = 'bao';
                    return 'bao';
                }
            }
        }

        // 3. sessionStorage (Doc lap tuyet doi giua tung Tab trinh duyet)
        if (typeof sessionStorage !== 'undefined') {
            const sessId = sessionStorage.getItem('bbcare_nurse_id');
            if (sessId && sessId.trim()) {
                const cleanSess = sessId.trim().toLowerCase();
                window.CURRENT_NURSE_ID = cleanSess;
                return cleanSess;
            }
        }

        // 4. Fallback an toan mac dinh
        return 'hong';
    } catch(e) {}
    return 'hong';
}

function getActiveNurseName() {
    const id = getActiveNurseId();
    if (id && NURSE_INFO_MAP[id] && NURSE_INFO_MAP[id].name) {
        return NURSE_INFO_MAP[id].name;
    }
    const map = {
        'minh': 'ĐD. Nguyễn Văn Minh',
        'hong': 'ĐD. Nguyễn Thị Ánh Hồng',
        'lan': 'ĐD. Trần Thị Lan',
        'mai': 'ĐD. Trần Thị Mai',
        'ha': 'ĐD. Phạm Thanh Hà',
        'quan': 'BS. Lê Hoàng Quân',
        'thao': 'ĐD. Hoàng Thu Thảo',
        'bao': 'ĐD. Đặng Quốc Bảo'
    };
    return map[id] || 'ĐD. Nguyễn Thị Ánh Hồng';
}

function isMatchCurrentNurse(a) {
    if (!a) return false;
    const curId = getActiveNurseId();
    const curName = getActiveNurseName();
    const nId = String((a.nurse && a.nurse.id) ? a.nurse.id : (a.nurseId || a.nurseKey || '')).toLowerCase();
    const nName = String((a.nurse && a.nurse.fullName) ? a.nurse.fullName : (a.nurseName || ''));
    if (Array.isArray(a.scheduleDays) && a.scheduleDays.length > 0) {
        if (a.scheduleDays.some(d => d && String(d.nurseId || '').toLowerCase() === curId)) return true;
    }
    if (a.scheduleDaysJson && typeof a.scheduleDaysJson === 'string') {
        try {
            const days = JSON.parse(a.scheduleDaysJson);
            if (Array.isArray(days) && days.length > 0) {
                if (days.some(d => d && String(d.nurseId || '').toLowerCase() === curId)) return true;
            }
        } catch(e) {}
    }
    if (nId && nId === curId) return true;
    if (curId === 'hong' && (nId === 'hong' || nName.includes('Hồng'))) return true;
    if (curName && nName && nId !== 'auto' && nId !== 'none' && (nName.includes(curName) || curName.includes(nName))) return true;
    return false;
}

function isAptCancelledOrRefunded(apt, sd) {
    if (!apt) return true;
    const st = String(apt.status || '').trim().toLowerCase();
    if (st === 'cancelled' || st === 'da_huy' || st === 'refunded' || st === 'rejected' || st === 'cancel') return true;

    // Kiểm tra xem gói có còn các buổi hoạt động không
    let sDays = apt.scheduleDays;
    if (!sDays && apt.scheduleDaysJson) {
        try { sDays = JSON.parse(apt.scheduleDaysJson); } catch(_) {}
    }
    const hasActiveDays = Array.isArray(sDays) && sDays.some(d => {
        const dst = String(d.status || '').trim().toLowerCase();
        return dst !== 'cancelled' && dst !== 'da_huy' && dst !== 'cancel' && dst !== 'compensated';
    });

    if (apt.refundStatus === 'PENDING' || apt.refundStatus === 'REFUNDED') {
        if (!hasActiveDays) return true;
    }

    if (sd) {
        const sdt = String(sd.status || '').trim().toLowerCase();
        if (sdt === 'cancelled' || sdt === 'da_huy' || sdt === 'refunded' || sdt === 'cancel') return true;
        if (sd.refundStatus === 'PENDING' || sd.refundStatus === 'REFUNDED') return true;
    }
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

const NURSE_FULL_PROFILES_MAP = {
    'minh': {
        name: 'ĐD. Nguyễn Văn Minh',
        email: 'minh@bbcare.vn',
        code: 'DD-0824',
        phone: '0905 111 222',
        avatar: '/images/nurses/nurse_minh.jpg',
        spec: 'Chuyên Khoa Ngoại & Chăm Sóc Vết Thương Mổ',
        address: 'Số 12 đường Trần Cao Vân, P. Tam Thuận, Q. Thanh Khê, Đà Nẵng',
        district: 'Hải Châu & Thanh Khê',
        expYears: 10,
        skills: 'Chuyên sâu điều trị vết loét tì đè, thay băng vô trùng vết mổ khó, kỹ thuật truyền dịch an toàn, chăm sóc người cao tuổi tai biến liệt nửa người và đặt ống sonde dạ dày chuẩn y khoa.'
    },
    'hong': {
        name: 'ĐD. Nguyễn Thị Ánh Hồng',
        email: 'anhhong.nurse@bbcare.vn',
        code: 'DD-0808',
        phone: '0905 678 899',
        avatar: '/images/nurses/nurse_hong.jpg',
        spec: 'Hồi Sức Cấp Cứu & Chăm Sóc Người Cao Tuổi',
        address: 'Số 154 Nguyễn Lương Bằng, P. Hòa Khánh Bắc, Q. Liên Chiểu, TP. Đà Nẵng',
        district: 'Liên Chiểu & Hải Châu',
        expYears: 8,
        skills: 'Chăm sóc vết mổ khó, vận hành oxy/máy thở, truyền dịch y khoa, phục hồi sau tai biến, đo sinh hiệu chuyên sâu.'
    },
    'mai': {
        name: 'ĐD. Trần Thị Mai',
        email: 'mai@bbcare.vn',
        code: 'DD-0828',
        phone: '0905 222 333',
        avatar: '/images/nurses/nurse_mai.jpg',
        spec: 'Chuyên Khoa Ngoại & Chăm Sóc Vết Thương Mổ',
        address: '28 Bạch Đằng, P. Thạch Thang, Q. Hải Châu, Đà Nẵng',
        district: 'Hải Châu & Cẩm Lệ',
        expYears: 8,
        skills: 'Thay băng vô trùng vết mổ khó, rửa vết thương loét, tiêm truyền tĩnh mạch an toàn, chăm sóc người bệnh sau đại phẫu thuật.'
    },
    'lan': {
        name: 'ĐD. Trần Thị Lan',
        email: 'lan@bbcare.vn',
        code: 'DD-0825',
        phone: '0905 333 444',
        avatar: '/images/nurses/nurse_lan.jpg',
        spec: 'Nhi Khoa & Chăm Sóc Ống Sonde Dạ Dày',
        address: '45 Nguyễn Văn Linh, P. Nam Dương, Q. Hải Châu, Đà Nẵng',
        district: 'Hải Châu & Thanh Khê',
        expYears: 8,
        skills: 'Cho ăn qua ống Sonde dạ dày chuẩn kỹ thuật, truyền dịch tĩnh mạch an toàn, chăm sóc bé sốt cao co giật và mẹ sau sinh.'
    },
    'quan': {
        name: 'BS. Lê Hoàng Quân',
        email: 'quan@bbcare.vn',
        code: 'BS-0412',
        phone: '0905 444 555',
        avatar: '/images/nurses/nurse_quan.jpg',
        spec: 'Phục Hồi Chức Năng & Vật Lý Trị Liệu Tai Biến',
        address: '88 Võ Văn Kiệt, P. An Hải Đông, Q. Sơn Trà, Đà Nẵng',
        district: 'Sơn Trà & Ngũ Hành Sơn',
        expYears: 15,
        skills: 'Vật lý trị liệu phục hồi chức năng sau tai biến, tập đi sau mổ khớp háng/khớp gối, bấm huyệt thông kinh lạc, phục hồi teo cơ cứng khớp.'
    },
    'ha': {
        name: 'ĐD. Phạm Thanh Hà',
        email: 'ha@bbcare.vn',
        code: 'DD-0915',
        phone: '0905 555 666',
        avatar: '/images/nurses/nurse_ha.jpg',
        spec: 'Hồi Sức Cấp Cứu & Trực Đêm Theo Dõi Sinh Hiệu',
        address: '120 Tôn Đức Thắng, P. Hòa Khánh Nam, Q. Liên Chiểu, Đà Nẵng',
        district: 'Liên Chiểu & Cẩm Lệ',
        expYears: 7,
        skills: 'Vận hành bình oxy, máy tạo oxy gia đình, máy thở BiPAP, theo dõi monitor sinh hiệu liên tục và chăm sóc hồi sức tích cực.'
    },
    'thao': {
        name: 'ĐD. Hoàng Thu Thảo',
        email: 'thao@bbcare.vn',
        code: 'DD-0733',
        phone: '0905 666 777',
        avatar: '/images/nurses/nurse_thao.jpg',
        spec: 'Chăm Sóc Toàn Diện Người Cao Tuổi & Hộ Lý Y Tế',
        address: '36 Lê Văn Hiến, P. Khuê Mỹ, Q. Ngũ Hành Sơn, Đà Nẵng',
        district: 'Ngũ Hành Sơn & Sơn Trà',
        expYears: 6,
        skills: 'Chăm sóc người già suy nhược tại giường, vệ sinh tắm gội chống loét tì đè, xoa bóp cơ khớp, kiểm soát đường huyết và dinh dưỡng.'
    },
    'bao': {
        name: 'ĐD. Đặng Quốc Bảo',
        email: 'bao@bbcare.vn',
        code: 'DD-0654',
        phone: '0905 777 888',
        avatar: '/images/nurses/nurse_bao.jpg',
        spec: 'Điều Dưỡng Cấp Cứu Ban Đêm & Kỹ Thuật Sonde',
        address: '18 Cách Mạng Tháng 8, P. Khuê Trung, Q. Cẩm Lệ, Đà Nẵng',
        district: 'Cẩm Lệ & Hải Châu',
        expYears: 9,
        skills: 'Đặt sonde tiểu, sonde dạ dày vô trùng, xử lý hạ sốt co giật ở trẻ em, truyền dịch y khoa theo y lệnh và xử lý tai biến nhẹ.'
    }
};

async function updateNurseSidebarProfile() {
    const id = getActiveNurseId();
    let base = NURSE_FULL_PROFILES_MAP[id];
    if (!base) {
        base = {
            name: 'ĐD. ' + id.charAt(0).toUpperCase() + id.slice(1),
            email: id + '@bbcare.vn',
            code: 'DD-' + Math.floor(1000 + Math.random() * 9000),
            phone: '',
            avatar: '/images/nurses/nurse_hong.jpg',
            spec: 'Chuyên khoa điều dưỡng tại nhà',
            address: 'Đà Nẵng',
            district: 'Toàn thành phố Đà Nẵng',
            expYears: 3,
            skills: 'Chăm sóc y tế tại nhà, theo dõi sinh hiệu'
        };
    }
    let info = { ...base };

    // 1. Đọc từ SQL Server backend qua API (nếu có dữ liệu mới)
    try {
        const res = await fetch('/api/nurses/' + encodeURIComponent(id));
        if (res.ok) {
            const n = await res.json();
            if (n && (n.id || n.fullName)) {
                if (n.fullName) info.name = n.fullName;
                if (n.email) info.email = n.email;
                if (n.code) info.code = n.code;
                if (n.phone) info.phone = n.phone;
                if (n.specialty) info.spec = n.specialty;
                if (n.district) info.district = n.district;
                if (n.avatar && !n.avatar.includes('1579684385127-1ef15d508118') && n.avatar.startsWith('/uploads/')) {
                    info.avatar = n.avatar;
                }
            }
        }
    } catch (e) {}

    // 2. Ưu tiên cao nhất: Hồ sơ & Ảnh đại diện đã được Điều dưỡng cập nhật / tải lên
    try {
        const rawCustom = localStorage.getItem('bbcare_nurse_custom_profiles');
        if (rawCustom) {
            const customMap = JSON.parse(rawCustom);
            if (customMap && customMap[id]) {
                info = { ...info, ...customMap[id] };
            }
        }
    } catch (e) {}

    if (NURSE_INFO_MAP[id]) {
        NURSE_INFO_MAP[id].name = info.name;
        NURSE_INFO_MAP[id].email = info.email;
        NURSE_INFO_MAP[id].avatar = info.avatar;
        NURSE_INFO_MAP[id].code = info.code;
    }

    const name = info.name;
    const elName = document.getElementById('nurseSidebarName') || document.querySelector('.sidebar-user-card h4');
    if (elName) {
        elName.textContent = name;
        elName.style.color = '#ffffff';
    }

    const elSub = document.getElementById('nurseSidebarSub') || document.querySelector('.sidebar-user-card p');
    if (elSub) {
        elSub.textContent = `${info.email} • MÃ: ${info.code}`;
        elSub.style.color = '#38bdf8';
    }

    const elImg = document.querySelector('.sidebar-user-card img') || document.getElementById('nurseSidebarImg');
    if (elImg) {
        elImg.src = info.avatar || ('/images/nurses/nurse_' + id + '.jpg');
        elImg.alt = name;
        elImg.onerror = function() {
            this.onerror = null;
            this.src = '/images/nurses/nurse_' + id + '.jpg';
        };
    }

    // 3. Đồng bộ 100% vào Tab Hồ sơ điều dưỡng (#tab-profile)
    try {
        const setInputVal = (elId, val) => {
            const el = document.getElementById(elId);
            if (el && val !== undefined && val !== null) el.value = val;
        };
        const profImg = document.getElementById('nurseProfileAvatarPreview');
        if (profImg) {
            profImg.src = info.avatar || ('/images/nurses/nurse_' + id + '.jpg');
            profImg.onerror = function() {
                this.onerror = null;
                this.src = '/images/nurses/nurse_' + id + '.jpg';
            };
        }
        const profHeaderName = document.getElementById('nurseProfileHeaderName');
        if (profHeaderName) profHeaderName.textContent = name;
        const profHeaderBadge = document.getElementById('nurseProfileHeaderBadge');
        if (profHeaderBadge) profHeaderBadge.textContent = `Mã: ${info.code}`;

        setInputVal('nurseProfileAvatarUrl', info.avatar || '');
        setInputVal('nurseProfName', name);
        setInputVal('nurseProfCode', info.code);
        setInputVal('nurseProfPhone', info.phone);
        setInputVal('nurseProfEmail', info.email);
        setInputVal('nurseProfSpec', info.spec);
        setInputVal('nurseProfAddress', info.address);
        setInputVal('nurseProfDistrict', info.district);
        setInputVal('nurseProfExp', info.expYears);
        setInputVal('nurseProfSkills', info.skills);
    } catch (e) {}
}

async function handleNurseAvatarUploadChange(fileInput) {
    if (!fileInput || !fileInput.files || !fileInput.files[0]) return;
    const file = fileInput.files[0];
    const statusEl = document.getElementById('nurseAvatarUploadStatus');
    if (statusEl) {
        statusEl.style.color = '#0284c7';
        statusEl.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Đang tải ảnh lên...';
    }

    let uploadedUrl = '';
    try {
        const formData = new FormData();
        formData.append('file', file);
        const res = await fetch('/api/products/upload', {
            method: 'POST',
            body: formData
        });
        if (res.ok) {
            const data = await res.json();
            if (data && data.imageUrl) {
                uploadedUrl = data.imageUrl;
            }
        }
    } catch (e) {}

    if (!uploadedUrl) {
        uploadedUrl = await new Promise((resolve) => {
            const reader = new FileReader();
            reader.onload = (ev) => resolve(ev.target.result || '');
            reader.onerror = () => resolve('');
            reader.readAsDataURL(file);
        });
    }

    if (uploadedUrl) {
        const preview = document.getElementById('nurseProfileAvatarPreview');
        if (preview) preview.src = uploadedUrl;
        const urlInp = document.getElementById('nurseProfileAvatarUrl');
        if (urlInp) urlInp.value = uploadedUrl;

        const sidebarImg = document.querySelector('.sidebar-user-card img') || document.getElementById('nurseSidebarImg');
        if (sidebarImg) sidebarImg.src = uploadedUrl;

        // Tự động lưu ngay ảnh đại diện vào hồ sơ của điều dưỡng hiện tại
        const id = getActiveNurseId();
        try {
            const raw = localStorage.getItem('bbcare_nurse_custom_profiles');
            const customMap = raw ? JSON.parse(raw) : {};
            let base = NURSE_FULL_PROFILES_MAP[id];
    if (!base) {
        base = {
            name: 'ĐD. ' + id.charAt(0).toUpperCase() + id.slice(1),
            email: id + '@bbcare.vn',
            code: 'DD-' + Math.floor(1000 + Math.random() * 9000),
            phone: '',
            avatar: '/images/nurses/nurse_hong.jpg',
            spec: 'Chuyên khoa điều dưỡng tại nhà',
            address: 'Đà Nẵng',
            district: 'Toàn thành phố Đà Nẵng',
            expYears: 3,
            skills: 'Chăm sóc y tế tại nhà, theo dõi sinh hiệu'
        };
    }
            customMap[id] = {
                ...(customMap[id] || base),
                avatar: uploadedUrl,
                updatedAt: Date.now()
            };
            localStorage.setItem('bbcare_nurse_custom_profiles', JSON.stringify(customMap));
            localStorage.setItem('bbcare_nurse_profile_sync_trigger', String(Date.now()));
        } catch (e) {}

        try {
            await fetch('/api/nurses/' + encodeURIComponent(id) + '/update-profile', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ avatar: uploadedUrl })
            });
        } catch (e) {}

        if (statusEl) {
            statusEl.style.color = '#15803d';
            statusEl.innerHTML = '<i class="fa-solid fa-circle-check"></i> Đã tải & đồng bộ ảnh đại diện!';
        }
        if (typeof showToast === 'function') {
            showToast('Đã cập nhật & đồng bộ ảnh đại diện thành công!', 'success');
        }
    }
}
window.handleNurseAvatarUploadChange = handleNurseAvatarUploadChange;

async function handleProfileUpdate(event) {
    if (event && typeof event.preventDefault === 'function') event.preventDefault();
    const id = getActiveNurseId();
    let base = NURSE_FULL_PROFILES_MAP[id];
    if (!base) {
        base = {
            name: 'ĐD. ' + id.charAt(0).toUpperCase() + id.slice(1),
            email: id + '@bbcare.vn',
            code: 'DD-' + Math.floor(1000 + Math.random() * 9000),
            phone: '',
            avatar: '/images/nurses/nurse_hong.jpg',
            spec: 'Chuyên khoa điều dưỡng tại nhà',
            address: 'Đà Nẵng',
            district: 'Toàn thành phố Đà Nẵng',
            expYears: 3,
            skills: 'Chăm sóc y tế tại nhà, theo dõi sinh hiệu'
        };
    }

    const getVal = (elId, fallback) => {
        const el = document.getElementById(elId);
        return (el && el.value && el.value.trim()) ? el.value.trim() : fallback;
    };

    let rawName = getVal('nurseProfName', base.name);
    if (!rawName.startsWith('ĐD.') && !rawName.startsWith('BS.')) {
        rawName = (id === 'quan' ? 'BS. ' : 'ĐD. ') + rawName;
    }

    const updatedProfile = {
        name: rawName,
        code: getVal('nurseProfCode', base.code),
        phone: getVal('nurseProfPhone', base.phone),
        email: getVal('nurseProfEmail', base.email),
        spec: getVal('nurseProfSpec', base.spec),
        address: getVal('nurseProfAddress', base.address),
        district: getVal('nurseProfDistrict', base.district),
        expYears: parseInt(getVal('nurseProfExp', base.expYears), 10) || base.expYears,
        skills: getVal('nurseProfSkills', base.skills),
        avatar: getVal('nurseProfileAvatarUrl', base.avatar),
        profileCompleted: true, // ĐIỀU DƯỠNG ĐÃ HOÀN TẤT HỒ SƠ -> HIỂN THỊ SANG KHÁCH HÀNG
        updatedAt: Date.now()
    };

    try {
        const raw = localStorage.getItem('bbcare_nurse_custom_profiles');
        const customMap = raw ? JSON.parse(raw) : {};
        customMap[id] = updatedProfile;
        localStorage.setItem('bbcare_nurse_custom_profiles', JSON.stringify(customMap));
        localStorage.setItem('bbcare_nurse_profile_sync_trigger', String(Date.now()));
    } catch (e) {}

    try {
        await fetch('/api/nurses/' + encodeURIComponent(id) + '/update-profile', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                fullName: updatedProfile.name,
                phone: updatedProfile.phone,
                email: updatedProfile.email,
                specialty: updatedProfile.spec,
                district: updatedProfile.district,
                avatar: updatedProfile.avatar
            })
        });
    } catch (e) {}

    await updateNurseSidebarProfile();
    if (typeof showToast === 'function') {
        showToast('✅ Đã lưu & đồng bộ hồ sơ + ảnh đại diện của ' + updatedProfile.name + ' trên toàn hệ thống!', 'success');
    } else {
        alert('Đã lưu & đồng bộ hồ sơ + ảnh đại diện thành công!');
    }
}
window.handleProfileUpdate = handleProfileUpdate;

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

        // Parse changeShiftRequestJson từ SQL Server (Giữ vững request pending kể cả khi DB chưa kịp sync)
        const normCodeC = s => (s || '').replace(/\s*\(Buổi.*?\)/i, '').replace(/#/g,'').replace(/^bk-/i, '').trim().toLowerCase();
        let localDbList = null;
        try {
            const raw = localStorage.getItem('bbcare_appointments_db');
            if (raw) localDbList = JSON.parse(raw);
        } catch(e) {}

        apiList.forEach(apt => {
            if (apt.changeShiftRequestJson) {
                try {
                    apt.changeShiftRequest = JSON.parse(apt.changeShiftRequestJson);
                } catch(e) {
                    apt.changeShiftRequest = null;
                }
            } else {
                apt.changeShiftRequest = null;
            }

            if (!apt.changeShiftRequest && apt.scheduleDaysJson) {
                try {
                    const parsedDays = JSON.parse(apt.scheduleDaysJson);
                    if (Array.isArray(parsedDays)) {
                        const dReq = parsedDays.find(d => d.changeShiftRequest && d.changeShiftRequest.status === 'PENDING_NURSE');
                        if (dReq) apt.changeShiftRequest = dReq.changeShiftRequest;
                    }
                } catch(e) {}
            }

            // Nếu Backend SQL Server chưa kịp trả về (do async POST in-flight), bảo toàn request PENDING_NURSE từ local
            if (!apt.changeShiftRequest && Array.isArray(localDbList)) {
                const lMatch = localDbList.find(x => normCodeC(x.code || x.id) === normCodeC(apt.code || apt.id));
                if (lMatch && lMatch.changeShiftRequest && lMatch.changeShiftRequest.status === 'PENDING_NURSE') {
                    apt.changeShiftRequest = lMatch.changeShiftRequest;
                }
            }
        });

        // Dọn dẹp đồng bộ localStorage bbcare_appointments_db theo đúng Backend SQL Server
        if (Array.isArray(localDbList)) {
            let changed = false;
            localDbList.forEach(item => {
                const match = apiList.find(a => normCodeC(a.code || a.id) === normCodeC(item.code || item.id));
                if (match) {
                    if (match.changeShiftRequest) {
                        item.changeShiftRequest = match.changeShiftRequest;
                    } else if (item.changeShiftRequest && item.changeShiftRequest.status === 'PENDING_NURSE') {
                        match.changeShiftRequest = item.changeShiftRequest;
                    } else if (item.changeShiftRequest && item.changeShiftRequest.status !== 'PENDING_NURSE') {
                        delete item.changeShiftRequest;
                        item.changeShiftRequestJson = null;
                        changed = true;
                    }
                }
            });
            if (changed) {
                try {
                    localStorage.setItem('bbcare_appointments_db', JSON.stringify(localDbList));
                } catch(e) {}
            }
        }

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

            if (scheduleDays.length > 0) {
                const curNurseId = getActiveNurseId();
                // Tách từng buổi vào từng ngày (chỉ nạp những buổi đã chính thức gán cho y tá đang đăng nhập)
                scheduleDays.forEach((sd, idx) => {
                    const sdNurse = String(sd.nurseId || '').trim().toLowerCase();
                    if (sdNurse && sdNurse !== 'auto' && sdNurse !== 'none' && sdNurse !== curNurseId) {
                        return;
                    }
                    const sDate = sd.date;
                    if (!sDate) return;
                    const sSlot = resolveExactShiftDisplay(sd.slot || apt.timeSlot, apt, sd);
                    const shiftCode = `${rawCode} (Buổi ${idx+1}/${scheduleDays.length})`;
                    
                    const isPassed = typeof isShiftDateTimePassed === 'function' 
                        ? isShiftDateTimePassed(sDate, sSlot) 
                        : (sDate < TODAY_NURSE_DATE);

                    let shiftStatus = 'active';
                    let shiftStatusText = 'Đang thực hiện ca trực';

                    const isCancelled = isAptCancelledOrRefunded(apt, sd);
                    if (isCancelled) {
                        return; // Ca/buổi đã hủy -> Hoàn toàn giải phóng lịch của Y tá ngày này!
                    }

                    // XÁC ĐỊNH CHUẨN XÁC THEO THỜI GIAN: TƯƠNG LAI -> SẮP TRỰC, QUÁ KHỨ -> ĐÃ KẾT THÚC, HÔM NAY -> ĐANG/SẮP/ĐÃ
                    if (sDate > TODAY_NURSE_DATE) {
                        shiftStatus = 'upcoming';
                        shiftStatusText = 'Ca sắp tới (Chưa diễn ra)';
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

                    // Lưu ca trực theo ngày kèm thông tin đề xuất đổi lịch (nếu có từ Backend)
                    let foundReq = (apt.changeShiftRequest && apt.changeShiftRequest.status === 'PENDING_NURSE') 
                        ? apt.changeShiftRequest 
                        : (sd.changeShiftRequest && sd.changeShiftRequest.status === 'PENDING_NURSE' ? sd.changeShiftRequest : null);

                    if (!NURSE_SHIFTS_DATA[sDate] || shiftStatus === 'active' || foundReq) {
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
                            note: fixVietnameseEncoding(apt.nurseNotes || (getActiveNurseName() + ' trực ca chăm sóc')),
                            reason: (function() {
                                let r = fixVietnameseEncoding(apt.reason || apt.notes || apt.medicalHistory || '');
                                if (r.includes('BÁO BẬN') || r.includes('ĐỔI Y TÁ') || r.includes('CẦN STAFF') || r.includes('HUY_') || r.includes('CANCEL_')) return '';
                                return r;
                            })(),
                            review: (function() {
                                if (apt.review || apt.reviewText) return fixVietnameseEncoding(apt.review || apt.reviewText);
                                try {
                                    const rawDb = localStorage.getItem('bbcare_appointments_db');
                                    if (rawDb) {
                                        const listDb = JSON.parse(rawDb);
                                        const normC = s => (s || '').replace(/\s*\(Buổi.*?\)/i, '').replace(/#/g,'').trim().toLowerCase();
                                        const f = listDb.find(x => normC(x.code || x.id) === normC(rawCode));
                                        if (f && (f.review || f.reviewText)) return fixVietnameseEncoding(f.review || f.reviewText);
                                    }
                                } catch(_) {}
                                return '';
                            })(),
                            rating: (function() {
                                if (apt.rating !== null && apt.rating !== undefined) return Number(apt.rating);
                                try {
                                    const rawDb = localStorage.getItem('bbcare_appointments_db');
                                    if (rawDb) {
                                        const listDb = JSON.parse(rawDb);
                                        const normC = s => (s || '').replace(/\s*\(Buổi.*?\)/i, '').replace(/#/g,'').trim().toLowerCase();
                                        const f = listDb.find(x => normC(x.code || x.id) === normC(rawCode));
                                        if (f && f.rating !== undefined && f.rating !== null) return Number(f.rating);
                                    }
                                } catch(_) {}
                                return null;
                            })(),
                            date: sDate,
                            changeShiftRequest: foundReq
                        };
                    }
                });
            } else {
                // Ca đơn 1 ngày (hoặc gói chỉ còn 1 buổi duy nhất)
                const sDate = (scheduleDays && scheduleDays[0] && scheduleDays[0].date) ? scheduleDays[0].date : (apt.appointmentDate || TODAY_NURSE_DATE);
                const sSlot = (scheduleDays && scheduleDays[0] && scheduleDays[0].slot) ? scheduleDays[0].slot : resolveExactShiftDisplay(apt.timeSlot, apt);
                
                const isPassed = typeof isShiftDateTimePassed === 'function' 
                    ? isShiftDateTimePassed(sDate, sSlot) 
                    : (sDate < TODAY_NURSE_DATE);

                let shiftStatus = 'active';
                let shiftStatusText = 'Đang thực hiện ca trực';

                const isCancelled = isAptCancelledOrRefunded(apt, scheduleDays ? scheduleDays[0] : null);
                if (isCancelled) {
                    return; // Ca đơn đã hủy -> Hoàn toàn giải phóng lịch của Y tá ngày này!
                }

                // XÁC ĐỊNH CHUẨN XÁC THEO THỜI GIAN: TƯƠNG LAI -> SẮP TRỰC, QUÁ KHỨ -> ĐÃ KẾT THÚC, HÔM NAY -> ĐANG/SẮP/ĐÃ
                if (sDate > TODAY_NURSE_DATE) {
                    shiftStatus = 'upcoming';
                    shiftStatusText = 'Ca sắp tới (Chưa diễn ra)';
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

                let foundReq = apt.changeShiftRequest;
                if (!foundReq && !apt.id) {
                    try {
                        const raw = localStorage.getItem('bbcare_appointments_db');
                        if (raw) {
                            const list = JSON.parse(raw);
                            const normC = s => (s || '').replace(/\s*\(Buổi.*?\)/i, '').replace(/#/g,'').trim().toLowerCase();
                            const f = list.find(x => normC(x.code || x.id) === normC(rawCode));
                            if (f && f.changeShiftRequest) foundReq = f.changeShiftRequest;
                        }
                    } catch(e) {}
                }

                if (!NURSE_SHIFTS_DATA[sDate] || shiftStatus === 'active' || foundReq) {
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
                        note: fixVietnameseEncoding(apt.nurseNotes || (getActiveNurseName() + ' trực ca chăm sóc')),
                        reason: (function() {
                            let r = fixVietnameseEncoding(apt.reason || apt.notes || apt.medicalHistory || '');
                            if (r.includes('BÁO BẬN') || r.includes('ĐỔI Y TÁ') || r.includes('CẦN STAFF') || r.includes('HUY_') || r.includes('CANCEL_')) return '';
                            return r;
                        })(),
                        review: (function() {
                            if (apt.review || apt.reviewText) return fixVietnameseEncoding(apt.review || apt.reviewText);
                            try {
                                const rawDb = localStorage.getItem('bbcare_appointments_db');
                                if (rawDb) {
                                    const listDb = JSON.parse(rawDb);
                                    const normC = s => (s || '').replace(/\s*\(Buổi.*?\)/i, '').replace(/#/g,'').trim().toLowerCase();
                                    const f = listDb.find(x => normC(x.code || x.id) === normC(rawCode));
                                    if (f && (f.review || f.reviewText)) return fixVietnameseEncoding(f.review || f.reviewText);
                                }
                            } catch(_) {}
                            return '';
                        })(),
                        rating: (function() {
                            if (apt.rating !== null && apt.rating !== undefined) return Number(apt.rating);
                            try {
                                const rawDb = localStorage.getItem('bbcare_appointments_db');
                                if (rawDb) {
                                    const listDb = JSON.parse(rawDb);
                                    const normC = s => (s || '').replace(/\s*\(Buổi.*?\)/i, '').replace(/#/g,'').trim().toLowerCase();
                                    const f = listDb.find(x => normC(x.code || x.id) === normC(rawCode));
                                    if (f && f.rating !== undefined && f.rating !== null) return Number(f.rating);
                                }
                            } catch(_) {}
                            return null;
                        })(),
                        date: sDate,
                        changeShiftRequest: foundReq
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
        if (typeof updateNursePatientsFromAppointments === 'function') {
            updateNursePatientsFromAppointments();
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
        autoCompletionNotice = '';
    } else {
        statusPillHtml = `
            <div id="status-badge-current" class="shift-status-pill" style="background: #ecfdf5; border: 1.5px solid #6ee7b7; color: #047857; padding: 6px 14px; border-radius: 20px; font-weight: 800; display: inline-flex; align-items: center; gap: 6px;">
                <span class="pulse-dot"></span>
                <span>Đang trong khung giờ ca trực</span>
            </div>
        `;
        autoCompletionNotice = '';
    }

    const cleanCode = '#' + (shift.code || 'BK-CA').replace(/#/g, '');
    let rawContact = shift.contactPerson || 'Gia đình bệnh nhân';
    const curNurseName = typeof getActiveNurseName === 'function' ? getActiveNurseName() : '';
    if (curNurseName && (rawContact.toLowerCase().includes(curNurseName.toLowerCase()) || rawContact.includes('Ánh Hồng') || rawContact.includes('DD.') || rawContact.includes('ĐD.'))) {
        rawContact = shift.patient || 'Khách hàng';
    }
    const cleanContact = rawContact.replace(/^ĐD\.?\s*/i, '').trim();
    const isShiftFullyFinished = (dateStr < TODAY_NURSE_DATE) || 
                                 (dateStr === TODAY_NURSE_DATE && (shift.status === 'completed' || isShiftDateTimePassed(dateStr, shift.time)));

    const yesterdayStr = typeof getYesterdayNurseDate === 'function' ? getYesterdayNurseDate() : TODAY_NURSE_DATE;
    const isPastMoreThanOneDay = (dateStr < yesterdayStr);

    if (isPastMoreThanOneDay) {
        container.innerHTML = `
            <div class="active-shift-hero-card modern-active-card" style="border: 1.5px solid #e2e8f0; background: #ffffff;">
                <div style="display: flex; justify-content: space-between; align-items: flex-start; flex-wrap: wrap; gap: 8px; margin-bottom: 14px;">
                    <div>
                        <div style="display: flex; align-items: center; gap: 8px;">
                            <span class="shift-code-tag">${cleanCode}</span>
                            <h3 style="margin: 0; font-size: 16px; font-weight: 800; color: #0f172a;">${shift.patient}</h3>
                        </div>
                        <div style="font-size: 12.5px; color: #64748b; margin-top: 4px;">
                            <i class="fa-regular fa-calendar" style="color: #0284c7;"></i> Ngày trực: <strong>${shift.date}</strong> • <i class="fa-regular fa-clock" style="color: #0284c7;"></i> Khung giờ: <strong>${shift.time}</strong>
                        </div>
                    </div>
                    <div style="display: flex; align-items: center; gap: 8px;">
                        <span style="background: #ecfdf5; border: 1.5px solid #a7f3d0; color: #047857; padding: 5px 12px; border-radius: 20px; font-weight: 800; font-size: 11.5px; display: inline-flex; align-items: center; gap: 4px;">
                            <i class="fa-solid fa-circle-check" style="color: #10b981;"></i> ĐÃ KẾT THÚC (> 1 ngày)
                        </span>
                        <button type="button" title="Xóa ca này khỏi lịch sử" onclick="deleteNurseShift('${cleanCode}', ${shift.rawId || 'null'})" style="background: #fee2e2; color: #ef4444; border: 1px solid #fca5a5; border-radius: 50%; width: 28px; height: 28px; display: flex; align-items: center; justify-content: center; cursor: pointer; font-size: 13px; transition: all .15s ease;">
                            <i class="fa-solid fa-xmark"></i>
                        </button>
                    </div>
                </div>

                <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 12px 16px; font-size: 13px; color: #334155; margin-bottom: 14px;">
                    <div><i class="fa-solid fa-location-dot" style="color: #ef4444; margin-right: 4px;"></i> <strong>Địa chỉ:</strong> ${shift.address}</div>
                    <div style="margin-top: 4px;"><i class="fa-solid fa-user" style="color: #0284c7; margin-right: 4px;"></i> <strong>Người đặt ca:</strong> ${cleanContact} • SĐT: ${shift.phone}</div>
                    <div style="margin-top: 4px;"><i class="fa-solid fa-notes-medical" style="color: #10b981; margin-right: 4px;"></i> <strong>Dịch vụ:</strong> ${shift.frequency || 'Chăm sóc y tế tại nhà'}</div>
                </div>

                <div class="user-review-card-box">
                    <div class="user-review-header">
                        <span style="font-size: 13.5px; font-weight: 800; color: #1e293b; display: flex; align-items: center; gap: 6px;">
                            <i class="fa-solid fa-star" style="color: #f59e0b;"></i> Đánh Giá Từ Gia Đình & Bệnh Nhân
                        </span>
                        ${(shift.rating !== null && shift.rating !== undefined) ? `
                            <span class="user-review-rating-stars">
                                ${Number(shift.rating).toFixed(1)} <i class="fa-solid fa-star" style="font-size: 10px;"></i> (${Number(shift.rating) >= 5 ? 'Rất hài lòng' : (Number(shift.rating) >= 4 ? 'Hài lòng' : (Number(shift.rating) >= 3 ? 'Bình thường' : 'Chưa hài lòng'))})
                            </span>
                        ` : `
                            <span style="font-size:11.5px; font-weight:700; color:#64748b; background:#f1f5f9; padding:2px 8px; border-radius:6px;">Chờ đánh giá</span>
                        `}
                    </div>
                    <div class="user-review-quote">
                        ${shift.review ? `"${escapeHtml(shift.review)}"` : '<span style="color:#94a3b8; font-style:italic;">Gia đình chưa để lại lời nhận xét chi tiết.</span>'}
                    </div>
                    <div class="user-review-meta">
                        <span><i class="fa-solid fa-user-check" style="color: #16a34a; margin-right: 4px;"></i>Người đánh giá: <strong>${cleanContact}</strong></span>
                        <span><i class="fa-regular fa-clock" style="margin-right: 4px;"></i>${shift.date} • ${shift.review ? 'Đã đồng bộ sang hồ sơ' : 'Đã kết thúc ca trực'}</span>
                    </div>
                </div>
            </div>
        `;
        return;
    }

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
                            ${(shift.reason && shift.reason !== 'Chăm sóc sức khỏe tại nhà') ? `
                                <span style="background:#fffbeb; color:#92400e; border:1px solid #fde68a; padding:2px 8px; border-radius:6px; font-weight:700; font-size:11.5px; display:inline-flex; align-items:center; gap:4px;">
                                    <i class="fa-solid fa-circle-exclamation" style="color:#d97706;"></i> Lưu ý: ${shift.reason}
                                </span>
                            ` : ''}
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
                <div class="modern-info-item" style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;">
                    <div>
                        <span class="modern-info-lbl"><i class="fa-solid fa-phone" style="color: #10b981;"></i> Người đặt ca:</span>
                        <span class="modern-info-val"><strong>${cleanContact}</strong> • SĐT: <a href="tel:${shift.phone}" style="color:#0284c7;font-weight:750;">${shift.phone}</a></span>
                    </div>
                    <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
                        <a href="tel:${shift.phone}" class="btn-action-sm btn-outline-sm" style="background:#f0fdf4;border:1px solid #86efac;color:#166534;font-size:12px;font-weight:750;padding:4px 12px;border-radius:8px;text-decoration:none;display:inline-flex;align-items:center;gap:5px;">
                            <i class="fa-solid fa-phone"></i> Gọi người nhà
                        </a>
                        <button type="button" class="btn-action-sm btn-outline-sm" onclick="nurseNotifyLate('${cleanCode}')" style="background:#eff6ff;border:1px solid #93c5fd;color:#1d4ed8;font-size:12px;font-weight:750;padding:4px 10px;border-radius:8px;cursor:pointer;display:inline-flex;align-items:center;gap:4px;" title="Gửi lời nhắn xin phép đến trễ 15-30p">
                            <i class="fa-regular fa-clock"></i> Xin trễ 15–30p
                        </button>
                        <button type="button" class="btn-action-sm btn-outline-sm" onclick="nurseReportEmergencyReassign('${cleanCode}', '${String(shift.patient || shift.patientName || 'Bệnh nhân').replace(/'/g, "\\'")}', '${shift.date || ''}')" style="background:#fef2f2;border:1px solid #fca5a5;color:#b91c1c;font-size:12px;font-weight:750;padding:4px 10px;border-radius:8px;cursor:pointer;display:inline-flex;align-items:center;gap:4px;" title="Báo bận đột xuất vì ốm sốt / sự cố khẩn cấp">
                            <i class="fa-solid fa-triangle-exclamation"></i> Báo bận / Xin trả gói
                        </button>
                    </div>
                </div>
            </div>

            <!-- Cảnh báo nếu Y tá đã báo bận khẩn cấp -->
            ${(shift.needBackupNurse || shift.status === 'emergency_reassign') ? `
                <div style="background:#fef2f2;border:1.5px solid #fca5a5;border-radius:12px;padding:12px 16px;margin:12px 0;color:#991b1b;font-size:13px;font-weight:700;display:flex;align-items:center;gap:8px;">
                    <i class="fa-solid fa-triangle-exclamation" style="font-size:16px;"></i>
                    <span>Bạn đã gửi thông báo Báo bận khẩn cấp cho ca này. Staff đang điều phối Y tá dự phòng (Backup Nurse) để tiếp quản.</span>
                </div>
            ` : ''}

            <!-- Khung thông báo Khách hàng đề xuất đổi giờ trực -->
            ${(function() {
                const normCode = s => (s || '').replace(/\s*\(Buổi.*?\)/i, '').replace(/#/g, '').trim().toLowerCase();
                const targetCodeToFind = normCode(shift.parentCode || shift.code || cleanCode);

                let req = shift.changeShiftRequest;
                if (!req && !shift.id && !shift.rawId) {
                    try {
                        const raw = localStorage.getItem('bbcare_appointments_db');
                        if (raw) {
                            const list = JSON.parse(raw);
                            const found = list.find(x => {
                                const xc = normCode(x.code || x.id);
                                return xc === targetCodeToFind || xc.includes(targetCodeToFind) || targetCodeToFind.includes(xc);
                            });
                            if (found && found.changeShiftRequest) req = found.changeShiftRequest;
                        }
                    } catch(e) {}
                }
                if (req && req.status === 'PENDING_NURSE') {
                    return `
                        <div class="nurse-shift-change-box" style="background: #fffbeb; border: 1.5px solid #fde68a; border-radius: 12px; padding: 14px 18px; margin: 14px 0; box-shadow: 0 2px 6px rgba(245,158,11,0.1);">
                            <div style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 8px;">
                                <div style="font-size: 13.5px; font-weight: 800; color: #b45309; display: flex; align-items: center; gap: 6px;">
                                    <i class="fa-solid fa-clock-rotate-left"></i> YÊU CẦU ĐỔI GIỜ TRỰC TỪ KHÁCH HÀNG
                                </div>
                                <span style="font-size: 11px; color: #92400e; background: #fef3c7; padding: 2px 8px; border-radius: 10px; font-weight: 700;">Chờ bạn phản hồi</span>
                            </div>
                            <div style="font-size: 13.5px; color: #78350f; margin: 8px 0;">
                                Khách đề xuất dời sang: <strong style="color: #b45309; font-size: 14px;">${req.requestedSlot || req.time || ''}</strong> (${req.requestedDate || shift.date})
                            </div>
                            ${req.notes ? `<div style="font-size: 12.5px; color: #92400e; font-style: italic; background: #fefce8; padding: 6px 12px; border-radius: 8px; border-left: 3px solid #f59e0b; margin-bottom: 10px;">"${escapeHtml(req.notes)}"</div>` : ''}
                            <div style="display: flex; gap: 10px; align-items: center;">
                                <button type="button" class="btn-action-sm btn-primary-sm" onclick="nurseRespondChangeShift('${cleanCode}', true)" style="background: #10b981; border: none; color: #fff; padding: 6px 16px; border-radius: 8px; font-weight: 750; cursor: pointer; display: inline-flex; align-items: center; gap: 6px;">
                                    <i class="fa-solid fa-check"></i> Đồng Ý Đổi Giờ
                                </button>
                                <button type="button" class="btn-action-sm btn-outline-sm" onclick="nurseRespondChangeShift('${cleanCode}', false)" style="background: #fff; border: 1.5px solid #cbd5e1; color: #64748b; padding: 6px 14px; border-radius: 8px; font-weight: 750; cursor: pointer; display: inline-flex; align-items: center; gap: 6px;">
                                    <i class="fa-solid fa-xmark"></i> Từ Chối (Bận)
                                </button>
                            </div>
                        </div>
                    `;
                }
                return '';
            })()}

            <!-- Auto Completion Notice Banner -->
            ${autoCompletionNotice}

            <!-- Đánh Giá Của Khách Hàng / User: CHỈ HIỂN THỊ KHI ĐÃ HOÀN TẤT CA TRỰC -->
            ${isShiftFullyFinished ? `
            <div class="user-review-card-box">
                <div class="user-review-header">
                    <span style="font-size: 13.5px; font-weight: 800; color: #1e293b; display: flex; align-items: center; gap: 6px;">
                        <i class="fa-solid fa-star" style="color: #f59e0b;"></i> Đánh Giá Từ Gia Đình & Bệnh Nhân
                    </span>
                    ${(shift.rating !== null && shift.rating !== undefined) ? `
                        <span class="user-review-rating-stars">
                            ${Number(shift.rating).toFixed(1)} <i class="fa-solid fa-star" style="font-size: 10px;"></i> (${Number(shift.rating) >= 5 ? 'Rất hài lòng' : (Number(shift.rating) >= 4 ? 'Hài lòng' : (Number(shift.rating) >= 3 ? 'Bình thường' : 'Chưa hài lòng'))})
                        </span>
                    ` : `
                        <span style="font-size:11.5px; font-weight:700; color:#64748b; background:#f1f5f9; padding:2px 8px; border-radius:6px;">Chờ đánh giá</span>
                    `}
                </div>
                <div class="user-review-quote">
                    ${shift.review ? `"${escapeHtml(shift.review)}"` : '<span style="color:#94a3b8; font-style:italic;">Gia đình chưa để lại lời nhận xét chi tiết.</span>'}
                </div>
                <div class="user-review-meta">
                    <span><i class="fa-solid fa-user-check" style="color: #16a34a; margin-right: 4px;"></i>Người đánh giá: <strong>${cleanContact}</strong></span>
                    <span><i class="fa-regular fa-clock" style="margin-right: 4px;"></i>${shift.date} • ${shift.review ? 'Đã đồng bộ sang hồ sơ' : 'Đã kết thúc ca trực'}</span>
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
                const curNurseId = getActiveNurseId();
                if (respObj && respObj.scheduleConfirmed && String(respObj.nurseId || '').toLowerCase() === curNurseId) {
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


function parseNurseSlotToMinutes(slotStr) {
    if (!slotStr) return { start: 480, end: 720, is24h: false };
    const s = String(slotStr).toLowerCase().trim();
    if (s.includes('24h') || s.includes('ca_24h') || s.includes('trọn ngày')) {
        return { start: 0, end: 1440, is24h: true };
    }
    const timeMatches = s.match(/(\d{1,2}:\d{2})/g);
    if (timeMatches && timeMatches.length >= 2) {
        const [h1, m1] = timeMatches[0].split(':').map(Number);
        const [h2, m2] = timeMatches[1].split(':').map(Number);
        let start = h1 * 60 + m1;
        let end = h2 * 60 + m2;
        if (end <= start) end += 1440;
        return { start, end, is24h: false };
    }
    if (s.includes('ca_ngay') || (s.includes('ngày') && !s.includes('đêm'))) return { start: 420, end: 1140, is24h: false };
    if (s.includes('ca_dem') || s.includes('đêm')) return { start: 1140, end: 1860, is24h: false };
    if (s.includes('ca_2h_2')) return { start: 570, end: 690, is24h: false };
    if (s.includes('ca_2h_3')) return { start: 810, end: 930, is24h: false };
    if (s.includes('ca_2h_4')) return { start: 930, end: 1050, is24h: false };
    if (s.includes('ca_2h')) return { start: 420, end: 540, is24h: false };
    if (s.includes('chiều') || s.includes('ca_5h_2') || s === 'afternoon') return { start: 780, end: 1080, is24h: false };
    if (s.includes('tối') || s.includes('ca_5h_3') || s === 'evening') return { start: 1080, end: 1380, is24h: false };
    if (s.includes('sáng') || s.includes('ca_5h') || s === 'morning') return { start: 420, end: 720, is24h: false };
    return { start: 480, end: 720, is24h: false };
}

function isNurseTimeSlotOverlap(slot1, slot2) {
    const t1 = parseNurseSlotToMinutes(slot1);
    const t2 = parseNurseSlotToMinutes(slot2);
    if (t1.is24h || t2.is24h) return true;
    return Math.max(t1.start, t2.start) < Math.min(t1.end, t2.end);
}

// KIỂM TRA ĐIỀU DƯỠNG CÓ RẢNH TRONG NGÀY VÀ CA NÀY KHÔNG (BAO GỒM CẢ LỊCH BẬN CỐ ĐỊNH VÀ CA ĐÃ ĐẶT TỪ MỌI TÀI KHOẢN)
function isNurseFreeForDayAndSlot(nurseId, dateStr, slotStr, excludeApptId) {
    if (!nurseId || !dateStr) return true;
    const targetNId = String(nurseId).trim().toLowerCase();

    // 1. Kiểm tra xung đột với toàn bộ các ca trực đã có trong hệ thống (từ mọi tài khoản khách hàng)
    if (Array.isArray(allNurseLoadedAppointments) && allNurseLoadedAppointments.length > 0) {
        for (const existing of allNurseLoadedAppointments) {
            if (!existing) continue;
            const st = String(existing.status || '').toLowerCase();
            if (st === 'cancelled' || st.includes('huy')) continue;
            if (excludeApptId) {
                if (String(existing.id) === String(excludeApptId)) continue;
                const cleanExCode = String(existing.code || '').replace(/^#/, '');
                const cleanTargetCode = String(excludeApptId || '').replace(/^#/, '');
                if (cleanExCode && cleanExCode === cleanTargetCode) continue;
            }
            const topNurseId = String((existing.nurse && existing.nurse.id) ? existing.nurse.id : (existing.nurseId || '')).trim().toLowerCase();
            let sDays = null;
            if (existing.scheduleDaysJson) {
                try {
                    sDays = typeof existing.scheduleDaysJson === 'string' ? JSON.parse(existing.scheduleDaysJson) : existing.scheduleDaysJson;
                } catch(e) {}
            }
            if (Array.isArray(sDays) && sDays.length > 0) {
                for (const sd of sDays) {
                    if (!sd || sd.date !== dateStr) continue;
                    const daySt = String(sd.status || '').toLowerCase();
                    if (daySt === 'cancelled' || daySt.includes('huy')) continue;
                    const dayNurseId = String(sd.nurseId || topNurseId || '').trim().toLowerCase();
                    if (dayNurseId === targetNId) {
                        const existingSlot = sd.slot || existing.timeSlot || '07:00 – 12:00';
                        if (isNurseTimeSlotOverlap(slotStr, existingSlot)) {
                            return false;
                        }
                    }
                }
            } else if (existing.appointmentDate === dateStr && topNurseId === targetNId) {
                const existingSlot = existing.timeSlot || '07:00 – 12:00';
                if (isNurseTimeSlotOverlap(slotStr, existingSlot)) {
                    return false;
                }
            }
        }
    }

    let dow = 2;
    if (typeof dateStr === 'string' && dateStr.includes('-')) {
        const parts = dateStr.split('-');
        const y = parseInt(parts[0], 10);
        const m = parseInt(parts[1], 10);
        const d = parseInt(parts[2], 10);
        const jsDay = new Date(y, m - 1, d).getDay();
        dow = (jsDay === 0) ? 8 : (jsDay + 1);
    } else {
        const jsDay = new Date(dateStr).getDay();
        dow = (jsDay === 0) ? 8 : (jsDay + 1);
    }

    const shiftCode = typeof getShiftCodeFromSlot === 'function' ? getShiftCodeFromSlot(slotStr) : 'MORNING';

    let busyItems = [];
    if (Array.isArray(currentNurseBusyList) && currentNurseBusyList.length > 0) {
        busyItems = currentNurseBusyList;
    } else {
        try {
            const raw = localStorage.getItem('bbcare_nurse_busy_list_' + nurseId);
            if (raw) busyItems = JSON.parse(raw);
        } catch(e) {}
    }

    if (Array.isArray(busyItems) && busyItems.length > 0) {
        for (let item of busyItems) {
            if (item.nurseId && item.nurseId !== nurseId) continue;
            if (Number(item.dayOfWeek) === dow) {
                if (item.busyType === 'ALL_DAY' || (item.shiftSlot || '').toUpperCase() === 'ALL_DAY') {
                    return false;
                }
                if (item.busyType === 'ALL_SHIFT') {
                    if ((item.shiftSlot || '').toUpperCase() === shiftCode) return false;
                } else if (item.startTime && item.endTime) {
                    const shiftRanges = {
                        'MORNING': { start: 420, end: 720 },
                        'AFTERNOON': { start: 750, end: 1080 },
                        'EVENING': { start: 1080, end: 1380 },
                        'NIGHT': { start: 0, end: 360 }
                    };
                    const range = shiftRanges[shiftCode] || { start: 480, end: 720 };
                    const toM = str => {
                        const p = (str || '00:00').split(':');
                        return parseInt(p[0], 10) * 60 + parseInt(p[1], 10);
                    };
                    const st = toM(item.startTime);
                    const et = toM(item.endTime);
                    if (st < range.end && et > range.start) return false;
                }
            }
        }
    }

    try {
        const customFreeRaw = localStorage.getItem('bbcare_nurse_free_days_' + nurseId);
        if (customFreeRaw) {
            const allowedDows = JSON.parse(customFreeRaw);
            if (Array.isArray(allowedDows) && allowedDows.length > 0) {
                return allowedDows.includes(dow);
            }
        }
    } catch(e) {}

    return true;
}
window.isNurseFreeForDayAndSlot = isNurseFreeForDayAndSlot;

function getApptRawDays(appt) {
    if (!appt) return [];
    if (appt.scheduleDaysJson) {
        try {
            const parsed = typeof appt.scheduleDaysJson === 'string' ? JSON.parse(appt.scheduleDaysJson) : appt.scheduleDaysJson;
            if (Array.isArray(parsed) && parsed.length > 0) return parsed;
        } catch(e) {}
    }
    if (appt.dates && Array.isArray(appt.dates) && appt.dates.length > 0) {
        const slot = (typeof fixVietnameseEncoding === 'function') ? fixVietnameseEncoding(appt.timeSlot || 'Ca Sáng (08:00 – 12:00)') : (appt.timeSlot || 'Ca Sáng');
        return appt.dates.map((d, i) => ({
            dayIndex: i + 1,
            date: d,
            slot: slot,
            nurseId: 'auto',
            nurseName: 'Chờ điều phối',
            status: 'pending'
        }));
    }
    const defDate = appt.appointmentDate || '2026-10-14';
    const defSlot = (typeof fixVietnameseEncoding === 'function') ? fixVietnameseEncoding(appt.timeSlot || 'Ca Sáng (08:00 – 12:00)') : (appt.timeSlot || 'Ca Sáng');
    return [{
        dayIndex: 1,
        date: defDate,
        slot: defSlot,
        nurseId: 'auto',
        nurseName: 'Chờ điều phối',
        status: 'pending'
    }];
}
window.getApptRawDays = getApptRawDays;

function getAllCandidateNurseIds() {
    const list = ['hong', 'minh', 'mai', 'lan', 'ha', 'quan', 'thao', 'bao'];
    if (typeof STAFF_NURSES_LIST !== 'undefined' && Array.isArray(STAFF_NURSES_LIST)) {
        STAFF_NURSES_LIST.forEach(n => {
            const k = (n.key || n.id || '').trim().toLowerCase();
            if (k && !list.includes(k)) list.push(k);
        });
    }
    return list;
}

// BỘ LỌC ƯU TIÊN 100% CHO GHÉP CA TỰ ĐỘNG & KIỂM TRA PHÙ HỢP VỚI ĐIỀU DƯỠNG
function isNurseEligibleForPendingAppt(appt, curNId) {
    if (!appt || !curNId) return false;
    const cleanCurNId = String(curNId).trim().toLowerCase();

    // 1. Kiểm tra nếu y tá đã từ chối ca này
    const cleanCode = String(appt.code || '').replace(/^#/, '');
    if (appt.id && (
        localStorage.getItem('bbcare_nurse_rejected_' + appt.id + '_' + cleanCurNId) ||
        sessionStorage.getItem('bbcare_nurse_rejected_' + appt.id + '_' + cleanCurNId)
    )) return false;
    if (cleanCode && (
        localStorage.getItem('bbcare_nurse_rejected_' + cleanCode + '_' + cleanCurNId) ||
        sessionStorage.getItem('bbcare_nurse_rejected_' + cleanCode + '_' + cleanCurNId)
    )) return false;

    // 2. Kiểm tra nếu y tá này đã xác nhận phần của mình rồi
    if (appt.id && (
        localStorage.getItem('bbcare_nurse_confirmed_' + appt.id + '_' + cleanCurNId) ||
        sessionStorage.getItem('bbcare_nurse_confirmed_' + appt.id + '_' + cleanCurNId)
    )) return false;

    // 3. Phân biệt ca chỉ định thủ công hay ghép ca tự động
    const assignedNId = String((appt.nurse && appt.nurse.id) ? appt.nurse.id : (appt.nurseId || '')).trim().toLowerCase();
    const isAuto = !assignedNId || assignedNId === 'auto' || assignedNId === 'none';

    if (!isAuto) {
        if (assignedNId !== cleanCurNId) return false;
        const freeDays = getNurseFreeDaysForAppt(appt, cleanCurNId);
        return freeDays && freeDays.length > 0;
    }

    // ====== LUỒNG GHÉP CA TỰ ĐỘNG ======
    const allDays = getApptRawDays(appt);
    const unclaimedDays = allDays.filter(d => !d.nurseId || d.nurseId === 'auto' || d.nurseId === 'none');
    if (unclaimedDays.length === 0) return false; // Gói ca đã có đủ 100% người nhận

    const excludeId = appt.id || appt.code || null;
    const candidateIds = getAllCandidateNurseIds();

    // Quét tìm các điều dưỡng rảnh 100% tất cả các ngày còn trống
    const fullyFreeNurses = [];
    candidateIds.forEach(nid => {
        const isRej = (appt.id && localStorage.getItem('bbcare_nurse_rejected_' + appt.id + '_' + nid)) ||
                      (cleanCode && localStorage.getItem('bbcare_nurse_rejected_' + cleanCode + '_' + nid));
        if (isRej) return;
        const isFreeAll = unclaimedDays.every(d => isNurseFreeForDayAndSlot(nid, d.date, d.slot, excludeId));
        if (isFreeAll) {
            fullyFreeNurses.push(nid);
        }
    });

    if (fullyFreeNurses.length > 0) {
        // 【TRƯỜNG HỢP 1】Có cô rảnh 100% tất cả các ngày
        // • CHỈ gửi thông báo ưu tiên cho cô rảnh 100%
        // • Cô bận dù chỉ 1 ngày cũng KHÔNG nhận ca này
        return fullyFreeNurses.includes(cleanCurNId);
    } else {
        // 【TRƯỜNG HỢP 2】Không có cô nào rảnh 100%
        // • Mở rộng cho các cô có buổi rảnh lẻ
        const myFreeDays = unclaimedDays.filter(d => isNurseFreeForDayAndSlot(cleanCurNId, d.date, d.slot, excludeId));
        return myFreeDays.length > 0;
    }
}
window.isNurseEligibleForPendingAppt = isNurseEligibleForPendingAppt;

function getNurseFreeDaysForAppt(appt, nurseId) {
    if (!appt) return [];
    const origDateRaw = appt.appointmentDate || '2026-10-14';
    const origSlotRaw = (typeof fixVietnameseEncoding === 'function') ? fixVietnameseEncoding(appt.timeSlot || 'Ca Sáng · 08:00 – 12:00') : (appt.timeSlot || 'Ca Sáng');
    const targetNId = nurseId || (typeof getActiveNurseId === 'function' ? getActiveNurseId() : 'hong');

    let allDays = getApptRawDays(appt);

    if (appt.id) {
        window['bbcare_full_raw_days_' + appt.id] = JSON.parse(JSON.stringify(allDays));
    }

    const excludeId = appt.id || appt.code || null;
    const filtered = allDays.filter(d => {
        if (d.nurseId && d.nurseId !== 'auto' && d.nurseId !== 'none' && d.nurseId !== targetNId) return false;
        if (d.nurseId && d.nurseId === targetNId) return true;
        return isNurseFreeForDayAndSlot(targetNId, d.date, d.slot, excludeId);
    });
    return filtered;
}
window.getNurseFreeDaysForAppt = getNurseFreeDaysForAppt;

async function checkIncomingLiveNurseRequest() {
    try {
        const curNId = getActiveNurseId();
        // Luôn đồng bộ danh sách ca trực mới nhất từ SQL Server để kiểm tra xung đột khung giờ chính xác tuyệt đối
        try {
            const allRes = await fetch('/api/appointments');
            if (allRes.ok) {
                const allData = await allRes.json();
                if (Array.isArray(allData)) allNurseLoadedAppointments = allData;
            }
        } catch(e) {}

        let liveReq = null;
        try {
            const raw = localStorage.getItem('bbcare_live_nurse_request');
            if (raw) {
                liveReq = JSON.parse(raw);
            }
        } catch(e) {}

        // 1. KIỂM TRA LIVE REQUEST TỪ LOCALSTORAGE THEO BỘ LỌC ƯU TIÊN 100%
        if (liveReq) {
            const cleanCode = String(liveReq.code || '').replace(/^#/, '');
            const isInvalid = !liveReq.id || String(liveReq.id) === 'undefined' || (liveReq.code && String(liveReq.code).includes('undefined'));
            const isConfirmed = (liveReq.status && liveReq.status.toLowerCase() === 'confirmed') ||
                                (liveReq.scheduleConfirmed === true) ||
                                (liveReq.id && localStorage.getItem('bbcare_popup_confirmed_' + liveReq.id)) ||
                                (liveReq.id && localStorage.getItem('bbcare_nurse_confirmed_' + liveReq.id)) ||
                                localStorage.getItem('bbcare_shift_claimed_' + cleanCode) ||
                                localStorage.getItem('bbcare_shift_claimed_' + liveReq.id);

            if (isInvalid || isConfirmed || !isNurseEligibleForPendingAppt(liveReq, curNId)) {
                liveReq = null;
            }
        }

        // 2. Lấy danh sách ca pending thực tế từ SQL Server
        const res = await fetch('/api/appointments/pending' + (curNId ? ('?nurseId=' + encodeURIComponent(curNId)) : ''));
        let list = [];
        if (res.ok) {
            list = await res.json() || [];
        }

        // Lọc ca pending: Áp dụng chuẩn xác bộ lọc 100% ưu tiên / fallback lẻ tẻ
        list = list.filter(a => {
            if (!a || !a.id || String(a.id) === 'undefined' || a.status !== 'pending') return false;
            return isNurseEligibleForPendingAppt(a, curNId);
        });

        // 3. Neu co liveReq hop le danh rieng cho y ta nay (hoac he thong auto), dua len dau danh sach
        if (liveReq && liveReq.id) {
            const cleanCode = String(liveReq.code || '').replace(/^#/, '');
            const isAlreadyClaimed = localStorage.getItem('bbcare_shift_claimed_' + cleanCode) ||
                                     localStorage.getItem('bbcare_shift_claimed_' + liveReq.id) ||
                                     localStorage.getItem('bbcare_nurse_confirmed_' + liveReq.id);
            if (!isAlreadyClaimed) {
                const existIdx = list.findIndex(a => String(a.id) === String(liveReq.id) || (a.code && a.code === liveReq.code));
                if (existIdx >= 0) {
                    list[existIdx] = { ...list[existIdx], ...liveReq };
                    const item = list.splice(existIdx, 1)[0];
                    list.unshift(item);
                } else {
                    const reqAge = Date.now() - (liveReq.timestamp || Date.now());
                    if (reqAge <= 300000) {
                        list.unshift(liveReq);
                    }
                }
            }
        }

        liveNursePendingList = list;
        updateNurseDashboardStats(liveNursePendingList);

        // LUON CAP NHAT DONG BO SO DEM CA CHO TREN SUBTAB VA BADGE
        const countPendingEl = document.getElementById('nurseCountPending');
        if (countPendingEl) countPendingEl.innerText = list.length;
        document.querySelectorAll('.request-count-badge').forEach(b => {
            b.innerText = list.length;
            b.style.display = list.length > 0 ? 'inline-block' : 'none';
        });
        const elPending = document.getElementById('nurse-stat-pending');
        if (elPending) elPending.innerText = list.length;

        const tabReq = document.getElementById('tab-requests');
        if (tabReq && tabReq.classList.contains('active') && currentNurseSubtab !== 'confirmed') {
            if (tabReq.querySelector('input:focus, select:focus, textarea:focus')) {
                return;
            }
            const container = document.getElementById('nurseShiftRequestsContainer');
            const hasCards = container && container.querySelector('[id^="nurse-request-card-"]');
            const hasSpinner = container && container.querySelector('.fa-spinner');
            const newSig = list.map(a => `${a.id}_${a.status}_${a.code}_${a.scheduleDaysJson || ''}`).join('|');
            if (window._lastRenderedPendingSig !== newSig || hasSpinner || (list.length > 0 && !hasCards) || (list.length === 0 && hasCards)) {
                window._lastRenderedPendingSig = newSig;
                renderPendingNurseRequestsList(liveNursePendingList);
            }
        }

        // 4. Quan ly Popup Modal: Chi hien khi ca truc dung la cua dieu duong nay VA CO BUOI RANH!
        if (liveNursePendingList.length > 0) {
            const targetAppt = liveNursePendingList[0];
            const isConfirmed = targetAppt.status === 'confirmed' ||
                                localStorage.getItem('bbcare_popup_confirmed_' + targetAppt.id) ||
                                localStorage.getItem('bbcare_nurse_confirmed_' + targetAppt.id + '_' + curNId);
            const isDismissed = sessionStorage.getItem('bbcare_popup_dismissed_' + targetAppt.id) ||
                                localStorage.getItem('bbcare_popup_dismissed_' + targetAppt.id) ||
                                sessionStorage.getItem('bbcare_popup_dismissed_' + targetAppt.id + '_' + curNId) ||
                                localStorage.getItem('bbcare_popup_dismissed_' + targetAppt.id + '_' + curNId);
            if (!isConfirmed && !isDismissed && nurseLastAlertedApptId !== targetAppt.id) {
                nurseLastAlertedApptId = targetAppt.id;
                playNurseNotificationChime();
                showNurseNewShiftToast(targetAppt);
                showOldestPendingNurseModal(targetAppt);
            }
        } else {
            const modal = document.getElementById('nurseOldestPendingModal');
            if (modal) modal.remove();
        }
    } catch(err) {
        console.warn('BBCare Nurse Error checking pending requests:', err);
    }
}

function showOldestPendingNurseModal(appt) {
    if (!appt) return;
    const curNId = getActiveNurseId();
    const cleanCode = String(appt.code || '').replace(/^#/, '').trim();
    const isStaffAssigned = Boolean(
        appt.assignedByStaff === true ||
        appt.staffAssigned === true ||
        localStorage.getItem('bbcare_staff_assigned_' + appt.id) ||
        localStorage.getItem('bbcare_staff_assigned_' + cleanCode) ||
        (appt.scheduleDays && appt.scheduleDays.some(d => d.assignedByStaff || (String(d.nurseId || '').toLowerCase() === String(curNId).toLowerCase() && (d.status === 'confirmed' || appt.status === 'confirmed')))) ||
        (typeof appt.scheduleDaysJson === 'string' && (appt.scheduleDaysJson.includes('"assignedByStaff":true') || appt.scheduleDaysJson.includes('"assignedByStaff": true')))
    );

    // Chi danh dau da nhan ca khi Nguoi dung thuc su bam nut xac nhan (khong tu dong nhan khi chi mo popup)

    let freeDaysCheck = getNurseFreeDaysForAppt(appt, curNId);
    if (!freeDaysCheck || freeDaysCheck.length === 0) {
        const oldM = document.getElementById('nurseOldestPendingModal');
        if (oldM) oldM.remove();
        return;
    }
    let modal = document.getElementById('nurseOldestPendingModal');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'nurseOldestPendingModal';
        modal.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,0.75);backdrop-filter:blur(6px);z-index:999999;display:flex;align-items:center;justify-content:center;padding:16px;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;-webkit-font-smoothing:antialiased;animation:fadeIn 0.25s ease;';
        modal.onclick = function(e) {
            if (e.target === modal) {
                closeOldestPendingModal(appt.id);
            }
        };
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
    const rNote = (appt.reason && appt.reason !== 'Chăm sóc sức khỏe tại nhà') ? ('<div style="font-size:12.5px;color:#92400e;background:#fffbeb;border:1px solid #fde68a;border-radius:8px;padding:6px 10px;margin-top:8px;line-height:1.4;display:flex;align-items:flex-start;gap:6px;"><i class="fa-solid fa-circle-exclamation" style="color:#d97706;margin-top:2px;"></i> <span><strong>Lưu ý:</strong> ' + fixVietnameseEncoding(appt.reason) + '</span></div>') : '';
    const daysSummaryHtml = freeDaysCheck.map(function(d, idx) {
        const dFmt = d.date ? String(d.date).split('-').reverse().join('/') : '';
        return '<div style="display:flex;justify-content:space-between;align-items:center;padding:5px 9px;background:#ffffff;border:1px solid #bae6fd;border-radius:6px;font-size:12px;box-shadow:0 1px 2px rgba(0,0,0,0.02);">' +
            '<span style="font-weight:700;color:#0369a1;"><i class="fa-regular fa-calendar-check" style="color:#0284c7;"></i> Buổi ' + (idx + 1) + ': ' + dFmt + '</span>' +
            '<span style="font-weight:800;color:#0f172a;font-size:11.5px;">' + escapeHtml(d.slot || appt.timeSlot || '08:00 – 12:00') + '</span>' +
            '</div>';
    }).join('');

    const headerBadgeHtml = isStaffAssigned
        ? '<div style="display:inline-flex;align-items:center;gap:5px;background:rgba(254,240,138,0.3);border:1px solid #fef08a;color:#fef08a;padding:3px 12px;border-radius:20px;font-size:11px;font-weight:800;"><i class="fa-solid fa-user-shield"></i> LỆNH ĐIỀU PHỐI TỪ STAFF (ĐÃ PHÂN CÔNG BẠN)</div>'
        : '<div style="display:inline-flex;align-items:center;gap:5px;background:rgba(254,240,138,0.25);border:1px solid #fef08a;color:#fef08a;padding:2px 10px;border-radius:20px;font-size:11px;font-weight:700;"><i class="fa-solid fa-bolt"></i> Ca trực mới (Gửi lúc ' + createdTimeStr + ')</div>';

    const headerTitleText = isStaffAssigned
        ? 'LỆNH PHÂN CÔNG TỪ QUẢN TRỊ (STAFF)!'
        : 'CÓ YÊU CẦU ĐẶT CA TRỰC MỚI!';

    const footerButtonsHtml = isStaffAssigned
        ? '<button type="button" onclick="quickAcceptNurseModalAppt(\'' + appt.id + '\', \'' + cleanPhone + '\', \'' + contactName.replace(/'/g, "\\'") + '\', \'' + code + '\')" style="padding:12px;background:linear-gradient(135deg,#10b981 0%,#059669 100%);color:#fff;border:none;border-radius:10px;font-weight:800;font-size:14px;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:7px;box-shadow:0 3px 10px rgba(16,185,129,0.3);"><i class="fa-solid fa-circle-check"></i> XÁC NHẬN ĐÃ NHẬN CA TRỰC</button>' +
          '<div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;">' +
          '<button type="button" onclick="closeOldestPendingModal(\'' + appt.id + '\'); openNurseChatWithCustomer(\'' + cleanPhone + '\', \'' + contactName.replace(/'/g, "\\'") + '\');" style="padding:8px 6px;background:#f0fdf4;border:1.5px solid #86efac;color:#166534;border-radius:8px;font-weight:700;font-size:12px;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:4px;"><i class="fa-solid fa-comments"></i> Chat với khách</button>' +
          '<button type="button" onclick="closeOldestPendingModal(\'' + appt.id + '\')" style="padding:8px 6px;background:#f8fafc;border:1.5px solid #cbd5e1;color:#475569;border-radius:8px;font-weight:700;font-size:12px;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:4px;"><i class="fa-solid fa-check"></i> Đóng</button>' +
          '</div>'
        : '<button type="button" onclick="quickAcceptNurseModalAppt(\'' + appt.id + '\', \'' + cleanPhone + '\', \'' + contactName.replace(/'/g, "\\'") + '\', \'' + code + '\')" style="padding:11px;background:linear-gradient(135deg,#10b981 0%,#059669 100%);color:#fff;border:none;border-radius:10px;font-weight:800;font-size:14px;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:7px;box-shadow:0 3px 10px rgba(16,185,129,0.3);"><i class="fa-solid fa-circle-check"></i> NHẬN & CHỐT CA TRỰC NGAY</button>' +
          '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px;">' +
          '<button type="button" onclick="navigateToNewRequestsTab(\'' + appt.id + '\')" style="padding:8px 6px;background:#f0f9ff;border:1.5px solid #bae6fd;color:#0369a1;border-radius:8px;font-weight:700;font-size:12px;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:4px;"><i class="fa-solid fa-calendar-pen"></i> Sửa lịch</button>' +
          '<button type="button" onclick="closeOldestPendingModal(\'' + appt.id + '\'); openNurseChatWithCustomer(\'' + cleanPhone + '\', \'' + contactName.replace(/'/g, "\\'") + '\');" style="padding:8px 6px;background:#f0fdf4;border:1.5px solid #86efac;color:#166534;border-radius:8px;font-weight:700;font-size:12px;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:4px;"><i class="fa-solid fa-comments"></i> Chat</button>' +
          '<button type="button" onclick="rejectNursePendingRequest(\'' + appt.id + '\', \'' + code + '\', \'' + cleanPhone + '\', \'' + contactName.replace(/'/g, "\\'") + '\')" style="padding:8px 6px;background:#fef2f2;border:1.5px solid #fecaca;color:#dc2626;border-radius:8px;font-weight:700;font-size:12px;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:4px;"><i class="fa-solid fa-xmark"></i> Từ chối</button>' +
          '</div>';

    modal.innerHTML = '<div style="background:#ffffff;border-radius:18px;max-width:480px;width:100%;max-height:min(90vh,620px);display:flex;flex-direction:column;box-shadow:0 25px 50px -12px rgba(0,0,0,0.5);overflow:hidden;border:2.5px solid #0284c7;font-family:-apple-system,BlinkMacSystemFont,\'Segoe UI\',Roboto,\'Helvetica Neue\',Arial,sans-serif;">' +
        // HEADER CỐ ĐỊNH GỌN GÀNG
        '<div style="background:linear-gradient(135deg,#0284c7 0%,#0369a1 100%);color:#fff;padding:12px 16px;text-align:center;position:relative;flex-shrink:0;">' +
        '<button type="button" onclick="closeOldestPendingModal(\'' + appt.id + '\')" style="position:absolute;top:10px;right:10px;background:rgba(255,255,255,0.2);border:none;color:#fff;width:28px;height:28px;border-radius:50%;cursor:pointer;font-size:14px;display:flex;align-items:center;justify-content:center;">✕</button>' +
        '<div style="width:36px;height:36px;background:#fff;color:#0284c7;border-radius:50%;margin:0 auto 4px;display:flex;align-items:center;justify-content:center;font-size:17px;box-shadow:0 0 0 4px rgba(255,255,255,0.25);"><i class="fa-solid fa-bell fa-shake"></i></div>' +
        '<h3 style="margin:0 0 2px;font-size:16px;font-weight:800;letter-spacing:-0.2px;">' + headerTitleText + '</h3>' +
        headerBadgeHtml +
        '</div>' +
        // THÂN POPUP CÓ THANH CUỘN TIỆN DỤNG
        '<div style="padding:12px 16px;overflow-y:auto;flex:1;min-height:0;">' +
        '<div style="background:#f8fafc;border-radius:12px;padding:12px;border:1.5px solid #e2e8f0;margin-bottom:0;">' +
        '<div style="display:flex;justify-content:space-between;margin-bottom:5px;font-size:12.5px;"><span style="color:#64748b;"><i class="fa-solid fa-hashtag" style="color:#0284c7;"></i> Mã đơn khám:</span><strong style="color:#0284c7;font-weight:800;">' + code + '</strong></div>' +
        '<div style="display:flex;justify-content:space-between;margin-bottom:5px;font-size:12.5px;"><span style="color:#64748b;"><i class="fa-solid fa-user-injured" style="color:#0284c7;"></i> Người Bệnh:</span><strong style="color:#0f172a;font-weight:700;">' + displayPatientName + '</strong></div>' +
        '<div style="display:flex;justify-content:space-between;margin-bottom:5px;font-size:12.5px;"><span style="color:#64748b;"><i class="fa-solid fa-phone" style="color:#0284c7;"></i> Khách hàng & SĐT:</span><strong style="color:#047857;font-weight:800;">' + contactName + ' · ' + rawPhone + '</strong></div>' +
        '<div style="display:flex;justify-content:space-between;margin-bottom:5px;font-size:12.5px;"><span style="color:#64748b;"><i class="fa-solid fa-location-dot" style="color:#0284c7;"></i> Địa chỉ tận nhà:</span><strong style="color:#334155;text-align:right;max-width:65%;font-size:12px;">' + pAddr + '</strong></div>' +
        // KHỐI LỊCH HẸN VỚI THANH KÉO CUỘN GỌN GÀNG KHI NHIỀU BUỔI
        '<div style="margin-top:6px;padding-top:6px;border-top:1px dashed #cbd5e1;">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">' +
        '<span style="color:#0369a1;font-size:12px;font-weight:800;"><i class="fa-solid fa-notes-medical"></i> Dịch vụ & Lịch hẹn (' + freeDaysCheck.length + ' buổi):</span>' +
        (freeDaysCheck.length > 2 ? '<span style="font-size:10.5px;color:#0284c7;background:#e0f2fe;padding:2px 8px;border-radius:99px;font-weight:700;"><i class="fa-solid fa-arrows-up-down"></i> Cuộn xem ' + freeDaysCheck.length + ' buổi</span>' : '') +
        '</div>' +
        '<div style="background:#fff;border:1px solid #cbd5e1;padding:5px 9px;border-radius:6px;font-size:12px;color:#0f172a;font-weight:700;margin-bottom:5px;">' + sName + '</div>' +
        '<div style="max-height:120px;overflow-y:auto;padding-right:3px;display:flex;flex-direction:column;gap:4px;border:1px solid #e0f2fe;border-radius:8px;padding:6px;background:#f8fafc;">' +
        daysSummaryHtml +
        '</div>' +
        '</div>' +
        rNote +
        '</div>' +
        '</div>' +
        // FOOTER NÚT BẤM CỐ ĐỊNH Ở ĐÁY - KHÔNG BAO GIỜ BỊ TRÀN HAY MẤT NÚT
        footerButtonsHtml +
        '</div>';
}

async function quickAcceptNurseModalAppt(apptId, cleanPhone, contactName, code) {
    const appt = (liveNursePendingList || []).find(a => String(a.id) === String(apptId)) ||
                 (allNurseLoadedAppointments || []).find(a => String(a.id) === String(apptId));
    if (appt && (!window['bbcare_current_days_' + apptId] || window['bbcare_current_days_' + apptId].length === 0)) {
        const curNId = getActiveNurseId();
        const freeDays = getNurseFreeDaysForAppt(appt, curNId);
        window['bbcare_current_days_' + apptId] = (freeDays && freeDays.length > 0 ? freeDays : [{
            date: appt.appointmentDate || '2026-11-08',
            slot: appt.timeSlot || 'Ca Sáng · 08:00 – 12:00'
        }]).map(d => ({
            date: d.date,
            slot: d.slot || appt.timeSlot || 'Ca Sáng · 08:00 – 12:00',
            selected: true
        }));
    }
    await confirmAndSendMultiDaySchedule(apptId, cleanPhone, contactName, code);
}
window.quickAcceptNurseModalAppt = quickAcceptNurseModalAppt;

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
    const isBusy = (tabId === 'tab-busy-schedule');

    // Ẩn thanh Topbar rời ở 2 trang Lịch (vì 2 trang này đã có thanh Header hợp nhất liền mạch ngay trên đầu bảng lịch)
    const portalTopbar = document.querySelector('.portal-topbar');
    if (portalTopbar) {
        portalTopbar.style.display = (isShifts || isBusy) ? 'none' : 'flex';
    }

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

    // Tab 3 (Ca trực đang thực hiện - Header hợp nhất trực tiếp trên khung lịch)
    if (shiftsToolbar) {
        shiftsToolbar.style.display = 'flex';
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
            const curId = getActiveNurseId();
            list = all.filter(a => {
                if (!a || a.status === 'cancelled') return false;
                if (!isMatchCurrentNurse(a)) return false;
                if (a.status !== 'pending') return true;
                if (a.scheduleDaysJson && a.scheduleDaysJson.includes('"nurseId":"' + curId + '"')) return true;
                return false;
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

        const curId = getActiveNurseId();
        let scheduleDays = [];
        if (appt.scheduleDaysJson) {
            try {
                const parsed = JSON.parse(appt.scheduleDaysJson);
                if (Array.isArray(parsed)) {
                    const myDays = parsed.filter(sd => sd && (!sd.nurseId || sd.nurseId === 'auto' || sd.nurseId === 'none' || String(sd.nurseId).toLowerCase() === curId));
                    scheduleDays = myDays.length > 0 ? myDays : parsed;
                }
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

    const curNId = getActiveNurseId();
    let list = Array.isArray(providedList) ? [...providedList] : null;
    if (!list) {
        if (Array.isArray(liveNursePendingList)) {
            list = [...liveNursePendingList];
        } else {
            list = [];
            try {
                const res = await fetch('/api/appointments/pending' + (curNId ? ('?nurseId=' + encodeURIComponent(curNId)) : ''));
                if (res.ok) list = await res.json() || [];
            } catch(e) {}
        }
    }

    // CHẶN TUYỆT ĐỐI: Nếu ca trực không phù hợp với lịch rảnh của điều dưỡng (0 buổi phù hợp) hoặc của điều dưỡng khác -> KHÔNG HIỂN THỊ
    if (Array.isArray(list) && list.length > 0) {
        const seenCodes = new Set();
        const uniqueList = [];
        for (let i = list.length - 1; i >= 0; i--) {
            const item = list[i];
            if (!item || !item.id || String(item.id) === 'undefined') continue;
            const cleanItemCode = String(item.code || '').replace(/^#/, '');
            if (localStorage.getItem('bbcare_nurse_rejected_' + item.id + '_' + curNId)) continue;
            if (cleanItemCode && localStorage.getItem('bbcare_nurse_rejected_' + cleanItemCode + '_' + curNId)) continue;
            if (Array.isArray(item.excludedBusyNurses) && item.excludedBusyNurses.includes(curNId)) continue;
            const assignedNId = String((item.nurse && item.nurse.id) ? item.nurse.id : (item.nurseId || '')).trim().toLowerCase();
            const isAuto = !assignedNId || assignedNId === 'auto' || assignedNId === 'none';
            if (!isAuto && assignedNId !== curNId) continue;

            if (!isAuto) {
                const freeDays = getNurseFreeDaysForAppt(item, curNId);
                if (!freeDays || freeDays.length === 0) continue;
            }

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
        const curNId = (typeof getActiveNurseId === 'function') ? getActiveNurseId() : 'hong';
        return getNurseFreeDaysForAppt(appt, curNId);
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

            const isClaimedByOther = d.claimedByOther || (d.nurseId && d.nurseId !== 'auto' && d.nurseId !== 'none' && String(d.nurseId).toLowerCase() !== String(getActiveNurseId()).toLowerCase());
            if (isClaimedByOther) {
                const claimerName = d.nurseName || 'Điều dưỡng khác';
                rowsHtml += 
                    '<div class="n-day-item" style="background:#f1f5f9;border:1px solid #cbd5e1;opacity:0.9;cursor:not-allowed;padding:8px 12px;border-radius:10px;display:flex;align-items:center;gap:10px;">' +
                        '<input type="checkbox" disabled checked style="cursor:not-allowed;accent-color:#94a3b8;">' +
                        '<span class="n-day-name" style="color:#64748b;font-weight:700;">Buổi ' + (idx + 1) + ' (' + weekdayStr + ' ' + (d.date || '') + ')</span>' +
                        '<span style="font-size:12px;font-weight:750;color:#0369a1;background:#e0f2fe;padding:3px 10px;border-radius:12px;margin-left:auto;"><i class="fa-solid fa-user-check"></i> ' + claimerName + ' đã nhận</span>' +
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
        if (!daysList || daysList.length === 0) return;
        window['bbcare_orig_days_' + appt.id] = JSON.parse(JSON.stringify(daysList));
        window['bbcare_current_days_' + appt.id] = JSON.parse(JSON.stringify(daysList));

        const fullRawDays = window['bbcare_full_raw_days_' + appt.id] || daysList;
        const summaryText = 'Khách yêu cầu: <strong>' + fullRawDays.length + ' buổi</strong> · Phù hợp lịch rảnh: <strong>' + daysList.length + ' buổi</strong> (' + daysList.map(d => d.date).join(', ') + ')';
        const initialRowsHtml = generateNurseScheduleRowsHtml(appt.id, daysList);
        const initialBadgeHtml = '<i class="fa-solid fa-check"></i> Đã chọn: <strong>' + daysList.length + '</strong>/' + daysList.length + ' buổi';

        const cCode = String(code || '').replace(/^#/, '').trim();
        const curNId = getActiveNurseId();
        const isStaffAssigned = Boolean(
            appt.assignedByStaff === true ||
            appt.staffAssigned === true ||
            localStorage.getItem('bbcare_staff_assigned_' + appt.id) ||
            localStorage.getItem('bbcare_staff_assigned_' + cCode) ||
            (appt.scheduleDays && appt.scheduleDays.some(d => d.assignedByStaff || (String(d.nurseId || '').toLowerCase() === String(curNId).toLowerCase() && (d.status === 'confirmed' || appt.status === 'confirmed')))) ||
            (typeof appt.scheduleDaysJson === 'string' && (appt.scheduleDaysJson.includes('"assignedByStaff":true') || appt.scheduleDaysJson.includes('"assignedByStaff": true')))
        );

        html += 
            '<div id="nurse-request-card-' + appt.id + '" class="n-card ' + (isLongestWaiting ? 'longest-waiting' : '') + '">' +
                '<div class="n-card-grid">' +
                    
                    // CỘT TRÁI: THÔNG TIN CA TRỰC & BỆNH NHÂN (PHẲNG, GỌN, SANG TRỌNG)
                    '<div class="n-col-info">' +
                        '<div class="n-top-badges">' +
                            '<span class="n-code-badge">' + code + '</span>' +
                            '<span class="n-time-tag"><i class="fa-regular fa-clock"></i> ' + (appt.createdAt || createdTimeStr) + '</span>' +
                            (isStaffAssigned
                                ? '<span class="n-status-pill-wait" style="background:#e0f2fe;color:#0369a1;border:1px solid #bae6fd;"><i class="fa-solid fa-user-shield"></i> Lệnh từ Staff</span>'
                                : '<span class="n-status-pill-wait"><i class="fa-solid fa-hourglass-half"></i> Chờ duyệt</span>') +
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
                            (isStaffAssigned
                                ? '<span style="padding:8px 12px;background:#e0f2fe;color:#0369a1;border:1.5px solid #bae6fd;border-radius:10px;font-size:12px;font-weight:800;display:inline-flex;align-items:center;gap:4px;white-space:nowrap;"><i class="fa-solid fa-user-shield"></i> Lệnh từ Staff</span>'
                                : '<button type="button" id="btn-reject-' + appt.id + '" onclick="rejectNursePendingRequest(\'' + appt.id + '\', \'' + code + '\', \'' + phone + '\', \'' + contactName.replace(/'/g, "\\'") + '\')" style="padding:8px 14px;background:#fef2f2;color:#dc2626;border:1.5px solid #fecaca;border-radius:10px;font-size:12.5px;font-weight:800;cursor:pointer;display:inline-flex;align-items:center;gap:5px;white-space:nowrap;transition:all 0.15s;" onmouseover="this.style.background=\'#fee2e2\'" onmouseout="this.style.background=\'#fef2f2\'" title="Từ chối nhận ca trực này"><i class="fa-solid fa-xmark"></i> Từ chối</button>'
                            ) +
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
window.getWeekdayVietnamese = getWeekdayVietnamese;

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

window.toggleNurseDayCheckbox = toggleNurseDayCheckbox;
window.changeNurseDayDate = changeNurseDayDate;
window.changeNurseDaySlot = changeNurseDaySlot;
window.addNurseScheduleDay = addNurseScheduleDay;
window.removeNurseScheduleDayItem = removeNurseScheduleDayItem;
window.resetNurseMultiDaySchedule = resetNurseMultiDaySchedule;
window.confirmAndSendMultiDaySchedule = confirmAndSendMultiDaySchedule;

// HÀM Y TÁ TỪ CHỐI NHẬN CA TRỰC MỚI
async function rejectNursePendingRequest(apptId, apptCode, customerPhone, customerName) {
    const curNId = getActiveNurseId();
    const curNName = getActiveNurseName();
    const displayCode = apptCode || ('#BK-' + apptId);
    const cleanCode = String(displayCode).replace(/^#/, '').trim();

    const matchedAppt = (liveNursePendingList || []).find(a => String(a.id) === String(apptId) || (a.code && a.code === displayCode)) || {};
    const assignedNIdTop = String((matchedAppt.nurse && matchedAppt.nurse.id) ? matchedAppt.nurse.id : (matchedAppt.nurseId || '')).trim().toLowerCase();
    let hasUnclaimedAutoDay = false;
    try {
        const rDays = typeof getApptRawDays === 'function' ? getApptRawDays(matchedAppt) : [];
        hasUnclaimedAutoDay = Array.isArray(rDays) && rDays.some(d => !d.nurseId || d.nurseId === 'auto' || d.nurseId === 'none');
    } catch(_) {}
    const isAutoShift = !assignedNIdTop || assignedNIdTop === 'auto' || assignedNIdTop === 'none' || hasUnclaimedAutoDay;

    const isStaffAssigned = Boolean(
        localStorage.getItem('bbcare_staff_assigned_' + apptId) ||
        localStorage.getItem('bbcare_staff_assigned_' + cleanCode) ||
        (matchedAppt && (matchedAppt.assignedByStaff === true || matchedAppt.staffAssigned === true))
    );
    if (isStaffAssigned) {
        if (typeof showToast === 'function') {
            showToast('⚠️ Ca trực này do Quản trị viên/Staff trực tiếp phân công điều phối, không thể từ chối.', 'warning');
        } else {
            alert('Ca trực này do Quản trị viên/Staff trực tiếp phân công điều phối, không thể từ chối.');
        }
        return;
    }

    const reason = prompt(`Nhập lý do từ chối nhận ca ${displayCode} (hoặc bấm OK để xác nhận từ chối):`, 'Bận ca đột xuất / Không phù hợp khung giờ');
    if (reason === null) return; // Người dùng bấm Hủy (Cancel) trên hộp thoại
    const cleanCustomerPhone = String(customerPhone || '').replace(/\D/g, '');
    try {
        localStorage.setItem('bbcare_nurse_rejected_' + apptId + '_' + curNId, 'true');
        if (cleanCode) localStorage.setItem('bbcare_nurse_rejected_' + cleanCode + '_' + curNId, 'true');
        sessionStorage.setItem('bbcare_popup_dismissed_' + apptId, 'true');
        localStorage.setItem('bbcare_popup_dismissed_' + apptId, 'true');

        const matchedAppt = (liveNursePendingList || []).find(a => String(a.id) === String(apptId) || (a.code && a.code === displayCode)) || {};
        const assignedNId = String((matchedAppt.nurse && matchedAppt.nurse.id) ? matchedAppt.nurse.id : (matchedAppt.nurseId || '')).trim().toLowerCase();
        const isAuto = !assignedNId || assignedNId === 'auto' || assignedNId === 'none';

        // Chỉ khi khách đặt đích danh cô này (thủ công) mà cô này từ chối thì mới hủy ca và báo khách chọn lại
        // Với ghép ca tự động (isAuto), cô này từ chối thì hệ thống vẫn giữ nguyên ca để cô khác hoặc Staff nhận tiếp!
        if (!isAuto) {
            try {
                const cList = JSON.parse(localStorage.getItem('bbcare_cancelled_appt_codes') || '[]');
                const normC = cleanCode.toLowerCase();
                if (normC && !cList.includes(normC)) cList.push(normC);
                if (apptId && !cList.includes(String(apptId))) cList.push(String(apptId));
                localStorage.setItem('bbcare_cancelled_appt_codes', JSON.stringify(cList));

                for (let ki = 0; ki < localStorage.length; ki++) {
                    const lk = localStorage.key(ki);
                    if (lk && (lk === 'bbcare_appointments_db' || lk.startsWith('bbcare_appointments_db_'))) {
                        try {
                            const arr = JSON.parse(localStorage.getItem(lk) || '[]');
                            if (Array.isArray(arr)) {
                                const filteredArr = arr.filter(x => {
                                    const xc = String(x.code || '').replace(/^#/, '').trim().toLowerCase();
                                    return String(x.id) !== String(apptId) && (!normC || xc !== normC);
                                });
                                localStorage.setItem(lk, JSON.stringify(filteredArr));
                            }
                        } catch(_) {}
                    }
                }
                localStorage.setItem('bbcare_appointments_sync_trigger', String(Date.now()));
            } catch(_) {}

            const rejectEvent = {
                type: 'NURSE_REJECTED_SHIFT',
                appointmentId: apptId,
                code: displayCode,
                nurseId: curNId,
                nurseName: curNName,
                reason: reason || 'Bận ca đột xuất / Không phù hợp khung giờ',
                customerPhone: cleanCustomerPhone,
                timestamp: Date.now()
            };
            localStorage.setItem('bbcare_nurse_rejected_event', JSON.stringify(rejectEvent));
            if (typeof nurseSyncChannel !== 'undefined' && nurseSyncChannel) {
                nurseSyncChannel.postMessage(rejectEvent);
            }
        }
    } catch(e) {}

    // Đóng modal thông báo nếu đang mở
    const modalToClose = document.getElementById('nurseOldestPendingModal');
    if (modalToClose) modalToClose.remove();

    // Xóa card khỏi giao diện ngay lập tức
    const cardEl = document.getElementById('nurse-request-card-' + apptId);
    if (cardEl) {
        cardEl.style.transition = 'all 0.25s ease';
        cardEl.style.opacity = '0';
        cardEl.style.transform = 'scale(0.96)';
        setTimeout(() => {
            cardEl.remove();
            const container = document.getElementById('nurseShiftRequestsContainer');
            if (container && !container.querySelector('[id^="nurse-request-card-"]')) {
                renderPendingNurseRequestsList([]);
            }
        }, 250);
    }

    // Cập nhật danh sách chờ và số đếm badge
    liveNursePendingList = (liveNursePendingList || []).filter(a => String(a.id) !== String(apptId) && a.code !== apptCode);
    window._lastRenderedPendingSig = '';

    const countPendingEl = document.getElementById('nurseCountPending');
    if (countPendingEl) countPendingEl.innerText = liveNursePendingList.length;
    document.querySelectorAll('.request-count-badge').forEach(b => {
        b.innerText = liveNursePendingList.length;
        b.style.display = liveNursePendingList.length > 0 ? 'inline-block' : 'none';
    });
    const elPending = document.getElementById('nurse-stat-pending');
    if (elPending) elPending.innerText = liveNursePendingList.length;

    // CHỈ đánh dấu REJECTED trên Backend SQL Server khi khách chọn ĐÍCH DANH điều dưỡng (Manual mode).
    // Nếu là Ghép ca tự động (isAutoShift === true), giữ nguyên trạng thái 'pending' trên SQL Server để Điều dưỡng khác nhận ca và Khách hàng vẫn ở màn hình chờ!
    if (!isAutoShift) {
        try {
            await fetch('/api/appointments/' + apptId + '/assign', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    nurseId: 'rejected',
                    reason: `${curNName} từ chối nhận ca: ${reason || 'Bận lịch đột xuất'}`
                })
            });
        } catch(e) {}

        // Gửi thông báo vào khung chat nếu có SĐT khách hàng
        if (cleanCustomerPhone) {
            try {
                await fetch('/api/chat', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        nurseId: curNId,
                        nurseName: curNName,
                        customerPhone: cleanCustomerPhone,
                        senderType: 'NURSE',
                        senderName: curNName,
                        messageType: 'TEXT',
                        message: `Chào gia đình, hiện tại ${curNName} không thể nhận ca ${displayCode} (${reason || 'bận lịch đột xuất'}). Hệ thống sẽ chuyển ca để điều dưỡng khác hỗ trợ gia đình ngay nhé!`
                    })
                });
            } catch(e) {}
        }
    } else {
        // Phát tín hiệu để các tab Điều dưỡng khác cập nhật ngay danh sách điều phối tự động
        try {
            localStorage.setItem('bbcare_auto_shift_passed_next_' + apptId, JSON.stringify({
                appointmentId: apptId,
                code: displayCode,
                declinedByNurseId: curNId,
                timestamp: Date.now()
            }));
        } catch(_) {}
    }

    if (typeof showToast === 'function') {
        showToast(`Đã từ chối nhận ca trực ${displayCode}. Hệ thống đã chuyển ca cho điều phối viên / điều dưỡng khác.`, 'warning');
    }
}
window.rejectNursePendingRequest = rejectNursePendingRequest;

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
    let activeNursePhone = '0905 678 899';
    let activeNurseTitle = 'Cử nhân Điều dưỡng ĐH Y Dược Đà Nẵng';
    let activeNurseAvatar = '';
    if (typeof NURSES_DATABASE !== 'undefined' && Array.isArray(NURSES_DATABASE)) {
        const nObj = NURSES_DATABASE.find(n => n.id && n.id.toLowerCase() === activeNId.toLowerCase());
        if (nObj) {
            activeNursePhone = nObj.phone || activeNursePhone;
            activeNurseTitle = nObj.certs || nObj.spec || nObj.title || activeNurseTitle;
            activeNurseAvatar = nObj.avatar || '';
        }
    }

    // Nguồn dữ liệu chuẩn: currentDays mang chính xác ngày và khung giờ mà Y tá đã xem và chỉnh sửa
    const activeDaysEnriched = selectedDays.map((d, idx) => ({
        ...d,
        dayIndex: idx + 1,
        date: d.date,
        slot: d.slot,
        label: `${typeof dmy === 'function' ? dmy(d.date).slice(0,5) : d.date} (${d.slot})`,
        nurseId: activeNId,
        nurseName: activeNName,
        nursePhone: activeNursePhone,
        nurseTitle: activeNurseTitle,
        nurseAvatar: activeNurseAvatar,
        status: 'confirmed',
        statusText: 'Đã nhận ca',
        selected: true
    }));

    // Giữ lại và hợp nhất toàn bộ các ngày của gói lịch hẹn (không làm mất buổi chưa gán)
    let fullRawDays = window['bbcare_full_raw_days_' + apptId] || [];
    if (!fullRawDays || fullRawDays.length === 0) {
        fullRawDays = getApptRawDays(matchedAppt);
    }

    const activeDatesSet = new Set(selectedDays.map(d => d.date));
    const finalMergedDays = fullRawDays.map((d, idx) => {
        if (activeDatesSet.has(d.date)) {
            // Buổi này do Điều dưỡng hiện tại xác nhận nhận ca
            const selItem = selectedDays.find(sd => sd.date === d.date);
            const slotVal = (selItem && selItem.slot) ? selItem.slot : d.slot;
            return {
                ...d,
                dayIndex: idx + 1,
                date: d.date,
                slot: slotVal,
                label: `${typeof dmy === 'function' ? dmy(d.date).slice(0,5) : d.date} (${slotVal})`,
                nurseId: activeNId,
                nurseName: activeNName,
                nursePhone: activeNursePhone,
                nurseTitle: activeNurseTitle,
                nurseAvatar: activeNurseAvatar,
                status: 'confirmed',
                statusText: 'Đã nhận ca',
                selected: true
            };
        } else if (d.nurseId && d.nurseId !== 'auto' && d.nurseId !== 'none' && d.nurseId !== activeNId) {
            // Buổi này đã có Điều dưỡng khác nhận trước đó -> Giữ nguyên
            return {
                ...d,
                dayIndex: idx + 1,
                status: 'confirmed',
                statusText: 'Đã nhận ca'
            };
        } else {
            // Buổi này chưa có ai nhận -> Giữ nguyên trạng thái Chờ điều phối (auto)
            return {
                ...d,
                dayIndex: idx + 1,
                nurseId: 'auto',
                nurseName: 'Chờ điều phối',
                status: 'pending',
                statusText: 'Chờ điều phối',
                selected: false
            };
        }
    }).sort((a, b) => (a.date || '').localeCompare(b.date || ''));

    const stillHasUnassigned = finalMergedDays.some(d => !d.nurseId || d.nurseId === 'auto' || d.nurseId === 'none');
    const noteVal = (document.getElementById('sched-note-' + apptId) || {}).value || 'Điều dưỡng đã nhận ca và sẽ có mặt đúng giờ trực';
    const scheduleDaysJsonStr = JSON.stringify(finalMergedDays);
    const cleanCustomerPhone = String(customerPhone || '').replace(/\D/g, '');
    const shiftCount = activeDaysEnriched.length;

    const matchedAppt = (liveNursePendingList || []).find(a => String(a.id) === String(apptId) || (a.code && a.code === apptCode)) || {};
    const patientNameVal = matchedAppt.patientName || (document.querySelector('#nurse-request-card-' + apptId + ' .n-patient-name') ? document.querySelector('#nurse-request-card-' + apptId + ' .n-patient-name').innerText.trim() : 'Bệnh nhân');
    const patientAddrVal = matchedAppt.patientAddress || (document.querySelector('#nurse-request-card-' + apptId + ' .n-patient-addr') ? document.querySelector('#nurse-request-card-' + apptId + ' .n-patient-addr').innerText.trim() : 'Đà Nẵng');
    const serviceNameVal = matchedAppt.serviceName || 'Chăm sóc sức khỏe tại nhà';
    const priceVal = matchedAppt.price || (shiftCount * 350000);

    const payload = {
        code: apptCode,
        scheduleDaysJson: scheduleDaysJsonStr,
        nurseNotes: noteVal,
        nurseName: activeNName,
        nurseId: activeNId,
        shiftCount: finalMergedDays.length,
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
            const datesSummary = activeDaysEnriched.map(d => d.date + ' (' + (d.slot || '').split('·')[0].trim() + ')').join(', ');
            try {
                localStorage.setItem('bbcare_live_nurse_response', JSON.stringify({
                    requestId: 'APP_' + apptId,
                    appointmentId: apptId,
                    status: stillHasUnassigned ? 'PARTIAL' : 'ACCEPTED',
                    scheduleConfirmed: !stillHasUnassigned,
                    shiftCount: finalMergedDays.length,
                    scheduleDaysJson: scheduleDaysJsonStr,
                    nurseId: activeNId,
                    nurseName: activeNName,
                    nursePhone: activeNursePhone,
                    nurseTitle: activeNurseTitle,
                    nurseAvatar: activeNurseAvatar,
                    confirmedDate: activeDaysEnriched[0].date,
                    confirmedSlot: activeDaysEnriched[0].slot,
                    nurseNotes: noteVal,
                    customerPhone: cleanCustomerPhone,
                    timestamp: Date.now()
                }));
                localStorage.setItem('bbcare_nurse_confirmed_' + apptId + '_' + activeNId, 'true');
                sessionStorage.setItem('bbcare_popup_dismissed_' + apptId + '_' + activeNId, 'true');
                localStorage.setItem('bbcare_popup_dismissed_' + apptId + '_' + activeNId, 'true');

                if (!stillHasUnassigned) {
                    // ĐÃ ĐỦ 100% TẤT CẢ CÁC BUỔI:
                    localStorage.setItem('bbcare_nurse_confirmed_' + apptId, 'true');
                    if (apptCode) localStorage.setItem('bbcare_nurse_confirmed_' + apptCode.replace(/#/g, ''), 'true');
                    localStorage.setItem('bbcare_popup_confirmed_' + apptId, 'true');
                    sessionStorage.setItem('bbcare_popup_dismissed_' + apptId, 'true');
                    localStorage.setItem('bbcare_popup_dismissed_' + apptId, 'true');
                    localStorage.setItem('bbcare_nurse_confirmed_' + cleanCustomerPhone, 'true');
                    localStorage.removeItem('bbcare_live_nurse_request');
                } else {
                    // CHƯA ĐỦ 100%: Cập nhật live request với các buổi còn lại để cô khác nhận tiếp
                    try {
                        const liveRaw = localStorage.getItem('bbcare_live_nurse_request');
                        if (liveRaw) {
                            const liveObj = JSON.parse(liveRaw);
                            if (String(liveObj.id) === String(apptId) || liveObj.code === apptCode) {
                                liveObj.scheduleDaysJson = scheduleDaysJsonStr;
                                localStorage.setItem('bbcare_live_nurse_request', JSON.stringify(liveObj));
                                localStorage.setItem('bbcare_live_nurse_request_event', String(Date.now()));
                            }
                        }
                    } catch(e) {}
                }

                // CẬP NHẬT TRỰC TIẾP LỊCH ĐÃ SỬA VÀO TẤT CẢ KEY LOCALSTORAGE CỦA KHÁCH HÀNG & HỆ THỐNG
                try {
                    for (let ki = 0; ki < localStorage.length; ki++) {
                        const lk = localStorage.key(ki);
                        if (lk && (lk === 'bbcare_appointments_db' || lk.startsWith('bbcare_appointments_db_'))) {
                            try {
                                const list = JSON.parse(localStorage.getItem(lk));
                                if (Array.isArray(list)) {
                                    let changed = false;
                                    list.forEach(item => {
                                        const mCode = item.code ? item.code.replace(/#/g, '').toLowerCase() : '';
                                        const tCode = apptCode ? apptCode.replace(/#/g, '').toLowerCase() : '';
                                        if (String(item.id) === String(apptId) || (mCode && mCode === tCode)) {
                                            changed = true;
                                            item.dateStr = activeDaysEnriched[0].date;
                                            item.timeSlot = activeDaysEnriched[0].slot;
                                            item.timeRange = activeDaysEnriched[0].slot;
                                            item.duration = activeDaysEnriched[0].slot;
                                            item.scheduleDays = finalMergedDays;
                                            item.scheduleDaysJson = scheduleDaysJsonStr;
                                            item.nurseId = activeNId;
                                            item.nurseName = activeNName;
                                            item.nursePhone = activeNursePhone;
                                            item.nurseTitle = activeNurseTitle;
                                            item.status = stillHasUnassigned ? 'pending' : 'confirmed';
                                            item.statusText = stillHasUnassigned ? 'Chờ điều phối thêm' : 'Đã chốt ca · Y tá đã nhận';
                                        }
                                    });
                                    if (changed) {
                                        localStorage.setItem(lk, JSON.stringify(list));
                                    }
                                }
                            } catch(_) {}
                        }
                    }
                    localStorage.setItem('bbcare_appointments_sync_trigger', String(Date.now()));
                } catch(_) {}

                if (!stillHasUnassigned) {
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
                } else {
                    const partialMsg = {
                        type: 'SHIFT_PARTIAL_CLAIMED',
                        appointmentId: apptId,
                        code: apptCode,
                        nurseId: getActiveNurseId(),
                        nurseName: getActiveNurseName(),
                        timestamp: Date.now()
                    };
                    localStorage.setItem('bbcare_shift_partial_' + apptId, JSON.stringify(partialMsg));
                    if (typeof nurseSyncChannel !== 'undefined' && nurseSyncChannel) {
                        nurseSyncChannel.postMessage(partialMsg);
                    }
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
            const errData = await res.json().catch(() => ({}));
            const errMsg = errData.message || 'Có lỗi xảy ra khi xác nhận lịch.';
            if (typeof showToast === 'function') showToast(errMsg, 'error');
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
            '<button type="button" onclick="quickSendNurseReply(\'Chào quý khách, tôi là ' + getActiveNurseName() + '. Tôi đã nhận yêu cầu và đang xem hồ sơ bệnh án.\')" style="white-space:nowrap;padding:4px 8px;background:#fff;border:1px solid #cbd5e1;border-radius:14px;font-size:11px;color:#334155;cursor:pointer;">Chào khách</button>' +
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

        if (scheduleDays.length > 0) {
            const curNurseId = getActiveNurseId();
            scheduleDays.forEach((sd, idx) => {
                const sdNurse = String(sd.nurseId || '').trim().toLowerCase();
                if (sdNurse && sdNurse !== 'auto' && sdNurse !== 'none' && sdNurse !== curNurseId) return;
                const sDate = sd.date;
                if (!sDate) return;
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
    const legendGroup = document.getElementById('nurseTimetableLegendGroup');

    if (topbarToolbar) topbarToolbar.style.display = 'flex';

    if (mode === 'week') {
        if (btnWeek) btnWeek.classList.add('active');
        if (btnDay) btnDay.classList.remove('active');
        if (weekContainer) weekContainer.style.display = 'flex';
        if (dayContainer) dayContainer.style.display = 'none';
        if (weekNav) weekNav.style.display = 'flex';
        if (dayNav) dayNav.style.display = 'none';
        if (legendGroup) legendGroup.style.display = 'flex';
        renderNurseWeeklyTimetable();
    } else {
        if (btnDay) btnDay.classList.add('active');
        if (btnWeek) btnWeek.classList.remove('active');
        if (weekContainer) weekContainer.style.display = 'none';
        if (dayContainer) dayContainer.style.display = 'flex';
        if (weekNav) weekNav.style.display = 'none';
        if (dayNav) dayNav.style.display = 'flex';
        if (legendGroup) legendGroup.style.display = 'none';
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

    const dayLabels = ['THỨ 2', 'THỨ 3', 'THỨ 4', 'THỨ 5', 'THỨ 6', 'THỨ 7', 'CHỦ NHẬT'];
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
        <th class="col-shift">
            <i class="fa-regular fa-clock" style="color: #0284c7; margin-right: 4px;"></i>KHUNG GIỜ
        </th>
        ${weekDays.map(wd => `
            <th class="col-day ${wd.isToday ? 'is-today-col' : ''}">
                <div class="th-day-name">${wd.label}</div>
                <div class="th-day-date">
                    <span>${wd.displayDate}</span>
                    ${wd.isToday ? '<span class="th-today-pill">NAY</span>' : ''}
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

    const activeNurseAppts = (allNurseLoadedAppointments || []).filter(isMatchCurrentNurse).filter(a => !isAptCancelledOrRefunded(a));

    // 4. Render Body Rows (Kiểu liền mạch tràn ô 100%)
    tbody.innerHTML = shifts.map(sh => {
        const cellsHtml = weekDays.map(wd => {
            const matchedAppts = [];
            const seenApptCellKeys = new Set();
            const curNurseId = typeof getActiveNurseId === 'function' ? getActiveNurseId() : 'hong';

            activeNurseAppts.forEach(apt => {
                if (isAptCancelledOrRefunded(apt)) return;
                let sDays = [];
                if (apt.scheduleDaysJson) {
                    try {
                        const parsed = JSON.parse(apt.scheduleDaysJson);
                        if (Array.isArray(parsed) && parsed.length > 0) sDays = parsed;
                    } catch(e) {}
                }

                if (sDays.length > 0) {
                    sDays.forEach((sd, idx) => {
                        if (isAptCancelledOrRefunded(apt, sd)) return;
                        const sNurseId = String(sd.nurseId || '').trim().toLowerCase();
                        if (sNurseId && sNurseId !== 'auto' && sNurseId !== 'none' && sNurseId !== curNurseId) return;
                        const sDate = sd.date;
                        if (!sDate) return;
                        if (sDate === wd.dateStr) {
                            const exactSlot = resolveExactShiftDisplay(sd.slot || apt.timeSlot, apt, sd);
                            if (getShiftCodeFromSlot(exactSlot) === sh.code) {
                                const cellKey = `${apt.code || apt.id}_${sDate}_${sh.code}`;
                                if (!seenApptCellKeys.has(cellKey)) {
                                    seenApptCellKeys.add(cellKey);
                                    matchedAppts.push({
                                        appt: apt,
                                        date: sDate,
                                        slot: exactSlot,
                                        dayIndex: idx + 1,
                                        totalDays: sDays.length
                                    });
                                }
                            }
                        }
                    });
                } else {
                    if (isAptCancelledOrRefunded(apt, null)) return;
                    const sDate = apt.appointmentDate;
                    if (sDate === wd.dateStr) {
                        const exactSlot = resolveExactShiftDisplay(apt.timeSlot, apt);
                        if (getShiftCodeFromSlot(exactSlot) === sh.code) {
                            const cellKey = `${apt.code || apt.id}_${sDate}_${sh.code}`;
                            if (!seenApptCellKeys.has(cellKey)) {
                                seenApptCellKeys.add(cellKey);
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

            // C. Build full-cell content
            let cellContent = '';

            matchedAppts.forEach(item => {
                const a = item.appt;
                const pName = fixVietnameseEncoding(a.patientName || 'Bệnh nhân');
                const sName = fixVietnameseEncoding(a.serviceName || 'Chăm sóc tại nhà');
                const pDist = fixVietnameseEncoding(a.patientAddress || 'Đà Nẵng').split(',')[0].trim();
                const isUpcoming = (item.date > TODAY_NURSE_DATE);
                const isPast = (item.date < TODAY_NURSE_DATE);
                const isDone = isPast || (item.date === TODAY_NURSE_DATE && (a.status === 'completed' || isShiftDateTimePassed(item.date, item.slot)));

                let badgeText = isUpcoming ? 'Sắp trực' : (isDone ? 'Đã xong' : 'Đang trực');
                let badgeBg = isUpcoming ? '#dbeafe' : (isDone ? '#e2e8f0' : '#fef3c7');
                let badgeColor = isUpcoming ? '#1d4ed8' : (isDone ? '#475569' : '#b45309');

                let slotTime = resolveExactShiftDisplay(item.slot, a, null);
                if (!slotTime || !slotTime.includes(':')) {
                    slotTime = item.slot || '07:00 – 12:00';
                }

                const normCode = s => (s || '').replace(/\s*\(Buổi.*?\)/i, '').replace(/#/g, '').trim().toLowerCase();
                const curApptCode = normCode(a.code || a.id);

                let reqChange = a.changeShiftRequest;
                if (!reqChange && !a.id && !a.rawId) {
                    try {
                        const rawDb = localStorage.getItem('bbcare_appointments_db');
                        if (rawDb) {
                            const dbList = JSON.parse(rawDb);
                            const foundDb = dbList.find(x => {
                                const xc = normCode(x.code || x.id);
                                return xc === curApptCode || xc.includes(curApptCode) || curApptCode.includes(xc);
                            });
                            if (foundDb && foundDb.changeShiftRequest) reqChange = foundDb.changeShiftRequest;
                        }
                    } catch(e) {}
                }
                const hasPendingChange = (reqChange && reqChange.status === 'PENDING_NURSE');

                cellContent += `
                    <div class="nurse-appt-card-compact" onclick="openNurseTimetableShiftModal('${a.code || a.id}', '${item.date}', '${slotTime.replace(/'/g, "\\'")}');" title="Bấm để mở chi tiết ca trực: ${pName} - ${sName} (${pDist})">
                        <div class="n-card-row-1">
                            <span class="n-card-time"><i class="fa-regular fa-clock"></i> ${slotTime}</span>
                            <span class="n-card-badge" style="background: ${badgeBg}; color: ${badgeColor};">${badgeText}</span>
                        </div>
                        <div class="n-card-main-body">
                            <div class="n-card-name">${pName}</div>
                            <div class="n-card-sub"><i class="fa-solid fa-notes-medical"></i> ${sName}</div>
                            ${hasPendingChange ? `
                                <div class="n-card-change-alert">
                                    <i class="fa-solid fa-clock-rotate-left fa-spin"></i> Xin đổi: <strong>${escapeHtml(reqChange.requestedSlot || '')}</strong>
                                </div>
                            ` : ''}
                        </div>
                        <div class="n-card-loc">
                            <span class="loc-addr"><i class="fa-solid fa-location-dot"></i> ${pDist}</span>
                            <span class="loc-link">Chi tiết &rarr;</span>
                        </div>
                    </div>
                `;
            });

            matchedBusy.forEach(b => {
                const isAll = (b.busyType === 'ALL_SHIFT');
                const timeStr = isAll ? 'Nghỉ cả buổi' : `${b.startTime} – ${b.endTime}`;
                const noteStr = b.note ? fixVietnameseEncoding(b.note) : 'Bận việc riêng';
                cellContent += `
                    <div class="nurse-busy-card-compact" title="${noteStr}">
                        <div class="busy-card-top">
                            <span class="busy-card-time">
                                <i class="fa-solid fa-mug-hot"></i> ${timeStr}
                            </span>
                            <button type="button" class="busy-card-del" onclick="event.stopPropagation(); deleteNurseBusyScheduleItem(${b.id})" title="Xóa giờ nghỉ / Mở lại rảnh">✕</button>
                        </div>
                        <div class="busy-card-note">
                            ${noteStr}
                        </div>
                    </div>
                `;
            });

            if (matchedAppts.length === 0 && matchedBusy.length === 0) {
                cellContent = `
                    <div class="full-grid-slot free" onclick="quickToggleNurseBusySlot(${wd.dow}, '${sh.code}')" title="Buổi này đang RẢNH (Nhấn để báo bận)">
                        <i class="fa-solid fa-check"></i>
                        <span>Rảnh</span>
                    </div>
                `;
            }

            return `
                <td class="col-day ${wd.isToday ? 'is-today-col' : ''}">
                    <div class="cell-full-wrap">
                        ${cellContent}
                    </div>
                </td>
            `;
        }).join('');

        return `
            <tr>
                <td class="col-shift">
                    <div class="shift-col-title">${sh.label}</div>
                    <div class="shift-col-sub">${sh.sub}</div>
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
            if (typeof renderNurseWeeklyTimetable === 'function') renderNurseWeeklyTimetable();
        } else if (tabId === 'tab-dashboard') {
            if (typeof renderNurseDashboardBanner === 'function') renderNurseDashboardBanner();
        } else if (tabId === 'tab-busy-schedule') {
            if (typeof loadNurseBusySchedules === 'function') loadNurseBusySchedules();
        }
    };
    if (typeof loadNurseBusySchedules === 'function') loadNurseBusySchedules();
    if (typeof renderNurseWeeklyTimetable === 'function') renderNurseWeeklyTimetable();
    console.log("BBCare Nurse Portal: Sẵn sàng");
});

// Chạy khởi tạo an toàn nếu DOM đã sẵn sàng (tránh treo spinner khi chuyển trang/reload)
if (document.readyState === 'complete' || document.readyState === 'interactive') {
    setTimeout(function() {
        initNurseTodayDate();
        if (typeof loadNurseRealAppointments === 'function') loadNurseRealAppointments();
        if (typeof renderNurseWeeklyTimetable === 'function') renderNurseWeeklyTimetable();
        if (typeof checkIncomingLiveNurseRequest === 'function') checkIncomingLiveNurseRequest();
    }, 150);
}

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
                    <td class="col-day">
                        <div class="cell-full-wrap">
                            <div class="full-grid-slot free" onclick="quickToggleNurseBusySlot(${dow}, '${sh.code}')" title="Buổi này đang RẢNH (Nhấn để chuyển sang BẬN)">
                                <i class="fa-solid fa-check"></i>
                                <span>Rảnh</span>
                            </div>
                        </div>
                    </td>
                `;
            }

            const badges = matched.map(m => {
                const isAll = (m.busyType === 'ALL_SHIFT');
                const text = isAll ? 'Bận cả buổi' : `${m.startTime} – ${m.endTime}`;
                const icon = isAll ? '<i class="fa-solid fa-circle-minus"></i>' : '<i class="fa-regular fa-clock"></i>';
                const cls = isAll ? 'busy-shift' : 'busy-time';
                const rawNote = m.note ? fixVietnameseEncoding(m.note) : '';
                const showNote = rawNote && rawNote !== 'Báo bận nhanh cả buổi' && rawNote !== 'Bận việc riêng';
                return `
                    <div class="full-grid-slot ${cls}" title="${escapeHtml(rawNote || text)}">
                        <div class="busy-slot-content">
                            <span class="busy-slot-label">${icon} ${text}</span>
                            ${showNote ? `<span class="busy-slot-subnote">${escapeHtml(rawNote)}</span>` : ''}
                        </div>
                        <button type="button" class="busy-slot-remove-btn" onclick="event.stopPropagation(); deleteNurseBusyScheduleItem(${m.id})" title="Xóa giờ nghỉ / Mở lại rảnh">✕</button>
                    </div>
                `;
            }).join('');

            return `
                <td class="col-day">
                    <div class="cell-full-wrap">
                        ${badges}
                    </div>
                </td>
            `;
        }).join('');

        return `
            <tr>
                <td class="col-shift">
                    <div class="shift-col-title">${sh.label}</div>
                    <div class="shift-col-sub">${sh.sub}</div>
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
    if (!confirm('Bạn có chắc muốn xóa lịch bận này và mở lại trạng thái RẢNH?')) return;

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
                showToast('Đã xóa lịch bận, mở lại trạng thái Rảnh!', 'success');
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

// Lắng nghe tín hiệu thời gian thực từ tab Khách Hàng đặt ca (0ms delay - kiểm tra điều kiện lịch rảnh trước khi báo chuông/hiển thị)
window.addEventListener('storage', function(e) {
    if (e.key === 'bbcare_live_nurse_request' || e.key === 'bbcare_new_booking_timestamp' || e.key === 'bbcare_live_nurse_request_event') {
        checkIncomingLiveNurseRequest();
    }
});


async function openNursePastShiftsModal() {
    const modal = document.getElementById('nursePastShiftsModal');
    const container = document.getElementById('nursePastShiftsListContainer');
    if (!modal || !container) return;

    container.innerHTML = '<div style="text-align:center;padding:30px;color:#64748b;"><i class="fa-solid fa-spinner fa-spin"></i> Đang tải lịch sử ca trực...</div>';
    openModal('nursePastShiftsModal');

    try {
        const res = await fetch('/api/appointments');
        let allAppts = [];
        if (res.ok) allAppts = await res.json() || [];

        const curNurseId = getActiveNurseId();
        const myAppts = allAppts.filter(isMatchCurrentNurse);

        const pastList = [];
        const seenKeys = new Set();

        myAppts.forEach(apt => {
            const isCancelled = isAptCancelledOrRefunded(apt);
            let scheduleDays = [];
            if (apt.scheduleDaysJson) {
                try {
                    const parsed = JSON.parse(apt.scheduleDaysJson);
                    if (Array.isArray(parsed) && parsed.length > 0) scheduleDays = parsed;
                } catch(e) {}
            }

            if (scheduleDays.length > 0) {
                scheduleDays.forEach((sd, idx) => {
                    const sNurseId = String(sd.nurseId || '').toLowerCase();
                    if (sNurseId && sNurseId !== 'auto' && sNurseId !== 'none' && sNurseId !== curNurseId) return;
                    const sDate = sd.date || apt.appointmentDate;
                    const sSlot = sd.slot || apt.timeSlot;
                    const isPassed = typeof isShiftDateTimePassed === 'function' ? isShiftDateTimePassed(sDate, sSlot) : (sDate < TODAY_NURSE_DATE);
                    if (isCancelled || isPassed || apt.status === 'completed' || sd.status === 'completed') {
                        const shiftKey = `${apt.code || apt.id}_${sDate}_${sSlot}`;
                        if (seenKeys.has(shiftKey)) return;
                        seenKeys.add(shiftKey);
                        pastList.push({
                            id: apt.id,
                            code: `${apt.code || ('#BK-' + apt.id)} (Buổi ${idx+1}/${scheduleDays.length})`,
                            rawCode: apt.code || ('#BK-' + apt.id),
                            patientName: (typeof fixVietnameseEncoding === 'function') ? fixVietnameseEncoding(apt.patientName || 'Bệnh nhân') : (apt.patientName || 'Bệnh nhân'),
                            phone: apt.patientPhone || '0905 123 456',
                            address: (typeof fixVietnameseEncoding === 'function') ? fixVietnameseEncoding(apt.patientAddress || 'Đà Nẵng') : (apt.patientAddress || 'Đà Nẵng'),
                            serviceName: (typeof fixVietnameseEncoding === 'function') ? fixVietnameseEncoding(apt.serviceName || 'Chăm sóc tại nhà') : (apt.serviceName || 'Chăm sóc tại nhà'),
                            date: sDate,
                            slot: sSlot,
                            status: isCancelled ? 'cancelled' : 'completed',
                            rating: apt.rating,
                            review: apt.review,
                            reviewDate: apt.reviewDate,
                            nurseNotes: apt.nurseNotes
                        });
                    }
                });
            } else {
                const sDate = apt.appointmentDate;
                const sSlot = apt.timeSlot;
                const isPassed = typeof isShiftDateTimePassed === 'function' ? isShiftDateTimePassed(sDate, sSlot) : (sDate < TODAY_NURSE_DATE);
                if (isCancelled || isPassed || apt.status === 'completed') {
                    const shiftKey = `${apt.code || apt.id}_${sDate}_${sSlot}`;
                    if (seenKeys.has(shiftKey)) return;
                    seenKeys.add(shiftKey);
                    pastList.push({
                        id: apt.id,
                        code: apt.code || ('#BK-' + apt.id),
                        rawCode: apt.code || ('#BK-' + apt.id),
                        patientName: (typeof fixVietnameseEncoding === 'function') ? fixVietnameseEncoding(apt.patientName || 'Bệnh nhân') : (apt.patientName || 'Bệnh nhân'),
                        phone: apt.patientPhone || '0905 123 456',
                        address: (typeof fixVietnameseEncoding === 'function') ? fixVietnameseEncoding(apt.patientAddress || 'Đà Nẵng') : (apt.patientAddress || 'Đà Nẵng'),
                        serviceName: (typeof fixVietnameseEncoding === 'function') ? fixVietnameseEncoding(apt.serviceName || 'Chăm sóc tại nhà') : (apt.serviceName || 'Chăm sóc tại nhà'),
                        date: sDate,
                        slot: sSlot,
                        status: isCancelled ? 'cancelled' : 'completed',
                        rating: apt.rating,
                        review: apt.review,
                        reviewDate: apt.reviewDate,
                        nurseNotes: apt.nurseNotes
                    });
                }
            }
        });

        pastList.sort((a, b) => (b.date || '').localeCompare(a.date || ''));

        if (pastList.length === 0) {
            container.innerHTML = `
                <div style="text-align:center;padding:40px 20px;background:#f8fafc;border:1.5px dashed #cbd5e1;border-radius:14px;">
                    <i class="fa-solid fa-clock-rotate-left" style="font-size:36px;color:#94a3b8;margin-bottom:10px;display:block;"></i>
                    <h4 style="font-size:15px;font-weight:800;color:#334155;margin:0 0 6px 0;">Chưa có ca trực nào đã kết thúc</h4>
                    <p style="font-size:13px;color:#64748b;margin:0;">Các ca trực sau khi kết thúc giờ làm hoặc qua ngày sẽ tự động được lưu trữ tại đây.</p>
                </div>
            `;
            return;
        }

        container.innerHTML = pastList.map(item => {
            const isCancelled = (item.status === 'cancelled');
            const statusBadge = isCancelled
                ? `<span style="background:#fef2f2;color:#dc2626;border:1px solid #fecaca;font-size:11.5px;font-weight:800;padding:3px 10px;border-radius:20px;"><i class="fa-solid fa-ban"></i> ĐÃ HỦY</span>`
                : `<span style="background:#ecfdf5;color:#047857;border:1px solid #a7f3d0;font-size:11.5px;font-weight:800;padding:3px 10px;border-radius:20px;"><i class="fa-solid fa-circle-check"></i> ĐÃ HOÀN TẤT</span>`;

            const hasReview = item.rating && item.rating > 0;
            const reviewHtml = hasReview ? `
                <div style="background:#fffbeb;border:1px solid #fef3c7;border-radius:9px;padding:8px 12px;margin-top:10px;">
                    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:4px;">
                        <span style="font-size:12px;font-weight:800;color:#92400e;"><i class="fa-solid fa-star" style="color:#f59e0b;"></i> Đánh giá của gia đình: ${item.rating}/5★</span>
                        <span style="font-size:11px;color:#b45309;">${item.reviewDate || ''}</span>
                    </div>
                    <div style="font-size:12.5px;color:#451a03;font-style:italic;">"${escapeHtml(item.review || 'Rất hài lòng')}"</div>
                </div>
            ` : '';

            return `
                <div style="background:#ffffff;border:1.5px solid #e2e8f0;border-radius:14px;padding:16px;margin-bottom:12px;box-shadow:0 2px 6px rgba(0,0,0,0.03);">
                    <div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:8px;margin-bottom:10px;">
                        <div>
                            <div style="display:flex;align-items:center;gap:8px;">
                                <span style="font-size:12px;font-weight:900;color:#0284c7;background:#e0f2fe;padding:2px 8px;border-radius:6px;">${item.code}</span>
                                <span style="font-size:14px;font-weight:800;color:#0f172a;">${escapeHtml(item.serviceName)}</span>
                            </div>
                            <div style="font-size:12px;color:#64748b;font-weight:600;margin-top:4px;">
                                <i class="fa-regular fa-calendar" style="color:#0284c7;margin-right:4px;"></i>Ngày: <strong>${item.date}</strong>
                                <span style="margin:0 6px;color:#cbd5e1;">•</span>
                                <i class="fa-regular fa-clock" style="color:#0284c7;margin-right:4px;"></i><strong>${item.slot}</strong>
                            </div>
                        </div>
                        <div style="display:flex;align-items:center;gap:8px;">
                            ${statusBadge}
                            <button type="button" title="Xóa ca này khỏi lịch sử" onclick="deleteNurseShift('${item.rawCode}', ${item.id})" style="background:#fee2e2;color:#ef4444;border:1px solid #fca5a5;border-radius:50%;width:28px;height:28px;display:flex;align-items:center;justify-content:center;cursor:pointer;font-size:13px;transition:all .15s ease;">
                                <i class="fa-solid fa-xmark"></i>
                            </button>
                        </div>
                    </div>
                    <div style="background:#f8fafc;border-radius:8px;padding:8px 12px;font-size:12.5px;color:#334155;">
                        <div><strong>Bệnh nhân:</strong> ${escapeHtml(item.patientName)} • <strong>SĐT:</strong> ${item.phone}</div>
                        <div><strong>Địa chỉ:</strong> ${escapeHtml(item.address)}</div>
                    </div>
                    ${reviewHtml}
                </div>
            `;
        }).join('');
    } catch(err) {
        container.innerHTML = '<div style="text-align:center;padding:20px;color:#ef4444;">Lỗi khi tải lịch sử ca trực: ' + err.message + '</div>';
    }
}
window.openNursePastShiftsModal = openNursePastShiftsModal;

async function deleteNurseShift(code, id) {
    if (!confirm('Bạn có chắc chắn muốn xóa ca trực này khỏi hệ thống không?')) return;
    try {
        const url = code ? ('/api/appointments/code/' + encodeURIComponent(code)) : ('/api/appointments/' + id);
        const res = await fetch(url, { method: 'DELETE' });
        if (res.ok) {
            if (typeof showToast === 'function') showToast('Đã xóa ca trực thành công!', 'success');
            else alert('Đã xóa ca trực thành công!');
            await loadNurseRealAppointments();
            openNursePastShiftsModal();
            renderNurseWeeklyStrip();
            renderNurseActiveShiftCard(currentNurseSelectedDate || TODAY_NURSE_DATE);
            renderNurseWeeklyTimetable();
        } else {
            alert('Không thể xóa ca trực. Vui lòng thử lại!');
        }
    } catch(e) {
        console.error('Lỗi khi xóa ca trực:', e);
    }
}
window.deleteNurseShift = deleteNurseShift;

/* =========================================================
   PHẢN HỒI YÊU CẦU ĐỔI GIỜ TRỰC TỪ KHÁCH HÀNG (USER <-> NURSE)
========================================================= */
async function nurseRespondChangeShift(code, isAccepted, optionalReq) {
    if (!code && window._activeNursePopupShiftReq) {
        code = window._activeNursePopupShiftReq.code;
    }
    if (!code) return;
    const cleanCode = code.replace(/\s*\(Buổi.*?\)/i, '').replace(/#/g, '').trim();
    const normCode = s => (s || '').replace(/\s*\(Buổi.*?\)/i, '').replace(/#/g, '').replace(/^bk-/i, '').trim().toLowerCase();
    const targetC = normCode(code);

    // 1. Tìm thông tin ca hẹn và đề xuất đổi lịch từ tất cả nguồn khả dụng
    let req = optionalReq || null;
    let apptFound = null;

    // A. Kiểm tra từ Popup đang mở
    if (!req && window._activeNursePopupShiftReq) {
        const apC = normCode(window._activeNursePopupShiftReq.code || window._activeNursePopupShiftReq.cleanCode);
        if (apC === targetC || apC.includes(targetC) || targetC.includes(apC)) {
            req = window._activeNursePopupShiftReq.req;
            apptFound = window._activeNursePopupShiftReq.apt;
        }
    }

    // B. Kiểm tra danh sách _latestNursePendingChangeRequests
    if (!req && Array.isArray(window._latestNursePendingChangeRequests)) {
        const pFound = window._latestNursePendingChangeRequests.find(p => {
            const pc = normCode(p.apt?.code || p.apt?.id);
            return pc === targetC || pc.includes(targetC) || targetC.includes(pc);
        });
        if (pFound) {
            req = pFound.req;
            if (!apptFound) apptFound = pFound.apt;
        }
    }

    // C. Kiểm tra trong allNurseLoadedAppointments
    if (Array.isArray(allNurseLoadedAppointments)) {
        const found = allNurseLoadedAppointments.find(a => {
            const ac = normCode(a.code || a.id);
            return ac === targetC || ac.includes(targetC) || targetC.includes(ac);
        });
        if (found) {
            if (!apptFound) apptFound = found;
            if (!req && found.changeShiftRequest) req = found.changeShiftRequest;
            if (!req && found.changeShiftRequestJson) {
                try { req = JSON.parse(found.changeShiftRequestJson); } catch(e) {}
            }
        }
    }

    // D. Kiểm tra trong scheduleDays của ca trực
    if (!req && apptFound) {
        let days = apptFound.scheduleDays;
        if (!days && apptFound.scheduleDaysJson) {
            try { days = JSON.parse(apptFound.scheduleDaysJson); } catch(e) {}
        }
        if (Array.isArray(days)) {
            const dReq = days.find(d => d.changeShiftRequest);
            if (dReq) req = dReq.changeShiftRequest;
        }
    }

    // E. Kiểm tra trong localStorage bbcare_appointments_db
    if (!req) {
        try {
            const raw = localStorage.getItem('bbcare_appointments_db');
            if (raw) {
                const list = JSON.parse(raw);
                const found = list.find(x => {
                    const xc = normCode(x.code || x.id);
                    return xc === targetC || xc.includes(targetC) || targetC.includes(xc);
                });
                if (found) {
                    if (!apptFound) apptFound = found;
                    if (found.changeShiftRequest) req = found.changeShiftRequest;
                    if (!req && found.changeShiftRequestJson) {
                        try { req = JSON.parse(found.changeShiftRequestJson); } catch(e) {}
                    }
                }
            }
        } catch(e) {}
    }

    // F. Kiểm tra trong bbcare_shift_change_event
    if (!req) {
        try {
            const evtRaw = localStorage.getItem('bbcare_shift_change_event');
            if (evtRaw) {
                const evt = JSON.parse(evtRaw);
                const evC = normCode(evt.code);
                if ((evC === targetC || evC.includes(targetC) || targetC.includes(evC)) && evt.changeShiftRequest) {
                    req = evt.changeShiftRequest;
                    if (!apptFound && evt.appt) apptFound = evt.appt;
                }
            }
        } catch(e) {}
    }

    // G. Kiểm tra trong bbcare_appointments_history_an
    if (!req) {
        try {
            const anRaw = localStorage.getItem('bbcare_appointments_history_an');
            if (anRaw) {
                const anList = JSON.parse(anRaw);
                const found = anList.find(x => normCode(x.code || x.id) === targetC);
                if (found) {
                    if (!apptFound) apptFound = found;
                    if (found.changeShiftRequest) req = found.changeShiftRequest;
                }
            }
        } catch(e) {}
    }

    if (!apptFound && req) {
        apptFound = {
            code: cleanCode.startsWith('#') ? cleanCode : ('#' + cleanCode),
            appointmentDate: req.requestedDate,
            timeSlot: req.requestedSlot,
            patientName: req.patientName || 'Khách hàng'
        };
    }

    if (!req) {
        alert('Không tìm thấy thông tin đề xuất đổi lịch cho ca này.');
        return;
    }

    if (isAccepted) {
        let newDate = req.requestedDate || (apptFound ? apptFound.appointmentDate : '');
        let newSlot = req.requestedSlot || (apptFound ? apptFound.timeSlot : '');
        let notes = req.notes || (apptFound ? apptFound.reason : '');
        const acceptedReq = {
            ...req,
            status: 'ACCEPTED',
            respondedAt: Date.now()
        };

        const toSafeJson = obj => JSON.stringify(obj).replace(/[\u007F-\uFFFF]/g, c => '\\u' + ('0000' + c.charCodeAt(0).toString(16)).slice(-4));
        const isPackageChange = (req.type === 'PACKAGE_CHANGE' || req.isPackageChange);

        let updatedScheduleDaysJson = apptFound ? apptFound.scheduleDaysJson : null;
        let parsedDays = null;

        if (isPackageChange && req.proposedScheduleDays && Array.isArray(req.proposedScheduleDays) && req.proposedScheduleDays.length > 0) {
            // Dùng trực tiếp lộ trình mới đã tính toán chính xác, tuyệt đối không dịch chuyển thêm lần 2!
            parsedDays = req.proposedScheduleDays.map(sd => {
                const copy = { ...sd };
                delete copy.changeShiftRequest;
                return copy;
            });
            newDate = parsedDays[0].date;
            if (req.requestedSlot && req.requestedSlot !== 'KEEP') {
                newSlot = req.requestedSlot;
            } else if (parsedDays[0].slot) {
                newSlot = parsedDays[0].slot;
            }
        } else {
            if (apptFound && apptFound.scheduleDaysJson) {
                try {
                    parsedDays = JSON.parse(apptFound.scheduleDaysJson);
                } catch(e) {}
            }
            if (!parsedDays && apptFound && Array.isArray(apptFound.scheduleDays)) {
                parsedDays = apptFound.scheduleDays;
            }

            if (Array.isArray(parsedDays) && parsedDays.length > 0) {
                if (isPackageChange) {
                    // Đổi toàn bộ các buổi chưa hoàn thành trong gói một lần duy nhất
                    parsedDays.forEach(sd => {
                        if (sd.status !== 'completed') {
                            if (req.requestedSlot && req.requestedSlot !== 'KEEP') {
                                sd.slot = req.requestedSlot;
                            }
                            if (req.shiftDays > 0 && sd.date) {
                                const d = new Date(sd.date);
                                d.setDate(d.getDate() + req.shiftDays);
                                sd.date = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
                                sd.label = `Buổi ${sd.dayIndex} (${sd.date})`;
                            }
                        }
                        delete sd.changeShiftRequest;
                    });
                    newDate = parsedDays[0].date;
                    if (req.requestedSlot && req.requestedSlot !== 'KEEP') {
                        newSlot = req.requestedSlot;
                    }
                } else {
                    const targetDay = parsedDays.find(d => d.changeShiftRequest || (req.oldDate && d.date === req.oldDate) || (req.dayIndex && d.dayIndex === req.dayIndex) || d.date === newDate) || parsedDays[0];
                    if (targetDay) {
                        targetDay.date = newDate;
                        targetDay.slot = newSlot;
                        targetDay.label = `${newDate} (${newSlot})`;
                    }
                    parsedDays.forEach(sd => {
                        delete sd.changeShiftRequest;
                    });
                }
            }
        }

        if (Array.isArray(parsedDays) && parsedDays.length > 0) {
            parsedDays.forEach(sd => {
                delete sd.changeShiftRequest;
            });
            updatedScheduleDaysJson = toSafeJson(parsedDays);
            if (apptFound) {
                apptFound.scheduleDays = parsedDays;
                apptFound.scheduleDaysJson = updatedScheduleDaysJson;
            }
        }

        // 1. Cập nhật xuống SQL Server qua API (xóa bỏ changeShiftRequestJson vì đã hoàn tất duyệt)
        try {
            await fetch('/api/appointments/update-by-code', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    code: cleanCode,
                    newDate: newDate,
                    newSlot: newSlot,
                    notes: notes,
                    scheduleDaysJson: updatedScheduleDaysJson,
                    changeShiftRequestJson: null
                })
            });
        } catch(err) {
            console.warn('Lỗi gọi API update ca trực:', err);
        }

        // 2. Cập nhật trong allNurseLoadedAppointments
        if (apptFound) {
            apptFound.appointmentDate = newDate;
            apptFound.timeSlot = newSlot;
            delete apptFound.changeShiftRequest;
            apptFound.changeShiftRequestJson = null;
        }

        // 3. Cập nhật trong localStorage bbcare_appointments_db
        try {
            const raw = localStorage.getItem('bbcare_appointments_db');
            if (raw) {
                let list = JSON.parse(raw);
                const target = list.find(x => normCode(x.code || x.id) === targetC);
                if (target) {
                    target.appointmentDate = newDate;
                    target.dateStr = newDate;
                    target.timeSlot = newSlot;
                    target.timeRange = newSlot;
                    target.time = `${newDate.split('-').reverse().join('/')} (${newSlot})`;
                    delete target.changeShiftRequest;
                    target.changeShiftRequestJson = null;
                    if (Array.isArray(parsedDays) && parsedDays.length > 0) {
                        target.scheduleDays = parsedDays;
                    }
                    localStorage.setItem('bbcare_appointments_db', JSON.stringify(list));
                }
            }
        } catch(e) {}

        // 4. Cập nhật mọi danh sách ca hẹn khách hàng trong localStorage (xóa bỏ hẳn badge đổi ca)
        try {
            Object.keys(localStorage).forEach(k => {
                if (k.startsWith('bbcare_appointments_history_') || k.startsWith('bbcare_appointments_db')) {
                    const custRaw = localStorage.getItem(k);
                    if (custRaw) {
                        try {
                            let cList = JSON.parse(custRaw);
                            if (Array.isArray(cList)) {
                                const cTarget = cList.find(x => normCode(x.code || x.id) === targetC);
                                if (cTarget) {
                                    cTarget.dateStr = newDate;
                                    cTarget.timeRange = newSlot;
                                    cTarget.time = `${newDate.split('-').reverse().join('/')} (${newSlot})`;
                                    delete cTarget.changeShiftRequest;
                                    cTarget.changeShiftRequestJson = null;
                                    if (Array.isArray(parsedDays) && parsedDays.length > 0) {
                                        cTarget.scheduleDays = parsedDays;
                                    }
                                    localStorage.setItem(k, JSON.stringify(cList));
                                }
                            }
                        } catch(_) {}
                    }
                }
            });
        } catch(e) {}

        // 5. Phát tín hiệu qua storage event cho các tab khác (Customer Portal, Staff Portal)
        try {
            localStorage.setItem('bbcare_shift_change_response', JSON.stringify({
                code: cleanCode,
                status: 'ACCEPTED',
                newDate: newDate,
                newSlot: newSlot,
                isPackageChange: isPackageChange,
                time: Date.now()
            }));
            localStorage.setItem('bbcare_appointments_sync_trigger', Date.now());
            if (typeof BroadcastChannel !== 'undefined') {
                new BroadcastChannel('bbcare_nurse_sync').postMessage({
                    type: 'SHIFT_CHANGE_RESPONSE',
                    code: cleanCode,
                    status: 'ACCEPTED',
                    newDate: newDate,
                    newSlot: newSlot,
                    isPackageChange: isPackageChange,
                    time: Date.now()
                });
            }
        } catch(e) {}

        if (typeof showToast === 'function') {
            showToast(isPackageChange ? `✅ Đã đồng ý nhận toàn bộ gói #${cleanCode}! Lộ trình mới đã cập nhật vào lịch làm việc.` : `✅ Đã đồng ý đổi ca trực #${cleanCode} sang ${newDate} (${newSlot}) thành công!`, 'success');
        } else {
            alert(isPackageChange ? `✅ Đã đồng ý nhận toàn bộ gói #${cleanCode}!` : `✅ Đã đồng ý đổi ca trực #${cleanCode} sang ${newDate} (${newSlot}) thành công!`);
        }

        // Đóng popup modal và xóa bỏ khỏi banner thông báo ngay lập tức
        const m = document.getElementById('nurseShiftChangePopupModal');
        if (m) m.remove();
        if (Array.isArray(window._latestNursePendingChangeRequests)) {
            window._latestNursePendingChangeRequests = window._latestNursePendingChangeRequests.filter(p => normCode(p.apt.code || p.apt.id) !== targetC);
        }

        // Tự động chuyển lịch sang ngày mới và vẽ lại
        currentNurseSelectedDate = newDate;
        await loadNurseRealAppointments();
        renderNurseWeeklyStrip();
        renderNurseActiveShiftCard(currentNurseSelectedDate);
        renderNurseWeeklyTimetable();
        renderNurseDashboardBanner();

    } else {
        if (!confirm('Bạn có chắc chắn muốn từ chối yêu cầu đổi giờ này không?\nCa trực sẽ tiếp tục giữ nguyên theo thời gian ban đầu.')) {
            return;
        }

        const rejectedReq = {
            ...req,
            status: 'REJECTED',
            respondedAt: Date.now()
        };

        try {
            await fetch('/api/appointments/update-by-code', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    code: cleanCode,
                    changeShiftRequestJson: JSON.stringify(rejectedReq)
                })
            });
        } catch(err) {
            console.warn('Lỗi gọi API từ chối đổi ca:', err);
        }

        if (apptFound) {
            apptFound.changeShiftRequest = rejectedReq;
            apptFound.changeShiftRequestJson = JSON.stringify(rejectedReq);
        }

        try {
            const raw = localStorage.getItem('bbcare_appointments_db');
            if (raw) {
                let list = JSON.parse(raw);
                const target = list.find(x => normCode(x.code || x.id) === targetC);
                if (target) {
                    target.changeShiftRequest = rejectedReq;
                    localStorage.setItem('bbcare_appointments_db', JSON.stringify(list));
                }
            }
        } catch(e) {}

        try {
            Object.keys(localStorage).forEach(k => {
                if (k.startsWith('bbcare_appointments_history_') || k.startsWith('bbcare_appointments_db')) {
                    const custRaw = localStorage.getItem(k);
                    if (custRaw) {
                        try {
                            let cList = JSON.parse(custRaw);
                            if (Array.isArray(cList)) {
                                const cTarget = cList.find(x => normCode(x.code || x.id) === targetC);
                                if (cTarget) {
                                    cTarget.changeShiftRequest = rejectedReq;
                                    localStorage.setItem(k, JSON.stringify(cList));
                                }
                            }
                        } catch(_) {}
                    }
                }
            });
        } catch(e) {}

        try {
            localStorage.setItem('bbcare_shift_change_response', JSON.stringify({
                code: cleanCode,
                status: 'REJECTED',
                time: Date.now()
            }));
            localStorage.setItem('bbcare_appointments_sync_trigger', Date.now());
        } catch(e) {}

        if (typeof showToast === 'function') {
            showToast('Đã từ chối đề xuất đổi giờ. Ca trực tiếp tục theo lịch ban đầu.', 'info');
        } else {
            alert('Đã từ chối đề xuất đổi giờ. Ca trực tiếp tục theo lịch ban đầu.');
        }

        await loadNurseRealAppointments();
        renderNurseActiveShiftCard(currentNurseSelectedDate || TODAY_NURSE_DATE);
        renderNurseWeeklyTimetable();
        renderNurseDashboardBanner();
    }
}
window.nurseRespondChangeShift = nurseRespondChangeShift;

/* =========================================================
   Y TÁ BÁO BẬN ĐỘT XUẤT / ĐỔI Y TÁ (GỬI VỀ STAFF, KHÔNG GỬI USER)
========================================================= */
window.nurseRequestEmergencyLeave = async function(code, patientName, dateStr) {
    if (!code) return;
    const cleanCode = String(code).replace(/\s*\(Buổi.*?\)/i, '').replace(/#/g, '').trim();
    const reason = prompt(`Nhập lý do báo bận đột xuất cho ca của ${patientName || 'bệnh nhân'} (ví dụ: Sốt cao, sự cố gia đình, tai nạn...):`);
    if (!reason || !reason.trim()) return;

    if (!confirm(`Hệ thống sẽ chuyển yêu cầu này trực tiếp đến CỔNG STAFF ĐIỀU HÀNH để Staff sắp xếp Điều dưỡng khác thay thế ngay, KHÔNG hủy ca hay báo từ chối cho bệnh nhân.\n\nBạn xác nhận muốn gửi yêu cầu đổi Y tá về Staff?`)) {
        return;
    }

    const nName = getActiveNurseName();
    const nId = getActiveNurseId();

    try {
        const raw = localStorage.getItem('bbcare_appointments_db');
        if (raw) {
            let list = JSON.parse(raw);
            const target = list.find(x => {
                const xc = String(x.code || '').replace(/\s*\(Buổi.*?\)/i, '').replace(/#/g, '').trim().toLowerCase();
                return xc === cleanCode.toLowerCase() || String(x.id) === cleanCode;
            });
            if (target) {
                target.needBackupNurse = true;
                target.status = 'PENDING_STAFF_REASSIGN';
                target.emergencyReason = reason.trim();
                target.emergencyNurseName = nName;
                target.emergencyRequestedAt = Date.now();
                localStorage.setItem('bbcare_appointments_db', JSON.stringify(list));
            }
        }
    } catch(e) {}

    try {
        await fetch('/api/appointments/update-by-code', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                code: cleanCode,
                status: 'PENDING_STAFF_REASSIGN',
                notes: `[ĐĐ ${nName} BÁO BẬN CẦN STAFF ĐỔI Y TÁ: ${reason.trim()}]`
            })
        }).catch(console.warn);
    } catch(e) {}

    try {
        const payload = {
            type: 'NURSE_EMERGENCY_REASSIGN',
            code: cleanCode,
            nurseId: nId,
            nurseName: nName,
            patientName: patientName,
            date: dateStr,
            reason: reason.trim(),
            time: Date.now()
        };
        let emRequests = [];
        try {
            const raw = localStorage.getItem('bbcare_emergency_nurse_requests');
            if (raw) emRequests = JSON.parse(raw);
        } catch(e) {}
        emRequests = emRequests.filter(x => String(x.code).replace(/#/g,'').toLowerCase() !== cleanCode.toLowerCase());
        emRequests.unshift(payload);
        localStorage.setItem('bbcare_emergency_nurse_requests', JSON.stringify(emRequests));

        localStorage.setItem('bbcare_emergency_nurse_event', JSON.stringify(payload));
        localStorage.setItem('bbcare_appointments_sync_trigger', String(Date.now()));
        if (typeof BroadcastChannel !== 'undefined') {
            new BroadcastChannel('bbcare_nurse_sync').postMessage(payload);
        }
    } catch(e) {}

    showToast(`⚠️ Đã gửi yêu cầu về Cổng Staff! Staff sẽ điều phối Y tá dự phòng tiếp quản ca của ${patientName || 'bệnh nhân'}.`, 'warning');
    await loadNurseRealAppointments();
    renderNurseActiveShiftCard(currentNurseSelectedDate || TODAY_NURSE_DATE);
    renderNurseWeeklyTimetable();
};
window.nurseReportEmergencyReassign = window.nurseRequestEmergencyLeave;

/* =========================================================
   XỬ LÝ SỰ KIỆN ĐỔI GIỜ TỨC THỜI TỪ KHÁCH HÀNG (0ms REALTIME)
========================================================= */
async function handleIncomingShiftChangeRequest(data) {
    if (!data || !data.code) return;
    const cleanC = String(data.code).replace(/\s*\(Buổi.*?\)/i, '').replace(/#/g, '').trim().toLowerCase();

    const matchCode = (itemCode) => {
        const c = String(itemCode || '').replace(/\s*\(Buổi.*?\)/i, '').replace(/#/g, '').trim().toLowerCase();
        return c === cleanC || c.includes(cleanC) || cleanC.includes(c);
    };

    // KIỂM TRA ĐIỀU DƯỠNG PHỤ TRÁCH:
    // Nếu ca trực thuộc về điều dưỡng khác (ví dụ ca của Ánh Hồng mà tab này là Minh),
    // Tuyệt đối không can thiệp, không reload giao diện, và không hiển thị pop-up làm phiền!
    let targetApt = (allNurseLoadedAppointments || []).find(a => matchCode(a.code || a.id)) || data.appt;
    if (targetApt && typeof isMatchCurrentNurse === 'function' && !isMatchCurrentNurse(targetApt)) {
        return;
    }

    // 1. Cập nhật tức thời vào mảng in-memory allNurseLoadedAppointments
    if (Array.isArray(allNurseLoadedAppointments)) {
        const found = allNurseLoadedAppointments.find(a => matchCode(a.code || a.id));
        if (found) {
            found.changeShiftRequest = data.changeShiftRequest || {
                type: data.type === 'PACKAGE_CHANGE_REQUEST' ? 'PACKAGE_CHANGE' : 'SINGLE_CHANGE',
                isPackageChange: !!data.isPackageChange,
                requestedDate: data.requestedDate,
                requestedSlot: data.requestedSlot,
                shiftDays: data.shiftDays || 0,
                priceDiff: data.priceDiff || 0,
                payMethod: data.payMethod || 'VIETQR',
                notes: data.notes || '',
                status: 'PENDING_NURSE',
                requestedAt: data.time || Date.now()
            };
        }
    }

    // 2. Cập nhật localStorage bbcare_appointments_db
    try {
        const raw = localStorage.getItem('bbcare_appointments_db');
        if (raw) {
            let list = JSON.parse(raw);
            const found = list.find(a => matchCode(a.code || a.id));
            if (found) {
                found.changeShiftRequest = data.changeShiftRequest || {
                    type: data.type === 'PACKAGE_CHANGE_REQUEST' ? 'PACKAGE_CHANGE' : 'SINGLE_CHANGE',
                    isPackageChange: !!data.isPackageChange,
                    requestedDate: data.requestedDate,
                    requestedSlot: data.requestedSlot,
                    shiftDays: data.shiftDays || 0,
                    priceDiff: data.priceDiff || 0,
                    payMethod: data.payMethod || 'VIETQR',
                    notes: data.notes || '',
                    status: 'PENDING_NURSE',
                    requestedAt: data.time || Date.now()
                };
                localStorage.setItem('bbcare_appointments_db', JSON.stringify(list));
            }
        }
    } catch(e) {}

    // 3. Xóa cờ dismiss trong sessionStorage để popup tự động mở lên 100%
    try {
        const fSlot = data.requestedSlot || '';
        const fDate = data.requestedDate || '';
        sessionStorage.removeItem('bbcare_shift_change_popup_dismissed_' + `${cleanC}_${fDate}_${fSlot}`);
    } catch(e) {}

    // 4. Đồng bộ lại dữ liệu mới nhất và vẽ lại toàn bộ giao diện Điều Dưỡng ngay lập tức (0ms latency!)
    try {
        await loadNurseRealAppointments();
    } catch(e) {}
    if (Array.isArray(allNurseLoadedAppointments)) {
        const recheck = allNurseLoadedAppointments.find(a => matchCode(a.code || a.id));
        if (recheck && !recheck.changeShiftRequest) {
            recheck.changeShiftRequest = data.changeShiftRequest || reqObj;
        }
    }
    renderNurseWeeklyStrip();
    renderNurseActiveShiftCard(currentNurseSelectedDate || TODAY_NURSE_DATE);
    renderNurseWeeklyTimetable();
    renderNurseDashboardBanner();

    // 5. Tự động hiển thị Popup Modal đề xuất đổi ca cho Y tá duyệt ngay
    targetApt = (allNurseLoadedAppointments || []).find(a => matchCode(a.code || a.id)) || targetApt || data.appt || { code: data.code, patientName: 'Khách hàng' };
    const reqObj = data.changeShiftRequest || {
        requestedDate: data.requestedDate,
        requestedSlot: data.requestedSlot,
        oldDate: data.oldDate,
        oldSlot: data.oldSlot,
        dayIndex: data.dayIndex,
        shiftDays: data.shiftDays,
        priceDiff: data.priceDiff,
        payMethod: data.payMethod,
        notes: data.notes
    };
    showNurseShiftChangePopupModal(targetApt, reqObj);
}
window.handleIncomingShiftChangeRequest = handleIncomingShiftChangeRequest;

window.nurseNotifyLate = function(code) {
    if (!code) return;
    const cleanCode = code.replace(/#/g, '').trim();
    const mins = prompt('Bạn dự kiến đến trễ bao nhiêu phút? (Ví dụ: 15 hoặc 30):', '15');
    if (!mins) return;
    const note = prompt('Lời nhắn gửi người nhà bệnh nhân:', 'Do kẹt xe / hỗ trợ xử lý y tế ca trước, em xin phép đến trễ một chút. Em sẽ làm bù đủ thời gian cho gia đình ạ!');
    if (!note) return;

    try {
        localStorage.setItem('bbcare_nurse_late_event', JSON.stringify({
            code: cleanCode,
            minutes: mins,
            message: note,
            time: Date.now()
        }));
        localStorage.setItem('bbcare_appointments_sync_trigger', Date.now());
    } catch(e) {}

    showToast(`Đã gửi lời nhắn xin phép đến trễ ${mins} phút cho người nhà bệnh nhân!`, 'success');
};

// =========================================================================
// BANNER THÔNG BÁO YÊU CẦU ĐỔI GIỜ TRỰC TỪ KHÁCH HÀNG (NOTIFICATION ALERT)
// =========================================================================
function renderNurseDashboardBanner() {
    let container = document.getElementById('nurseShiftChangeAlertBannerArea');
    if (!container) {
        // Tìm vị trí tốt nhất để gắn banner (trên đỉnh tab-active-shifts hoặc trên panel timetable)
        const pane = document.getElementById('tab-active-shifts') || document.querySelector('.main-content') || document.body;
        if (pane) {
            container = document.createElement('div');
            container.id = 'nurseShiftChangeAlertBannerArea';
            pane.insertBefore(container, pane.firstChild);
        }
    }
    if (!container) return;

    // Quét tìm tất cả các ca của Y tá hiện tại có pending change request
    const pendingRequests = [];
    const norm = s => (s || '').replace(/\s*\(Buổi.*?\)/i, '').replace(/#/g, '').trim().toLowerCase();

    // 1. Quét trong allNurseLoadedAppointments
    if (Array.isArray(allNurseLoadedAppointments)) {
        allNurseLoadedAppointments.filter(isMatchCurrentNurse).forEach(apt => {
            if (apt.changeShiftRequest && apt.changeShiftRequest.status === 'PENDING_NURSE') {
                pendingRequests.push({ apt, req: apt.changeShiftRequest });
            }
        });
    }

    // 2. Đồng bộ dọn sạch các request cũ trong localStorage nếu Backend đã xử lý xong
    try {
        const raw = localStorage.getItem('bbcare_appointments_db');
        if (raw) {
            let list = JSON.parse(raw);
            let cleaned = false;
            list.forEach(item => {
                const matchInPending = pendingRequests.some(p => norm(p.apt.code || p.apt.id) === norm(item.code || item.id));
                if (!matchInPending && item.changeShiftRequest && item.changeShiftRequest.status !== 'PENDING_NURSE') {
                    delete item.changeShiftRequest;
                    item.changeShiftRequestJson = null;
                    cleaned = true;
                }
            });
            if (cleaned) localStorage.setItem('bbcare_appointments_db', JSON.stringify(list));
        }
    } catch(e) {}

    if (pendingRequests.length === 0) {
        container.innerHTML = '';
        container.style.display = 'none';
        const existingChangeModal = document.getElementById('nurseShiftChangePopupModal');
        if (existingChangeModal) existingChangeModal.remove();
        return;
    }

    window._latestNursePendingChangeRequests = pendingRequests;

    // Tự động hiển thị Popup Modal cho yêu cầu đổi giờ trực mới đầu tiên nếu chưa đóng trong phiên này
    const firstPending = pendingRequests[0];
    if (firstPending && firstPending.apt && firstPending.req) {
        const fCode = norm(firstPending.apt.code || firstPending.apt.id);
        const fSlot = firstPending.req.requestedSlot || firstPending.req.time || '';
        const fDate = firstPending.req.requestedDate || '';
        const changeSig = `${fCode}_${fDate}_${fSlot}`;
        if (sessionStorage.getItem('bbcare_shift_change_popup_dismissed_' + changeSig) !== 'true') {
            showNurseShiftChangePopupModal(firstPending.apt, firstPending.req, changeSig);
        }
    }

    container.style.display = 'block';
    container.innerHTML = pendingRequests.map(({ apt, req }, idx) => {
        const code = apt.code || ('#BK-' + (apt.id || ''));
        const cleanC = norm(code);
        const pName = fixVietnameseEncoding(apt.patientName || apt.patient || 'Khách hàng');
        const targetDate = req.requestedDate || apt.appointmentDate || apt.dateStr;
        const targetSlot = req.requestedSlot || req.time || apt.timeSlot || '07:00 – 09:00';

        return `
            <div style="background: linear-gradient(135deg, #fffbeb, #fef3c7); border: 2px solid #f59e0b; border-radius: 12px; padding: 14px 18px; margin: 12px 0 18px; box-shadow: 0 4px 14px rgba(245,158,11,0.18); display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 12px; animation: pulse 2s infinite;">
                <div onclick="openNurseShiftChangePopupByIndex(${idx})" style="display: flex; align-items: center; gap: 12px; cursor: pointer;" title="Bấm để mở Popup chi tiết yêu cầu đổi giờ">
                    <div style="width: 44px; height: 44px; border-radius: 50%; background: #f59e0b; color: #fff; display: flex; align-items: center; justify-content: center; font-size: 20px; flex-shrink: 0; box-shadow: 0 2px 6px rgba(245,158,11,0.3);">
                        <i class="fa-solid fa-bell fa-shake"></i>
                    </div>
                    <div>
                        <div style="font-size: 14px; font-weight: 850; color: #92400e; display: flex; align-items: center; gap: 8px;">
                            <span>🔔 YÊU CẦU ĐỔI GIỜ TRỰC MỚI</span>
                            <span style="background: #fde68a; color: #78350f; padding: 2px 8px; border-radius: 6px; font-size: 12px; font-weight: 800;">${code}</span>
                            <span style="background:#fff;border:1px solid #f59e0b;color:#d97706;padding:1px 7px;border-radius:12px;font-size:11px;font-weight:700;"><i class="fa-solid fa-up-right-from-square"></i> Mở Popup</span>
                        </div>
                        <div style="font-size: 13px; color: #b45309; margin-top: 3px;">
                            Bệnh nhân <strong>${escapeHtml(pName)}</strong> đề xuất đổi ca: ${req.oldDate ? `<span style="text-decoration:line-through;color:#92400e;">${req.oldDate.split('-').reverse().join('/')}</span> ➔ ` : ''}<strong style="color: #c2410c; font-size: 13.5px;">${targetSlot}</strong> ngày <strong>${targetDate ? targetDate.split('-').reverse().join('/') : ''}</strong>.
                            ${req.notes ? ` <span style="font-style:italic; color:#78350f;">("${escapeHtml(req.notes)}")</span>` : ''}
                        </div>
                    </div>
                </div>
                <div style="display: flex; gap: 8px; align-items: center; flex-wrap: wrap;">
                    <button type="button" onclick="nurseRespondChangeShift('${code}', true)" style="background: #10b981; color: #fff; border: none; padding: 8px 16px; border-radius: 8px; font-weight: 750; font-size: 13px; cursor: pointer; display: inline-flex; align-items: center; gap: 6px; box-shadow: 0 2px 6px rgba(16,185,129,0.3);">
                        <i class="fa-solid fa-check"></i> Đồng Ý Đổi Giờ
                    </button>
                    <button type="button" onclick="nurseRespondChangeShift('${code}', false)" style="background: #fff; border: 1.5px solid #cbd5e1; color: #64748b; padding: 8px 14px; border-radius: 8px; font-weight: 750; font-size: 13px; cursor: pointer; display: inline-flex; align-items: center; gap: 5px;">
                        <i class="fa-solid fa-xmark"></i> Bận / Từ Chối
                    </button>
                    <button type="button" onclick="nurseViewAndJumpToPendingChange('${targetDate}', '${code}')" style="background: #0284c7; color: #fff; border: none; padding: 8px 14px; border-radius: 8px; font-weight: 750; font-size: 13px; cursor: pointer; display: inline-flex; align-items: center; gap: 5px;">
                        <i class="fa-solid fa-calendar-day"></i> Xem Ngày ${targetDate ? targetDate.split('-').reverse().slice(0,2).join('/') : ''}
                    </button>
                </div>
            </div>
        `;
    }).join('');
}
window.renderNurseDashboardBanner = renderNurseDashboardBanner;

function openNurseShiftChangePopupByIndex(idx) {
    const list = window._latestNursePendingChangeRequests || [];
    const item = list[idx] || list[0];
    if (item && item.apt && item.req) {
        const norm = s => (s || '').replace(/\s*\(Buổi.*?\)/i, '').replace(/#/g, '').trim().toLowerCase();
        const fCode = norm(item.apt.code || item.apt.id);
        const fSlot = item.req.requestedSlot || item.req.time || '';
        const fDate = item.req.requestedDate || '';
        const changeSig = `${fCode}_${fDate}_${fSlot}`;
        sessionStorage.removeItem('bbcare_shift_change_popup_dismissed_' + changeSig);
        showNurseShiftChangePopupModal(item.apt, item.req, changeSig);
    }
}
window.openNurseShiftChangePopupByIndex = openNurseShiftChangePopupByIndex;

function closeNurseShiftChangePopupModal(changeSig) {
    if (changeSig) {
        sessionStorage.setItem('bbcare_shift_change_popup_dismissed_' + changeSig, 'true');
    }
    const modal = document.getElementById('nurseShiftChangePopupModal');
    if (modal) modal.remove();
}
window.closeNurseShiftChangePopupModal = closeNurseShiftChangePopupModal;

function showNurseShiftChangePopupModal(apt, req, changeSig) {
    if (!apt || !req) return;
    const cleanCodeForSig = (apt.code || ('#BK-' + (apt.id || ''))).replace(/\s*\(Buổi.*?\)/i, '').replace(/#/g, '').trim();
    window._activeNursePopupShiftReq = {
        code: apt.code || ('#BK-' + (apt.id || '')),
        cleanCode: cleanCodeForSig,
        apt: apt,
        req: req
    };
    try {
        let modal = document.getElementById('nurseShiftChangePopupModal');
        if (!modal) {
            modal = document.createElement('div');
            modal.id = 'nurseShiftChangePopupModal';
            modal.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,0.72);backdrop-filter:blur(5px);z-index:999998;display:flex;align-items:center;justify-content:center;padding:16px;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;animation:fadeIn 0.22s ease;';
            modal.onclick = function(e) {
                if (e.target === modal) {
                    closeNurseShiftChangePopupModal(changeSig);
                }
            };
        }

        const code = apt.code || ('#BK-' + (apt.id || ''));
        const pName = fixVietnameseEncoding(apt.patientName || apt.patient || 'Khách hàng');
        const pPhone = apt.patientPhone || apt.phone || apt.rawPhone || '0905 123 456';
        const pAddr = fixVietnameseEncoding(apt.patientAddress || apt.address || 'TP. Đà Nẵng');
        const sName = fixVietnameseEncoding(apt.serviceName || apt.service || 'Chăm sóc y tế tại nhà');
        const reqNotes = req.notes ? fixVietnameseEncoding(req.notes) : '';
        const isPackageChange = !!(req.isPackageChange || req.type === 'PACKAGE_CHANGE');

        const fmtD = d => {
            if (!d) return '';
            const parts = String(d).split('-');
            if (parts.length === 3) return `${parts[2]}/${parts[1]}`;
            return d;
        };

        let oldDateDisplay = '';
        let newDateDisplay = '';
        let shiftSummaryBadge = '';
        let targetDate = '';
        const remainingCount = req.remainingCount || (apt.scheduleDays ? apt.scheduleDays.filter(d => d.status !== 'completed').length : 3);

        if (isPackageChange) {
            const oStart = req.oldStartDate || (apt.scheduleDays && apt.scheduleDays[0] ? apt.scheduleDays[0].date : apt.appointmentDate);
            const oEnd = req.oldEndDate || (apt.scheduleDays && apt.scheduleDays.length > 0 ? apt.scheduleDays[apt.scheduleDays.length - 1].date : oStart);
            const nStart = req.newStartDate || oStart;
            const nEnd = req.newEndDate || oEnd;
            targetDate = nStart || '';
            oldDateDisplay = `${fmtD(oStart)} – ${fmtD(oEnd)}`;
            newDateDisplay = `${fmtD(nStart)} – ${fmtD(nEnd)}`;
            const sDays = Number(req.shiftDays || 0);
            shiftSummaryBadge = sDays > 0 ? `Dời lùi +${sDays} ngày` : (sDays < 0 ? `Đẩy sớm ${sDays} ngày` : 'Giữ ngày');
        } else {
            const oldDate = req.oldDate || (apt.scheduleDays && req.dayIndex ? apt.scheduleDays.find(d => d.dayIndex === req.dayIndex)?.date : null) || apt.appointmentDate || apt.dateStr || '';
            oldDateDisplay = oldDate ? oldDate.split('-').reverse().join('/') : 'Lịch hiện tại';
            targetDate = req.requestedDate || oldDate;
            newDateDisplay = targetDate ? targetDate.split('-').reverse().join('/') : '';
        }

        const oldSlot = req.oldSlot || (apt.scheduleDays && req.dayIndex ? apt.scheduleDays.find(d => d.dayIndex === req.dayIndex)?.slot : null) || apt.timeSlot || apt.timeRange || '08:00 - 10:00';
        const targetSlot = (req.requestedSlot && req.requestedSlot !== 'KEEP') ? req.requestedSlot : oldSlot;
        const isSlotChanged = (targetSlot !== oldSlot && targetSlot !== 'KEEP');
        const titleText = isPackageChange ? `YÊU CẦU ĐỔI LỊCH TOÀN BỘ GÓI (${remainingCount} BUỔI)` : `YÊU CẦU ĐỔI GIỜ TRỰC MỚI!`;

        const scheduleBoxHtml = isPackageChange ? `
            <div style="background:#f8fafc;border:1.5px solid #e2e8f0;border-radius:12px;padding:12px 14px;margin-bottom:14px;">
                <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;">
                    <span style="font-size:12px;font-weight:800;color:#0284c7;text-transform:uppercase;"><i class="fa-solid fa-calendar-days"></i> Tóm Tắt Lộ Trình Mới</span>
                    <span style="font-size:11.5px;font-weight:700;background:#dbeafe;color:#1e40af;padding:2px 8px;border-radius:12px;">${shiftSummaryBadge}</span>
                </div>
                <div style="display:flex;align-items:center;justify-content:space-between;padding:8px 10px;background:#fff;border-radius:8px;border:1px solid #e2e8f0;margin-bottom:8px;">
                    <span style="font-size:12.5px;color:#64748b;font-weight:600;">📅 Lộ trình ngày:</span>
                    <div style="text-align:right;">
                        <span style="font-size:12px;color:#94a3b8;text-decoration:line-through;margin-right:4px;">${escapeHtml(oldDateDisplay)}</span>
                        <strong style="font-size:13px;color:#0f172a;">➔ ${escapeHtml(newDateDisplay)}</strong>
                    </div>
                </div>
                <div style="display:flex;align-items:center;justify-content:space-between;padding:8px 10px;background:#fff;border-radius:8px;border:1px solid #e2e8f0;">
                    <span style="font-size:12.5px;color:#64748b;font-weight:600;">⏰ Khung giờ:</span>
                    <div style="text-align:right;">
                        <span style="font-size:12px;color:#94a3b8;${isSlotChanged ? 'text-decoration:line-through;margin-right:4px;' : ''}">${escapeHtml(oldSlot)}</span>
                        ${isSlotChanged ? `<strong style="font-size:13px;color:#d97706;">➔ ${escapeHtml(targetSlot)}</strong>` : `<strong style="font-size:12px;color:#059669;">(Giữ nguyên)</strong>`}
                    </div>
                </div>
            </div>
        ` : `
            <div style="display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:8px;background:#f8fafc;border:1.5px solid #e2e8f0;border-radius:12px;padding:12px;margin-bottom:14px;">
                <div style="text-align:center;">
                    <div style="font-size:11px;font-weight:700;color:#64748b;text-transform:uppercase;">Lịch Cũ</div>
                    <div style="font-size:13px;font-weight:800;color:#475569;margin-top:2px;">${escapeHtml(oldSlot)}</div>
                    <div style="font-size:12px;color:#64748b;">${escapeHtml(oldDateDisplay)}</div>
                </div>
                <div style="color:#d97706;font-size:18px;"><i class="fa-solid fa-arrow-right"></i></div>
                <div style="text-align:center;background:#fff7ed;border:1.5px solid #fdba74;border-radius:10px;padding:6px 8px;">
                    <div style="font-size:11px;font-weight:800;color:#c2410c;text-transform:uppercase;">Đề Xuất Mới</div>
                    <div style="font-size:13.5px;font-weight:900;color:#c2410c;margin-top:2px;">${escapeHtml(targetSlot)}</div>
                    <div style="font-size:12px;font-weight:800;color:#9a3412;">Ngày ${escapeHtml(newDateDisplay)}</div>
                </div>
            </div>
        `;

        const acceptBtnLabel = isPackageChange ? `<i class="fa-solid fa-check-double"></i> ĐỒNG Ý ĐỔI TOÀN BỘ GÓI (${remainingCount} BUỔI)` : `<i class="fa-solid fa-check"></i> ĐỒNG Ý ĐỔI GIỜ TRỰC`;

        modal.innerHTML = `
            <div style="background:#ffffff;border-radius:20px;max-width:520px;width:100%;max-height:92vh;overflow-y:auto;box-shadow:0 25px 50px -12px rgba(0,0,0,0.45);border:2.5px solid #f59e0b;display:flex;flex-direction:column;">
                <div style="background:linear-gradient(135deg,#f59e0b 0%,#d97706 100%);color:#fff;padding:18px 22px;text-align:center;position:relative;">
                    <button type="button" onclick="closeNurseShiftChangePopupModal('${changeSig || ''}')" style="position:absolute;top:14px;right:14px;background:rgba(255,255,255,0.22);border:none;color:#fff;width:32px;height:32px;border-radius:50%;cursor:pointer;font-size:16px;">✕</button>
                    <div style="width:56px;height:56px;background:#fff;color:#d97706;border-radius:50%;margin:0 auto 8px;display:flex;align-items:center;justify-content:center;font-size:26px;box-shadow:0 0 0 5px rgba(255,255,255,0.25);">
                        <i class="fa-solid fa-clock-rotate-left fa-shake"></i>
                    </div>
                    <h3 style="margin:0 0 4px;font-size:18px;font-weight:800;">${escapeHtml(titleText)}</h3>
                    <div style="display:inline-flex;align-items:center;gap:6px;background:rgba(255,255,255,0.22);padding:3px 12px;border-radius:20px;font-size:12px;font-weight:800;">
                        Mã ca trực: ${escapeHtml(code)}
                    </div>
                </div>
                <div style="padding:18px 22px;">
                    <div style="background:#fffbeb;border:1.5px solid #fde68a;border-radius:14px;padding:14px 16px;margin-bottom:14px;">
                        <div style="display:flex;justify-content:space-between;margin-bottom:7px;font-size:13.5px;">
                            <span style="color:#64748b;"><i class="fa-solid fa-user-injured" style="color:#d97706;"></i> Bệnh nhân:</span>
                            <strong style="color:#0f172a;font-weight:800;">${escapeHtml(pName)}</strong>
                        </div>
                        <div style="display:flex;justify-content:space-between;margin-bottom:7px;font-size:13.5px;">
                            <span style="color:#64748b;"><i class="fa-solid fa-phone" style="color:#d97706;"></i> Điện thoại:</span>
                            <strong style="color:#047857;font-weight:800;">${escapeHtml(pPhone)}</strong>
                        </div>
                        <div style="display:flex;justify-content:space-between;margin-bottom:7px;font-size:13px;">
                            <span style="color:#64748b;"><i class="fa-solid fa-notes-medical" style="color:#d97706;"></i> Dịch vụ:</span>
                            <strong style="color:#1e293b;text-align:right;max-width:65%;">${escapeHtml(sName)}</strong>
                        </div>
                        <div style="display:flex;justify-content:space-between;font-size:12.5px;">
                            <span style="color:#64748b;"><i class="fa-solid fa-location-dot" style="color:#d97706;"></i> Địa chỉ:</span>
                            <span style="color:#334155;text-align:right;max-width:65%;font-weight:600;">${escapeHtml(pAddr)}</span>
                        </div>
                    </div>

                    ${scheduleBoxHtml}

                    ${reqNotes ? `<div style="font-size:12.5px;color:#78350f;background:#fef3c7;padding:8px 12px;border-radius:8px;margin-bottom:14px;"><i class="fa-solid fa-comment-dots"></i> <strong>Lý do / Ghi chú khách:</strong> "${escapeHtml(reqNotes)}"</div>` : ''}

                    <div style="display:flex;flex-direction:column;gap:8px;">
                        <button type="button" onclick="closeNurseShiftChangePopupModal('${changeSig || ''}'); nurseRespondChangeShift('${code}', true);" style="padding:13px;background:linear-gradient(135deg,#10b981 0%,#059669 100%);color:#fff;border:none;border-radius:10px;font-weight:800;font-size:14.5px;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:8px;box-shadow:0 4px 12px rgba(16,185,129,0.3);">
                            ${acceptBtnLabel}
                        </button>
                        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
                            <button type="button" onclick="closeNurseShiftChangePopupModal('${changeSig || ''}'); nurseViewAndJumpToPendingChange('${targetDate}', '${code}');" style="padding:10px;background:#f0f9ff;border:1.5px solid #bae6fd;color:#0284c7;border-radius:10px;font-weight:750;font-size:13px;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:6px;">
                                <i class="fa-solid fa-calendar-day"></i> Xem Lịch
                            </button>
                            <button type="button" onclick="closeNurseShiftChangePopupModal('${changeSig || ''}'); nurseRespondChangeShift('${code}', false);" style="padding:10px;background:#fef2f2;border:1.5px solid #fecaca;color:#dc2626;border-radius:10px;font-weight:750;font-size:13px;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:6px;">
                                <i class="fa-solid fa-xmark"></i> Bận / Từ Chối
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `;

        if (!modal.parentNode) {
            document.body.appendChild(modal);
        }
    } catch(err) {
        console.error('Lỗi khi mở modal đổi ca:', err);
        const m = document.getElementById('nurseShiftChangePopupModal');
        if (m) m.remove();
    }
}
window.showNurseShiftChangePopupModal = showNurseShiftChangePopupModal;

function openNurseTimetableShiftModal(codeOrId, dateStr, slotTime) {
    const norm = s => String(s || '').replace(/\s*\(Buổi.*?\)/i, '').replace(/#/g, '').trim().toLowerCase();
    const targetNorm = norm(codeOrId);
    const appt = (allNurseLoadedAppointments || []).find(a => a && (norm(a.code) === targetNorm || String(a.id) === String(codeOrId))) || {};

    const code = appt.code || (String(codeOrId).startsWith('#') ? codeOrId : ('#BK-' + codeOrId));
    const pName = fixVietnameseEncoding(appt.patientName || 'Nguyễn Văn An');
    const pPhone = appt.patientPhone || '0905 123 456';
    const cleanPhone = String(pPhone).replace(/\D/g, '') || '0905123456';
    const contactName = fixVietnameseEncoding(appt.contactPerson || pName);
    const pAddr = fixVietnameseEncoding(appt.patientAddress || 'Lô 02-B2-05 Hoàng Trung Thông, Q. Liên Chiểu, TP. Đà Nẵng');
    const sName = fixVietnameseEncoding(appt.serviceName || 'Chăm sóc y tế tại nhà & theo dõi sức khỏe');
    const dFmt = dateStr ? String(dateStr).split('-').reverse().join('/') : '';
    const displaySlot = slotTime || appt.timeSlot || '14:00 - 16:00';

    let modal = document.getElementById('nurseTimetableShiftModal');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'nurseTimetableShiftModal';
        modal.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,0.7);backdrop-filter:blur(4px);z-index:999997;display:flex;align-items:center;justify-content:center;padding:16px;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;animation:fadeIn 0.2s ease;';
        modal.onclick = function(e) {
            if (e.target === modal) {
                modal.remove();
            }
        };
        document.body.appendChild(modal);
    }

    modal.innerHTML = `
        <div style="background:#ffffff;border-radius:20px;max-width:500px;width:100%;box-shadow:0 25px 50px -12px rgba(0,0,0,0.45);overflow:hidden;border:2px solid #0284c7;">
            <div style="background:linear-gradient(135deg,#0284c7 0%,#0369a1 100%);color:#fff;padding:16px 20px;display:flex;align-items:center;justify-content:space-between;">
                <div style="display:flex;align-items:center;gap:10px;">
                    <div style="width:40px;height:40px;border-radius:10px;background:rgba(255,255,255,0.2);display:flex;align-items:center;justify-content:center;font-size:18px;">
                        <i class="fa-solid fa-user-nurse"></i>
                    </div>
                    <div>
                        <div style="font-size:16px;font-weight:800;">Chi Tiết Ca Trực ${escapeHtml(code)}</div>
                        <div style="font-size:12px;opacity:0.9;"><i class="fa-regular fa-calendar"></i> Ngày ${escapeHtml(dFmt)} · ${escapeHtml(displaySlot)}</div>
                    </div>
                </div>
                <button type="button" onclick="document.getElementById('nurseTimetableShiftModal').remove()" style="background:rgba(255,255,255,0.2);border:none;color:#fff;width:30px;height:30px;border-radius:50%;cursor:pointer;font-size:15px;">✕</button>
            </div>
            <div style="padding:18px 20px;">
                <div style="background:#f8fafc;border:1.5px solid #e2e8f0;border-radius:12px;padding:14px;margin-bottom:14px;">
                    <div style="display:flex;justify-content:space-between;margin-bottom:8px;font-size:13.5px;">
                        <span style="color:#64748b;"><i class="fa-solid fa-user-injured" style="color:#0284c7;"></i> Bệnh nhân:</span>
                        <strong style="color:#0f172a;font-weight:800;">${escapeHtml(pName)}</strong>
                    </div>
                    <div style="display:flex;justify-content:space-between;margin-bottom:8px;font-size:13.5px;">
                        <span style="color:#64748b;"><i class="fa-solid fa-phone" style="color:#0284c7;"></i> Liên hệ:</span>
                        <a href="tel:${cleanPhone}" style="color:#059669;font-weight:800;text-decoration:none;">${escapeHtml(contactName)} · ${escapeHtml(pPhone)}</a>
                    </div>
                    <div style="display:flex;justify-content:space-between;margin-bottom:8px;font-size:13px;">
                        <span style="color:#64748b;"><i class="fa-solid fa-kit-medical" style="color:#0284c7;"></i> Dịch vụ:</span>
                        <strong style="color:#1e293b;text-align:right;max-width:65%;">${escapeHtml(sName)}</strong>
                    </div>
                    <div style="display:flex;justify-content:space-between;font-size:12.5px;">
                        <span style="color:#64748b;"><i class="fa-solid fa-location-dot" style="color:#ef4444;"></i> Địa chỉ:</span>
                        <span style="color:#334155;text-align:right;max-width:65%;font-weight:600;">${escapeHtml(pAddr)}</span>
                    </div>
                </div>
                <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px;">
                    <button type="button" onclick="document.getElementById('nurseTimetableShiftModal').remove(); selectNurseShiftDate('${dateStr}'); switchShiftViewMode('day');" style="padding:10px;background:#0284c7;color:#fff;border:none;border-radius:10px;font-weight:750;font-size:13px;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:6px;">
                        <i class="fa-solid fa-calendar-day"></i> Xem Theo Ngày
                    </button>
                    <button type="button" onclick="document.getElementById('nurseTimetableShiftModal').remove(); openNurseChatWithCustomer('${cleanPhone}', '${contactName.replace(/'/g, "\\'")}');" style="padding:10px;background:#f0fdf4;border:1.5px solid #86efac;color:#166534;border-radius:10px;font-weight:750;font-size:13px;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:6px;">
                        <i class="fa-solid fa-comments"></i> Chat Với Khách
                    </button>
                </div>
                <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
                    <button type="button" onclick="document.getElementById('nurseTimetableShiftModal').remove(); if(typeof nurseNotifyLateArrival==='function') nurseNotifyLateArrival('${code}', '${escapeHtml(pName).replace(/'/g, "\\'")}');" style="padding:9px;background:#fffbeb;border:1.5px solid #fcd34d;color:#b45309;border-radius:10px;font-weight:700;font-size:12.5px;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:5px;">
                        <i class="fa-regular fa-clock"></i> Xin Trễ 15–30p
                    </button>
                    <button type="button" onclick="document.getElementById('nurseTimetableShiftModal').remove(); if(typeof nurseRequestEmergencyLeave==='function') nurseRequestEmergencyLeave('${code}', '${escapeHtml(pName).replace(/'/g, "\\'")}', '${dateStr}');" style="padding:9px;background:#fef2f2;border:1.5px solid #fecaca;color:#dc2626;border-radius:10px;font-weight:700;font-size:12.5px;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:5px;">
                        <i class="fa-solid fa-triangle-exclamation"></i> Báo Bận / Đổi Y Tá
                    </button>
                </div>
            </div>
        </div>
    `;
}
window.openNurseTimetableShiftModal = openNurseTimetableShiftModal;

function nurseViewAndJumpToPendingChange(dateStr, code) {
    if (dateStr && typeof selectNurseShiftDate === 'function') {
        selectNurseShiftDate(dateStr);
    }
    if (typeof switchShiftViewMode === 'function') {
        switchShiftViewMode('day');
    }
}
window.nurseViewAndJumpToPendingChange = nurseViewAndJumpToPendingChange;

// Tự động lắng nghe đề xuất đổi giờ từ khách hàng
window.addEventListener('storage', function(e) {
    if (e.key === 'bbcare_shift_change_event' || e.key === 'bbcare_appointments_sync_trigger' || e.key === 'bbcare_appointments_db') {
        if (typeof loadNurseRealAppointments === 'function') {
            loadNurseRealAppointments().then(() => {
                renderNurseWeeklyStrip();
                renderNurseActiveShiftCard(currentNurseSelectedDate || TODAY_NURSE_DATE);
                renderNurseWeeklyTimetable();
                renderNurseDashboardBanner();
            });
        }
    }
});

// Cho phép bấm Escape để tắt ngay các popup / backdrop mờ
document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape') {
        ['nurseShiftChangePopupModal', 'nurseOldestPendingModal', 'nurseTimetableShiftModal'].forEach(id => {
            const m = document.getElementById(id);
            if (m) m.remove();
        });
    }
});

// Cơ chế tự động dọn dẹp các backdrop rỗng / mồ côi (nếu có lỗi render ngoài ý muốn)
setInterval(function() {
    ['nurseShiftChangePopupModal', 'nurseOldestPendingModal', 'nurseTimetableShiftModal'].forEach(id => {
        const m = document.getElementById(id);
        if (m && (!m.firstElementChild || m.innerHTML.trim() === '')) {
            m.remove();
        }
    });
}, 2000);

// =========================================================================
// QUẢN LÝ DANH SÁCH BỆNH NHÂN ĐIỀU DƯỠNG (ĐỒNG BỘ CSDL SQL SERVER)
// =========================================================================
let nursePatientsRawList = [];
let nursePatientFilter = 'all';

function updateNursePatientsFromAppointments() {
    const curNurseId = String(typeof getActiveNurseId === 'function' ? getActiveNurseId() : 'hong').toLowerCase().trim();
    const sourceAppts = (typeof allNurseLoadedAppointments !== 'undefined' && Array.isArray(allNurseLoadedAppointments))
        ? allNurseLoadedAppointments
        : [];

    // Lọc các ca trực thuộc về Y tá đang đăng nhập
    const myAppts = sourceAppts.filter(apt => {
        if (!apt) return false;
        if (typeof isMatchCurrentNurse === 'function' && isMatchCurrentNurse(apt)) return true;
        if (apt.scheduleDaysJson) {
            try {
                const sDays = JSON.parse(apt.scheduleDaysJson);
                if (Array.isArray(sDays) && sDays.some(d => String(d.nurseId || '').toLowerCase().trim() === curNurseId)) {
                    return true;
                }
            } catch(e) {}
        }
        return false;
    });

    // Nếu Y tá chưa có ca nào được gán trực tiếp, hiển thị danh sách bệnh nhân trên hệ thống
    const listToProcess = (myAppts.length > 0) ? myAppts : sourceAppts;

    // Nhóm theo Bệnh nhân (theo SĐT hoặc Tên)
    const patientMap = new Map();

    listToProcess.forEach(apt => {
        const rawName = (apt.patientName || apt.customerName || 'Bệnh Nhân').trim();
        const pName = (typeof fixVietnameseEncoding === 'function') ? fixVietnameseEncoding(rawName) : rawName;
        const pPhone = (apt.patientPhone || apt.phone || '0908 786 168').trim();
        const key = (pPhone + '_' + pName.toLowerCase()).replace(/\s+/g, '_');

        const pAddr = (typeof fixVietnameseEncoding === 'function') ? fixVietnameseEncoding(apt.patientAddress || apt.address || 'Đà Nẵng') : (apt.patientAddress || apt.address || 'Đà Nẵng');
        const sName = (typeof fixVietnameseEncoding === 'function') ? fixVietnameseEncoding(apt.serviceName || apt.serviceType || 'Chăm sóc y tế tại nhà') : (apt.serviceName || apt.serviceType || 'Chăm sóc y tế tại nhà');
        const rawReason = apt.reason || apt.notes || apt.medicalHistory || 'Chăm sóc sức khỏe định kỳ';
        const cleanReason = (typeof fixVietnameseEncoding === 'function') ? fixVietnameseEncoding(rawReason) : rawReason;
        const contact = (typeof fixVietnameseEncoding === 'function') ? fixVietnameseEncoding(apt.contactPerson || 'Gia đình bệnh nhân') : (apt.contactPerson || 'Gia đình bệnh nhân');
        const ageMatch = pName.match(/\((\d+)\s*tuổi\)/i);
        const age = apt.patientAge ? (String(apt.patientAge).includes('tuổi') ? apt.patientAge : apt.patientAge + ' tuổi') : (ageMatch ? ageMatch[1] + ' tuổi' : '72 tuổi');
        const mobility = apt.mobility || 'WALK';
        const code = apt.code ? (apt.code.startsWith('#') ? apt.code : '#' + apt.code) : ('#BK-' + apt.id);
        const status = String(apt.status || 'confirmed').toLowerCase();
        const isDone = (status === 'completed' || status === 'shift_ended' || status === 'cancelled');

        if (!patientMap.has(key)) {
            patientMap.set(key, {
                key: key,
                rawAppts: [apt],
                name: pName,
                age: age,
                gender: (pName.includes('Bà') || pName.includes('Chị') || pName.includes('Cô') || pName.includes('Gái')) ? 'Nữ' : 'Nam',
                phone: pPhone,
                address: pAddr,
                mobility: mobility,
                contactPerson: contact,
                condition: cleanReason,
                instructions: 'Theo dõi sinh hiệu (HA, Mạch, SpO2), thực hiện đúng quy trình kỹ thuật điều dưỡng BBcare.',
                doctor: 'BS. Lê Hoàng Quân',
                services: [sName],
                appointments: [{ code: code, date: apt.appointmentDate || '2026-11-13', status: status, price: apt.price }],
                hasActive: !isDone,
                hasDone: isDone,
                totalShifts: apt.shiftCount || 1,
                completedShifts: isDone ? (apt.shiftCount || 1) : 0,
                latestDate: apt.appointmentDate || '2026-11-13'
            });
        } else {
            const p = patientMap.get(key);
            if (!p.rawAppts) p.rawAppts = [];
            p.rawAppts.push(apt);
            if (!p.services.includes(sName)) p.services.push(sName);
            if (!p.appointments.some(a => a.code === code)) {
                p.appointments.push({ code: code, date: apt.appointmentDate || '2026-11-13', status: status, price: apt.price });
                p.totalShifts += (apt.shiftCount || 1);
                if (isDone) p.completedShifts += (apt.shiftCount || 1);
            }
            if (!isDone) p.hasActive = true;
            if (isDone) p.hasDone = true;
            if (apt.appointmentDate && apt.appointmentDate > p.latestDate) {
                p.latestDate = apt.appointmentDate;
            }
        }
    });

    nursePatientsRawList = Array.from(patientMap.values());

    // Cập nhật số lượng lên Badge
    const badgeSidebar = document.getElementById('nursePatientsCountBadge');
    if (badgeSidebar) badgeSidebar.innerText = nursePatientsRawList.length;

    const countAllEl = document.getElementById('npFilterAllCount');
    if (countAllEl) countAllEl.innerText = nursePatientsRawList.length;

    const countActiveEl = document.getElementById('npFilterActiveCount');
    const activeCount = nursePatientsRawList.filter(p => p.hasActive).length;
    if (countActiveEl) countActiveEl.innerText = activeCount;

    const countDoneEl = document.getElementById('npFilterDoneCount');
    const doneCount = nursePatientsRawList.filter(p => !p.hasActive && p.hasDone).length;
    if (countDoneEl) countDoneEl.innerText = doneCount;

    renderNursePatientsList();
}
window.updateNursePatientsFromAppointments = updateNursePatientsFromAppointments;

async function loadNursePatientsList(forceRefresh) {
    if (forceRefresh || !allNurseLoadedAppointments || allNurseLoadedAppointments.length === 0) {
        try {
            const res = await fetch('/api/appointments');
            if (res.ok) {
                const data = await res.json();
                if (Array.isArray(data)) {
                    allNurseLoadedAppointments = data;
                }
            }
        } catch(e) {
            console.warn('Lỗi loadNursePatientsList:', e);
        }
    }
    updateNursePatientsFromAppointments();
}
window.loadNursePatientsList = loadNursePatientsList;

function setNursePatientFilter(filter) {
    nursePatientFilter = filter;
    ['all', 'active', 'done'].forEach(f => {
        const btn = document.getElementById('npFilter' + f.charAt(0).toUpperCase() + f.slice(1));
        if (btn) {
            if (f === filter) {
                btn.style.background = '#0284c7';
                btn.style.borderColor = '#0284c7';
                btn.style.color = '#fff';
            } else {
                btn.style.background = '#fff';
                btn.style.borderColor = '#e2e8f0';
                btn.style.color = '#475569';
            }
        }
    });
    renderNursePatientsList();
}
window.setNursePatientFilter = setNursePatientFilter;

function renderNursePatientsList() {
    const container = document.getElementById('nursePatientsGridContainer');
    if (!container) return;

    const q = ((document.getElementById('nursePatientSearchInput') || {}).value || '').toLowerCase().trim();

    let list = nursePatientsRawList.filter(p => {
        if (nursePatientFilter === 'active' && !p.hasActive) return false;
        if (nursePatientFilter === 'done' && (p.hasActive || !p.hasDone)) return false;
        if (!q) return true;
        const nameMatch = (p.name || '').toLowerCase().includes(q);
        const phoneMatch = (p.phone || '').toLowerCase().includes(q);
        const addrMatch = (p.address || '').toLowerCase().includes(q);
        const codeMatch = p.appointments && p.appointments.some(a => (a.code || '').toLowerCase().includes(q));
        return nameMatch || phoneMatch || addrMatch || codeMatch;
    });

    if (list.length === 0) {
        container.innerHTML = `
            <div style="text-align:center; padding:60px 20px; color:#64748b; font-size:14px; grid-column:1 / -1; background:#fff; border-radius:14px; border:1px dashed #cbd5e1;">
                <i class="fa-solid fa-user-slash" style="font-size:32px; color:#94a3b8; margin-bottom:12px; display:block;"></i>
                <strong>Không tìm thấy bệnh nhân nào phù hợp.</strong>
                <p style="margin:6px 0 0; font-size:12.5px; color:#94a3b8;">Dữ liệu bệnh nhân được tự động đồng bộ từ các ca hẹn trên hệ thống SQL Server.</p>
            </div>
        `;
        return;
    }

    container.innerHTML = list.map(p => {
        const initials = p.name.split(' ').map(w => w[0]).filter(Boolean).slice(-2).join('').toUpperCase() || 'BN';
        
        let mobilityText = 'Tự đi lại';
        let mobilityIcon = 'fa-person-walking';
        if (p.mobility === 'WHEELCHAIR') { mobilityText = 'Ngồi xe lăn'; mobilityIcon = 'fa-wheelchair'; }
        else if (p.mobility === 'BEDRIDDEN') { mobilityText = 'Liệt giường'; mobilityIcon = 'fa-bed'; }
        else if (p.mobility === 'VENTILATOR') { mobilityText = 'Thở máy oxy'; mobilityIcon = 'fa-lungs'; }

        const statusBadge = p.hasActive
            ? `<span style="background:#ecfdf5; color:#059669; border:1px solid #a7f3d0; padding:3px 10px; border-radius:20px; font-size:11px; font-weight:800; display:inline-flex; align-items:center; gap:5px;"><span style="width:6px; height:6px; border-radius:50%; background:#10b981; display:inline-block;"></span> Đang chăm sóc</span>`
            : `<span style="background:#f1f5f9; color:#475569; border:1px solid #cbd5e1; padding:3px 10px; border-radius:20px; font-size:11px; font-weight:700; display:inline-flex; align-items:center; gap:5px;"><i class="fa-solid fa-check" style="color:#10b981;"></i> Đã kết thúc ca</span>`;

        const apptTags = (p.appointments || []).slice(0, 3).map(a => 
            `<span style="background:#f0f9ff; color:#0369a1; border:1px solid #bae6fd; font-size:11px; font-weight:750; padding:2px 7px; border-radius:6px;">${a.code}</span>`
        ).join(' ');

        const patientDataSafe = encodeURIComponent(JSON.stringify({
            name: p.name,
            age: p.age,
            gender: p.gender,
            phone: p.phone,
            address: p.address,
            condition: p.condition,
            instructions: p.instructions,
            doctor: p.doctor,
            contactPerson: p.contactPerson
        }));

        return `
            <div class="patient-card-portal" style="background:#fff; border-radius:14px; border:1px solid #e2e8f0; padding:18px; box-shadow:0 3px 12px rgba(15,23,42,0.04); display:flex; flex-direction:column; justify-content:space-between; transition:all 0.2s ease;">
                <div>
                    <!-- Top header -->
                    <div style="display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:12px; gap:10px;">
                        <div style="display:flex; align-items:center; gap:12px;">
                            <div style="width:46px; height:46px; border-radius:12px; background:linear-gradient(135deg, #0284c7 0%, #0369a1 100%); color:#fff; display:flex; align-items:center; justify-content:center; font-weight:800; font-size:15px; flex-shrink:0; box-shadow:0 3px 8px rgba(2,132,199,0.25);">
                                ${initials}
                            </div>
                            <div>
                                <h4 style="margin:0; font-size:15.5px; font-weight:800; color:#0f172a; line-height:1.3;">${p.name}</h4>
                                <div style="display:flex; align-items:center; gap:6px; margin-top:4px; flex-wrap:wrap;">
                                    <span style="font-size:11.5px; color:#64748b; font-weight:600;">${p.age} • ${p.gender}</span>
                                    <span style="background:#f1f5f9; color:#334155; padding:1.5px 6px; border-radius:6px; font-size:10.5px; font-weight:700;">
                                        <i class="fa-solid ${mobilityIcon}" style="color:#0284c7;"></i> ${mobilityText}
                                    </span>
                                </div>
                            </div>
                        </div>
                        <div>${statusBadge}</div>
                    </div>

                    <!-- Info list -->
                    <div style="font-size:12.5px; color:#334155; line-height:1.6; display:flex; flex-direction:column; gap:6px; margin-bottom:12px; border-top:1px solid #f1f5f9; padding-top:10px;">
                        <div style="display:flex; align-items:center; gap:8px;">
                            <i class="fa-solid fa-phone" style="color:#10b981; width:14px; text-align:center;"></i>
                            <span>SĐT: <a href="tel:${p.phone}" style="color:#0284c7; font-weight:750; text-decoration:none;">${p.phone}</a></span>
                        </div>
                        <div style="display:flex; align-items:flex-start; gap:8px;">
                            <i class="fa-solid fa-location-dot" style="color:#ef4444; width:14px; text-align:center; margin-top:3px;"></i>
                            <span style="flex:1; overflow:hidden; text-overflow:ellipsis; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical;">${p.address}</span>
                        </div>
                        <div style="display:flex; align-items:center; gap:8px;">
                            <i class="fa-solid fa-user-group" style="color:#8b5cf6; width:14px; text-align:center;"></i>
                            <span>Người nhà: <strong>${p.contactPerson}</strong></span>
                        </div>
                        <div style="display:flex; align-items:flex-start; gap:8px;">
                            <i class="fa-solid fa-stethoscope" style="color:#0284c7; width:14px; text-align:center; margin-top:3px;"></i>
                            <span style="flex:1;">Dịch vụ: <strong>${p.services[0] || 'Chăm sóc y tế'}</strong></span>
                        </div>
                    </div>

                    <!-- Condition highlight -->
                    <div style="background:#fffbeb; border:1px solid #fde68a; border-radius:8px; padding:7px 10px; font-size:11.5px; color:#92400e; margin-bottom:12px; line-height:1.4;">
                        <i class="fa-solid fa-notes-medical" style="color:#d97706;"></i> <strong>Tình trạng:</strong> ${p.condition}
                    </div>

                    <!-- Shift codes -->
                    <div style="margin-bottom:14px; display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                        <span style="font-size:11px; color:#64748b; font-weight:700;">Ca trực:</span>
                        ${apptTags}
                    </div>
                </div>

                <!-- Footer buttons -->
                <div style="display:flex; gap:8px; border-top:1px solid #f1f5f9; padding-top:12px;">
                    <button type="button" onclick="selectNursePatientSchedule('${p.key}')"
                        style="flex:1.2; padding:8px 10px; border-radius:8px; border:1.5px solid #0284c7; background:linear-gradient(135deg, #0284c7 0%, #0369a1 100%); color:#fff; font-size:12px; font-weight:750; cursor:pointer; display:inline-flex; align-items:center; justify-content:center; gap:5px; box-shadow:0 2px 6px rgba(2,132,199,0.25); transition:all 0.15s;">
                        <i class="fa-solid fa-calendar-days"></i> Xem ngày trực
                    </button>
                    <button type="button" onclick="nurseViewPatientSafe('${patientDataSafe}')"
                        style="flex:1; padding:8px 10px; border-radius:8px; border:1px solid #bae6fd; background:#f0f9ff; color:#0369a1; font-size:12px; font-weight:750; cursor:pointer; display:inline-flex; align-items:center; justify-content:center; gap:5px; transition:all 0.15s;">
                        <i class="fa-solid fa-id-card-clip"></i> Hồ sơ
                    </button>
                    <a href="tel:${p.phone}"
                        style="padding:8px 12px; border-radius:8px; border:1px solid #bbf7d0; background:#f0fdf4; color:#15803d; font-size:12px; font-weight:750; cursor:pointer; text-decoration:none; display:inline-flex; align-items:center; gap:5px; transition:all 0.15s;">
                        <i class="fa-solid fa-phone"></i> Gọi
                    </a>
                </div>
            </div>
        `;
    }).join('');
}
window.renderNursePatientsList = renderNursePatientsList;

let selectedNursePatientKey = null;
let selectedNurseTimelineDayFilter = 'all';

function backToNursePatientList() {
    selectedNursePatientKey = null;
    selectedNurseTimelineDayFilter = 'all';
    const listView = document.getElementById('nursePatientListView');
    const detailView = document.getElementById('nursePatientDetailView');
    if (listView) listView.style.display = 'block';
    if (detailView) detailView.style.display = 'none';
    renderNursePatientsList();
}
window.backToNursePatientList = backToNursePatientList;

function selectNursePatientSchedule(key) {
    selectedNursePatientKey = key;
    selectedNurseTimelineDayFilter = 'all';
    const listView = document.getElementById('nursePatientListView');
    const detailView = document.getElementById('nursePatientDetailView');
    if (listView) listView.style.display = 'none';
    if (detailView) detailView.style.display = 'block';
    renderNursePatientScheduleDetail(key);
}
window.selectNursePatientSchedule = selectNursePatientSchedule;

function filterNurseTimelineDate(d) {
    selectedNurseTimelineDayFilter = d;
    if (selectedNursePatientKey) {
        renderNursePatientScheduleDetail(selectedNursePatientKey);
    }
}
window.filterNurseTimelineDate = filterNurseTimelineDate;

function parseNurseApptDaysList(appt) {
    if (!appt) return [];
    let days = [];
    if (appt.scheduleDays && Array.isArray(appt.scheduleDays) && appt.scheduleDays.length > 0) {
        days = appt.scheduleDays;
    } else if (appt.scheduleDaysJson) {
        try {
            days = typeof appt.scheduleDaysJson === 'string' ? JSON.parse(appt.scheduleDaysJson) : appt.scheduleDaysJson;
        } catch (e) {}
    }
    if (!Array.isArray(days) || days.length === 0) {
        const nId = (appt.nurse && appt.nurse.id) ? appt.nurse.id : 'auto';
        const nName = (appt.nurse && appt.nurse.fullName) ? appt.nurse.fullName : 'Điều dưỡng BBCare';
        days = [{
            dayIndex: 1,
            date: appt.appointmentDate || '2026-11-14',
            slot: appt.timeSlot || '08:00 – 12:00',
            nurseId: nId,
            nurseName: nName,
            status: appt.status || 'confirmed'
        }];
    }
    return days;
}

function formatNurseTimelineDate(dateStr) {
    if (!dateStr) return { dow: 'Hôm nay', day: '14', month: '11', year: '2026' };
    const parts = dateStr.split('-');
    if (parts.length === 3) {
        const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
        const dowNames = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
        return {
            dow: dowNames[d.getDay()] || 'Hôm nay',
            day: String(d.getDate()).padStart(2, '0'),
            month: String(d.getMonth() + 1).padStart(2, '0'),
            year: d.getFullYear()
        };
    }
    return { dow: 'Hôm nay', day: '14', month: '11', year: '2026' };
}

function renderNursePatientScheduleDetail(patientKey) {
    const card = document.getElementById('nursePatientScheduleDetailCard');
    if (!card) return;

    const p = nursePatientsRawList.find(x => x.key === patientKey || x.phone === patientKey);
    if (!p) {
        card.innerHTML = `
            <div style="padding:48px 20px;text-align:center;color:#64748b;">
                <i class="fa-solid fa-triangle-exclamation" style="font-size:32px;color:#f59e0b;margin-bottom:12px;display:block;"></i>
                <strong>Không tìm thấy dữ liệu bệnh nhân.</strong>
                <p style="margin:6px 0 0;font-size:12.5px;">Vui lòng quay lại danh sách để chọn lại.</p>
            </div>
        `;
        return;
    }

    // Thu thập tất cả các buổi trực của bệnh nhân
    let allDays = [];
    let totalPrice = 0;
    (p.rawAppts || []).forEach(apt => {
        totalPrice += (Number(apt.price) || 0);
        const dList = parseNurseApptDaysList(apt);
        dList.forEach(d => {
            allDays.push({
                ...d,
                apptId: apt.id,
                apptCode: apt.code || ('#BK-' + apt.id),
                serviceName: apt.serviceName || apt.serviceType || p.services[0],
                apptPrice: apt.price
            });
        });
    });

    if (allDays.length === 0) {
        allDays = [{
            dayIndex: 1,
            date: p.latestDate || '2026-11-14',
            slot: '08:00 – 12:00 (Ca Sáng)',
            nurseId: 'current',
            nurseName: 'Điều dưỡng phụ trách',
            status: p.hasActive ? 'confirmed' : 'completed',
            apptCode: (p.appointments && p.appointments[0]) ? p.appointments[0].code : '#BK-2410',
            serviceName: p.services[0] || 'Chăm sóc y tế tại nhà'
        }];
    }
    if (totalPrice === 0) {
        totalPrice = allDays.length * 400000;
    }

    const curNurseName = (typeof currentLoggedNurseName !== 'undefined') ? currentLoggedNurseName : 'ĐD. Bảo';
    const initials = p.name.split(' ').map(w => w[0]).filter(Boolean).slice(-2).join('').toUpperCase() || 'BN';

    // Tabs / Chips lọc ngày
    const isAllAct = (selectedNurseTimelineDayFilter === 'all');
    const dayFilterTabsHtml = `
        <button type="button" onclick="filterNurseTimelineDate('all')"
            style="padding:6px 14px;border-radius:8px;border:1px solid ${isAllAct ? '#0284c7' : '#cbd5e1'};background:${isAllAct ? '#0284c7' : '#fff'};color:${isAllAct ? '#fff' : '#334155'};font-size:12.5px;font-weight:700;cursor:pointer;transition:all 0.15s;white-space:nowrap;">
            Tất cả buổi (${allDays.length})
        </button>
        ${allDays.map((d, i) => {
            const isAct = (selectedNurseTimelineDayFilter === d.date);
            const dObj = formatNurseTimelineDate(d.date);
            const isDayCancelled = (String(d.status || '').toUpperCase() === 'CANCELLED' || String(d.status || '').toLowerCase() === 'da_huy');
            const isDayDone = (String(d.status || '').toLowerCase() === 'completed');
            const dotColor = isDayCancelled ? '#ef4444' : (isDayDone ? '#10b981' : '#0284c7');
            return `
                <button type="button" onclick="filterNurseTimelineDate('${d.date}')"
                    style="padding:6px 14px;border-radius:8px;border:1px solid ${isAct ? '#0284c7' : '#e2e8f0'};background:${isAct ? '#0284c7' : '#fff'};color:${isAct ? '#fff' : '#334155'};font-size:12.5px;font-weight:700;cursor:pointer;display:inline-flex;align-items:center;gap:6px;transition:all 0.15s;white-space:nowrap;">
                    <span style="width:7px;height:7px;border-radius:50%;background:${isAct ? '#fff' : dotColor};display:inline-block;"></span>
                    <span>Buổi ${i + 1} (${dObj.dow} ${dObj.day}/${dObj.month})</span>
                </button>
            `;
        }).join('')}
    `;

    // Lọc theo ngày đã chọn
    const displayDays = (selectedNurseTimelineDayFilter === 'all')
        ? allDays
        : allDays.filter(d => d.date === selectedNurseTimelineDayFilter);

    const patientDataSafe = encodeURIComponent(JSON.stringify({
        name: p.name,
        age: p.age,
        gender: p.gender,
        phone: p.phone,
        address: p.address,
        condition: p.condition,
        instructions: p.instructions,
        doctor: p.doctor,
        contactPerson: p.contactPerson
    }));

    card.innerHTML = `
        <!-- HEADER THÔNG TIN BỆNH NHÂN -->
        <div style="padding:22px 24px;border-bottom:1px solid #e2e8f0;background:linear-gradient(180deg, #ffffff 0%, #f8fafc 100%);">
            <div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:16px;">
                <div style="display:flex;align-items:center;gap:16px;">
                    <div style="width:64px;height:64px;border-radius:16px;background:linear-gradient(135deg, #0284c7, #0369a1);color:#fff;display:flex;align-items:center;justify-content:center;font-size:22px;font-weight:900;box-shadow:0 4px 14px rgba(2,132,199,0.25);">
                        ${initials}
                    </div>
                    <div>
                        <div style="display:flex;align-items:center;gap:8px;margin-bottom:4px;flex-wrap:wrap;">
                            <h2 style="margin:0;font-size:20px;font-weight:800;color:#0f172a;">${escapeHtml(p.name)}</h2>
                            <span style="background:#e0f2fe;color:#0284c7;font-size:12px;font-weight:800;padding:2px 10px;border-radius:99px;">${p.age} • ${p.gender}</span>
                            ${p.hasActive 
                                ? `<span style="background:#dcfce7;color:#15803d;font-size:11.5px;font-weight:800;padding:2px 8px;border-radius:99px;"><i class="fa-solid fa-circle-check"></i> Đang theo dõi chăm sóc</span>`
                                : `<span style="background:#f1f5f9;color:#475569;font-size:11.5px;font-weight:750;padding:2px 8px;border-radius:99px;"><i class="fa-solid fa-check"></i> Đã kết thúc ca</span>`}
                        </div>
                        <div style="font-size:13px;color:#64748b;display:flex;align-items:center;gap:14px;flex-wrap:wrap;">
                            <span><i class="fa-solid fa-phone" style="color:#10b981;"></i> SĐT: <a href="tel:${p.phone}" style="color:#0284c7;font-weight:750;text-decoration:none;">${p.phone}</a></span>
                            <span><i class="fa-solid fa-location-dot" style="color:#ef4444;"></i> ${escapeHtml(p.address)}</span>
                            <span><i class="fa-solid fa-user-group" style="color:#8b5cf6;"></i> Người nhà: <strong>${escapeHtml(p.contactPerson)}</strong></span>
                            <span><i class="fa-solid fa-coins" style="color:#d97706;"></i> Giá gói ca: <strong style="color:#dc2626;">${totalPrice.toLocaleString('vi-VN')} VNĐ</strong></span>
                        </div>
                    </div>
                </div>

                <div style="display:flex;gap:8px;align-items:center;">
                    <button type="button" onclick="nurseViewPatientSafe('${patientDataSafe}')"
                        style="padding:9px 16px;border-radius:9px;border:1.5px solid #cbd5e1;background:#fff;color:#334155;font-size:13px;font-weight:750;cursor:pointer;display:inline-flex;align-items:center;gap:6px;box-shadow:0 1px 3px rgba(0,0,0,0.04);">
                        <i class="fa-solid fa-file-medical" style="color:#0284c7;"></i> Xem Y Bạ Chi Tiết
                    </button>
                    <a href="tel:${p.phone}"
                        style="padding:9px 16px;border-radius:9px;border:none;background:linear-gradient(135deg, #10b981, #059669);color:#fff;font-size:13px;font-weight:750;cursor:pointer;text-decoration:none;display:inline-flex;align-items:center;gap:6px;box-shadow:0 2px 8px rgba(16,185,129,0.25);">
                        <i class="fa-solid fa-phone"></i> Gọi Khách Hàng
                    </a>
                </div>
            </div>

            <!-- Tình trạng bệnh án tóm tắt -->
            <div style="margin-top:14px;background:#fffbeb;border:1px solid #fde68a;border-radius:10px;padding:10px 14px;font-size:12.5px;color:#92400e;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;">
                <div>
                    <i class="fa-solid fa-notes-medical" style="color:#d97706;margin-right:6px;"></i>
                    <strong>Chẩn đoán & Tiền sử bệnh:</strong> ${escapeHtml(p.condition)}
                </div>
                <div>
                    <i class="fa-solid fa-user-doctor" style="color:#0284c7;margin-right:4px;"></i>
                    Bác sĩ chỉ định: <strong>${escapeHtml(p.doctor)}</strong>
                </div>
            </div>
        </div>

        <!-- THANH LỌC BUỔI TRỰC THEO NGÀY -->
        <div style="padding:14px 24px;background:#f8fafc;border-bottom:1px solid #e2e8f0;display:flex;align-items:center;gap:10px;overflow-x:auto;">
            <span style="font-size:12px;font-weight:800;color:#64748b;white-space:nowrap;"><i class="fa-solid fa-calendar-week" style="color:#0284c7;"></i> Chọn ngày:</span>
            ${dayFilterTabsHtml}
        </div>

        <!-- DANH SÁCH CHI TIẾT CÁC NGÀY TRỰC & LỘ TRÌNH CHĂM SÓC (GIỐNG STAFF) -->
        <div style="padding:24px;background:#f8fafc;display:flex;flex-direction:column;gap:16px;">
            ${displayDays.map((d, idx) => {
                const dObj = formatNurseTimelineDate(d.date);
                const isCancelled = (String(d.status || '').toUpperCase() === 'CANCELLED' || String(d.status || '').toLowerCase() === 'da_huy');
                const isDone = (String(d.status || '').toLowerCase() === 'completed');
                const isOngoing = (String(d.status || '').toLowerCase() === 'ongoing');

                let statusBadge = '';
                if (isCancelled) {
                    statusBadge = `<span style="background:#fee2e2;color:#b91c1c;border:1px solid #fca5a5;padding:4px 10px;border-radius:99px;font-size:11.5px;font-weight:800;"><i class="fa-solid fa-ban"></i> Đã hủy buổi này</span>`;
                } else if (isDone) {
                    statusBadge = `<span style="background:#dcfce7;color:#15803d;border:1px solid #86efac;padding:4px 10px;border-radius:99px;font-size:11.5px;font-weight:800;"><i class="fa-solid fa-circle-check"></i> Đã hoàn tất chăm sóc</span>`;
                } else if (isOngoing) {
                    statusBadge = `<span style="background:#eff6ff;color:#0284c7;border:1px solid #93c5fd;padding:4px 10px;border-radius:99px;font-size:11.5px;font-weight:800;"><i class="fa-solid fa-spinner fa-spin"></i> Đang trong ca trực</span>`;
                } else {
                    statusBadge = `<span style="background:#fef3c7;color:#b45309;border:1px solid #fde68a;padding:4px 10px;border-radius:99px;font-size:11.5px;font-weight:800;"><i class="fa-regular fa-clock"></i> Sắp tới / Ca đã lên lịch</span>`;
                }

                const nName = d.nurseName || 'Điều dưỡng BBCare';

                return `
                    <div style="background:#fff;border-radius:14px;border:1.5px solid ${isDone ? '#86efac' : (isCancelled ? '#fca5a5' : '#e2e8f0')};padding:18px 20px;box-shadow:0 2px 8px rgba(15,23,42,0.03);display:flex;flex-direction:column;gap:12px;">
                        <!-- Dòng 1: Banner Ngày & Giờ & Mã ca -->
                        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
                            <div style="display:flex;align-items:center;gap:14px;">
                                <!-- Khối Lịch Ngày -->
                                <div style="width:58px;height:58px;border-radius:12px;background:linear-gradient(135deg, #0284c7, #0369a1);color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;box-shadow:0 3px 8px rgba(2,132,199,0.2);">
                                    <span style="font-size:10px;font-weight:800;text-transform:uppercase;letter-spacing:0.3px;">${dObj.dow}</span>
                                    <span style="font-size:18px;font-weight:900;line-height:1.1;">${dObj.day}</span>
                                    <span style="font-size:9.5px;font-weight:700;">Th${dObj.month}</span>
                                </div>
                                <div>
                                    <div style="display:flex;align-items:center;gap:8px;margin-bottom:3px;">
                                        <span style="font-size:14px;font-weight:800;color:#0f172a;">Buổi ${d.dayIndex || (idx + 1)}: ${escapeHtml(d.serviceName || p.services[0])}</span>
                                        <span style="background:#e0f2fe;color:#0284c7;font-size:11px;font-weight:800;padding:2px 7px;border-radius:6px;">${d.apptCode || '#BK-2410'}</span>
                                    </div>
                                    <div style="font-size:12.5px;color:#64748b;display:flex;align-items:center;gap:10px;">
                                        <span><i class="fa-regular fa-clock" style="color:#0284c7;"></i> Khung giờ: <strong style="color:#334155;">${escapeHtml(d.slot || '08:00 – 12:00')}</strong></span>
                                        <span><i class="fa-regular fa-calendar-check" style="color:#10b981;"></i> Ngày: ${dObj.day}/${dObj.month}/${dObj.year}</span>
                                    </div>
                                </div>
                            </div>
                            <div>
                                ${statusBadge}
                            </div>
                        </div>

                        <!-- Dòng 2: Phụ trách & Sinh hiệu -->
                        <div style="background:#f8fafc;border-radius:10px;padding:12px 14px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;border:1px solid #f1f5f9;">
                            <div style="display:flex;align-items:center;gap:10px;">
                                <div style="width:36px;height:36px;border-radius:50%;background:#e0f2fe;color:#0284c7;display:flex;align-items:center;justify-content:center;font-size:16px;">
                                    <i class="fa-solid fa-user-nurse"></i>
                                </div>
                                <div>
                                    <div style="font-size:12px;color:#64748b;font-weight:700;">Điều dưỡng phụ trách buổi:</div>
                                    <div style="font-size:13px;font-weight:800;color:#0f172a;">${escapeHtml(nName)} <span style="background:#eff6ff;color:#0284c7;border:1px solid #bfdbfe;font-size:10px;padding:1px 6px;border-radius:99px;margin-left:4px;">Y Tế BBCare</span></div>
                                </div>
                            </div>

                            <div style="display:flex;align-items:center;gap:16px;font-size:12px;color:#475569;">
                                <span><i class="fa-solid fa-heart-pulse" style="color:#ef4444;"></i> HA: <strong>120/80 mmHg</strong></span>
                                <span><i class="fa-solid fa-lungs" style="color:#0284c7;"></i> SpO2: <strong>98%</strong></span>
                                <span><i class="fa-solid fa-temperature-half" style="color:#f59e0b;"></i> Nhiệt độ: <strong>36.8°C</strong></span>
                            </div>
                        </div>

                        <!-- Dòng 3: Nút tác vụ cho điều dưỡng -->
                        <div style="display:flex;justify-content:flex-end;gap:8px;align-items:center;padding-top:4px;">
                            ${!isCancelled ? `
                                <button type="button" onclick="switchTab('tab-active-shifts')"
                                    style="padding:7px 14px;border-radius:8px;border:1px solid #0284c7;background:#0284c7;color:#fff;font-size:12px;font-weight:750;cursor:pointer;display:inline-flex;align-items:center;gap:5px;">
                                    <i class="fa-solid fa-clipboard-check"></i> Vào ca / Ghi chép sinh hiệu
                                </button>
                            ` : ''}
                            <button type="button" onclick="nurseViewPatientSafe('${patientDataSafe}')"
                                style="padding:7px 14px;border-radius:8px;border:1px solid #cbd5e1;background:#fff;color:#475569;font-size:12px;font-weight:700;cursor:pointer;display:inline-flex;align-items:center;gap:5px;">
                                <i class="fa-solid fa-eye"></i> Xem hồ sơ
                            </button>
                        </div>
                    </div>
                `;
            }).join('')}
        </div>
    `;
}
window.renderNursePatientScheduleDetail = renderNursePatientScheduleDetail;

function nurseViewPatientSafe(encodedStr) {
    try {
        const obj = JSON.parse(decodeURIComponent(encodedStr));
        if (typeof viewPatientDetail === 'function') {
            viewPatientDetail(obj);
        }
    } catch(e) {
        console.warn('Lỗi nurseViewPatientSafe:', e);
    }
}
window.nurseViewPatientSafe = nurseViewPatientSafe;
