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
function normalizeProductImageUrl(rawUrl) {
    if (!rawUrl || typeof rawUrl !== 'string') return '';
    let url = rawUrl.trim();
    const driveMatch = url.match(/\/file\/d\/([a-zA-Z0-9_-]+)/) || url.match(/[?&]id=([a-zA-Z0-9_-]+)/);
    if (driveMatch && driveMatch[1]) {
        return 'https://lh3.googleusercontent.com/d/' + driveMatch[1];
    }
    const googleSearchMatch = url.match(/[?&]imgurl=([^&]+)/);
    if (googleSearchMatch && googleSearchMatch[1]) {
        try {
            return decodeURIComponent(googleSearchMatch[1]);
        } catch(e) {
            return googleSearchMatch[1];
        }
    }
    return url;
}
window.normalizeProductImageUrl = normalizeProductImageUrl;

function isShiftDateTimePassed(dateStr, timeSlotStr) {
    if (!dateStr) return false;
    const now = new Date();
    const todayStr = now.toISOString().split('T')[0];
    if (dateStr < todayStr) return true;
    if (dateStr > todayStr) return false;

    if (!timeSlotStr) return false;
    const slotLower = timeSlotStr.toLowerCase();
    let endHour = 23;
    let endMin = 59;

    if (slotLower.includes('-')) {
        const parts = slotLower.split('-');
        if (parts.length > 1) {
            const right = parts[1].replace(/[^0-9:]/g, '').trim();
            if (right.includes(':')) {
                const [h, m] = right.split(':').map(Number);
                if (!isNaN(h) && !isNaN(m)) {
                    endHour = h;
                    endMin = m;
                }
            }
        }
    } else if (slotLower.includes('sáng')) {
        endHour = 12; endMin = 0;
    } else if (slotLower.includes('chiều')) {
        endHour = 17; endMin = 30;
    } else if (slotLower.includes('tối')) {
        endHour = 21; endMin = 0;
    }

    const currentHour = now.getHours();
    const currentMin = now.getMinutes();
    if (currentHour > endHour || (currentHour === endHour && currentMin >= endMin)) {
        return true;
    }
    return false;
}
window.isShiftDateTimePassed = isShiftDateTimePassed;

// ==========================================================================
// ĐỒNG BỘ LỊCH HẸN CA TRỰC TRỰC TIẾP TỪ SPRING BOOT / SQL SERVER
// ==========================================================================
let hasFetchedBackendAppointments = false;
async function syncStaffAppointmentsFromBackend() {
    try {
        const res = await fetch('/api/appointments');
        if (res.ok) {
            const apiList = await res.json();
            if (Array.isArray(apiList)) {
                // Xóa bỏ các ca test đã bị xóa khỏi backend
                const apiCodes = new Set(apiList.map(a => a.code ? (a.code.startsWith('#') ? a.code : '#' + a.code) : ('#BK-' + a.id)));
                STAFF_APPOINTMENTS_DATA = STAFF_APPOINTMENTS_DATA.filter(sa => {
                    if (Number(sa.id) >= 500 && Number(sa.id) <= 650) return true; // ca mock gốc
                    return apiCodes.has(sa.code) || (sa.parentCode && apiCodes.has(sa.parentCode));
                });

                apiList.forEach(a => {
                    const aptCode = a.code ? (a.code.startsWith('#') ? a.code : '#' + a.code) : ('#BK-' + a.id);
                    
                    let scheduleDays = [];
                    if (a.scheduleDaysJson) {
                        try {
                            const parsed = JSON.parse(a.scheduleDaysJson);
                            if (Array.isArray(parsed) && parsed.length > 0) {
                                scheduleDays = parsed;
                            }
                        } catch(e) {}
                    }

                    if (scheduleDays.length > 1) {
                        // Tách từng buổi của gói theo tuần / nhiều ngày để hiển thị đúng từng ngày trong Staff
                        scheduleDays.forEach((sd, idx) => {
                            const shiftDate = sd.date || a.appointmentDate;
                            const shiftSlot = sd.slot || a.timeSlot;
                            const shiftCode = `${aptCode} (Buổi ${idx+1}/${scheduleDays.length})`;
                            const shiftId = `${a.id}_day_${idx+1}`;
                            
                            const isPassed = isShiftDateTimePassed(shiftDate, shiftSlot);
                            const isCancelled = a.status && a.status.toLowerCase() === 'cancelled';
                            const isCompleted = isPassed || (a.status && a.status.toLowerCase() === 'completed') || sd.status === 'COMPLETED';
                            const isCancelRequested = a.status && (a.status.toLowerCase() === 'cancel_requested' || a.status.toLowerCase() === 'cancelrequested');

                            const nurseObj = a.nurse;
                            const rawNurseId = (nurseObj && nurseObj.id) ? nurseObj.id : (a.nurseId || '');
                            const rawNurseName = (nurseObj && (nurseObj.fullName || nurseObj.name)) ? (nurseObj.fullName || nurseObj.name) : (a.nurseName || '');
                            const hasNurseAssigned = (rawNurseId && rawNurseId !== 'none' && rawNurseId !== '') || (rawNurseName && rawNurseName !== 'Chưa phân công' && rawNurseName !== '');

                            let shiftStatus = 'pending';
                            if (isCancelRequested) {
                                shiftStatus = 'cancel_requested';
                            } else if (isCancelled) {
                                shiftStatus = 'cancelled';
                            } else if (isCompleted) {
                                shiftStatus = 'completed';
                            } else if (hasNurseAssigned) {
                                shiftStatus = 'busy';
                            } else {
                                shiftStatus = 'pending';
                            }

                            const assignedNurseKey = hasNurseAssigned ? (rawNurseId || 'hong') : 'none';
                            let assignedNurseName = hasNurseAssigned ? (rawNurseName || 'ĐD. Nguyễn Thị Ánh Hồng') : 'Chưa phân công';
                            if (hasNurseAssigned && (!rawNurseName || rawNurseName === 'Chưa phân công')) {
                                const fn = STAFF_NURSES_LIST.find(n => n.key === assignedNurseKey || n.id === assignedNurseKey);
                                if (fn) assignedNurseName = fn.name;
                            }

                            const existing = STAFF_APPOINTMENTS_DATA.find(x => x.id === shiftId || x.code === shiftCode);
                            const mapped = {
                                id: shiftId,
                                rawId: a.id,
                                code: shiftCode,
                                parentCode: aptCode,
                                patient: a.patientName || 'Khách hàng BBCare',
                                phone: a.patientPhone || '0905 123 456',
                                address: a.patientAddress || 'Đà Nẵng',
                                service: `${a.serviceName || 'Chăm sóc y tế tại nhà'} (Gói ${scheduleDays.length} buổi)`,
                                nurseKey: assignedNurseKey,
                                nurseName: assignedNurseName,
                                date: shiftDate,
                                slot: shiftSlot,
                                status: shiftStatus,
                                statusText: (shiftStatus === 'completed') ? 'Đã hoàn thành' : ((shiftStatus === 'cancelled') ? 'Đã hủy' : (hasNurseAssigned ? 'Đã gán Y tá' : 'Chờ điều phối')),
                                rating: (shiftStatus === 'completed' && a.rating && a.rating > 0) ? a.rating : null,
                                review: (shiftStatus === 'completed') ? (a.review || null) : null,
                                refundAmount: a.refundAmount,
                                refundBankName: a.refundBankName,
                                refundAccountNumber: a.refundAccountNumber,
                                refundAccountHolder: a.refundAccountHolder,
                                refundQrImage: a.refundQrImage,
                                refundStatus: a.refundStatus,
                                refundedAt: a.refundedAt,
                                refundNote: a.refundNote,
                                cancelReason: a.cancelReason || a.nurseCancelReason,
                                dayIndex: idx + 1,
                                totalDays: scheduleDays.length
                            };

                            if (!existing) {
                                STAFF_APPOINTMENTS_DATA.unshift(mapped);
                            } else {
                                Object.assign(existing, mapped);
                            }
                        });
                    } else {
                        // Ca đơn 1 buổi
                        const isPassed = isShiftDateTimePassed(a.appointmentDate, a.timeSlot);
                        const isCancelled = a.status && a.status.toLowerCase() === 'cancelled';
                        const isCompleted = isPassed || (a.status && a.status.toLowerCase() === 'completed');
                        const isCancelRequested = a.status && (a.status.toLowerCase() === 'cancel_requested' || a.status.toLowerCase() === 'cancelrequested');

                        const nurseObj = a.nurse;
                        const rawNurseId = (nurseObj && nurseObj.id) ? nurseObj.id : (a.nurseId || '');
                        const rawNurseName = (nurseObj && (nurseObj.fullName || nurseObj.name)) ? (nurseObj.fullName || nurseObj.name) : (a.nurseName || '');
                        const hasNurseAssigned = (rawNurseId && rawNurseId !== 'none' && rawNurseId !== '') || (rawNurseName && rawNurseName !== 'Chưa phân công' && rawNurseName !== '');

                        let mappedStatus = 'pending';
                        if (isCancelRequested) {
                            mappedStatus = 'cancel_requested';
                        } else if (isCancelled) {
                            mappedStatus = 'cancelled';
                        } else if (isCompleted) {
                            mappedStatus = 'completed';
                        } else if (hasNurseAssigned) {
                            mappedStatus = 'busy';
                        } else {
                            mappedStatus = 'pending';
                        }

                        const assignedNurseKey = hasNurseAssigned ? (rawNurseId || 'hong') : 'none';
                        let assignedNurseName = hasNurseAssigned ? (rawNurseName || 'ĐD. Nguyễn Thị Ánh Hồng') : 'Chưa phân công';
                        if (hasNurseAssigned && (!rawNurseName || rawNurseName === 'Chưa phân công')) {
                            const fn = STAFF_NURSES_LIST.find(n => n.key === assignedNurseKey || n.id === assignedNurseKey);
                            if (fn) assignedNurseName = fn.name;
                        }
                        
                        const existing = STAFF_APPOINTMENTS_DATA.find(x => x.code === aptCode || x.code === a.code || String(x.id) === String(a.id));
                        const mapped = {
                            id: a.id,
                            rawId: a.id,
                            code: aptCode,
                            parentCode: aptCode,
                            patient: a.patientName || 'Khách hàng BBCare',
                            phone: a.patientPhone || '0905 123 456',
                            address: a.patientAddress || 'Đà Nẵng',
                            service: a.serviceName || 'Chăm sóc y tế tại nhà',
                            nurseKey: assignedNurseKey,
                            nurseName: assignedNurseName,
                            date: a.appointmentDate,
                            slot: a.timeSlot,
                            status: mappedStatus,
                            statusText: (mappedStatus === 'completed') ? 'Đã hoàn thành' : ((mappedStatus === 'cancelled') ? 'Đã hủy' : (hasNurseAssigned ? 'Đã gán Y tá' : 'Chờ điều phối')),
                            rating: (mappedStatus === 'completed' && a.rating && a.rating > 0) ? a.rating : null,
                            review: (mappedStatus === 'completed') ? (a.review || null) : null,
                            refundAmount: a.refundAmount,
                            refundBankName: a.refundBankName,
                            refundAccountNumber: a.refundAccountNumber,
                            refundAccountHolder: a.refundAccountHolder,
                            refundQrImage: a.refundQrImage,
                            refundStatus: a.refundStatus,
                            refundedAt: a.refundedAt,
                            refundNote: a.refundNote,
                            cancelReason: a.cancelReason || a.nurseCancelReason
                        };

                        if (!existing) {
                            STAFF_APPOINTMENTS_DATA.unshift(mapped);
                        } else {
                            Object.assign(existing, mapped);
                        }
                    }
                });
                renderAppointmentsTable();
            }
        }
    } catch(err) {
        console.warn('Lỗi kết nối API lịch hẹn /api/appointments:', err);
    }
}

/**
 * BBCare Homecare - Bộ máy điều hành các Cổng: Điều Dưỡng, Nhân Viên Vận Hành, Quản Trị
 */

// Toast notification
function showToast(message, type = 'success') {
    let container = document.getElementById('toastContainer');
    if (!container) {
        container = document.createElement('div');
        container.id = 'toastContainer';
        container.className = 'toast-container';
        document.body.appendChild(container);
    }

    const toast = document.createElement('div');
    toast.className = `toast-item ${type}`;
    
    let icon = 'fa-circle-check';
    if (type === 'danger') icon = 'fa-circle-xmark';
    if (type === 'warning') icon = 'fa-triangle-exclamation';

    toast.innerHTML = `
        <i class="fa-solid ${icon}" style="font-size: 18px; color: ${type === 'danger' ? '#ef4444' : type === 'warning' ? '#f59e0b' : '#10b981'};"></i>
        <span>${message}</span>
    `;

    container.appendChild(toast);

    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateX(100%)';
        toast.style.transition = 'all 0.3s ease';
        setTimeout(() => toast.remove(), 300);
    }, 3500);
}

// Modal helpers
function openModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.classList.add('active');
        modal.style.display = 'flex';
        modal.style.visibility = 'visible';
        modal.style.opacity = '1';
        modal.style.zIndex = '99999';
    }
}
window.openModal = openModal;

function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.classList.remove('active');
        modal.style.display = 'none';
        modal.style.visibility = '';
        modal.style.opacity = '';
    }
}
window.closeModal = closeModal;

// Tab navigation
function switchTab(tabId, el) {
    const panes = document.querySelectorAll('.tab-pane');
    panes.forEach(pane => pane.classList.remove('active'));

    const target = document.getElementById(tabId);
    if (target) {
        target.classList.add('active');
        if (tabId === 'tab-inventory' && typeof syncStaffInventoryFromBackend === 'function') {
            syncStaffInventoryFromBackend();
        }
        if (tabId === 'tab-equipment-orders') {
            if (typeof renderStaffEquipmentOrdersTable === 'function') renderStaffEquipmentOrdersTable();
            if (typeof syncStaffEquipmentOrdersFromBackend === 'function') syncStaffEquipmentOrdersFromBackend();
        }
        if (tabId === 'tab-equipment-return') {
            if (typeof renderStaffEquipmentReturnTable === 'function') renderStaffEquipmentReturnTable();
        }
    }

    if (el) {
        const links = document.querySelectorAll('.sidebar-link');
        links.forEach(l => l.classList.remove('active'));
        el.classList.add('active');

        const topbarTitle = document.getElementById('topbarPageTitle');
        if (topbarTitle) {
            const linkText = el.querySelector('.sidebar-link-content span');
            if (linkText) {
                topbarTitle.innerText = linkText.innerText;
            }
        }
    }

    const sidebar = document.querySelector('.portal-sidebar');
    if (sidebar) sidebar.classList.remove('open');

    // Tự động cuộn lên đầu trang khi đổi tab để tránh giao diện bị lệch / khoảng trắng lớn đè lên
    window.scrollTo({ top: 0, behavior: 'instant' });
    const portalMain = document.querySelector('.portal-main');
    if (portalMain) portalMain.scrollTop = 0;
    const sidebarNav = document.querySelector('.sidebar-nav-container');
    if (sidebarNav) sidebarNav.scrollLeft = 0;
    const sidebarEl = document.querySelector('.portal-sidebar');
    if (sidebarEl) sidebarEl.scrollLeft = 0;
}

// Mobile sidebar toggle
function toggleSidebar() {
    const sidebar = document.querySelector('.portal-sidebar');
    if (sidebar) {
        sidebar.classList.toggle('open');
    }
}

// Logout
function logoutPortal(roleName) {
    if (confirm(`B?n c? ch?c ch?n mu?n ??ng xu?t kh?i C?ng ${roleName}?`)) {
        localStorage.removeItem('bbcare_role');
        localStorage.removeItem('bbcare_logged_in');
        localStorage.removeItem('bbcare_user_name');
        localStorage.removeItem('bbcare_user_email');
        window.location.href = '/login';
    }
}

// Global click dismiss modal
window.addEventListener('click', function(e) {
    if (e.target.classList && e.target.classList.contains('portal-modal')) {
        e.target.classList.remove('active');
    }
});


/* ==========================================================================
   1. ĐIỀU DƯỠNG VIÊN (NURSE) LOGIC
   ========================================================================== */

function acceptBooking(requestId, patientName) {
    if (confirm(`Bạn có chắc chắn muốn TIẾP NHẬN ca trực của bệnh nhân ${patientName}?`)) {
        const row = document.getElementById(`request-row-${requestId}`) || document.getElementById(`request-row-client-${requestId}`);
        if (row) {
            row.style.display = 'none';
        }

        // 1. Cập nhật vào cơ sở dữ liệu lịch hẹn chung của khách hàng (bbcare_appointments_db)
        try {
            const raw = localStorage.getItem('bbcare_appointments_db');
            if (raw) {
                const list = JSON.parse(raw);
                const apt = list.find(x => x.code === requestId || ('#' + x.code) === requestId || String(x.code).includes(requestId)) || list.find(x => x.patientName === patientName);
                if (apt) {
                    apt.status = 'CONFIRMED';
                    apt.statusText = 'ĐD. Nguyễn Thị Ánh Hồng đã tiếp nhận ca & đang chuẩn bị dụng cụ';
                    apt.nurseId = 'hong';
                    apt.nurseName = 'ĐD. Nguyễn Thị Ánh Hồng';
                    localStorage.setItem('bbcare_appointments_db', JSON.stringify(list));
                }
            }
        } catch(e) { console.warn(e); }

        // 2. Cập nhật vào kho dữ liệu điều phối của Staff (STAFF_APPOINTMENTS_DATA)
        if (typeof STAFF_APPOINTMENTS_DATA !== 'undefined' && Array.isArray(STAFF_APPOINTMENTS_DATA)) {
            let staffApt = STAFF_APPOINTMENTS_DATA.find(a => String(a.id) === String(requestId) || a.code === requestId || a.patient === patientName);
            if (staffApt) {
                staffApt.status = 'busy';
                staffApt.nurseKey = 'hong';
                staffApt.nurseName = 'ĐD. Nguyễn Thị Ánh Hồng';
            }
            try {
                localStorage.setItem('bbcare_staff_appointments', JSON.stringify(STAFF_APPOINTMENTS_DATA));
            } catch(_) {}
        }

        showToast(`Đã tiếp nhận thành công ca trực #${requestId} (${patientName})! Thông báo đã gửi tới gia đình bệnh nhân.`, 'success');
        updateRequestBadge(-1);

        // Phát tín hiệu cập nhật liên thông qua các tab
        if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
            try {
                window.dispatchEvent(new CustomEvent('bbcare_shift_accepted', { detail: { requestId, patientName } }));
            } catch(_) {}
        }
    }
}

function openRejectModal(requestId, patientName, code) {
    openNurseCancelShiftModal(requestId, patientName, code);
}


function updateRequestBadge(delta) {
    const badges = document.querySelectorAll('.request-count-badge');
    badges.forEach(b => {
        let count = parseInt(b.innerText) || 0;
        count = Math.max(0, count + delta);
        b.innerText = count;
    });
}

function viewPatientDetail(patient) {
    document.getElementById('pDetailName').innerText = patient.name;
    document.getElementById('pDetailAgeGender').innerText = `${patient.age} tuổi • ${patient.gender}`;
    document.getElementById('pDetailPhone').innerText = patient.phone;
    document.getElementById('pDetailAddress').innerText = patient.address;
    document.getElementById('pDetailCondition').innerText = patient.condition;
    document.getElementById('pDetailInstructions').innerText = patient.instructions;
    document.getElementById('pDetailDoctor').innerText = patient.doctor || 'BS. Lê Hoàng Quân';
    document.getElementById('pDetailContactPerson').innerText = patient.contactPerson || 'Con gái';
    
    const callBtn = document.getElementById('pDetailCallBtn');
    if (callBtn) callBtn.href = `tel:${patient.phone}`;

    openModal('patientDetailModal');
}

function openContactClientModal(clientName, phone) {
    document.getElementById('contactModalClientName').innerText = clientName;
    document.getElementById('contactModalPhone').innerText = phone;
    document.getElementById('contactCallLink').href = `tel:${phone}`;
    openModal('contactClientModal');
}

function sendQuickMessage(msg) {
    showToast(`Đã gửi tin nhắn tới người nhà: "${msg}"`, 'success');
    closeModal('contactClientModal');
}

function openHealthStatusModal(shiftId, patientName) {
    document.getElementById('healthModalShiftId').value = shiftId;
    document.getElementById('healthModalPatientName').innerText = patientName;
    openModal('updateHealthModal');
}

function submitHealthStatus(e) {
    e.preventDefault();
    const patientName = document.getElementById('healthModalPatientName').innerText;
    const bp = document.getElementById('healthBP').value;
    const hr = document.getElementById('healthHR').value;
    const spo2 = document.getElementById('healthSpO2').value;
    const temp = document.getElementById('healthTemp').value;

    // Đồng bộ lên 4 thẻ chỉ số sinh hiệu lớn
    const dispBp = document.getElementById('vitalDisplayBp');
    const dispHr = document.getElementById('vitalDisplayHr');
    const dispSpo2 = document.getElementById('vitalDisplaySpo2');
    const dispTemp = document.getElementById('vitalDisplayTemp');

    if (dispBp && bp) dispBp.innerText = bp;
    if (dispHr && hr) dispHr.innerText = hr;
    if (dispSpo2 && spo2) dispSpo2.innerText = spo2;
    if (dispTemp && temp) dispTemp.innerText = temp;

    closeModal('updateHealthModal');
    showToast(`Đã cập nhật chỉ số sinh hiệu cho ${patientName}: Huyết áp ${bp}, Mạch ${hr} bpm, SpO2 ${spo2}%, Thân nhiệt ${temp}°C`, 'success');
}

function confirmCompleteTodayShift(shiftId, patientName) {
    if (!confirm(`Xác nhận ĐÃ HOÀN THÀNH ca trực hôm nay cho bệnh nhân ${patientName}?\n\nHệ thống sẽ chốt thời gian và tự động ghi nhận thù lao vào tài khoản của bạn.`)) {
        return;
    }

    // Cập nhật huy hiệu trạng thái ca trực ở Tab 3
    const targetBadge = document.getElementById(`status-badge-${shiftId}`) || document.getElementById('status-badge-current');
    if (targetBadge) {
        targetBadge.className = 'shift-status-pill completed';
        targetBadge.innerHTML = '<i class="fa-solid fa-circle-check" style="color: #16a34a; font-size: 16px;"></i> <span>Ca trực hôm nay đã hoàn thành</span>';
    }

    // Cập nhật huy hiệu ở Dashboard (nếu có)
    const dashBadge = document.getElementById('status-badge-101');
    if (dashBadge) {
        dashBadge.className = 'badge-status badge-completed';
        dashBadge.innerHTML = '<i class="fa-solid fa-circle-check"></i> Đã hoàn thành ca';
    }

    // Cập nhật nút xác nhận ở Tab 3 thành banner hoàn tất
    const actionArea = document.getElementById('shiftCompletionActionArea');
    if (actionArea) {
        const timeNow = new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
        actionArea.innerHTML = `
            <div class="completed-today-badge-banner">
                <i class="fa-solid fa-circle-check" style="font-size: 24px;"></i>
                <div>
                    <div><strong>ĐÃ XÁC NHẬN HOÀN THÀNH CA HÔM NAY</strong></div>
                    <small style="opacity: 0.9;">Ghi nhận chốt ca lúc: ${timeNow}</small>
                </div>
            </div>
        `;
    }

    try {
        localStorage.setItem('bbcare_shift_completed_' + shiftId, 'true');
        const raw = localStorage.getItem('bbcare_appointments_db');
        if (raw) {
            const list = JSON.parse(raw);
            const appt = list.find(x => x.code === shiftId || ('#' + x.code) === shiftId || String(x.code).includes(shiftId)) || list[0];
            if (appt) {
                appt.status = 'COMPLETED';
                appt.statusText = 'Ca trực đã hoàn thành';
                if (appt.scheduleDays && appt.scheduleDays.length > 0) {
                    appt.scheduleDays[0].status = 'COMPLETED';
                    appt.scheduleDays[0].statusText = 'Đã hoàn thành';
                }
                localStorage.setItem('bbcare_appointments_db', JSON.stringify(list));
            }
        }
    } catch(err) {
        console.warn(err);
    }

    showToast(`Tuyệt vời! Ca trực hôm nay của ${patientName} đã hoàn thành. Thù lao đã được cộng vào ví cá nhân.`, 'success');
}

function updateServiceStatus(shiftId, newStatus) {
    const statusMap = {
        'traveling': { text: 'Đang di chuyển', class: 'badge-ongoing', icon: 'fa-motorcycle' },
        'arrived': { text: 'Đã đến nơi', class: 'badge-confirmed', icon: 'fa-house-user' },
        'caring': { text: 'Đang chăm sóc', class: 'badge-ongoing', icon: 'fa-heart-pulse' },
        'completed': { text: 'Đã hoàn thành', class: 'badge-completed', icon: 'fa-circle-check' }
    };

    const targetBadge = document.getElementById(`status-badge-${shiftId}`);
    if (targetBadge && statusMap[newStatus]) {
        targetBadge.className = `badge-status ${statusMap[newStatus].class}`;
        targetBadge.innerHTML = `<i class="fa-solid ${statusMap[newStatus].icon}"></i> ${statusMap[newStatus].text}`;
    }

    showToast(`Cập nhật trạng thái ca: ${statusMap[newStatus].text}`, 'success');
}

function handleCertificateUpload(e) {
    const files = e.target.files;
    if (files.length > 0) {
        showToast(`Đã tải lên tệp: ${files[0].name} (Đang chuyển cho Nhân viên vận hành thẩm định)`, 'success');
        const list = document.getElementById('certListContainer');
        if (list) {
            const card = document.createElement('div');
            card.className = 'shift-card';
            card.innerHTML = `
                <div class="shift-main-info">
                    <div class="stat-icon-box stat-blue"><i class="fa-solid fa-file-shield"></i></div>
                    <div class="shift-details">
                        <h4>${files[0].name}</h4>
                        <p class="shift-meta"><span><i class="fa-regular fa-clock"></i> Vừa nộp</span> <span><i class="fa-solid fa-hard-drive"></i> ${(files[0].size / 1024).toFixed(1)} KB</span></p>
                    </div>
                </div>
                <div><span class="badge-status badge-pending"><i class="fa-solid fa-clock"></i> Chờ Nhân viên duyệt</span></div>
            `;
            list.prepend(card);
        }
    }
}

function handleProfileUpdate(e) {
    e.preventDefault();
    showToast('Thông tin cá nhân Điều dưỡng đã được cập nhật thành công!', 'success');
}


/* ==========================================================================
   2. NHÂN VIÊN VẬN HÀNH (STAFF) LOGIC
   ========================================================================== */

// Duyệt đơn thuê
function approveRental(rentalId, customerName, equipName) {
    if (confirm(`Xác nhận DUYỆT đơn thuê ${equipName} cho khách hàng ${customerName}?`)) {
        const row = document.getElementById(`rental-row-${rentalId}`);
        if (row) {
            const badge = row.querySelector('.badge-status');
            if (badge) {
                badge.className = 'badge-status badge-completed';
                badge.innerHTML = '<i class="fa-solid fa-check"></i> Đã duyệt & Xuất kho';
            }
            const actionBtn = row.querySelector('.rental-action-btn');
            if (actionBtn) actionBtn.style.display = 'none';
        }
        showToast(`Nhân viên đã duyệt đơn thuê #${rentalId} (${equipName}) và xuất lệnh giao tận nhà!`, 'success');
    }
}

// Thu hồi & hoàn cọc
function openReturnModal(rentalId, customerName, equipName, depositAmount) {
    document.getElementById('returnModalId').value = rentalId;
    document.getElementById('returnModalCustomer').innerText = customerName;
    document.getElementById('returnModalEquip').innerText = equipName;
    document.getElementById('returnModalDeposit').innerText = depositAmount;
    openModal('equipmentReturnModal');
}

function submitEquipmentReturn(e) {
    e.preventDefault();
    const rentalId = document.getElementById('returnModalId').value;
    const condition = document.getElementById('returnCondition').value;
    const refund = document.getElementById('returnRefundAmt').value;

    const row = document.getElementById(`return-row-${rentalId}`);
    if (row) {
        const badge = row.querySelector('.badge-status');
        if (badge) {
            badge.className = 'badge-status badge-completed';
            badge.innerHTML = '<i class="fa-solid fa-box-archive"></i> Đã hoàn tất trả máy';
        }
        const btn = row.querySelector('.btn-process-return');
        if (btn) btn.style.display = 'none';
    }

    closeModal('equipmentReturnModal');
    showToast(`Nhân viên đã nghiệm thu thiết bị #${rentalId} (${condition}) và hoàn trả ${refund} cọc cho khách.`, 'success');
}

// ==========================================================================
// QUẢN LÝ LỊCH HẸN & ĐỒNG BỘ CA TRỰC ĐIỀU DƯỠNG (CENTRALIZED STORE)
// ==========================================================================
let STAFF_APPOINTMENTS_DATA = [
    {
        id: '601',
        code: '#BK-8821',
        patient: 'Ông Vũ Đình Phúc (80 tuổi)',
        phone: '0905777666',
        address: '89 Ngô Quyền, Q. Sơn Trà',
        service: 'Vật lý trị liệu hồi phục tai biến',
        nurseKey: 'quan',
        nurseName: 'BS. Lê Hoàng Quân',
        date: '2026-10-11',
        slot: '08:00 - 10:30 (Sáng)',
        status: 'completed',
        statusText: 'Đã hoàn thành',
        rating: 5.0,
        review: 'Bác sĩ Quân xoa bóp và tập phục hồi rất ân cần, bố tôi đỡ mỏi nhiều.'
    },
    {
        id: '603',
        code: '#BK-8819',
        patient: 'Bà Trần Ánh Nguyệt (72 tuổi)',
        phone: '0905123456',
        address: '28 Bạch Đằng, Q. Hải Châu',
        service: 'Thay băng & Rửa vết thương mổ',
        nurseKey: 'mai',
        nurseName: 'ĐD. Trần Thị Mai',
        date: '2026-10-11',
        slot: '14:00 - 16:30 (Chiều)',
        status: 'completed',
        statusText: 'Đã hoàn thành',
        rating: 5.0,
        review: 'Chị Mai làm rất nhẹ nhàng, vết thương không bị đau rát, chu đáo 10/10.'
    },
    {
        id: '604',
        code: '#BK-8815',
        patient: 'Anh Hoàng Minh Trí (45 tuổi)',
        phone: '0908786168',
        address: '56 Nguyễn Hữu Thọ, Q. Cẩm Lệ',
        service: 'Chăm sóc vết mổ ruột thừa tại nhà',
        nurseKey: 'minh',
        nurseName: 'ĐD. Nguyễn Văn Minh',
        date: '2026-10-11',
        slot: '08:00 - 10:30 (Sáng)',
        status: 'completed',
        statusText: 'Đã hoàn thành',
        rating: 4.5,
        review: 'Y tá Minh sát trùng rất kỹ, đến đúng hẹn, hướng dẫn kiêng cữ cặn kẽ.'
    },
    {
        id: '602',
        code: '#BK-8822',
        patient: 'Bà Ngô Thị Tuyết (64 tuổi)',
        phone: '0912334455',
        address: '14 Tôn Đức Thắng, Q. Liên Chiểu',
        service: 'Thay băng vết mổ xương đùi',
        nurseKey: 'none',
        nurseName: 'Chưa phân công',
        date: '2026-10-11',
        slot: '17:00 - 19:00 (Tối)',
        status: 'pending',
        statusText: 'Chờ điều phối',
        rating: null,
        review: 'Chưa diễn ra (Chưa có đánh giá)'
    },
    {
        id: '501',
        code: '#LH-4101',
        patient: 'Ông Trần Văn Hùng (68 tuổi)',
        phone: '0903555777',
        address: '15 Lê Duẩn, Q. Hải Châu',
        service: 'Cho ăn qua ống Sonde dạ dày',
        nurseKey: 'minh',
        nurseName: 'ĐD. Nguyễn Văn Minh',
        date: '2026-10-11',
        slot: '14:00 - 16:30 (Chiều)',
        status: 'busy',
        statusText: 'Đã gán Y tá',
        rating: null,
        review: 'Đang theo dõi ca trực'
    },
    {
        id: '502',
        code: '#LH-4102',
        patient: 'Bà Lê Thị Thảo (55 tuổi)',
        phone: '0913999888',
        address: '42 Nguyễn Huệ, Q. Hải Châu',
        service: 'Truyền nước biển / dịch tại nhà',
        nurseKey: 'lan',
        nurseName: 'ĐD. Trần Thị Lan',
        date: '2026-10-11',
        slot: '11:00 - 13:00 (Trưa)',
        status: 'busy',
        statusText: 'Đã gán Y tá',
        rating: null,
        review: 'Đang theo dõi ca trực'
    }
];

const STANDARD_TIME_SLOTS = [
    '08:00 - 10:30 (Sáng)',
    '11:00 - 13:00 (Trưa)',
    '14:00 - 16:30 (Chiều)',
    '17:00 - 19:00 (Tối)'
];

let staffCurrentDateFilter = 'all';

function setAppointmentQuickDate(type) {
    const input = document.getElementById('appointmentDateFilter');
    if (!input) return;
    if (type === 'all') {
        input.value = '';
        staffCurrentDateFilter = 'all';
        renderAppointmentsTable();
        return;
    }
    const now = new Date();
    if (type === 'tomorrow') {
        now.setDate(now.getDate() + 1);
    }
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');
    input.value = `${yyyy}-${mm}-${dd}`;
    staffCurrentDateFilter = input.value;
    renderAppointmentsTable();
}

function filterAppointmentsByDate(dateStr) {
    staffCurrentDateFilter = (dateStr && dateStr.trim()) ? dateStr.trim() : 'all';
    renderAppointmentsTable();
}

function handleAppointmentSearch(query) {
    renderAppointmentsTable();
}

function filterAppointmentsByStatus(status) {
    renderAppointmentsTable();
}

function renderAppointmentsTable() {

    if (!hasFetchedBackendAppointments) {
        hasFetchedBackendAppointments = true;
        syncStaffAppointmentsFromBackend();
    }

    const tbody = document.getElementById('appointmentListTableBody');
    if (!tbody) return;

    // Tự động đồng bộ các ca đặt mới từ Khách Hàng vào STAFF_APPOINTMENTS_DATA
    try {
        const raw = localStorage.getItem('bbcare_appointments_db');
        if (raw) {
            const clientAppts = JSON.parse(raw);
            if (Array.isArray(clientAppts)) {
                clientAppts.forEach((ca, idx) => {
                    const aptCode = ca.code ? (ca.code.startsWith('#') ? ca.code : '#' + ca.code) : ('#BK-C' + idx);
                    
                    const hasValidRating = (typeof ca.rating === 'number' && ca.rating > 0);
                    const clientRating = hasValidRating ? ca.rating : null;
                    const clientReview = hasValidRating ? (ca.review || 'Khách đã đánh giá dịch vụ.') : (ca.review || null);

                    const hasClientNurse = ((ca.nurseId && ca.nurseId !== 'none' && ca.nurseId !== '') || (ca.nurseName && ca.nurseName !== 'Chưa phân công' && ca.nurseName !== ''));

                    let mappedStatus = 'pending';
                    if (ca.status && ca.status.toUpperCase() === 'COMPLETED') mappedStatus = 'completed';
                    else if (ca.status && ca.status.toUpperCase() === 'CANCELLED') mappedStatus = 'cancelled';
                    else if (ca.status && (ca.status.toUpperCase() === 'CANCEL_REQUESTED' || ca.status === 'cancel_requested')) mappedStatus = 'cancel_requested';
                    else if (hasClientNurse) mappedStatus = 'busy';
                    else mappedStatus = 'pending';

                    const resolvedNurseKey = hasClientNurse ? (ca.nurseId || 'hong') : 'none';
                    let resolvedNurseName = hasClientNurse ? (ca.nurseName || 'ĐD. Nguyễn Thị Ánh Hồng') : 'Chưa phân công';
                    if (hasClientNurse && (!ca.nurseName || ca.nurseName === 'Chưa phân công')) {
                        const fn = STAFF_NURSES_LIST.find(n => n.key === resolvedNurseKey || n.id === resolvedNurseKey);
                        if (fn) resolvedNurseName = fn.name;
                    }

                    if (ca.scheduleDays && ca.scheduleDays.length > 1) {
                        ca.scheduleDays.forEach((sd, sIdx) => {
                            const sDate = sd.date || ca.dateStr;
                            const sSlot = sd.slot || ca.timeRange || '08:00 - 10:30 (Sáng)';
                            const sCode = `${aptCode} (Buổi ${sIdx+1}/${ca.scheduleDays.length})`;
                            const sId = `${ca.code || ('client_' + idx)}_day_${sIdx+1}`;
                            const isPassed = isShiftDateTimePassed(sDate, sSlot);
                            let sStatus = isPassed ? 'completed' : mappedStatus;

                            const existingShift = STAFF_APPOINTMENTS_DATA.find(sa => sa.id === sId || sa.code === sCode);
                            const mappedShift = {
                                id: sId,
                                code: sCode,
                                parentCode: aptCode,
                                patient: ca.patientName || 'Khách hàng BBCare',
                                phone: ca.nursePhone || '0905 123 456',
                                address: ca.addr || 'Đà Nẵng',
                                service: `${ca.service || 'Chăm sóc y tế tại nhà'} (Gói ${ca.scheduleDays.length} buổi)`,
                                nurseKey: resolvedNurseKey,
                                nurseName: resolvedNurseName,
                                date: sDate,
                                slot: sSlot,
                                status: sStatus,
                                statusText: (sStatus === 'completed') ? 'Đã hoàn thành' : ((sStatus === 'cancelled') ? 'Đã hủy' : (hasClientNurse ? 'Đã gán Y tá' : 'Chờ điều phối')),
                                rating: (sStatus === 'completed') ? clientRating : null,
                                review: (sStatus === 'completed') ? clientReview : null,
                                complaint: ca.complaint || null,
                                complaintCategory: ca.complaintCategory || null,
                                hasComplaint: !!ca.hasComplaint
                            };
                            if (!existingShift) {
                                STAFF_APPOINTMENTS_DATA.unshift(mappedShift);
                            } else {
                                Object.assign(existingShift, mappedShift);
                            }
                        });
                    } else {
                        const existing = STAFF_APPOINTMENTS_DATA.find(sa => sa.code === aptCode || sa.code === ca.code || String(sa.id) === String(ca.code));
                        const isPassed = isShiftDateTimePassed(ca.dateStr, ca.timeRange);
                        const sStatus = isPassed ? 'completed' : mappedStatus;

                        if (!existing) {
                            STAFF_APPOINTMENTS_DATA.unshift({
                                id: ca.code || ('client_' + idx),
                                code: aptCode,
                                patient: ca.patientName || 'Khách hàng BBCare',
                                phone: ca.nursePhone || '0905 123 456',
                                address: ca.addr || 'Đà Nẵng',
                                service: ca.service || 'Chăm sóc y tế tại nhà',
                                nurseKey: resolvedNurseKey,
                                nurseName: resolvedNurseName,
                                date: ca.dateStr || '2026-10-12',
                                slot: ca.timeRange || '08:00 - 10:30 (Sáng)',
                                status: sStatus,
                                statusText: (sStatus === 'completed') ? 'Đã hoàn thành' : ((sStatus === 'cancelled') ? 'Đã hủy' : (hasClientNurse ? 'Đã gán Y tá' : 'Chờ điều phối')),
                                rating: (sStatus === 'completed') ? clientRating : null,
                                review: (sStatus === 'completed') ? clientReview : null,
                                complaint: ca.complaint || null,
                                complaintCategory: ca.complaintCategory || null,
                                hasComplaint: !!ca.hasComplaint
                            });
                        } else {
                            existing.status = sStatus;
                            existing.nurseKey = resolvedNurseKey;
                            existing.nurseName = resolvedNurseName;
                            existing.statusText = (sStatus === 'completed') ? 'Đã hoàn thành' : ((sStatus === 'cancelled') ? 'Đã hủy' : (hasClientNurse ? 'Đã gán Y tá' : 'Chờ điều phối'));
                            if (clientRating) existing.rating = clientRating;
                            if (clientReview) existing.review = clientReview;
                            if (ca.complaint) existing.complaint = ca.complaint;
                            if (ca.complaintCategory) existing.complaintCategory = ca.complaintCategory;
                            if (ca.hasComplaint) existing.hasComplaint = ca.hasComplaint;
                            if (ca.patientName) existing.patient = ca.patientName;
                            if (ca.addr) existing.address = ca.addr;
                            if (ca.dateStr) existing.date = ca.dateStr;
                            if (ca.timeRange) existing.slot = ca.timeRange;
                        }
                    }
                });
            }
        }
    } catch(err) {
        console.warn(err);
    }

    // Đảm bảo mọi ca chưa hoàn thành (hoặc chưa đánh giá) KHÔNG BAO GIỜ hiển thị điểm sao
    STAFF_APPOINTMENTS_DATA.forEach(apt => {
        if (apt.status !== 'completed') {
            apt.rating = null;
        }
    });

    const dateInput = document.getElementById('appointmentDateFilter');
    let selectedDate = (typeof staffCurrentDateFilter !== 'undefined') ? staffCurrentDateFilter : (dateInput ? dateInput.value : 'all');
    if (selectedDate === '') selectedDate = 'all';

    const searchInput = document.getElementById('appointmentSearchInput');
    const query = (searchInput ? searchInput.value : '').toLowerCase().trim();

    const statusFilter = document.getElementById('appointmentStatusFilter');
    const selectedStatus = statusFilter ? statusFilter.value : 'all';

    const removeAccents = (str) => {
        return (str || '').normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    };
    const cleanQuery = removeAccents(query);

    const filtered = STAFF_APPOINTMENTS_DATA.filter(apt => {
        // Lọc theo ngày chuẩn xác (hỗ trợ cả gói tuần từng ngày)
        const matchDate = !selectedDate || selectedDate === "all" || apt.date === selectedDate;
        // Lọc trạng thái
        let matchStatus = true;
        if (selectedStatus === 'refund_pending') {
            const hasRefund = Number(apt.refundAmount || 0) > 0 || !!apt.refundAccountNumber || !!apt.refundQrImage;
            matchStatus = (apt.status === 'cancelled' && hasRefund && apt.refundStatus !== 'REFUNDED');
        } else if (selectedStatus !== 'all') {
            matchStatus = apt.status === selectedStatus;
        }
        // Lọc tìm kiếm
        let matchSearch = true;
        if (cleanQuery) {
            const text = removeAccents(`${apt.code} ${apt.patient} ${apt.phone} ${apt.address} ${apt.service} ${apt.nurseName}`);
            matchSearch = text.includes(cleanQuery);
        }
        return matchDate && matchStatus && matchSearch;
    });

    if (filtered.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="8" style="text-align: center; padding: 32px; color: var(--text-muted);">
                    <i class="fa-solid fa-calendar-xmark" style="font-size: 26px; margin-bottom: 8px; display: block; color: #94a3b8;"></i>
                    Không có lịch hẹn nào phù hợp với bộ lọc trong ngày ${selectedDate}
                </td>
            </tr>
        `;
        return;
    }

    // Ưu tiên đẩy các ca có yêu cầu hủy (cancel_requested) lên ĐẦU DANH SÁCH
    filtered.sort((a, b) => (b.status === 'cancel_requested' ? 1 : 0) - (a.status === 'cancel_requested' ? 1 : 0));

    tbody.innerHTML = filtered.map(apt => {
        const isUnassigned = !apt.nurseKey || apt.nurseKey === 'none' || !apt.nurseName || apt.nurseName === 'Chưa phân công';

        let statusBadge = '';
        if (apt.status === 'cancel_requested') {
            statusBadge = '<span class="badge-status badge-danger" style="background:#fee2e2;color:#b91c1c;border:1.5px solid #f87171;font-weight:800;"><i class="fa-solid fa-triangle-exclamation"></i> Yêu cầu hủy</span>';
        } else if (apt.status === 'cancelled') {
            const hasRefund = Number(apt.refundAmount || 0) > 0 || !!apt.refundAccountNumber || !!apt.refundQrImage;
            if (hasRefund && apt.refundStatus !== 'REFUNDED') {
                const amtStr = apt.refundAmount ? Number(apt.refundAmount).toLocaleString('vi-VN') + 'đ' : '70%';
                statusBadge = `<span class="badge-status" style="background:#fef3c7;color:#b45309;border:1.5px solid #fde68a;font-weight:800;font-size:11.5px;padding:3px 8px;display:inline-flex;align-items:center;gap:4px;"><i class="fa-solid fa-money-bill-transfer" style="color:#d97706;"></i> Chờ hoàn ${amtStr}</span>`;
            } else if (apt.refundStatus === 'REFUNDED') {
                statusBadge = `<span class="badge-status" style="background:#ecfdf5;color:#047857;border:1.5px solid #6ee7b7;font-weight:800;font-size:11.5px;padding:3px 8px;display:inline-flex;align-items:center;gap:4px;"><i class="fa-solid fa-circle-check" style="color:#10b981;"></i> Đã hoàn 70%</span>`;
            } else {
                statusBadge = '<span class="badge-status" style="background:#f1f5f9;color:#64748b;border:1px solid #cbd5e1;"><i class="fa-solid fa-ban"></i> Đã hủy</span>';
            }
        } else if (apt.status === 'completed') {
            statusBadge = '<span class="badge-status badge-completed"><i class="fa-solid fa-check"></i> Đã hoàn thành</span>';
        } else if (isUnassigned) {
            statusBadge = '<span class="badge-status badge-pending"><i class="fa-solid fa-clock"></i> Chờ điều phối</span>';
        } else {
            statusBadge = '<span class="badge-status badge-confirmed"><i class="fa-solid fa-user-check"></i> Đã gán Y tá</span>';
        }

        // Kiểm tra xem ca hẹn có khiếu nại hoặc đánh giá từ khách hàng không
        const allFeedbacks = (typeof loadStoredFeedbacks === 'function') ? loadStoredFeedbacks() : (window.FEEDBACKS_DATABASE || []);
        const cleanAptCode = (apt.code || '').replace(/#/g, '').trim();
        const foundFb = allFeedbacks.find(f => {
            if (!f.targetRef) return false;
            const cleanT = f.targetRef.replace(/#/g, '').trim();
            return cleanT.includes(cleanAptCode);
        });

        const hasComplaint = !!(
            (foundFb && (foundFb.category?.includes('Khiếu nại') || foundFb.rating <= 3)) ||
            apt.hasComplaint ||
            apt.complaint
        );
        const complaintCategory = (foundFb ? foundFb.category : '') || apt.complaintCategory || 'Khiếu nại ca trực';
        const complaintText = (foundFb ? foundFb.content : '') || apt.complaint || apt.review || '';
        const effectiveRating = (foundFb && foundFb.rating) ? foundFb.rating : (apt.rating || null);
        const effectiveReview = (foundFb && foundFb.content) ? foundFb.content : (apt.review || null);

        let ratingHtml = '';
        if (hasComplaint) {
            ratingHtml = `
                <div style="display:flex; flex-direction:column; gap:2px;">
                    <span class="badge-status badge-danger" style="background:#fee2e2; color:#b91c1c; border:1px solid #f87171; font-size:10.5px; font-weight:800; padding:2px 6px; border-radius:6px; display:inline-flex; align-items:center; gap:3px; width:fit-content;" title="${(complaintCategory + ': ' + complaintText).replace(/"/g, '&quot;')}">
                        <i class="fa-solid fa-triangle-exclamation"></i> ${complaintCategory.length > 13 ? complaintCategory.substring(0, 11) + '...' : complaintCategory}
                    </span>
                    ${effectiveRating ? `
                        <div style="display: flex; align-items: center; gap: 3px; color: #f59e0b; font-weight: 800; font-size: 11.5px;">
                            <span>${Number(effectiveRating).toFixed(1)}</span> <i class="fa-solid fa-star"></i>
                        </div>
                    ` : ''}
                    <div style="font-size: 10.5px; color: #b91c1c; font-style: italic; max-width: 125px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;" title="${(complaintText || '').replace(/"/g, '&quot;')}">
                        "${complaintText || 'Đã gửi khiếu nại'}"
                    </div>
                </div>
            `;
        } else if (effectiveRating && effectiveRating > 0) {
            ratingHtml = `
                <div style="display: flex; align-items: center; gap: 4px; color: #f59e0b; font-weight: 800; font-size: 13px;">
                    <span>${Number(effectiveRating).toFixed(1)}</span> <i class="fa-solid fa-star"></i>
                </div>
                <div style="font-size: 11px; color: #15803d; font-weight: 600; margin-top: 1px; max-width: 125px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;" title="${(effectiveReview || '').replace(/"/g, '&quot;')}">
                    <i class="fa-solid fa-check"></i> ${effectiveReview ? (effectiveReview.length > 18 ? effectiveReview.substring(0, 16) + '...' : effectiveReview) : 'Hài lòng'}
                </div>
            `;
        } else if (apt.status === 'completed') {
            ratingHtml = `<span style="font-size: 11.5px; color: #64748b; font-style: italic;"><i class="fa-regular fa-star"></i> Chưa đánh giá</span>`;
        } else {
            ratingHtml = `<span style="font-size: 11.5px; color: var(--text-muted); font-style: italic;"><i class="fa-regular fa-clock"></i> Chưa diễn ra</span>`;
        }
        let actionButtonHtml = '';
        if (apt.status === 'cancel_requested') {
            actionButtonHtml = `<button class="btn-action-sm btn-danger-sm" style="background:#dc2626;border-color:#b91c1c;color:#fff;font-weight:800;padding:4px 9px;" onclick="openVerifyCancelModal('${apt.id}')" title="Xác thực yêu cầu hủy ca của Điều dưỡng">
                   <i class="fa-solid fa-shield-halved"></i> Xác thực
               </button>`;
        } else if (apt.status === 'cancelled') {
            const hasRefund = Number(apt.refundAmount || 0) > 0 || !!apt.refundAccountNumber || !!apt.refundQrImage;
            if (hasRefund && apt.refundStatus !== 'REFUNDED') {
                actionButtonHtml = `<button class="btn-action-sm btn-warning-sm" onclick="openStaffRefundModal('${apt.code || apt.id}')" style="background:linear-gradient(135deg, #f59e0b, #d97706);color:#fff;border:none;font-weight:800;padding:5px 12px;border-radius:8px;box-shadow:0 2px 6px rgba(245,158,11,0.3);display:inline-flex;align-items:center;gap:5px;cursor:pointer;" title="Bấm để xem Mã QR hoặc Số tài khoản nhận tiền của khách">
                       <i class="fa-solid fa-money-bill-transfer"></i> Xem STK / Hoàn tiền
                   </button>`;
            } else if (apt.refundStatus === 'REFUNDED') {
                actionButtonHtml = `<button class="btn-action-sm btn-outline-sm" onclick="openStaffRefundModal('${apt.code || apt.id}')" style="border:1.5px solid #6ee7b7;color:#047857;font-weight:750;padding:4px 10px;background:#f0fdf4;cursor:pointer;" title="Xem lại chi tiết đã hoàn tiền">
                       <i class="fa-solid fa-receipt"></i> Đã chuyển tiền
                   </button>`;
            } else {
                actionButtonHtml = `<button class="btn-action-sm btn-outline-sm" onclick="openChangeAppointmentModal('${apt.id}', '${apt.patient.replace(/['"]/g, '')}', '${apt.nurseKey}', '${apt.date}', '${apt.slot}')" title="Phân công lại điều dưỡng khác">
                       <i class="fa-solid fa-rotate-right"></i> Đặt lại
                   </button>`;
            }
        } else if (isUnassigned) {
            actionButtonHtml = `<button class="btn-action-sm btn-assign-sm" onclick="openChangeAppointmentModal('${apt.id}', '${apt.patient.replace(/['"]/g, '')}', '${apt.nurseKey}', '${apt.date}', '${apt.slot}')" title="Phân công điều dưỡng nhận ca này">
                   <i class="fa-solid fa-user-plus"></i> Phân công
               </button>`;
        } else {
            actionButtonHtml = `<button class="btn-action-sm btn-primary-sm" onclick="openChangeAppointmentModal('${apt.id}', '${apt.patient.replace(/['"]/g, '')}', '${apt.nurseKey}', '${apt.date}', '${apt.slot}')" title="Chỉnh sửa ca trực / Đổi lịch">
                   <i class="fa-solid fa-pen-to-square"></i> Chỉnh sửa
               </button>`;
        }

        return `
            <tr id="apt-row-${apt.id}">
                <td style="font-weight: 800; color: #0284c7;">${apt.code}</td>
                <td>
                    <strong style="font-size: 13px;">${apt.patient}</strong>
                    <div style="font-size: 11px; color: var(--text-muted); max-width: 140px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;" title="${apt.address}">
                        <i class="fa-solid fa-location-dot"></i> ${apt.address}
                    </div>
                </td>
                <td>
                    <div style="font-size: 12px; max-width: 130px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;" title="${apt.service}">
                        ${apt.service}
                    </div>
                </td>
                <td class="apt-nurse-cell" style="white-space: nowrap;">
                    <strong style="color: ${isUnassigned ? '#ef4444' : 'var(--primary)'};">
                        ${isUnassigned ? 'Chưa phân công' : apt.nurseName}
                    </strong>
                </td>
                <td class="apt-time-cell" style="white-space: nowrap;">
                    ${(apt.dayIndex && apt.totalDays && apt.totalDays > 1) ? `<span style="display:inline-block;background:#e0f2fe;color:#0369a1;font-size:10.5px;font-weight:800;padding:2px 7px;border-radius:12px;margin-bottom:3px;"><i class="fa-solid fa-repeat"></i> Buổi ${apt.dayIndex}/${apt.totalDays}</span><br>` : ''}
                    <div style="font-weight: 700; color: #0284c7; font-size: 12px;"><i class="fa-regular fa-clock"></i> ${apt.slot}</div>
                    <div style="font-size: 11px; color: var(--text-muted);">${apt.date}</div>
                </td>
                <td style="white-space: nowrap;">${statusBadge}</td>
                <td style="white-space: nowrap;">${ratingHtml}</td>
                <td style="text-align: right; white-space: nowrap; padding-right: 12px;">
                    ${actionButtonHtml}
                </td>
            </tr>
        `;
    }).join('');

    renderStaffDashboardAppointments();
}

function renderStaffDashboardAppointments() {
    const tbody = document.getElementById('staffDashboardAppointmentsTbody');
    if (!tbody) return;

    if (!STAFF_APPOINTMENTS_DATA || STAFF_APPOINTMENTS_DATA.length === 0) {
        tbody.innerHTML = `<tr><td colspan="7" style="text-align:center;padding:24px;color:#94a3b8;">Không có lịch hẹn nào.</td></tr>`;
        return;
    }

    const todayStr = '2026-10-14';
    let list = STAFF_APPOINTMENTS_DATA.filter(a => a.status !== 'cancelled');
    list.sort((a, b) => {
        if (a.date === todayStr && b.date !== todayStr) return -1;
        if (b.date === todayStr && a.date !== todayStr) return 1;
        return (a.date || '').localeCompare(b.date || '');
    });

    const displayList = list.slice(0, 8);
    if (displayList.length === 0) {
        tbody.innerHTML = `<tr><td colspan="7" style="text-align:center;padding:24px;color:#94a3b8;">Hôm nay không có ca trực nào cần theo dõi.</td></tr>`;
        return;
    }

    tbody.innerHTML = displayList.map(apt => {
        const isUnassigned = !apt.nurseKey || apt.nurseKey === 'none' || !apt.nurseName || apt.nurseName === 'Chưa phân công';
        let statusBadge = '';
        if (apt.status === 'completed') {
            statusBadge = '<span class="badge-status badge-completed"><i class="fa-solid fa-check"></i> Đã hoàn thành</span>';
        } else if (apt.status === 'cancelled') {
            statusBadge = '<span class="badge-status" style="background:#f1f5f9;color:#64748b;border:1px solid #cbd5e1;"><i class="fa-solid fa-ban"></i> Đã hủy</span>';
        } else if (isUnassigned) {
            statusBadge = '<span class="badge-status badge-pending"><i class="fa-solid fa-clock"></i> Chờ điều phối</span>';
        } else {
            statusBadge = '<span class="badge-status badge-confirmed"><i class="fa-solid fa-user-check"></i> Đã gán Y tá</span>';
        }

        const sessionBadge = (apt.dayIndex && apt.totalDays && apt.totalDays > 1) 
            ? `<span style="display:inline-block;background:#e0f2fe;color:#0369a1;font-size:11px;font-weight:800;padding:2px 7px;border-radius:12px;margin-bottom:2px;"><i class="fa-solid fa-repeat"></i> Buổi ${apt.dayIndex}/${apt.totalDays}</span> ` 
            : '';

        return `
            <tr id="dash-apt-row-${apt.id}">
                <td style="font-weight:800;color:#0284c7;">${apt.code}</td>
                <td>
                    <strong>${apt.patient}</strong>
                    <small style="display:block;color:var(--text-muted);">${apt.phone || ''} • ${apt.address || 'Đà Nẵng'}</small>
                </td>
                <td>
                    <div style="font-size:12.5px;max-width:180px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;" title="${apt.service}">
                        ${apt.service}
                    </div>
                </td>
                <td class="apt-nurse-cell"><strong style="color:${(!apt.nurseKey || apt.nurseKey === 'none' || apt.nurseName === 'Chưa phân công') ? '#ef4444' : 'var(--primary)'};">${apt.nurseName || 'Chưa phân công'}</strong></td>
                <td class="apt-time-cell">
                    ${sessionBadge}
                    <div style="font-weight:700;color:#0f172a;font-size:12px;">${apt.slot}</div>
                    <div style="font-size:11px;color:var(--text-muted);">${apt.date}</div>
                </td>
                <td>${statusBadge}</td>
                <td style="text-align:right;">
                    <button class="btn-action-sm btn-outline-sm" onclick="openContactClientModal('${apt.patient.replace(/['"]/g, '')}', '${apt.phone || '0905123456'}')" title="Gọi khách hàng">
                        <i class="fa-solid fa-phone"></i> Gọi khách
                    </button>
                    ${(!apt.nurseKey || apt.nurseKey === 'none' || apt.status === 'pending' || apt.nurseName === 'Chưa phân công') ? `
                    <button class="btn-action-sm btn-assign-sm" onclick="openChangeAppointmentModal('${apt.id}', '${apt.patient.replace(/['"]/g, '')}', '${apt.nurseKey || 'none'}', '${apt.date}', '${apt.slot}')" title="Phân công điều dưỡng nhận ca này">
                        <i class="fa-solid fa-user-plus"></i> Phân công
                    </button>
                    ` : `
                    <button class="btn-action-sm btn-primary-sm" onclick="openChangeAppointmentModal('${apt.id}', '${apt.patient.replace(/['"]/g, '')}', '${apt.nurseKey || 'hong'}', '${apt.date}', '${apt.slot}')" title="Đổi điều dưỡng hoặc giờ hẹn">
                        <i class="fa-solid fa-pen-to-square"></i> Đổi ca
                    </button>
                    `}
                </td>
            </tr>
        `;
    }).join('');
}
window.renderStaffDashboardAppointments = renderStaffDashboardAppointments;
window.renderAppointmentsTable = renderAppointmentsTable;
window.STAFF_APPOINTMENTS_DATA = STAFF_APPOINTMENTS_DATA;

// Tìm kiếm điều dưỡng theo tên trong popup gán/sửa lịch
function filterNurseDropdownInModal(keyword) {
    const select = document.getElementById('aptNewNurse');
    if (!select) return;
    const cleanKeyword = (keyword || '').normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

    const matched = STAFF_NURSES_LIST.filter(n => {
        if (!cleanKeyword) return true;
        const text = (n.name + ' ' + n.code + ' ' + n.district + ' ' + n.spec).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
        return text.includes(cleanKeyword);
    });

    if (matched.length === 0) {
        select.innerHTML = '<option value="">(Không tìm thấy điều dưỡng phù hợp)</option>';
        return;
    }

    const currentVal = select.value;
    select.innerHTML = matched.map(n => 
        `<option value="${n.key}">${n.name} (${n.district})</option>`
    ).join('');

    const hasCurrent = matched.some(n => n.key === currentVal);
    if (hasCurrent) {
        select.value = currentVal;
    } else {
        select.value = matched[0].key;
    }
    handleModalDateOrNurseChange();
}

// Mở modal Chỉnh sửa ca trực / Phân công ca
function openChangeAppointmentModal(aptId, patientName, nurseKey, date, slot) {
    const idEl = document.getElementById('aptModalId');
    const patEl = document.getElementById('aptModalPatient');
    const codeEl = document.getElementById('aptModalCode');
    const curNurseEl = document.getElementById('aptCurrentNurse');
    const curDateEl = document.getElementById('aptCurrentDate');
    const newDateEl = document.getElementById('aptNewDate');
    const newNurseEl = document.getElementById('aptNewNurse');
    const titleEl = document.getElementById('changeAppointmentModalTitle') || document.querySelector('#changeAppointmentModal .modal-header-bar h3');
    const submitBtn = document.querySelector('#changeAppointmentModal button[type="submit"]');

    // Reset ô tìm kiếm tên điều dưỡng
    const nurseSearchInput = document.getElementById('nurseSearchInModal');
    if (nurseSearchInput) {
        nurseSearchInput.value = '';
        filterNurseDropdownInModal('');
    }

    const apt = STAFF_APPOINTMENTS_DATA.find(a => String(a.id) === String(aptId));
    const isNewOrPending = String(aptId).startsWith('new_') || !apt || apt.status === 'pending' || nurseKey === 'none';

    // Cập nhật tiêu đề modal rõ ràng theo ngữ cảnh
    if (titleEl) {
        if (isNewOrPending) {
            titleEl.innerHTML = '<i class="fa-solid fa-user-plus" style="color: #f97316;"></i> Phân Công / Gán Ca Trực Cho Điều Dưỡng';
        } else {
            titleEl.innerHTML = '<i class="fa-solid fa-pen-to-square" style="color: var(--primary);"></i> Chỉnh Sửa Ca Trực & Đổi Lịch';
        }
    }
    if (submitBtn) {
        if (isNewOrPending) {
            submitBtn.innerHTML = '<i class="fa-solid fa-check"></i> Xác Nhận Phân Công Ca';
        } else {
            submitBtn.innerHTML = '<i class="fa-solid fa-rotate"></i> Cập Nhật Ca Trực';
        }
    }

    if (idEl) idEl.value = aptId;
    if (patEl) {
        if (String(aptId).startsWith('new_')) {
            const pendingApt = STAFF_APPOINTMENTS_DATA.find(a => a.status === 'pending');
            if (pendingApt) {
                patEl.innerText = `${pendingApt.patient} (Chờ điều phối - ${pendingApt.code})`;
                if (idEl) idEl.value = pendingApt.id;
            } else {
                patEl.innerText = patientName || 'Bệnh nhân mới';
            }
        } else {
            patEl.innerText = patientName || (apt ? apt.patient : 'Bệnh nhân');
        }
    }
    if (codeEl) codeEl.innerText = apt ? apt.code : '#CA-MOI';
    if (curNurseEl) curNurseEl.innerText = (apt && apt.nurseKey !== 'none' ? apt.nurseName : 'Chưa phân công');
    if (curDateEl) curDateEl.innerText = (slot || (apt ? apt.slot : '07:30 - 09:30 (Sáng)')) + ' (' + (date || (apt ? apt.date : '2026-10-11')) + ')';

    if (newDateEl) newDateEl.value = date || (apt ? apt.date : '2026-10-11');
    if (newNurseEl) {
        newNurseEl.value = (nurseKey && nurseKey !== 'none') ? nurseKey : (apt && apt.nurseKey !== 'none' ? apt.nurseKey : 'minh');
    }

    updateAvailableSlotsInModal(slot || (apt ? apt.slot : '07:30 - 09:30 (Sáng)'));
    openModal('changeAppointmentModal');
}

function handleModalDateOrNurseChange() {
    const curSlot = document.getElementById('aptNewTimeSlot') ? document.getElementById('aptNewTimeSlot').value : '';
    updateAvailableSlotsInModal(curSlot);
}

function updateAvailableSlotsInModal(chosenSlot = '') {
    const grid = document.getElementById('modalSlotSelectionGrid');
    if (!grid) return;

    const dateVal = document.getElementById('aptNewDate') ? document.getElementById('aptNewDate').value : '2026-10-11';
    const nurseVal = document.getElementById('aptNewNurse') ? document.getElementById('aptNewNurse').value : 'minh';
    const aptId = document.getElementById('aptModalId') ? document.getElementById('aptModalId').value : '';

    // Tìm các ca đã được gán cho điều dưỡng này vào ngày này (ngoại trừ ca hiện tại)
    const existingAppointments = STAFF_APPOINTMENTS_DATA.filter(a => 
        String(a.id) !== String(aptId) && a.nurseKey === nurseVal && a.date === dateVal
    );

    const busySlots = existingAppointments.map(a => a.slot);

    if (!chosenSlot && STANDARD_TIME_SLOTS.length > 0) {
        chosenSlot = STANDARD_TIME_SLOTS[0];
    }
    const hiddenSlotInput = document.getElementById('aptNewTimeSlot');
    if (hiddenSlotInput) hiddenSlotInput.value = chosenSlot;

    grid.innerHTML = STANDARD_TIME_SLOTS.map(slotTime => {
        const isBusy = busySlots.includes(slotTime);
        const isSelected = chosenSlot === slotTime;

        let badgeHtml = isBusy 
            ? '<span style="font-size: 11px; color: #ef4444; font-weight: 800;"><i class="fa-solid fa-lock"></i> Đã có ca</span>'
            : '<span style="font-size: 11px; color: #10b981; font-weight: 800;"><i class="fa-solid fa-circle-check"></i> Trống (Rảnh)</span>';

        let borderStyle = isSelected 
            ? 'border: 2px solid var(--primary); background: #f0fdf4; box-shadow: 0 2px 8px rgba(16,185,129,0.15);' 
            : 'border: 1.5px solid #e2e8f0; background: #fff;';

        return `
            <div onclick="selectModalSlot('${slotTime}')" style="cursor: pointer; padding: 10px 12px; border-radius: 8px; ${borderStyle} transition: all 0.2s ease;">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px;">
                    <span style="font-weight: 800; font-size: 12.5px; color: ${isSelected ? 'var(--primary)' : 'var(--text-main)'};">
                        ${slotTime}
                    </span>
                    ${isSelected ? '<i class="fa-solid fa-circle-check" style="color: var(--primary);"></i>' : ''}
                </div>
                <div>${badgeHtml}</div>
            </div>
        `;
    }).join('');
}

function selectModalSlot(slotTime) {
    const hiddenSlotInput = document.getElementById('aptNewTimeSlot');
    if (hiddenSlotInput) hiddenSlotInput.value = slotTime;
    updateAvailableSlotsInModal(slotTime);
}

// Lưu thay đổi lịch hẹn & tự động đồng bộ sang ca trực của điều dưỡng
function submitChangeAppointment(e) {
    e.preventDefault();
    const aptId = document.getElementById('aptModalId').value;
    const newNurseKey = document.getElementById('aptNewNurse').value;
    const newDate = document.getElementById('aptNewDate').value;
    const newSlot = document.getElementById('aptNewTimeSlot').value;
    const reason = document.getElementById('aptChangeReason') ? document.getElementById('aptChangeReason').value : '';

    const nurseObj = STAFF_NURSES_LIST.find(n => n.key === newNurseKey) || { name: 'Điều Dưỡng' };

    let apt = STAFF_APPOINTMENTS_DATA.find(a => String(a.id) === String(aptId));
    if (apt) {
        apt.nurseKey = newNurseKey;
        apt.nurseName = nurseObj.name;
        apt.date = newDate;
        apt.slot = newSlot;
        if (apt.status === 'pending') {
            apt.status = 'busy';
            apt.statusText = 'Đã gán Y tá';
        }
    } else {
        // Nếu là gán ca mới
        const newCode = '#BK-' + Math.floor(1000 + Math.random() * 9000);
        STAFF_APPOINTMENTS_DATA.push({
            id: 'apt_' + Date.now(),
            code: newCode,
            patient: document.getElementById('aptModalPatient').innerText || 'Bệnh nhân mới',
            phone: '0905123456',
            address: 'Đà Nẵng',
            service: 'Chăm sóc y tế tại nhà',
            nurseKey: newNurseKey,
            nurseName: nurseObj.name,
            date: newDate,
            slot: newSlot,
            status: 'busy',
            statusText: 'Đã gán Y tá',
            rating: null,
            review: 'Đang theo dõi'
        });
    }

        closeModal('changeAppointmentModal');

    // Đồng bộ trực tiếp vào SQL Server nếu ca hẹn có ID từ hệ thống
    const targetDbId = (apt && apt.rawId) ? apt.rawId : aptId;
    if (targetDbId && !isNaN(Number(targetDbId))) {
        fetch('/api/appointments/' + targetDbId + '/assign', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                nurseId: newNurseKey,
                newDate: newDate,
                newSlot: newSlot,
                reason: reason || 'Nhân viên điều phối ca trực'
            })
        }).then(r => r.json()).then(res => {
            console.log('>> Đã phân công ca hẹn vào SQL Server:', res);
            syncStaffAppointmentsFromBackend();
        }).catch(err => console.warn('Lỗi phân công SQL Server:', err));
    }

    // Đồng bộ lại toàn bộ giao diện & Tờ lịch ca trực
    renderAppointmentsTable();
    renderStaffNurseTable();
    if (typeof renderNurseModalScheduleView === 'function') {
        renderNurseModalScheduleView(newNurseKey, newDate);
    }

    showToast(`Đã cập nhật lịch hẹn thành công: ${nurseObj.name}, ngày ${newDate}, ca ${newSlot}!`, 'success');
}

// Giảm giá / Khuyến mãi
function openAddDiscountModal() {
    openModal('addDiscountModal');
}

function submitAddDiscount(e) {
    e.preventDefault();
    const code = document.getElementById('discountCode').value.toUpperCase();
    const val = document.getElementById('discountPercent').value;
    const expire = document.getElementById('discountExpire').value;

    closeModal('addDiscountModal');
    showToast(`Đã tạo mã giảm giá ${code} (-${val}%) áp dụng đến ${expire}!`, 'success');
}

// Thêm thiết bị / sản phẩm kho
function openAddProductModal() {
    openModal('addProductModal');
}

function handleProdImagePreview(url) {
    const img = document.getElementById('prodImagePreview');
    const cleanUrl = typeof normalizeProductImageUrl === 'function' ? normalizeProductImageUrl(url) : url;
    if (img && cleanUrl) {
        img.src = cleanUrl;
    }
}

function handleProdImageFileUpload(event) {
    const file = event.target.files && event.target.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = function(e) {
            const dataUrl = e.target.result;
            const img = document.getElementById('prodImagePreview');
            const urlInput = document.getElementById('prodImageUrl');
            if (img) img.src = dataUrl;
            if (urlInput) urlInput.value = dataUrl;
        };
        reader.readAsDataURL(file);
    }
}

function handleEditProdImagePreview(url) {
    const img = document.getElementById('editProdImagePreview');
    const cleanUrl = typeof normalizeProductImageUrl === 'function' ? normalizeProductImageUrl(url) : url;
    if (img && cleanUrl) {
        img.src = cleanUrl;
    }
}

function handleEditProdImageFileUpload(event) {
    const file = event.target.files && event.target.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = function(e) {
            const dataUrl = e.target.result;
            const img = document.getElementById('editProdImagePreview');
            const urlInput = document.getElementById('editProdImageUrl');
            if (img) img.src = dataUrl;
            if (urlInput) urlInput.value = dataUrl;
        };
        reader.readAsDataURL(file);
    }
}

function toggleProductPriceInputs(actionType) {
    const rentBox = document.getElementById('prodRentPriceBox');
    const buyBox = document.getElementById('prodBuyPriceBox');
    if (actionType === 'rent') {
        if (rentBox) rentBox.style.display = 'block';
        if (buyBox) buyBox.style.display = 'none';
    } else if (actionType === 'buy') {
        if (rentBox) rentBox.style.display = 'none';
        if (buyBox) buyBox.style.display = 'block';
    } else {
        if (rentBox) rentBox.style.display = 'block';
        if (buyBox) buyBox.style.display = 'block';
    }
}

async function submitAddProduct(e) {
    e.preventDefault();
    const name = (document.getElementById('prodName')?.value || '').trim();
    const cat = document.getElementById('prodCat')?.value || 'hohap';
    const actionType = document.getElementById('prodActionType')?.value || 'dual';
    const rentPrice = Number(document.getElementById('prodRentPrice')?.value) || 200000;
    const buyPrice = Number(document.getElementById('prodBuyPrice')?.value) || 2500000;
    const stock = Number(document.getElementById('prodStock')?.value) || 10;
    let imageUrl = (document.getElementById('prodImageUrl')?.value || '').trim() || 'https://images.unsplash.com/photo-1584362917165-526a968579e8?auto=format&fit=crop&q=80&w=600';
    const desc = (document.getElementById('prodDesc')?.value || '').trim() || 'Thiết bị y tế chính hãng đạt chuẩn chất lượng phục vụ chăm sóc tại nhà.';

    const prodId = 'TB-' + Math.floor(1000 + Math.random() * 9000);

    // 1. Kiểm tra nếu Staff có chọn file ảnh từ máy tính -> Gọi API upload vào thư mục uploads/
    const fileInput = document.getElementById('prodImageFile');
    if (fileInput && fileInput.files && fileInput.files[0]) {
        try {
            const formData = new FormData();
            formData.append('file', fileInput.files[0]);
            const upRes = await fetch('/api/products/upload', {
                method: 'POST',
                body: formData
            });
            if (upRes.ok) {
                const upData = await upRes.json();
                if (upData.imageUrl) {
                    imageUrl = upData.imageUrl;
                }
            }
        } catch(upErr) {
            console.warn('Lỗi tải ảnh lên thư mục uploads:', upErr);
        }
    }

    if (typeof normalizeProductImageUrl === 'function') {
        imageUrl = normalizeProductImageUrl(imageUrl);
    }

    // 2. Lưu trực tiếp vào CSDL SQL Server thông qua API /api/products
    try {
        await fetch('/api/products', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                id: prodId,
                name: name,
                category: cat,
                buyPrice: (actionType === 'rent') ? 0.0 : buyPrice,
                rentPrice: (actionType === 'buy') ? 0.0 : rentPrice,
                depositPrice: (actionType === 'buy') ? 0.0 : (rentPrice * 10),
                imageUrl: imageUrl,
                stockQuantity: stock,
                status: 'AVAILABLE',
                description: desc
            })
        });
    } catch(dbErr) {
        console.warn('Lỗi lưu CSDL SQL Server:', dbErr);
    }

    // 3. Đồng bộ lại bảng kho hàng trực tiếp từ SQL Server
    if (typeof syncStaffInventoryFromBackend === 'function') {
        await syncStaffInventoryFromBackend();
    }
    localStorage.setItem('bbcare_products_updated_event', String(Date.now()));

    closeModal('addProductModal');
    if (typeof showToast === 'function') {
        showToast(`Đã thêm thiết bị "${name}" vào CSDL SQL Server và đồng bộ lên Store Khách Hàng!`, 'success');
    }
}

// Quản lý và giải quyết khiếu nại khách hàng
function renderStaffFeedbacks() {
    const tbody = document.getElementById('staffFeedbackTableBody');
    const badgeSidebar = document.getElementById('staffFeedbackCountBadge');

    const list = (typeof loadStoredFeedbacks === 'function') ? loadStoredFeedbacks() : (window.FEEDBACKS_DATABASE || []);
    
    const pendingCount = list.filter(f => f.status === 'pending').length;
    if (badgeSidebar) {
        badgeSidebar.innerText = pendingCount;
        badgeSidebar.style.display = pendingCount > 0 ? 'inline-flex' : 'none';
    }

    if (!tbody) return;

    if (list.length === 0) {
        tbody.innerHTML = `<tr><td colspan="7" style="text-align:center;padding:30px;color:var(--text-muted);">Chưa có phản hồi hoặc khiếu nại nào từ khách hàng.</td></tr>`;
        return;
    }

    tbody.innerHTML = list.map(f => {
        const isPending = f.status === 'pending';
        const starsHtml = Array.from({length: 5}, (_, i) => 
            `<i class="fa-solid fa-star" style="color: ${i < f.rating ? '#f59e0b' : '#cbd5e1'}; font-size: 12px;"></i>`
        ).join('');

        return `
            <tr id="feedback-row-${f.id}">
                <td><strong>#${f.id}</strong><div style="font-size:11px;color:var(--text-muted);">${f.createdAt || ''}</div></td>
                <td>
                    <strong>${typeof escapeHtml === 'function' ? escapeHtml(f.customerName) : f.customerName}</strong>
                    <div style="font-size: 12px; color: var(--text-muted);"><i class="fa-solid fa-phone"></i> ${typeof escapeHtml === 'function' ? escapeHtml(f.customerPhone) : f.customerPhone}</div>
                </td>
                <td>
                    <span class="badge-status badge-confirmed" style="font-size:12px;">${typeof escapeHtml === 'function' ? escapeHtml(f.targetRef) : f.targetRef}</span>
                    <div style="font-size:11.5px;color:var(--text-muted);margin-top:2px;">Loại: ${typeof escapeHtml === 'function' ? escapeHtml(f.category || 'Góp ý') : (f.category || 'Góp ý')}</div>
                </td>
                <td style="max-width: 320px;">
                    <div style="font-style: italic; color: var(--text-main); font-size: 13.5px;">"${typeof escapeHtml === 'function' ? escapeHtml(f.content) : f.content}"</div>
                </td>
                <td>
                    <div>${starsHtml}</div>
                    <span style="font-size: 12px; font-weight: 700; color: #f59e0b;">${f.rating}/5 sao</span>
                </td>
                <td>
                    ${isPending 
                        ? `<span class="badge-status badge-pending"><i class="fa-solid fa-clock"></i> Chờ phản hồi</span>`
                        : `<span class="badge-status badge-completed"><i class="fa-solid fa-check-double"></i> Đã giải quyết</span>`
                    }
                </td>
                <td style="text-align: right; white-space: nowrap;">
                    <button class="btn-action-sm btn-outline-sm" onclick="openContactClientModal('${(f.customerName || '').replace(/['"]/g, '')}', '${f.customerPhone || ''}')">
                        <i class="fa-solid fa-phone"></i> Gọi khách
                    </button>
                    ${isPending ? `
                        <button class="btn-action-sm btn-success-sm btn-resolve-fb" onclick="resolveFeedback('${f.id}')">
                            <i class="fa-solid fa-check"></i> Đã giải quyết
                        </button>
                    ` : ''}
                </td>
            </tr>
        `;
    }).join('');
}

function resolveFeedback(fbId) {
    const list = (typeof loadStoredFeedbacks === 'function') ? loadStoredFeedbacks() : (window.FEEDBACKS_DATABASE || []);
    const fb = list.find(f => String(f.id) === String(fbId));
    const customerName = fb ? fb.customerName : 'khách hàng';
    if (fb) {
        fb.status = 'resolved';
        if (typeof saveStoredFeedbacks === 'function') saveStoredFeedbacks();
    }
    renderStaffFeedbacks();
    showToast(`Nhân viên đã xử lý và chốt xong phản hồi/khiếu nại của ${customerName}!`, 'success');
}

// Xuất báo cáo ngày
function generateDailyReport() {
    showToast('Đang tổng hợp dữ liệu ca trực và doanh số trong ngày...', 'warning');
    setTimeout(() => {
        showToast('Báo cáo ngày đã được xuất thành công! Tệp BBCare_BaoCao_Ngay.xlsx đã sẵn sàng.', 'success');
    }, 1000);
}

// TÍNH NĂNG MỚI CHO STAFF: Thẩm định & Duyệt bằng cấp Điều Dưỡng
function verifyNurseCert(certId, nurseName, certTitle) {
    if (confirm(`Xác nhận PHÊ DUYỆT bằng cấp/chứng chỉ:\n"${certTitle}"\ncủa Điều dưỡng ${nurseName}?`)) {
        const row = document.getElementById(`cert-row-${certId}`);
        if (row) {
            const badge = row.querySelector('.badge-status');
            if (badge) {
                badge.className = 'badge-status badge-completed';
                badge.innerHTML = '<i class="fa-solid fa-circle-check"></i> Đã phê duyệt';
            }
            const actions = row.querySelector('.cert-actions');
            if (actions) {
                actions.innerHTML = '<span style="color:#15803d;font-weight:800;font-size:12.5px;"><i class="fa-solid fa-shield-check"></i> Đã thẩm định hợp lệ</span>';
            }
        }
        showToast(`Nhân viên đã phê duyệt thành công chứng chỉ cho Điều dưỡng ${nurseName}!`, 'success');
    }
}

function rejectNurseCert(certId, nurseName, certTitle) {
    const reason = prompt(`Nhập lý do yêu cầu Điều dưỡng ${nurseName} bổ sung hoặc từ chối chứng chỉ:`, 'Ảnh mờ hoặc chưa có công chứng');
    if (reason) {
        const row = document.getElementById(`cert-row-${certId}`);
        if (row) {
            const badge = row.querySelector('.badge-status');
            if (badge) {
                badge.className = 'badge-status badge-cancelled';
                badge.innerHTML = '<i class="fa-solid fa-triangle-exclamation"></i> Yêu cầu bổ sung';
            }
        }
        showToast(`Đã gửi thông báo yêu cầu Điều dưỡng ${nurseName} bổ sung lại: ${reason}`, 'warning');
    }
}

// ==========================================================================
// DỮ LIỆU ĐIỀU DƯỠNG & LỊCH TRỰC (ĐỒNG BỘ 100% VỚI HỒ SƠ ĐIỀU DƯỠNG VÀ ĐẶT CA)
// ==========================================================================
const STAFF_NURSES_LIST = [
    {
        key: 'hong',
        id: 'hong',
        code: 'DD-0808',
        name: 'ĐD. Nguyễn Thị Ánh Hồng',
        avatar: 'https://images.unsplash.com/photo-1594824813576-905ffeb52317?auto=format&fit=crop&q=80&w=300',
        spec: 'Hồi Sức Cấp Cứu & Chăm Sóc Người Cao Tuổi',
        expYears: 8,
        exp: '8 năm kinh nghiệm',
        rating: 5.0,
        reviewsCount: 156,
        district: 'Liên Chiểu & Hải Châu',
        phone: '0905 678 899',
        email: 'anhhong.nurse@bbcare.vn',
        address: 'Số 154 Nguyễn Lương Bằng, P. Hòa Khánh Bắc, Q. Liên Chiểu, TP. Đà Nẵng',
        certs: 'Cử nhân Điều dưỡng ĐH Y Dược Đà Nẵng • Chứng chỉ CCHN số 006888/DNA-CCHN (Đã thẩm định)',
        skills: 'Chăm sóc vết mổ khó, vận hành oxy/máy thở, truyền dịch y khoa, phục hồi sau tai biến, đo sinh hiệu chuyên sâu.',
        topReview: '"Cô Ánh Hồng rất tận tâm, nhẹ nhàng và chuyên nghiệp, gia đình hoàn toàn an tâm tin tưởng."',
        todayStatus: 'free',
        todayStatusText: 'Sẵn sàng nhận ca (Khuyên dùng test đặt thành công)'
    },
    {
        key: 'minh',
        id: 'N01',
        code: 'DD-0824',
        name: 'ĐD. Nguyễn Văn Minh',
        avatar: 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&q=80&w=300',
        spec: 'Chuyên Khoa Ngoại & Chăm Sóc Vết Thương Mổ',
        expYears: 10,
        exp: '10 năm kinh nghiệm',
        rating: 4.9,
        reviewsCount: 128,
        district: 'Hải Châu & Thanh Khê',
        phone: '0908786168',
        email: 'minh.nguyen@bbcare.vn',
        address: 'Số 12 đường Trần Cao Vân, P. Tam Thuận, Q. Thanh Khê, Đà Nẵng',
        certs: 'Cử nhân Điều dưỡng ĐH Y Dược TP. Đà Nẵng • Chứng chỉ CCHN số 004821/DNA-CCHN (Đã thẩm định)',
        skills: 'Chuyên sâu điều trị vết loét tì đè, thay băng vô trùng vết mổ khó, kỹ thuật truyền dịch an toàn, chăm sóc người cao tuổi tai biến liệt nửa người và đặt ống sonde dạ dày chuẩn y khoa.',
        topReview: '"Anh Minh làm rất mát tay, rửa vết thương không đau rát, đến rất đúng giờ."',
        todayStatus: 'busy',
        todayStatusText: 'Đang có ca trực (07:30 - 09:30)'
    },
    {
        key: 'mai',
        id: 'N07',
        code: 'DD-0828',
        name: 'ĐD. Trần Thị Mai',
        avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&q=80&w=300',
        spec: 'Chuyên Khoa Ngoại & Chăm Sóc Vết Thương Mổ',
        expYears: 8,
        exp: '8 năm kinh nghiệm',
        rating: 5.0,
        reviewsCount: 115,
        district: 'Hải Châu & Cẩm Lệ',
        phone: '0905123456',
        email: 'mai.tran@bbcare.vn',
        address: '28 Bạch Đằng, P. Thạch Thang, Q. Hải Châu, Đà Nẵng',
        certs: 'Cử nhân Điều dưỡng ĐH Y Dược • Chứng chỉ CCHN số 005124/DNA-CCHN (Đã thẩm định)',
        skills: 'Thay băng vô trùng vết mổ khó, rửa vết thương loét, tiêm truyền tĩnh mạch an toàn, chăm sóc người bệnh sau đại phẫu thuật.',
        topReview: '"Chị Mai làm rất nhẹ nhàng, vết thương không bị đau rát, chu đáo 10/10."',
        todayStatus: 'busy',
        todayStatusText: 'Đang có ca trực (13:30 - 15:30)'
    },
    {
        key: 'lan',
        id: 'N02',
        code: 'DD-0825',
        name: 'ĐD. Trần Thị Lan',
        avatar: 'https://images.unsplash.com/photo-1594824813576-905ffeb52317?auto=format&fit=crop&q=80&w=300',
        spec: 'Nhi Khoa & Chăm Sóc Ống Sonde Dạ Dày',
        expYears: 8,
        exp: '8 năm kinh nghiệm',
        rating: 5.0,
        reviewsCount: 95,
        district: 'Hải Châu & Thanh Khê',
        phone: '0912345678',
        email: 'lan.tran@bbcare.vn',
        address: '45 Nguyễn Văn Linh, P. Nam Dương, Q. Hải Châu, Đà Nẵng',
        certs: 'Chứng chỉ Nhi khoa nâng cao & Cử nhân Điều dưỡng Đa khoa (Đã thẩm định)',
        skills: 'Cho ăn qua ống Sonde dạ dày chuẩn kỹ thuật, truyền dịch tĩnh mạch an toàn, chăm sóc bé sốt cao co giật và mẹ sau sinh.',
        topReview: '"Chị Lan rất kiên nhẫn khi cho cụ ăn qua ống Sonde, dặn dò gia đình tận tình."',
        todayStatus: 'free',
        todayStatusText: 'Sẵn sàng nhận ca (Đang rảnh)'
    },
    {
        key: 'quan',
        id: 'N03',
        code: 'BS-0412',
        name: 'BS. Lê Hoàng Quân',
        avatar: 'https://images.unsplash.com/photo-1537368910025-700350fe46c7?auto=format&fit=crop&q=80&w=300',
        spec: 'Phục Hồi Chức Năng & Vật Lý Trị Liệu Tai Biến',
        expYears: 15,
        exp: '15 năm kinh nghiệm',
        rating: 4.9,
        reviewsCount: 110,
        district: 'Sơn Trà & Ngũ Hành Sơn',
        phone: '0905777666',
        email: 'quan.le@bbcare.vn',
        address: '88 Võ Văn Kiệt, P. An Hải Đông, Q. Sơn Trà, Đà Nẵng',
        certs: 'Bác sĩ Chuyên khoa Phục hồi chức năng • CCHN số 002198/DNA-CCHN (Đã thẩm định)',
        skills: 'Vật lý trị liệu phục hồi chức năng sau tai biến, tập đi sau mổ khớp háng/khớp gối, bấm huyệt thông kinh lạc, phục hồi teo cơ cứng khớp.',
        topReview: '"Bác sĩ Quân xoa bóp và tập phục hồi rất ân cần, bố tôi cải thiện đi lại rõ rệt."',
        todayStatus: 'busy',
        todayStatusText: 'Đang có ca trực (08:00 - 10:30)'
    },
    {
        key: 'ha',
        id: 'N04',
        code: 'DD-0915',
        name: 'ĐD. Phạm Thanh Hà',
        avatar: 'https://images.unsplash.com/photo-1582750433449-648ed127bb54?auto=format&fit=crop&q=80&w=300',
        spec: 'Hồi Sức Cấp Cứu & Trực Đêm Theo Dõi Sinh Hiệu',
        expYears: 7,
        exp: '7 năm kinh nghiệm',
        rating: 4.8,
        reviewsCount: 82,
        district: 'Liên Chiểu & Cẩm Lệ',
        phone: '0935123987',
        email: 'ha.pham@bbcare.vn',
        address: '120 Tôn Đức Thắng, P. Hòa Khánh Nam, Q. Liên Chiểu, Đà Nẵng',
        certs: 'Chứng chỉ Cấp cứu hồi sức ACLS/BLS Quốc tế (Đã thẩm định)',
        skills: 'Vận hành bình oxy, máy tạo oxy gia đình, máy thở BiPAP, theo dõi monitor sinh hiệu liên tục và chăm sóc hồi sức tích cực.',
        topReview: '"Yên tâm tuyệt đối khi giao ca trực đêm thở oxy của cụ cho cô Hà."',
        todayStatus: 'free',
        todayStatusText: 'Sẵn sàng nhận ca chiều & tối'
    },
    {
        key: 'thao',
        id: 'N05',
        code: 'DD-0733',
        name: 'ĐD. Hoàng Thu Thảo',
        avatar: 'https://images.unsplash.com/photo-1551836022-d5d88e9218df?auto=format&fit=crop&q=80&w=300',
        spec: 'Chăm Sóc Toàn Diện Người Cao Tuổi & Hộ Lý Y Tế',
        expYears: 6,
        exp: '6 năm kinh nghiệm',
        rating: 4.9,
        reviewsCount: 78,
        district: 'Ngũ Hành Sơn & Sơn Trà',
        phone: '0905888999',
        email: 'thao.hoang@bbcare.vn',
        address: '36 Lê Văn Hiến, P. Khuê Mỹ, Q. Ngũ Hành Sơn, Đà Nẵng',
        certs: 'Cử nhân Điều dưỡng Đa khoa - ĐH Kỹ thuật Y Dược Đà Nẵng (Đã thẩm định)',
        skills: 'Chăm sóc người già suy nhược tại giường, vệ sinh tắm gội chống loét tì đè, xoa bóp cơ khớp, kiểm soát đường huyết và dinh dưỡng.',
        topReview: '"Cô Thảo rất chu đáo, nhẹ nhàng và chăm sóc bà như người nhà."',
        todayStatus: 'free',
        todayStatusText: 'Sẵn sàng nhận ca (Đang rảnh)'
    },
    {
        key: 'bao',
        id: 'N06',
        code: 'DD-0654',
        name: 'ĐD. Đặng Quốc Bảo',
        avatar: 'https://images.unsplash.com/photo-1579684385127-1ef15d508118?auto=format&fit=crop&q=80&w=300',
        spec: 'Điều Dưỡng Cấp Cứu Ban Đêm & Kỹ Thuật Sonde',
        expYears: 9,
        exp: '9 năm kinh nghiệm',
        rating: 4.8,
        reviewsCount: 104,
        district: 'Cẩm Lệ & Hải Châu',
        phone: '0914556677',
        email: 'bao.dang@bbcare.vn',
        address: '18 Cách Mạng Tháng 8, P. Khuê Trung, Q. Cẩm Lệ, Đà Nẵng',
        certs: 'Chứng chỉ Cấp cứu ngoại viện & Kỹ thuật tiêm truyền nâng cao (Đã thẩm định)',
        skills: 'Đặt sonde tiểu, sonde dạ dày vô trùng, xử lý hạ sốt co giật ở trẻ em, truyền dịch y khoa theo y lệnh và xử lý tai biến nhẹ.',
        topReview: '"Anh Bảo làm đêm rất trách nhiệm, đo huyết áp và sinh hiệu chuẩn xác."',
        todayStatus: 'busy',
        todayStatusText: 'Đang có ca trực (09:00 - 11:30)'
    }
];

let currentNurseFilterStatus = 'ALL';
let currentNurseSearchQuery = '';

function filterNurseTableStatus(status, btn) {
    currentNurseFilterStatus = status;
    document.querySelectorAll('.btn-nurse-status-filter').forEach(b => {
        b.style.background = '#ffffff';
        b.style.color = '#475569';
        b.style.borderColor = '#cbd5e1';
    });
    if (btn) {
        btn.style.background = '#0284c7';
        btn.style.color = '#ffffff';
        btn.style.borderColor = '#0284c7';
    }
    renderStaffNurseTable(currentNurseSearchQuery);
}
window.filterNurseTableStatus = filterNurseTableStatus;

function renderStaffNurseTable(searchQuery = currentNurseSearchQuery) {
    currentNurseSearchQuery = searchQuery;
    const tbody = document.getElementById('nurseListTableBody');
    if (!tbody) return;

    // Cập nhật số đếm thống kê
    const availCount = STAFF_NURSES_LIST.filter(n => n.todayStatus !== 'busy').length;
    const busyCount = STAFF_NURSES_LIST.filter(n => n.todayStatus === 'busy').length;
    const totalCount = STAFF_NURSES_LIST.length;

    const elAll = document.getElementById('countNurseAll');
    if (elAll) elAll.innerText = totalCount;
    const elAvail = document.getElementById('countNurseAvail');
    if (elAvail) elAvail.innerText = availCount;
    const elBusy = document.getElementById('countNurseBusy');
    if (elBusy) elBusy.innerText = busyCount;

    const removeAccents = (str) => {
        return (str || '').normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    };

    const q = removeAccents((searchQuery || '').trim());
    const filtered = STAFF_NURSES_LIST.filter(n => {
        // Lọc theo trạng thái
        if (currentNurseFilterStatus === 'AVAILABLE' && n.todayStatus === 'busy') return false;
        if (currentNurseFilterStatus === 'BUSY' && n.todayStatus !== 'busy') return false;

        // Lọc theo từ khóa
        if (!q) return true;
        const text = removeAccents(`${n.code} ${n.name} ${n.spec} ${n.district} ${n.skills}`);
        return text.includes(q);
    });

    const elDisplay = document.getElementById('nurseCountDisplay');
    if (elDisplay) elDisplay.innerText = filtered.length;

    if (filtered.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="6" style="text-align: center; padding: 42px 20px; color: #64748b;">
                    <i class="fa-solid fa-user-slash" style="font-size: 32px; margin-bottom: 12px; display: block; color: #94a3b8;"></i>
                    <strong style="font-size: 14.5px; color: #334155;">Không tìm thấy Điều dưỡng phù hợp</strong>
                    <p style="margin: 6px 0 14px 0; font-size: 13px;">Không có kết quả nào khớp với bộ lọc hoặc từ khóa "<strong>${searchQuery}</strong>".</p>
                    <button class="btn-action-sm btn-outline-sm" onclick="document.getElementById('nurseTableSearchInput').value=''; filterNurseTableStatus('ALL');" style="padding: 7px 16px; font-size: 12.5px; border-radius: 8px;">
                        <i class="fa-solid fa-rotate-left"></i> Xem tất cả Điều dưỡng
                    </button>
                </td>
            </tr>
        `;
        return;
    }

    tbody.innerHTML = filtered.map(nurse => {
        let starsHtml = '';
        const fullStars = Math.floor(nurse.rating);
        const hasHalf = nurse.rating % 1 !== 0;
        for (let i = 0; i < fullStars; i++) starsHtml += '<i class="fa-solid fa-star"></i>';
        if (hasHalf) starsHtml += '<i class="fa-solid fa-star-half-stroke"></i>';
        
        const isBusy = (nurse.todayStatus === 'busy');
        const statusBadge = isBusy
            ? `<span style="background: #fee2e2; color: #b91c1c; border: 1px solid #fecaca; font-weight: 700; border-radius: 9999px; padding: 4px 11px; font-size: 12px; display: inline-flex; align-items: center; gap: 5px;">
                 <i class="fa-solid fa-lock" style="font-size: 10px;"></i> Đang có ca trực
               </span>`
            : `<span style="background: #dcfce7; color: #15803d; border: 1px solid #bbf7d0; font-weight: 700; border-radius: 9999px; padding: 4px 11px; font-size: 12px; display: inline-flex; align-items: center; gap: 5px;">
                 <i class="fa-solid fa-circle-check" style="font-size: 10px;"></i> Sẵn sàng nhận ca
               </span>`;

        const dotColor = isBusy ? '#ef4444' : '#10b981';

        return `
            <tr style="transition: all 0.2s ease;">
                <td style="padding: 12px 14px;">
                    <div style="display: flex; align-items: center; gap: 11px;">
                        <div style="position: relative; width: 42px; height: 42px; flex-shrink: 0;">
                            <img src="${nurse.avatar}" alt="${nurse.name}" style="width: 42px; height: 42px; border-radius: 50%; object-fit: cover; border: 2px solid #e2e8f0;">
                            <span style="position: absolute; bottom: 0; right: 0; width: 11px; height: 11px; background: ${dotColor}; border: 2px solid #fff; border-radius: 50%;"></span>
                        </div>
                        <div>
                            <strong style="color: #0f172a; font-size: 13.5px; font-weight: 700; display: block; line-height: 1.3;">${nurse.name}</strong>
                            <div style="font-size: 11.5px; color: #0284c7; font-weight: 700; margin-top: 2px;">Mã: ${nurse.code}</div>
                        </div>
                    </div>
                </td>
                <td style="padding: 12px 14px;">
                    <strong style="color: #0369a1; font-size: 13px; font-weight: 700; display: block; line-height: 1.35;">${nurse.spec}</strong>
                    <div style="font-size: 12px; color: #64748b; max-width: 240px; text-overflow: ellipsis; overflow: hidden; white-space: nowrap; margin-top: 2px;" title="${nurse.skills}">
                        ${nurse.skills}
                    </div>
                </td>
                <td style="padding: 12px 14px;">
                    <div style="font-weight: 700; color: #0f172a; font-size: 12.5px;"><i class="fa-solid fa-location-dot" style="color: #0284c7; font-size: 12px;"></i> ${nurse.district}</div>
                    <div style="font-size: 11.5px; color: #64748b; margin-top: 2px;"><i class="fa-solid fa-briefcase" style="font-size: 11px;"></i> ${nurse.exp}</div>
                </td>
                <td style="padding: 12px 14px;">
                    <div style="display: flex; align-items: center; gap: 4px; color: #f59e0b; font-weight: 800; font-size: 13px;">
                        <span>${nurse.rating.toFixed(1)}</span>
                        ${starsHtml}
                    </div>
                    <div style="font-size: 11px; color: #64748b; margin-top: 2px;">
                        ${nurse.reviewsCount} đánh giá
                    </div>
                </td>
                <td style="padding: 12px 14px;">
                    ${statusBadge}
                    <div style="font-size: 11px; color: #64748b; margin-top: 3px;">
                        ${nurse.todayStatusText}
                    </div>
                </td>
                <td style="text-align: right; white-space: nowrap; padding: 12px 16px 12px 10px;">
                    <button type="button" class="btn-action-sm btn-outline-sm" onclick="viewNurseDetailModal('${nurse.key}')" title="Xem chi tiết hồ sơ" style="padding: 6px 12px; border-radius: 8px; font-size: 12px; font-weight: 700;">
                        <i class="fa-solid fa-id-card"></i> Hồ sơ
                    </button>
                    <button type="button" class="btn-action-sm btn-primary-sm" onclick="openNurseScheduleModal('${nurse.key}')" title="Xem tờ lịch ca trực" style="padding: 6px 12px; border-radius: 8px; font-size: 12px; font-weight: 700; margin-left: 4px; background: #0284c7; border-color: #0284c7; color: #fff;">
                        <i class="fa-solid fa-calendar-days"></i> Lịch trực
                    </button>
                </td>
            </tr>
        `;
    }).join('');
}

function handleNurseTableSearch(query) {
    renderStaffNurseTable(query);
}

function viewNurseDetailModal(nurseKey) {
    const nurse = STAFF_NURSES_LIST.find(n => n.key === nurseKey) || STAFF_NURSES_LIST[0];
    if (!nurse) return;

    const setVal = (id, val) => {
        const el = document.getElementById(id);
        if (el) {
            if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') {
                el.value = val;
            } else {
                el.innerText = val;
            }
        }
    };

    const img = document.getElementById('ndAvatar');
    if (img) img.src = nurse.avatar;

    const statusBadge = document.getElementById('ndStatusBadge');
    if (statusBadge) {
        if (nurse.todayStatus === 'busy') {
            statusBadge.className = 'badge-status badge-cancelled';
            statusBadge.innerHTML = '<i class="fa-solid fa-lock"></i> Đang có ca trực hôm nay';
        } else {
            statusBadge.className = 'badge-status badge-completed';
            statusBadge.innerHTML = '<i class="fa-solid fa-circle-check"></i> Sẵn sàng nhận ca';
        }
    }

    setVal('ndName', nurse.name);
    setVal('ndSpec', nurse.spec);
    setVal('ndRatingNum', nurse.rating.toFixed(1));
    setVal('ndReviewsCount', `(${nurse.reviewsCount} lượt khách đánh giá)`);

    setVal('ndFullName', nurse.name);
    setVal('ndCode', nurse.code);
    setVal('ndPhone', nurse.phone);
    const callBtn = document.getElementById('ndPhoneCallBtn');
    if (callBtn) callBtn.href = `tel:${nurse.phone}`;

    setVal('ndEmail', nurse.email);
    setVal('ndAddress', nurse.address);
    setVal('ndDistrict', nurse.district);
    setVal('ndExpYears', `${nurse.expYears} năm kinh nghiệm y tế`);
    setVal('ndCerts', nurse.certs);
    setVal('ndSkills', nurse.skills);
    setVal('ndTopReview', nurse.topReview);

    const schedBtn = document.getElementById('ndViewScheduleBtn');
    if (schedBtn) {
        schedBtn.onclick = function() {
            closeModal('nurseDetailProfileModal');
            openNurseScheduleModal(nurse.key);
        };
    }

    openModal('nurseDetailProfileModal');
}

// ==========================================================================
// TỜ LỊCH CA TRỰC ĐIỀU DƯỠNG (POPUP MODAL & GÁN/ĐỔI CA ĐỒNG BỘ 100%)
// ==========================================================================
let currentActiveNurseModalKey = 'minh';

function openNurseScheduleModal(nurseKey, dateStr) {
    currentActiveNurseModalKey = nurseKey || 'hong';
    const nurse = STAFF_NURSES_LIST.find(n => n.key === currentActiveNurseModalKey || n.id === currentActiveNurseModalKey) || STAFF_NURSES_LIST[0];

    const avatarEl = document.getElementById('nsmAvatar');
    const nameEl = document.getElementById('nsmName');
    const metaEl = document.getElementById('nsmMeta');
    const ratingEl = document.getElementById('nsmRatingBadge');
    const dateInput = document.getElementById('nurseModalScheduleDate');

    if (avatarEl) avatarEl.src = nurse.avatar;
    if (nameEl) nameEl.innerText = nurse.name;
    if (metaEl) metaEl.innerText = `Mã: ${nurse.code} • ${nurse.district} • ${nurse.exp}`;
    if (ratingEl) ratingEl.innerHTML = `<span>${nurse.rating.toFixed(1)}</span> <i class="fa-solid fa-star"></i>`;

    // ĐỒNG BỘ NGÀY XEM LỊCH:
    // Nếu không truyền dateStr, ưu tiên lấy ngày từ đơn đặt mới nhất của nurse này, hoặc ngày hôm nay (2026-10-13)
    let defaultDate = dateStr;
    if (!defaultDate) {
        try {
            const rawLiveReq = localStorage.getItem('bbcare_live_nurse_request');
            if (rawLiveReq) {
                const liveObj = JSON.parse(rawLiveReq);
                const reqNurseId = liveObj.nurseId || (liveObj.nurse && liveObj.nurse.id);
                if ((!reqNurseId || reqNurseId === currentActiveNurseModalKey) && (liveObj.appointmentDate || liveObj.dateStr)) {
                    defaultDate = liveObj.appointmentDate || liveObj.dateStr;
                }
            }
        } catch(e) {}
    }
    if (!defaultDate) {
        // Kiểm tra trong STAFF_APPOINTMENTS_DATA xem có ca nào của nurse này không
        const existingApt = STAFF_APPOINTMENTS_DATA.find(a => a.nurseKey === currentActiveNurseModalKey && a.date >= '2026-10-11');
        if (existingApt && existingApt.date) {
            defaultDate = existingApt.date;
        }
    }
    if (!defaultDate) {
        const now = new Date();
        const yyyy = now.getFullYear();
        const mm = String(now.getMonth() + 1).padStart(2, '0');
        const dd = String(now.getDate()).padStart(2, '0');
        defaultDate = `${yyyy}-${mm}-${dd}`;
    }

    if (dateInput) dateInput.value = defaultDate;

    renderNurseModalScheduleView(currentActiveNurseModalKey, defaultDate);
    openModal('nurseScheduleModal');
}

function handleNurseModalDateChange(newDate) {
    renderNurseModalScheduleView(currentActiveNurseModalKey, newDate);
}

function setNurseModalQuickDate(type) {
    const input = document.getElementById('nurseModalScheduleDate');
    if (!input) return;
    const now = new Date();
    if (type === 'tomorrow') {
        now.setDate(now.getDate() + 1);
    }
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');
    input.value = `${yyyy}-${mm}-${dd}`;
    renderNurseModalScheduleView(currentActiveNurseModalKey, input.value);
}

async function renderNurseModalScheduleView(nurseKey, dateStr) {
    const grid = document.getElementById('nurseModalScheduleGrid');
    if (!grid) return;

    const targetKey = nurseKey || currentActiveNurseModalKey || 'hong';
    const dateInput = document.getElementById('nurseModalScheduleDate');
    
    // Chuẩn hóa ngày mục tiêu (YYYY-MM-DD)
    let targetDate = dateStr || (dateInput ? dateInput.value : '');
    if (!targetDate) {
        const now = new Date();
        const yyyy = now.getFullYear();
        const mm = String(now.getMonth() + 1).padStart(2, '0');
        const dd = String(now.getDate()).padStart(2, '0');
        targetDate = `${yyyy}-${mm}-${dd}`;
    }
    if (dateInput && dateInput.value !== targetDate) {
        dateInput.value = targetDate;
    }

    const nurse = STAFF_NURSES_LIST.find(n => n.key === targetKey || n.id === targetKey) || STAFF_NURSES_LIST[0];

    function normDate(d) {
        if (!d) return '';
        d = String(d).trim();
        if (d.includes('/')) {
            const p = d.split('/');
            if (p.length === 3) return `${p[2]}-${String(p[1]).padStart(2, '0')}-${String(p[0]).padStart(2, '0')}`;
        }
        return d;
    }

    const normTargetDate = normDate(targetDate);

    // 1. Fetch appointments & lịch bận cố định tuần của Điều dưỡng từ API
    let apiAppts = [];
    let busySchedules = [];
    try {
        const [resAppts, resBusy] = await Promise.all([
            fetch('/api/appointments'),
            fetch('/api/nurses/busy-schedules?nurseId=' + encodeURIComponent(targetKey))
        ]);
        if (resAppts.ok) apiAppts = await resAppts.json() || [];
        if (resBusy.ok) busySchedules = await resBusy.json() || [];
    } catch(err) {
        console.warn('Lỗi fetch appointments/busy trong renderNurseModalScheduleView:', err);
    }

    // 2. Lấy dữ liệu từ localStorage
    let localLiveReq = null;
    let localLiveResp = null;
    try {
        const rawLiveReq = localStorage.getItem('bbcare_live_nurse_request');
        if (rawLiveReq) localLiveReq = JSON.parse(rawLiveReq);
        const rawLiveResp = localStorage.getItem('bbcare_live_nurse_response');
        if (rawLiveResp) localLiveResp = JSON.parse(rawLiveResp);
    } catch(e) {}

    // Gom toàn bộ appointments hợp lệ
    const allCandidates = [];

    // Từ API
    apiAppts.forEach(a => {
        let daysArr = null;
        if (a.scheduleDaysJson) {
            try {
                daysArr = JSON.parse(a.scheduleDaysJson);
            } catch(e) {}
        }

        if (Array.isArray(daysArr) && daysArr.length > 0) {
            const hit = daysArr.find(d => normDate(d.date) === normTargetDate);
            if (hit) {
                const dayNurseId = hit.nurseId || (a.nurse && a.nurse.id) || (a.nurseId || '');
                const dayNurseName = hit.nurseName || (a.nurse && a.nurse.fullName) || (a.nurseName || '');
                const matchesNurse = (dayNurseId === targetKey) ||
                                     (targetKey === 'hong' && (dayNurseId === 'hong' || dayNurseName.includes('Hồng'))) ||
                                     (targetKey === 'minh' && (dayNurseId === 'minh' || dayNurseId === 'N01' || dayNurseName.includes('Minh'))) ||
                                     (targetKey === 'mai' && (dayNurseId === 'mai' || dayNurseId === 'N07' || dayNurseName.includes('Mai')));
                if (matchesNurse) {
                    allCandidates.push({
                        id: a.id,
                        code: a.code || ('#BK-' + a.id),
                        patient: a.patientName || 'Bệnh nhân',
                        phone: a.patientPhone || '0905 123 456',
                        address: a.patientAddress || 'Liên Chiểu, TP. Đà Nẵng',
                        service: a.serviceName || 'Chăm sóc y tế tại nhà',
                        slot: hit.slot || resolveExactShiftDisplay(a.timeSlot, a),
                        status: (hit.nurseId && hit.nurseId !== 'auto') ? 'confirmed' : (a.status || 'pending')
                    });
                }
            }
        } else {
            const nId = (a.nurse && a.nurse.id) ? a.nurse.id : (a.nurseId || '');
            const nName = (a.nurse && a.nurse.fullName) ? a.nurse.fullName : (a.nurseName || '');
            const matchesNurse = (nId === targetKey) || 
                                 (targetKey === 'hong' && (nId === 'hong' || nName.includes('Hồng'))) ||
                                 (targetKey === 'minh' && (nId === 'minh' || nId === 'N01' || nName.includes('Minh'))) ||
                                 (targetKey === 'mai' && (nId === 'mai' || nId === 'N07' || nName.includes('Mai')));
            if (matchesNurse && normDate(a.appointmentDate) === normTargetDate) {
                allCandidates.push({
                    id: a.id,
                    code: a.code || ('#BK-' + a.id),
                    patient: a.patientName || 'Bệnh nhân',
                    phone: a.patientPhone || '0905 123 456',
                    address: a.patientAddress || 'Liên Chiểu, TP. Đà Nẵng',
                    service: a.serviceName || 'Chăm sóc y tế tại nhà',
                    slot: resolveExactShiftDisplay(a.timeSlot, a),
                    status: a.status || 'confirmed'
                });
            }
        }
    });

    // Từ Live Request trong localStorage (nếu khách vừa đặt)
    if (localLiveReq) {
        const reqNurseId = localLiveReq.nurseId || (localLiveReq.nurse && localLiveReq.nurse.id) || 'hong';
        const matchesNurse = (reqNurseId === targetKey) || (targetKey === 'hong' && reqNurseId === 'hong');
        let reqDate = normDate(localLiveReq.appointmentDate || localLiveReq.dateStr || '');
        let reqSlot = resolveExactShiftDisplay(localLiveReq.timeSlot || localLiveReq.shiftKey, localLiveReq);
        let matchesDate = (reqDate === normTargetDate);

        if (localLiveReq.scheduleDays && Array.isArray(localLiveReq.scheduleDays)) {
            const hit = localLiveReq.scheduleDays.find(d => normDate(d.date) === normTargetDate);
            if (hit) {
                matchesDate = true;
                if (hit.slot) reqSlot = hit.slot;
            }
        }

        if (matchesNurse && matchesDate) {
            const alreadyExists = allCandidates.some(c => String(c.id) === String(localLiveReq.id) || c.code === localLiveReq.code);
            if (!alreadyExists) {
                allCandidates.unshift({
                    id: localLiveReq.id,
                    code: localLiveReq.code || ('#BK-' + localLiveReq.id),
                    patient: localLiveReq.patientName || 'Bệnh nhân',
                    phone: localLiveReq.patientPhone || localLiveReq.phone || '0905 678 899',
                    address: localLiveReq.patientAddress || localLiveReq.address || 'Liên Chiểu, TP. Đà Nẵng',
                    service: localLiveReq.serviceName || localLiveReq.service || 'Chăm sóc y tế tại nhà',
                    slot: reqSlot,
                    status: (localLiveResp && localLiveResp.scheduleConfirmed) ? 'confirmed' : (localLiveReq.status || 'pending')
                });
            }
        }
    }

    // Từ dữ liệu tĩnh STAFF_APPOINTMENTS_DATA
    STAFF_APPOINTMENTS_DATA.forEach(sa => {
        if (sa.nurseKey === targetKey && normDate(sa.date) === normTargetDate) {
            const exists = allCandidates.some(c => c.code === sa.code);
            if (!exists) {
                allCandidates.push({
                    id: sa.id,
                    code: sa.code,
                    patient: sa.patient,
                    phone: sa.phone,
                    address: sa.address,
                    service: sa.service,
                    slot: sa.slot,
                    status: sa.status
                });
            }
        }
    });

    // Từ Lịch Bận Cố Định Tuần (nurse_busy_schedules)
    let targetDow = 2;
    try {
        const dt = new Date(normTargetDate);
        targetDow = dt.getDay() === 0 ? 8 : (dt.getDay() + 1);
    } catch(e) {}

    busySchedules.forEach(bs => {
        if (Number(bs.dayOfWeek) === targetDow) {
            let slotStr = '07:00 - 12:00';
            if (bs.busyType === 'ALL_SHIFT') {
                if (bs.shiftSlot === 'MORNING') slotStr = '07:00 - 12:00 (Sáng)';
                else if (bs.shiftSlot === 'AFTERNOON') slotStr = '13:00 - 18:00 (Chiều)';
                else if (bs.shiftSlot === 'EVENING') slotStr = '18:00 - 23:00 (Tối)';
                else if (bs.shiftSlot === 'NIGHT') slotStr = '00:00 - 05:00 (Khuya)';
            } else if (bs.startTime && bs.endTime) {
                slotStr = `${bs.startTime} - ${bs.endTime}`;
            }
            allCandidates.push({
                isPersonalBusy: true,
                code: 'LỊCH BẬN TUẦN',
                patient: 'Lịch cá nhân',
                note: bs.note || 'Điều dưỡng báo bận',
                slot: slotStr,
                status: 'BUSY'
            });
        }
    });

    // Hàm kiểm tra slot có khớp với STANDARD_TIME_SLOTS không
    function isSlotMatching(stdSlot, candidateSlot) {
        if (!candidateSlot) return false;
        const s = String(stdSlot).toLowerCase();
        const c = String(candidateSlot).toLowerCase();

        if (c.includes('24h') || c.includes('24/24')) return true;

        if (s.includes('sáng') && (c.includes('sáng') || c.includes('sang') || c.includes('08:00') || c.includes('07:00') || c.includes('09:00'))) return true;
        if (s.includes('trưa') && (c.includes('trưa') || c.includes('trua') || c.includes('11:00') || c.includes('12:00') || c.includes('13:00'))) return true;
        if (s.includes('chiều') && (c.includes('chiều') || c.includes('chieu') || c.includes('14:00') || c.includes('15:00') || c.includes('16:00'))) return true;
        if (s.includes('tối') && (c.includes('tối') || c.includes('toi') || c.includes('đêm') || c.includes('17:00') || c.includes('18:00') || c.includes('19:00'))) return true;

        return false;
    }

    grid.innerHTML = STANDARD_TIME_SLOTS.map(slotTime => {
        const matchedApt = allCandidates.find(c => isSlotMatching(slotTime, c.slot));

        if (matchedApt) {
            if (matchedApt.isPersonalBusy) {
                return `
                    <div class="nurse-modal-slot-card busy" style="background: #fffbeb; border: 1.5px solid #fde68a; border-left: 5px solid #f59e0b; border-radius: 12px; padding: 14px 16px; box-shadow: 0 4px 12px rgba(245, 158, 11, 0.08);">
                        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
                            <span style="font-weight: 800; color: #b45309; font-size: 13.5px;"><i class="fa-regular fa-clock"></i> ${slotTime}</span>
                            <span class="badge-status" style="background: #fef3c7; color: #b45309; font-weight: 800; font-size: 11.5px; border: 1px solid #fde68a; padding: 3px 8px; border-radius: 12px;">
                                <i class="fa-solid fa-calendar-xmark"></i> BÁO BẬN CÁ NHÂN
                            </span>
                        </div>
                        <div style="font-weight: 800; color: #78350f; font-size: 14px; margin-bottom: 4px;">
                            <i class="fa-solid fa-circle-info"></i> ${matchedApt.note || 'Lịch bận cố định hàng tuần'}
                        </div>
                        <div style="font-size: 12px; color: #92400e;">
                            Khung giờ này điều dưỡng không nhận ca trực tại nhà.
                        </div>
                    </div>
                `;
            }

            const isConfirmed = (matchedApt.status === 'confirmed' || matchedApt.status === 'active' || matchedApt.status === 'CONFIRMED');
            const statusBadgeText = isConfirmed ? 'ĐÃ CÓ CA (ĐÃ XÁC NHẬN)' : 'ĐÃ CÓ CA (CHỜ XÁC NHẬN)';
            const statusBg = isConfirmed ? '#fee2e2' : '#fef3c7';
            const statusColor = isConfirmed ? '#b91c1c' : '#b45309';
            const statusBorder = isConfirmed ? '#fca5a5' : '#fde68a';

            return `
                <div class="nurse-modal-slot-card busy" style="background: #fff5f5; border: 1.5px solid #fecdd3; border-left: 5px solid #ef4444; border-radius: 12px; padding: 14px 16px; box-shadow: 0 4px 12px rgba(239, 68, 68, 0.08);">
                    <div>
                        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; flex-wrap: wrap; gap: 6px;">
                            <span style="font-weight: 800; color: #b91c1c; font-size: 13.5px;"><i class="fa-regular fa-clock"></i> ${slotTime}</span>
                            <span class="badge-status" style="background: ${statusBg}; color: ${statusColor}; font-weight: 800; font-size: 11.5px; border: 1px solid ${statusBorder}; padding: 3px 8px; border-radius: 12px;">
                                <i class="fa-solid fa-lock"></i> ${statusBadgeText}
                            </span>
                        </div>
                        <div style="font-weight: 800; color: #0f172a; font-size: 14.5px; margin-bottom: 6px;">
                            <i class="fa-solid fa-user-injured" style="color: #ef4444;"></i> Bệnh nhân: ${matchedApt.patient} <span style="font-size: 12px; color: #64748b; font-weight: 700;">(${matchedApt.code})</span>
                        </div>
                        <div style="font-size: 13px; color: #1e293b; margin-bottom: 5px; font-weight: 600;">
                            <i class="fa-solid fa-location-dot" style="color: #ef4444;"></i> <strong>Địa chỉ trực:</strong> ${matchedApt.address}
                        </div>
                        <div style="font-size: 12.5px; color: #475569; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 4px; border-top: 1px dashed #fecdd3; padding-top: 6px; margin-top: 4px;">
                            <span><i class="fa-solid fa-kit-medical" style="color: #0284c7;"></i> <strong>Dịch vụ:</strong> ${matchedApt.service}</span>
                            <span style="color: #0284c7; font-weight: 800;"><i class="fa-solid fa-phone"></i> ${matchedApt.phone}</span>
                        </div>
                    </div>
                </div>
            `;
        } else {
            return `
                <div class="nurse-modal-slot-card free" style="background: #f0fdf4; border: 1.5px solid #86efac; border-left: 5px solid #10b981; border-radius: 12px; padding: 14px 16px; box-shadow: 0 2px 6px rgba(16, 185, 129, 0.05);">
                    <div>
                        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
                            <span style="font-weight: 800; color: #059669; font-size: 13.5px;"><i class="fa-regular fa-clock"></i> ${slotTime}</span>
                            <span class="badge-status badge-completed" style="background: #dcfce7; color: #15803d; font-weight: 800; border: 1px solid #86efac; padding: 3px 8px; border-radius: 12px;">
                                <i class="fa-solid fa-circle-check"></i> Đang rảnh
                            </span>
                        </div>
                        <div style="font-weight: 700; color: #065f46; font-size: 13.5px; margin-bottom: 4px;">
                            Sẵn sàng nhận ca tại ${nurse.district}
                        </div>
                        <div style="font-size: 12px; color: #047857;">
                            Khung giờ còn trống trên tờ lịch (Chờ tiếp nhận lịch hẹn)
                        </div>
                    </div>
                </div>
            `;
        }
    }).join('');
}



function handleNurseSearch(keyword) {
    keyword = (keyword || '').toLowerCase().trim();
    const select = document.getElementById('nurseScheduleSelect');
    if (!keyword) {
        if (select) renderNurseScheduleView(select.value);
        return;
    }

    const removeAccents = (str) => {
        return str.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    };

    const cleanKeyword = removeAccents(keyword);
    const keys = Object.keys(NURSE_SCHEDULE_DATA);

    const matchedKey = keys.find(k => {
        const nurse = NURSE_SCHEDULE_DATA[k];
        const cleanName = removeAccents(nurse.name);
        return cleanName.includes(cleanKeyword) || k.toLowerCase().includes(cleanKeyword);
    });

    if (matchedKey) {
        if (select) select.value = matchedKey;
        renderNurseScheduleView(matchedKey);
    }
}


/* ==========================================================================
   3. QUẢN TRỊ VIÊN (ADMIN) LOGIC
   ========================================================================== */

function toggleLockUser(userId, userName, currentStatus) {
    const btn = document.getElementById(`user-lock-btn-${userId}`);
    const badge = document.getElementById(`user-badge-${userId}`);

    if (currentStatus === 'active') {
        if (confirm(`Bạn có chắc muốn KHÓA tài khoản ${userName}?`)) {
            if (badge) {
                badge.className = 'badge-status badge-locked';
                badge.innerHTML = '<i class="fa-solid fa-lock"></i> Đã khóa';
            }
            if (btn) {
                btn.className = 'btn-icon-action';
                btn.title = 'Mở khóa tài khoản';
                btn.innerHTML = '<i class="fa-solid fa-lock-open"></i>';
                btn.setAttribute('onclick', `toggleLockUser('${userId}', '${userName}', 'locked')`);
            }
            showToast(`Quản trị viên đã khóa tài khoản ${userName}!`, 'warning');
        }
    } else {
        if (badge) {
            badge.className = 'badge-status badge-active';
            badge.innerHTML = '<i class="fa-solid fa-check"></i> Hoạt động';
        }
        if (btn) {
            btn.className = 'btn-icon-action danger';
            btn.title = 'Khóa tài khoản';
            btn.innerHTML = '<i class="fa-solid fa-ban"></i>';
            btn.setAttribute('onclick', `toggleLockUser('${userId}', '${userName}', 'active')`);
        }
        showToast(`Quản trị viên đã mở khóa tài khoản ${userName}!`, 'success');
    }
}

function openAddUserModal() {
    openModal('addUserModal');
}

function submitAddUser(e) {
    e.preventDefault();
    const name = document.getElementById('newUserName').value;
    const role = document.getElementById('newUserRole').value;
    const email = document.getElementById('newUserEmail').value;

    closeModal('addUserModal');
    showToast(`Quản trị viên đã tạo tài khoản mới: ${name} (Vai trò: ${role}, Email: ${email})!`, 'success');
}

function openAddServiceModal() {
    openModal('addServiceModal');
}

function submitAddService(e) {
    e.preventDefault();
    const name = document.getElementById('serviceName').value;
    const price = document.getElementById('servicePrice').value;
    const duration = document.getElementById('serviceDuration').value;

    closeModal('addServiceModal');
    showToast(`Đã thêm gói dịch vụ y tế mới: "${name}" (${price} - ${duration})!`, 'success');
}

function openAddBlogModal() {
    openModal('addBlogModal');
}

function submitAddBlog(e) {
    e.preventDefault();
    const title = document.getElementById('blogTitle').value;
    const cat = document.getElementById('blogCategory').value;

    closeModal('addBlogModal');
    showToast(`Đã xuất bản bài viết chuyên môn y khoa: "${title}" [${cat}]!`, 'success');
}

function saveSystemConfig(e) {
    e.preventDefault();
    showToast('Cấu hình và tham số hệ thống đã được lưu thành công!', 'success');
}


/* ==========================================================================
   4. TỰ ĐỘNG ĐỒNG BỘ DỮ LIỆU THỜI GIAN THỰC VỚI WEB CỦA KHÁCH HÀNG (LIVE SYNC)
   ========================================================================== */

function syncWithClientStorage() {
    if (typeof loadStoredAppointments === 'function') loadStoredAppointments();
    if (typeof loadStoredEquipmentOrders === 'function') loadStoredEquipmentOrders();
}

// Cập nhật sinh hiệu vào Hồ Sơ EHR của Khách Hàng thời gian thực
const originalSubmitHealthStatus = submitHealthStatus;
submitHealthStatus = function(e) {
    originalSubmitHealthStatus(e);
    const bp = document.getElementById('healthBP').value;
    const hr = document.getElementById('healthHR').value;
    const spo2 = document.getElementById('healthSpO2').value;
    const temp = document.getElementById('healthTemp').value;

    if (typeof APPOINTMENTS_HISTORY !== 'undefined' && APPOINTMENTS_HISTORY.length > 0) {
        // Cập nhật ngày ca trực hôm nay của bệnh nhân
        const appt = APPOINTMENTS_HISTORY[0];
        if (appt && appt.scheduleDays && appt.scheduleDays.length > 0) {
            appt.scheduleDays[0].vitals = {
                bloodPressure: bp,
                heartRate: Number(hr) || 75,
                spo2: Number(spo2) || 98,
                temp: Number(temp) || 36.8,
                status: 'NORMAL'
            };
            if (typeof saveStoredAppointments === 'function') {
                saveStoredAppointments();
                console.log('Đã đồng bộ sinh hiệu mới vào Hồ Sơ Sức Khỏe của Khách Hàng!');
            }
        }
    }
};

// Cập nhật duyệt đơn thuê thiết bị đồng bộ sang Khách Hàng
const originalApproveRental = approveRental;
approveRental = function(rentalId, customerName, equipName) {
    originalApproveRental(rentalId, customerName, equipName);
    if (typeof USER_EQUIPMENT_ORDERS !== 'undefined') {
        const item = USER_EQUIPMENT_ORDERS.find(x => x.orderId === rentalId || x.title.includes(equipName));
        if (item) {
            item.status = 'ACTIVE_RENT';
            item.statusText = 'Đang thuê sử dụng';
            if (typeof saveStoredEquipmentOrders === 'function') {
                saveStoredEquipmentOrders();
                console.log('Đã đồng bộ trạng thái đơn thuê sang Web Khách Hàng!');
            }
        }
    }
};

// Cập nhật thu hồi thiết bị & hoàn cọc đồng bộ sang Khách Hàng
const originalSubmitEquipmentReturn = submitEquipmentReturn;
submitEquipmentReturn = function(e) {
    originalSubmitEquipmentReturn(e);
    const rentalId = document.getElementById('returnModalId').value;
    if (typeof USER_EQUIPMENT_ORDERS !== 'undefined') {
        const item = USER_EQUIPMENT_ORDERS.find(x => x.orderId === rentalId || x.orderId.includes('8801') || x.orderId.includes('8802'));
        if (item) {
            item.status = 'RETURNED';
            item.statusText = 'Đã hoàn trả thiết bị';
            item.returnStatus = 'RETURNED';
            if (typeof saveStoredEquipmentOrders === 'function') {
                saveStoredEquipmentOrders();
                console.log('Đã đồng bộ hoàn tất thu hồi thiết bị sang Web Khách Hàng!');
            }
        }
    }
};

// Khởi chạy khi tài liệu nạp xong
document.addEventListener('DOMContentLoaded', function() {
    syncWithClientStorage();

    // Nếu ở staff portal: tự động nạp lịch y tá đầu tiên và bảng phản hồi
    if (document.getElementById('nurseScheduleContainer')) {
        renderNurseScheduleView('minh');
    }
    if (document.getElementById('staffFeedbackTableBody') || document.getElementById('staffFeedbackCountBadge')) {
        renderStaffFeedbacks();
    }
    if (document.getElementById('staffNurseRosterViewContainer')) {
        loadAndRenderStaffNurseRoster();
    }
});

// ================= DUYỆT HỒ SƠ TUYỂN DỤNG ĐIỀU DƯỠNG (CV) =================
function approveCandidateCV(id, name) {
    const statusEl = document.getElementById(`cv-status-${id}`);
    if (statusEl) {
        statusEl.className = 'badge-status badge-active';
        statusEl.innerText = 'Đã gửi lịch PV';
    }
    showToast(`Đã gửi thông báo & SMS mời ứng viên ${name} tham gia phỏng vấn chuyên môn!`, 'success');
}

function acceptCandidate(id, name) {
    const statusEl = document.getElementById(`cv-status-${id}`);
    if (statusEl) {
        statusEl.className = 'badge-status badge-completed';
        statusEl.innerText = 'Trúng tuyển';
    }
    showToast(`Chúc mừng! Đã xác nhận trúng tuyển cho ứng viên ${name} và kích hoạt tài khoản Cổng Điều Dưỡng!`, 'success');
}

function rejectCandidateCV(id, name) {
    if (confirm(`Bạn có chắc chắn muốn từ chối hồ sơ của ứng viên ${name}?`)) {
        const row = document.getElementById(`cv-row-${id}`);
        if (row) {
            row.style.opacity = '0.5';
        }
        const statusEl = document.getElementById(`cv-status-${id}`);
        if (statusEl) {
            statusEl.className = 'badge-status badge-pending';
            statusEl.style.color = '#ef4444';
            statusEl.innerText = 'Không đạt sơ loại';
        }
        showToast(`Đã lưu trạng thái: Không đạt sơ loại cho ứng viên ${name}.`, 'warning');
    }
}

function previewCVModal(name, role, exp) {
    alert(`[HỒ SƠ TUYỂN DỤNG ĐIỀU DƯỠNG]\n\n• Ứng viên: ${name}\n• Vị trí: ${role}\n• Kinh nghiệm: ${exp}\n• Trạng thái hồ sơ: Bằng tốt nghiệp & Chứng chỉ hành nghề y tế hợp lệ.\n\nĐã sẵn sàng xếp lịch phỏng vấn.`);
}

// Điều chỉnh sản phẩm / Thiết bị kho
function openEditProductModal(id, fallbackName, fallbackType, fallbackPrice, fallbackStock, fallbackImg) {
    if (typeof window.openEditProductModal === 'function' && window.openEditProductModal !== openEditProductModal) {
        return window.openEditProductModal(id, fallbackName, fallbackType, fallbackPrice, fallbackStock, fallbackImg);
    }
    const idEl = document.getElementById('editProdId');
    const codeEl = document.getElementById('editProdCode');
    const nameEl = document.getElementById('editProdName');
    if (idEl) idEl.value = id;
    if (codeEl) codeEl.value = (id && id.startsWith('#')) ? id : ('#' + id);
    if (nameEl && fallbackName) nameEl.value = fallbackName;
    openModal('editProductModal');
}

function submitEditProduct(e) {
    if (typeof window.submitEditProduct === 'function' && window.submitEditProduct !== submitEditProduct) {
        return window.submitEditProduct(e);
    }
}

// =========================================================================
// QUY TRÌNH HỦY CA TRỰC: ĐIỀU DƯỠNG XIN HỦY & STAFF XÁC THỰC
// =========================================================================

// 1. Phía Điều dưỡng hủy / từ chối ca trực trực tiếp (Không cần lý do, không cần Staff duyệt)
function openNurseCancelShiftModal(id, patientName, code) {
    directCancelNurseShift(id, patientName, code);
}

function directCancelNurseShift(id, patientName, code) {
    const shiftCode = code || `#CA-${id}`;
    const name = patientName || 'Bệnh nhân';

    if (!confirm(`Bạn có chắc chắn muốn HỦY / TỪ CHỐI ca trực ${shiftCode} của ${name}?`)) {
        return;
    }

    // 1. Cập nhật dữ liệu danh sách ca sang trạng thái 'cancelled'
    if (typeof STAFF_APPOINTMENTS_DATA !== 'undefined' && Array.isArray(STAFF_APPOINTMENTS_DATA)) {
        let found = STAFF_APPOINTMENTS_DATA.find(a => String(a.id) === String(id));
        if (!found) {
            found = {
                id: id,
                code: shiftCode,
                patient: name,
                phone: '0905 123 456',
                address: 'Đà Nẵng',
                service: 'Chăm sóc y tế tại nhà',
                nurseKey: 'minh',
                nurseName: 'ĐD. Nguyễn Văn Minh',
                date: new Date().toISOString().split('T')[0],
                slot: '14:00 - 16:30 (Chiều)',
                rating: null,
                status: 'cancelled'
            };
            STAFF_APPOINTMENTS_DATA.unshift(found);
        } else {
            found.status = 'cancelled';
        }

        try {
            localStorage.setItem('bbcare_staff_appointments', JSON.stringify(STAFF_APPOINTMENTS_DATA));
            const raw = localStorage.getItem('bbcare_appointments_db');
            if (raw) {
                const list = JSON.parse(raw);
                const foundApt = list.find(x => x.code === id || x.code === shiftCode || ('#' + x.code) === shiftCode) || list.find(x => x.patientName && x.patientName.includes(name));
                if (foundApt) {
                    foundApt.status = 'CANCELLED';
                    foundApt.statusText = 'Điều dưỡng đã hủy ca trực';
                    if (foundApt.scheduleDays && foundApt.scheduleDays.length > 0) {
                        foundApt.scheduleDays[0].status = 'CANCELLED';
                        foundApt.scheduleDays[0].statusText = 'Đã hủy ca';
                    }
                    localStorage.setItem('bbcare_appointments_db', JSON.stringify(list));
                }
            }
        } catch (e) {
            console.warn(e);
        }
    }

    // 2. Ẩn dòng khỏi danh sách ca mới / ca chờ tiếp nhận trên nurse.html
    const row = document.getElementById(`request-row-${id}`);
    if (row) {
        row.style.display = 'none';
        if (typeof updateRequestBadge === 'function') {
            updateRequestBadge(-1);
        }
    }

    // 3. Nếu là ca đang thực hiện hôm nay (Tab 3)
    const targetBadge = document.getElementById(`status-badge-${id}`) || (String(id) === '8890' ? document.getElementById('status-badge-current') : null);
    if (targetBadge) {
        targetBadge.className = 'shift-status-pill';
        targetBadge.style.background = '#fef2f2';
        targetBadge.style.color = '#ef4444';
        targetBadge.innerHTML = '<i class="fa-solid fa-ban" style="color: #ef4444;"></i> <span>Ca trực đã được hủy</span>';
    }

    const actionArea = document.getElementById('shiftCompletionActionArea');
    if (actionArea && (String(id) === '8890' || String(id) === 'current')) {
        actionArea.innerHTML = `
            <div style="padding: 12px 18px; background: #fef2f2; border: 1.5px solid #fecaca; border-radius: 10px; color: #b91c1c; font-weight: 600; font-size: 13.5px;">
                <i class="fa-solid fa-circle-xmark"></i> Ca trực hôm nay đã được hủy thành công.
            </div>
        `;
    }

    if (typeof showToast === 'function') {
        showToast(`Đã hủy ca trực ${shiftCode} (${name}) thành công!`, 'success');
    }
}

function submitNurseCancelShift(event) {
    if (event) event.preventDefault();
}

// 3. Phía Staff mở modal xác thực yêu cầu hủy ca
function openVerifyCancelModal(id) {
    const apt = STAFF_APPOINTMENTS_DATA.find(a => String(a.id) === String(id));
    if (!apt) return;

    const idEl = document.getElementById('verifyCancelAptId');
    const codeEl = document.getElementById('verifyCancelAptCode');
    const patEl = document.getElementById('verifyCancelAptPatient');
    const slotEl = document.getElementById('verifyCancelAptSlot');
    const dateEl = document.getElementById('verifyCancelAptDate');
    const nurseEl = document.getElementById('verifyCancelAptNurse');
    const reasonEl = document.getElementById('verifyCancelNurseReason');
    const noteEl = document.getElementById('verifyCancelStaffNote');

    if (idEl) idEl.value = apt.id;
    if (codeEl) codeEl.innerText = apt.code || `#BK-${apt.id}`;
    if (patEl) patEl.innerText = apt.patient;
    if (slotEl) slotEl.innerText = apt.slot || '14:00 - 16:30';
    if (dateEl) dateEl.innerText = apt.date || '2026-10-11';
    if (nurseEl) nurseEl.innerText = apt.nurseName || 'Điều dưỡng phụ trách';
    if (reasonEl) reasonEl.innerText = apt.nurseCancelReason || 'Điều dưỡng bận ca đột xuất / có việc khẩn cấp.';
    if (noteEl) noteEl.value = '';

    openModal('verifyCancelModal');
}

// 4. Staff bấm Xác Nhận: Đồng ý hủy hoặc Từ chối hủy
function confirmStaffCancelAction(action) {
    const id = document.getElementById('verifyCancelAptId').value;
    const noteEl = document.getElementById('verifyCancelStaffNote');
    const staffNote = noteEl ? noteEl.value.trim() : '';

    if (!staffNote) {
        alert('Vui lòng nhập ghi chú của Staff trước khi xác nhận!');
        if (noteEl) noteEl.focus();
        return;
    }

    const apt = STAFF_APPOINTMENTS_DATA.find(a => String(a.id) === String(id));
    if (!apt) return;

    apt.staffCancelNote = staffNote;

    if (action === 'approve') {
        // Đồng ý hủy ca
        apt.status = 'cancelled';

        // Đồng bộ thông báo sang mảng khách hàng để Khách mở "HỒ SƠ ĐẶT CA" thấy ngay
        let clientHistory = JSON.parse(localStorage.getItem('bbcare_client_appointments') || '[]');
        let clientApt = clientHistory.find(c => String(c.id) === String(id) || c.code === apt.code);
        if (clientApt) {
            clientApt.status = 'cancelled';
            clientApt.nurseCancelReason = apt.nurseCancelReason;
            clientApt.staffCancelNote = staffNote;
        } else {
            clientHistory.unshift({
                id: apt.id,
                code: apt.code,
                service: apt.service,
                patient: apt.patient,
                phone: apt.phone,
                nurse: apt.nurseName,
                date: apt.date,
                slot: apt.slot,
                status: 'cancelled',
                nurseCancelReason: apt.nurseCancelReason,
                staffCancelNote: staffNote
            });
        }
        localStorage.setItem('bbcare_client_appointments', JSON.stringify(clientHistory));

        if (typeof showToast === 'function') {
            showToast(`Đã DUYỆT HỦY ca khám ${apt.code}. Hệ thống đã gửi thông báo đến Khách hàng để đặt lại ca!`, 'success');
        }
    } else {
        // Bác bỏ yêu cầu hủy, y tá tiếp tục ca trực
        apt.status = 'busy';
        if (typeof showToast === 'function') {
            showToast(`Đã BÁC BỎ yêu cầu hủy. Điều dưỡng tiếp tục phụ trách ca ${apt.code}.`, 'info');
        }
    }

    // Lưu lại dữ liệu Staff và vẽ lại bảng
    localStorage.setItem('bbcare_staff_appointments', JSON.stringify(STAFF_APPOINTMENTS_DATA));
    closeModal('verifyCancelModal');
    renderAppointmentsTable();
}




// Đồng bộ theo thời gian thực mỗi 2.5s và khi có đơn mới
setInterval(function() {
    if (typeof syncStaffAppointmentsFromBackend === 'function') {
        syncStaffAppointmentsFromBackend();
    }
}, 2500);

window.addEventListener('storage', function(e) {
    if (e.key === 'bbcare_live_nurse_request' || e.key === 'bbcare_new_booking_timestamp') {
        if (typeof syncStaffAppointmentsFromBackend === 'function') {
            syncStaffAppointmentsFromBackend();
        }
    }
});


// =========================================================
// TÍNH NĂNG XỬ LÝ HOÀN TIỀN 70% CHO NHÂN VIÊN VẬN HÀNH
// =========================================================
let currentStaffRefundingCode = null;

window.openStaffRefundModal = function(codeOrId) {
    if (!codeOrId) return;
    
    // Tìm trong STAFF_APPOINTMENTS_DATA hoặc localStorage bbcare_appointments_db
    let apt = STAFF_APPOINTMENTS_DATA.find(x => x.code === codeOrId || String(x.id) === String(codeOrId) || x.rawId == codeOrId);
    if (!apt) {
        try {
            const raw = localStorage.getItem('bbcare_appointments_db');
            if (raw) {
                const list = JSON.parse(raw);
                apt = list.find(x => x.code === codeOrId || String(x.id) === String(codeOrId));
            }
        } catch(e) {}
    }

    if (!apt) {
        alert('Không tìm thấy thông tin ca hẹn: ' + codeOrId);
        return;
    }

    currentStaffRefundingCode = apt.code || codeOrId;
    const cleanCode = currentStaffRefundingCode.startsWith('#') ? currentStaffRefundingCode : '#' + currentStaffRefundingCode;

    const elCode = document.getElementById('staffRefundModalCode'); if (elCode) elCode.innerText = cleanCode;
    const elAmount = document.getElementById('staffRefundAmountVal'); 
    if (elAmount) elAmount.innerText = Number(apt.refundAmount || 0).toLocaleString() + ' VNĐ';
    
    let patientName = apt.patient || apt.patientName || 'Bệnh nhân';
    if (patientName.includes('B?') || patientName.includes('NH?N')) patientName = 'Bệnh nhân';
    const elPatient = document.getElementById('staffRefundPatient'); if (elPatient) elPatient.innerText = patientName;
    
    const elPhone = document.getElementById('staffRefundPhone'); if (elPhone) elPhone.innerText = apt.phone || apt.nursePhone || '0908 786 168';
    const elService = document.getElementById('staffRefundService'); if (elService) elService.innerText = apt.service || apt.serviceName || 'Dịch vụ y tế';
    
    let reasonText = apt.cancelReason || 'Khách hàng yêu cầu hủy ca';
    if (reasonText.includes('?')) {
        reasonText = reasonText.replace(/thay \?\?i/g, 'thay đổi')
                               .replace(/\?\?t xu\?t/g, 'đột xuất')
                               .replace(/k\? ho\?ch/g, 'kế hoạch');
    }
    const elReason = document.getElementById('staffRefundReason'); if (elReason) elReason.innerText = reasonText;

    // Hiển thị Ngân hàng hoặc Mã VietQR
    const bankBox = document.getElementById('staffRefundBankDetails');
    const qrBox = document.getElementById('staffRefundQrBox');
    const qrImg = document.getElementById('staffRefundQrImg');

    if (apt.refundQrImage) {
        if (bankBox) bankBox.style.display = 'none';
        if (qrBox) qrBox.style.display = 'block';
        if (qrImg) qrImg.src = apt.refundQrImage;
    } else {
        if (bankBox) bankBox.style.display = 'flex';
        if (qrBox) qrBox.style.display = 'none';

        let bName = apt.refundBankName || 'Chờ khách cung cấp';
        if (bName.includes('Ch?') || bName.includes('c?p')) bName = 'Chờ khách cung cấp';

        let bAcc = apt.refundAccountNumber || ('Liên hệ SĐT: ' + (apt.phone || apt.nursePhone || '0908 786 168'));
        if (bAcc.includes('Liên h?')) {
            bAcc = bAcc.replace('Liên h?', 'Liên hệ');
        }

        let bHolder = apt.refundAccountHolder || patientName || 'BỆNH NHÂN';
        if (bHolder.includes('B?') || bHolder.includes('NH?N') || bHolder === 'Khách hàng') {
            bHolder = 'BỆNH NHÂN';
        }

        const elBank = document.getElementById('staffRefundBankName'); if (elBank) elBank.innerText = bName;
        const elAcc = document.getElementById('staffRefundAccountNumber'); if (elAcc) elAcc.innerText = bAcc;
        const elHolder = document.getElementById('staffRefundAccountHolder'); if (elHolder) elHolder.innerText = bHolder;
    }

    const refInput = document.getElementById('staffRefundRefInput');
    if (refInput) refInput.value = '';

    const modal = document.getElementById('staffRefundModal');
    if (modal) modal.style.display = 'flex';
};

window.closeStaffRefundModal = function() {
    const modal = document.getElementById('staffRefundModal');
    if (modal) modal.style.display = 'none';
};

window.copyStaffRefundAccount = function() {
    const elAcc = document.getElementById('staffRefundAccountNumber');
    if (!elAcc) return;
    const accNum = elAcc.innerText.trim();
    if (navigator.clipboard) {
        navigator.clipboard.writeText(accNum).then(() => {
            showToast('Đã sao chép số tài khoản: ' + accNum);
        }).catch(() => {
            prompt('Sao chép số tài khoản:', accNum);
        });
    } else {
        prompt('Sao chép số tài khoản:', accNum);
    }
};

window.submitStaffRefund = async function() {
    if (!currentStaffRefundingCode) return;
    const refInput = document.getElementById('staffRefundRefInput');
    const note = refInput ? refInput.value.trim() : 'Kế toán đã hoàn tất chuyển khoản 70%';

    try {
        const res = await fetch('/api/appointments/confirm-refund', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                code: currentStaffRefundingCode,
                note: note || 'Kế toán đã hoàn tất chuyển khoản 70%'
            })
        });
        const data = await res.json();
        console.log('>> Kết quả confirm-refund API:', data);
    } catch(err) {
        console.warn('Lỗi gọi API /confirm-refund:', err);
    }

    // Cập nhật trạng thái trong bộ nhớ STAFF_APPOINTMENTS_DATA
    STAFF_APPOINTMENTS_DATA.forEach(a => {
        if (a.code === currentStaffRefundingCode || a.parentCode === currentStaffRefundingCode) {
            a.refundStatus = 'REFUNDED';
            a.refundNote = note;
        }
    });

    // Cập nhật vào localStorage
    try {
        const raw = localStorage.getItem('bbcare_appointments_db');
        if (raw) {
            const list = JSON.parse(raw);
            const cleanTarget = currentStaffRefundingCode.replace(/#/g, '').trim().toLowerCase();
            const item = list.find(x => x.code && x.code.replace(/#/g, '').trim().toLowerCase() === cleanTarget);
            if (item) {
                item.refundStatus = 'REFUNDED';
                item.refundNote = note;
                localStorage.setItem('bbcare_appointments_db', JSON.stringify(list));
            }
        }
    } catch(e) {}

    // Bắn event để tab khách hàng tự đồng bộ
    try {
        localStorage.setItem('bbcare_refund_completed_event', JSON.stringify({
            code: currentStaffRefundingCode,
            note: note,
            time: Date.now()
        }));
    } catch(e) {}

    closeStaffRefundModal();
    renderAppointmentsTable();
    showToast('Xác nhận hoàn tiền 70% cho ca [' + currentStaffRefundingCode + '] thành công!');
};

// =========================================================
// REAL-TIME SYNC: LẮNG NGHE SỰ KIỆN HỦY CA & YÊU CẦU HOÀN TIỀN TỪ USER
// =========================================================
window.addEventListener('storage', function(e) {
    if (e.key === 'bbcare_appointment_cancelled_event' && e.newValue) {
        try {
            const data = JSON.parse(e.newValue);
            showToast('🔔 Khách hàng vừa hủy ca [' + (data.code || '') + ']. Có thông tin nhận hoàn tiền 70%!');
            if (typeof syncStaffAppointmentsFromBackend === 'function') {
                syncStaffAppointmentsFromBackend();
            } else if (typeof renderAppointmentsTable === 'function') {
                renderAppointmentsTable();
            }
        } catch(_) {}
    }
});


/* ==========================================================================
   MA TRẬN LỊCH Y TÁ SẴN SÀNG (STAFF NURSE ROSTER - BI-DIRECTIONAL REAL-TIME)
   ========================================================================== */

let staffRosterWeekOffset = 0;
let staffRosterBusyData = [];
let staffRosterAppointments = [];
let staffRosterNurses = [];

function initStaffNurseTab() {
    const rosterView = document.getElementById('staffNurseRosterViewContainer');
    const isRosterVisible = rosterView && rosterView.style.display !== 'none';
    if (isRosterVisible || !document.getElementById('staffNurseListViewContainer')) {
        switchStaffNurseSubtab('roster');
    } else {
        switchStaffNurseSubtab('list');
    }
}
window.initStaffNurseTab = initStaffNurseTab;

function switchStaffNurseSubtab(tab) {
    const btnRoster = document.getElementById('btnStaffNurseSubtabRoster');
    const btnList = document.getElementById('btnStaffNurseSubtabList');
    const rosterView = document.getElementById('staffNurseRosterViewContainer');
    const listView = document.getElementById('staffNurseListViewContainer');
    const navBar = document.getElementById('staffRosterWeekNav');

    if (tab === 'roster') {
        if (btnRoster) {
            btnRoster.style.background = '#0284c7';
            btnRoster.style.color = '#fff';
            btnRoster.style.boxShadow = '0 2px 6px rgba(2,132,199,0.25)';
        }
        if (btnList) {
            btnList.style.background = 'transparent';
            btnList.style.color = '#475569';
            btnList.style.boxShadow = 'none';
        }
        if (rosterView) rosterView.style.display = 'block';
        if (listView) listView.style.display = 'none';
        if (navBar) navBar.style.display = 'flex';
        loadAndRenderStaffNurseRoster();
    } else {
        if (btnRoster) {
            btnRoster.style.background = 'transparent';
            btnRoster.style.color = '#475569';
            btnRoster.style.boxShadow = 'none';
        }
        if (btnList) {
            btnList.style.background = '#0284c7';
            btnList.style.color = '#fff';
            btnList.style.boxShadow = '0 2px 6px rgba(2,132,199,0.25)';
        }
        if (rosterView) rosterView.style.display = 'none';
        if (listView) listView.style.display = 'block';
        if (navBar) navBar.style.display = 'none';
        if (typeof renderStaffNurseTable === 'function') {
            renderStaffNurseTable();
        }
    }
}
window.switchStaffNurseSubtab = switchStaffNurseSubtab;

function navigateStaffRosterWeek(delta) {
    staffRosterWeekOffset += delta;
    loadAndRenderStaffNurseRoster();
}
window.navigateStaffRosterWeek = navigateStaffRosterWeek;

function resetStaffRosterToThisWeek() {
    staffRosterWeekOffset = 0;
    loadAndRenderStaffNurseRoster();
}
window.resetStaffRosterToThisWeek = resetStaffRosterToThisWeek;

function getStaffRosterWeekDays() {
    const today = new Date();
    // Chuyển về đầu tuần (Thứ 2)
    const dayOfWeek = today.getDay(); // 0 = CN, 1 = T2, ..., 6 = T7
    const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
    const monday = new Date(today);
    monday.setDate(today.getDate() + diffToMonday + (staffRosterWeekOffset * 7));
    monday.setHours(0, 0, 0, 0);

    const dayNames = ['Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7', 'Chủ Nhật'];
    const dows = [2, 3, 4, 5, 6, 7, 8];

    const weekDays = [];
    for (let i = 0; i < 7; i++) {
        const d = new Date(monday);
        d.setDate(monday.getDate() + i);
        const yyyy = d.getFullYear();
        const mm = String(d.getMonth() + 1).padStart(2, '0');
        const dd = String(d.getDate()).padStart(2, '0');
        const dateStr = `${yyyy}-${mm}-${dd}`;
        const isToday = (d.toDateString() === today.toDateString());
        weekDays.push({
            name: dayNames[i],
            dow: dows[i],
            date: d,
            dateStr: dateStr,
            displayDate: `${dd}/${mm}`,
            isToday: isToday
        });
    }
    return weekDays;
}

async function loadAndRenderStaffNurseRoster() {
    const weekDays = getStaffRosterWeekDays();
    const rangeText = document.getElementById('staffRosterWeekRangeText');
    if (rangeText) {
        rangeText.textContent = `Tuần: ${weekDays[0].displayDate} – ${weekDays[6].displayDate}/${weekDays[6].date.getFullYear()}`;
    }

    // 1. Fetch dữ liệu từ API
    try {
        const [resBusy, resAppts, resNurses] = await Promise.all([
            fetch('/api/nurses/busy-schedules'),
            fetch('/api/appointments'),
            fetch('/api/nurses')
        ]);
        if (resBusy.ok) staffRosterBusyData = await resBusy.json() || [];
        if (resAppts.ok) staffRosterAppointments = await resAppts.json() || [];
        if (resNurses.ok) {
            const apiNurses = await resNurses.json() || [];
            // Đồng bộ avatar & chi tiết từ STAFF_NURSES_LIST nếu có
            staffRosterNurses = apiNurses.map(an => {
                const local = STAFF_NURSES_LIST.find(sn => sn.id === an.id || sn.key === an.id || sn.code === an.code);
                return {
                    id: an.id,
                    code: an.code || (local ? local.code : ''),
                    name: an.fullName || (local ? local.name : an.id),
                    avatar: an.avatar || (local ? local.avatar : 'https://images.unsplash.com/photo-1594824813576-905ffeb52317?auto=format&fit=crop&q=80&w=300'),
                    district: an.district || (local ? local.district : ''),
                    phone: an.phone || (local ? local.phone : '')
                };
            });
        }
    } catch (e) {
        console.warn('Lỗi tải dữ liệu Staff Roster:', e);
    }

    if (!staffRosterNurses || staffRosterNurses.length === 0) {
        staffRosterNurses = STAFF_NURSES_LIST.map(sn => ({
            id: sn.id || sn.key,
            code: sn.code,
            name: sn.name,
            avatar: sn.avatar,
            district: sn.district,
            phone: sn.phone
        }));
    }

    renderStaffRosterHeader(weekDays);
    renderStaffRosterBody(weekDays);
}
window.loadAndRenderStaffNurseRoster = loadAndRenderStaffNurseRoster;

function renderStaffRosterHeader(weekDays) {
    const headRow = document.getElementById('staffRosterHeadRow');
    if (!headRow) return;

    let html = `
        <th class="col-shift" style="width: 110px; background: #f8fafc; font-weight: 800; font-size: 13px; color: #334155; text-align: center; border-bottom: 2px solid #e2e8f0;">
            <i class="fa-solid fa-clock" style="color: #0284c7; margin-right: 4px;"></i>Ca Trực
        </th>
    `;

    weekDays.forEach(w => {
        const bg = w.isToday ? '#eff6ff' : '#f8fafc';
        const color = w.isToday ? '#0284c7' : '#1e293b';
        const todayBadge = w.isToday ? '<span style="background: #0284c7; color: #fff; font-size: 9.5px; padding: 1px 6px; border-radius: 6px; margin-left: 4px; vertical-align: middle;">Hôm nay</span>' : '';
        html += `
            <th class="col-day" style="background: ${bg}; color: ${color}; font-weight: 800; font-size: 13px; text-align: center; border-bottom: 2px solid ${w.isToday ? '#38bdf8' : '#e2e8f0'};">
                <div>${w.name} ${todayBadge}</div>
                <div style="font-size: 11.5px; font-weight: 600; color: ${w.isToday ? '#0284c7' : '#64748b'}; margin-top: 2px;">${w.displayDate}</div>
            </th>
        `;
    });

    headRow.innerHTML = html;
}

function renderStaffRosterBody(weekDays) {
    const tbody = document.getElementById('staffRosterBody');
    if (!tbody) return;

    const shifts = [
        { code: 'MORNING', label: '🌅 Sáng', time: '07:00 – 12:00' },
        { code: 'AFTERNOON', label: '🌤️ Chiều', time: '12:30 – 18:00' },
        { code: 'EVENING', label: '🌆 Tối', time: '18:00 – 23:00' },
        { code: 'NIGHT', label: '🌙 Khuya', time: '00:00 – 05:00' }
    ];

    let html = '';
    shifts.forEach((sh, sIdx) => {
        const rowBg = sIdx % 2 === 0 ? '#ffffff' : '#fbfcfd';
        html += `<tr style="background: ${rowBg}; border-bottom: 1px solid #f1f5f9;">`;
        html += `
            <td class="col-shift" style="width: 110px; font-weight: 700; font-size: 12px; color: #1e293b; background: #f8fafc; border-right: 1.5px solid #e2e8f0; text-align: center; vertical-align: middle;">
                <div style="font-size: 13px; color: #0f172a; font-weight: 800;">${sh.label}</div>
                <div style="font-size: 10px; color: #64748b; margin-top: 2px;">${sh.time}</div>
            </td>
        `;

        weekDays.forEach(w => {
            const cellBg = w.isToday ? '#f0f9ff' : 'transparent';
            const availableNurses = getAvailableNursesForSlot(w.dow, sh.code, w.dateStr);
            const availCount = availableNurses.length;
            const topAvatars = availableNurses.slice(0, 3);
            const remaining = availCount - topAvatars.length;

            let miniAvatarsHtml = '';
            if (availCount > 0) {
                miniAvatarsHtml = `
                    <div style="display: flex; align-items: center; justify-content: center; margin-top: 3px;">
                        <div style="display: inline-flex; align-items: center; margin-left: 5px;">
                            ${topAvatars.map(n => `
                                <img src="${n.avatar}" alt="${n.name}" style="width: 20px; height: 20px; border-radius: 50%; object-fit: cover; border: 1.5px solid #fff; margin-left: -5px; box-shadow: 0 1px 2px rgba(0,0,0,0.12);" onerror="this.src='https://images.unsplash.com/photo-1594824813576-905ffeb52317?auto=format&fit=crop&q=80&w=300'">
                            `).join('')}
                            ${remaining > 0 ? `<span style="background: #e2e8f0; color: #334155; font-size: 8.5px; font-weight: 800; padding: 1px 4px; border-radius: 8px; margin-left: 2px;">+${remaining}</span>` : ''}
                        </div>
                    </div>
                `;
            }

            html += `
                <td class="col-day" style="background: ${cellBg}; vertical-align: middle; padding: 6px 4px; text-align: center;">
                    <div class="staff-roster-slot-card" onclick="openStaffSlotDetailPopup(${w.dow}, '${sh.code}', '${sh.label}', '${w.name}', '${w.dateStr}')"
                         style="background: ${availCount > 0 ? '#f0fdf4' : '#fafafa'}; border: 1px solid ${availCount > 0 ? '#86efac' : '#cbd5e1'}; border-radius: 9px; padding: 7px 4px; cursor: pointer; transition: all 0.18s ease; text-align: center; box-shadow: 0 1px 3px rgba(0,0,0,0.03);"
                         onmouseover="this.style.transform='translateY(-1px)'; this.style.borderColor='#0284c7'; this.style.boxShadow='0 3px 8px rgba(2,132,199,0.15)';"
                         onmouseout="this.style.transform='none'; this.style.borderColor='${availCount > 0 ? '#86efac' : '#cbd5e1'}'; this.style.boxShadow='0 1px 3px rgba(0,0,0,0.03)';"
                         title="Nhấn để mở popup xem danh sách & điều phối Y tá ca ${sh.label} - ${w.name}">
                        
                        <div style="font-size: 11px; font-weight: 800; color: ${availCount > 0 ? '#15803d' : '#94a3b8'}; display: inline-flex; align-items: center; gap: 4px;">
                            <i class="fa-solid ${availCount > 0 ? 'fa-circle-check' : 'fa-circle-xmark'}" style="font-size: 9.5px;"></i>
                            <span>${availCount > 0 ? `<strong>${availCount}</strong> Sẵn sàng` : 'Chưa có y tá'}</span>
                        </div>
                        
                        ${miniAvatarsHtml}
                        
                        <div style="font-size: 8.5px; font-weight: 700; color: #0284c7; margin-top: 3px; display: flex; align-items: center; justify-content: center; gap: 2px;">
                            <span>Xem & Gán</span> <i class="fa-solid fa-arrow-right" style="font-size: 7px;"></i>
                        </div>
                    </div>
                </td>
            `;
        });

        html += `</tr>`;
    });

    tbody.innerHTML = html;
}

function getAvailableNursesForSlot(dow, shiftCode, dateStr) {
    return staffRosterNurses.filter(n => {
        const isBusy = checkNurseBusyInSlot(n.id, dow, shiftCode, dateStr);
        return !isBusy;
    });
}

function checkNurseBusyInSlot(nurseId, dow, shiftCode, dateStr) {
    // 1. Kiểm tra lịch bận cố định tuần (nurse_busy_schedules)
    const busyMatch = staffRosterBusyData.find(b => {
        if (b.nurseId !== nurseId) return false;
        if (Number(b.dayOfWeek) !== Number(dow)) return false;

        if (b.busyType === 'ALL_SHIFT') {
            return (b.shiftSlot || '').toUpperCase() === shiftCode.toUpperCase();
        }
        if (b.busyType === 'ALL_DAY') {
            return true;
        }
        if (b.busyType === 'TIME_RANGE') {
            if (b.shiftSlot && b.shiftSlot.toUpperCase() === shiftCode.toUpperCase()) return true;
            const slotHours = {
                'MORNING': [7, 12],
                'AFTERNOON': [12.5, 18],
                'EVENING': [18, 23],
                'NIGHT': [0, 5]
            };
            const range = slotHours[shiftCode];
            if (range && b.startTime && b.endTime) {
                const parseH = (t) => {
                    const p = t.split(':');
                    return parseFloat(p[0]) + (parseFloat(p[1] || 0) / 60);
                };
                const st = parseH(b.startTime);
                const et = parseH(b.endTime);
                if (st < range[1] && et > range[0]) return true;
            }
        }
        return false;
    });

    if (busyMatch) return true;

    // 2. Kiểm tra có ca khám đã xác nhận trong appointments ngày hôm đó không
    if (dateStr && staffRosterAppointments && staffRosterAppointments.length > 0) {
        const apptConflict = staffRosterAppointments.find(a => {
            const aNurse = a.nurseId || a.assignedNurseKey;
            if (aNurse !== nurseId) return false;
            if (a.date !== dateStr) return false;
            if (a.status === 'cancelled' || a.status === 'completed') return false;

            const aSlot = (a.timeSlot || a.shiftSlot || '').toUpperCase();
            if (aSlot.includes(shiftCode) || (shiftCode === 'MORNING' && aSlot.includes('SÁNG')) ||
                (shiftCode === 'AFTERNOON' && aSlot.includes('CHIỀU')) ||
                (shiftCode === 'EVENING' && aSlot.includes('TỐI'))) {
                return true;
            }
            return false;
        });
        if (apptConflict) return true;
    }

    return false;
}

// ==========================================================================
// POPUP CHI TIẾT & ĐIỀU PHỐI DANH SÁCH Y TÁ (SẴN SÀNG & BẬN)
// ==========================================================================

let currentAssignSlotInfo = null;

function openStaffSlotDetailPopup(dow, shiftCode, shiftLabel, dayName, dateStr) {
    currentAssignSlotInfo = { dow, shiftCode, shiftLabel, dayName, dateStr };
    const modalTitle = document.getElementById('staffAssignModalTitle');
    const modalSub = document.getElementById('staffAssignModalSub');
    if (modalTitle) {
        modalTitle.innerHTML = `<i class="fa-solid fa-calendar-check" style="color: var(--primary, #0284c7); margin-right: 6px;"></i>Điều Phối Y Tá: <strong>${shiftLabel}</strong> – <strong>${dayName}</strong> (${dateStr})`;
    }
    if (modalSub) {
        modalSub.textContent = `Xem danh sách y tá sẵn sàng & hỗ trợ gán ca trực theo yêu cầu hỗ trợ`;
    }

    renderStaffSlotDetailPopupContent();
    openModal('modalStaffAssignNurseToSlot');
}
window.openStaffSlotDetailPopup = openStaffSlotDetailPopup;
window.openStaffAssignNurseModal = openStaffSlotDetailPopup;

function renderStaffSlotDetailPopupContent() {
    if (!currentAssignSlotInfo) return;
    const { dow, shiftCode, shiftLabel, dayName, dateStr } = currentAssignSlotInfo;
    const container = document.getElementById('staffAssignNurseListOptions');
    if (!container) return;

    const availableNurses = getAvailableNursesForSlot(dow, shiftCode, dateStr);
    const availableIds = new Set(availableNurses.map(n => n.id));
    const busyNurses = staffRosterNurses.filter(n => !availableIds.has(n.id));

    let html = '';

    // PHẦN 1: ĐIỀU DƯỠNG ĐANG SẴN SÀNG
    html += `
        <div style="background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 12px; padding: 12px 14px; margin-bottom: 12px;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
                <span style="font-size: 13px; font-weight: 800; color: #15803d; display: flex; align-items: center; gap: 6px;">
                    <i class="fa-solid fa-circle-check"></i> ĐANG SẴN SÀNG TRỰC (${availableNurses.length})
                </span>
                <span style="font-size: 11px; color: #166534; font-weight: 600;">Có thể tiếp nhận thêm ca</span>
            </div>
            ${availableNurses.length === 0 ? 
                `<div style="font-size: 12px; color: #64748b; font-style: italic; padding: 6px 0;">Không có điều dưỡng nào đang rảnh trong ca này.</div>` :
                `<div style="display: flex; flex-direction: column; gap: 8px;">
                    ${availableNurses.map(n => `
                        <div style="display: flex; align-items: center; justify-content: space-between; background: #fff; padding: 8px 12px; border-radius: 9px; border: 1px solid #dcfce7; box-shadow: 0 1px 3px rgba(0,0,0,0.03);">
                            <div style="display: flex; align-items: center; gap: 9px;">
                                <img src="${n.avatar}" style="width: 34px; height: 34px; border-radius: 50%; object-fit: cover; border: 1.5px solid #22c55e;" onerror="this.src='https://images.unsplash.com/photo-1594824813576-905ffeb52317?auto=format&fit=crop&q=80&w=300'">
                                <div>
                                    <div style="font-size: 13px; font-weight: 800; color: #0f172a;">${n.name}</div>
                                    <div style="font-size: 11px; color: #64748b;">
                                        <span style="color: #0284c7; font-weight: 700;">${n.code || ''}</span> • 📍 ${n.district || 'Đà Nẵng'} • 📞 ${n.phone || ''}
                                    </div>
                                </div>
                            </div>
                            <div>
                                <button type="button" onclick="staffRemoveNurseFromSlot('${n.id}', ${dow}, '${shiftCode}', '${n.name}')"
                                        style="background: #fff; color: #ef4444; border: 1px solid #fca5a5; padding: 5px 10px; border-radius: 7px; font-size: 11px; font-weight: 700; cursor: pointer; display: inline-flex; align-items: center; gap: 4px; transition: all 0.15s;"
                                        onmouseover="this.style.background='#fee2e2';"
                                        onmouseout="this.style.background='#fff';"
                                        title="Chuyển sang BẬN (nếu y tá nhờ báo bận)">
                                    <i class="fa-solid fa-user-minus"></i> Gỡ (Báo bận)
                                </button>
                            </div>
                        </div>
                    `).join('')}
                </div>`
            }
        </div>
    `;

    // PHẦN 2: ĐIỀU DƯỠNG ĐANG BẬN / NGHỈ (CÓ THỂ GÁN VÀO SẴN SÀNG)
    html += `
        <div style="background: #fff7ed; border: 1px solid #fed7aa; border-radius: 12px; padding: 12px 14px;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
                <span style="font-size: 13px; font-weight: 800; color: #c2410c; display: flex; align-items: center; gap: 6px;">
                    <i class="fa-solid fa-clock-rotate-left"></i> ĐANG BẬN / NGHỈ (${busyNurses.length})
                </span>
                <span style="font-size: 11px; color: #9a3412; font-weight: 600;">Staff có thể gán giúp vào Sẵn sàng</span>
            </div>
            ${busyNurses.length === 0 ? 
                `<div style="font-size: 12px; color: #64748b; font-style: italic; padding: 6px 0;">Tất cả điều dưỡng đều đang sẵn sàng!</div>` :
                `<div style="display: flex; flex-direction: column; gap: 8px;">
                    ${busyNurses.map(n => `
                        <div style="display: flex; align-items: center; justify-content: space-between; background: #fff; padding: 8px 12px; border-radius: 9px; border: 1px solid #ffedd5; box-shadow: 0 1px 3px rgba(0,0,0,0.03);">
                            <div style="display: flex; align-items: center; gap: 9px;">
                                <img src="${n.avatar}" style="width: 34px; height: 34px; border-radius: 50%; object-fit: cover; border: 1.5px solid #cbd5e1;" onerror="this.src='https://images.unsplash.com/photo-1594824813576-905ffeb52317?auto=format&fit=crop&q=80&w=300'">
                                <div>
                                    <div style="font-size: 13px; font-weight: 800; color: #334155;">${n.name}</div>
                                    <div style="font-size: 11px; color: #64748b;">
                                        <span style="color: #64748b; font-weight: 600;">${n.code || ''}</span> • 📍 ${n.district || 'Đà Nẵng'}
                                    </div>
                                </div>
                            </div>
                            <div>
                                <button type="button" onclick="staffAssignNurseToSlot('${n.id}', ${dow}, '${shiftCode}', '${n.name}')"
                                        style="background: #0284c7; color: #fff; border: none; padding: 5px 12px; border-radius: 7px; font-size: 11px; font-weight: 700; cursor: pointer; display: inline-flex; align-items: center; gap: 4px; box-shadow: 0 2px 5px rgba(2,132,199,0.25); transition: all 0.15s;"
                                        onmouseover="this.style.background='#0369a1';"
                                        onmouseout="this.style.background='#0284c7';"
                                        title="Gán y tá này vào trạng thái Sẵn sàng">
                                    <i class="fa-solid fa-user-plus"></i> Gán vào Sẵn sàng
                                </button>
                            </div>
                        </div>
                    `).join('')}
                </div>`
            }
        </div>
    `;

    container.innerHTML = html;
}

async function staffAssignNurseToSlot(nurseId, dow, shiftCode, nurseName) {
    try {
        const busyRecords = staffRosterBusyData.filter(b => {
            return b.nurseId === nurseId && Number(b.dayOfWeek) === Number(dow);
        });

        for (const b of busyRecords) {
            await fetch('/api/nurses/busy-schedules/' + b.id, { method: 'DELETE' });
        }

        if (typeof showToast === 'function') {
            showToast(`Đã gán ${nurseName} vào trạng thái SẴN SÀNG ca trực!`, 'success');
        }

        // BẮN SỰ KIỆN ĐỒNG BỘ 2 CHIỀU CHO CỔNG NURSE
        try { localStorage.setItem('bbcare_busy_sync_event', Date.now().toString()); } catch(e){}

        // Tải lại dữ liệu bận và cập nhật popup + bảng roster
        const resBusy = await fetch('/api/nurses/busy-schedules');
        if (resBusy.ok) staffRosterBusyData = await resBusy.json() || [];

        renderStaffSlotDetailPopupContent();
        renderStaffRosterBody(getStaffRosterWeekDays());
    } catch (e) {
        console.error('Lỗi khi staff gán y tá vào slot:', e);
        if (typeof showToast === 'function') showToast('Có lỗi khi gán y tá!', 'error');
    }
}
window.staffAssignNurseToSlot = staffAssignNurseToSlot;

async function staffRemoveNurseFromSlot(nurseId, dow, shiftCode, nurseName) {
    if (!confirm(`Bạn có chắc muốn GỠ ${nurseName} khỏi ô sẵn sàng (đánh dấu BẬN theo yêu cầu hỗ trợ)?`)) {
        return;
    }

    try {
        const payload = {
            nurseId,
            dayOfWeek: dow,
            busyType: 'ALL_SHIFT',
            shiftSlot: shiftCode,
            note: 'Staff cập nhật bận theo yêu cầu của Điều dưỡng'
        };

        const res = await fetch('/api/nurses/busy-schedules', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        if (res.ok) {
            if (typeof showToast === 'function') {
                showToast(`Đã chuyển ${nurseName} sang trạng thái BẬN cho buổi này!`, 'info');
            }

            // BẮN SỰ KIỆN ĐỒNG BỘ 2 CHIỀU CHO CỔNG NURSE
            try { localStorage.setItem('bbcare_busy_sync_event', Date.now().toString()); } catch(e){}

            // Tải lại dữ liệu bận và cập nhật popup + bảng roster
            const resBusy = await fetch('/api/nurses/busy-schedules');
            if (resBusy.ok) staffRosterBusyData = await resBusy.json() || [];

            renderStaffSlotDetailPopupContent();
            renderStaffRosterBody(getStaffRosterWeekDays());
        }
    } catch (e) {
        console.error('Lỗi khi staff gỡ y tá khỏi slot:', e);
    }
}
window.staffRemoveNurseFromSlot = staffRemoveNurseFromSlot;

// LẮNG NGHE ĐỒNG BỘ 2 CHIỀU VỚI CỔNG NURSE QUA STORAGE EVENT
window.addEventListener('storage', (e) => {
    if (e.key === 'bbcare_busy_sync_event') {
        console.log('[Staff Sync] Nhận tín hiệu cập nhật từ Nurse, tải lại bảng lịch sẵn sàng...');
        if (typeof loadAndRenderStaffNurseRoster === 'function') {
            loadAndRenderStaffNurseRoster();
        }
    }
});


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
    } catch(e) {
      return imgUrlMatch[1];
    }
  }

  // 3. Google URL redirect (chứa param url)
  const redirectUrlMatch = url.match(/[?&]url=([^&]+)/);
  if (redirectUrlMatch && redirectUrlMatch[1] && (redirectUrlMatch[1].startsWith('http') || redirectUrlMatch[1].includes('%3A%2F%2F'))) {
    try {
      const dec = decodeURIComponent(redirectUrlMatch[1]);
      if (dec.startsWith('http')) return dec;
    } catch(e) {}
  }

  return url;
}
if (typeof window !== 'undefined') {
  window.normalizeProductImageUrl = normalizeProductImageUrl;
}
