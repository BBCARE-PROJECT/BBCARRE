const NURSE_AVATAR_MAP = {
  hong: {
    local: '/images/nurses/nurse_hong.jpg',
    remote: 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&q=80&w=300'
  },
  minh: {
    local: '/images/nurses/nurse_minh.jpg',
    remote: 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&q=80&w=300'
  },
  mai: {
    local: '/images/nurses/nurse_mai.jpg',
    remote: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&q=80&w=300'
  },
  lan: {
    local: '/images/nurses/nurse_lan.jpg',
    remote: 'https://plus.unsplash.com/premium_photo-1661436275595-e6a8a3943f7a?auto=format&fit=crop&q=80&w=300'
  },
  quan: {
    local: '/images/nurses/nurse_quan.jpg',
    remote: 'https://images.unsplash.com/photo-1537368910025-700350fe46c7?auto=format&fit=crop&q=80&w=300'
  },
  ha: {
    local: '/images/nurses/nurse_ha.jpg',
    remote: 'https://images.unsplash.com/photo-1582750433449-648ed127bb54?auto=format&fit=crop&q=80&w=300'
  },
  thao: {
    local: '/images/nurses/nurse_thao.jpg',
    remote: 'https://images.unsplash.com/photo-1551836022-d5d88e9218df?auto=format&fit=crop&q=80&w=300'
  },
  bao: {
    local: '/images/nurses/nurse_bao.jpg',
    remote: 'https://images.unsplash.com/photo-1579684385127-1ef15d508118?auto=format&fit=crop&q=80&w=300'
  }
};

function handleNurseAvatarError(imgEl, nurseId) {
  if (!imgEl) return;
  const stage = parseInt(imgEl.getAttribute('data-err-stage') || '0', 10);
  const cleanId = String(nurseId || 'hong').toLowerCase();
  if (stage === 0) {
    imgEl.setAttribute('data-err-stage', '1');
    imgEl.src = '/images/nurses/nurse_' + cleanId + '.jpg';
    return;
  }
  imgEl.setAttribute('data-err-stage', '2');
  imgEl.onerror = null;
  imgEl.src = "data:image/svg+xml;charset=utf-8,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Ccircle cx='32' cy='32' r='32' fill='%23e0f2fe'/%3E%3Cpath d='M32 14a12 12 0 100 24 12 12 0 000-24zm0 28c-13.3 0-24 8.7-24 18v2h48v-2c0-9.3-10.7-18-24-18z' fill='%230284c7'/%3E%3Ccircle cx='46' cy='46' r='9' fill='%2322c55e'/%3E%3Cpath d='M46 41v10M41 46h10' stroke='%23fff' stroke-width='2.5' stroke-linecap='round'/%3E%3C/svg%3E";
}
if (typeof window !== 'undefined') {
  window.NURSE_AVATAR_MAP = NURSE_AVATAR_MAP;
  window.handleNurseAvatarError = handleNurseAvatarError;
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

function calcCost() {
  return typeof calculateBookingPrice === 'function' ? calculateBookingPrice() : { finalTotal: (typeof B !== 'undefined' && B.totalAmount) ? B.totalAmount : 300000 };
}
function isFreshNurseConfirmation(resp) {
  if (!resp) return false;
  if (resp.scheduleConfirmed !== true && resp.status !== 'confirmed' && resp.status !== 'ACCEPTED') return false;
  
  if (typeof B !== 'undefined') {
    const currentId = B.appointmentId ? String(B.appointmentId) : '';
    const rId = resp.appointmentId ? String(resp.appointmentId) : (resp.id ? String(resp.id) : '');
    if (currentId && rId && currentId === rId) return true;

    const currentCode = (B.code || '').replace(/#/g, '').trim().toLowerCase();
    const rCode = (resp.code || resp.appointmentCode || '').replace(/#/g, '').trim().toLowerCase();
    if (currentCode && rCode && currentCode === rCode) return true;

    // Chỉ so sánh số điện thoại nếu ca này chưa có ID hoặc mã ca
    if (!currentId && !currentCode) {
      const cleanPhone = (typeof getStep4CustomerCleanPhone === 'function') ? getStep4CustomerCleanPhone() : String(B.phone || '').replace(/\D/g, '');
      const rPhone = String(resp.customerPhone || resp.patientPhone || '').replace(/\D/g, '');
      if (cleanPhone && rPhone && cleanPhone === rPhone) {
        const t = Number(resp.timestamp) || 0;
        return t > 0 && (Date.now() - t) < 180000;
      }
    }
  }

  return false;
}
if (typeof window !== 'undefined') {
  window.calcCost = calcCost;
  window.isFreshNurseConfirmation = isFreshNurseConfirmation;
}


// =========================================================================
// HÀM TÍNH TOÁN DANH SÁCH TẤT CẢ CÁC NGÀY TRỰC (ĐỒNG BỘ THEO TUẦN / THÁNG / LỊCH)
// =========================================================================
function getCalculatedBookingDates() {
  if (B.timeMode === 'week') {
    const selectedDays = (B.selectedDaysOfWeek && B.selectedDaysOfWeek.length > 0) ? [...B.selectedDaysOfWeek].sort() : [1, 3, 5];
    const weeksCount = Math.max(1, parseInt(B.weekDuration) || 1);
    const startDateStr = B.dateStr || (B.pickedDates && B.pickedDates[0]) || (typeof ymd === 'function' ? ymd(0) : new Date().toISOString().slice(0, 10));
    const startDate = new Date(startDateStr + 'T00:00:00');
    const dates = [];
    const totalDaysToScan = weeksCount * 7;
    for (let i = 0; i < totalDaysToScan; i++) {
      const d = new Date(startDate);
      d.setDate(d.getDate() + i);
      const dayOfWeek = d.getDay();
      if (selectedDays.includes(dayOfWeek)) {
        const y = d.getFullYear();
        const m = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        dates.push(`${y}-${m}-${day}`);
      }
    }
    return dates.length > 0 ? dates : [startDateStr];
  } else if (B.timeMode === 'month') {
    const numMonths = Math.min(3, Math.max(1, parseInt(B.monthDuration) || 1));
    const daysPerMonth = B.monthModeType === 'full30' ? 30 : (Number(B.customMonthDaysCount) || 20);
    const datesCount = numMonths * daysPerMonth;
    const startDateStr = B.dateStr || (B.pickedDates && B.pickedDates[0]) || (typeof ymd === 'function' ? ymd(0) : new Date().toISOString().slice(0, 10));
    const startDate = new Date(startDateStr + 'T00:00:00');
    const dates = [];
    for (let i = 0; i < datesCount; i++) {
      const d = new Date(startDate);
      d.setDate(d.getDate() + i);
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      dates.push(`${y}-${m}-${day}`);
    }
    return dates;
  }
  if (B.pickedDates && Array.isArray(B.pickedDates) && B.pickedDates.length > 0) {
    return [...B.pickedDates].sort();
  }
  if (!B.timeMode || B.timeMode === 'custom' || B.timeMode === 'day') {
    if (B.dateStr) {
      return [B.dateStr];
    }
    return []; // Khong mac dinh chon ngay nao neu chua click chon
  }
  return [B.dateStr || (typeof ymd === 'function' ? ymd(0) : new Date().toISOString().slice(0, 10))];
}

// =========================================================================
// CƠ CHẾ KIỂM TRA TRÙNG LỊCH HẸN CHUẨN XÁC (TIME OVERLAP CONFLICT CHECK)
// Quy tắc: Cùng ngày nhưng ca khác (khung giờ khác không giao nhau) -> HOÀN TOÀN ĐƯỢC PHÉP ĐẶT
// =========================================================================
function getExactShiftTimeText() {
  if (B.timingMode === "custom" && B.customStartTime && B.customEndTime) {
    return B.customStartTime + " – " + B.customEndTime;
  }
  if (B.shiftKey === "CA_24H") {
    return "24/24 Giờ";
  }
  if (typeof SHIFTS_DATA !== "undefined" && B.shiftKey && SHIFTS_DATA[B.shiftKey]) {
    const s = SHIFTS_DATA[B.shiftKey];
    return s.timeRange ? s.timeRange : s.name;
  }
  if (B.customStartTime && B.customEndTime) {
    return B.customStartTime + " – " + B.customEndTime;
  }
  return "07:00 – 12:00";
}
function getCurrentBookingShiftDuration() {
  return getExactShiftTimeText();
}

function parseSlotToMinutes(slot) {
  if (!slot) return { start: 0, end: 1440, is24h: false };
  const s = String(slot).trim().toLowerCase();
  
  if (s.includes('24 giờ') || s.includes('24/24') || s.includes('ca_24h') || s.includes('trọn gói')) {
    return { start: 0, end: 1440, is24h: true };
  }
  
  const timeMatches = s.match(/([0-9]{1,2}):([0-9]{2})/g);
  if (timeMatches && timeMatches.length >= 2) {
    const [h1, m1] = timeMatches[0].split(':').map(Number);
    const [h2, m2] = timeMatches[1].split(':').map(Number);
    let start = h1 * 60 + m1;
    let end = h2 * 60 + m2;
    if (end <= start) {
      end += 1440; // Ca đêm qua ngày
    }
    return { start, end, is24h: false };
  }
  
  if (s.includes('ca_ngay') || (s.includes('ngày') && !s.includes('đêm'))) {
    return { start: 7 * 60, end: 19 * 60, is24h: false }; // 07:00 - 19:00
  }
  if (s.includes('ca_dem') || s.includes('đêm')) {
    return { start: 19 * 60, end: (24 + 7) * 60, is24h: false }; // 19:00 - 07:00
  }
  if (s.includes('ca_2h_2')) {
    return { start: 9 * 60 + 30, end: 11 * 60 + 30, is24h: false }; // 09:30 - 11:30
  }
  if (s.includes('ca_2h_3')) {
    return { start: 13 * 60 + 30, end: 15 * 60 + 30, is24h: false }; // 13:30 - 15:30
  }
  if (s.includes('ca_2h_4')) {
    return { start: 15 * 60 + 30, end: 17 * 60 + 30, is24h: false }; // 15:30 - 17:30
  }
  if (s.includes('ca_2h')) {
    return { start: 7 * 60, end: 9 * 60, is24h: false }; // 07:00 - 09:00
  }
  if (s.includes('chiều') || s.includes('ca_5h_2')) {
    return { start: 13 * 60, end: 18 * 60, is24h: false }; // 13:00 - 18:00
  }
  if (s.includes('tối') || s.includes('ca_5h_3')) {
    return { start: 18 * 60, end: 23 * 60, is24h: false }; // 18:00 - 23:00
  }
  if (s.includes('sáng') || s.includes('ca_5h')) {
    return { start: 7 * 60, end: 12 * 60, is24h: false }; // 07:00 - 12:00
  }
  
  return { start: 8 * 60, end: 12 * 60, is24h: false };
}

function isTimeSlotConflict(slot1, slot2) {
  const t1 = parseSlotToMinutes(slot1);
  const t2 = parseSlotToMinutes(slot2);
  
  if (t1.is24h || t2.is24h) return true;
  
  return Math.max(t1.start, t2.start) < Math.min(t1.end, t2.end);
}
if (typeof window !== 'undefined') {
  window.parseSlotToMinutes = parseSlotToMinutes;
  window.isTimeSlotConflict = isTimeSlotConflict;
  window.extractAppointmentSlots = extractAppointmentSlots;
}

function extractAppointmentSlots(appt) {
  const list = [];
  if (!appt) return list;
  
  const topNurseId = appt.nurseId || (appt.nurse ? appt.nurse.id : null);
  let sDays = appt.scheduleDays;
  if (!sDays && appt.scheduleDaysJson) {
    try {
      sDays = typeof appt.scheduleDaysJson === 'string' ? JSON.parse(appt.scheduleDaysJson) : appt.scheduleDaysJson;
    } catch(e) {}
  }
  
  if (Array.isArray(sDays) && sDays.length > 0) {
    sDays.forEach(d => {
      if (d && d.date) {
        const daySt = String(d.status || '').toLowerCase();
        if (daySt.includes('cancel') || daySt.includes('huy') || d.refundStatus === 'REFUNDED' || d.refundStatus === 'PENDING') return;
        const rawSlot = d.slot || appt.timeRange || appt.duration || appt.timeSlot || 'Ca Sáng (08:00 - 12:00)';
        list.push({
          date: d.date,
          slot: String(rawSlot).replace(/\\u2013/gi, '-').replace(/\\u2014/gi, '-').replace(/–/g, '-'),
          nurseId: d.nurseId || topNurseId || null
        });
      }
    });
  } else if (appt.dateStr || appt.appointmentDate) {
    const rawSlot = appt.timeRange || appt.duration || appt.timeSlot || 'Ca Sáng (08:00 - 12:00)';
    list.push({
      date: appt.dateStr || appt.appointmentDate,
      slot: String(rawSlot).replace(/\\u2013/gi, '-').replace(/\\u2014/gi, '-').replace(/–/g, '-'),
      nurseId: topNurseId || null
    });
  }
  return list;
}

function isApptCancelled(appt) {
  if (!appt) return true;
  const st = String(appt.status || '').trim().toLowerCase();
  if (st === 'cancelled' || st === 'cancel' || st === 'da_huy' || st === 'rejected' || st === 'compensated') return true;
  if (appt.refundStatus === 'REFUNDED' || appt.refundStatus === 'PENDING') {
    let sDays = appt.scheduleDays;
    if (!sDays && appt.scheduleDaysJson) {
      try { sDays = typeof appt.scheduleDaysJson === 'string' ? JSON.parse(appt.scheduleDaysJson) : appt.scheduleDaysJson; } catch(e) {}
    }
    if (sDays && Array.isArray(sDays) && sDays.length > 0) {
      const hasActive = sDays.some(sd => {
        const sdSt = String(sd.status || '').trim().toLowerCase();
        if (sdSt === 'cancelled' || sdSt === 'cancel' || sdSt === 'da_huy' || sdSt === 'compensated' || sdSt === 'refund_pending' || sdSt === 'refunded') return false;
        if (sd.refundStatus === 'REFUNDED' || sd.refundStatus === 'PENDING') return false;
        return true;
      });
      if (!hasActive) return true;
    } else {
      return true;
    }
  }
  
  try {
    const raw = localStorage.getItem('bbcare_cancelled_appt_codes');
    if (raw) {
      const cancelledCodes = JSON.parse(raw);
      if (Array.isArray(cancelledCodes)) {
        const c = String(appt.code || '').replace(/#/g, '').trim().toLowerCase();
        const cNoPrefix = c.replace(/^bk-/, '');
        const id = String(appt.id || '').toLowerCase();
        if (c && (cancelledCodes.includes(c) || cancelledCodes.includes(cNoPrefix) || cancelledCodes.includes(appt.code))) return true;
        if (id && cancelledCodes.includes(id)) return true;
      }
    }
  } catch(e) {}
  return false;
}

function checkCustomerBookingConflict() {
  const dates = getCalculatedBookingDates();
  if (!dates || dates.length === 0) return null;
  const currentSlot = getCurrentBookingShiftDuration();
  const currentCode = B.code || '';
  const currentPhone = (B.phone || (typeof localStorage !== 'undefined' ? (localStorage.getItem('bbcare_user_phone') || '') : '') || '').replace(/\D/g, '');

  const history = getCombinedSystemAppointmentsForConflictCheck();

  for (const appt of history) {
    if (isApptCancelled(appt)) continue;
    if (currentCode && appt.code === currentCode) continue;

    // Chỉ kiểm tra lịch của CHÍNH KHÁCH HÀNG ĐANG ĐẶT (cùng số điện thoại)
    const apptPhone = (appt.patientPhone || appt.phone || '').replace(/\D/g, '');
    if (currentPhone && apptPhone && currentPhone !== apptPhone) continue;

    // Chỉ chặn nếu lịch đó đã được xác nhận hoặc đang thực hiện (bỏ qua bản nháp pending/draft)
    const st = String(appt.status || '').toLowerCase();
    if (st && st !== 'confirmed' && st !== 'in_progress' && st !== 'completed') continue;

    const existingSlots = extractAppointmentSlots(appt);
    for (const d of dates) {
      for (const es of existingSlots) {
        if (es.date === d) {
          // CÙNG NGÀY: Chỉ chặn khi trùng khung giờ (giao nhau)
          if (isTimeSlotConflict(currentSlot, es.slot)) {
            const formattedDate = (typeof dmy === 'function') ? dmy(d) : d;
            return `Bạn đã có lịch đặt (${es.slot}) vào ngày ${formattedDate} (Mã: ${appt.code || 'đã đặt'}). Cùng ngày này bạn có thể chọn ca khác (như Ca Chiều hoặc Ca Tối), hoặc chọn ngày khác nhé!`;
          }
        }
      }
    }
  }
  return null;
}

function getCombinedSystemAppointmentsForConflictCheck() {
  const map = new Map();
  const sysList = (typeof window !== 'undefined' && Array.isArray(window.ALL_SYSTEM_APPOINTMENTS_CACHE)) ? window.ALL_SYSTEM_APPOINTMENTS_CACHE : [];
  const myHistory = (typeof APPOINTMENTS_HISTORY !== 'undefined' && Array.isArray(APPOINTMENTS_HISTORY)) ? APPOINTMENTS_HISTORY : [];
  [...sysList, ...myHistory].forEach((a, idx) => {
    if (!a) return;
    const key = a.code || (a.id ? ('ID_' + a.id) : ('IDX_' + idx));
    map.set(key, a);
  });
  return Array.from(map.values());
}

function checkNurseBookingConflict(nurseId) {
  if (!nurseId || nurseId === 'none' || nurseId === 'auto') return null;
  const dates = getCalculatedBookingDates();
  if (!dates || dates.length === 0) return null;
  const currentSlot = getCurrentBookingShiftDuration();
  const currentCode = B.code || '';

  const history = getCombinedSystemAppointmentsForConflictCheck();
  const nurse = (typeof NURSES_DATABASE !== 'undefined') ? NURSES_DATABASE.find(n => n.id === nurseId) : null;
  const nurseName = nurse ? nurse.name : 'Điều dưỡng';
  const targetNId = nurseId.toLowerCase();

  for (const appt of history) {
    if (isApptCancelled(appt)) continue;
    if (currentCode && appt.code === currentCode) continue;

    const topNurseId = (appt.nurseId || (appt.nurse ? appt.nurse.id : '') || '').toLowerCase();
    const existingSlots = extractAppointmentSlots(appt);
    for (const d of dates) {
      for (const es of existingSlots) {
        const slotNId = String(es.nurseId || topNurseId || '').toLowerCase();
        if (slotNId !== targetNId) continue;
        if (es.date === d) {
          if (isTimeSlotConflict(currentSlot, es.slot)) {
            const formattedDate = (typeof dmy === 'function') ? dmy(d) : d;
            return `Điều dưỡng ${nurseName} đã có ca trực (${es.slot}) vào ngày ${formattedDate}. Quý khách vui lòng chọn điều dưỡng khác hoặc chọn khung giờ khác nhé!`;
          }
        }
      }
    }
  }
  return null;
}

async function proceedToStep4WithNurse(nurseId) {
  if (nurseId) B.nurseId = nurseId;
  if (B.nurseId && B.nurseId !== 'auto' && B.nurseId !== 'none') {
    try {
      const dates = getCalculatedBookingDates();
      const currentSlot = getCurrentBookingShiftDuration();
      const conflictRes = await fetch('/api/appointments/check-conflict', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone: (B.phone || (typeof localStorage !== 'undefined' ? (localStorage.getItem('bbcare_client_phone') || localStorage.getItem('bbcare_user_phone') || '') : '')).replace(/\D/g, ''),
          nurseId: B.nurseId,
          appointmentDate: dates[0] || B.dateStr || '',
          timeSlot: currentSlot,
          scheduleDaysJson: JSON.stringify(dates.map((d, i) => ({ dayIndex: i + 1, date: d, slot: currentSlot, nurseId: B.nurseId }))),
          excludeCode: B.code || ''
        })
      });
      if (conflictRes.ok) {
        const cData = await conflictRes.json();
        if (cData && cData.hasConflict) {
          const cleanConflictMsg = String(cData.message || '').replace(/\\u2013/gi, '-').replace(/\\u2014/gi, '-').replace(/–/g, '-');
          // Chỉ đánh dấu điều dưỡng bị trùng nếu lỗi thực sự do Điều dưỡng đó bận, KHÔNG đánh dấu nếu là do khách hàng trùng lịch cũ
          if (!cleanConflictMsg.includes('Bạn đã có lịch đặt') && B.nurseId && B.nurseId !== 'auto' && B.nurseId !== 'none') {
            if (!Array.isArray(B.rejectedNurseIds)) B.rejectedNurseIds = [];
            if (!B.rejectedNurseIds.includes(B.nurseId)) B.rejectedNurseIds.push(B.nurseId);
            B.nurseId = null;
            renderMatchingNurseCards();
          }
          if (typeof showToast === 'function') showToast(cleanConflictMsg, 'warning');
          else alert(cleanConflictMsg);
          showErr(cleanConflictMsg);
          return;
        }
      }
    } catch(e) {
      console.warn('Lỗi kiểm tra trùng lịch:', e);
    }
  }
  const nurseConflict = checkNurseBookingConflict(B.nurseId);
  if (nurseConflict) {
    if (typeof showToast === 'function') showToast(nurseConflict, 'warning');
    else alert(nurseConflict);
    showErr(nurseConflict);
    return;
  }
  // ĐẶT LẠI TRẠNG THÁI CA MỚI: Xóa mọi cờ xác nhận cũ từ các lần test trước
  B.officialScheduleConfirmed = false;
  B.officialScheduleConfirmed = false;
  B.confirmedScheduleDate = null;
  B.confirmedScheduleSlot = null;
  B.confirmedNurseNotes = null;
  B.confirmedScheduleDaysJson = null;
  B.confirmedShiftCount = null;
  B.step4StartTime = Date.now();

  try {
    localStorage.removeItem('bbcare_live_nurse_response');
    const pClean = (B.phone || (typeof localStorage !== 'undefined' ? localStorage.getItem('bbcare_user_phone') : '') || (typeof localStorage !== 'undefined' ? (localStorage.getItem('bbcare_user_phone') || '') : '')).replace(/\D/g, '');
    localStorage.removeItem('bbcare_nurse_confirmed_' + pClean);
    if (B.code) localStorage.removeItem('bbcare_nurse_confirmed_' + B.code.replace(/#/g, ''));
    if (B.appointmentId) localStorage.removeItem('bbcare_nurse_confirmed_' + B.appointmentId);
  } catch(e) {}
  if (!B.nurseId) {
    if (B.nurseSelectMode === 'auto') {
      B.nurseId = 'auto';
    } else if (typeof matchingNursesCache !== 'undefined' && matchingNursesCache.length > 0 && matchingNursesCache[0].nurse) {
      B.nurseId = matchingNursesCache[0].nurse.id;
    } else {
      B.nurseId = 'auto';
    }
  }
  syncCurrentStepInputs();

  if (!B.code) {
    B.code = '#BK-' + Math.floor(1000 + Math.random() * 9000);
  }

  const cleanPhone = (B.phone || (typeof localStorage !== 'undefined' ? (localStorage.getItem('bbcare_user_phone') || '') : '') || '').replace(/\D/g, '');
  const nurse = nurseObj() || {};
  const shiftText = getExactShiftTimeText();
  const skillsTxt = (B.selectedSkillKeys && B.selectedSkillKeys.length > 0)
    ? (Array.isArray(B.selectedSkillKeys) ? B.selectedSkillKeys : []).map(k => (WZ_SKILLS.find(s=>s.k===k)||{}).n || k).join(', ')
    : 'Chăm sóc y tế tại nhà & theo dõi sức khỏe';
  const calc = calculateBookingPrice();

  const loggedRole = (typeof localStorage !== 'undefined' ? (localStorage.getItem('bbcare_role') || '') : '').toUpperCase();
  const isCustAccount = (loggedRole === 'CLIENT' || loggedRole === 'CUSTOMER');
  const loggedName = isCustAccount ? (typeof localStorage !== 'undefined' ? (localStorage.getItem('bbcare_client_name') || localStorage.getItem('bbcare_user_name') || localStorage.getItem('loggedUserName') || '') : '') : '';
  const loggedPhone = isCustAccount ? (typeof localStorage !== 'undefined' ? (localStorage.getItem('bbcare_client_phone') || localStorage.getItem('bbcare_user_phone') || localStorage.getItem('loggedUserPhone') || '') : '') : '';
  const loggedAddr = isCustAccount ? (typeof localStorage !== 'undefined' ? (localStorage.getItem('bbcare_client_addr') || localStorage.getItem('bbcare_user_addr') || '') : '') : '';

  const pNameStr = (B.patientName && B.patientName.trim()) ? B.patientName.trim() : (loggedName || 'Bệnh nhân');
  const pAgeStr = (B.patientExactAge && String(B.patientExactAge).trim()) ? String(B.patientExactAge).trim() : '';
  const contactNameStr = (B.name && B.name.trim()) ? B.name.trim() : (loggedName || 'Gia đình bệnh nhân');
  const rawPhoneStr = B.phone || loggedPhone || '';
  const fullAddr = B.addr ? (B.addr.includes('Đà Nẵng') ? B.addr : (B.addr + ', Q. ' + (B.district || 'Hải Châu') + ', TP. Đà Nẵng')) : (loggedAddr || 'TP. Đà Nẵng');
  const reasonStr = (B.medicalHistory && B.medicalHistory.trim()) ? B.medicalHistory.trim() : 'Chăm sóc sức khỏe tại nhà';

  const now = new Date();
  const timeStr = `${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')} - ${String(now.getDate()).padStart(2,'0')}/${String(now.getMonth()+1).padStart(2,'0')}/${now.getFullYear()}`;

  // XÂY DỰNG DANH SÁCH CÁC NGÀY TRỰC ĐƯỢC CHỌN (ĐỒNG BỘ ĐẦY ĐỦ THEO TUẦN / THÁNG / TÙY CHỌN)
  const calculatedDates = getCalculatedBookingDates();
  let daysList = calculatedDates.map((d, i) => {
    const isAuto = (!B.nurseId || B.nurseId === 'auto' || B.nurseId === 'none');
    const assignedNurseId = isAuto ? 'auto' : ((B.nurseAssignments && B.nurseAssignments[d]) || B.nurseId);
    const nurseObjItem = (!isAuto && typeof NURSES_DATABASE !== 'undefined' ? NURSES_DATABASE.find(x => x.id === assignedNurseId) : null) || {};
    return {
      dayIndex: i + 1,
      date: d,
      slot: shiftText,
      nurseId: isAuto ? 'auto' : assignedNurseId,
      nurseName: isAuto ? 'Chờ hệ thống điều phối' : (nurseObjItem.name || (typeof nurseName === 'function' ? nurseName() : 'Điều dưỡng BBCare')),
      nurseTitle: isAuto ? 'Đội ngũ Điều dưỡng BBCare' : (nurseObjItem.certs || nurseObjItem.spec || 'Cử nhân Điều dưỡng ĐH Y Dược Đà Nẵng'),
      nursePhone: isAuto ? 'Hotline 0905 123 456' : (nurseObjItem.phone || '0908 786 168'),
      label: `${typeof dmy === 'function' ? dmy(d).slice(0, 5) : d} (${shiftText})`
    };
  });

  const shiftCount = daysList.length;
  const pricePerShift = Math.round((calc.finalTotal || 300000) / (shiftCount || 1));
  const scheduleDaysJsonStr = JSON.stringify(daysList);

  const reqPayload = {
    id: Date.now(),
    code: B.code,
    isLiveUserBooking: true,
    patientPhone: rawPhoneStr,
    cleanPhone: cleanPhone,
    contactPerson: contactNameStr,
    patientName: pNameStr,
    patientAge: pAgeStr,
    patientAddress: fullAddr,
    serviceName: skillsTxt,
    appointmentDate: (daysList[0] || {}).date || B.dateStr || (typeof ymd === 'function' ? ymd(0) : new Date().toISOString().slice(0, 10)),
    timeSlot: shiftText,
    reason: reasonStr,
    totalAmount: calc.finalTotal || 300000,
    price: calc.finalTotal || 300000,
    pricePerShift: pricePerShift,
    shiftCount: shiftCount,
    scheduleDaysJson: scheduleDaysJsonStr,
    dates: daysList.map(x => x.date),
    nurseId: (!B.nurseId || B.nurseId === 'auto' || B.nurseId === 'none') ? 'auto' : B.nurseId,
    createdAt: timeStr, status: 'pending', timestamp: Date.now()
  };

  try {
    sessionStorage.removeItem('bbcare_popup_dismissed_' + reqPayload.id);
    localStorage.removeItem('bbcare_popup_dismissed_' + reqPayload.id);
  } catch(e) {}

  // LƯU NGAY VÀO LOCALSTORAGE ĐỂ Y TÁ THẤY NGAY 0MS DELAY
  localStorage.setItem('bbcare_live_nurse_request', JSON.stringify(reqPayload));
  localStorage.setItem('bbcare_new_booking_timestamp', String(Date.now()));
  localStorage.setItem('bbcare_live_nurse_request_event', String(Date.now()));
  if (daysList[0] && daysList[0].date) {
    localStorage.setItem('bbcare_latest_booked_date', daysList[0].date);
  }

  // Gửi tạo appointment pending vào CSDL SQL Server qua API (bao gồm cả scheduleDaysJson)
  try {
    fetch('/api/appointments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userEmail: (typeof localStorage !== 'undefined' ? (localStorage.getItem('bbcare_user_email') || '') : '') || B.userEmail || '',
        appointmentCode: B.code,
        patientName: pNameStr + (pAgeStr ? (' (' + pAgeStr + ' tuổi)') : ''),
        patientPhone: cleanPhone,
        contactPerson: contactNameStr,
        patientAge: pAgeStr,
        reason: reasonStr,
        address: fullAddr,
        serviceType: skillsTxt,
        nurseId: (!B.nurseId || B.nurseId === 'auto' || B.nurseId === 'none') ? 'auto' : B.nurseId,
        appointmentDate: (daysList[0] || {}).date || B.dateStr || (typeof ymd === 'function' ? ymd(0) : new Date().toISOString().slice(0, 10)),
        timeSlot: shiftText,
        status: 'pending',
        totalAmount: calc.finalTotal || 300000,
        shiftCount: shiftCount,
        pricePerShift: pricePerShift,
        scheduleDaysJson: scheduleDaysJsonStr
      })
    }).then(r => r.json()).then(data => {
      if (data && data.appointment && data.appointment.id) {
        reqPayload.id = data.appointment.id;
        reqPayload.code = data.appointment.code;
        reqPayload.status = 'pending';
        B.appointmentId = data.appointment.id;
        if (data.appointment.code) B.code = data.appointment.code;
        localStorage.setItem('bbcare_live_nurse_request', JSON.stringify(reqPayload));
        localStorage.setItem('bbcare_new_booking_timestamp', String(Date.now()));
        localStorage.setItem('bbcare_live_nurse_request_event', String(Date.now()));
        if (daysList[0] && daysList[0].date) {
          localStorage.setItem('bbcare_latest_booked_date', daysList[0].date);
        }
        // Không lưu vào APPOINTMENTS_HISTORY khi mới ở Bước 4 (chờ y tá xác nhận).
        // Chỉ lưu vào Sổ Lịch Chăm Sóc sau khi Điều dưỡng đã xác nhận nhận ca (Bước 5).
      }
    }).catch(e => console.warn('Lỗi lưu ca hẹn:', e));
  } catch(e) {}

  // Gửi tin nhắn mồi ban đầu qua /api/chat với cleanPhone
  try {
    const datesSummaryText = (shiftCount > 1) ? (`gồm ${shiftCount} ngày: ` + daysList.map(d=>d.date).join(', ')) : (`vào ngày ` + (daysList[0]||{}).date);
    const greetingMsg = 'Chào Điều dưỡng, tôi vừa gửi yêu cầu đặt ca khám cho người bệnh: ' + pNameStr + ' (' + datesSummaryText + ', ' + shiftText + '). Nhờ Điều dưỡng xem xét và xác nhận lịch chính thức giúp gia đình nhé!';
    await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        nurseId: (!B.nurseId || B.nurseId === 'auto' || B.nurseId === 'none') ? 'auto' : B.nurseId,
        nurseName: nurse.name || 'ĐD. Nguyễn Thị Ánh Hồng',
        customerPhone: cleanPhone,
        senderType: 'CUSTOMER',
        senderName: contactNameStr,
        messageType: 'TEXT',
        message: greetingMsg
      })
    });
    localStorage.setItem('bbcare_live_chat_event', JSON.stringify({
      nurseId: (!B.nurseId || B.nurseId === 'auto' || B.nurseId === 'none') ? 'auto' : B.nurseId,
      customerPhone: cleanPhone,
      timestamp: Date.now()
    }));
  } catch(err) {}

  // CHUYỂN THẲNG SANG BƯỚC 4!
  goStep(4);
}

let step4ChatTimer = null;

function startStep4LiveChat() {
  if (!B.step4StartTime) B.step4StartTime = Date.now();
  if (B && B.nurseId && B.nurseId !== 'auto' && B.nurseId !== 'none') {
    fetch('/api/nurses/' + encodeURIComponent(B.nurseId)).then(r => r.ok ? r.json() : null).then(apiN => {
      let realPhone = (apiN && apiN.phone) ? apiN.phone : '';
      try {
        const rawCustom = localStorage.getItem('bbcare_nurse_custom_profiles');
        if (rawCustom) {
          const customMap = JSON.parse(rawCustom);
          if (customMap && customMap[B.nurseId] && customMap[B.nurseId].phone) {
            realPhone = customMap[B.nurseId].phone;
          }
        }
      } catch(_) {}
      if (realPhone) {
        const nObj = (typeof NURSES_DATABASE !== 'undefined' && Array.isArray(NURSES_DATABASE)) ? NURSES_DATABASE.find(x => x.id === B.nurseId) : null;
        if (nObj) nObj.phone = realPhone;
        const phEl = document.getElementById('step4NursePhoneText');
        if (phEl) phEl.textContent = realPhone;
        const zaloEl = document.getElementById('step4NurseZaloLink');
        if (zaloEl) {
          zaloEl.href = 'https://zalo.me/' + String(realPhone).replace(/[^0-9]/g, '');
          zaloEl.title = 'Nhắn tin qua Zalo (' + realPhone + ')';
        }
      }
    }).catch(() => {});
  }
  loadStep4ChatMessages();
  if (step4ChatTimer) clearInterval(step4ChatTimer);
  step4ChatTimer = setInterval(loadStep4ChatMessages, 1200);
}

function getStep4CustomerCleanPhone() {
  return String(B.phone || (typeof localStorage !== 'undefined' ? localStorage.getItem('bbcare_user_phone') : '') || (typeof localStorage !== 'undefined' ? (localStorage.getItem('bbcare_user_phone') || '') : '')).replace(/\D/g, '');
}

let lastHandledRejectSig = '';

function handleNurseRejectionOnStep4(rejectData) {
  if (!B || Number(B.step) !== 4 || B.officialScheduleConfirmed) return;
  // Khi khách hàng chọn "Để hệ thống tự ghép Y tá" (auto), nếu 1 điều dưỡng từ chối thì khách hàng VẪN Ở MÀN HÌNH CHỜ cho đến khi có điều dưỡng khác nhận ca
  if (B.nurseSelectMode === 'auto' || B.nurseId === 'auto') return;
  const rCode = String((rejectData && rejectData.code) || B.code || '').replace(/^#/, '').trim();
  const rNurseId = String((rejectData && rejectData.nurseId) || B.nurseId || '').trim().toLowerCase();
  const rNurseName = (rejectData && rejectData.nurseName) || (typeof nurseObj === 'function' && nurseObj() ? nurseObj().name : 'Điều dưỡng');
  const rReason = (rejectData && rejectData.reason) || 'Bận ca đột xuất / Không phù hợp khung giờ';

  const sig = `${rCode}_${rNurseId}`;
  if (lastHandledRejectSig === sig && document.getElementById('customerNurseRejectedModal')) return;
  lastHandledRejectSig = sig;

  if (step4ChatTimer) clearInterval(step4ChatTimer);
  if (autoDispatchScheduleTimer) clearInterval(autoDispatchScheduleTimer);

  if (rNurseId && rNurseId !== 'auto' && rNurseId !== 'none') {
    if (!Array.isArray(B.rejectedNurseIds)) B.rejectedNurseIds = [];
    if (!B.rejectedNurseIds.includes(rNurseId)) {
      B.rejectedNurseIds.push(rNurseId);
    }
  }

  // Xóa triệt để ca bị từ chối khỏi APPOINTMENTS_HISTORY và localStorage (Nhật Ký Chăm Sóc)
  try {
    const cleanRejCode = rCode.toLowerCase();
    const cleanRejNoPrefix = cleanRejCode.replace(/^bk-/, '');
    const cleanRejId = String((rejectData && rejectData.appointmentId) || B.appointmentId || '').toLowerCase();

    let cancelledList = [];
    try {
      cancelledList = JSON.parse(localStorage.getItem('bbcare_cancelled_appt_codes') || '[]');
    } catch(_) {}
    if (cleanRejCode && !cancelledList.includes(cleanRejCode)) cancelledList.push(cleanRejCode);
    if (cleanRejNoPrefix && !cancelledList.includes(cleanRejNoPrefix)) cancelledList.push(cleanRejNoPrefix);
    if (cleanRejId && !cancelledList.includes(cleanRejId)) cancelledList.push(cleanRejId);
    localStorage.setItem('bbcare_cancelled_appt_codes', JSON.stringify(cancelledList));

    if (typeof APPOINTMENTS_HISTORY !== 'undefined' && Array.isArray(APPOINTMENTS_HISTORY)) {
      for (let idx = APPOINTMENTS_HISTORY.length - 1; idx >= 0; idx--) {
        const item = APPOINTMENTS_HISTORY[idx];
        const ic = String((item && item.code) || '').replace(/#/g, '').trim().toLowerCase();
        const ii = String((item && item.id) || '').toLowerCase();
        if ((cleanRejCode && ic === cleanRejCode) || (cleanRejId && ii === cleanRejId)) {
          APPOINTMENTS_HISTORY.splice(idx, 1);
        }
      }
      if (typeof saveStoredAppointments === 'function') saveStoredAppointments();
    }
    if (typeof renderProfilePage === 'function') {
      try { renderProfilePage(true); } catch(_) {}
    }
  } catch(_) {}

  const displayCode = rCode ? ('#' + rCode) : (B.code || '');

  // Reset mã đơn tạm để khi chọn lại ở Bước 3 sẽ tạo đơn mới sạch sẽ
  B.code = '';
  B.appointmentId = null;

  // Quay ngay về Bước 3 ở màn hình Chọn phương thức
  B.step = 3;
  B.nurseSelectMode = 'landing';
  B.nurseId = null;
  hideErr();
  renderStep();
  renderSteps();

  // Hiển thị Popup thông báo Điều dưỡng đã từ chối ca trực
  let modal = document.getElementById('customerNurseRejectedModal');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'customerNurseRejectedModal';
    modal.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,0.72);backdrop-filter:blur(5px);z-index:999999;display:flex;align-items:center;justify-content:center;padding:16px;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;animation:fadeIn 0.22s ease;';
    document.body.appendChild(modal);
  }
  modal.innerHTML = `
    <div style="background:#ffffff;border-radius:20px;max-width:480px;width:100%;box-shadow:0 25px 50px -12px rgba(0,0,0,0.45);overflow:hidden;border:2px solid #ef4444;text-align:center;">
      <div style="background:linear-gradient(135deg,#ef4444 0%,#dc2626 100%);color:#fff;padding:20px 22px;position:relative;">
        <button type="button" onclick="document.getElementById('customerNurseRejectedModal').remove()" style="position:absolute;top:14px;right:14px;background:rgba(255,255,255,0.22);border:none;color:#fff;width:30px;height:30px;border-radius:50%;cursor:pointer;font-size:15px;">✕</button>
        <div style="width:58px;height:58px;background:#fff;color:#dc2626;border-radius:50%;margin:0 auto 10px;display:flex;align-items:center;justify-content:center;font-size:26px;box-shadow:0 0 0 5px rgba(255,255,255,0.25);">
          <i class="fa-solid fa-user-xmark"></i>
        </div>
        <h3 style="margin:0 0 4px;font-size:18px;font-weight:800;">ĐIỀU DƯỠNG ĐÃ TỪ CHỐI CA TRỰC</h3>
        <div style="font-size:12.5px;opacity:0.95;font-weight:700;">Mã đơn đặt ca: ${escapeHtml(displayCode)}</div>
      </div>
      <div style="padding:20px 24px;">
        <p style="font-size:14px;color:#1e293b;line-height:1.55;margin:0 0 12px;">
          Điều dưỡng <strong style="color:#dc2626;">${escapeHtml(rNurseName)}</strong> hiện không thể tiếp nhận ca trực này.
        </p>
        <div style="background:#fef2f2;border:1.5px solid #fecaca;border-radius:12px;padding:10px 14px;margin-bottom:14px;font-size:13px;color:#991b1b;text-align:left;">
          <i class="fa-solid fa-circle-info"></i> <strong>Lý do:</strong> ${escapeHtml(rReason)}
        </div>
        <p style="font-size:13px;color:#64748b;line-height:1.5;margin:0 0 18px;">
          Hệ thống đã đưa bạn quay lại <strong>Bước 3 (Chọn phương thức)</strong> để bạn chọn Điều dưỡng khác phù hợp hoặc sử dụng <strong>Ghép ca tự động</strong>.
        </p>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
          <button type="button" onclick="document.getElementById('customerNurseRejectedModal').remove();" style="padding:11px 14px;background:#f1f5f9;border:1.5px solid #cbd5e1;color:#334155;border-radius:10px;font-weight:750;font-size:13px;cursor:pointer;">
            Chọn phương thức
          </button>
          <button type="button" onclick="document.getElementById('customerNurseRejectedModal').remove(); setNurseSelectMode('manual');" style="padding:11px 14px;background:linear-gradient(135deg,#0284c7 0%,#0369a1 100%);border:none;color:#fff;border-radius:10px;font-weight:800;font-size:13px;cursor:pointer;box-shadow:0 4px 10px rgba(2,132,199,0.28);">
            Chọn Điều dưỡng khác
          </button>
        </div>
      </div>
    </div>
  `;
}
window.handleNurseRejectionOnStep4 = handleNurseRejectionOnStep4;

if (typeof window !== 'undefined') {
  window.addEventListener('storage', function(e) {
    if (e.key === 'bbcare_nurse_rejected_event' && e.newValue) {
      try {
        const ev = JSON.parse(e.newValue);
        if (ev && B && Number(B.step) === 4 && !B.officialScheduleConfirmed) {
          const curCode = String(B.code || '').replace(/^#/, '').trim().toLowerCase();
          const evCode = String(ev.code || '').replace(/^#/, '').trim().toLowerCase();
          const isSameBooking = (B.appointmentId && String(ev.appointmentId) === String(B.appointmentId)) ||
                                (curCode && evCode && curCode === evCode);
          if (isSameBooking) {
            handleNurseRejectionOnStep4(ev);
          }
        }
      } catch(_) {}
    }
  });
}

async function loadStep4ChatMessages() {
  if (B.step !== 4) {
    if (step4ChatTimer) clearInterval(step4ChatTimer);
    return;
  }
  const cleanPhone = getStep4CustomerCleanPhone();
  const cleanCodeNow = (B.code || '').replace(/#/g, '').trim().toLowerCase();
  const hasLocalConfirmedFast = 
    (B.appointmentId && localStorage.getItem('bbcare_nurse_confirmed_' + B.appointmentId) === 'true') ||
    (cleanCodeNow && localStorage.getItem('bbcare_nurse_confirmed_' + cleanCodeNow) === 'true');
  if (hasLocalConfirmedFast && B.step === 4 && !B.officialScheduleConfirmed) {
    autoFinalizeOnNurseConfirm({ scheduleConfirmed: true, fromDatabase: true });
    return;
  }

  const nurseId = B.nurseId || 'hong';

  // 1. Kiểm tra trực tiếp từ CSDL SQL Server (CHỈ KHỚP ĐÚNG CA HIỆN TẠI, TUYỆT ĐỐI KHÔNG KHỚP THEO SỐ ĐT VÌ SẼ BỊ TRÙNG CA CŨ!)
  if (B.step === 4 && !B.officialScheduleConfirmed) {
    try {
      const resApt = await fetch('/api/appointments');
      if (resApt.ok) {
        const aptList = await resApt.json() || [];
        const normCode = (B.code || '').replace(/#/g, '').trim().toLowerCase();
        const foundRejected = aptList.find(a => {
          const aCode = (a.code || '').replace(/#/g, '').trim().toLowerCase();
          const aId = a.id ? String(a.id) : '';
          const status = (a.status || '').toLowerCase();
          const isMatchThisBooking = (B.appointmentId && aId === String(B.appointmentId)) ||
                                     (normCode && aCode === normCode);
          return isMatchThisBooking && (status === 'rejected' || status === 'cancelled');
        });
        if (foundRejected) {
          handleNurseRejectionOnStep4({
            appointmentId: foundRejected.id,
            code: foundRejected.code || B.code,
            nurseId: B.nurseId,
            nurseName: (typeof nurseObj === 'function' && nurseObj() ? nurseObj().name : 'Điều dưỡng'),
            reason: 'Bận ca đột xuất / Không phù hợp khung giờ'
          });
          return;
        }
        const found = aptList.find(a => {
          const aCode = (a.code || '').replace(/#/g, '').trim().toLowerCase();
          const aId = a.id ? String(a.id) : '';
          const status = (a.status || '').toLowerCase();
          const isMatchThisBooking = (B.appointmentId && aId === String(B.appointmentId)) ||
                                     (normCode && aCode === normCode);
          return isMatchThisBooking && status === 'confirmed';
        });
        if (found) {
          autoFinalizeOnNurseConfirm({
            scheduleConfirmed: true,
            fromDatabase: true,
            confirmedDate: found.appointmentDate,
            confirmedSlot: found.timeSlot,
            nurseNotes: found.nurseNotes || 'Điều dưỡng đã nhận ca và sẽ có mặt đúng giờ trực',
            scheduleDaysJson: found.scheduleDaysJson,
            shiftCount: found.shiftCount || 1,
            timestamp: Date.now()
          });
          return;
        }
      }
    } catch(e) {}
  }

  // 2. Kiểm tra nếu y tá vừa xác nhận lịch qua localStorage (phải đúng ca hiện tại hoặc thời gian mới)
  const rawResponse = localStorage.getItem('bbcare_live_nurse_response');
  if (rawResponse) {
    try {
      const resp = JSON.parse(rawResponse);
      if (resp && isFreshNurseConfirmation(resp) && B.step === 4 && !B.officialScheduleConfirmed) {
        autoFinalizeOnNurseConfirm(resp);
        return;
      }
    } catch(e) {}
  }

  try {
    const res = await fetch('/api/chat?nurseId=' + encodeURIComponent(nurseId) + '&customerPhone=' + encodeURIComponent(cleanPhone));
    if (res.ok) {
      const list = await res.json() || [];
      const container = document.getElementById('step4ChatMessagesList');
      if (container) {
        const nurse = nurseObj() || { name: 'ĐD. Nguyễn Thị Ánh Hồng' };
        const nurseAvatar = (nurse && nurse.avatar) ? nurse.avatar : '/images/nurses/nurse_hong.jpg';
        const nurseName = nurse.name || 'ĐD. Nguyễn Thị Ánh Hồng';

        // LỌC TIN NHẮN THÔNG MINH CHO CA TRỰC HIỆN TẠI (Loại bỏ các thông báo chốt lịch cũ của ca trước)
        const currentCode = (B.code || '').replace(/#/g, '').trim().toLowerCase();
        const startTime = Number(B.step4StartTime) || 0;

        let filteredList = [];
        let hasSeenGreeting = false;
        let hasSeenOfficial = false;

        for (let i = list.length - 1; i >= 0; i--) {
          const item = list[i];
          const msgTime = item.createdAt ? new Date(String(item.createdAt).replace(' ', 'T')).getTime() : 0;
          const msgText = (item.message || '').toLowerCase();
          const isThisSession = startTime > 0 && msgTime >= (startTime - 5000);

          if (item.messageType === 'OFFICIAL_SCHEDULE') {
            const isForCurrentCode = currentCode && msgText.includes(currentCode);
            // Chỉ hiển thị thông báo lịch chính thức nếu thuộc đúng mã ca hiện tại HOẶC được gửi tươi mới trong phiên này
            if ((isForCurrentCode || isThisSession) && !hasSeenOfficial) {
              filteredList.unshift(item);
              hasSeenOfficial = true;
            }
            continue; // Triệt để bỏ qua các thẻ lịch của ca hẹn cũ khác
          }

          const isGreeting = item.senderType === 'CUSTOMER' && item.message && item.message.startsWith('Chào Điều dưỡng, tôi vừa gửi');
          if (isGreeting) {
            if (!hasSeenGreeting) {
              filteredList.unshift(item);
              hasSeenGreeting = true;
            }
            continue;
          }

          // Các tin nhắn trao đổi của phiên làm việc này hoặc tin mới trong vòng 2 giờ
          if (isThisSession || msgTime >= (Date.now() - 7200000)) {
            if (item.senderType === 'NURSE' && msgText.includes('không thể nhận ca') && currentCode && msgText.includes(currentCode) && isThisSession) {
              const reasonMatch = (item.message || '').match(/\(([^)]+)\)/);
              handleNurseRejectionOnStep4({
                code: B.code,
                nurseId: B.nurseId,
                nurseName: item.senderName || nurseName,
                reason: reasonMatch ? reasonMatch[1] : 'Bận ca đột xuất / Không phù hợp khung giờ'
              });
              return;
            }
            filteredList.unshift(item);
          }
        }

        // Đảm bảo luôn có tin nhắn chào mở đầu của ca hiện tại
        if (!filteredList.some(m => m.senderType === 'CUSTOMER')) {
          const shiftText = getExactShiftTimeText();
          const calculatedDates = getCalculatedBookingDates();
          const datesSummaryText = (calculatedDates.length > 1) 
            ? ('gồm ' + calculatedDates.length + ' ngày') 
            : ('vào ngày ' + (calculatedDates[0] || 'hôm nay'));
          filteredList.push({
            senderType: 'CUSTOMER',
            message: 'Chào Điều dưỡng, tôi vừa gửi yêu cầu đặt ca khám cho người bệnh: ' + (B.patientName || 'Bệnh nhân') + ' (' + datesSummaryText + ', ' + shiftText + '). Nhờ Điều dưỡng xem xét và xác nhận lịch chính thức giúp gia đình nhé!',
            createdAt: new Date().toISOString()
          });
        }

        const hasNurseMsg = filteredList.some(m => m.senderType === 'NURSE' || m.messageType === 'OFFICIAL_SCHEDULE');

        let html = '';
        html += '<div class="s4-date-divider"><span>Hôm nay</span></div>';

        html += filteredList.map(m => {
          const isCust = (m.senderType === 'CUSTOMER');
          const isOfficial = (m.messageType === 'OFFICIAL_SCHEDULE');
          const timeStr = (m.createdAt ? String(m.createdAt).slice(11, 16) : '') || new Date().toTimeString().slice(0, 5);

          if (isOfficial) {
            const msgTime = m.createdAt ? new Date(m.createdAt).getTime() : 0;
            const startTime = Number(B.step4StartTime) || 0;
            const currentCode = (B.code || '').replace(/#/g, '').trim().toLowerCase();
            const msgText = (m.message || '').toLowerCase();
            const isForCurrentCode = currentCode && msgText.includes(currentCode);
            const isFreshInThisSession = startTime > 0 && msgTime >= (startTime - 3000);

            // CHỈ TỰ ĐỘNG CHỐT NẾU TIN NHẮN THUỘC ĐÚNG MÃ CA HIỆN TẠI HOẶC VỪA GỬI TƯƠI MỚI TRONG PHIÊN NÀY!
            if ((isForCurrentCode || isFreshInThisSession) && B.step === 4 && !B.officialScheduleConfirmed) {
              const parsedSchedule = m.schedulePayload || m.scheduleDaysJson || null;
              setTimeout(function(){
                autoFinalizeOnNurseConfirm({
                  scheduleConfirmed: true,
                  fromDatabase: true,
                  confirmedDate: B.dateStr,
                  confirmedSlot: getExactShiftTimeText(),
                  nurseNotes: m.message,
                  scheduleDaysJson: parsedSchedule,
                  shiftCount: 1,
                  timestamp: Date.now()
                });
              }, 100);
            }
            const cleanOfficialMsg = (m.message || '').replace(/^ĐIỀU DƯỠNG ĐÃ GỬI LỊCH CHÍNH THỨC:\s*/i, '').trim();
            return `
              <div class="s4-bubble-official">
                <div class="s4-official-badge">
                  <i class="fa-solid fa-circle-check"></i> ĐIỀU DƯỠNG ĐÃ GỬI LỊCH CHÍNH THỨC
                </div>
                <div class="s4-official-text">${escapeHtml(cleanOfficialMsg)}</div>
              </div>`;
          }

          if (isCust) {
            return `
              <div class="s4-bubble-row is-cust">
                <div class="s4-bubble cust">
                  <div class="s4-bubble-text">${escapeHtml(m.message)}</div>
                  <div class="s4-bubble-footer">
                    <span class="s4-bubble-time">${timeStr}</span>
                    <span class="s4-bubble-ticks"><i class="fa-solid fa-check-double"></i></span>
                  </div>
                </div>
              </div>`;
          } else {
            return `
              <div class="s4-bubble-row is-nurse">
                <img src="${nurseAvatar}" onerror="this.src='/images/nurses/nurse_hong.jpg'" class="s4-bubble-avatar" alt="${escapeHtml(nurseName)}">
                <div class="s4-bubble nurse">
                  <div class="s4-bubble-sender-name">${escapeHtml(nurseName)}</div>
                  <div class="s4-bubble-text">${escapeHtml(m.message)}</div>
                  <div class="s4-bubble-footer">
                    <span class="s4-bubble-time">${timeStr}</span>
                  </div>
                </div>
              </div>`;
          }
        }).join('');

        // Nếu chưa có tin nhắn nào từ Điều dưỡng, hiển thị lời chào tự động chu đáo của ĐD
        if (!hasNurseMsg) {
          const curTime = new Date().toTimeString().slice(0, 5);
          html += `
            <div class="s4-bubble-row is-nurse">
              <img src="${nurseAvatar}" onerror="this.src='/images/nurses/nurse_hong.jpg'" class="s4-bubble-avatar" alt="${escapeHtml(nurseName)}">
              <div class="s4-bubble nurse">
                <div class="s4-bubble-sender-name">${escapeHtml(nurseName)} <span class="s4-nurse-online-tag">● Trực tuyến</span></div>
                <div class="s4-bubble-text">Chào bạn! Mình là ${escapeHtml(nurseName)}. Mình đã nhận được yêu cầu đặt ca khám của gia đình. Mình đang kiểm tra hồ sơ và sẽ chốt lịch trực chính thức cho bạn ngay tại đây nhé! 🩺</div>
                <div class="s4-bubble-footer">
                  <span class="s4-bubble-time">${curTime}</span>
                </div>
              </div>
            </div>`;
        }

        container.innerHTML = html;
        const scroll = document.getElementById('step4ChatScrollArea');
        if (scroll) scroll.scrollTop = scroll.scrollHeight;
      }
    }
  } catch(e) {}
}

async function sendStep4ChatMessage() {
  const inp = document.getElementById('step4ChatInput');
  if (!inp || !inp.value.trim()) return;
  const text = inp.value.trim();
  inp.value = '';

  const cleanPhone = (B.phone || (typeof localStorage !== 'undefined' ? (localStorage.getItem('bbcare_user_phone') || '') : '') || '').replace(/\D/g, '');
  const nurseId = B.nurseId || 'hong';
  const nurse = (typeof nurseObj === 'function' ? nurseObj() : null) || { name: 'ĐD. Nguyễn Thị Ánh Hồng' };

  // 1. Phản hồi giao diện tức thì (Optimistic UI update) để tin nhắn hiện ngay lập tức
  const container = document.getElementById('step4ChatMessagesList');
  if (container) {
    const timeStr = new Date().toTimeString().slice(0, 5);
    const userBubble = document.createElement('div');
    userBubble.className = 's4-bubble-row is-cust';
    userBubble.innerHTML = `
      <div class="s4-bubble cust">
        <div class="s4-bubble-text">${escapeHtml(text)}</div>
        <div class="s4-bubble-footer">
          <span class="s4-bubble-time">${timeStr}</span>
          <span class="s4-bubble-ticks"><i class="fa-solid fa-check"></i></span>
        </div>
      </div>`;
    container.appendChild(userBubble);
    const scroll = document.getElementById('step4ChatScrollArea');
    if (scroll) scroll.scrollTop = scroll.scrollHeight;
  }

  // 2. Gửi tin nhắn lên CSDL SQL Server qua API
  try {
    await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        nurseId: nurseId,
        nurseName: nurse.name || 'ĐD. Nguyễn Thị Ánh Hồng',
        customerPhone: cleanPhone,
        senderType: 'CUSTOMER',
        senderName: B.name || 'Khách hàng',
        messageType: 'TEXT',
        message: text
      })
    });
    try {
      localStorage.setItem('bbcare_live_chat_event', JSON.stringify({
        nurseId: nurseId,
        customerPhone: cleanPhone,
        timestamp: Date.now()
      }));
    } catch(err) {}
  } catch(e) {}

  // 3. Tự động phản hồi chăm sóc khách hàng sau 2.5s nếu điều dưỡng chưa nhắn lại
  setTimeout(() => {
    if (B.step === 4 && container) {
      const timeStr = new Date().toTimeString().slice(0, 5);
      const nurseAvatar = (nurse && nurse.avatar) ? nurse.avatar : '/images/nurses/nurse_hong.jpg';
      const nurseName = nurse.name || 'ĐD. Nguyễn Thị Ánh Hồng';
      const replyBubble = document.createElement('div');
      replyBubble.className = 's4-bubble-row is-nurse';
      replyBubble.innerHTML = `
        <img src="${nurseAvatar}" onerror="this.src='/images/nurses/nurse_hong.jpg'" class="s4-bubble-avatar" alt="${escapeHtml(nurseName)}">
        <div class="s4-bubble nurse">
          <div class="s4-bubble-sender-name">${escapeHtml(nurseName)}</div>
          <div class="s4-bubble-text">Dạ, mình đã nhận thông tin dặn dò của bạn. Bạn chờ mình vài phút để chuẩn bị y cụ và chốt lịch trực nhé!</div>
          <div class="s4-bubble-footer">
            <span class="s4-bubble-time">${timeStr}</span>
          </div>
        </div>`;
      container.appendChild(replyBubble);
      const scroll = document.getElementById('step4ChatScrollArea');
      if (scroll) scroll.scrollTop = scroll.scrollHeight;
    }
  }, 2500);
}

if (typeof window !== 'undefined') {
  window.sendStep4ChatMessage = sendStep4ChatMessage;
  window.loadStep4ChatMessages = loadStep4ChatMessages;
}


// ==================== SMART NURSE MATCHING & REALTIME CHAT (OVERHAUL) ====================
let matchingNursesCache = [];
let isFetchingMatchingNurses = false;
let currentChatNurse = null;
let chatPollTimer = null;

function getFallbackNurseMatches() {
  const list = (typeof NURSES_DATABASE !== 'undefined' && Array.isArray(NURSES_DATABASE) && NURSES_DATABASE.length > 0)
    ? NURSES_DATABASE
    : (window.NURSES_DATABASE || []);
  if (!list || list.length === 0) return [];
  const calculatedDates = getCalculatedBookingDates();
  const nDays = calculatedDates.length || 1;
  return list.map(n => ({
    nurse: {
      id: n.id,
      fullName: n.name || n.fullName || 'Điều dưỡng BBCare',
      phone: n.phone || '0905 678 899',
      district: n.district || 'Liên Chiểu',
      experienceYears: n.exp || '7 năm kinh nghiệm',
      ratingAvg: n.rating || 5.0,
      avatar: n.avatar || 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&q=80&w=400'
    },
    fullyAvailable: true,
    totalDatesRequested: nDays,
    freeDatesCount: nDays,
    busyDates: [],
    freeDates: calculatedDates,
    matchBadge: `🟢 Trống 100% (${nDays}/${nDays} ngày phù hợp)`,
    isSameDistrict: true,
    proximityText: 'Khu vực ' + (n.district || 'Đà Nẵng')
  }));
}

// Lấy danh sách Y tá thông minh từ API Backend Java SQL Server
async function fetchMatchingNurses() {
  if (isFetchingMatchingNurses) return;
  isFetchingMatchingNurses = true;
  try {
    const calculatedDates = getCalculatedBookingDates();
    const dates = calculatedDates.join(',');
    const exactShift = (typeof getExactShiftTimeText === 'function' ? getExactShiftTimeText() : '') || B.shiftKey || '07:00 – 12:00';
    const district = B.district || 'Liên Chiểu';
    const [res, allApptsRes] = await Promise.all([
      fetch('/api/nurses/matching?dates=' + encodeURIComponent(dates) + '&shift=' + encodeURIComponent(exactShift) + '&district=' + encodeURIComponent(district)),
      fetch('/api/appointments').catch(() => null)
    ]);
    if (allApptsRes && allApptsRes.ok) {
      try {
        const allData = await allApptsRes.json();
        if (Array.isArray(allData)) window.ALL_SYSTEM_APPOINTMENTS_CACHE = allData;
      } catch(e) {}
    }
    if (res && res.ok) {
      const data = await res.json();
      if (Array.isArray(data)) {
        matchingNursesCache = data;
      } else {
        matchingNursesCache = [];
      }
    } else {
      matchingNursesCache = [];
    }
  } catch (err) {
    console.warn('Lỗi fetchMatchingNurses:', err);
    if (!matchingNursesCache) matchingNursesCache = [];
  } finally {
    isFetchingMatchingNurses = false;
    // Nếu đang ở Bước 3 thì render lại danh sách
    if (B.step === 3) {
      renderMatchingNurseCards();
    }
  }
}


function formatDateLabel(dateStr) {
  if (!dateStr) return '';
  try {
    const d = new Date(dateStr + 'T00:00:00');
    const dayNames = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
    const dayName = isNaN(d.getDay()) ? '' : dayNames[d.getDay()];
    const parts = dateStr.split('-');
    const ddmm = parts.length === 3 ? `${parts[2]}/${parts[1]}` : dateStr;
    return dayName ? `${dayName} (${ddmm})` : ddmm;
  } catch(e) {
    return dateStr;
  }
}

function getNurseAvailabilityInfo(nurseId) {
  const dates = getCalculatedBookingDates();
  const targetNId = String(nurseId || '').toLowerCase();
  const currentSlot = getCurrentBookingShiftDuration();
  const currentCode = B.code || '';
  const history = getCombinedSystemAppointmentsForConflictCheck();

  if (B && Array.isArray(B.rejectedNurseIds) && B.rejectedNurseIds.map(x => String(x).toLowerCase()).includes(targetNId)) {
    return {
      freeDates: [],
      busyDates: dates.length > 0 ? [...dates] : ['rejected'],
      fullyAvailable: false
    };
  }

  let backendBusySet = new Set();
  let backendMarkedBusy = false;
  if (matchingNursesCache && matchingNursesCache.length > 0) {
    const found = matchingNursesCache.find(x => x.nurse && (String(x.nurse.id || '').toLowerCase() === targetNId || x.nurse.code === nurseId));
    if (found) {
      if (found.fullyAvailable === false) backendMarkedBusy = true;
      if (Array.isArray(found.busyDates)) {
        found.busyDates.forEach(bd => backendBusySet.add(bd));
      }
    }
  }

  const busyDates = [];
  const freeDates = [];
  for (const d of dates) {
    let isBusy = backendBusySet.has(d);
    if (!isBusy) {
      for (const appt of history) {
        if (isApptCancelled(appt)) continue;
        if (currentCode && appt.code === currentCode) continue;
        const topNurseId = (appt.nurseId || (appt.nurse ? appt.nurse.id : '') || '').toLowerCase();
        const existingSlots = extractAppointmentSlots(appt);
        for (const es of existingSlots) {
          const slotNId = String(es.nurseId || topNurseId || '').toLowerCase();
          if (slotNId !== targetNId) continue;
          if (es.date === d && isTimeSlotConflict(currentSlot, es.slot)) {
            isBusy = true;
            break;
          }
        }
        if (isBusy) break;
      }
    }
    if (isBusy) busyDates.push(d);
    else freeDates.push(d);
  }
  return {
    freeDates,
    busyDates,
    fullyAvailable: !backendMarkedBusy && busyDates.length === 0
  };
}

function selectNurse(nurseId) {
  hideErr();
  B.nurseId = nurseId;
  B.selectedNurseIds = [nurseId];
  const allDates = getCalculatedBookingDates();
  if (!B.nurseAssignments) B.nurseAssignments = {};
  allDates.forEach(d => {
    B.nurseAssignments[d] = nurseId;
  });
  renderMatchingNurseCards();
}

function renderMatchingNurseCards() {
  const container = document.getElementById('matchingNursesListContainer');
  if (!container) return;

  if (isFetchingMatchingNurses && (!matchingNursesCache || matchingNursesCache.length === 0)) {
    container.innerHTML = `
      <div style="text-align:center;padding:36px 20px;background:#f8fafc;border:1.5px dashed #cbd5e1;border-radius:12px;margin-top:10px">
        <i class="fa-solid fa-circle-notch fa-spin" style="font-size:28px;color:#0284c7;margin-bottom:10px;display:block"></i>
        <p style="font-size:13.5px;color:#475569;font-weight:700;margin:0">Đang quét danh sách điều dưỡng rảnh phù hợp từ CSDL...</p>
      </div>`;
    return;
  }

  if (!matchingNursesCache || matchingNursesCache.length === 0) {
    const fallback = getFallbackNurseMatches();
    if (fallback && fallback.length > 0) {
      matchingNursesCache = fallback;
    } else {
      matchingNursesCache = [];
    }
  }

  const allDates = getCalculatedBookingDates();
  if (!B.nurseAssignments) B.nurseAssignments = {};

  // Đánh giá trạng thái rảnh/bận của từng điều dưỡng và CHỈ ĐỀ XUẤT các điều dưỡng thực sự rảnh, không bị trùng lịch và chưa từ chối ca này
  let enrichedNurses = matchingNursesCache.filter(item => item && item.nurse && item.nurse.id).map(item => {
    const nId = item.nurse.id;
    const avail = getNurseAvailabilityInfo(nId);
    const hasConflict = Boolean(checkNurseBookingConflict(nId));
    const isFree = avail.fullyAvailable && (!avail.busyDates || avail.busyDates.length === 0) && !hasConflict;
    return { ...item, _avail: avail, _isFree: isFree };
  });

  // Chỉ giữ lại các điều dưỡng phù hợp & THỰC SỰ RẢNH để đề xuất cho khách hàng
  let availableNurses = enrichedNurses.filter(x => x._isFree);

  // Sắp xếp ưu tiên: Điều dưỡng rảnh 100%, gần khu vực và điểm đánh giá cao
  availableNurses.sort((a, b) => {
    const rA = Number((a.nurse && a.nurse.ratingAvg) || 5);
    const rB = Number((b.nurse && b.nurse.ratingAvg) || 5);
    return rB - rA;
  });

  if (availableNurses.length === 0) {
    B.nurseId = null;
    container.innerHTML = `
      <div style="text-align:center;padding:32px 20px;background:#fff7ed;border:1.5px dashed #fdba74;border-radius:12px;margin-top:10px">
        <i class="fa-solid fa-calendar-xmark" style="font-size:32px;color:#f97316;margin-bottom:8px;display:block"></i>
        <p style="font-size:14px;color:#9a3412;font-weight:700;margin:0 0 6px">Tất cả điều dưỡng đều đã kín lịch vào khung giờ này</p>
        <p style="font-size:12.5px;color:#c2410c;margin:0 0 14px">Quý khách có thể chuyển sang phương thức Ghép ca tự động hoặc quay lại chọn khung giờ khác.</p>
        <button type="button" class="btn" onclick="switchNurseSelectMode('auto')" style="background:#0284c7;color:#fff;font-weight:800;padding:8px 18px;border-radius:8px;border:none;cursor:pointer;">
          <i class="fa-solid fa-wand-magic-sparkles"></i> Chuyển Sang Ghép Ca Tự Động
        </button>
      </div>`;
    return;
  }

  // Chọn điều dưỡng rảnh đầu tiên nếu chưa chọn hoặc điều dưỡng trước đó không còn rảnh
  const isCurIdStillFree = availableNurses.some(x => x.nurse && x.nurse.id === B.nurseId);
  if (!isCurIdStillFree) {
    B.nurseId = availableNurses[0].nurse.id;
  }
  B.selectedNurseIds = [B.nurseId];
  allDates.forEach(d => { B.nurseAssignments[d] = B.nurseId; });

  // Lọc tìm kiếm trên danh sách điều dưỡng rảnh phù hợp
  const rawQuery = (B.nurseSearchQuery || '').trim().toLowerCase();
  const filtered = availableNurses.filter(item => {
    if (!rawQuery) return true;
    const n = item.nurse;
    const name = (n.fullName || '').toLowerCase();
    const spec = (n.specialty || '').toLowerCase();
    const dist = (n.district || '').toLowerCase();
    return name.includes(rawQuery) || spec.includes(rawQuery) || dist.includes(rawQuery);
  });

  if (filtered.length === 0) {
    container.innerHTML = `
      <div style="text-align:center;padding:30px 20px;background:#f8fafc;border:1.5px dashed #cbd5e1;border-radius:12px;margin-top:10px">
        <i class="fa-solid fa-user-slash" style="font-size:32px;color:#94a3b8;margin-bottom:8px;display:block"></i>
        <p style="font-size:13.5px;color:#64748b;font-weight:700;margin:0 0 10px">Không tìm thấy điều dưỡng nào phù hợp với từ khóa "${escapeHtml(B.nurseSearchQuery)}"</p>
        <button type="button" class="btn" style="background:#e0f2fe;color:#0284c7;font-weight:800;padding:6px 16px;border-radius:8px" onclick="clearNurseSearch()">Xóa tìm kiếm</button>
      </div>`;
    return;
  }

  // DANH SÁCH THẺ ĐIỀU DƯỠNG (CHỌN 1 ĐIỀU DƯỠNG DUY NHẤT, GỌN GÀNG 2 DÒNG)
  const cardsHtml = filtered.map(item => {
    const n = item.nurse;
    const isSelected = (B.nurseId === n.id);
    const entry = NURSE_AVATAR_MAP[n.id];
    const avatarSrc = entry ? entry.local : (n.avatar || '/images/nurses/nurse_hong.jpg');

    // Lấy tuổi & năm kinh nghiệm gọn
    const nurseAge = n.age || (typeof NURSES_DATABASE !== 'undefined' && (NURSES_DATABASE.find(x=>x.id===n.id)||{}).age) || (n.id === 'hong' ? 32 : n.id === 'minh' ? 35 : n.id === 'mai' ? 29 : n.id === 'lan' ? 30 : n.id === 'quan' ? 38 : n.id === 'ha' ? 31 : n.id === 'thao' ? 28 : n.id === 'bao' ? 33 : 30);
    const rawExp = n.experienceYears || n.exp || (typeof NURSES_DATABASE !== 'undefined' && (NURSES_DATABASE.find(x=>x.id===n.id)||{}).exp) || '7 năm KN';
    const expText = String(rawExp).replace(/năm kinh nghiệm/i, 'năm KN').replace(/kinh nghiệm/i, 'KN');

    // Rút gọn địa bàn
    let distShort = (item.proximityText || (n.district ? `Q. ${n.district}` : 'Đà Nẵng'))
      .replace('Cùng khu vực ', '')
      .replace('Khu vực ', '');

    // Rút gọn chuyên khoa
    let specShort = n.specialty || 'Chăm sóc y tế tại nhà';
    if (specShort.length > 28) {
      specShort = specShort.split('&')[0].trim();
    }

    // Nút chọn
    let actionBtnHtml = '';
    if (isSelected) {
      actionBtnHtml = `
        <div class="nurse-action-btn selected" style="background:#0284c7;color:#fff;border-color:#0284c7;padding:6px 14px;border-radius:20px;font-size:12px;font-weight:800;display:inline-flex;align-items:center;gap:5px;">
          <i class="fa-solid fa-circle-check"></i>
          <span>Đang chọn</span>
        </div>`;
    } else {
      actionBtnHtml = `
        <div class="nurse-action-btn unselected" style="background:#ffffff;color:#0284c7;border:1.5px solid #0284c7;padding:6px 16px;border-radius:20px;font-size:12px;font-weight:800;display:inline-flex;align-items:center;gap:5px;">
          <i class="fa-regular fa-circle"></i>
          <span>Chọn</span>
        </div>`;
    }

    return `
      <div class="nurse-row-card ${isSelected ? 'sel' : ''}" data-act="nurse" data-v="${n.id}" onclick="selectNurse('${n.id}')" style="display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 16px;background:#ffffff;border:1.5px solid ${isSelected ? '#0284c7' : '#e2e8f0'};border-radius:12px;cursor:pointer;transition:all .18s;margin-bottom:8px;box-shadow:${isSelected ? '0 0 0 2px rgba(2,132,199,0.15)' : 'none'};">
        <div class="nurse-avatar-wrap" style="position:relative;width:46px;height:46px;flex-shrink:0;">
          <img src="${avatarSrc}" data-err-stage="0" onerror="handleNurseAvatarError(this, '${n.id}')" class="nurse-avatar-img" alt="${escapeHtml(n.fullName)}" style="width:46px;height:46px;border-radius:50%;object-fit:cover;border:2px solid #bae6fd;">
          <span class="nurse-status-dot" style="position:absolute;bottom:0;right:0;width:11px;height:11px;border-radius:50%;background:#22c55e;border:2px solid #fff;"></span>
        </div>

        <div class="nurse-info-col" style="flex:1;min-width:0;display:flex;flex-direction:column;gap:2px;">
          <!-- DÒNG 1: TÊN + BADGE TRẠNG THÁI -->
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <span class="nurse-title-name" style="font-size:14.5px;font-weight:800;color:#0f172a;">${escapeHtml(n.fullName)}</span>
            <span class="nurse-match-badge full" style="font-size:11px;padding:2px 7px;">
              <i class="fa-solid fa-circle-check"></i>
              Rảnh nhận ca
            </span>
          </div>

          <!-- DÒNG 2: THÔNG SỐ GỘP (TUỔI • KN • SAO • CHUYÊN KHOA • ĐỊA BÀN) -->
          <div style="font-size:12px;color:#475569;display:flex;align-items:center;gap:6px;flex-wrap:wrap;line-height:1.4;">
            <span style="font-weight:700;color:#0369a1;">${nurseAge} tuổi</span>
            <span style="color:#cbd5e1;">•</span>
            <span style="font-weight:700;color:#0369a1;">${escapeHtml(expText)}</span>
            <span style="color:#cbd5e1;">•</span>
            <span style="font-weight:700;color:#b45309;"><i class="fa-solid fa-star" style="color:#f59e0b;font-size:11px;"></i> ${n.ratingAvg || 5.0}</span>
            <span style="color:#cbd5e1;">•</span>
            <span style="color:#64748b;">${escapeHtml(specShort)}</span>
            <span style="color:#cbd5e1;">•</span>
            <span style="font-size:11.5px;color:#64748b;"><i class="fa-solid fa-location-dot" style="color:#0284c7;font-size:10px;"></i> ${escapeHtml(distShort)}</span>
          </div>
        </div>

        <!-- CỘT NÚT THAO TÁC: HỒ SƠ + CHỌN -->
        <div style="display:flex;align-items:center;gap:8px;flex-shrink:0;">
          <button type="button" class="btn-nurse-profile-preview" data-act="profile" data-v="${n.id}" onclick="event.stopPropagation();openNurseProfileModal('${n.id}');" style="padding:6px 11px;background:#f8fafc;border:1px solid #cbd5e1;color:#475569;border-radius:8px;font-size:11.5px;font-weight:700;cursor:pointer;display:inline-flex;align-items:center;gap:4px;transition:all .15s;" onmouseover="this.style.background='#f0f9ff';this.style.color='#0284c7';this.style.borderColor='#bae6fd';" onmouseout="this.style.background='#f8fafc';this.style.color='#475569';this.style.borderColor='#cbd5e1';" title="Xem hồ sơ năng lực">
            <i class="fa-regular fa-id-card"></i> Hồ sơ
          </button>
          ${actionBtnHtml}
        </div>
      </div>`;
  }).join('');

  container.innerHTML = cardsHtml;
}

// MỞ KHUNG CHAT TRỰC TIẾP GIỮA KHÁCH HÀNG & ĐIỀU DƯỠNG
function openNurseChatModal(nurseId, nurseName, nursePhone, nurseAvatar) {
  B.nurseId = nurseId;
  currentChatNurse = { id: nurseId, name: nurseName, phone: nursePhone, avatar: nurseAvatar };

  let modal = document.getElementById('nurseCustomerChatModal');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'nurseCustomerChatModal';
    modal.style.cssText = `
      position:fixed;inset:0;background:rgba(15,23,42,0.7);backdrop-filter:blur(4px);
      z-index:999999;display:flex;align-items:center;justify-content:center;padding:16px;font-family:'Inter',system-ui,sans-serif;
    `;
    document.body.appendChild(modal);
  }

  const cleanPhone = (nursePhone || '0905678899').replace(/[^0-9]/g, '');

  modal.innerHTML = `
    <div style="background:#ffffff;border-radius:18px;max-width:580px;width:100%;box-shadow:0 25px 50px -12px rgba(0,0,0,0.35);overflow:hidden;border:1.5px solid #0284c7;display:flex;flex-direction:column;max-height:85vh;">
      <!-- HEADER CHAT -->
      <div style="background:linear-gradient(135deg, #0284c7 0%, #0369a1 100%);color:#fff;padding:14px 18px;display:flex;justify-content:space-between;align-items:center;">
        <div style="display:flex;align-items:center;gap:12px;">
          <img src="${nurseAvatar || 'https://images.unsplash.com/photo-1594824813576-905ffeb52317?auto=format&fit=crop&q=80&w=300'}" style="width:44px;height:44px;border-radius:50%;object-fit:cover;border:2px solid #fff;">
          <div>
            <h4 style="margin:0;font-size:15px;font-weight:800;letter-spacing:0.2px;">${nurseName}</h4>
            <div style="font-size:12px;opacity:0.95;display:flex;align-items:center;gap:8px;">
              <span><i class="fa-solid fa-phone"></i> ${nursePhone}</span>
              <span>•</span>
              <span style="color:#86efac;font-weight:700;">🟢 Đang trực tuyến</span>
            </div>
          </div>
        </div>
        <div style="display:flex;gap:8px;align-items:center;">
          <a href="https://zalo.me/${cleanPhone}" target="_blank" style="background:#ffffff;color:#0284c7;padding:5px 10px;border-radius:8px;font-size:12px;font-weight:800;text-decoration:none;display:inline-flex;align-items:center;gap:4px;">
            <i class="fa-solid fa-comment-dots"></i> Zalo
          </a>
          <button type="button" onclick="closeNurseChatModal()" style="background:rgba(255,255,255,0.2);border:none;color:#fff;width:32px;height:32px;border-radius:50%;cursor:pointer;font-size:16px;">✕</button>
        </div>
      </div>

      <!-- TIN NHẮN CUỘC TRÒ CHUYỆN -->
      <div id="chatMessagesScrollArea" style="flex:1;overflow-y:auto;padding:16px;background:#f8fafc;display:flex;flex-direction:column;gap:10px;min-height:280px;">
        <div style="text-align:center;font-size:11.5px;color:#94a3b8;margin-bottom:6px;">
          <i class="fa-solid fa-lock"></i> Cuộc hội thoại được mã hóa an toàn trên hệ thống BBCare
        </div>
        <div id="chatMessagesList" style="display:flex;flex-direction:column;gap:10px;">
          <!-- Loaded dynamically -->
        </div>
      </div>

      <!-- KHUNG NHẬP TIN NHẮN -->
      <div style="padding:12px 16px;background:#ffffff;border-top:1px solid #e2e8f0;display:flex;gap:8px;align-items:center;">
        <input type="text" id="chatInputMessage" placeholder="Nhắn tin cho điều dưỡng (bệnh tình, dặn dò, địa chỉ...)" style="flex:1;padding:10px 14px;border:1.5px solid #cbd5e1;border-radius:24px;font-size:13.5px;outline:none;" onkeydown="if(event.key==='Enter')sendCustomerChatMessage()">
        <button type="button" onclick="sendCustomerChatMessage()" style="background:#0284c7;color:#fff;border:none;width:42px;height:42px;border-radius:50%;cursor:pointer;font-size:15px;display:flex;align-items:center;justify-content:center;">
          <i class="fa-solid fa-paper-plane"></i>
        </button>
      </div>

      <!-- FOOTER HƯỚNG DẪN TIẾP TỤC -->
      <div style="background:#f1f5f9;padding:10px 16px;border-top:1px solid #e2e8f0;display:flex;justify-content:space-between;align-items:center;">
        <span style="font-size:12px;color:#64748b;">Sau khi chốt lịch, bấm tiếp tục để hoàn tất địa chỉ nhà:</span>
        <button type="button" onclick="closeNurseChatModal();goStep(4);" style="background:#10b981;color:#fff;border:none;padding:7px 16px;border-radius:8px;font-size:13px;font-weight:800;cursor:pointer;">
          Tiếp tục: Điền địa chỉ ➜
        </button>
      </div>
    </div>`;

  modal.style.display = 'flex';

  // Tự động load tin nhắn và gửi tin nhắn mồi ban đầu nếu cần
  loadChatMessagesAndInitPrompt();

  if (chatPollTimer) clearInterval(chatPollTimer);
  chatPollTimer = setInterval(loadChatMessages, 2000);
}

function closeNurseChatModal() {
  const modal = document.getElementById('nurseCustomerChatModal');
  if (modal) modal.style.display = 'none';
  if (chatPollTimer) clearInterval(chatPollTimer);
}

async function loadChatMessages() {
  if (!currentChatNurse) return;
  const userPhone = B.phone || localStorage.getItem('bbcare_user_phone') || (typeof localStorage !== 'undefined' ? (localStorage.getItem('bbcare_user_phone') || '') : '');
  try {
    const res = await fetch('/api/chat?nurseId=' + encodeURIComponent(currentChatNurse.id) + '&customerPhone=' + encodeURIComponent(userPhone));
    if (res.ok) {
      const list = await res.json();
      renderChatMessagesList(list);
    }
  } catch(e) {}
}

async function loadChatMessagesAndInitPrompt() {
  if (!currentChatNurse) return;
  const userPhone = B.phone || localStorage.getItem('bbcare_user_phone') || (typeof localStorage !== 'undefined' ? (localStorage.getItem('bbcare_user_phone') || '') : '');
  const userName = B.name || localStorage.getItem('bbcare_user_name') || 'Khách hàng BBCare';
  try {
    const res = await fetch('/api/chat?nurseId=' + encodeURIComponent(currentChatNurse.id) + '&customerPhone=' + encodeURIComponent(userPhone));
    if (res.ok) {
      const list = await res.json();
      if (!list || list.length === 0) {
        // Gửi tin nhắn mồi ban đầu
        const serviceName = (WZ_SKILLS.find(s=>s.k===B.service)||{}).n || 'Chăm sóc y tế tại nhà';
        const datesTxt = (B.pickedDates && B.pickedDates.length) ? B.pickedDates.join(', ') : (B.dateStr || '2026-10-13');
        const pName = B.patientName ? B.patientName : 'Bệnh nhân';
        const initialPrompt = 'Chào Điều dưỡng ' + currentChatNurse.name + ', tôi muốn đặt ca ' + serviceName + ' cho ' + pName + (B.patientExactAge ? ' (' + B.patientExactAge + ' tuổi)' : '') + ' vào các ngày ' + datesTxt + '. Khung giờ: ' + getExactShiftTimeText() + '. Điều dưỡng kiểm tra lịch và phản hồi giúp tôi nhé!';

        await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            senderType: 'CUSTOMER',
            senderName: userName,
            senderPhone: userPhone,
            nurseId: currentChatNurse.id,
            customerPhone: userPhone,
            message: initialPrompt,
            messageType: 'TEXT'
          })
        });
        loadChatMessages();
      } else {
        renderChatMessagesList(list);
      }
    }
  } catch(e) {}
}

function renderChatMessagesList(messages) {
  const listEl = document.getElementById('chatMessagesList');
  if (!listEl) return;

  if (!messages || messages.length === 0) {
    listEl.innerHTML = '<div style="text-align:center;color:#94a3b8;font-size:13px;padding:20px;">Chưa có tin nhắn nào. Hãy gửi lời chào đến điều dưỡng!</div>';
    return;
  }

  listEl.innerHTML = messages.map(msg => {
    const isCustomer = msg.senderType === 'CUSTOMER';
    const isOfficial = msg.messageType === 'OFFICIAL_SCHEDULE';

    if (isOfficial) {
      return `
        <div style="background:#ecfdf5;border:2px solid #10b981;border-radius:14px;padding:14px;margin:8px 0;box-shadow:0 4px 12px rgba(16,185,129,0.15);">
          <div style="display:flex;align-items:center;gap:8px;color:#047857;font-weight:800;font-size:14.5px;margin-bottom:8px;">
            <i class="fa-solid fa-circle-check"></i> ĐIỀU DƯỠNG ĐÃ GỬI LỊCH CHÍNH THỨC
          </div>
          <p style="margin:0 0 10px;font-size:13px;color:#065f46;line-height:1.4;">${msg.message}</p>
          <button type="button" class="btn" style="background:#10b981;color:#fff;border:none;padding:8px 16px;border-radius:8px;font-size:13px;font-weight:800;cursor:pointer;width:100%;" onclick="closeNurseChatModal();goStep(4);">
            ✓ XÁC NHẬN VÀO HỒ SƠ ĐẶT CA
          </button>
        </div>`;
    }

    return `
      <div style="display:flex;justify-content:${isCustomer ? 'flex-end' : 'flex-start'};">
        <div style="max-width:80%;padding:10px 14px;border-radius:14px;font-size:13.5px;line-height:1.4;${isCustomer ? 'background:#0284c7;color:#fff;border-bottom-right-radius:2px;' : 'background:#ffffff;color:#1e293b;border:1px solid #e2e8f0;border-bottom-left-radius:2px;'}">
          <div style="font-size:10.5px;opacity:0.8;margin-bottom:2px;font-weight:700;">${msg.senderName || (isCustomer ? 'Bạn' : 'Điều dưỡng')} · ${(msg.createdAt || '').slice(11, 16)}</div>
          <div>${msg.message}</div>
        </div>
      </div>`;
  }).join('');

  const scrollArea = document.getElementById('chatMessagesScrollArea');
  if (scrollArea) scrollArea.scrollTop = scrollArea.scrollHeight;
}

async function sendCustomerChatMessage() {
  const inp = document.getElementById('chatInputMessage');
  if (!inp || !currentChatNurse) return;
  const text = inp.value.trim();
  if (!text) return;

  const userPhone = B.phone || localStorage.getItem('bbcare_user_phone') || (typeof localStorage !== 'undefined' ? (localStorage.getItem('bbcare_user_phone') || '') : '');
  const userName = B.name || localStorage.getItem('bbcare_user_name') || 'Khách hàng BBCare';

  inp.value = '';

  try {
    await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        senderType: 'CUSTOMER',
        senderName: userName,
        senderPhone: userPhone,
        nurseId: currentChatNurse.id,
        customerPhone: userPhone,
        message: text,
        messageType: 'TEXT'
      })
    });
    loadChatMessages();
  } catch(err) {
    console.warn('Lỗi gửi tin nhắn:', err);
  }
}

function removeVietnameseTones(str) {
  if (!str) return '';
  str = str.replace(/à|á|ạ|ả|ã|â|ầ|ấ|ậ|ẩ|ẫ|ă|ằ|ắ|ặ|ẳ|ẵ/g, 'a');
  str = str.replace(/è|é|ẹ|ẻ|ẽ|ê|ề|ế|ệ|ể|ễ/g, 'e');
  str = str.replace(/ì|í|ị|ỉ|ĩ/g, 'i');
  str = str.replace(/ò|ó|ọ|ỏ|õ|ô|ồ|ố|ộ|ổ|ỗ|ơ|ờ|ớ|ợ|ở|ỡ/g, 'o');
  str = str.replace(/ù|ú|ụ|ủ|ũ|ư|ừ|ứ|ự|ử|ữ/g, 'u');
  str = str.replace(/ỳ|ý|ỵ|ỷ|ỹ/g, 'y');
  str = str.replace(/đ/g, 'd');
  str = str.replace(/À|Á|Ạ|Ả|Ã|Â|Ầ|Ấ|Ậ|Ẩ|Ẫ|Ă|Ằ|Ắ|Ặ|Ẳ|Ẵ/g, 'A');
  str = str.replace(/È|É|Ẹ|Ẻ|Ẽ|Ê|Ề|Ế|Ệ|Ể|Ễ/g, 'E');
  str = str.replace(/Ì|Í|Ị|Ỉ|Ĩ/g, 'I');
  str = str.replace(/Ò|Ó|Ọ|Ỏ|Õ|Ô|Ồ|Ố|Ộ|Ổ|Ỗ|Ơ|Ờ|Ớ|Ợ|Ở|Ỡ/g, 'O');
  str = str.replace(/Ù|Ú|Ụ|Ủ|Ũ|Ư|Ừ|Ứ|Ự|Ử|Ữ/g, 'U');
  str = str.replace(/Ỳ|Ý|Ỵ|Ỷ|Ỹ/g, 'Y');
  str = str.replace(/Đ/g, 'D');
  return str.toLowerCase().trim();
}

/* =========================================================
   3. BẢNG TÍNH GIÁ WIZARD ĐẶT CA
========================================================= */
function ymd(off){const d=new Date();d.setDate(d.getDate()+off);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;}
function dmy(s){return s?s.split('-').reverse().join('/'):'';}

if (typeof window !== 'undefined') {
  window.ymd = ymd;
  window.dmy = dmy;
}

function goToCustomerSchedule() {
  const targetDate = (typeof localStorage !== 'undefined') ? localStorage.getItem('bbcare_latest_booked_date') : null;
  if (targetDate) {
    if (typeof selectedProfDate !== 'undefined') selectedProfDate = targetDate;
    const p = targetDate.split('-');
    if (p.length === 3) {
      if (typeof profCalYear !== 'undefined') profCalYear = parseInt(p[0], 10);
      if (typeof profCalMonth !== 'undefined') profCalMonth = parseInt(p[1], 10) - 1;
    }
  }
  if (typeof resetBooking === 'function') resetBooking();
  if (typeof renderStep === 'function') renderStep();
  if (typeof navigateTo === 'function') navigateTo('profilePage');
  if (typeof renderProfilePage === 'function') renderProfilePage(true);
}
window.goToCustomerSchedule = goToCustomerSchedule;

function resetBooking(initialSkillKey = null){
  hideErr();
  const isAn = (typeof isDefaultDemoUser === 'function') ? isDefaultDemoUser() : false;
  let defaultDist = isAn ? 'Liên Chiểu' : 'Hải Châu';
  let defaultAddr = isAn ? 'Lô 02-B2-05 Hoàng Trung Thông, Q. Liên Chiểu, Đà Nẵng' : '';
  let defaultName = isAn ? 'Nguyễn Văn An' : '';
  let defaultPhone = isAn ? '0908786168' : '';
  let defaultPayment = 'VIETQR';
  
  if (typeof localStorage !== 'undefined') {
    const uName = localStorage.getItem('bbcare_user_name') || localStorage.getItem('bbcare_client_name') || localStorage.getItem('bbcare_customer_persistent_name') || localStorage.getItem('loggedUserName') || (typeof currentUser !== 'undefined' && currentUser ? currentUser.name : '');
    if (uName && !uName.startsWith('ĐD.') && !uName.startsWith('BS.')) defaultName = uName;
    const uPhone = localStorage.getItem('bbcare_user_phone') || localStorage.getItem('bbcare_client_phone') || localStorage.getItem('loggedUserPhone') || (typeof currentUser !== 'undefined' && currentUser ? currentUser.phone : '');
    if (uPhone) defaultPhone = uPhone;
    const uAddr = localStorage.getItem('bbcare_user_addr') || localStorage.getItem('bbcare_client_addr');
    if (uAddr) defaultAddr = uAddr;
    defaultPayment = localStorage.getItem('bbcare_user_payment') || defaultPayment;
  }
  
  const chosenSkills = initialSkillKey ? [initialSkillKey] : [];
  
  Object.assign(B,{
    step:1, selectedSkillKeys:chosenSkills, patient:['WALK'], 
    patientAgeGroup:'ELDER', patientExactAge:'', medicalHistory:'',
    patientName: (typeof defaultPatientName !== 'undefined' ? defaultPatientName : ''), patientExactAge: (typeof defaultExactAge !== 'undefined' ? defaultExactAge : ''), isSamePerson:false,
    timingMode:'preset', shiftKey:'CA_2H', shiftChosen:false,
    timeDropdownOpen:false, timeActiveTab:'preset',
    step2Tab:'shift', tab2Open:false,
    customStartTime:'08:00', customEndTime:'12:00', timeMode:'', pickedDates: [], calMonth:new Date().getMonth(), calYear:new Date().getFullYear(), dateStr:'', customDays:3,
    selectedDaysOfWeek:[1,3,5], weekDuration: 1, monthModeType:'full30',
    monthDuration: 1,
    customMonthDaysCount:20,
    cardType:'VISA', cardBank:'VCB',
    cardNumber:'', cardHolder:'', cardExpiry:'', cardCvv:'', atmNumber:'', atmHolder:'',
    disc:0, nurseSelectMode:'landing', nurseId:null, selectedNurseIds:[], nurseAssignments:{}, place:'HOME', paymentMethod:defaultPayment, saveToAccount:true,
    name:defaultName, phone:defaultPhone, addr:defaultAddr, district:defaultDist, userCoords:null, notes:'', code:'',
    paymentStatus:'UNPAID',
    nurseAcceptedForThisBooking:false, officialScheduleConfirmed:false, confirmedScheduleDate:null, confirmedScheduleSlot:null, confirmedNurseNotes:null, confirmedScheduleDaysJson:null, confirmedShiftCount:null, step4StartTime:0
  });
  window._step5TransferConfirmed = false;
  window._step5TransferConfirmedCode = null;
  window._step5CodConfirmed = false;
  window._livePayOSData = null;
  window._payosLoading = false;
}

const DISTRICT_COORDS = {
  'Liên Chiểu': { lat: 16.0680, lng: 108.1500 },
  'Hải Châu': { lat: 16.0600, lng: 108.2200 },
  'Thanh Khê': { lat: 16.0630, lng: 108.1850 },
  'Sơn Trà': { lat: 16.0900, lng: 108.2400 },
  'Ngũ Hành Sơn': { lat: 16.0150, lng: 108.2500 },
  'Cẩm Lệ': { lat: 16.0200, lng: 108.1900 }
};

function calculateDistanceKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
            Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
            Math.sin(dLon/2) * Math.sin(dLon/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return parseFloat((R * c).toFixed(1));
}

function getNursesSortedByDistance() {
  const userDistrict = B.district || 'Liên Chiểu';
  const userPos = B.userCoords || DISTRICT_COORDS[userDistrict] || DISTRICT_COORDS['Liên Chiểu'];

  return NURSES_DATABASE.map(n => {
    let dist = 1.0;
    if (n.lat && n.lng && userPos) {
      dist = calculateDistanceKm(userPos.lat, userPos.lng, n.lat, n.lng);
      if (n.district === userDistrict && dist < 1.0) dist = 0.8;
      if (dist === 0) dist = 0.8;
    } else {
      dist = n.district === userDistrict ? 0.8 : 4.5;
    }
    const etaMins = Math.round(15 + dist * 2.5);
    return { ...n, distanceKm: dist, etaMins: etaMins, isSameDistrict: n.district === userDistrict };
  }).sort((a, b) => a.distanceKm - b.distanceKm);
}

function changeUserDistrict(district) {
  B.district = district;
  B.userCoords = DISTRICT_COORDS[district];
  if (!B.addr || B.addr.includes('Đà Nẵng')) {
    B.addr = `Quận ${district}, TP. Đà Nẵng`;
  }
  renderStep();
}

function detectUserLocation() {
  if (navigator.geolocation) {
    navigator.geolocation.getCurrentPosition(
      pos => {
        B.userCoords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        let closestDistrict = 'Liên Chiểu';
        let minDist = 9999;
        for (let [distName, coords] of Object.entries(DISTRICT_COORDS)) {
          let d = calculateDistanceKm(pos.coords.latitude, pos.coords.longitude, coords.lat, coords.lng);
          if (d < minDist) { minDist = d; closestDistrict = distName; }
        }
        B.district = closestDistrict;
        alert(`📍 Đã định vị thành công! Vị trí của bạn gần ${closestDistrict} (Đà Nẵng). Đội ngũ y tá đã được tự động sắp xếp theo khoảng cách gần bạn nhất.`);
        renderStep();
      },
      err => {
        alert('Không thể lấy vị trí tự động từ trình duyệt. Bạn có thể chọn quận trực tiếp trong danh sách!');
      }
    );
  } else {
    alert('Trình duyệt không hỗ trợ định vị GPS!');
  }
}

function nurseObj(){
  if (typeof syncCustomerNursesWithCustomProfiles === 'function') {
    try { syncCustomerNursesWithCustomProfiles(); } catch(_) {}
  }
  const found = (typeof NURSES_DATABASE !== 'undefined' && Array.isArray(NURSES_DATABASE))
    ? NURSES_DATABASE.find(n => n.id === B.nurseId)
    : null;
  if (found && typeof matchingNursesCache !== 'undefined' && Array.isArray(matchingNursesCache)) {
    const matched = matchingNursesCache.find(x => x.nurse && x.nurse.id === B.nurseId);
    if (matched && matched.nurse && matched.nurse.phone) {
      found.phone = matched.nurse.phone;
    }
  }
  if (found) {
    try {
      const rawCustom = localStorage.getItem('bbcare_nurse_custom_profiles');
      if (rawCustom) {
        const customMap = JSON.parse(rawCustom);
        if (customMap && customMap[found.id] && customMap[found.id].phone) {
          found.phone = customMap[found.id].phone;
        }
      }
    } catch(_) {}
  }
  return found;
}

function isOnlyHoiLyOrSinhHieuSelected(){
  if(B.selectedSkillKeys.length === 0) return false;
  return B.selectedSkillKeys.every(k => {
    const s = WZ_SKILLS.find(item => item.k === k);
    return s && s.allows24h === true;
  });
}

function parseTimeStrToHours(tStr) {
  if (!tStr) return 8.0;
  const parts = String(tStr).split(':');
  return parseFloat(parts[0]) + (parseFloat(parts[1] || 0) / 60);
}

function getPrimaryHourlyRate() {
  const selectedKeys = Array.isArray(B.selectedSkillKeys) ? B.selectedSkillKeys : [];
  if (selectedKeys.length > 0 && typeof WZ_SKILLS !== 'undefined') {
    const primarySkill = WZ_SKILLS.find(s => s.k === selectedKeys[0]);
    if (primarySkill) {
      if (primarySkill.hourlyRate) return Number(primarySkill.hourlyRate);
      if (primarySkill.basePrice) return Math.round(Number(primarySkill.basePrice) / 2);
    }
  }
  return 120000;
}
if (typeof window !== 'undefined') {
  window.getPrimaryHourlyRate = getPrimaryHourlyRate;
}

function calculateBookingPrice(overrideMode = null, overrideDays = null){
  const selectedKeys = Array.isArray(B.selectedSkillKeys) ? B.selectedSkillKeys : [];
  const primarySkill = selectedKeys.length > 0 ? WZ_SKILLS.find(s => s.k === selectedKeys[0]) : null;
  const primaryHourlyRate = getPrimaryHourlyRate();

  const serviceBreakdown = [];

  // 1. TÍNH TIỀN CA DỰA VÀO ĐƠN GIÁ THEO GIỜ CỦA DỊCH VỤ NHÂN VỚI THỜI LƯỢNG CA (durHours * primaryHourlyRate)
  let shiftPrice = 0;
  let shiftName = '';
  let durHours = 2.0;
  let totalDays = 0, discountPercent = 0;

  if (B.timingMode === 'custom') {
    const startH = parseTimeStrToHours(B.customStartTime || '08:30');
    const endH = parseTimeStrToHours(B.customEndTime || '10:30');
    durHours = Math.max(1.0, Math.round((endH - startH) * 10) / 10);
    if (durHours <= 0) durHours = 1.0;
    shiftName = `Tự chọn (${B.customStartTime || '08:30'} – ${B.customEndTime || '10:30'} · ${durHours}h)`;
    shiftPrice = Math.round(durHours * primaryHourlyRate);
  } else if (!B.shiftChosen) {
    shiftName = 'Chưa chọn ca';
    shiftPrice = 0;
  } else {
    const shift = (typeof SHIFTS_DATA !== 'undefined' && SHIFTS_DATA[B.shiftKey]) ? SHIFTS_DATA[B.shiftKey] : (SHIFTS_DATA ? SHIFTS_DATA.CA_2H : {});
    shiftName = shift.timeRange ? shift.timeRange : (shift.name || '07:00 – 09:00');
    durHours = (shift && shift.durationHours) ? Number(shift.durationHours) : 2.0;
    shiftPrice = Math.round(durHours * primaryHourlyRate);
  }

  if (primarySkill && shiftPrice > 0) {
    serviceBreakdown.push({ name: `${primarySkill.n} (${shiftName} · ${durHours} tiếng)`, price: shiftPrice });
  } else if (primarySkill) {
    serviceBreakdown.push({ name: `${primarySkill.n} (Đơn giá ${fmt(primaryHourlyRate)}đ/giờ)`, price: 0 });
  }

  // Phụ thu vật tư nếu khách chọn thêm kỹ thuật phụ thứ 2, thứ 3
  let additionalSkillsFee = 0;
  if (selectedKeys.length > 1) {
    for (let i = 1; i < selectedKeys.length; i++) {
      const sk = WZ_SKILLS.find(s => s.k === selectedKeys[i]);
      if (sk) {
        const fee = Math.round((sk.hourlyRate || 100000) * 0.4); // 40% phụ phí vật tư tiêu hao
        additionalSkillsFee += fee;
        serviceBreakdown.push({ name: sk.n + ' (Vật tư phụ)', price: fee });
      }
    }
  }

  // 2. TÍNH SỐ BUỔI VÀ ÁP DỤNG CHIẾT KHẤU ĐỒNG BỘ TỪ ADMIN
  const mode = overrideMode || B.timeMode;
  const cfg = (typeof getSystemDiscountConfig === 'function') ? getSystemDiscountConfig() : { week: 8, month: 15, tier3: 5 };

  if (!mode) {
    totalDays = 0;
    discountPercent = 0;
  } else if (B.shiftKey === 'CA_24H' && B.timingMode === 'preset') {
    totalDays = 1;
    discountPercent = 0;
  } else {
    if (mode === 'week') {
      const daysCount = (B.selectedDaysOfWeek && B.selectedDaysOfWeek.length > 0) ? B.selectedDaysOfWeek.length : 3;
      const weeksCount = Math.max(1, parseInt(B.weekDuration) || 1);
      totalDays = daysCount * weeksCount;
      discountPercent = (cfg.week || 8) / 100;
    } else if (mode === 'month') {
      const numMonths = Math.min(3, Math.max(1, parseInt(B.monthDuration) || 1));
      if (B.monthModeType === 'full30') {
        totalDays = 30 * numMonths;
      } else {
        totalDays = (Number(B.customMonthDaysCount) || 20) * numMonths;
      }
      discountPercent = (cfg.month || 15) / 100;
    } else if (mode === 'custom') {
      totalDays = (overrideDays !== null && overrideDays !== undefined) ? overrideDays : (B.pickedDates ? B.pickedDates.length : 0);
      if (totalDays >= 30) discountPercent = (cfg.month || 15) / 100;
      else if (totalDays >= 7) discountPercent = (cfg.week || 8) / 100;
      else if (totalDays >= 3) discountPercent = (cfg.tier3 || 5) / 100;
    }
  }

  const dailyUnitCost = shiftPrice + additionalSkillsFee;
  const rawTotal = dailyUnitCost * totalDays;
  const discountAmount = Math.round(rawTotal * discountPercent);
  const finalTotal = rawTotal - discountAmount;

  return {
    serviceBreakdown,
    servicesTotal: additionalSkillsFee,
    shiftPrice,
    shiftName,
    dailyUnitCost,
    totalDays,
    rawTotal,
    discountPercent,
    discountAmount,
    finalTotal
  };
}

function openBooking(skillKey, targetDate){
  if (typeof isCustomerAuthenticated === 'function' && !isCustomerAuthenticated()) {
    if (typeof showToast === 'function') {
      showToast('Vui lòng đăng nhập tài khoản khách hàng để đặt ca y tá điều dưỡng!', 'warning');
    } else {
      alert('Vui lòng đăng nhập tài khoản khách hàng để đặt ca y tá điều dưỡng!');
    }
    const targetUrl = '/login?redirect=booking' + (skillKey ? ('&skill=' + encodeURIComponent(skillKey)) : '');
    setTimeout(() => {
      window.location.href = targetUrl;
    }, 300);
    return;
  }
  if (typeof checkAuthBeforeAction === 'function') {
    if (!checkAuthBeforeAction('Vui lòng đăng ký hoặc đăng nhập tài khoản để đặt ca y tá điều dưỡng!')) return;
  }
  const dateToUse = targetDate || (targetDate === null ? null : B.dateStr);
  if(Number(B.step) >= 3 || !B.selectedSkillKeys || !B.selectedSkillKeys.length || targetDate){
    resetBooking(skillKey || null);
    if (dateToUse) {
      B.dateStr = dateToUse;
      B.pickedDates = [dateToUse];
      B.timeMode = 'custom';
      const p = String(dateToUse).split('-');
      if (p.length === 3) {
        B.calYear = parseInt(p[0], 10);
        B.calMonth = parseInt(p[1], 10) - 1;
      }
      if (typeof getWeekOffsetFromToday === 'function') {
        B.weekStripOffset = getWeekOffsetFromToday(dateToUse);
      }
    }
    renderStep();
  } else if (skillKey && !B.selectedSkillKeys.includes(skillKey)) {
    B.selectedSkillKeys = [skillKey];
    renderStep();
  }
  loadServiceDetail('dieuduong');
  setTimeout(()=>scrollToEl('bookingSection'),100);
}

function loadServiceDetail(key){
  const d = SERVICES_DATA[key] || SERVICES_DATA.dieuduong;
  if ($('detailBannerTitle')) $('detailBannerTitle').innerHTML = d.bannerTitle;
  if ($('detailMainTitle')) $('detailMainTitle').innerText = d.title;
  if ($('detailMainContent')) $('detailMainContent').innerHTML = d.content;
  navigateTo('serviceDetailPage');
}

function renderSteps(){
  const curStep = Number(B.step) || 1;
  document.querySelectorAll('#wzSteps li').forEach(li=>{
    const n = Number(li.dataset.step);
    li.className = (n === curStep) ? 'active' : (n < curStep ? 'done' : '');
  });
  const nav = $('wzNav');
  if (nav) {
    if (curStep >= 5) {
      nav.classList.add('is-hidden');
      nav.style.setProperty('display', 'none', 'important');
    } else {
      nav.classList.remove('is-hidden');
      nav.style.removeProperty('display');
      nav.style.display = 'flex';
      const bk = $('wzBack');
      if (bk) bk.style.visibility = B.step === 1 ? 'hidden' : 'visible';
      const nx = $('wzNext');
      if (nx) {
        if (B.step === 4) {
          if (!B.officialScheduleConfirmed) {
            nx.disabled = true;
            nx.style.opacity = '0.65';
            nx.style.cursor = 'not-allowed';
            nx.innerHTML = '<i class="fa-solid fa-hourglass-half fa-spin"></i> Đang chờ Điều dưỡng gửi lịch chính thức...';
          } else {
            nx.disabled = false;
            nx.style.opacity = '1';
            nx.style.cursor = 'pointer';
            nx.textContent = 'Chốt lịch & Tiếp tục thanh toán';
          }
        } else {
          nx.disabled = false;
          nx.style.opacity = '1';
          nx.style.cursor = 'pointer';
          nx.textContent = WZ_NEXT[B.step-1] || '';
        }
        nx.classList.toggle('final', B.step === 4);
        if ((B.step === 3 && B.nurseSelectMode === 'landing') || (B.step === 4 && B.nurseSelectMode === 'auto')) {
          nx.style.display = 'none';
        } else {
          nx.style.display = '';
        }
      }
    }
  }
}

function firstWeekDay(){
  return [1,2,3,4,5,6,0].find(d=>B.selectedDaysOfWeek.includes(d));
}
function dowOf(str){ return new Date(str+'T00:00:00').getDay(); }
function nextDatesOfWeekday(wd,count){
  const out=[]; for(let i=0;i<120 && out.length<count;i++){ const s=ymd(i); if(dowOf(s)===wd) out.push(s); } return out;
}
function weekdayLabel(wd){ return wd===0?'Chủ Nhật':'Thứ '+(wd+1); }
function isWeekMode(){ return B.timeMode==='week' && !(B.shiftKey==='CA_24H' && B.timingMode==='preset'); }
function skillsSum(){return B.selectedSkillKeys.reduce((t,k)=>t+((WZ_SKILLS.find(x=>x.k===k)||{}).basePrice||0),0);}

const CUSTOM_START_TIMES = [
  '06:30', '07:00', '07:30', '08:00', '08:30', '09:00', '09:30', '10:00', '10:30',
  '13:00', '13:30', '14:00', '14:30', '15:00', '15:30', '16:00', '16:30', '17:00',
  '18:00', '18:30', '19:00', '19:30', '20:00'
];

function customStartTimeOptions(sel) {
  return CUSTOM_START_TIMES.map(t => `<option value="${t}" ${t === sel ? 'selected' : ''}>${t}</option>`).join('');
}

function addHoursToTimeStr(timeStr, hours) {
  const [h, m] = (timeStr || '08:30').split(':').map(Number);
  const totalMin = h * 60 + (m || 0) + Math.round(Number(hours || 2) * 60);
  const endH = Math.floor(totalMin / 60) % 24;
  const endM = totalMin % 60;
  return `${String(endH).padStart(2, '0')}:${String(endM).padStart(2, '0')}`;
}

function getDefaultDurationForSelectedSkills() {
  const keys = Array.isArray(B.selectedSkillKeys) ? B.selectedSkillKeys : [];
  if (keys.some(k => k === 'ho_tro_oxy' || k === 'ho_ly_sinh_hoat')) return 4;
  if (keys.some(k => k === 'cho_an_sonde' || k === 'phuc_hoi')) return 2;
  if (keys.some(k => k === 'thay_bang' || k === 'truyen_dich')) return 1;
  return 2;
}

function timeOptions(sel){
  let o='';
  for(let m=0;m<1440;m+=30){ const t=String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0'); o+=`<option value="${t}" ${t===sel?'selected':''}>${t}</option>`; }
  return o;
}
function openNurseProfileModal(nurseId) {
  if (typeof syncCustomerNursesWithCustomProfiles === 'function') {
    try { syncCustomerNursesWithCustomProfiles(); } catch(_) {}
  }
  const n = (typeof NURSES_DATABASE !== 'undefined' ? NURSES_DATABASE.find(x => x.id === nurseId) : null) || {};
  if (!n || !n.id) return;
  if (typeof matchingNursesCache !== 'undefined' && Array.isArray(matchingNursesCache)) {
    const matched = matchingNursesCache.find(x => x.nurse && x.nurse.id === nurseId);
    if (matched && matched.nurse && matched.nurse.phone) n.phone = matched.nurse.phone;
  }
  try {
    const rawCustom = localStorage.getItem('bbcare_nurse_custom_profiles');
    if (rawCustom) {
      const customMap = JSON.parse(rawCustom);
      if (customMap && customMap[nurseId] && customMap[nurseId].phone) n.phone = customMap[nurseId].phone;
    }
  } catch(_) {}
  const nursePhone = n.phone || '0905 678 899';
  const av = $('modalNurseAvatar'); if(av) av.src = (n.id && ['hong', 'ha', 'mai', 'minh', 'quan', 'thao', 'bao', 'lan'].includes(n.id)) ? `/images/nurses/nurse_${n.id}.jpg` : (n.avatar || '/images/nurses/nurse_hong.jpg');
  const nm = $('modalNurseName'); if(nm) nm.textContent = n.name || n.fullName || 'Điều dưỡng BBCare';
  const sp = $('modalNurseSpec'); if(sp) sp.textContent = n.spec || n.specialty || 'Chăm sóc y tế tại nhà';
  const age = n.age || (n.id === 'hong' ? 32 : n.id === 'minh' ? 35 : n.id === 'mai' ? 29 : n.id === 'lan' ? 30 : n.id === 'quan' ? 38 : n.id === 'ha' ? 31 : n.id === 'thao' ? 28 : n.id === 'bao' ? 33 : 30);
  const ex = $('modalNurseExp'); if(ex) ex.innerHTML = `<strong>${age} tuổi</strong> · <i class="fa-solid fa-briefcase"></i> ${n.exp || '7 năm kinh nghiệm'} · <i class="fa-solid fa-location-dot"></i> Khu vực ${n.district || 'Đà Nẵng'} · <strong style="color:#0369a1;">SĐT: <span id="modalNursePhoneVal">${escapeHtml(nursePhone)}</span></strong>`;
  fetch('/api/nurses/' + encodeURIComponent(nurseId)).then(r => r.ok ? r.json() : null).then(apiN => {
    if (apiN && apiN.phone) {
      n.phone = apiN.phone;
      const phEl = document.getElementById('modalNursePhoneVal');
      if (phEl) phEl.textContent = apiN.phone;
    }
  }).catch(() => {});
  const cr = $('modalNurseCerts'); if(cr) cr.textContent = n.certs || 'Cử nhân Điều dưỡng ĐH Y Dược Đà Nẵng, Chứng chỉ Cấp cứu Ngoại viện';
  const sk = $('modalNurseSkills'); if(sk) sk.textContent = n.skills || 'Chăm sóc vết mổ khó, vận hành oxy/máy thở, truyền dịch y khoa, phục hồi sau tai biến';
  const rv = $('modalNurseReview'); if(rv) rv.textContent = n.topReview || '"Điều dưỡng phục vụ rất chu đáo, nhẹ nhàng, gia đình hoàn toàn an tâm."';
  const btn = $('modalSelectBtn');
  if(btn){
    btn.onclick = () => {
      selectNurse(n.id);
      closeModal('nurseProfileModal');
    };
  }
  openModal('nurseProfileModal');
}

let timeModalActiveTab = 'preset';

function openUnifiedTimeModal(tab = 'preset') {
  timeModalActiveTab = tab;
  renderUnifiedTimeModalContent();
  openModal('timePickerModal');
}

function switchTimeModalTab(tab) {
  timeModalActiveTab = tab;
  renderUnifiedTimeModalContent();
}

function renderUnifiedTimeModalContent() {
  const isPreset = timeModalActiveTab === 'preset';
  const tabPreset = $('tabBtnPreset');
  const tabCustom = $('tabBtnCustom');
  if (tabPreset) tabPreset.classList.toggle('active', isPreset);
  if (tabCustom) tabCustom.classList.toggle('active', !isPreset);

  const body = $('timePickerModalBody');
  if (!body) return;

  if (isPreset) {
    const allow24h = isOnlyHoiLyOrSinhHieuSelected();
    const groups = [
      ['Buổi sáng', ['CA_2H', 'CA_2H_2', 'CA_5H']],
      ['Buổi chiều', ['CA_2H_3', 'CA_2H_4', 'CA_5H_2']],
      ['Buổi tối', ['CA_TOI_1', 'CA_TOI_2', 'CA_5H_3']],
      ['Trực đêm & Trọn gói', ['CA_DEM', 'CA_24H']]
    ];

    let html = `<div class="modal-shifts-scroll">`;
    html += groups.map(([title, keys]) => {
      const full = title.includes('Trọn gói') || title.includes('Trực đêm');
      const tiles = keys.filter(k => SHIFTS_DATA[k] && (allow24h || !SHIFTS_DATA[k].is24hOnly)).map(k => {
        const c = SHIFTS_DATA[k];
        const isSel = B.timingMode === 'preset' && B.shiftChosen && B.shiftKey === k;
        return `
        <button type="button" class="shift-tile-modal ${isSel ? 'sel' : ''}" onclick="selectShiftFromModal('${k}')" style="padding: 12px 8px; text-align: center;">
          <div class="stm-title" style="font-size: 15px; font-weight: 800; color: #0f172a; display: flex; align-items: center; justify-content: center; gap: 6px;">
            <i class="fa-regular fa-clock" style="color: #0284c7; font-size: 13.5px;"></i> ${c.timeRange || c.name}
          </div>
          <div class="stm-price" style="font-size: 14px; font-weight: 850; color: #dc2626; margin-top: 6px;">${fmt(Math.round(Number(c.durationHours || 2) * getPrimaryHourlyRate()))}đ / ${c.unit || 'ca'}</div>
        </button>`;
      }).join('');
      return `
        <div class="shift-modal-group">
          <div class="shift-modal-group-title" style="font-size:13.5px;font-weight:800;color:#0f172a;display:flex;align-items:center;gap:6px;margin:12px 0 6px;">
            <i class="fa-solid fa-layer-group" style="color:#0284c7;font-size:12px;"></i> ${title}
          </div>
          <div class="shift-modal-tiles-grid">${tiles}</div>
        </div>`;
    }).join('');
    html += `</div>`;
    body.innerHTML = html;
  } else {
    const defaultDur = getDefaultDurationForSelectedSkills();
    const curDur = Number(B.customDuration || defaultDur);
    const startVal = B.customStartTime || '08:30';
    const endVal = B.customEndTime || addHoursToTimeStr(startVal, curDur);

    body.innerHTML = `
      <div class="modal-custom-time-container" style="padding: 6px 2px;">
        <div class="modal-custom-inputs-row" style="display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin-bottom: 16px;">
          <div class="modal-custom-field">
            <label style="font-weight: 700; font-size: 13px; color: #334155; display: block; margin-bottom: 6px;">
              <i class="fa-regular fa-clock" style="color: #0284c7;"></i> Giờ bắt đầu:
            </label>
            <select id="modalCustomStart" class="form-control modal-select-time" onchange="updateCustomTimeModalPreview()" style="width: 100%; padding: 10px 12px; border-radius: 10px; border: 1.5px solid #cbd5e1; font-weight: 700; font-size: 14px; color: #0f172a; background: #fff;">
              ${customStartTimeOptions(startVal)}
            </select>
          </div>

          <div class="modal-custom-field">
            <label style="font-weight: 700; font-size: 13px; color: #334155; display: block; margin-bottom: 6px;">
              <i class="fa-solid fa-stopwatch" style="color: #0284c7;"></i> Thời lượng ca:
            </label>
            <select id="modalCustomDuration" class="form-control modal-select-time" onchange="updateCustomTimeModalPreview()" style="width: 100%; padding: 10px 12px; border-radius: 10px; border: 1.5px solid #cbd5e1; font-weight: 700; font-size: 14px; color: #0f172a; background: #fff;">
              <option value="1" ${curDur === 1 ? 'selected' : ''}>1 Giờ</option>
              <option value="2" ${curDur === 2 ? 'selected' : ''}>2 Giờ</option>
              <option value="3" ${curDur === 3 ? 'selected' : ''}>3 Giờ</option>
              <option value="4" ${curDur === 4 ? 'selected' : ''}>4 Giờ</option>
              <option value="8" ${curDur === 8 ? 'selected' : ''}>8 Giờ</option>
            </select>
          </div>
        </div>

        <!-- PREVIEW KHUNG GIỜ VÀ GIÁ TIỀN -->
        <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 14px 18px; margin-bottom: 18px; display: flex; align-items: center; justify-content: space-between;">
          <div>
            <div style="font-size: 11px; font-weight: 700; color: #64748b; text-transform: uppercase;">Khung giờ:</div>
            <div id="modalCustomTimeRangePreview" style="font-size: 16px; font-weight: 900; color: #0284c7; margin-top: 2px;">
              ${startVal} – ${endVal}
            </div>
          </div>
          <div style="text-align: right;">
            <div style="font-size: 11px; font-weight: 700; color: #64748b; text-transform: uppercase;">Giá tạm tính:</div>
            <div id="modalCustomPriceValue" style="font-size: 16px; font-weight: 900; color: #dc2626; margin-top: 2px;">
              Đang tính...
            </div>
          </div>
        </div>

        <button type="button" class="btn-card modal-confirm-btn" onclick="confirmCustomTimeFromModal()" style="width: 100%; padding: 13px; border-radius: 10px; background: #0284c7; color: #fff; font-weight: 800; font-size: 14px; border: none; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 8px;">
          <i class="fa-solid fa-check"></i> XÁC NHẬN CHỌN KHUNG GIỜ NÀY
        </button>
      </div>`;

    setTimeout(updateCustomTimeModalPreview, 50);
  }
}

function selectShiftFromModal(k) {
  if (B.shiftChosen && B.shiftKey === k && B.timingMode === 'preset') {
    B.shiftChosen = false;
    B.shiftKey = '';
  } else {
    B.shiftKey = k;
    B.timingMode = 'preset';
    B.shiftChosen = true;
  }
  B.timeDropdownOpen = false;
  B.step2Tab = 'date';
  closeModal('timePickerModal');
  renderStep();
}

function updateCustomTimeModalPreview() {
  const sEl = document.getElementById('modalCustomStart');
  const durEl = document.getElementById('modalCustomDuration');
  const outTimeEl = document.getElementById('modalCustomTimeRangePreview');
  const outPriceEl = document.getElementById('modalCustomPriceValue');
  if (!sEl || !durEl) return;

  const sVal = sEl.value || '08:30';
  const durVal = Number(durEl.value || 2);
  const endVal = addHoursToTimeStr(sVal, durVal);

  if (outTimeEl) {
    outTimeEl.innerText = `${sVal} – ${endVal}`;
  }

  const selectedKeys = Array.isArray(B.selectedSkillKeys) ? B.selectedSkillKeys : [];
  const primarySkill = selectedKeys.length > 0 ? WZ_SKILLS.find(s => s.k === selectedKeys[0]) : null;
  const rate = (primarySkill && primarySkill.hourlyRate) ? primarySkill.hourlyRate : 120000;
  const total = Math.round(durVal * rate);

  if (outPriceEl) {
    outPriceEl.innerText = `${total.toLocaleString('vi-VN')}đ / buổi`;
  }
}
if (typeof window !== 'undefined') {
  window.updateCustomTimeModalPreview = updateCustomTimeModalPreview;
}

function confirmCustomTimeFromModal() {
  const s = $('modalCustomStart');
  const durEl = $('modalCustomDuration');
  const durVal = Number(durEl ? durEl.value : 2);
  const startVal = s ? s.value : '08:30';
  const endVal = addHoursToTimeStr(startVal, durVal);

  B.customStartTime = startVal;
  B.customEndTime = endVal;
  B.customDuration = durVal;
  B.timingMode = 'custom';
  B.shiftChosen = true;
  B.timeDropdownOpen = false;
  B.step2Tab = 'date';
  closeModal('timePickerModal');
  renderStep();
}

function openShiftPickerModal() { openUnifiedTimeModal('preset'); }
function openCustomTimePickerModal() { openUnifiedTimeModal('custom'); }
function openShiftModal() { openUnifiedTimeModal('preset'); }
if (typeof window !== 'undefined') {
  window.openUnifiedTimeModal = openUnifiedTimeModal;
  window.switchTimeModalTab = switchTimeModalTab;
  window.renderUnifiedTimeModalContent = renderUnifiedTimeModalContent;
  window.selectShiftFromModal = selectShiftFromModal;
  window.confirmCustomTimeFromModal = confirmCustomTimeFromModal;
  window.openShiftPickerModal = openShiftPickerModal;
  window.openCustomTimePickerModal = openCustomTimePickerModal;
  window.openShiftModal = openShiftModal;
  window.openNurseProfileModal = openNurseProfileModal;
}
function buildCalendarDayHoverPopupHtml(curDateStr, apptsInDay, isDraftNew, colIdx, rowIdx, isPast) {
  const parts = String(curDateStr || '').split('-');
  const dmyLabel = parts.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0]}` : curDateStr;
  const hasAppts = Array.isArray(apptsInDay) && apptsInDay.length > 0;
  if (!hasAppts && !isDraftNew && isPast) return '';

  const isBelow = (rowIdx <= 1);
  let posClass = isBelow ? 'is-below' : 'is-above';
  let alignClass = '';
  let posStyle = isBelow ? 'top:calc(100% + 7px);bottom:auto;' : 'bottom:calc(100% + 7px);top:auto;';

  if (colIdx <= 1) {
    alignClass = 'align-left';
    posStyle += 'left:0;transform:none;';
  } else if (colIdx >= 5) {
    alignClass = 'align-right';
    posStyle += 'right:0;left:auto;transform:none;';
  } else {
    posStyle += 'left:50%;transform:translateX(-50%);';
  }

  if (!hasAppts && !isDraftNew) {
    return `
      <div class="cal-hover-popup ${posClass} ${alignClass}" style="${posStyle}">
        <div style="font-size:11.5px;font-weight:800;color:#0f172a;display:flex;align-items:center;gap:5px;margin-bottom:2px;">
          <i class="fa-regular fa-calendar-check" style="color:#0284c7;"></i>
          <span>Ngày ${dmyLabel}</span>
        </div>
        <div style="font-size:11px;color:#059669;font-weight:700;display:flex;align-items:center;gap:4px;">
          <i class="fa-solid fa-circle-check" style="font-size:10px;"></i> Khung giờ trống (Nhấn để chọn)
        </div>
      </div>
    `;
  }

  let rowsHtml = '';
  if (hasAppts) {
    rowsHtml += apptsInDay.map((entry, idx) => {
      const a = entry.appt || {};
      const sd = entry.day || {};
      const slotStr = (typeof resolveExactShiftDisplay === 'function')
        ? resolveExactShiftDisplay(sd.slot, a, sd)
        : (sd.slot || a.timeRange || a.timeSlot || a.duration || '07:00 – 12:00');
      let nurseName = sd.nurseName || a.nurseName || (a.nurse && (a.nurse.name || a.nurse.fullName)) || '';
      if (!nurseName || nurseName === 'auto' || nurseName.toLowerCase().includes('chờ hệ thống')) {
        const nid = String(sd.nurseId || a.nurseId || 'hong').toLowerCase();
        const foundN = (typeof NURSES_DATABASE !== 'undefined' && Array.isArray(NURSES_DATABASE))
          ? NURSES_DATABASE.find(n => n.id === nid)
          : null;
        nurseName = foundN ? (foundN.name || foundN.fullName) : 'ĐD. Nguyễn Thị Ánh Hồng';
      }
      const st = String(sd.status || a.status || '').toLowerCase();
      const isDone = (st === 'completed' || st === 'shift_ended');
      const statusBadge = isDone
        ? `<span style="background:#dcfce7;color:#15803d;font-size:9.5px;font-weight:800;padding:1px 5px;border-radius:4px;">Đã xong</span>`
        : `<span style="background:#e0f2fe;color:#0369a1;font-size:9.5px;font-weight:800;padding:1px 5px;border-radius:4px;">Đã đặt</span>`;

      const sName = a.serviceName ? `<div style="font-size:10.5px;color:#64748b;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:210px;"><i class="fa-solid fa-kit-medical" style="color:#0284c7;font-size:9.5px;"></i> ${escapeHtml(a.serviceName)}</div>` : '';

      return `
        <div style="${idx > 0 ? 'border-top:1px dashed #e2e8f0;padding-top:6px;margin-top:6px;' : ''}">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:3px;">
            <span style="font-size:11.5px;font-weight:800;color:#0284c7;"><i class="fa-regular fa-clock"></i> ${escapeHtml(slotStr)}</span>
            ${statusBadge}
          </div>
          <div style="font-size:11.5px;font-weight:700;color:#0f172a;display:flex;align-items:center;gap:5px;">
            <i class="fa-solid fa-user-nurse" style="color:#059669;font-size:11px;"></i>
            <span>${escapeHtml(nurseName)}</span>
          </div>
          ${sName}
        </div>
      `;
    }).join('');
  }

  if (isDraftNew) {
    const draftSlot = (typeof B !== 'undefined' && B.shiftChosen && typeof getExactShiftTimeText === 'function')
      ? getExactShiftTimeText()
      : 'Đang chọn ngày';
    rowsHtml += `
      <div style="${hasAppts ? 'border-top:1px dashed #fde68a;padding-top:6px;margin-top:6px;' : ''}">
        <div style="font-size:11px;font-weight:800;color:#b45309;"><i class="fa-solid fa-circle-plus"></i> Đang chọn: ${escapeHtml(draftSlot)}</div>
      </div>
    `;
  }

  return `
    <div class="cal-hover-popup ${posClass} ${alignClass}" style="${posStyle}">
      <div style="font-size:11px;font-weight:800;color:#475569;border-bottom:1px solid #e2e8f0;padding-bottom:4px;margin-bottom:6px;display:flex;align-items:center;gap:5px;">
        <i class="fa-regular fa-calendar-check" style="color:#0284c7;"></i>
        <span>Ngày ${dmyLabel}</span>
      </div>
      ${rowsHtml}
    </div>
  `;
}

function renderStep2CalendarBooklet(){
  const y = (B.calYear !== undefined) ? B.calYear : new Date().getFullYear();
  const m = (B.calMonth !== undefined) ? B.calMonth : new Date().getMonth();
  const pad = n => String(n).padStart(2, '0');
  const dim = new Date(y, m + 1, 0).getDate();
  const offset = (new Date(y, m, 1).getDay() + 6) % 7; // T2 = 0
  const today = typeof ymd === 'function' ? ymd(0) : new Date().toISOString().slice(0, 10);

  const normDate = s => {
    if (!s) return '';
    const parts = s.split('-');
    if (parts.length === 3) {
      return `${parts[0]}-${String(parts[1]).padStart(2, '0')}-${String(parts[2]).padStart(2, '0')}`;
    }
    return s;
  };

  const activeBookingDates = (typeof getCalculatedBookingDates === 'function' ? getCalculatedBookingDates() : []).map(normDate);

  // 1. TIÊU ĐỀ THỨ (T2 .. CN) - Cân đối, chuẩn xác
  let calCells = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map(d => `
    <div style="font-size:10.5px;font-weight:800;color:${d==='CN'?'#ef4444':'#64748b'};text-align:center;padding:3px 0 4px;text-transform:uppercase;letter-spacing:0.3px;">${d}</div>
  `).join('');
  
  // Các ô trống đầu tháng
  for (let i = 0; i < offset; i++) {
    calCells += '<div class="tw-pcal-cell empty" style="height:36px;border-radius:6px;background:#f8fafc;opacity:0.35;"></div>';
  }

  // 2. TỪNG Ô NGÀY TRONG THÁNG (Cao 36px, vừa vặn cân bằng với cột bên phải)
  for (let d = 1; d <= dim; d++) {
    const curDateStr = `${y}-${pad(m + 1)}-${pad(d)}`;
    const colIdx = (offset + d - 1) % 7;
    
    const apptsInDay = [];
    const userApptsSource = (typeof getUserAppointments === 'function') 
      ? getUserAppointments() 
      : ((typeof isDefaultDemoUser === 'function' && isDefaultDemoUser()) ? (window.APPOINTMENTS_HISTORY || []) : []);
    if (Array.isArray(userApptsSource)) {
      userApptsSource.forEach(appt => {
        if (isApptCancelled(appt)) return;
        let sDays = appt.scheduleDays;
        if (!sDays && appt.scheduleDaysJson) {
          try { sDays = typeof appt.scheduleDaysJson === 'string' ? JSON.parse(appt.scheduleDaysJson) : appt.scheduleDaysJson; } catch(e) {}
        }
        if (sDays && sDays.length) {
          sDays.forEach(sd => {
            const sdSt = (sd.status || '').toLowerCase();
            if (sdSt === 'cancelled' || sdSt === 'cancel' || sdSt === 'da_huy' || sdSt === 'compensated' || sdSt === 'refund_pending' || sdSt === 'refunded') return;
            if (sd.refundStatus === 'REFUNDED' || sd.refundStatus === 'PENDING') return;
            if (normDate(sd.date) === curDateStr) apptsInDay.push({ appt, day: sd });
          });
        } else if (normDate(appt.dateStr || appt.appointmentDate) === curDateStr) {
          if (appt.refundStatus === 'REFUNDED' || appt.refundStatus === 'PENDING') return;
          apptsInDay.push({ appt, day: { status: appt.status, vitals: null } });
        }
      });
    }

    const isDone = s => (s === 'COMPLETED' || s === 'completed' || s === 'shift_ended');
    const isBooked = s => (s === 'UPCOMING' || s === 'upcoming' || s === 'CONFIRMED' || s === 'confirmed' || s === 'pending' || s === 'PENDING');
    const hasDone = apptsInDay.some(x => isDone(x.day?.status) || isDone(x.appt?.status));
    const hasUpcoming = apptsInDay.some(x => isBooked(x.day?.status) || isBooked(x.appt?.status));

    const isDraftNew = activeBookingDates.includes(curDateStr);
    const isToday = (curDateStr === today);
    const isPast = (curDateStr < today);

    let cellBg = '#ffffff';
    let cellBorder = '1px solid #e2e8f0';
    let cellShadow = 'none';
    let numColor = '#0f172a';
    let pillBadge = '';

    if (isPast) {
      cellBg = '#f8fafc';
      cellBorder = '1px solid #f1f5f9';
      numColor = '#94a3b8';
      pillBadge = '';
    } else if (isDraftNew) {
      cellBg = hasUpcoming ? '#eff6ff' : '#fffbeb';
      cellBorder = hasUpcoming ? '2px dashed #0284c7' : '2px dashed #f59e0b';
      cellShadow = hasUpcoming ? '0 2px 6px rgba(2, 132, 199, 0.25)' : '0 2px 6px rgba(245, 158, 11, 0.2)';
      numColor = hasUpcoming ? '#0284c7' : '#b45309';
      pillBadge = hasUpcoming
        ? `<span class="day-badge" style="background:#e0f2fe;color:#0284c7;font-size:8px;font-weight:800;padding:1px 3px;border-radius:3px;display:inline-block;line-height:1;margin-top:1px;">Đã đặt</span>`
        : `<span class="day-badge" style="background:#f59e0b;color:#ffffff;font-size:8px;font-weight:900;padding:1px 4px;border-radius:3px;display:inline-block;line-height:1;margin-top:1px;">+ Chọn</span>`;
    } else if (hasDone && hasUpcoming) {
      cellBg = '#eff6ff';
      cellBorder = '1.5px solid #93c5fd';
      numColor = '#1d4ed8';
      pillBadge = `<span class="day-badge" style="background:#dbeafe;color:#1d4ed8;font-size:8px;font-weight:700;padding:1px 3px;border-radius:3px;display:inline-block;line-height:1;margin-top:1px;">2 ca</span>`;
    } else if (hasDone) {
      cellBg = '#f0fdf4';
      cellBorder = '1.5px solid #86efac';
      numColor = '#15803d';
      pillBadge = `<span class="day-badge" style="background:#dcfce7;color:#15803d;font-size:8px;font-weight:700;padding:1px 3px;border-radius:3px;display:inline-block;line-height:1;margin-top:1px;">✓ Xong</span>`;
    } else if (hasUpcoming) {
      cellBg = '#eff6ff';
      cellBorder = '1.5px solid #93c5fd';
      numColor = '#0284c7';
      pillBadge = `<span class="day-badge" style="background:#e0f2fe;color:#0284c7;font-size:8px;font-weight:700;padding:1px 3px;border-radius:3px;display:inline-block;line-height:1;margin-top:1px;">Đã đặt</span>`;
    } else if (isToday) {
      cellBorder = '1px solid #cbd5e1';
      cellBg = '#ffffff';
      numColor = '#0f172a';
      pillBadge = '';
    }

    const rowIdx = Math.floor((offset + d - 1) / 7);
    const hoverPopupHtml = buildCalendarDayHoverPopupHtml(curDateStr, apptsInDay, isDraftNew, colIdx, rowIdx, isPast);

    calCells += `
      <div class="tw-pcal-cell ${isDraftNew ? 'selected' : ''} ${isPast ? 'is-past' : ''} ${hoverPopupHtml ? 'has-hover-popup' : ''}" 
           style="height:36px;border-radius:6px;background:${cellBg};border:${cellBorder};box-shadow:${cellShadow};display:flex;flex-direction:column;align-items:center;justify-content:center;padding:1px;cursor:${isPast ? 'not-allowed' : 'pointer'};position:relative;user-select:none;transition:all 0.15s ease;box-sizing:border-box;"
           data-act="${isPast ? '' : 'calCellClick'}" data-v="${curDateStr}">
        <span class="day-num" style="font-size:12.5px;font-weight:${isDraftNew ? '900' : '800'};color:${numColor};line-height:1.1;">${d}</span>
        ${pillBadge}
        ${hoverPopupHtml}
      </div>
    `;
  }

  return `
    <div class="tw-desk-booklet" style="background:#ffffff;border:1.5px solid #cbd5e1;border-radius:14px;box-shadow:0 6px 20px -4px rgba(15,23,42,0.08), 0 0 0 1px rgba(226,232,240,0.8);overflow:visible;width:100%;box-sizing:border-box;">
      <!-- NẸP GÁY SỔ LỊCH KIM LOẠI XANH DƯƠNG -->
      <div style="height:8px;background:linear-gradient(90deg, #0369a1 0%, #0284c7 50%, #0369a1 100%);border-top-left-radius:12px;border-top-right-radius:12px;display:flex;justify-content:space-evenly;align-items:center;padding:0 16px;">
        <span style="width:12px;height:3px;background:rgba(255,255,255,0.8);border-radius:2px;box-shadow:inset 0 1px 1px rgba(0,0,0,0.25);"></span>
        <span style="width:12px;height:3px;background:rgba(255,255,255,0.8);border-radius:2px;box-shadow:inset 0 1px 1px rgba(0,0,0,0.25);"></span>
        <span style="width:12px;height:3px;background:rgba(255,255,255,0.8);border-radius:2px;box-shadow:inset 0 1px 1px rgba(0,0,0,0.25);"></span>
        <span style="width:12px;height:3px;background:rgba(255,255,255,0.8);border-radius:2px;box-shadow:inset 0 1px 1px rgba(0,0,0,0.25);"></span>
        <span style="width:12px;height:3px;background:rgba(255,255,255,0.8);border-radius:2px;box-shadow:inset 0 1px 1px rgba(0,0,0,0.25);"></span>
        <span style="width:12px;height:3px;background:rgba(255,255,255,0.8);border-radius:2px;box-shadow:inset 0 1px 1px rgba(0,0,0,0.25);"></span>
      </div>

      <!-- HEADER BÌA LỊCH SANG TRỌNG GỌN GÀNG -->
      <div style="background:linear-gradient(135deg, #0284c7 0%, #0369a1 100%);color:#ffffff;padding:8px 12px 7px;border-bottom:1.5px solid #0284c7;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
          <span style="font-size:9.5px;font-weight:800;color:#e0f2fe;background:rgba(255,255,255,0.18);padding:2px 7px;border-radius:12px;display:inline-flex;align-items:center;gap:4px;letter-spacing:0.3px;border:1px solid rgba(255,255,255,0.25);">
            <i class="fa-solid fa-calendar-days"></i> SỔ LỊCH CHĂM SÓC
          </span>
<!-- Hide calToday button -->
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <button type="button" data-act="calPrev" style="width:24px;height:24px;border-radius:50%;background:rgba(255,255,255,0.25);border:1px solid rgba(255,255,255,0.4);color:#ffffff;font-weight:900;font-size:11px;cursor:pointer;display:flex;align-items:center;justify-content:center;transition:all .15s;" title="Tháng trước">
            <i class="fa-solid fa-chevron-left"></i>
          </button>
          <div style="font-size:13.5px;font-weight:900;letter-spacing:0.3px;color:#ffffff;">THÁNG ${m + 1} / ${y}</div>
          <button type="button" data-act="calNext" style="width:24px;height:24px;border-radius:50%;background:rgba(255,255,255,0.25);border:1px solid rgba(255,255,255,0.4);color:#ffffff;font-weight:900;font-size:11px;cursor:pointer;display:flex;align-items:center;justify-content:center;transition:all .15s;" title="Tháng sau">
            <i class="fa-solid fa-chevron-right"></i>
          </button>
        </div>
      </div>

      <!-- MA TRẬN Ô NGÀY GỌN GÀNG -->
      <div style="padding:7px 9px 8px;display:grid;grid-template-columns:repeat(7,1fr);gap:4px;background:#ffffff;">
        ${calCells}
      </div>

      <!-- CHÚ THÍCH MÀU SẮC GỌN GÀNG (LEGEND) -->
      <div style="padding:6px 10px 7px;background:#f8fafc;border-top:1px solid #e2e8f0;">
        <div style="display:flex;gap:6px 12px;flex-wrap:wrap;font-size:10px;color:#334155;align-items:center;">
          <div style="display:flex;align-items:center;gap:4px;">
            <span style="width:10px;height:10px;background:#fffbeb;border:1.5px dashed #f59e0b;border-radius:2px;display:inline-block;"></span>
            <span style="font-weight:700;color:#92400e;">Viền cam:</span> <span>Đang chọn</span>
          </div>
          <div style="display:flex;align-items:center;gap:4px;">
            <span style="width:7px;height:7px;background:#0284c7;border-radius:50%;display:inline-block;"></span>
            <span style="font-weight:700;color:#0284c7;">Xanh:</span> <span>Đã đặt</span>
          </div>
          <div style="display:flex;align-items:center;gap:4px;">
            <span style="width:7px;height:7px;background:#16a34a;border-radius:50%;display:inline-block;"></span>
            <span style="font-weight:700;color:#16a34a;">Lá:</span> <span>Đã xong</span>
          </div>
        </div>
        <div style="font-size:10.5px;color:#0284c7;font-weight:800;display:flex;align-items:center;justify-content:space-between;margin-top:4px;padding-top:4px;border-top:1px dashed #cbd5e1;">
          <span><i class="fa-solid fa-calendar-check"></i> Đã chọn: <strong>${activeBookingDates.length} buổi</strong></span>
          ${activeBookingDates.length > 0 ? `<span style="color:#64748b;font-weight:600;">(${activeBookingDates.length === 1 ? (typeof dmy === 'function' ? dmy(activeBookingDates[0]) : activeBookingDates[0]) : `${typeof dmy === 'function' ? dmy(activeBookingDates[0]) : activeBookingDates[0]} → ${typeof dmy === 'function' ? dmy(activeBookingDates[activeBookingDates.length - 1]) : activeBookingDates[activeBookingDates.length - 1]}`})</span>` : ''}
        </div>
      </div>
    </div>
  `;
}

function getWeekOffsetFromToday(targetDateStr) {
  if (!targetDateStr) return 0;
  const today = new Date();
  const diffTodayMonday = (today.getDay() + 6) % 7;
  const mondayToday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - diffTodayMonday);

  const tParts = targetDateStr.split('-').map(Number);
  if (tParts.length !== 3) return 0;
  const target = new Date(tParts[0], tParts[1] - 1, tParts[2]);
  if (isNaN(target.getTime())) return 0;
  const diffTargetMonday = (target.getDay() + 6) % 7;
  const mondayTarget = new Date(target.getFullYear(), target.getMonth(), target.getDate() - diffTargetMonday);

  const diffDays = Math.round((mondayTarget - mondayToday) / (1000 * 60 * 60 * 24));
  return Math.round(diffDays / 7);
}

function renderStep2WeekStrip() {
  const pad = n => String(n).padStart(2, '0');
  const todayStr = typeof ymd === 'function' ? ymd(0) : '2026-10-24';
  
  if (B.weekStripOffset === undefined) {
    const selectedDate = (B.pickedDates && B.pickedDates.length > 0) ? B.pickedDates[0] : (B.dateStr || todayStr);
    B.weekStripOffset = getWeekOffsetFromToday(selectedDate);
  }

  const offset = B.weekStripOffset || 0;
  const today = new Date();
  const diffTodayMonday = (today.getDay() + 6) % 7;
  const monday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - diffTodayMonday + (offset * 7));
  const sunday = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 6);

  const m1 = monday.getDate() + '/' + pad(monday.getMonth() + 1);
  const m2 = sunday.getDate() + '/' + pad(sunday.getMonth() + 1) + '/' + sunday.getFullYear();
  const weekLabel = `${m1} – ${m2}`;

  const dowNames = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
  const normDate = s => {
    if (!s) return '';
    const parts = s.split('-');
    return parts.length === 3 ? `${parts[0]}-${pad(parts[1])}-${pad(parts[2])}` : s;
  };
  const activeBookingDates = (typeof getCalculatedBookingDates === 'function' ? getCalculatedBookingDates() : []).map(normDate);

  let daysHtml = '';
  for (let i = 0; i < 7; i++) {
    const d = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i);
    const curDateStr = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    const dayNum = d.getDate();
    const dow = dowNames[i];
    const isSunday = (i === 6);

    const isToday = (curDateStr === todayStr);
    const isPast = (curDateStr < todayStr);
    const isDraftNew = activeBookingDates.includes(curDateStr);

    const apptsInDay = [];
    const userApptsSource = (typeof getUserAppointments === 'function') 
      ? getUserAppointments() 
      : ((typeof isDefaultDemoUser === 'function' && isDefaultDemoUser()) ? (window.APPOINTMENTS_HISTORY || []) : []);
    if (Array.isArray(userApptsSource)) {
      userApptsSource.forEach(appt => {
        if (isApptCancelled(appt)) return;
        let sDays = appt.scheduleDays;
        if (!sDays && appt.scheduleDaysJson) {
          try { sDays = typeof appt.scheduleDaysJson === 'string' ? JSON.parse(appt.scheduleDaysJson) : appt.scheduleDaysJson; } catch(e) {}
        }
        if (sDays && sDays.length) {
          sDays.forEach(sd => {
            const sdSt = (sd.status || '').toLowerCase();
            if (sdSt === 'cancelled' || sdSt === 'cancel' || sdSt === 'da_huy' || sdSt === 'compensated' || sdSt === 'refund_pending' || sdSt === 'refunded') return;
            if (sd.refundStatus === 'REFUNDED' || sd.refundStatus === 'PENDING') return;
            if (normDate(sd.date) === curDateStr) apptsInDay.push({ appt, day: sd });
          });
        } else if (normDate(appt.dateStr || appt.appointmentDate) === curDateStr) {
          if (appt.refundStatus === 'REFUNDED' || appt.refundStatus === 'PENDING') return;
          apptsInDay.push({ appt, day: { status: appt.status, vitals: null } });
        }
      });
    }

    const isDone = s => (s === 'COMPLETED' || s === 'completed' || s === 'shift_ended');
    const isBooked = s => (s === 'UPCOMING' || s === 'upcoming' || s === 'CONFIRMED' || s === 'confirmed' || s === 'pending' || s === 'PENDING');
    const hasDone = apptsInDay.some(x => isDone(x.day?.status) || isDone(x.appt?.status));
    const hasUpcoming = apptsInDay.some(x => isBooked(x.day?.status) || isBooked(x.appt?.status));

    let cardBg = '#ffffff';
    let cardBorder = '1.5px solid #cbd5e1';
    let cardShadow = '0 1px 2px rgba(0,0,0,0.02)';
    let badgeHtml = `<span style="font-size:9.5px;color:#94a3b8;margin-top:2px;">·</span>`;
    let numColor = isSunday ? '#ef4444' : '#0f172a';

    if (isPast) {
      cardBg = '#f8fafc';
      cardBorder = '1px solid #e2e8f0';
      badgeHtml = `<span style="font-size:9px;color:#cbd5e1;margin-top:2px;">--</span>`;
      numColor = '#94a3b8';
    } else if (isDraftNew) {
      cardBg = '#fffbeb';
      cardBorder = '2.5px dashed #f59e0b';
      cardShadow = '0 4px 10px rgba(245, 158, 11, 0.25)';
      numColor = '#b45309';
      badgeHtml = `<span style="background:#f59e0b;color:#ffffff;font-size:9px;font-weight:900;padding:1px 5px;border-radius:4px;margin-top:2px;line-height:1.2;">✓ Chọn</span>`;
    } else if (hasDone && hasUpcoming) {
      cardBg = '#eff6ff';
      cardBorder = '1.5px solid #93c5fd';
      numColor = '#1d4ed8';
      badgeHtml = `<span style="background:#dbeafe;color:#1d4ed8;font-size:9px;font-weight:700;padding:1px 4px;border-radius:4px;margin-top:2px;">2 ca</span>`;
    } else if (hasDone) {
      cardBg = '#f0fdf4';
      cardBorder = '1.5px solid #86efac';
      numColor = '#15803d';
      badgeHtml = `<span style="background:#dcfce7;color:#15803d;font-size:9px;font-weight:700;padding:1px 4px;border-radius:4px;margin-top:2px;">✓</span>`;
    } else if (hasUpcoming) {
      cardBg = '#eff6ff';
      cardBorder = '1.5px solid #93c5fd';
      numColor = '#0284c7';
      badgeHtml = `<span style="background:#e0f2fe;color:#0284c7;font-size:9px;font-weight:700;padding:1px 4px;border-radius:4px;margin-top:2px;">Đã đặt</span>`;
    } else if (isToday) {
      cardBorder = '1.5px solid #cbd5e1';
      cardBg = '#ffffff';
      badgeHtml = `<span style="font-size:9.5px;color:#94a3b8;margin-top:2px;">·</span>`;
    }

    const hoverPopupHtml = buildCalendarDayHoverPopupHtml(curDateStr, apptsInDay, isDraftNew, i);

    daysHtml += `
      <div class="tw-week-card ${isDraftNew ? 'selected' : ''} ${isPast ? 'is-past' : ''} ${hoverPopupHtml ? 'has-hover-popup' : ''}" 
           data-act="${isPast ? '' : 'calCellClick'}" data-v="${curDateStr}"
           style="flex:1 1 0;min-width:0;background:${cardBg};border:${cardBorder};box-shadow:${cardShadow};border-radius:10px;padding:6px 2px 5px;text-align:center;cursor:${isPast ? 'not-allowed' : 'pointer'};display:flex;flex-direction:column;align-items:center;justify-content:center;position:relative;transition:all 0.15s ease;user-select:none;box-sizing:border-box;">
        <span style="font-size:11px;font-weight:700;color:${isSunday ? '#ef4444' : '#64748b'};line-height:1;">${dow}</span>
        <span style="font-size:15px;font-weight:800;color:${numColor};line-height:1.2;margin-top:2px;">${dayNum}</span>
        ${badgeHtml}
        ${hoverPopupHtml}
      </div>
    `;
  }

  return `
    <div style="background:#f8fafc;border:1.5px solid #e2e8f0;border-radius:12px;padding:8px 10px;margin-top:6px;">
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;">
        <div style="display:flex;align-items:center;gap:6px;">
          <span style="font-size:12.5px;font-weight:800;color:#0f172a;">
            <i class="fa-regular fa-calendar-days" style="color:#0284c7;margin-right:3px;"></i> Tuần: ${weekLabel}
          </span>
          ${(B.pickedDates && B.pickedDates.length > 0) ? `
          <button type="button" data-act="calClear" style="background:#fee2e2;border:none;color:#ef4444;font-size:10.5px;font-weight:700;cursor:pointer;padding:2px 7px;border-radius:5px;display:inline-flex;align-items:center;gap:3px;" title="Xóa tất cả ngày đã chọn">
            <i class="fa-regular fa-trash-can"></i> Xóa (${B.pickedDates.length})
          </button>` : ''}
        </div>
        <div style="display:flex;align-items:center;gap:4px;">
          <button type="button" data-act="weekStripPrev" style="background:#ffffff;border:1px solid #cbd5e1;border-radius:6px;padding:2px 8px;font-size:11px;font-weight:700;color:#334155;cursor:pointer;" title="Tuần trước">
            <i class="fa-solid fa-chevron-left" style="font-size:9px;"></i> Trước
          </button>
          <button type="button" data-act="weekStripNext" style="background:#ffffff;border:1px solid #cbd5e1;border-radius:6px;padding:2px 8px;font-size:11px;font-weight:700;color:#0284c7;cursor:pointer;" title="Tuần sau">
            Sau <i class="fa-solid fa-chevron-right" style="font-size:9px;"></i>
          </button>
        </div>
      </div>

      <div style="display:flex;gap:5px;align-items:stretch;width:100%;box-sizing:border-box;">
        ${daysHtml}
      </div>
    </div>
  `;
}



let autoDispatchScheduleTimer = null;

async function dispatchAutoBookingRequest() {
  B.officialScheduleConfirmed = false;
  B.confirmedScheduleDate = null;
  B.confirmedScheduleSlot = null;
  B.confirmedNurseNotes = null;
  B.confirmedScheduleDaysJson = null;
  B.confirmedShiftCount = null;
  B.nurseId = 'auto';

  try {
    localStorage.removeItem('bbcare_live_nurse_response');
    const pClean = (B.phone || (typeof localStorage !== 'undefined' ? localStorage.getItem('bbcare_user_phone') : '') || (typeof localStorage !== 'undefined' ? (localStorage.getItem('bbcare_user_phone') || '') : '')).replace(/\D/g, '');
    localStorage.removeItem('bbcare_nurse_confirmed_' + pClean);
    if (B.code) localStorage.removeItem('bbcare_nurse_confirmed_' + B.code.replace(/#/g, ''));
    if (B.appointmentId) localStorage.removeItem('bbcare_nurse_confirmed_' + B.appointmentId);
  } catch(e) {}

  if (!B.code) {
    B.code = '#BK-' + Math.floor(1000 + Math.random() * 9000);
  }

  const cleanPhone = (B.phone || (typeof localStorage !== 'undefined' ? (localStorage.getItem('bbcare_user_phone') || '') : '') || '').replace(/\D/g, '');
  const shiftText = getExactShiftTimeText();
  const skillsTxt = (B.selectedSkillKeys && B.selectedSkillKeys.length > 0)
    ? (Array.isArray(B.selectedSkillKeys) ? B.selectedSkillKeys : []).map(k => (WZ_SKILLS.find(s=>s.k===k)||{}).n || k).join(', ')
    : 'Chăm sóc y tế tại nhà & theo dõi sức khỏe';
  const calc = (typeof calculateBookingPrice === 'function' ? calculateBookingPrice() : (typeof calcCost === 'function' ? calcCost() : { finalTotal: B.totalAmount || 300000 }));

  const loggedNameAuto = (typeof localStorage !== 'undefined' ? (localStorage.getItem('bbcare_user_name') || localStorage.getItem('loggedUserName') || '') : '') || '';
  const loggedPhoneAuto = (typeof localStorage !== 'undefined' ? (localStorage.getItem('bbcare_user_phone') || localStorage.getItem('loggedUserPhone') || '') : '') || '';
  const loggedAddrAuto = (typeof localStorage !== 'undefined' ? (localStorage.getItem('bbcare_user_addr') || '') : '') || '';

  const pNameStr = (B.patientName && B.patientName.trim()) ? B.patientName.trim() : (B.name && B.name.trim() ? B.name.trim() : (loggedNameAuto || 'Bệnh nhân'));
  const pAgeStr = (B.patientExactAge && String(B.patientExactAge).trim()) ? String(B.patientExactAge).trim() : '';
  const contactNameStr = (B.name && B.name.trim()) ? B.name.trim() : (loggedNameAuto || 'Gia đình bệnh nhân');
  const rawPhoneStr = B.phone || loggedPhoneAuto || '';
  const fullAddr = B.addr ? (B.addr.includes('Đà Nẵng') ? B.addr : (B.addr + ', Q. ' + (B.district || 'Hải Châu') + ', TP. Đà Nẵng')) : (loggedAddrAuto || 'TP. Đà Nẵng');
  const reasonStr = (B.medicalHistory && B.medicalHistory.trim()) ? B.medicalHistory.trim() : 'Chăm sóc sức khỏe tại nhà';

  const now = new Date();
  const timeStr = `${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')} - ${String(now.getDate()).padStart(2,'0')}/${String(now.getMonth()+1).padStart(2,'0')}/${now.getFullYear()}`;

  const calculatedDates = getCalculatedBookingDates();
  let daysList = calculatedDates.map((d, i) => ({
    dayIndex: i + 1,
    date: d,
    slot: shiftText,
    nurseId: 'auto',
    nurseName: 'Chờ hệ thống điều phối',
    nurseTitle: 'Điều dưỡng BBCare',
    nursePhone: '0908 786 168',
    label: `${typeof dmy === 'function' ? dmy(d).slice(0, 5) : d} (${shiftText})`
  }));

  const shiftCount = daysList.length;
  const pricePerShift = Math.round((calc.finalTotal || 300000) / (shiftCount || 1));
  const scheduleDaysJsonStr = JSON.stringify(daysList);

  const excludedBusyNurses = [];

  const reqPayload = {
    id: Date.now(),
    code: B.code,
    isLiveUserBooking: true,
    patientPhone: rawPhoneStr,
    cleanPhone: cleanPhone,
    contactPerson: contactNameStr,
    patientName: pNameStr,
    patientAge: pAgeStr,
    patientAddress: fullAddr,
    serviceName: skillsTxt,
    appointmentDate: (daysList[0] || {}).date || B.dateStr || (typeof ymd === 'function' ? ymd(0) : new Date().toISOString().slice(0, 10)),
    timeSlot: shiftText,
    reason: reasonStr,
    totalAmount: calc.finalTotal || 300000,
    price: calc.finalTotal || 300000,
    pricePerShift: pricePerShift,
    shiftCount: shiftCount,
    scheduleDaysJson: scheduleDaysJsonStr,
    dates: daysList.map(x => x.date),
    excludedBusyNurses: excludedBusyNurses,
    nurseId: 'auto',
    createdAt: timeStr, status: 'pending', timestamp: Date.now()
  };

  try {
    sessionStorage.removeItem('bbcare_popup_dismissed_' + reqPayload.id);
    localStorage.removeItem('bbcare_popup_dismissed_' + reqPayload.id);
  } catch(e) {}

  try {
    const res = await fetch('/api/appointments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userEmail: (typeof localStorage !== 'undefined' ? (localStorage.getItem('bbcare_user_email') || '') : '') || B.userEmail || '',
        appointmentCode: B.code,
        patientName: pNameStr + (pAgeStr ? (' (' + pAgeStr + ' tuổi)') : ''),
        patientPhone: cleanPhone,
        contactPerson: contactNameStr,
        patientAge: pAgeStr,
        reason: reasonStr,
        address: fullAddr,
        serviceType: skillsTxt,
        nurseId: 'auto',
        appointmentDate: (daysList[0] || {}).date || B.dateStr || (typeof ymd === 'function' ? ymd(0) : new Date().toISOString().slice(0, 10)),
        timeSlot: shiftText,
        status: 'pending',
        totalAmount: calc.finalTotal || 300000,
        shiftCount: shiftCount,
        pricePerShift: pricePerShift,
        scheduleDaysJson: scheduleDaysJsonStr
      })
    });
    if (res.ok) {
      const data = await res.json();
      if (data && data.appointment && data.appointment.id) {
        reqPayload.id = data.appointment.id;
        reqPayload.code = data.appointment.code;
        B.appointmentId = data.appointment.id;
        if (data.appointment.code) B.code = data.appointment.code;
      }
    }
  } catch(err) {
    console.warn('Lỗi gửi ca pending auto:', err);
  }

  localStorage.setItem('bbcare_live_nurse_request', JSON.stringify(reqPayload));
  localStorage.setItem('bbcare_new_booking_timestamp', String(Date.now()));
  localStorage.setItem('bbcare_live_nurse_request_event', String(Date.now()));

  // Bắt đầu lắng nghe Y tá nhận ca ngay tại Bước 3
  startAutoDispatchSchedulePolling();
}

function isAllScheduleDaysAssigned(scheduleDaysJson) {
  if (!scheduleDaysJson) return false;
  try {
    const days = typeof scheduleDaysJson === 'string' ? JSON.parse(scheduleDaysJson) : scheduleDaysJson;
    if (!Array.isArray(days) || days.length === 0) return true;
    return days.every(d => d && d.nurseId && d.nurseId !== 'auto' && d.nurseId !== 'none');
  } catch(e) {
    return false;
  }
}
window.isAllScheduleDaysAssigned = isAllScheduleDaysAssigned;

function startAutoDispatchSchedulePolling() {
  if (autoDispatchScheduleTimer) clearInterval(autoDispatchScheduleTimer);
  autoDispatchScheduleTimer = setInterval(async () => {
    if (B.step !== 4 || B.nurseSelectMode !== 'auto') {
      clearInterval(autoDispatchScheduleTimer);
      return;
    }
    if (B.officialScheduleConfirmed) {
      clearInterval(autoDispatchScheduleTimer);
      goStep(5);
      return;
    }

    // 1. Kiểm tra localStorage live nurse response
    const rawResponse = localStorage.getItem('bbcare_live_nurse_response');
    if (rawResponse) {
      try {
        const resp = JSON.parse(rawResponse);
        if (resp && isFreshNurseConfirmation(resp) && resp.scheduleConfirmed === true) {
          const is100Percent = resp.scheduleDaysJson ? isAllScheduleDaysAssigned(resp.scheduleDaysJson) : true;
          if (is100Percent) {
            clearInterval(autoDispatchScheduleTimer);
            autoFinalizeOnNurseConfirm(resp);
            return;
          }
        }
      } catch(e) {}
    }

    // 2. Kiểm tra cờ localStorage nurse confirmed (chỉ chấp nhận khi toàn bộ gói ca đã đủ 100%)
    const cleanCode = (B.code || '').replace(/#/g, '').trim().toLowerCase();
    const isLocalConfirmed = 
      (B.appointmentId && localStorage.getItem('bbcare_nurse_confirmed_' + B.appointmentId) === 'true') ||
      (cleanCode && localStorage.getItem('bbcare_nurse_confirmed_' + cleanCode) === 'true');

    if (isLocalConfirmed) {
      try {
        const checkRes = await fetch('/api/appointments');
        if (checkRes.ok) {
          const allApts = await checkRes.json() || [];
          const matched = allApts.find(a => (B.appointmentId && String(a.id) === String(B.appointmentId)) || ((a.code || '').replace(/#/g,'').toLowerCase() === cleanCode));
          if (matched) {
            const allAssigned = isAllScheduleDaysAssigned(matched.scheduleDaysJson);
            if (allAssigned) {
              clearInterval(autoDispatchScheduleTimer);
              autoFinalizeOnNurseConfirm({ scheduleConfirmed: true, fromDatabase: true, scheduleDaysJson: matched.scheduleDaysJson });
              return;
            }
          }
        }
      } catch(e) {}
    }

    // 3. Kiểm tra trực tiếp CSDL SQL Server qua /api/appointments
    try {
      const resApt = await fetch('/api/appointments');
      if (resApt.ok) {
        const aptList = await resApt.json() || [];
        const normCode = (B.code || '').replace(/#/g, '').trim().toLowerCase();
        const foundRejected = aptList.find(a => {
          const aCode = (a.code || '').replace(/#/g, '').trim().toLowerCase();
          const aId = a.id ? String(a.id) : '';
          const status = (a.status || '').toLowerCase();
          const isMatchThisBooking = (B.appointmentId && aId === String(B.appointmentId)) ||
                                     (normCode && aCode === normCode);
          return isMatchThisBooking && (status === 'rejected' || status === 'cancelled');
        });
        if (foundRejected) {
          handleNurseRejectionOnStep4({
            appointmentId: foundRejected.id,
            code: foundRejected.code || B.code,
            nurseId: B.nurseId,
            nurseName: (typeof nurseObj === 'function' && nurseObj() ? nurseObj().name : 'Điều dưỡng'),
            reason: 'Bận ca đột xuất / Không phù hợp khung giờ'
          });
          return;
        }
        const found = aptList.find(a => {
          const aCode = (a.code || '').replace(/#/g, '').trim().toLowerCase();
          const aId = a.id ? String(a.id) : '';
          const isMatchThisBooking = (B.appointmentId && aId === String(B.appointmentId)) ||
                                     (normCode && aCode === normCode);
          return isMatchThisBooking;
        });
        if (found) {
          let sDays = [];
          if (found.scheduleDaysJson) {
            try { sDays = typeof found.scheduleDaysJson === 'string' ? JSON.parse(found.scheduleDaysJson) : found.scheduleDaysJson; } catch(e) {}
          }
          // ĐIỀU KIỆN CHUYỂN BƯỚC 5: 100% tất cả các buổi đã có y tá nhận ca (không còn auto/none)
          const allShiftsClaimed = (Array.isArray(sDays) && sDays.length > 0)
            ? sDays.every(d => d && d.nurseId && d.nurseId !== 'auto' && d.nurseId !== 'none')
            : (found.status === 'confirmed' || found.status === 'accepted');

          if (allShiftsClaimed) {
            clearInterval(autoDispatchScheduleTimer);
            autoFinalizeOnNurseConfirm({
              scheduleConfirmed: true,
              fromDatabase: true,
              confirmedDate: found.appointmentDate,
              confirmedSlot: found.timeSlot,
              nurseNotes: found.nurseNotes || 'Điều dưỡng đã nhận ca và sẽ có mặt đúng giờ trực',
              scheduleDaysJson: found.scheduleDaysJson,
              shiftCount: found.shiftCount || (sDays.length || 1),
              nurseId: found.nurseId,
              nurseName: found.nurseName,
              timestamp: Date.now()
            });
            return;
          }
        }
      }
    } catch(e) {}
  }, 1000);
}

function setNurseSelectMode(mode) {
  try {
    localStorage.setItem('bbcare_logged_in', 'true');
    localStorage.setItem('bbcare_client_logged_in', 'true');
  } catch(e) {}
  B.nurseSelectMode = mode;
  if (mode === 'auto') {
    B.nurseId = 'auto';
    B.step = 4; // CHUYỂN THẲNG SANG BƯỚC 4
    dispatchAutoBookingRequest();
  } else {
    if (autoDispatchScheduleTimer) clearInterval(autoDispatchScheduleTimer);
    if (mode === 'manual') {
      if (B.nurseId === 'auto' || !B.nurseId) {
        B.nurseId = 'hong';
      }
      if (!matchingNursesCache || matchingNursesCache.length === 0) {
        const fallback = getFallbackNurseMatches();
        if (fallback && fallback.length > 0) {
          matchingNursesCache = fallback;
        }
      }
    } else if (mode === 'landing') {
      B.nurseId = null;
    }
  }
  renderStep();
  renderSteps();
  const wzP = document.getElementById('wzPanel');
  if (wzP) wzP.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}
window.setNurseSelectMode = setNurseSelectMode;

function cancelAutoDispatchAndBackToStep3() {
  if (autoDispatchScheduleTimer) clearInterval(autoDispatchScheduleTimer);
  try {
    localStorage.setItem('bbcare_logged_in', 'true');
    localStorage.setItem('bbcare_client_logged_in', 'true');
    const validContactName = (B && (B.name || B.contactName || '')).trim();
    if (validContactName && !localStorage.getItem('bbcare_client_name')) {
      localStorage.setItem('bbcare_client_name', validContactName);
    }
    const validContactPhone = (B && (B.phone || B.contactPhone || '')).trim();
    if (validContactPhone && !localStorage.getItem('bbcare_client_phone')) {
      localStorage.setItem('bbcare_client_phone', validContactPhone);
    }
  } catch(e) {}
  B.nurseSelectMode = 'landing';
  B.nurseId = null;
  B.step = 3;
  renderStep();
  renderSteps();
  const wzP = document.getElementById('wzPanel');
  if (wzP) wzP.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}
window.cancelAutoDispatchAndBackToStep3 = cancelAutoDispatchAndBackToStep3;

function renderStep(){
  const p = $('wzPanel'); let h = '';
  const isAlreadyInBookingWizard = B && (Number(B.step) >= 2 || B.patientName || B.contactPhone || (B.selectedSkillKeys && B.selectedSkillKeys.length > 0));
  if (typeof isCustomerAuthenticated === 'function' && !isCustomerAuthenticated() && !isAlreadyInBookingWizard && (!B || B.step < 5)) {
    if (p) {
      p.innerHTML = `
        <div style="text-align:center;padding:48px 24px;background:#ffffff;border-radius:18px;border:1.5px solid #e2e8f0;box-shadow:0 10px 25px -5px rgba(0,0,0,0.06);margin:20px auto;max-width:560px;">
          <div style="width:76px;height:76px;border-radius:50%;background:#e0f2fe;color:#0284c7;display:inline-flex;align-items:center;justify-content:center;font-size:32px;margin-bottom:18px;">
            <i class="fa-solid fa-user-lock"></i>
          </div>
          <h3 style="font-size:20px;font-weight:800;color:#0f172a;margin-bottom:10px;">Yêu Cầu Đăng Nhập Tài Khoản</h3>
          <p style="font-size:14px;color:#64748b;line-height:1.6;margin-bottom:24px;">Để đảm bảo quyền lợi và theo dõi hồ sơ ca trực của người bệnh, bạn vui lòng đăng nhập tài khoản khách hàng trước khi đặt ca y tá điều dưỡng.</p>
          <div style="display:flex;gap:12px;justify-content:center;flex-wrap:wrap;">
            <a href="/login" style="background:linear-gradient(135deg,#0284c7 0%,#0369a1 100%);color:#fff;padding:12px 28px;border-radius:12px;font-weight:800;text-decoration:none;display:inline-flex;align-items:center;gap:8px;box-shadow:0 4px 14px rgba(2,132,199,0.35);">
              <i class="fa-solid fa-right-to-bracket"></i> ĐĂNG NHẬP NGAY
            </a>
            <a href="/login?tab=register" style="background:#f1f5f9;color:#334155;padding:12px 24px;border-radius:12px;font-weight:700;text-decoration:none;display:inline-flex;align-items:center;gap:8px;">
              <i class="fa-solid fa-user-plus"></i> Đăng ký tài khoản
            </a>
          </div>
        </div>
      `;
    }
    const nav = $('wzNav');
    if (nav) nav.style.setProperty('display', 'none', 'important');
    return;
  }

  let step1BadgeHtml = '';
  if (B.step > 1) {
    const selectedNames = (Array.isArray(B.selectedSkillKeys) ? B.selectedSkillKeys : []).map(k => WZ_SKILLS.find(s=>s.k===k)?.n).filter(Boolean).join(', ') || 'Chăm sóc y tế';
    const patientList = Array.isArray(B.patient) ? B.patient : (B.patient ? [B.patient] : []);
    const patientCond = patientList.length > 0
      ? patientList.map(p => {
          const item = WZ_PATIENT.find(x => x[0] === p);
          return item ? item[1].replace(/^[^\s]+\s+/, '') : p;
        }).join(', ')
      : 'Bình thường';
    const calcDates = (typeof getCalculatedBookingDates === 'function' ? getCalculatedBookingDates() : []);
    const dateDisplayStr = (calcDates.length > 1)
      ? `${calcDates.length} buổi (${calcDates.map(d=>typeof dmy==='function'?dmy(d).slice(0,5):d).join(', ')})`
      : (typeof dmy === 'function' && calcDates[0] ? dmy(calcDates[0]) : (calcDates[0] || 'Hôm nay'));
    const shiftDisplayStr = (typeof getExactShiftTimeText === 'function') ? getExactShiftTimeText() : '07:00 – 12:00';
    const timeInfoHtml = B.step >= 3 ? ` | Lịch trực: <strong>${dateDisplayStr} (${shiftDisplayStr})</strong>` : '';

    step1BadgeHtml = `
      <div class="step1-selected-badge">
        <i class="fa-solid fa-circle-check"></i>
        <div>
          Đã chọn: <strong>${selectedNames}</strong>${timeInfoHtml} | Tình trạng: <strong>${patientCond}</strong>
          ${B.medicalHistory ? ` | Bệnh lý: <strong>${escapeHtml(B.medicalHistory)}</strong>` : ''}
        </div>
      </div>`;
  }

  if(B.step===1){
    const selectedCount = (Array.isArray(B.selectedSkillKeys) ? B.selectedSkillKeys.length : 0);
    h=`
    <div class="wz-step1-container" style="display:flex;flex-direction:column;justify-content:space-evenly;height:100%;flex:1;box-sizing:border-box;">
      <!-- Ô TÍCH CHỌN DỊCH VỤ DẠNG DROPDOWN SỔ DANH SÁCH (THU GỌN VỪA VẶN) -->
      <div id="wzServiceDropdownContainer" class="wz-compact-field" style="position:relative;max-width:474px;width:100%;">
        <label class="wz-label-compact" style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px;">
          <span style="display:inline-flex;align-items:center;gap:6px;font-size:13.5px;font-weight:700;color:#334155;"><i class="fa-solid fa-stethoscope" style="color:var(--primary-blue);"></i> Dịch vụ y tế cần đặt:</span>
          <span style="font-size:11.5px;color:#0284c7;font-weight:700;">${selectedCount > 0 ? `Đã chọn ${selectedCount} dịch vụ` : 'Bấm để tích chọn'}</span>
        </label>

        <!-- TRIGGER BOX -->
        <div id="wzServiceDropdownTrigger" data-testid="wz-services-trigger" class="wz-service-trigger ${B.skillsDropdownOpen ? 'active' : ''}" data-act="toggleSkillsDropdown" style="cursor:pointer;border:1.5px solid ${B.skillsDropdownOpen ? '#0284c7' : (selectedCount ? '#0284c7' : '#cbd5e1')};background:#ffffff;padding:8px 14px;border-radius:10px;display:flex;align-items:center;justify-content:space-between;min-height:42px;box-shadow:${B.skillsDropdownOpen ? '0 0 0 2px rgba(2,132,199,0.12)' : 'none'};transition:all 0.2s ease;">
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;flex:1;overflow:hidden;padding-right:8px;">
            ${selectedCount === 0 ? `
              <span style="color:#64748b;font-size:13px;font-weight:500;display:inline-flex;align-items:center;gap:5px;"><i class="fa-solid fa-hand-holding-medical" style="color:#0284c7;"></i> Bấm vào đây để chọn dịch vụ y tế...</span>
            ` : `
              ${B.selectedSkillKeys.map(k => {
                const sk = WZ_SKILLS.find(x => x.k === k) || { n: k };
                return `<span class="wz-skill-pill" data-testid="wz-skill-pill-${k}" style="background:#e0f2fe;color:#0369a1;font-size:12px;font-weight:700;padding:2px 8px;border-radius:6px;display:inline-flex;align-items:center;gap:4px;border:1px solid #bae6fd;">
                  ${sk.n}
                  <i class="fa-solid fa-xmark" data-act="removeSkill" data-v="${k}" style="cursor:pointer;font-size:10.5px;color:#0284c7;" title="Bỏ chọn"></i>
                </span>`;
              }).join('')}
            `}
          </div>
          <div style="display:flex;align-items:center;gap:4px;">
            <span style="width:22px;height:22px;border-radius:50%;background:${B.skillsDropdownOpen ? '#0284c7' : '#f1f5f9'};color:${B.skillsDropdownOpen ? '#fff' : '#64748b'};display:inline-flex;align-items:center;justify-content:center;font-size:11px;transition:all 0.2s;">
              <i class="fa-solid ${B.skillsDropdownOpen ? 'fa-chevron-up' : 'fa-chevron-down'}"></i>
            </span>
          </div>
        </div>

        <!-- POPUP SỔ DANH SÁCH 6 DỊCH VỤ -->
        ${B.skillsDropdownOpen ? `
        <div id="wzServiceDropdownList" data-testid="wz-services-list" class="wz-service-dropdown-list" style="position:absolute;top:calc(100% + 4px);left:0;right:0;background:#ffffff;border:1.5px solid #0284c7;border-radius:12px;box-shadow:0 12px 25px -5px rgba(15,23,42,0.2);z-index:9999;padding:6px;max-height:260px;overflow-y:auto;">
          ${WZ_SKILLS.map(s => {
            const isChecked = B.selectedSkillKeys.includes(s.k);
            return `
            <div class="wz-dropdown-row ${isChecked ? 'selected' : ''}" data-testid="wz-skill-item-${s.k}" data-act="toggleSkillInDropdown" data-v="${s.k}" style="display:flex;align-items:center;justify-content:space-between;padding:7px 10px;border-radius:7px;cursor:pointer;margin-bottom:2px;background:${isChecked ? '#f0f9ff' : 'transparent'};transition:all 0.15s ease;">
              <div style="display:flex;align-items:center;gap:8px;flex:1;">
                <input type="checkbox" data-testid="wz-skill-check-${s.k}" ${isChecked ? 'checked' : ''} style="width:16px;height:16px;accent-color:#0284c7;pointer-events:none;cursor:pointer;">
                <div>
                  <div style="font-size:12.5px;font-weight:750;color:${isChecked ? '#0284c7' : '#0f172a'};">${s.n}</div>
                  <div style="font-size:10.5px;color:#64748b;margin-top:1px;">${s.d}</div>
                </div>
              </div>
              <div style="font-size:11.5px;font-weight:800;color:#059669;white-space:nowrap;margin-left:8px;">
                ${(s.basePrice || 200000).toLocaleString('vi-VN')}đ
              </div>
            </div>
            `;
          }).join('')}
          <div style="border-top:1px solid #e2e8f0;padding:5px 8px 1px;display:flex;align-items:center;justify-content:space-between;margin-top:4px;">
            <span style="font-size:11px;color:#64748b;font-weight:600;">Đã chọn: <strong style="color:#0284c7;">${selectedCount} dịch vụ</strong></span>
            <button type="button" data-act="closeSkillsDropdown" style="background:#0284c7;color:#fff;border:none;padding:3px 12px;border-radius:6px;font-size:11px;font-weight:750;cursor:pointer;">
              <i class="fa-solid fa-check"></i> Xong
            </button>
          </div>
        </div>
        ` : ''}
      </div>

      <!-- HỌ TÊN NGƯỜI BỆNH & TUỔI -->
      <div style="display:flex!important;flex-direction:row!important;gap:14px!important;align-items:flex-end!important;flex-wrap:wrap!important;">
        <div style="width:340px!important;max-width:100%!important;">
          <label class="wz-label-compact" style="display:inline-flex;align-items:center;gap:5px;margin-bottom:5px;font-size:13.5px;font-weight:700;color:#334155;"><i class="fa-solid fa-user-injured" style="color:var(--primary-blue);"></i> Họ tên người bệnh (Bắt buộc):</label>
          <input type="text" id="wzPatientName" data-testid="wz-patient-name" class="wz-input-compact" style="height:40px!important;padding:7px 12px!important;font-size:13.5px!important;border-radius:10px!important;" placeholder="Nhập họ tên người bệnh (VD: Bà Trần Thị Lan)" value="${escapeHtml(B.patientName || '')}" oninput="B.patientName=this.value" onblur="B.patientName=this.value.trim()">
        </div>
        <div style="width:120px!important;">
          <label class="wz-label-compact" style="display:inline-flex;align-items:center;gap:5px;margin-bottom:5px;font-size:13.5px;font-weight:700;color:#334155;"><i class="fa-solid fa-cake-candles" style="color:var(--primary-blue);"></i> Tuổi:</label>
          <input type="text" inputmode="numeric" pattern="[0-9]*" maxlength="3" id="wzExactAge" data-testid="wz-patient-age" class="wz-input-compact" style="height:40px!important;padding:7px 12px!important;font-size:13.5px!important;border-radius:10px!important;" placeholder="Ví dụ: 70" value="${escapeHtml(B.patientExactAge || '')}" oninput="this.value=this.value.replace(/\D/g,'').slice(0,3); B.patientExactAge=this.value;">
        </div>
      </div>

      <!-- TÌNH TRẠNG VẬN ĐỘNG (DẠNG Ô TÍCH) -->
      <div style="width:100%!important;display:block!important;">
        <label class="wz-label-compact" style="display:inline-flex;align-items:center;gap:5px;margin-bottom:6px!important;font-size:13.5px;font-weight:700;color:#334155;"><i class="fa-solid fa-person-walking" style="color:var(--primary-blue);"></i> Tình trạng vận động:</label>
        <div class="wz-pills-compact" style="display:flex!important;flex-direction:row!important;flex-wrap:wrap!important;gap:10px 14px!important;align-items:center!important;box-sizing:border-box!important;">
          ${WZ_PATIENT.map(x=>{
            const patientList = Array.isArray(B.patient) ? B.patient : (B.patient ? [B.patient] : []);
            const isSel = patientList.includes(x[0]);
            const cleanText = x[1].replace('🚶 ','').replace('🧑‍🦽 ','').replace('🛏️ ','').replace('🫁 ','');
            return `<div role="checkbox" aria-checked="${isSel}" class="wz-patient-check-box ${isSel?'sel':''}" data-testid="wz-patient-status-${x[0]}" data-act="patient" data-v="${x[0]}" style="display:inline-flex!important;align-items:center!important;gap:8px!important;padding:8px 14px!important;font-size:13px!important;border-radius:10px!important;border:1.5px solid ${isSel?'#0284c7':'#cbd5e1'}!important;background:${isSel?'#f0f9ff':'#ffffff'}!important;color:${isSel?'#0369a1':'#334155'}!important;font-weight:700!important;cursor:pointer!important;user-select:none!important;transition:all 0.15s ease!important;">
              <input type="checkbox" ${isSel?'checked':''} tabindex="-1" style="width:16px!important;height:16px!important;accent-color:#0284c7!important;pointer-events:none!important;margin:0!important;cursor:pointer!important;">
              <span>${cleanText}</span>
            </div>`;
          }).join('')}
        </div>
      </div>

      <!-- TIỀN SỬ BỆNH LÝ -->
      <div class="wz-compact-field">
        <label class="wz-label-compact" style="display:inline-flex;align-items:center;gap:5px;margin-bottom:5px;font-size:13.5px;font-weight:700;color:#334155;"><i class="fa-solid fa-notes-medical" style="color:var(--primary-blue);"></i> Lưu ý:</label>
        <input type="text" id="wzMedicalHistory" data-testid="wz-medical-history" class="wz-input-compact" style="height:40px!important;padding:7px 12px!important;font-size:13.5px!important;border-radius:10px!important;" placeholder="Dặn dò, lưu ý đặc biệt cho Điều dưỡng... (hoặc để trống)" value="${escapeHtml(B.medicalHistory || '')}" oninput="B.medicalHistory=this.value.trim()">
      </div>
    </div>
    `;
  }
  else if(B.step===2){
    const isTab2Open = (B.tab2Open === true);
    if (isTab2Open && !B.timeMode) {
      B.timeMode = 'custom';
    }
    const priceWeek = calculateBookingPrice('week');
    const priceMonth = calculateBookingPrice('month');
    const priceCustom = calculateBookingPrice('custom');
    const calcCurrent = calculateBookingPrice();
    const displayPriceDay = (B.timeMode === 'custom' && B.pickedDates && B.pickedDates.length > 0) ? `${fmt(priceCustom.finalTotal)}đ` : '0đ';
    const displayPriceWeek = (B.timeMode === 'week') ? `${fmt(priceWeek.finalTotal)}đ` : '0đ';
    const displayPriceMonth = (B.timeMode === 'month') ? `${fmt(priceMonth.finalTotal)}đ` : '0đ';
    if(isWeekMode()){ const wd=firstWeekDay(); if(dowOf(B.dateStr)!==wd) B.dateStr=nextDatesOfWeekday(wd,1)[0]; }

    let timeDisplayTitle = 'Chọn khung giờ chăm sóc';
    let timeDisplayPrice = '';

    if (B.shiftChosen) {
      if (B.timingMode === "custom") {
        timeDisplayTitle = (B.customStartTime || "08:00") + " – " + (B.customEndTime || "12:00");
        const startH = parseTimeStrToHours(B.customStartTime || '08:00');
        const endH = parseTimeStrToHours(B.customEndTime || '12:00');
        let cDur = Math.max(1.0, Math.round((endH - startH) * 10) / 10);
        timeDisplayPrice = fmt(Math.round(cDur * getPrimaryHourlyRate())) + "đ / ca";
      } else {
        const cur = SHIFTS_DATA[B.shiftKey] || SHIFTS_DATA.CA_5H || SHIFTS_DATA.CA_2H;
        timeDisplayTitle = cur.timeRange || cur.name;
        const curDur = Number(cur.durationHours || 2);
        timeDisplayPrice = fmt(Math.round(curDur * getPrimaryHourlyRate())) + "đ / " + (cur.unit || 'ca');
      }
    } else {
      timeDisplayTitle = 'Chọn khung giờ chăm sóc';
      timeDisplayPrice = '';
    }

    h = step1BadgeHtml + `
    <style>
      .wz-step2-layout {
        display: flex !important;
        flex-direction: row !important;
        gap: 20px !important;
        align-items: flex-start !important;
        width: 100% !important;
        max-width: 100% !important;
        margin: 0 !important;
        box-sizing: border-box !important;
      }
      .step2-cal-col {
        width: 430px !important;
        min-width: 380px !important;
        max-width: 460px !important;
        flex-shrink: 0 !important;
        box-sizing: border-box !important;
      }
      .step2-opts-col {
        flex: 1 1 0% !important;
        min-width: 0 !important;
        width: auto !important;
        box-sizing: border-box !important;
      }
      .tw-pcal-cell:hover:not(.is-past) {
        border-color: #0284c7 !important;
        transform: translateY(-1px);
        box-shadow: 0 2px 6px rgba(2, 132, 199, 0.12) !important;
      }
      .shift-trigger {
        transition: all 0.15s ease !important;
      }
      .shift-trigger:hover {
        border-color: #0284c7 !important;
        box-shadow: 0 2px 8px rgba(2, 132, 199, 0.1) !important;
      }
      .time-bar-btn {
        transition: all 0.15s ease !important;
      }
      .time-bar-btn:hover {
        border-color: #0284c7 !important;
        background: #f0f9ff !important;
        transform: translateY(-1px) !important;
        box-shadow: 0 2px 6px rgba(2, 132, 199, 0.08) !important;
      }
      .tw-week-card:not(.is-past):hover {
        transform: translateY(-2px);
        border-color: #0284c7 !important;
        box-shadow: 0 4px 12px rgba(2, 132, 199, 0.15) !important;
      }
      .time-opt-card {
        transition: all 0.15s ease !important;
      }
      .time-opt-card:hover {
        transform: translateY(-1px);
        border-color: #0284c7 !important;
        box-shadow: 0 3px 8px rgba(2, 132, 199, 0.08);
      }
      .wz-chip {
        transition: all 0.15s ease !important;
      }
      .wz-chip:hover {
        border-color: #0284c7 !important;
      }

      /* ================= RESPONSIVE MOBILE & TABLET ================= */
      @media (max-width: 900px) {
        .wz-step2-layout {
          flex-direction: column !important;
          gap: 16px !important;
          width: 100% !important;
          max-width: 100% !important;
        }
        .step2-cal-col {
          width: 100% !important;
          min-width: 0 !important;
          max-width: 100% !important;
          margin: 0 auto !important;
        }
        .step2-opts-col {
          width: 100% !important;
          min-width: 0 !important;
          max-width: 100% !important;
          margin: 0 auto !important;
        }
      }

      @media (max-width: 480px) {
        .tw-desk-booklet {
          border-radius: 12px !important;
        }
        .tw-pcal-cell {
          height: 33px !important;
        }
        .tw-pcal-cell .day-num {
          font-size: 11.5px !important;
        }
        .tw-pcal-cell .day-badge {
          font-size: 7px !important;
          padding: 0 2px !important;
        }
        .time-opt-card {
          padding: 6px 4px !important;
        }
      }
    </style>

    <div style="display:flex;align-items:center;justify-content:space-between;margin:0 0 14px 0;width:100%;">
      <div style="display:flex;align-items:center;gap:8px;">
        <span style="width:4px;height:18px;background:#0284c7;border-radius:9999px;display:inline-block;"></span>
        <h3 style="margin:0;font-size:16.5px;font-weight:700;color:#0f172a;letter-spacing:-0.02em;">Chọn thời gian & tần suất đặt lịch</h3>
      </div>
    </div>

    <div class="wz-step2-layout">
      <!-- CỘT TRÁI: CUỐN SỔ LỊCH ĐỂ BÀN (CALENDAR BOOKLET) -->
      <div class="step2-cal-col">
        ${renderStep2CalendarBooklet()}
      </div>

      <!-- CỘT PHẢI: 2 PHẦN HÀNG DỌC (RỘNG RÃI, PHÓNG TO, GỌN GÀNG SẠCH SẼ) -->
      <div class="step2-opts-col" style="flex:1 1 0%!important;min-width:0!important;width:auto!important;display:flex;flex-direction:column;gap:16px;">

        <!-- PHẦN 1: KHUNG GIỜ CHĂM SÓC -->
        <div class="s2-step-card" style="background:#ffffff;border:1.5px solid #e2e8f0;border-radius:16px;padding:16px 20px;box-shadow:0 1px 4px rgba(0,0,0,0.04);">
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px;">
            <div style="font-size:15.5px;font-weight:800;color:#0f172a;display:flex;align-items:center;gap:10px;">
              <span style="display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:50%;background:#0284c7;color:#ffffff;font-size:13px;font-weight:900;">1</span>
              <span>Khung giờ chăm sóc</span>
            </div>
            ${B.shiftChosen ? `
            <span style="font-size:12px;color:#0284c7;font-weight:700;background:#e0f2fe;padding:3px 10px;border-radius:6px;cursor:pointer;" data-act="toggleTimeDropdown">
              <i class="fa-solid fa-arrows-rotate"></i> Đổi ca
            </span>` : ''}
          </div>

          <!-- THANH CHỌN THỜI GIAN (PHÓNG TO, BỎ CHÚ THÍCH THỪA) -->
          <div class="shift-trigger ${B.timeDropdownOpen ? 'active' : ''} ${!B.shiftChosen ? 'empty' : ''}" data-act="toggleTimeDropdown" style="cursor:pointer;border:1.5px solid ${B.timeDropdownOpen ? '#0284c7' : (!B.shiftChosen ? '#cbd5e1' : '#bae6fd')};background:${B.timeDropdownOpen ? '#f0f9ff' : (!B.shiftChosen ? '#f8fafc' : '#ffffff')};padding:13px 18px;border-radius:12px;display:flex;align-items:center;justify-content:space-between;box-shadow:${B.timeDropdownOpen ? '0 0 0 2px rgba(2,132,199,0.15)' : 'none'};min-height:52px;box-sizing:border-box;">
            <div style="display:flex;align-items:center;gap:12px;">
              <i class="fa-regular fa-clock" style="font-size:18px;color:${B.shiftChosen ? '#0284c7' : '#64748b'};"></i>
              <span style="margin:0;font-size:15px;color:${B.shiftChosen ? '#0f172a' : '#475569'};font-weight:${B.shiftChosen ? '800' : '700'};line-height:1.3;">${timeDisplayTitle}</span>
            </div>
            <div style="display:flex;align-items:center;gap:10px;">
              ${timeDisplayPrice ? `<span style="font-size:14.5px;font-weight:900;color:#dc2626;">${timeDisplayPrice}</span>` : ''}
              <span class="shift-arrow" style="font-size:13px;color:#0284c7;display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:50%;background:${B.timeDropdownOpen ? '#0284c7' : '#e0f2fe'};color:${B.timeDropdownOpen ? '#ffffff' : '#0284c7'};"><i class="fa-solid ${B.timeDropdownOpen ? 'fa-chevron-up' : 'fa-chevron-down'}"></i></span>
            </div>
          </div>

          <!-- DROPDOWN 2 NÚT CHỌN CA / TỰ CHỈNH GIỜ -->
          ${B.timeDropdownOpen ? `
          <div class="time-two-bars-dropdown" style="padding:8px;gap:8px;margin-top:8px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;display:flex;flex-direction:column;">
            <button type="button" class="time-bar-btn" data-act="openPresetModal" onclick="event.stopPropagation(); openUnifiedTimeModal('preset');" style="padding:10px 14px;background:#ffffff;border:1.5px solid #cbd5e1;border-radius:10px;cursor:pointer;display:flex;align-items:center;justify-content:space-between;width:100%;text-align:left;">
              <div class="tbb-left" style="gap:10px;display:flex;align-items:center;">
                <div class="tbb-icon" style="width:32px;height:32px;border-radius:8px;background:#eff6ff;color:#0284c7;display:flex;align-items:center;justify-content:center;font-size:14px;"><i class="fa-solid fa-calendar-check"></i></div>
                <div class="tbb-info">
                  <span class="tbb-title" style="font-size:13.5px;font-weight:800;color:#0f172a;display:block;">Ca trực cố định</span>
                  <span class="tbb-sub" style="font-size:11.5px;color:#64748b;">Khung ca sáng, chiều, tối hoặc cả ngày</span>
                </div>
              </div>
              <div class="tbb-action" style="display:flex;align-items:center;gap:6px;">
                <span class="tbb-badge" style="font-size:11px;padding:3px 10px;background:#f1f5f9;color:#0284c7;border-radius:6px;font-weight:700;">Chọn ca</span>
                <i class="fa-solid fa-chevron-right" style="font-size:11px;color:#94a3b8;"></i>
              </div>
            </button>

            <button type="button" class="time-bar-btn" data-act="openCustomModal" onclick="event.stopPropagation(); openUnifiedTimeModal('custom');" style="padding:10px 14px;background:#ffffff;border:1.5px solid #cbd5e1;border-radius:10px;cursor:pointer;display:flex;align-items:center;justify-content:space-between;width:100%;text-align:left;">
              <div class="tbb-left" style="gap:10px;display:flex;align-items:center;">
                <div class="tbb-icon" style="width:32px;height:32px;border-radius:8px;background:#eff6ff;color:#0284c7;display:flex;align-items:center;justify-content:center;font-size:14px;"><i class="fa-solid fa-sliders"></i></div>
                <div class="tbb-info">
                  <span class="tbb-title" style="font-size:13.5px;font-weight:800;color:#0f172a;display:block;">Giờ tự chọn</span>
                  <span class="tbb-sub" style="font-size:11.5px;color:#64748b;">Tự do chỉnh giờ bắt đầu & kết thúc</span>
                </div>
              </div>
              <div class="tbb-action" style="display:flex;align-items:center;gap:6px;">
                <span class="tbb-badge" style="font-size:11px;padding:3px 10px;background:#f1f5f9;color:#0284c7;border-radius:6px;font-weight:700;">Tự chỉnh giờ</span>
                <i class="fa-solid fa-chevron-right" style="font-size:11px;color:#94a3b8;"></i>
              </div>
            </button>
          </div>` : ''}
        </div>

        <!-- PHẦN 2: GÓI & NGÀY CHĂM SÓC (GẬP MỞ / ĐÓNG KHI CHƯA DÙNG) -->
        ${!isTab2Open ? `
        <!-- PHẦN 2: THU GỌN / ĐÓNG LẠI KHI CHƯA DÙNG -->
        <div class="s2-step-card is-collapsed" data-act="toggleTab2" style="background:#ffffff;border:1.5px solid #cbd5e1;border-radius:16px;padding:16px 20px;box-shadow:0 1px 4px rgba(0,0,0,0.04);cursor:pointer;min-height:52px;box-sizing:border-box;transition:all 0.15s ease;">
          <div style="display:flex;align-items:center;justify-content:space-between;">
            <div style="display:flex;align-items:center;gap:10px;">
              <span style="display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:50%;background:#e0f2fe;color:#0284c7;font-size:13px;font-weight:900;">2</span>
              <div style="font-size:15.5px;font-weight:800;color:#0f172a;">Gói & Ngày chăm sóc</div>
            </div>
            <div style="display:flex;align-items:center;">
              <span class="s2-btn-toggle" style="width:34px;height:34px;border-radius:50%;background:#f0f9ff;border:1.5px solid #bae6fd;color:#0284c7;display:inline-flex;align-items:center;justify-content:center;font-size:13px;">
                <i class="fa-solid fa-chevron-down"></i>
              </span>
            </div>
          </div>
        </div>
        ` : `
        <!-- PHẦN 2: ĐANG MỞ RỘNG (GÓI & NGÀY CHĂM SÓC) -->
        <div class="s2-step-card is-active" style="background:#ffffff;border:1.5px solid #0284c7;border-radius:16px;padding:16px 20px;box-shadow:0 3px 12px rgba(2,132,199,0.06);">
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px;padding-bottom:10px;border-bottom:1px solid #f1f5f9;">
            <div style="font-size:15.5px;font-weight:800;color:#0f172a;display:flex;align-items:center;gap:10px;">
              <span style="display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:50%;background:#0284c7;color:#ffffff;font-size:13px;font-weight:900;">2</span>
              <span>Gói & Ngày chăm sóc</span>
            </div>
            <button type="button" data-act="toggleTab2" class="s2-btn-toggle" style="width:34px;height:34px;border-radius:50%;background:#f0f9ff;border:1.5px solid #bae6fd;color:#0284c7;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;font-size:13px;" title="Đóng tab lại">
              <i class="fa-solid fa-chevron-up"></i>
            </button>
          </div>

          <!-- 3 THẺ CHỌN GÓI (THEO NGÀY, THEO TUẦN, THEO THÁNG) -->
          <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-bottom:12px;">
            <div class="time-opt-card ${B.timeMode==='custom'?'sel':''}" data-act="timeMode" data-v="custom" style="padding:10px 12px;border:1.5px solid ${B.timeMode==='custom' ? '#0284c7' : '#cbd5e1'};background:${B.timeMode==='custom' ? '#f0f9ff' : '#ffffff'};border-radius:12px;cursor:pointer;position:relative;box-shadow:${B.timeMode==='custom' ? '0 0 0 2px rgba(2,132,199,0.15)' : 'none'};">
              <div style="display:flex;align-items:center;justify-content:space-between;">
                <span style="font-size:13.5px;font-weight:800;color:#0f172a;">Theo Ngày</span>
                <span style="font-size:10px;font-weight:800;color:#0284c7;background:#e0f2fe;padding:2px 6px;border-radius:4px;">Linh hoạt</span>
              </div>
              <div style="margin-top:6px;font-size:14.5px;font-weight:900;color:#0284c7;">
                ${displayPriceDay}
              </div>
            </div>

            <div class="time-opt-card ${B.timeMode==='week'?'sel':''}" data-act="timeMode" data-v="week" style="padding:10px 12px;border:1.5px solid ${B.timeMode==='week' ? '#0284c7' : '#cbd5e1'};background:${B.timeMode==='week' ? '#f0f9ff' : '#ffffff'};border-radius:12px;cursor:pointer;position:relative;box-shadow:${B.timeMode==='week' ? '0 0 0 2px rgba(2,132,199,0.15)' : 'none'};">
              <div style="display:flex;align-items:center;justify-content:space-between;">
                <span style="font-size:13.5px;font-weight:800;color:#0f172a;">Theo Tuần</span>
                <span style="font-size:10px;font-weight:800;color:#0369a1;background:#e0f2fe;padding:2px 6px;border-radius:4px;">-5%</span>
              </div>
              <div style="margin-top:6px;font-size:14.5px;font-weight:900;color:#0284c7;">
                ${displayPriceWeek}
              </div>
            </div>

            <div class="time-opt-card ${B.timeMode==='month'?'sel':''}" data-act="timeMode" data-v="month" style="padding:10px 12px;border:1.5px solid ${B.timeMode==='month' ? '#0284c7' : '#cbd5e1'};background:${B.timeMode==='month' ? '#f0f9ff' : '#ffffff'};border-radius:12px;cursor:pointer;position:relative;box-shadow:${B.timeMode==='month' ? '0 0 0 2px rgba(2,132,199,0.15)' : 'none'};">
              <div style="display:flex;align-items:center;justify-content:space-between;">
                <span style="font-size:13.5px;font-weight:800;color:#0f172a;">Theo Tháng</span>
                <span style="font-size:10px;font-weight:800;color:#15803d;background:#dcfce7;padding:2px 6px;border-radius:4px;">-15%</span>
              </div>
              <div style="margin-top:6px;font-size:14.5px;font-weight:900;color:#16a34a;">
                ${displayPriceMonth}
              </div>
            </div>
          </div>

                    <!-- CẤU HÌNH THEO TUẦN -->
          ${B.timeMode==='week' ? `
          <div class="custom-days-box" style="background:#f0f9ff;border:1.5px solid #bae6fd;border-radius:10px;padding:10px;margin-bottom:10px;">
            <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;">
              <span style="font-size:12px;font-weight:800;color:#0369a1;"><i class="fa-solid fa-calendar-week"></i> Chọn số tuần chăm sóc:</span>
              <div style="display:inline-flex;align-items:center;gap:6px;">
                <select id="wzWeekDurationSelect" style="padding:4px 10px;font-size:12px;font-weight:700;border-radius:7px;border:1.5px solid #0284c7;background:#ffffff;color:#0369a1;cursor:pointer;outline:none;">
                  ${Array.from({length: 12}, (_, i) => i + 1).map(w => `
                    <option value="${w}" ${(parseInt(B.weekDuration) || 1) === w ? 'selected' : ''}>${w} tuần (${w * (B.selectedDaysOfWeek||[]).length} buổi)</option>
                  `).join('')}
                </select>
              </div>
            </div>
            <div style="display:flex;gap:5px;flex-wrap:wrap;align-items:center;justify-content:space-between;">
              ${[
                {v:1, l:'T2'}, {v:2, l:'T3'}, {v:3, l:'T4'},
                {v:4, l:'T5'}, {v:5, l:'T6'}, {v:6, l:'T7'}, {v:0, l:'CN'}
              ].map(d=>`
                <button type="button" class="wz-chip ${B.selectedDaysOfWeek.includes(d.v)?'sel':''}" data-act="toggleDayOfWeek" data-v="${d.v}" style="flex:1;min-width:32px;padding:4px 0;font-size:11.5px;font-weight:700;border-radius:6px;border:1.5px solid ${B.selectedDaysOfWeek.includes(d.v) ? '#0284c7' : '#cbd5e1'};background:${B.selectedDaysOfWeek.includes(d.v) ? '#0284c7' : '#ffffff'};color:${B.selectedDaysOfWeek.includes(d.v) ? '#ffffff' : '#334155'};cursor:pointer;text-align:center;">${d.l}</button>
              `).join('')}
            </div>
            <div style="margin-top:6px;font-size:11px;color:#0369a1;font-weight:700;text-align:center;">
              Đã chọn: ${(B.selectedDaysOfWeek||[]).length} buổi/tuần × ${B.weekDuration||1} tuần = <strong>${((B.selectedDaysOfWeek||[]).length)*(B.weekDuration||1)} buổi</strong>
            </div>
          </div>` : ''}

          <!-- CẤU HÌNH THEO THÁNG -->
          ${B.timeMode==='month' ? `
          <div class="custom-days-box" style="background:#f0f9ff;border:1.5px solid #bae6fd;border-radius:10px;padding:10px;margin-bottom:10px;">
            <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;">
              <span style="font-size:12px;font-weight:800;color:#0369a1;"><i class="fa-solid fa-calendar"></i> Số tháng đăng ký:</span>
              <select id="wzMonthDurationSelect" style="padding:4px 10px;font-size:12px;font-weight:700;border-radius:7px;border:1.5px solid #0284c7;background:#ffffff;color:#0369a1;cursor:pointer;outline:none;">
                ${[1, 2, 3].map(m => `
                  <option value="${m}" ${(parseInt(B.monthDuration) || 1) === m ? 'selected' : ''}>${m} tháng (Tối đa 3 tháng)</option>
                `).join('')}
              </select>
            </div>
            <div style="display:gap:6px;display:flex;">
              <button type="button" class="wz-chip ${B.monthModeType==='full30'?'sel':''}" data-act="monthType" data-v="full30" style="flex:1;padding:6px;font-size:11.5px;font-weight:700;border-radius:6px;border:1.5px solid ${B.monthModeType==='full30' ? '#0284c7' : '#cbd5e1'};background:${B.monthModeType==='full30' ? '#0284c7' : '#ffffff'};color:${B.monthModeType==='full30' ? '#ffffff' : '#334155'};cursor:pointer;">Trọn gói 30 ngày / tháng</button>
              <button type="button" class="wz-chip ${B.monthModeType==='customMonthDays'?'sel':''}" data-act="monthType" data-v="customMonthDays" style="flex:1;padding:6px;font-size:11.5px;font-weight:700;border-radius:6px;border:1.5px solid ${B.monthModeType==='customMonthDays' ? '#0284c7' : '#cbd5e1'};background:${B.monthModeType==='customMonthDays' ? '#0284c7' : '#ffffff'};color:${B.monthModeType==='customMonthDays' ? '#ffffff' : '#334155'};cursor:pointer;">Chọn số ngày / tháng</button>
            </div>
            ${B.monthModeType==='customMonthDays' ? `
            <div style="display:flex;align-items:center;justify-content:center;gap:6px;margin-top:6px;">
              <label style="font-size:11.5px;font-weight:700;color:#0369a1;">Số ngày mỗi tháng:</label>
              <input type="number" id="wzCustomMonthDaysInput" class="custom-days-input" value="${B.customMonthDaysCount || 20}" min="1" max="31" style="width:55px;padding:3px 6px;border:1.5px solid #0284c7;border-radius:5px;font-size:12.5px;font-weight:800;color:#0f172a;text-align:center;">
              <span style="font-size:11px;color:#64748b;">ngày</span>
            </div>` : ''}
            <div style="margin-top:6px;font-size:11px;color:#0369a1;font-weight:700;text-align:center;">
              Tổng gói: ${(B.monthModeType==='full30'?30:(B.customMonthDaysCount||20))} ngày/tháng × ${(parseInt(B.monthDuration)||1)} tháng = <strong>${(B.monthModeType==='full30'?30:(B.customMonthDaysCount||20))*(parseInt(B.monthDuration)||1)} ngày</strong>
            </div>
          </div>
          
          <!-- NGÀY BẮT ĐẦU CHO GÓI THÁNG -->
          <div style="margin-top:8px;">
            <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:4px;">
              <div style="font-size:11.5px;color:#475569;font-weight:700;">Ngày bắt đầu chăm sóc:</div>
              <input type="date" id="wzMonthCustomStartDate" value="${B.dateStr || ymd(0)}" min="${ymd(0)}" style="padding:2px 6px;font-size:11px;font-weight:700;border:1.5px solid #0284c7;border-radius:6px;color:#0f172a;cursor:pointer;">
            </div>
            <div class="wz-row" style="gap:5px;display:flex;flex-wrap:wrap;">
              ${[0, 1, 2, 3].map(offset => {
                const d = ymd(offset);
                const label = offset === 0 ? 'Hôm nay' : (offset === 1 ? 'Ngày mai' : `+${offset} ngày`);
                return `
                <button type="button" class="wz-chip ${B.dateStr===d?'sel':''}" data-act="monthDate" data-v="${d}" style="padding:4px 10px;font-size:11.5px;font-weight:700;border-radius:6px;border:1.5px solid ${B.dateStr===d ? '#0284c7' : '#cbd5e1'};background:${B.dateStr===d ? '#0284c7' : '#ffffff'};color:${B.dateStr===d ? '#ffffff' : '#334155'};cursor:pointer;">${label} (${dmy(d).slice(0,5)})</button>
                `;
              }).join('')}
            </div>
          </div>` : ''}

          <!-- DẢI TUẦN CHỌN NGÀY -->
          ${B.timeMode==='custom' ? renderStep2WeekStrip() : ''}

          <!-- NGÀY BẮT ĐẦU CHO GÓI TUẦN -->
          ${isWeekMode() ? `
          <div style="margin-top:6px;">
            <div style="font-size:11.5px;color:#475569;font-weight:700;margin-bottom:4px;">Ngày bắt đầu:</div>
            <div class="wz-row" style="gap:5px;display:flex;flex-wrap:wrap;">
              ${nextDatesOfWeekday(firstWeekDay(), 4).map(d=>`
                <button type="button" class="wz-chip ${B.dateStr===d?'sel':''}" data-act="weekDate" data-v="${d}" style="padding:4px 10px;font-size:11.5px;font-weight:700;border-radius:6px;border:1.5px solid ${B.dateStr===d ? '#0284c7' : '#cbd5e1'};background:${B.dateStr===d ? '#0284c7' : '#ffffff'};color:${B.dateStr===d ? '#ffffff' : '#334155'};cursor:pointer;">${weekdayLabel(firstWeekDay())}, ${dmy(d).slice(0,5)}</button>
              `).join('')}
            </div>
          </div>` : ''}

        </div>
        `}

      </div>
    </div>`;
  }
  
  
  
  
  
  
  else if(B.step===3){
    const currentDistrict = B.district || 'Liên Chiểu';
    const districts = ['Liên Chiểu', 'Hải Châu', 'Thanh Khê', 'Sơn Trà', 'Ngũ Hành Sơn', 'Cẩm Lệ'];

    // Bước 3 chỉ có 2 trạng thái hiển thị: 'landing' (màn hình chọn phương thức) hoặc 'manual' (danh sách điều dưỡng)
    if (B.nurseSelectMode !== 'manual') {
      B.nurseSelectMode = 'landing';
    }
    const selectMode = B.nurseSelectMode;

    // -------------------------------------------------------------
    // 1. MÀN HÌNH RIÊNG CHỈ CÓ 2 THẺ LỰA CHỌN PHƯƠNG THỨC (GỌN GÀNG, HIỆN ĐẠI, BỚT CHỮ)
    if (selectMode === 'landing') {
      h = step1BadgeHtml + `
      <div style="display:flex;align-items:center;justify-content:space-between;margin:0 0 16px 0;width:100%;">
        <div style="display:flex;align-items:center;gap:8px;">
          <span style="width:4px;height:18px;background:#0284c7;border-radius:9999px;display:inline-block;"></span>
          <h3 style="margin:0;font-size:16.5px;font-weight:800;color:#0f172a;letter-spacing:-0.02em;">Phương thức lựa chọn Điều dưỡng</h3>
        </div>
      </div>

      <div style="text-align:center; margin: 6px 0 20px 0;">
        <h4 style="font-size: 18px; font-weight: 800; color: #0f172a; margin: 0 0 5px 0; letter-spacing: -0.02em;">
          Bạn muốn chọn Điều dưỡng theo hình thức nào?
        </h4>
        <p style="font-size: 13px; color: #64748b; margin: 0;">

        </p>
      </div>

      <!-- 2 THẺ LỰA CHỌN GỌN GÀNG, BỚT CHÚ THÍCH, ĐỔ BÓNG HIỆN ĐẠI -->
      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin: 0 auto 20px auto; max-width: 780px;">
        <!-- THẺ 1: TỰ CHỌN ĐIỀU DƯỠNG -->
        <div onclick="setNurseSelectMode('manual')"
             class="nurse-select-mode-card"
             style="cursor: pointer; padding: 22px 20px; border-radius: 16px; border: 1.5px solid #e2e8f0; background: #ffffff; box-shadow: 0 4px 16px rgba(15,23,42,0.04); text-align: center; display: flex; flex-direction: column; align-items: center; justify-content: space-between; transition: all 0.25s ease;">
          <div style="width: 100%;">
            <div style="width: 52px; height: 52px; border-radius: 14px; background: linear-gradient(135deg, #e0f2fe, #bae6fd); color: #0284c7; display: flex; align-items: center; justify-content: center; font-size: 22px; margin: 0 auto 12px auto; box-shadow: 0 4px 12px rgba(2, 132, 199, 0.15);">
              <i class="fa-solid fa-user-nurse"></i>
            </div>
            <h4 style="font-size: 16.5px; font-weight: 800; color: #0f172a; margin: 0 0 6px 0;">Tự chọn Điều dưỡng</h4>
            <p style="font-size: 12.5px; color: #64748b; line-height: 1.45; margin: 0 0 16px 0;">
              Xem hồ sơ chuyên môn, kinh nghiệm & chủ động chọn y tá theo ý muốn.
            </p>
          </div>
          <div class="mode-card-btn" style="padding: 8px 18px; border-radius: 99px; background: #0284c7; color: #ffffff; font-size: 12.5px; font-weight: 700; display: inline-flex; align-items: center; gap: 6px; box-shadow: 0 2px 8px rgba(2, 132, 199, 0.25); transition: all 0.2s;">
            <span>Xem danh sách</span> <i class="fa-solid fa-arrow-right" style="font-size: 11px;"></i>
          </div>
        </div>

        <!-- THẺ 2: GHÉP CA TỰ ĐỘNG -->
        <div onclick="setNurseSelectMode('auto')"
             class="nurse-select-mode-card"
             style="cursor: pointer; padding: 22px 20px; border-radius: 16px; border: 1.5px solid #e2e8f0; background: #ffffff; box-shadow: 0 4px 16px rgba(15,23,42,0.04); text-align: center; display: flex; flex-direction: column; align-items: center; justify-content: space-between; transition: all 0.25s ease;">
          <div style="width: 100%;">
            <div style="width: 52px; height: 52px; border-radius: 14px; background: linear-gradient(135deg, #fef3c7, #fde68a); color: #d97706; display: flex; align-items: center; justify-content: center; font-size: 22px; margin: 0 auto 12px auto; box-shadow: 0 4px 12px rgba(217, 119, 6, 0.15);">
              <i class="fa-solid fa-bolt"></i>
            </div>
            <h4 style="font-size: 16.5px; font-weight: 800; color: #0f172a; margin: 0 0 6px 0;">Ghép ca tự động</h4>
            <p style="font-size: 12.5px; color: #64748b; line-height: 1.45; margin: 0 0 16px 0;">
              Hệ thống tự động phát yêu cầu đến các Điều dưỡng rảnh ca gần bạn nhất.
            </p>
          </div>
          <div class="mode-card-btn" style="padding: 8px 18px; border-radius: 99px; background: #059669; color: #ffffff; font-size: 12.5px; font-weight: 700; display: inline-flex; align-items: center; gap: 6px; box-shadow: 0 2px 8px rgba(5, 150, 105, 0.25); transition: all 0.2s;">
            <span>Ghép ca ngay</span> <i class="fa-solid fa-bolt" style="font-size: 11px;"></i>
          </div>
        </div>
      </div>
      `;
    }

    // -------------------------------------------------------------
    // 2. GIAO DIỆN KHI ẤN THẺ 1: TỰ CHỌN ĐIỀU DƯỠNG (DANH SÁCH Y TÁ)
    // -------------------------------------------------------------
    else if (selectMode === 'manual') {
      h = step1BadgeHtml + `
      <div style="display:flex;align-items:center;justify-content:space-between;margin:0 0 14px 0;width:100%;">
        <div style="display:flex;align-items:center;gap:10px;">
          <button type="button" onclick="setNurseSelectMode('landing')"
                  style="border:1px solid #cbd5e1; background:#ffffff; color:#334155; padding:6px 14px; border-radius:8px; font-size:12px; font-weight:700; cursor:pointer; display:inline-flex; align-items:center; gap:6px; box-shadow:0 1px 3px rgba(0,0,0,0.04); transition:all 0.2s;">
            <i class="fa-solid fa-arrow-left"></i> Đổi phương thức
          </button>
          <div style="display:flex;align-items:center;gap:6px;">
            <span style="width:4px;height:18px;background:#0284c7;border-radius:9999px;display:inline-block;"></span>
            <h3 style="margin:0;font-size:16px;font-weight:700;color:#0f172a;letter-spacing:-0.02em;">Danh sách Điều dưỡng</h3>
          </div>
        </div>
        <div style="display:flex;align-items:center;gap:8px;">
          <span style="font-size:12px;font-weight:700;color:#0284c7;background:#e0f2fe;padding:3px 10px;border-radius:9999px;">
            <i class="fa-solid fa-user-nurse"></i> Tự chọn
          </span>
        </div>
      </div>

      <!-- THANH TÌM KIẾM & BỘ LỌC TÍCH HỢP SIÊU GỌN -->
      <div class="nurse-filter-toolbar">
        <div class="nft-search">
          <i class="fa-solid fa-magnifying-glass"></i>
          <input type="text" id="nurseSearchInput" placeholder="Tìm theo tên y tá, chuyên khoa..." value="${escapeHtml(B.nurseSearchQuery || '')}" oninput="B.nurseSearchQuery=this.value;renderMatchingNurseCards();">
          ${B.nurseSearchQuery ? `<button type="button" class="nft-clear-btn" onclick="B.nurseSearchQuery='';renderMatchingNurseCards();" title="Xóa"><i class="fa-solid fa-xmark"></i></button>` : ''}
        </div>

        <div class="nft-district">
          <i class="fa-solid fa-location-dot"></i>
          <select id="userDistrictSelect" onchange="B.district=this.value;fetchMatchingNurses();" title="Chọn quận">
            ${districts.map(d=>`<option value="${d}" ${d===currentDistrict?'selected':''}>Q. ${d}</option>`).join('')}
          </select>
        </div>

        <button type="button" class="nft-gps" onclick="detectUserLocation()" title="Định vị gần tôi">
          <i class="fa-solid fa-crosshairs"></i> Gần tôi
        </button>
      </div>

      <!-- DANH SÁCH ĐIỀU DƯỠNG MATCHING TỪ CSDL SQL SERVER -->
      <div id="matchingNursesListContainer" class="nurse-vertical-list-scroll">
        <!-- Sẽ được điền tự động bởi renderMatchingNurseCards() -->
      </div>
      `;

      // Kích hoạt nạp danh sách matching từ backend
      setTimeout(fetchMatchingNurses, 50);
    }

    // -------------------------------------------------------------
    // 3. GIAO DIỆN KHI ẤN THẺ 2: ĐỂ HỆ THỐNG TỰ ĐỘNG CHỌN
    // -------------------------------------------------------------
    else if (selectMode === 'auto') {
      const shiftText = (typeof getExactShiftTimeText === 'function') ? getExactShiftTimeText() : 'Ca đã chọn';
      const calculatedDates = (typeof getCalculatedBookingDates === 'function') ? getCalculatedBookingDates() : [];
      const skillsTxt = (B.selectedSkillKeys && B.selectedSkillKeys.length > 0)
        ? (Array.isArray(B.selectedSkillKeys) ? B.selectedSkillKeys : []).map(k => (WZ_SKILLS.find(s=>s.k===k)||{}).n || k).join(', ')
        : 'Chăm sóc y tế tại nhà & theo dõi sức khỏe';

      h = step1BadgeHtml + `
      <div style="display:flex;align-items:center;justify-content:space-between;margin:0 0 14px 0;width:100%;">
        <div style="display:flex;align-items:center;gap:10px;">
          <button type="button" onclick="setNurseSelectMode('landing')"
                  style="border:1px solid #cbd5e1; background:#ffffff; color:#334155; padding:6px 14px; border-radius:8px; font-size:12px; font-weight:700; cursor:pointer; display:inline-flex; align-items:center; gap:6px; box-shadow:0 1px 3px rgba(0,0,0,0.04); transition:all 0.2s;">
            <i class="fa-solid fa-arrow-left"></i> Đổi phương thức
          </button>
          <div style="display:flex;align-items:center;gap:6px;">
            <span style="width:4px;height:18px;background:#059669;border-radius:9999px;display:inline-block;"></span>
            <h3 style="margin:0;font-size:16px;font-weight:700;color:#0f172a;letter-spacing:-0.02em;">Hệ thống tự động điều phối</h3>
          </div>
        </div>
        <div style="display:flex;align-items:center;gap:8px;">
          <span style="font-size:12px;font-weight:700;color:#059669;background:#dcfce7;padding:3px 10px;border-radius:9999px;">
            <i class="fa-solid fa-bolt"></i> Tự động ghép ca
          </span>
        </div>
      </div>

      <div style="background:#ffffff; border:1.5px solid #bae6fd; border-radius:18px; padding:32px 24px; box-shadow:0 6px 20px rgba(2,132,199,0.06); text-align:center; max-width:680px; margin:8px auto 16px auto;">
        <!-- RADAR PULSE ANIMATION -->
        <div class="radar-pulse-container">
          <div class="radar-wave"></div>
          <div class="radar-wave w2"></div>
          <div class="radar-wave w3"></div>
          <div class="radar-core">
            <i class="fa-solid fa-bolt"></i>
          </div>
        </div>

        <h3 style="font-size:18.5px; font-weight:800; color:#0f172a; margin:0 0 6px 0;">Đang tìm Điều dưỡng phù hợp...</h3>
        <p style="font-size:13px; color:#64748b; line-height:1.5; max-width:480px; margin:0 auto 18px auto;">
          Đang kết nối Điều dưỡng rảnh gần bạn. Hệ thống sẽ tự động chuyển bước khi nhận ca.
        </p>

        <!-- HỘP TÓM TẮT THÔNG TIN LỊCH HẸN -->
        <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:14px; padding:16px 20px; text-align:left; margin-bottom:20px; display:grid; grid-template-columns:1fr 1fr; gap:12px;">
          <div>
            <div style="font-size:11.5px; color:#64748b; font-weight:600;">DỊCH VỤ Y TẾ</div>
            <div style="font-size:13.5px; font-weight:700; color:#0f172a; margin-top:2px;">${skillsTxt}</div>
          </div>
          <div>
            <div style="font-size:11.5px; color:#64748b; font-weight:600;">KHUNG GIỜ TRỰC</div>
            <div style="font-size:13.5px; font-weight:700; color:#0f172a; margin-top:2px;">${shiftText}</div>
          </div>
          <div>
            <div style="font-size:11.5px; color:#64748b; font-weight:600;">SỐ BUỔI TRONG GÓI</div>
            <div style="font-size:13.5px; font-weight:700; color:#0f172a; margin-top:2px;">${calculatedDates.length} buổi ${calculatedDates[0] ? `(${formatDateLabel(calculatedDates[0])}...)` : ''}</div>
          </div>
          <div>
            <div style="font-size:11.5px; color:#64748b; font-weight:600;">ĐIỀU DƯỠNG PHỤ TRÁCH</div>
            <div style="font-size:13.5px; font-weight:700; color:#059669; margin-top:2px;">⚡ Hệ thống tự động ghép y tá rảnh</div>
          </div>
        </div>

        <!-- BADGE TRẠNG THÁI CHỜ ĐIỀU PHỐI (HOÀN TOÀN BỎ NÚT SANG BƯỚC 4) -->
        <div style="display:inline-flex; align-items:center; gap:9px; background:#eff6ff; border:1.5px solid #bfdbfe; color:#0369a1; padding:10px 22px; border-radius:9999px; font-size:13px; font-weight:700; box-shadow:0 2px 8px rgba(2,132,199,0.08);">
          <i class="fa-solid fa-spinner fa-spin" style="font-size:14px;color:#0284c7;"></i> Đang chờ Điều dưỡng nhận ca...
        </div>

        <div style="margin-top:18px;">
          <button type="button" onclick="setNurseSelectMode('landing')"
                  style="background:none; border:1px solid #cbd5e1; color:#64748b; padding:7px 18px; border-radius:8px; font-size:12.5px; font-weight:600; cursor:pointer; transition:all 0.2s;">
            <i class="fa-solid fa-arrow-left"></i> Hủy tìm & Đổi phương thức
          </button>
        </div>
      </div>
      `;
    }
  }
  
  else if(B.step===4){
    // =========================================================================
    // MÀN HÌNH CHỜ GHÉP CA TỰ ĐỘNG TẠI BƯỚC 4 (GỌN GÀNG, CHUYÊN NGHIỆP, ĐỔ BÓNG ĐẸP)
    // =========================================================================
    if (B.nurseSelectMode === 'auto') {
      const shiftText = getExactShiftTimeText();
      const skillsTxt = (B.selectedSkillKeys && B.selectedSkillKeys.length > 0)
        ? (Array.isArray(B.selectedSkillKeys) ? B.selectedSkillKeys : []).map(k => (WZ_SKILLS.find(s=>s.k===k)||{}).n || k).join(', ') 
        : 'Chăm sóc y tế tại nhà';
      const calculatedDates = getCalculatedBookingDates();
      h = step1BadgeHtml + `
      <div style="display:flex;align-items:center;justify-content:space-between;margin:0 0 14px 0;width:100%;">
        <div style="display:flex;align-items:center;gap:10px;">
          <button type="button" onclick="cancelAutoDispatchAndBackToStep3()"
                  style="border:1.5px solid #cbd5e1; background:#ffffff; color:#334155; padding:6px 14px; border-radius:8px; font-size:12px; font-weight:700; cursor:pointer; display:inline-flex; align-items:center; gap:6px; box-shadow:0 1px 3px rgba(0,0,0,0.04); transition:all 0.2s;">
            <i class="fa-solid fa-arrow-left"></i> Đổi phương thức
          </button>
          <div style="display:flex;align-items:center;gap:6px;">
            <span style="width:4px;height:18px;background:#059669;border-radius:9999px;display:inline-block;"></span>
            <h3 style="margin:0;font-size:16px;font-weight:800;color:#0f172a;letter-spacing:-0.02em;">Ghép ca tự động</h3>
          </div>
        </div>
        <div style="display:flex;align-items:center;gap:8px;">
          <span style="font-size:12px;font-weight:700;color:#059669;background:#dcfce7;padding:3px 10px;border-radius:9999px;display:inline-flex;align-items:center;gap:5px;">
            <i class="fa-solid fa-bolt"></i> Tự động ghép ca
          </span>
        </div>
      </div>

      <!-- CARD MÀN HÌNH CHỜ - GỌN GÀNG, SẮC NÉT, ĐỔ BÓNG HIỆN ĐẠI -->
      <div style="background:#ffffff; border:1.5px solid #e2e8f0; border-radius:18px; padding:28px 24px; box-shadow:0 10px 25px -5px rgba(2, 132, 199, 0.08), 0 8px 10px -6px rgba(2, 132, 199, 0.04); text-align:center; max-width:820px; width:100%; margin:12px auto 20px auto; padding:36px 30px;">
        <!-- RADAR PULSE ANIMATION GỌN GÀNG -->
        <div class="radar-pulse-container" style="width:64px; height:64px; margin:0 auto 14px auto;">
          <div class="radar-wave"></div>
          <div class="radar-wave w2"></div>
          <div class="radar-core" style="width:48px; height:48px; font-size:22px; background:linear-gradient(135deg, #0284c7, #0284c7); box-shadow:0 4px 14px rgba(2, 132, 199, 0.35);">
            <i class="fa-solid fa-bolt" style="color:#fef08a;"></i>
          </div>
        </div>

        <h3 style="font-size:18px; font-weight:800; color:#0f172a; margin:0 0 6px 0; letter-spacing:-0.02em;">Đang tìm Điều dưỡng phù hợp...</h3>
        <p style="font-size:13px; color:#64748b; line-height:1.5; max-width:480px; margin:0 auto 18px auto;">
          Đang kết nối Điều dưỡng rảnh gần bạn. Hệ thống sẽ tự động chuyển bước khi nhận ca.
        </p>

        <!-- HỘP TÓM TẮT THÔNG TIN LỊCH HẸN GỌN GÀNG -->
        <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:14px; padding:14px 18px; text-align:left; margin-bottom:18px; display:grid; grid-template-columns:1fr 1fr; gap:12px; box-shadow:inset 0 1px 2px rgba(0,0,0,0.02);">
          <div>
            <div style="font-size:11px; color:#64748b; font-weight:700; text-transform:uppercase; letter-spacing:0.5px;">Dịch vụ y tế</div>
            <div style="font-size:13px; font-weight:800; color:#0f172a; margin-top:2px;">${skillsTxt}</div>
          </div>
          <div>
            <div style="font-size:11px; color:#64748b; font-weight:700; text-transform:uppercase; letter-spacing:0.5px;">Khung giờ trực</div>
            <div style="font-size:13px; font-weight:800; color:#0284c7; margin-top:2px;"><i class="fa-regular fa-clock"></i> ${shiftText}</div>
          </div>
          <div>
            <div style="font-size:11px; color:#64748b; font-weight:700; text-transform:uppercase; letter-spacing:0.5px;">Số buổi trong gói</div>
            <div style="font-size:13px; font-weight:800; color:#0f172a; margin-top:2px;">${calculatedDates.length} buổi ${calculatedDates[0] ? `(${formatDateLabel(calculatedDates[0])}...)` : ''}</div>
          </div>
          <div>
            <div style="font-size:11px; color:#64748b; font-weight:700; text-transform:uppercase; letter-spacing:0.5px;">Điều dưỡng phụ trách</div>
            <div style="font-size:13px; font-weight:800; color:#059669; margin-top:2px;">⚡ Ghép ca tự động</div>
          </div>
        </div>

        <!-- BADGE TRẠNG THÁI CHỜ ĐIỀU PHỐI (PULSING SPINNER) -->
        <div style="display:inline-flex; align-items:center; gap:8px; background:#eff6ff; border:1.5px solid #bfdbfe; color:#0369a1; padding:9px 20px; border-radius:9999px; font-size:12.5px; font-weight:700; box-shadow:0 2px 8px rgba(2,132,199,0.08);">
          <i class="fa-solid fa-spinner fa-spin" style="font-size:13px; color:#0284c7;"></i>
          <span>Đang chờ Điều dưỡng nhận ca...</span>
        </div>

        <div style="margin-top:16px;">
          <button type="button" onclick="cancelAutoDispatchAndBackToStep3()"
                  style="background:#ffffff; border:1px solid #cbd5e1; color:#64748b; padding:6px 16px; border-radius:8px; font-size:12px; font-weight:600; cursor:pointer; transition:all 0.2s;">
            <i class="fa-solid fa-arrow-left"></i> Hủy tìm & Đổi phương thức
          </button>
        </div>
      </div>
      `;
      p.innerHTML = h; renderSteps(); renderSummary(); return;
    }
    const nurse = nurseObj() || {
      id: 'hong',
      name: 'ĐD. Nguyễn Thị Ánh Hồng',
      phone: '0905 678 899',
      avatar: 'https://images.unsplash.com/photo-1594824813576-905ffeb52317?auto=format&fit=crop&q=80&w=300',
      specialty: 'Chăm sóc vết thương, sonde & phục hồi chức năng',
      rating: 5.0
    };
    const nurseAvatar = (nurse.id ? `/images/nurses/nurse_${nurse.id}.jpg` : '') || nurse.avatar || '/images/nurses/nurse_hong.jpg';
    const cleanNursePhone = (nurse.phone || '0905678899').replace(/[^0-9]/g, '');
    const cleanUserPhone = (B.phone || '0934567890').replace(/[^0-9]/g, '');
    
    // Kiểm tra trạng thái y tá đã xác nhận lịch chưa (chỉ tính lịch MỚI cho ca này)
    let nurseResponseData = null;
    try {
      const raw = localStorage.getItem('bbcare_live_nurse_response');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (isFreshNurseConfirmation(parsed)) {
          nurseResponseData = parsed;
        }
      }
    } catch(e) {}

    const shiftText = getExactShiftTimeText();
    const calculatedDates = getCalculatedBookingDates();
    const defaultDateStr = calculatedDates[0] || B.dateStr || (typeof ymd === 'function' ? ymd(0) : 'Hôm nay');

    const isNurseConfirmed = Boolean(
      B.officialScheduleConfirmed || (nurseResponseData && nurseResponseData.scheduleConfirmed)
    );

    const confirmedDate = B.confirmedScheduleDate || (nurseResponseData && nurseResponseData.confirmedDate) || (typeof dmy === 'function' && defaultDateStr.includes('-') ? dmy(defaultDateStr) : defaultDateStr);
    const confirmedSlot = B.confirmedScheduleSlot || (nurseResponseData && nurseResponseData.confirmedSlot) || shiftText;
    const nurseNotes = B.confirmedNurseNotes || (nurseResponseData && nurseResponseData.nurseNotes) || 'Điều dưỡng đã tiếp nhận ca trực và sẽ có mặt đúng giờ theo lịch đã chọn.';
    const skillNames = (B.selectedSkillKeys && B.selectedSkillKeys.length > 0)
      ? (Array.isArray(B.selectedSkillKeys) ? B.selectedSkillKeys : []).map(k => (WZ_SKILLS.find(s=>s.k===k)||{}).n).filter(Boolean).join(', ') 
      : 'Chăm sóc nhi khoa & khí dung mũi họng';

    const calc = calculateBookingPrice();
    let packageTitle = 'Gói 1 Ca Trực Tiêu Chuẩn';
    let packageBadge = '';
    if (B.timeMode === 'week') {
      const numWeeks = Math.max(1, parseInt(B.weekDuration) || 1);
      const daysName = [...(B.selectedDaysOfWeek||[])].sort().map(d => d===0 ? 'Chủ Nhật' : `Thứ ${d+1}`).join(', ');
      packageTitle = `Gói Theo Tuần (${numWeeks} tuần: ${daysName})`;
      packageBadge = `<span style="background:#dcfce7;color:#15803d;padding:2px 8px;border-radius:12px;font-size:11px;font-weight:800;">-8% Ưu đãi tuần</span>`;
    } else if (B.timeMode === 'month') {
      const numMonths = Math.min(3, Math.max(1, parseInt(B.monthDuration) || 1));
      packageTitle = B.monthModeType === 'full30' ? `Gói Theo Tháng (${numMonths} tháng · ${30 * numMonths} ngày)` : `Gói Theo Tháng (${numMonths} tháng · ${calc.totalDays} ngày)`;
      packageBadge = `<span style="background:#dcfce7;color:#15803d;padding:2px 8px;border-radius:12px;font-size:11px;font-weight:800;">-15% Ưu đãi tháng</span>`;
    } else if (B.timeMode === 'custom' && calculatedDates.length > 1) {
      packageTitle = `Gói Tự Chọn (${calculatedDates.length} ngày)`;
    }
    const pricePerSession = Math.round(calc.finalTotal / (calculatedDates.length || 1));

    const confirmedDisplayDate = (calculatedDates.length > 4)
      ? `${calculatedDates.length} buổi (${dmy(calculatedDates[0]).slice(0,5)} → ${dmy(calculatedDates[calculatedDates.length - 1]).slice(0,5)})`
      : ((calculatedDates.length > 1)
        ? `${calculatedDates.length} buổi: ${calculatedDates.map(d => typeof dmy === 'function' ? dmy(d).slice(0,5) : d).join(', ')}`
        : (typeof dmy === 'function' && String(confirmedDate).includes('-') ? dmy(confirmedDate) : confirmedDate));

    h = `
    <!-- KHUNG BAO STEP 4 HIỆN ĐẠI: BỐ CỤC 2 CỘT CÂN ĐỐI ĐỒNG CAO 560px -->
    <div class="s4-modern-wrapper">
      
      <!-- TOP STATUS BAR: GỌN GÀNG, SANG TRỌNG -->
      <div class="s4-header-bar">
        <div class="s4-header-left">
          <div class="s4-header-icon-box">
            <i class="fa-solid fa-comments"></i>
          </div>
          <div>
            <h3 class="s4-title">Trao đổi & Chốt lịch trực tiếp</h3>
            <div class="s4-subtitle">Kết nối trực tuyến 2 chiều với Điều dưỡng phụ trách ca trực</div>
          </div>
        </div>
        <div class="s4-header-badge">
          <span class="s4-live-dot"></span> Kênh bảo mật 2 chiều
        </div>
      </div>

      <!-- BỐ CỤC 2 CỘT CÂN XỨNG HOÀN HẢO: CỘT TRÁI 410px + CHAT 1FR (EQUAL HEIGHT 560px) -->
      <div class="s4-two-col-layout">
        
        <!-- CỘT TRÁI: TÓM TẮT CA TRỰC LIỀN MẠCH, ĐẦY ĐẶN -->
        <div class="s4-sidebar-col">
          
          <!-- THẺ TÓM TẮT ĐẶT CA -->
          <div class="s4-card-summary">
            <div>
              <div class="s4-summary-head">
                <span class="s4-pkg-title">
                  <span class="s4-pkg-icon"><i class="fa-solid fa-clipboard-check"></i></span>
                  <span>${packageTitle}</span>
                </span>
                <span class="s4-code-pill">#${(B.code || 'BK-CA').replace(/#/g, '')}</span>
              </div>
              
              <div class="s4-summary-row-box">
                <div class="s4-summary-row-label"><i class="fa-regular fa-clock" style="color:#0284c7;"></i> Ca làm việc:</div>
                <div class="s4-summary-row-val">${shiftText}</div>
              </div>

              ${skillNames ? `
              <div class="s4-summary-row-box">
                <div class="s4-summary-row-label"><i class="fa-solid fa-heart-pulse" style="color:#ef4444;"></i> Kỹ thuật y tế:</div>
                <div class="s4-skill-chips-wrap">
                  ${skillNames.split(',').map(s => `<span class="s4-skill-chip">${escapeHtml(s.trim())}</span>`).join('')}
                </div>
              </div>` : ''}

              <div class="s4-summary-row-box">
                <div class="s4-summary-row-label"><i class="fa-regular fa-calendar-check" style="color:#10b981;"></i> Ngày trực (${calculatedDates.length} buổi):</div>
                <div class="s4-summary-dates">
                  ${calculatedDates.map((d, idx) => `
                    <span class="s4-date-chip">
                      Buổi ${idx + 1}: <strong>${typeof dmy === 'function' ? dmy(d).slice(0,5) : d}</strong>
                    </span>
                  `).join('')}
                </div>
              </div>
            </div>

            <div class="s4-summary-pricing-box">
              <div>
                <div class="s4-pricing-label">Tổng chi phí ca trực</div>
                <div class="s4-pricing-amount-row">
                  <span class="s4-price-total">${fmt(calc.finalTotal)} đ</span>
                  <span class="s4-price-sub">(${calculatedDates.length} buổi)</span>
                </div>
              </div>
              <span class="s4-pay-badge"><i class="fa-solid fa-shield-check"></i> Trả sau ca</span>
            </div>
          </div>

          <!-- THẺ TRẠNG THÁI XÁC NHẬN LỊCH (ĐỒNG BỘ 100% VỚI PHIÊN) -->
          ${isNurseConfirmed ? `
          <div class="s4-status-card confirmed">
            <div class="s4-status-head">
              <div class="s4-status-icon-box"><i class="fa-solid fa-calendar-check"></i></div>
              <div>
                <div style="font-weight:800;font-size:13.5px;color:#065f46;">Lịch ca trực đã được xác nhận</div>
                <div style="font-size:11.5px;color:#047857;margin-top:2px;">Điều dưỡng đã phê duyệt lịch làm việc chính thức</div>
              </div>
            </div>
            <div class="s4-status-details">
              <div>📅 <strong>Lịch trực:</strong> ${confirmedDisplayDate}</div>
              <div>⏰ <strong>Khung giờ:</strong> ${confirmedSlot}</div>
              ${nurseNotes ? `<div class="s4-status-notes">💬 <strong>Dặn dò:</strong> ${escapeHtml(nurseNotes)}</div>` : ''}
            </div>
          </div>
          ` : `
          <div class="s4-status-card waiting">
            <div class="s4-status-waiting-inner">
              <div class="s4-waiting-pulse-icon">
                <i class="fa-solid fa-hourglass-half fa-spin"></i>
              </div>
              <div>
                <div style="font-weight:800;font-size:13px;color:#92400e;">Đang trao đổi & Chờ Điều dưỡng xác nhận...</div>
                <div style="font-size:11.5px;color:#b45309;margin-top:2px;">Quý khách có thể nhắn tin trao đổi hoặc bấm <strong>"Xác nhận đặt ca & Tiếp tục"</strong> bên dưới để hoàn tất đơn đặt bất kỳ lúc nào.</div>
              </div>
            </div>
          </div>
          `}

        </div>

        <!-- CỘT PHẢI: KHUNG CHAT CHUYÊN NGHIỆP ĐỒNG CAO 560px -->
        <div class="s4-chat-col">
          <div class="s4-chat-box">
            
            <!-- HEADER CHAT HIỆN ĐẠI -->
            <div class="s4-chat-top-header">
              <div class="s4-chat-nurse-profile">
                <div class="s4-chat-avatar-mini-wrap">
                  <img src="${nurseAvatar}" onerror="this.src='/images/nurses/nurse_hong.jpg'" class="s4-chat-avatar-mini" alt="${nurse.name}">
                  <span class="s4-chat-mini-online"></span>
                </div>
                <div>
                  <div class="s4-chat-nurse-title">${nurse.name} <i class="fa-solid fa-circle-check" style="color:#0284c7;font-size:12px;"></i></div>
                  <div class="s4-chat-nurse-sub">Đang hoạt động · SĐT: <strong id="step4NursePhoneText" style="color:#0369a1;">${escapeHtml(nurse.phone || '0905 678 899')}</strong></div>
                </div>
              </div>
              <div class="s4-chat-header-actions">
                <a id="step4NurseZaloLink" href="https://zalo.me/${cleanNursePhone}" target="_blank" class="s4-chat-quick-zalo" title="Nhắn tin qua Zalo (${escapeHtml(nurse.phone || '0905 678 899')})"><i class="fa-solid fa-comment-dots"></i> Nhắn Zalo</a>
              </div>
            </div>

            <!-- DANH SÁCH TIN NHẮN 2 CHIỀU (HIỂN THỊ NGAY LẬP TỨC KHÔNG BỊ TREO SPINNER) -->
            <div id="step4ChatScrollArea" class="s4-chat-messages">
              <div id="step4ChatMessagesList" class="s4-chat-list">
                <div class="s4-date-divider"><span>Hôm nay</span></div>
                <div class="s4-bubble-row is-cust">
                  <div class="s4-bubble cust">
                    <div class="s4-bubble-text">Chào Điều dưỡng, tôi vừa gửi yêu cầu đặt ca khám cho người bệnh: ${escapeHtml(B.patientName || 'Bệnh nhân')} (${(getCalculatedBookingDates().length > 1) ? ('gồm ' + getCalculatedBookingDates().length + ' ngày') : ('vào ngày ' + (getCalculatedBookingDates()[0] || 'hôm nay'))}, ${getExactShiftTimeText()}). Nhờ Điều dưỡng xem xét và xác nhận lịch chính thức giúp gia đình nhé!</div>
                    <div class="s4-bubble-footer">
                      <span class="s4-bubble-time">${new Date().toTimeString().slice(0, 5)}</span>
                      <span class="s4-bubble-ticks"><i class="fa-solid fa-check-double"></i></span>
                    </div>
                  </div>
                </div>
                <div class="s4-bubble-row is-nurse">
                  <img src="${nurseAvatar}" onerror="this.src='/images/nurses/nurse_hong.jpg'" class="s4-bubble-avatar" alt="${escapeHtml(nurse.name)}">
                  <div class="s4-bubble nurse">
                    <div class="s4-bubble-sender-name">${escapeHtml(nurse.name)} <span class="s4-nurse-online-tag">● Trực tuyến</span></div>
                    <div class="s4-bubble-text">Chào bạn! Mình là ${escapeHtml(nurse.name)}. Mình đã nhận được yêu cầu đặt ca của gia đình. Mình đang kiểm tra hồ sơ và sẽ chốt lịch trực chính thức cho bạn ngay tại đây nhé! 🩺</div>
                    <div class="s4-bubble-footer">
                      <span class="s4-bubble-time">${new Date().toTimeString().slice(0, 5)}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <!-- THANH NHẬP TIN NHẮN -->
            <div class="s4-chat-input-bar">
              <input type="text" id="step4ChatInput" data-testid="wz-chat-input" placeholder="Nhập tin nhắn trao đổi với điều dưỡng (bệnh tình, dặn dò...)" onkeydown="if(event.key==='Enter')sendStep4ChatMessage()">
              <button type="button" onclick="sendStep4ChatMessage()" data-testid="wz-chat-send-btn" class="s4-chat-send-btn" title="Gửi tin nhắn">
                <i class="fa-solid fa-paper-plane"></i>
              </button>
            </div>
          </div>
        </div>

      </div>
    </div>
    `;

    setTimeout(startStep4LiveChat, 60);
    setTimeout(() => {
      const inp = document.getElementById('step4ChatInput');
      if (inp) {
        inp.focus();
        inp.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            sendStep4ChatMessage();
          }
        });
      }
    }, 100);
  }
  else if(Number(B.step)>=5){
    B.step = 5;
    const calc = calculateBookingPrice();
    const nurse = (typeof nurseObj === 'function' ? nurseObj() : null) || {
      id: B.nurseId || 'hong',
      name: 'ĐD. Nguyễn Thị Ánh Hồng',
      phone: '0905 678 899',
      avatar: '/images/nurses/nurse_hong.jpg',
      specialty: 'Chăm sóc vết thương, sonde & phục hồi chức năng'
    };
    const nurseAvatar = (nurse.id ? `/images/nurses/nurse_${nurse.id}.jpg` : '') || nurse.avatar || '/images/nurses/nurse_hong.jpg';
    const cleanNursePhone = (nurse.phone || '0905678899').replace(/\D/g, '');

    let resp5 = null;
    try { const raw = localStorage.getItem('bbcare_live_nurse_response'); if (raw) { const p = JSON.parse(raw); if (isFreshNurseConfirmation(p)) resp5 = p; } } catch(e) {}
    const cfSlot = B.confirmedScheduleSlot || (resp5 && resp5.confirmedSlot) || getExactShiftTimeText() || calc.shiftName;
    let cfDays = [];
    try {
      const js = B.confirmedScheduleDaysJson || (resp5 && resp5.scheduleDaysJson);
      if (js) { const arr = JSON.parse(js); if (Array.isArray(arr)) cfDays = arr.filter(d => d && d.date); }
    } catch(e) {}
    if (!cfDays.length) {
      const calculatedDates = getCalculatedBookingDates();
      cfDays = calculatedDates.map(d => ({ date: d, slot: cfSlot }));
    }
    const nDays = cfDays.length || calc.totalDays || 1;
    const perSession = Math.round(calc.finalTotal / (calc.totalDays || nDays || 1));
    const fmtDate = d => (String(d).includes('-') ? dmy(d) : d);

    const cleanCode = (B.code || '#BK-CA').replace(/#/g, '');
    const activeMethod = window._step5PaymentMethod || (B.paymentMethod === 'COD' ? 'COD' : 'VIETQR');
    const isTransferPaid = (window._step5TransferConfirmedCode === cleanCode) || (B.paymentStatus === 'PAID');
    const isCodConfirmed = (window._step5CodConfirmedCode === cleanCode);
    const transferContent = 'BBCARE ' + cleanCode;

    // Lấy thông tin PayOS thật đã sinh tự động
    const payosData = window._livePayOSData || null;
    const defaultVietQrUrl = 'https://img.vietqr.io/image/MB-0908786168-compact2.png?amount=' + calc.finalTotal + '&addInfo=' + encodeURIComponent(transferContent) + '&accountName=BBCARE';
    let finalQrImg = defaultVietQrUrl;
    if (payosData) {
      if (payosData.qrImageUrl) {
        finalQrImg = payosData.qrImageUrl.replace(/accountName=([^&]+)/i, 'accountName=BBCARE');
      } else if (payosData.accountNumber) {
        finalQrImg = 'https://img.vietqr.io/image/MB-' + payosData.accountNumber + '-compact2.png?amount=' + (payosData.amount || calc.finalTotal) + '&addInfo=' + encodeURIComponent(payosData.description || transferContent) + '&accountName=BBCARE';
      } else if (payosData.qrCode && typeof payosData.qrCode === 'string') {
        finalQrImg = 'https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=' + encodeURIComponent(payosData.qrCode);
      }
    }
    const finalBankName = (payosData && payosData.bankName) ? payosData.bankName : 'MB Bank (Quân Đội)';
    const finalAccountNum = (payosData && payosData.accountNumber) ? payosData.accountNumber : '0908 786 168';
    const finalAccountName = 'BBCARE';
    const finalDesc = (payosData && payosData.description) ? payosData.description : transferContent;

    // Tự động gọi API tạo link thanh toán PayOS thật khi khách vào Bước 5
    if (!window._payosLoading && !payosData && !isTransferPaid && activeMethod === 'VIETQR') {
      window._payosLoading = true;
      setTimeout(() => {
        fetch('/api/payment/payos/create-payment-link', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            code: cleanCode,
            amount: calc.finalTotal,
            patientName: B.patientName || 'Khách hàng',
            patientPhone: B.phone || '0908786168'
          })
        }).then(res => res.json()).then(resData => {
          window._payosLoading = false;
          if (resData && resData.success) {
            window._livePayOSData = resData;
            // Bắt đầu lắng nghe trạng thái thanh toán tự động
            startPayOSAutoCheck(resData.orderCode || cleanCode);
            renderStep();
          }
        }).catch(() => { window._payosLoading = false; });
      }, 100);
    }

    h = `
    <!-- STEP 5 TINH GỌN: CHỈ GIỮ HEADER, KHUNG MELON VÀ 2 LỰA CHỌN THANH TOÁN -->
    <div class="s5-melon-wrapper">
      
      <!-- HEADER THÀNH CÔNG -->
      <div class="s5-success-header" data-testid="wz-success-header">
        <h3 class="s5-success-title" data-testid="wz-success-title">Đặt Ca Thành Công!</h3>
        <div class="s5-code-wrap" data-testid="wz-code-wrap">
          <span>Mã đơn: <strong data-testid="wz-booking-code">#${escapeHtml(cleanCode)}</strong></span>
          <button type="button" class="s5-btn-copy-code" data-testid="wz-copy-code-btn" onclick="copyTextToClipboard('${cleanCode}', 'Đã sao chép mã đơn!')" title="Sao chép mã đơn">
            <i class="fa-regular fa-copy"></i>
          </button>
        </div>
      </div>

      <!-- CÁI KHUNG XANH DƯA (MELON FRAME): CHỨA MỤC THANH TOÁN -->
      <div class="s5-card-melon" data-testid="wz-melon-card">
        
        <!-- 2 TABS LỰA CHỌN THANH TOÁN -->
        <div class="s5-pay-tabs" data-testid="wz-pay-tabs">
          <button type="button" data-testid="wz-pay-tab-qr" class="s5-pay-tab ${activeMethod === 'VIETQR' ? 'active tab-blue' : ''}" onclick="setStep5PaymentMethod('VIETQR')">
            <i class="fa-solid fa-qrcode"></i>
            <div>
              <span>Thanh toán trọn gói ngay</span>
              <small>(Chuyển khoản VietQR)</small>
            </div>
          </button>
          <button type="button" data-testid="wz-pay-tab-cod" class="s5-pay-tab ${activeMethod === 'COD' ? 'active tab-green' : ''}" onclick="setStep5PaymentMethod('COD')">
            <i class="fa-solid fa-hand-holding-dollar"></i>
            <div>
              <span>Thanh toán sau</span>
              <small>(Tại nhà khi Y tá đến)</small>
            </div>
          </button>
        </div>

        <!-- NỘI DUNG THANH TOÁN THEO TAB -->
        <div class="s5-melon-payment-body">
          ${activeMethod === 'VIETQR' ? `
            <!-- TAB 1: THANH TOÁN TRỌN GÓI (VIETQR) -->
            ${isTransferPaid ? `
              <div class="s5-paid-confirmed-box" style="padding:22px 18px;text-align:center;">
                <div class="s5-paid-icon"><i class="fa-solid fa-circle-check"></i></div>
                <h4 style="margin:0 0 6px;color:#065f46;font-size:16px;font-weight:800;">ĐÃ XÁC NHẬN CHUYỂN KHOẢN TRỌN GÓI</h4>
                <p style="margin:0 0 16px;font-size:13.5px;color:#047857;line-height:1.5;">BBCare đã ghi nhận thanh toán trọn gói <strong>${fmt(calc.finalTotal)} đ</strong> cho đơn <strong>#${escapeHtml(cleanCode)}</strong>. Kế toán sẽ đối soát và gửi hóa đơn điện tử cho gia đình.</p>
                <button type="button" data-act="viewProfile" onclick="goToCustomerSchedule()" class="s5-btn-confirm-cod" style="background:linear-gradient(135deg,#0284c7,#0369a1);box-shadow:0 4px 14px rgba(2,132,199,0.35);font-size:14.5px;padding:12px 28px;cursor:pointer;display:inline-flex;align-items:center;gap:8px;border:none;border-radius:10px;color:#fff;font-weight:800;transition:all .2s ease;">
                  <i class="fa-solid fa-calendar-check"></i> Vào Sổ Lịch Chăm Sóc <i class="fa-solid fa-arrow-right"></i>
                </button>
              </div>
            ` : `
              <div class="s5-qr-inline-card">
                <!-- QR CODE TRÁI -->
                <div class="s5-qr-left-box">
                  <div class="s5-qr-frame-melon">
                    <img src="${finalQrImg}" alt="Mã VietQR PayOS" class="s5-qr-img-melon">
                  </div>
                </div>

                <!-- THÔNG TIN PHẢI -->
                <div class="s5-qr-right-box">
                  <div class="s5-bank-tag-melon">
                    <i class="fa-solid fa-building-columns"></i> <strong>${escapeHtml(finalBankName)}</strong>
                  </div>

                  <div class="s5-bank-line-row">
                    <span class="s5-blr-k">Số tài khoản:</span>
                    <span class="s5-blr-v">
                      <strong style="color:#0284c7;letter-spacing:0.5px;font-size:14px;">${escapeHtml(finalAccountNum)}</strong>
                      <button type="button" class="s5-btn-copy-chip" onclick="copyTextToClipboard('${finalAccountNum}', 'Đã copy Số tài khoản!')" title="Sao chép STK">
                        <i class="fa-regular fa-copy"></i>
                      </button>
                    </span>
                  </div>

                  <div class="s5-bank-line-row">
                    <span class="s5-blr-k">Chủ tài khoản:</span>
                    <span class="s5-blr-v"><strong>${escapeHtml(finalAccountName)}</strong></span>
                  </div>

                  <div class="s5-bank-line-row">
                    <span class="s5-blr-k">Số tiền:</span>
                    <span class="s5-blr-v">
                      <strong style="color:#dc2626;font-size:15px;font-weight:900;">${fmt(calc.finalTotal)} đ</strong>
                      <button type="button" class="s5-btn-copy-chip" onclick="copyTextToClipboard('${calc.finalTotal}', 'Đã copy Số tiền!')" title="Sao chép Số tiền">
                        <i class="fa-regular fa-copy"></i>
                      </button>
                    </span>
                  </div>

                  <div class="s5-bank-line-row">
                    <span class="s5-blr-k">Nội dung CK:</span>
                    <span class="s5-blr-v">
                      <strong style="color:#16a34a;font-weight:800;">${escapeHtml(finalDesc)}</strong>
                      <button type="button" class="s5-btn-copy-chip" onclick="copyTextToClipboard('${finalDesc}', 'Đã copy Nội dung chuyển khoản!')" title="Sao chép nội dung">
                        <i class="fa-regular fa-copy"></i>
                      </button>
                    </span>
                  </div>
                </div>
              </div>
            `}
          ` : `
            <!-- TAB 2: THANH TOÁN SAU (TẠI NHÀ KHI ĐIỀU DƯỠNG ĐẾN) -->
            <div class="s5-melon-cod-section">
              <div class="s5-cod-icon-wrap"><i class="fa-solid fa-house-chimney-medical"></i></div>
              <h5 class="s5-cod-title">Thanh toán sau khi Điều dưỡng đến nhà</h5>
              <p class="s5-cod-desc">Gia đình thanh toán sau tại nhà khi Điều dưỡng đến phục vụ (bằng <strong>Tiền mặt hoặc Quét mã VietQR</strong>). Nhân viên tư vấn BBCare sẽ gọi điện xác nhận lịch hẹn và hỗ trợ gia đình chu đáo.</p>
              
              <div class="s5-cod-badge">
                <span>Tổng gói dự kiến: <strong style="color:#059669;font-size:14.5px;">${fmt(calc.finalTotal)} đ</strong></span>
                <span style="color:#94a3b8;">•</span>
                <span>Số ca: <strong>${nDays} buổi</strong></span>
              </div>

              ${isCodConfirmed ? `
                <div style="display:flex;flex-direction:column;align-items:center;gap:12px;margin-top:14px;width:100%;">
                  <span class="s5-cod-confirmed-chip"><i class="fa-solid fa-circle-check"></i> Đã ghi nhận lựa chọn Thanh toán sau</span>
                  <button type="button" data-act="viewProfile" onclick="goToCustomerSchedule()" class="s5-btn-confirm-cod" style="background:linear-gradient(135deg,#0284c7,#0369a1);box-shadow:0 4px 14px rgba(2,132,199,0.35);cursor:pointer;">
                    <i class="fa-solid fa-calendar-check"></i> Hoàn Tất & Xem Lịch Trong Sổ Lịch <i class="fa-solid fa-arrow-right"></i>
                  </button>
                </div>
              ` : `
                <div style="display:flex;flex-direction:column;align-items:center;gap:10px;margin-top:14px;width:100%;">
                  <button type="button" class="s5-btn-confirm-cod" onclick="confirmBookingPayPerSession()" style="box-shadow:0 6px 18px rgba(5,150,105,0.35);font-size:14.5px;padding:13px 24px;cursor:pointer;">
                    <i class="fa-solid fa-circle-check"></i> Xác Nhận Đặt Lịch (Thanh Toán Sau)
                  </button>
                  <p style="margin:0;font-size:12px;color:#64748b;">Bấm xác nhận để BBCare lưu ca trực và gửi thông báo Điều dưỡng nhận ca</p>
                </div>
              `}
            </div>
          `}
        </div>

      </div>

      <!-- NÚT XEM HỒ SƠ DƯỚI CÙNG -->
      <div class="s5-footer-bar" style="display:flex;flex-direction:column;gap:12px;align-items:center;margin-top:10px;">
        <button type="button" class="btn-cancel-step5" style="background:transparent;border:none;color:#ef4444;font-size:13px;font-weight:700;cursor:pointer;text-decoration:underline;padding:4px 8px;" onclick="cancelAppointment(B.code)">
          <i class="fa-solid fa-ban"></i> Hủy ca đặt này
        </button>
      </div>

    </div>`;
  }

  p.innerHTML = h; renderSteps(); renderSummary();
  if (Number(B.step) === 3 && B.nurseSelectMode === 'manual') {
    if (!matchingNursesCache || matchingNursesCache.length === 0) {
      const fallback = getFallbackNurseMatches();
      if (fallback && fallback.length > 0) {
        matchingNursesCache = fallback;
      }
    }
    renderMatchingNurseCards();
    fetchMatchingNurses();
  }
  if (Number(B.step) >= 5) {
    const navEl = $('wzNav');
    if (navEl) {
      navEl.classList.add('is-hidden');
      navEl.style.setProperty('display', 'none', 'important');
    }
  }
}

function renderSummary(){
  const summaryBox = $('wzSummaryBox');
  const layoutGrid = $('wzLayoutGrid');
  if(!summaryBox || !layoutGrid) return;

  // Khung tóm tắt đơn đặt ca (wzSummaryBox) CHỈ HIỂN THỊ DUY NHẤT Ở BƯỚC 5 theo yêu cầu người dùng
  if (B.step !== 5) {
    summaryBox.classList.remove('show');
    layoutGrid.classList.remove('has-summary');
    return;
  }
  summaryBox.classList.add('show');
  layoutGrid.classList.add('has-summary');

  const calc = calculateBookingPrice();
  const nurse = nurseObj();
  const pm = WZ_PAYMENTS.find(p=>p.id===B.paymentMethod) || WZ_PAYMENTS[0];

  let durationText = '1 Ca';
  if (B.shiftKey !== 'CA_24H' || B.timingMode === 'custom') {
    if (B.timeMode === 'week') {
      const numWeeks = Math.max(1, parseInt(B.weekDuration) || 1);
      const daysName = [...(B.selectedDaysOfWeek||[])].sort().map(d => d===0 ? 'CN' : `Thứ ${d+1}`).join(', ');
      const totalWeekShifts = (B.selectedDaysOfWeek||[]).length * numWeeks;
      durationText = `Theo tuần (${numWeeks} tuần: ${daysName || 'Chưa chọn thứ'} · ${totalWeekShifts} buổi)`;
    }
    else if (B.timeMode === 'month') {
      const numMonths = Math.min(3, Math.max(1, parseInt(B.monthDuration) || 1));
      const daysPerMonth = B.monthModeType === 'full30' ? 30 : (Number(B.customMonthDaysCount) || 20);
      const totalMonthDays = numMonths * daysPerMonth;
      durationText = `Theo tháng (${numMonths} tháng · ${totalMonthDays} buổi)`;
    }
    else if (B.timeMode === 'custom') {
      const pDates = (B.pickedDates && B.pickedDates.length) ? B.pickedDates : [];
      if (pDates.length > 3) {
        durationText = `${pDates.length} ngày (${dmy(pDates[0]).slice(0,5)} → ${dmy(pDates[pDates.length-1]).slice(0,5)})`;
      } else if (pDates.length > 0) {
        durationText = `${pDates.length} ngày: ${pDates.map(d=>dmy(d).slice(0,5)).join(', ')}`;
      } else {
        durationText = 'Chưa chọn ngày';
      }
    }
  }

  const row = (l, v) => `<div class="wz-sr"><span>${l}</span><strong class="${v?'':'empty'}">${v||'Chưa chọn'}</strong></div>`;
  let skillNames = (Array.isArray(B.selectedSkillKeys) ? B.selectedSkillKeys : []).map(k => WZ_SKILLS.find(s=>s.k===k)?.n).filter(Boolean).join(', ');

  const activeMethod = (B.step === 5 ? (window._step5PaymentMethod || (B.paymentMethod === 'COD' ? 'COD' : 'VIETQR')) : (B.paymentMethod || 'VIETQR'));
  let paymentText = 'Thanh toán sau (Tại nhà)';
  if (B.step === 5) {
    if (activeMethod === 'VIETQR') {
      paymentText = window._step5TransferConfirmed ? 'Chuyển khoản (Đã thanh toán)' : 'Chuyển khoản VietQR';
    } else {
      paymentText = 'Thanh toán sau (Tại nhà)';
    }
  }
  let startDateVal = 'Hôm nay';
  try {
    if (B.confirmedScheduleDate) startDateVal = typeof dmy === 'function' ? dmy(B.confirmedScheduleDate) : B.confirmedScheduleDate;
    else if (B.dateStr) startDateVal = typeof dmy === 'function' ? dmy(B.dateStr) : B.dateStr;
    else {
      const calcDates = typeof getCalculatedBookingDates === 'function' ? getCalculatedBookingDates() : [];
      if (calcDates && calcDates.length > 0) startDateVal = dmy(calcDates[0]);
      else if (typeof ymd === 'function') startDateVal = dmy(ymd(0));
    }
  } catch(e) {}

  const loggedNameSummary = (typeof localStorage !== 'undefined' ? (localStorage.getItem('bbcare_user_name') || localStorage.getItem('loggedUserName') || '') : '') || '';
  const patientDisplayName = B.patientName || B.name || loggedNameSummary || 'Bệnh nhân';

  // Lấy danh sách tất cả các điều dưỡng thực tế được gán trong các buổi trực
  let assignedNurseNames = [];
  let sDays = B.scheduleDays;
  if (!sDays && B.confirmedScheduleDaysJson) {
    try { sDays = typeof B.confirmedScheduleDaysJson === 'string' ? JSON.parse(B.confirmedScheduleDaysJson) : B.confirmedScheduleDaysJson; } catch(_) {}
  }
  if (!sDays && B.scheduleDaysJson) {
    try { sDays = typeof B.scheduleDaysJson === 'string' ? JSON.parse(B.scheduleDaysJson) : B.scheduleDaysJson; } catch(_) {}
  }
  if (!sDays && B.code) {
    const savedAppt = (typeof APPOINTMENTS_HISTORY !== 'undefined' ? APPOINTMENTS_HISTORY.find(x => x.code === B.code) : null)
      || (() => {
        try {
          const list = JSON.parse(localStorage.getItem('bbcare_appointments_db') || '[]');
          return list.find(x => x.code === B.code || (x.code && x.code.replace(/#/g,'') === B.code.replace(/#/g,'')));
        } catch(_) { return null; }
      })();
    if (savedAppt) {
      if (savedAppt.scheduleDays) sDays = savedAppt.scheduleDays;
      else if (savedAppt.scheduleDaysJson) {
        try { sDays = typeof savedAppt.scheduleDaysJson === 'string' ? JSON.parse(savedAppt.scheduleDaysJson) : savedAppt.scheduleDaysJson; } catch(_) {}
      }
    }
  }
  if (Array.isArray(sDays) && sDays.length > 0) {
    sDays.forEach(d => {
      const nid = d.nurseId || (B.nurseAssignments && B.nurseAssignments[d.date]);
      let nName = d.nurseName;
      if (!nName || nName.includes('Chờ') || nName.includes('điều phối') || nName.includes('hệ thống')) {
        if (nid && nid !== 'auto' && nid !== 'none') {
          const nObj = typeof NURSES_DATABASE !== 'undefined' ? NURSES_DATABASE.find(x => x.id === nid) : null;
          if (nObj) nName = nObj.name;
        } else {
          nName = null;
        }
      }
      if (nName && !assignedNurseNames.includes(nName)) {
        assignedNurseNames.push(nName);
      }
    });
  }
  let caregiverText = assignedNurseNames.length > 0 
    ? assignedNurseNames.join(', ') 
    : (nurse ? nurse.name : 'ĐD. Nguyễn Thị Ánh Hồng');

  if ($('wzSummaryRows')) {
    $('wzSummaryRows').innerHTML = 
      row('Người bệnh', patientDisplayName) +
      row('Dịch vụ đã chọn', skillNames || 'Chăm sóc y tế tại nhà') +
      row('Gói ca trực', calc.shiftName) +
      row('Lịch trình', durationText) +
      row('Ngày bắt đầu', startDateVal) +
      row('Người chăm sóc', caregiverText) +
      row('Thanh toán', paymentText);
  }

  let priceBreakdownHtml = `<div style="font-weight:800;font-size:12px;margin-bottom:6px;color:var(--primary-blue)">CHI TIẾT CHI PHÍ:</div>`;
  if (Array.isArray(calc.serviceBreakdown)) {
    calc.serviceBreakdown.forEach(item => {
      priceBreakdownHtml += `<div class="wz-price-item"><span>+ ${item.name}</span><strong>${fmt(item.price)} VNĐ</strong></div>`;
    });
  }
  if(calc.totalDays > 1) {
    let periodNote = '';
    if (B.timeMode === 'week') periodNote = ` (${Math.max(1, parseInt(B.weekDuration) || 1)} tuần)`;
    else if (B.timeMode === 'month') periodNote = ` (${Math.min(3, Math.max(1, parseInt(B.monthDuration) || 1))} tháng)`;
    priceBreakdownHtml += `<div class="wz-price-item"><span>+ Tổng số buổi</span><strong>x ${calc.totalDays} buổi${periodNote}</strong></div>`;
  }

  
  if ($('wzPriceBreakdown')) $('wzPriceBreakdown').innerHTML = priceBreakdownHtml;
  if ($('wzTotal')) $('wzTotal').textContent = fmt(calc.finalTotal) + ' VNĐ';
  if ($('wzDiscount')) $('wzDiscount').textContent = calc.discountAmount > 0 ? `Đã ưu đãi giảm ${fmt(calc.discountAmount)} VNĐ` : '';
}

function syncCurrentStepInputs() {
  const pNameInput = $('wzPatientName') || $('wzPatientNameStep1'); 
  if (pNameInput && pNameInput.value.trim()) {
    B.patientName = pNameInput.value.trim();
  }
  const exactAge = $('wzExactAge'); if (exactAge && exactAge.value.trim()) B.patientExactAge = exactAge.value.trim();
  const medHist = $('wzMedicalHistory'); if (medHist && medHist.value.trim()) B.medicalHistory = medHist.value.trim();
  const addrInput = $('wzAddr'); if (addrInput && addrInput.value.trim()) B.addr = addrInput.value.trim();
  const phoneInput = $('wzPhone'); if (phoneInput && phoneInput.value.trim()) B.phone = phoneInput.value.trim();

  // Tự động đồng bộ Thông tin người liên hệ từ Tài khoản người dùng (Profile) nếu chưa có
  if (typeof localStorage !== 'undefined') {
    const isLogged = localStorage.getItem('bbcare_logged_in') === 'true';
    const role = (localStorage.getItem('bbcare_role') || '').toUpperCase();
    if (isLogged && (role === 'CLIENT' || role === 'CUSTOMER')) {
      let rawUName = (localStorage.getItem('bbcare_client_name') || localStorage.getItem('bbcare_user_name') || '').trim();
      if (!B.name && rawUName) {
        B.name = rawUName;
      }
      if (!B.phone) {
        B.phone = localStorage.getItem('bbcare_client_phone') || localStorage.getItem('bbcare_user_phone') || '';
      }
      if (!B.addr) {
        B.addr = localStorage.getItem('bbcare_client_addr') || localStorage.getItem('bbcare_user_addr') || '';
      }
    }
  }
}

function wzValidate(step){
  if (typeof isCustomerAuthenticated === 'function' && !isCustomerAuthenticated()) {
    if (typeof checkAuthBeforeAction === 'function') {
      checkAuthBeforeAction('Vui lòng đăng ký hoặc đăng nhập tài khoản để đặt ca y tá điều dưỡng!');
    }
    return 'Vui lòng đăng nhập tài khoản để tiếp tục.';
  }

  if(step===1){
    if(!B.selectedSkillKeys || B.selectedSkillKeys.length === 0){
      return 'Vui lòng chọn ít nhất 1 nhu cầu dịch vụ y tế cho người bệnh.';
    }
    // Validation tuổi không được quá 3 chữ số
    if (B.patientExactAge) {
      const ageClean = String(B.patientExactAge).trim();
      if (ageClean.length > 3 || !/^\d+$/.test(ageClean)) {
        return 'Tuổi người bệnh không được nhập quá 3 chữ số.';
      }
    }
    // Tự động đảm bảo thông tin liên hệ từ tài khoản
    if (!B.name && typeof localStorage !== 'undefined') {
      B.name = localStorage.getItem('bbcare_user_name') || localStorage.getItem('loggedUserName') || '';
    }
    if (!B.phone && typeof localStorage !== 'undefined') {
      B.phone = localStorage.getItem('bbcare_user_phone') || localStorage.getItem('loggedUserPhone') || '';
    }
    if (!B.addr && typeof localStorage !== 'undefined') {
      B.addr = localStorage.getItem('bbcare_user_addr') || '';
    }
  }
  if(step===2 && B.timingMode==='custom' && (!B.customStartTime || !B.customEndTime || B.customStartTime===B.customEndTime)) return 'Vui lòng chọn giờ bắt đầu và giờ kết thúc.';
  if(step===2 && B.timingMode==='preset' && !B.shiftChosen) return 'Vui lòng chọn khung giờ.';
  if(step===2 && !B.timeMode) return 'Vui lòng chọn hình thức đặt lịch: Theo Ngày, Theo Tuần hoặc Theo Tháng.';
  if(step===2 && !B.dateStr) return 'Vui lòng chọn ngày bắt đầu.';
  if(step===2 && isWeekMode() && dowOf(B.dateStr)!==firstWeekDay()) return 'Ngày bắt đầu phải trùng với '+weekdayLabel(firstWeekDay())+'.';
  if(step===2 && B.timeMode==='custom' && !(B.shiftKey==='CA_24H' && B.timingMode==='preset') && (!B.pickedDates || B.pickedDates.length===0)) {
    if (B.dateStr) {
      B.pickedDates = [B.dateStr];
    } else {
      return 'Vui lòng tích chọn ít nhất 1 ngày trên lịch.';
    }
  }

  // KIỂM TRA TRÙNG LỊCH BƯỚC 2 (Khách hàng): Cùng ngày nhưng khác ca (không giao giờ) -> ĐƯỢC PHÉP ĐẶT
  if(step===2){
    const customerConflict = checkCustomerBookingConflict();
    if(customerConflict) return customerConflict;
  }

  if(step===3){
    if (B.nurseSelectMode === 'auto' || B.nurseId === 'auto') {
      return '';
    }
    if (!B.nurseSelectMode || B.nurseSelectMode === 'landing') {
      return 'Vui lòng chọn 1 trong 2 phương thức: Tự chọn Điều dưỡng hoặc Ghép ca tự động.';
    }
    if(!B.nurseId && (!B.selectedNurseIds || B.selectedNurseIds.length === 0)){
      return 'Vui lòng chọn điều dưỡng phụ trách trong danh sách.';
    }
  }

  return '';
}

function showErr(m){
  const e=$('wzError');
  if(e){
    const cleanMsg = String(m || '').replace(/\\u2013/gi, '-').replace(/\\u2014/gi, '-').replace(/–/g, '-');
    e.innerHTML='<i class="fa-solid fa-circle-exclamation"></i> '+cleanMsg;
    e.classList.add('show');
    e.style.display = 'block';
    e.scrollIntoView({behavior:'smooth',block:'center'});
  }
}
function hideErr(){
  const e=$('wzError');
  if(e) {
    e.classList.remove('show');
    e.style.display = 'none';
    e.innerHTML = '';
  }
}
function goStep(n){
  if (n !== 5 && typeof checkAuthBeforeAction === 'function') {
    if (!checkAuthBeforeAction('Vui lòng đăng ký hoặc đăng nhập tài khoản để đặt ca y tá điều dưỡng!')) return;
  }
  B.step = n;
  hideErr();
  renderStep();
  const sec = $('bookingSection');
  if (sec) sec.scrollIntoView({behavior:'smooth',block:'start'});
}

let nurseWaitingTimer = null;

function wzNext(){
  if (typeof checkAuthBeforeAction === 'function') {
    if (!checkAuthBeforeAction('Vui lòng đăng ký hoặc đăng nhập tài khoản để đặt ca y tá điều dưỡng!')) return;
  }
  syncCurrentStepInputs();
  const err = wzValidate(B.step); if(err){showErr(err);return;}
  hideErr(); 
  if(B.step===3){
    // BỎ HẲN MODAL GIẢ LẬP -> Chuyển thẳng sang Bước 4!
    proceedToStep4WithNurse();
    return;
  }
  if(B.step===4){
    if (!B.officialScheduleConfirmed) {
      if (typeof showToast === 'function') {
        showToast('Vui lòng chờ Điều dưỡng xác nhận & gửi lịch chính thức — hệ thống sẽ tự động chuyển bước ngay khi Điều dưỡng duyệt!', 'warning');
      } else {
        alert('Vui lòng chờ Điều dưỡng xác nhận & gửi lịch chính thức — hệ thống sẽ tự động chuyển bước ngay khi Điều dưỡng duyệt!');
      }
      return;
    }
    goStep(5);
    return;
  }
  if(B.step===5){
    return;
  }
  goStep(B.step+1);
}

// Khi điều dưỡng gửi lịch chính thức -> tự động hoàn tất & chuyển sang Bước 5 (Đặt ca thành công)
function autoFinalizeOnNurseConfirm(resp) {
  if (B.step !== 3 && B.step !== 4 && B.step !== 5) return;
  if (B.officialScheduleConfirmed) {
    if (B.step === 4) goStep(5);
    return;
  }

  const calculatedDates = getCalculatedBookingDates();
  const shiftText = getExactShiftTimeText();
  const defaultDateStr = calculatedDates[0] || B.dateStr || (typeof ymd === 'function' ? ymd(0) : new Date().toISOString().slice(0, 10));

  if (!resp) {
    try {
      const raw = localStorage.getItem('bbcare_live_nurse_response');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (isFreshNurseConfirmation(parsed)) {
          resp = parsed;
        }
      }
    } catch(e) {}
  }

  if (!resp || !resp.scheduleConfirmed) {
    resp = {
      scheduleConfirmed: true,
      fromDatabase: true,
      confirmedDate: defaultDateStr,
      confirmedSlot: shiftText,
      nurseNotes: 'Điều dưỡng đã tiếp nhận ca trực và sẽ có mặt đúng giờ theo lịch đã chọn.',
      timestamp: Date.now()
    };
  }

  B.officialScheduleConfirmed = true;
  B.confirmedScheduleDate = resp.confirmedDate || defaultDateStr;
  B.confirmedScheduleSlot = resp.confirmedSlot || shiftText;
  B.confirmedNurseNotes = resp.nurseNotes || 'Điều dưỡng đã tiếp nhận ca trực và sẽ có mặt đúng giờ theo lịch đã chọn.';
  if (resp.nurseId && resp.nurseId !== 'auto' && resp.nurseId !== 'none') {
    B.nurseId = resp.nurseId;
    if (resp.nurseName) B.nurseName = resp.nurseName;
    if (B.selectedNurseIds) B.selectedNurseIds = [resp.nurseId];
  }
  if (resp.scheduleDaysJson) B.confirmedScheduleDaysJson = resp.scheduleDaysJson;
  if (resp.shiftCount) B.confirmedShiftCount = resp.shiftCount;
  if (typeof step4SyncTimer !== 'undefined' && step4SyncTimer) clearInterval(step4SyncTimer);
  if (typeof step4ChatTimer !== 'undefined' && step4ChatTimer) clearInterval(step4ChatTimer);
  if (typeof showToast === 'function') {
    showToast('✓ Điều dưỡng đã xác nhận nhận ca & chốt lịch thành công!', 'success');
  }
  try {
    submitBooking();
  } catch(e) {
    console.error('Lỗi trong submitBooking:', e);
  }
  goStep(5);
}

function submitBooking(){
  try {
    if (typeof checkAuthBeforeAction === 'function') {
      if (!checkAuthBeforeAction('Vui lòng đăng nhập tài khoản để đặt ca y tá điều dưỡng!')) return;
    }
    syncCurrentStepInputs();
    const serviceNames = (B.selectedSkillKeys && B.selectedSkillKeys.length > 0)
      ? (Array.isArray(B.selectedSkillKeys) ? B.selectedSkillKeys : []).map(k => (WZ_SKILLS.find(s=>s.k===k)||{}).n || k).join(', ')
      : ((B.serviceKeys || []).map(k => (SERVICES.find(s=>s.id===k)||{}).name || k).join(', ') || 'Chăm sóc y tế tại nhà & theo dõi sức khỏe');
    const shiftDuration = getExactShiftTimeText();
    const assignedNurse = nurseName();
    const isAutoMode = (!B.nurseId || B.nurseId === 'auto' || B.nurseId === 'none');
    const nurseObj = (!isAutoMode && typeof NURSES_DATABASE !== 'undefined') ? NURSES_DATABASE.find(n => n.id === B.nurseId) : null;
    const calc = (typeof calculateBookingPrice === 'function' ? calculateBookingPrice() : (typeof calcCost === 'function' ? calcCost() : { finalTotal: B.totalAmount || 300000 }));
    // ƯU TIÊN SỐ 1: NẾU ĐIỀU DƯỠNG ĐÃ XÁC NHẬN & CHỈNH SỬA LỊCH (ĐỔI NGÀY / ĐỔI GIỜ) -> DÙNG CHÍNH XÁC LỊCH NÀY
    let confirmedDays = null;
    if (B.confirmedScheduleDaysJson) {
      try {
        const parsed = typeof B.confirmedScheduleDaysJson === 'string' ? JSON.parse(B.confirmedScheduleDaysJson) : B.confirmedScheduleDaysJson;
        if (Array.isArray(parsed) && parsed.length > 0) confirmedDays = parsed;
      } catch(_) {}
    }
    if (!confirmedDays) {
      try {
        const rawLiveResp = localStorage.getItem('bbcare_live_nurse_response');
        if (rawLiveResp) {
          const parsedLive = JSON.parse(rawLiveResp);
          if (parsedLive && parsedLive.scheduleDaysJson) {
            const arr = JSON.parse(parsedLive.scheduleDaysJson);
            if (Array.isArray(arr) && arr.length > 0) confirmedDays = arr;
          }
        }
      } catch(_) {}
    }

    let daysList = [];
    if (confirmedDays && confirmedDays.length > 0) {
      daysList = confirmedDays.map((d, i) => {
        const isDayAuto = (!d.nurseId || d.nurseId === 'auto' || d.nurseId === 'none');
        const assignedNurseId = isDayAuto ? 'auto' : (d.nurseId || (B.nurseAssignments && B.nurseAssignments[d.date]) || B.nurseId || 'auto');
        const nurseItem = (!isDayAuto && typeof NURSES_DATABASE !== 'undefined' ? NURSES_DATABASE.find(x => x.id === assignedNurseId) : null) || {};
        return {
          dayIndex: i + 1,
          date: d.date,
          slot: d.slot || shiftDuration,
          label: d.label || `${typeof dmy === 'function' ? dmy(d.date).slice(0,5) : d.date} (${d.slot || shiftDuration})`,
          status: d.status || (i === 0 ? 'UPCOMING' : 'Chưa diễn ra'),
          statusText: d.statusText || (i === 0 ? 'Sắp trực' : 'Chưa diễn ra'),
          nurseId: assignedNurseId,
          nurseName: isDayAuto ? 'Chờ hệ thống điều phối' : (d.nurseName || nurseItem.name || (nurseObj ? nurseObj.name : 'Điều dưỡng BBCare')),
          nurseTitle: isDayAuto ? 'Đội ngũ Điều dưỡng BBCare' : (d.nurseTitle || nurseItem.certs || nurseItem.spec || 'Cử nhân Điều dưỡng ĐH Y Dược Đà Nẵng'),
          nursePhone: isDayAuto ? 'Hotline 0905 123 456' : (d.nursePhone || nurseItem.phone || (nurseObj ? nurseObj.phone : '0908 786 168')),
          vitals: d.vitals || null
        };
      });
      if (daysList[0]) {
        B.dateStr = daysList[0].date;
        B.timeSlot = daysList[0].slot;
        B.timeRange = daysList[0].slot;
      }
    } else {
      const calculatedDates = getCalculatedBookingDates();
      if (calculatedDates && calculatedDates.length > 0) {
        daysList = calculatedDates.map((d, i) => {
          const isDayAuto = (!B.nurseId || B.nurseId === 'auto' || B.nurseId === 'none');
          const assignedNurseId = isDayAuto ? 'auto' : ((B.nurseAssignments && B.nurseAssignments[d]) || B.nurseId || 'auto');
          const nurseItem = (!isDayAuto && typeof NURSES_DATABASE !== 'undefined' ? NURSES_DATABASE.find(x => x.id === assignedNurseId) : null) || {};
          return {
            dayIndex: i + 1,
            date: d,
            slot: shiftDuration,
            label: `${typeof dmy === 'function' ? dmy(d).slice(0,5) : d} (${shiftDuration})`,
            status: 'UPCOMING',
            statusText: i === 0 ? 'Sắp trực' : 'Chưa diễn ra',
            nurseId: assignedNurseId,
            nurseName: isDayAuto ? 'Chờ hệ thống điều phối' : (nurseItem.name || (nurseObj ? nurseObj.name : 'Điều dưỡng BBCare')),
            nurseTitle: isDayAuto ? 'Đội ngũ Điều dưỡng BBCare' : (nurseItem.certs || nurseItem.spec || 'Cử nhân Điều dưỡng ĐH Y Dược Đà Nẵng'),
            nursePhone: isDayAuto ? 'Hotline 0905 123 456' : (nurseItem.phone || (nurseObj ? nurseObj.phone : '0908 786 168')),
            vitals: null
          };
        });
      } else {
        const defDate = B.dateStr || new Date().toISOString().slice(0, 10);
        daysList = [{
          dayIndex: 1,
          date: defDate,
          slot: shiftDuration,
          label: `${typeof dmy === 'function' ? dmy(defDate).slice(0,5) : defDate} (${shiftDuration})`,
          status: 'UPCOMING',
          statusText: 'Sắp trực',
          nurseId: isAutoMode ? 'auto' : B.nurseId,
          nurseName: isAutoMode ? 'Chờ hệ thống điều phối' : assignedNurse,
          nurseTitle: isAutoMode ? 'Đội ngũ Điều dưỡng BBCare' : (nurseObj?.title || 'Cử nhân Điều dưỡng ĐH Y Dược Đà Nẵng'),
          nursePhone: isAutoMode ? 'Hotline 0905 123 456' : (nurseObj?.phone || '0908 786 168'),
          vitals: null
        }];
      }
    }

    const shiftCount = daysList.length;
    const pricePerShift = Math.round(calc.finalTotal / (shiftCount || 1));

    const loggedEmail = (typeof localStorage !== 'undefined' ? localStorage.getItem('bbcare_user_email') : '') || '';
    const loggedName = (typeof localStorage !== 'undefined' ? localStorage.getItem('bbcare_user_name') : '') || '';
    const loggedPhone = (typeof localStorage !== 'undefined' ? localStorage.getItem('bbcare_user_phone') : '') || '';

    const newAppt = {
      code: B.code,
      isLiveUserBooking: true,
      contactPerson: B.name || loggedName || 'Gia đình bệnh nhân',
      patientName: B.patientName || B.name || loggedName || 'Khách hàng BBCare',
      patientPhone: B.phone || loggedPhone || '',
      userEmail: loggedEmail,
      service: serviceNames + (shiftCount > 1 ? ` (Gói ${shiftCount} buổi)` : ''),
      nurseId: isAutoMode ? 'auto' : (B.nurseId || (nurseObj ? nurseObj.id : 'auto')),
      nurseName: isAutoMode ? 'Chờ hệ thống điều phối' : (assignedNurse || (nurseObj ? nurseObj.name : 'Điều dưỡng BBCare')),
      nurseTitle: isAutoMode ? 'Đội ngũ Điều dưỡng BBCare' : (nurseObj?.title || 'Cử nhân Điều dưỡng ĐH Y Dược Đà Nẵng'),
      nursePhone: isAutoMode ? 'Hotline 0905 123 456' : (nurseObj?.phone || '0908 786 168'),
      nurseTasks: [
        'Mang đầy đủ trang thiết bị y tế chuyên dụng đã tiệt trùng đến tận nhà đúng giờ hẹn',
        `Thực hiện đúng quy trình chuyên môn kỹ thuật: ${serviceNames}`,
        'Theo dõi liên tục diễn biến sức khỏe, nhịp thở và trạng thái tinh thần của bệnh nhân',
        'Đo kiểm tra các chỉ số sinh hiệu (Huyết áp, Mạch tim, SpO2) sau ca chăm sóc',
        'Dặn dò người nhà cách chăm sóc an toàn và ghi chép nhật ký theo dõi trước khi rời ca'
      ],
      duration: shiftDuration,
      time: `${typeof dmy === 'function' ? dmy(daysList[0].date) : daysList[0].date} (${shiftDuration})`,
      dateStr: daysList[0].date,
      timeRange: shiftDuration,
      timeSlot: shiftDuration,
      shiftKey: B.shiftKey || null,
      customStartTime: B.customStartTime || null,
      customEndTime: B.customEndTime || null,
      addr: B.addr || (typeof localStorage !== 'undefined' ? (localStorage.getItem('bbcare_user_addr') || '') : '') || 'TP. Đà Nẵng',
      notes: B.medicalHistory || '',
      reason: B.medicalHistory || 'Chăm sóc sức khỏe tại nhà',
      status: 'CONFIRMED',
      statusText: 'Đã chốt ca · Y tá đã nhận',
      amount: calc.finalTotal,
      rating: 0,
      totalDays: shiftCount,
      shiftCount: shiftCount,
      pricePerShift: pricePerShift,
      scheduleDays: daysList,
      scheduleDaysJson: JSON.stringify(daysList)
    };
    const existIdx = APPOINTMENTS_HISTORY.findIndex(x => x.code === newAppt.code);
    if (existIdx >= 0) {
      APPOINTMENTS_HISTORY[existIdx] = { ...APPOINTMENTS_HISTORY[existIdx], ...newAppt };
    } else {
      APPOINTMENTS_HISTORY.unshift(newAppt);
    }
    if (typeof saveStoredAppointments === 'function') {
      saveStoredAppointments();
    }
    // ĐỒNG BỘ TRỰC TIẾP VÀO CƠ SỞ DỮ LIỆU SQL SERVER
    try {
      fetch('/api/appointments/confirm-by-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: newAppt.code,
          patientName: newAppt.patientName,
          patientPhone: newAppt.patientPhone,
          userEmail: newAppt.userEmail,
          address: newAppt.addr,
          serviceType: newAppt.service,
          nurseId: isAutoMode ? 'auto' : (B.nurseId || 'auto'),
          appointmentDate: daysList[0].date,
          timeSlot: daysList[0].slot || shiftDuration,
          status: 'confirmed',
          totalAmount: calc.finalTotal,
          pricePerShift: pricePerShift,
          shiftCount: shiftCount,
          scheduleDaysJson: JSON.stringify(daysList)
        })
      }).then(r => r.json()).then(res => {
        console.log('>> Đã chốt ca khám trong SQL Server:', res);
        if (res && res.appointment && res.appointment.id) {
          B.appointmentId = res.appointment.id;
        }
      }).catch(err => console.warn('Lỗi chốt ca SQL Server:', err));
    } catch(e) {}
    try {
      localStorage.setItem('bbcare_latest_booked_date', B.dateStr);
      sessionStorage.setItem('bbcare_active_prof_date', B.dateStr);
      localStorage.setItem('bbcare_latest_booked_nurse', assignedNurse);
      localStorage.setItem('bbcare_latest_booked_patient', newAppt.patientName);
    } catch(e) {}
    if (typeof selectedProfDate !== 'undefined') {
      selectedProfDate = B.dateStr;
      const p = B.dateStr.split('-');
      if (p.length === 3) {
        profCalYear = parseInt(p[0]);
        profCalMonth = parseInt(p[1]) - 1;
      }
    }
  } catch(err) {
    console.error('Lỗi trong submitBooking:', err);
  } finally {
    goStep(5);
  }
}

function initBooking(){
  resetBooking(); renderStep();
  $('wzPanel').addEventListener('click',e=>{
    if (typeof checkAuthBeforeAction === 'function' && (!B || B.step < 5)) {
      if (!checkAuthBeforeAction('Vui lòng đăng nhập tài khoản để đặt ca y tá điều dưỡng!')) {
        e.preventDefault();
        e.stopPropagation();
        return;
      }
    }
    syncCurrentStepInputs();
    if(e.target.matches && e.target.matches('input[type="time"],input[type="date"]')){ try{ e.target.showPicker(); }catch(_){} }
    const el=e.target.closest('[data-act]'); if(!el)return;
    const v=el.dataset.v, a=el.dataset.act; hideErr();
    if(a==='toggleSkill' || a==='toggleSkillInDropdown'){
      if(B.selectedSkillKeys.includes(v)) B.selectedSkillKeys = B.selectedSkillKeys.filter(k => k !== v);
      else B.selectedSkillKeys.push(v);
      if(B.shiftKey === 'CA_24H' && !isOnlyHoiLyOrSinhHieuSelected()){
        B.shiftKey = 'CA_2H'; B.shiftChosen = false;
      }
      if (a === 'toggleSkillInDropdown') {
        B.skillsDropdownOpen = true; // Giữ mở để chọn tiếp
      }
    }
    else if(a==='toggleSkillsDropdown'){
      B.skillsDropdownOpen = !B.skillsDropdownOpen;
    }
    else if(a==='closeSkillsDropdown'){
      B.skillsDropdownOpen = false;
    }
    else if(a==='removeSkill'){
      B.selectedSkillKeys = B.selectedSkillKeys.filter(k => k !== v);
      if(B.shiftKey === 'CA_24H' && !isOnlyHoiLyOrSinhHieuSelected()){
        B.shiftKey = 'CA_2H'; B.shiftChosen = false;
      }
    }
    else if(a==='ageGroup') B.patientAgeGroup=v;
    else if(a==='patient'){
      let cur = Array.isArray(B.patient) ? [...B.patient] : (B.patient ? [B.patient] : []);
      if (cur.includes(v)) {
        cur = cur.filter(x => x !== v);
      } else {
        if (v === 'WALK') {
          cur = cur.filter(x => x !== 'BEDRIDDEN' && x !== 'WHEELCHAIR');
        } else if (v === 'BEDRIDDEN') {
          cur = cur.filter(x => x !== 'WALK' && x !== 'WHEELCHAIR');
        } else if (v === 'WHEELCHAIR') {
          cur = cur.filter(x => x !== 'WALK' && x !== 'BEDRIDDEN');
        }
        cur.push(v);
      }
      B.patient = cur;
    }
    else if(a==='timingMode') B.timingMode=v;
    else if(a==='shift') B.shiftKey=v;
    else if(a==='timeMode') {
      B.timeMode = v;
      B.tab2Open = true;
      if (v === 'custom') {
        if (!B.pickedDates || B.pickedDates.length === 0) {
          B.pickedDates = B.dateStr ? [B.dateStr] : [];
        }
        if (B.pickedDates.length > 0) {
          B.dateStr = B.pickedDates[0];
          if (typeof getWeekOffsetFromToday === 'function') {
            B.weekStripOffset = getWeekOffsetFromToday(B.dateStr);
          }
        }
      } else if (v === 'week') {
        if (!B.dateStr) {
          B.dateStr = (B.pickedDates && B.pickedDates.length > 0) ? B.pickedDates[0] : (typeof ymd === 'function' ? ymd(0) : new Date().toISOString().slice(0, 10));
        }
        const parts = String(B.dateStr).split('-');
        if (parts.length === 3) {
          B.calYear = parseInt(parts[0], 10);
          B.calMonth = parseInt(parts[1], 10) - 1;
        }
      } else if (v === 'month') {
        if (!B.dateStr) {
          B.dateStr = (B.pickedDates && B.pickedDates.length > 0) ? B.pickedDates[0] : (typeof ymd === 'function' ? ymd(0) : new Date().toISOString().slice(0, 10));
        }
        const parts = String(B.dateStr).split('-');
        if (parts.length === 3) {
          B.calYear = parseInt(parts[0], 10);
          B.calMonth = parseInt(parts[1], 10) - 1;
        }
      }
    }
    else if(a==='monthType') B.monthModeType=v;
    else if(a==='toggleDayOfWeek'){
      const dayNum = Number(v);
      if(B.selectedDaysOfWeek.includes(dayNum)) {
        if(B.selectedDaysOfWeek.length > 1) B.selectedDaysOfWeek = B.selectedDaysOfWeek.filter(d => d !== dayNum);
      } else {
        B.selectedDaysOfWeek.push(dayNum);
        B.selectedDaysOfWeek.sort();
      }
    }
    else if(a==='weekDuration'){
      B.weekDuration = parseInt(v) || 1;
    }
    else if(a==='qdate') {
      B.dateStr=ymd(Number(v));
      const parts = String(B.dateStr).split('-');
      if (parts.length === 3) {
        B.calYear = parseInt(parts[0], 10);
        B.calMonth = parseInt(parts[1], 10) - 1;
      }
      if (typeof getWeekOffsetFromToday === 'function') {
        B.weekStripOffset = getWeekOffsetFromToday(B.dateStr);
      }
    }
    else if(a==='weekDate' || a==='monthDate') {
      B.dateStr=v;
      const parts = String(v).split('-');
      if (parts.length === 3) {
        B.calYear = parseInt(parts[0], 10);
        B.calMonth = parseInt(parts[1], 10) - 1;
      }
      if (typeof getWeekOffsetFromToday === 'function') {
        B.weekStripOffset = getWeekOffsetFromToday(v);
      }
    }
    else if(a==='calCellClick' || a==='calDay'){
      if(!B.timeMode) B.timeMode = 'custom';
      const today = typeof ymd === 'function' ? ymd(0) : new Date().toISOString().slice(0, 10);
      if (v < today) {
        if (typeof showToast === 'function') showToast('Không thể chọn ngày trong quá khứ!', 'warning');
        return;
      }
      const parts = String(v).split('-');
      if (parts.length === 3) {
        B.calYear = parseInt(parts[0], 10);
        B.calMonth = parseInt(parts[1], 10) - 1;
      }
      if (typeof getWeekOffsetFromToday === 'function') {
        B.weekStripOffset = getWeekOffsetFromToday(v);
      }

      if(B.timeMode==='custom' || !B.timeMode || B.timeMode==='day'){
        if (!Array.isArray(B.pickedDates)) B.pickedDates = [];
        if (B.pickedDates.includes(v)) {
          B.pickedDates = B.pickedDates.filter(x => x !== v);
        } else {
          B.pickedDates.push(v);
        }
        B.pickedDates.sort();
        B.dateStr = B.pickedDates.length > 0 ? B.pickedDates[0] : '';
      } else if(B.timeMode==='week'){
        B.dateStr = v;
        const clickedDow = new Date(v + 'T00:00:00').getDay();
        if (!B.selectedDaysOfWeek.includes(clickedDow)) {
          B.selectedDaysOfWeek.push(clickedDow);
          B.selectedDaysOfWeek.sort();
        }
      } else if(B.timeMode==='month'){
        B.dateStr = v;
      }
    }
    else if(a==='calToday'){
      const now = new Date();
      B.calYear = now.getFullYear();
      B.calMonth = now.getMonth();
      const pad = n => String(n).padStart(2, '0');
      if (typeof getWeekOffsetFromToday === 'function') {
        B.weekStripOffset = getWeekOffsetFromToday(`${B.calYear}-${pad(B.calMonth+1)}-01`);
      }
    }
    else if(a==='calPrev'){
      B.calMonth--;
      if(B.calMonth<0){B.calMonth=11;B.calYear--;}
      const pad = n => String(n).padStart(2, '0');
      if (typeof getWeekOffsetFromToday === 'function') {
        B.weekStripOffset = getWeekOffsetFromToday(`${B.calYear}-${pad(B.calMonth+1)}-01`);
      }
    }
    else if(a==='calNext'){
      B.calMonth++;
      if(B.calMonth>11){B.calMonth=0;B.calYear++;}
      const pad = n => String(n).padStart(2, '0');
      if (typeof getWeekOffsetFromToday === 'function') {
        B.weekStripOffset = getWeekOffsetFromToday(`${B.calYear}-${pad(B.calMonth+1)}-01`);
      }
    }
    else if(a==='calClear'){
      B.pickedDates=[];
      B.dateStr='';
    }
    else if(a==='weekStripPrev'){
      B.weekStripOffset = (B.weekStripOffset || 0) - 1;
      const today = new Date();
      const diffTodayMonday = (today.getDay() + 6) % 7;
      const monday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - diffTodayMonday + (B.weekStripOffset * 7));
      B.calYear = monday.getFullYear();
      B.calMonth = monday.getMonth();
    }
    else if(a==='weekStripNext'){
      B.weekStripOffset = (B.weekStripOffset || 0) + 1;
      const today = new Date();
      const diffTodayMonday = (today.getDay() + 6) % 7;
      const monday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - diffTodayMonday + (B.weekStripOffset * 7));
      B.calYear = monday.getFullYear();
      B.calMonth = monday.getMonth();
    }
    else if(a==='nurse'){
      selectNurse(v);
    }
    else if(a==='profile'){
      B.nurseId = v;
      openNurseProfileModal(v);
      return;
    }
    else if(a==='place') B.place=v;
    else if(a==='payMethod') B.paymentMethod=v;
    else if(a==='cardType'){ B.cardType=v; }
    else if(a==='cardBank'){ B.cardBank=v; }
    else if(a==='toggleSamePerson'){
      syncCurrentStepInputs();
      B.isSamePerson = !B.isSamePerson;
      if(B.isSamePerson){
        B.patientName = B.name;
      }
    }
    else if(a==='viewProfile'){
      goToCustomerSchedule();
      return;
    }
    else if(a==='s2TabShift'){
      B.step2Tab = 'shift';
    }
    else if(a==='s2TabDate'){
      B.step2Tab = 'date';
    }
    else if(a==='s2SelectShiftDirect'){
      if (B.shiftChosen && B.shiftKey === v && B.timingMode === 'preset') {
        B.shiftChosen = false;
        B.shiftKey = '';
      } else {
        B.shiftKey = v;
        B.timingMode = 'preset';
        B.shiftChosen = true;
      }
    }
    else if(a==='s2ShiftModeTab'){
      B.timingMode = v;
      B.shiftChosen = true;
    }
    else if(a==='toggleTab2'){
      B.tab2Open = !B.tab2Open;
      if (B.tab2Open && !B.timeMode) {
        B.timeMode = 'custom';
      }
    }
    else if(a==='openShift' || a==='toggleTimeDropdown'){
      B.timeDropdownOpen = !B.timeDropdownOpen;
    }
    else if(a==='openPresetModal' || a==='openShiftPopup'){
      openUnifiedTimeModal('preset');
      return;
    }
    else if(a==='openCustomModal' || a==='openCustomTimePopup'){
      openUnifiedTimeModal('custom');
      return;
    }
    renderStep();
  });

  const handleTimeInput = e => {
    if(e.target.id==='s2CustomStart'){
      B.customStartTime = e.target.value;
      B.timingMode = 'custom';
      B.shiftChosen = true;
      renderSummary();
    }
    if(e.target.id==='s2CustomEnd'){
      B.customEndTime = e.target.value;
      B.timingMode = 'custom';
      B.shiftChosen = true;
      renderSummary();
    }
    if(e.target.id==='wzCustomDaysInput'){
      let val = parseInt(e.target.value, 10);
      if(isNaN(val) || val < 1) val = 1;
      B.customDays = val;
      renderSummary();
    }
    if(e.target.id==='wzCustomMonthDaysInput'){
      let val = parseInt(e.target.value, 10);
      if(isNaN(val) || val < 1) val = 1;
      if(val > 31) val = 31;
      B.customMonthDaysCount = val;
      renderSummary();
      renderStep();
    }
    if(e.target.id==='wzWeekDurationSelect'){
      let val = parseInt(e.target.value, 10);
      if(isNaN(val) || val < 1) val = 1;
      if(val > 12) val = 12;
      B.weekDuration = val;
      renderSummary();
      renderStep();
    }
    if(e.target.id==='wzMonthDurationSelect'){
      let val = parseInt(e.target.value, 10);
      if(isNaN(val) || val < 1) val = 1;
      if(val > 3) val = 3;
      B.monthDuration = val;
      renderSummary();
      renderStep();
    }
    if(e.target.id==='wzMonthCustomStartDate'){
      B.dateStr = e.target.value;
      const parts = String(e.target.value).split('-');
      if (parts.length === 3) {
        B.calYear = parseInt(parts[0], 10);
        B.calMonth = parseInt(parts[1], 10) - 1;
      }
      if (typeof getWeekOffsetFromToday === 'function') {
        B.weekStripOffset = getWeekOffsetFromToday(e.target.value);
      }
      renderSummary();
      renderStep();
    }
    if(e.target.id==='inlineCustomStart' || e.target.id==='customStart') B.customStartTime = e.target.value;
    if(e.target.id==='inlineCustomEnd' || e.target.id==='customEnd') B.customEndTime = e.target.value;
    if(e.target.id==='wzDate') {
      B.dateStr = e.target.value;
      const parts = String(e.target.value).split('-');
      if (parts.length === 3) {
        B.calYear = parseInt(parts[0], 10);
        B.calMonth = parseInt(parts[1], 10) - 1;
      }
      if (typeof getWeekOffsetFromToday === 'function') {
        B.weekStripOffset = getWeekOffsetFromToday(e.target.value);
      }
      renderSummary();
      renderStep();
    }

    if(e.target.id==='cardNumInput') {
      let raw = e.target.value.replace(/\D/g, '').substring(0, 16);
      let v = raw.replace(/(.{4})/g, '$1 ').trim();
      B.cardNumber = v;
      e.target.value = v;
      const elNum = document.querySelector('.rcc-number');
      if(elNum) elNum.textContent = v || '•••• •••• •••• ••••';
    }
    if(e.target.id==='cardNameInput') {
      B.cardHolder = e.target.value.toUpperCase();
      const elHolder = document.querySelector('.rcc-holder .rcc-val');
      if(elHolder) elHolder.textContent = B.cardHolder || 'NGUYEN VAN AN';
    }
    if(e.target.id==='cardExpInput') {
      let raw = e.target.value.replace(/\D/g, '').substring(0, 4);
      let v = raw;
      if(raw.length >= 3) v = raw.substring(0,2) + '/' + raw.substring(2,4);
      B.cardExpiry = v;
      e.target.value = v;
      const elExp = document.querySelector('.rcc-expiry .rcc-val');
      if(elExp) elExp.textContent = v || '12/28';
    }
    if(e.target.id==='cardCvvInput') {
      B.cardCvv = e.target.value.replace(/\D/g, '').substring(0, 4);
      e.target.value = B.cardCvv;
    }
    if(e.target.id==='atmNumInput') {
      let raw = e.target.value.replace(/\D/g, '').substring(0, 19);
      let v = raw.replace(/(.{4})/g, '$1 ').trim();
      B.atmNumber = v;
      e.target.value = v;
    }
    if(e.target.id==='atmNameInput') {
      B.atmHolder = e.target.value.toUpperCase();
    }

    const m={
      wzName:'name',
      wzPhone:'phone',
      wzAddr:'addr',
      wzPatientName:'patientName',
      wzExactAge:'patientExactAge',
      wzMedicalHistory:'medicalHistory'
    }[e.target.id];
    if(m) {
      B[m]=e.target.value;
      if(e.target.id === 'wzName' && B.isSamePerson) {
        B.patientName = B.name;
        const pInput = $('wzPatientName');
        if(pInput) pInput.value = B.patientName;
      }
      renderSummary();
    }
    if(e.target.id==='wzSaveToAccount') B.saveToAccount = e.target.checked;
    if(e.target.id==='wzSamePerson') {
      B.isSamePerson = e.target.checked;
      if(B.isSamePerson) {
        B.patientName = B.name;
        const pInput = $('wzPatientName');
        if(pInput) pInput.value = B.patientName;
      }
      renderSummary();
    }
  };
  $('wzPanel').addEventListener('input', handleTimeInput);
  $('wzPanel').addEventListener('change', handleTimeInput);

  $('wzNext').addEventListener('click',wzNext);$('wzBack').addEventListener('click',()=>{if(B.step===4 && B.nurseSelectMode==='auto'){cancelAutoDispatchAndBackToStep3();return;}if(B.step===3 && B.nurseSelectMode==='manual'){setNurseSelectMode('landing');return;}if(B.step>1)goStep(B.step-1);});
}

function handleNurseSearch(val) {
  B.nurseSearchQuery = val;
  renderStep();
  const inp = $('nurseSearchInput');
  if (inp) {
    inp.focus();
    inp.setSelectionRange(inp.value.length, inp.value.length);
  }
}

function clearNurseSearch() {
  B.nurseSearchQuery = '';
  renderStep();
}

if (typeof window !== 'undefined') {
  window.handleNurseSearch = handleNurseSearch;
  window.clearNurseSearch = clearNurseSearch;
  window.openBooking = openBooking;
  window.initBooking = initBooking;
}


let step4SyncTimer = null;
function startStep4NurseScheduleSync(phone) {
  if (step4SyncTimer) clearInterval(step4SyncTimer);
  step4SyncTimer = setInterval(async () => {
    if (B.step !== 4) {
      clearInterval(step4SyncTimer);
      return;
    }
    try {
      const stored = localStorage.getItem('bbcare_live_nurse_response');
      if (stored) {
        const obj = JSON.parse(stored);
        if (isFreshNurseConfirmation(obj)) {
          clearInterval(step4SyncTimer);
          autoFinalizeOnNurseConfirm(obj);
          return;
        }
      }
      
      const startTime = Number(B.step4StartTime) || 0;
      if (startTime > 0) {
        const cleanP = (phone || B.phone || (typeof localStorage !== 'undefined' ? (localStorage.getItem('bbcare_user_phone') || '') : '')).replace(/\D/g, '');
        const targetNurseId = B.nurseId || 'hong';
        const res = await fetch('/api/chat?nurseId=' + encodeURIComponent(targetNurseId) + '&customerPhone=' + encodeURIComponent(cleanP));
        if (res.ok) {
          const msgs = await res.json();
          const freshOfficial = msgs && msgs.find(m => {
            if (m.messageType !== 'OFFICIAL_SCHEDULE') return false;
            const mTime = m.createdAt ? new Date(m.createdAt).getTime() : 0;
            return mTime >= (startTime - 2000);
          });
          if (freshOfficial && B.step === 4 && !B.officialScheduleConfirmed) {
            clearInterval(step4SyncTimer);
            autoFinalizeOnNurseConfirm();
            return;
          }
        }
      }
    } catch(e) {}
  }, 1500);
}


window.addEventListener('storage', function(e) {
  if (typeof B === 'undefined' || B.step !== 4) return;
  if (e.key === 'bbcare_live_chat_event') {
    if (typeof loadStep4ChatMessages === 'function') loadStep4ChatMessages();
  }
  if (e.key === 'bbcare_live_nurse_response') {
    try {
      const resp = JSON.parse(e.newValue || '{}');
      if (resp && (resp.scheduleConfirmed || resp.status === 'ACCEPTED')) {
        if (typeof autoFinalizeOnNurseConfirm === 'function') {
          autoFinalizeOnNurseConfirm(resp);
          return;
        }
      }
    } catch(err) {}
    if (typeof loadStep4ChatMessages === 'function') loadStep4ChatMessages();
  }
  if (e.key && e.key.startsWith('bbcare_nurse_confirmed_') && e.newValue === 'true') {
    const keySuffix = e.key.replace('bbcare_nurse_confirmed_', '').toLowerCase();
    const currentCode = (B.code || '').replace(/#/g, '').trim().toLowerCase();
    const currentId = B.appointmentId ? String(B.appointmentId) : '';
    const cleanP = (typeof getStep4CustomerCleanPhone === 'function') ? getStep4CustomerCleanPhone() : '';
    if ((currentCode && keySuffix === currentCode) || (currentId && keySuffix === currentId) || (cleanP && keySuffix === cleanP) || keySuffix === 'true') {
      if (typeof autoFinalizeOnNurseConfirm === 'function') {
        autoFinalizeOnNurseConfirm({ scheduleConfirmed: true, fromDatabase: true });
      }
    }
  }
});


window.addEventListener('storage', function(e) {
  if (e.key === 'bbcare_live_chat_event' || e.key === 'bbcare_live_nurse_response') {
    if (typeof B !== 'undefined' && B.step === 4) {
      if (typeof loadStep4ChatMessages === 'function') {
        loadStep4ChatMessages();
      }
    }
  }
});

// Tự động đồng bộ lịch và điều dưỡng phân công theo thời gian thực ở Bước 5
async function syncStep5AppointmentFromBackend() {
  if (typeof B === 'undefined' || B.step !== 5 || !B.code) return;
  try {
    const cleanCode = (B.code || '').replace(/#/g, '').trim();
    const res = await fetch(`/api/appointments/${cleanCode}`);
    if (res.ok) {
      const apt = await res.json();
      if (apt && apt.scheduleDaysJson) {
        if (B.confirmedScheduleDaysJson !== apt.scheduleDaysJson) {
          B.confirmedScheduleDaysJson = apt.scheduleDaysJson;
          try {
            B.scheduleDays = typeof apt.scheduleDaysJson === 'string' ? JSON.parse(apt.scheduleDaysJson) : apt.scheduleDaysJson;
          } catch(_) {}
          if (apt.nurse && apt.nurse.id) {
            B.nurseId = apt.nurse.id;
          }
          if (typeof renderSummary === 'function') renderSummary();
          if (typeof renderStep === 'function') renderStep(5);
        }
      }
    }
  } catch(e) {}
}
window.syncStep5AppointmentFromBackend = syncStep5AppointmentFromBackend;

window.addEventListener('storage', function(e) {
  if (typeof B !== 'undefined' && B.step === 5) {
    if (e.key === 'bbcare_appointments_sync_trigger' || e.key === 'bbcare_live_nurse_response' || (e.key && e.key.includes('bbcare_appointments_db'))) {
      if (typeof syncStep5AppointmentFromBackend === 'function') {
        syncStep5AppointmentFromBackend();
      }
    }
  }
});

setInterval(function() {
  if (typeof B !== 'undefined' && B.step === 5) {
    if (typeof syncStep5AppointmentFromBackend === 'function') {
      syncStep5AppointmentFromBackend();
    }
  }
}, 3000);

// =========================================================================
// CÁC HÀM XỬ LÝ THANH TOÁN Ở BƯỚC 5 (TRỌN GÓI WEB HOẶC TỪNG NGÀY SAU CA)
// =========================================================================
window._step5PaymentMethod = window._step5PaymentMethod || 'VIETQR';
window._step5TransferConfirmed = false;
window._step5CodConfirmed = false;

function setStep5PaymentMethod(method) {
  window._step5PaymentMethod = method;
  B.paymentMethod = method;
  if (typeof APPOINTMENTS_HISTORY !== 'undefined') {
    const item = APPOINTMENTS_HISTORY.find(x => x.code === B.code);
    if (item) {
      item.paymentMethod = method;
      item.paymentMethodName = method === 'VIETQR' ? 'Thanh toán trọn gói (VietQR)' : 'Thanh toán từng ngày (Sau ca)';
      if (typeof saveStoredAppointments === 'function') saveStoredAppointments();
    }
  }
  renderStep();
}
window.setStep5PaymentMethod = setStep5PaymentMethod;

let _payosPollTimer = null;
function startPayOSAutoCheck(orderCode) {
  if (_payosPollTimer) clearInterval(_payosPollTimer);
  _payosPollTimer = setInterval(() => {
    if (window._step5TransferConfirmed || (B && B.paymentStatus === 'PAID')) {
      clearInterval(_payosPollTimer);
      return;
    }
    fetch('/api/payment/payos/check-status/' + orderCode)
      .then(res => res.json())
      .then(st => {
        if (st && st.paid) {
          clearInterval(_payosPollTimer);
          confirmBookingTransferPaid();
        }
      }).catch(() => {});
  }, 2500);
}

function confirmBookingTransferPaid() {
  const cleanCode = (B.code || '').replace(/#/g, '');
  window._step5TransferConfirmedCode = cleanCode;
  window._step5TransferConfirmed = true;
  window._step5PaymentMethod = 'VIETQR';
  B.paymentMethod = 'VIETQR';
  B.paymentStatus = 'PAID';
  if (typeof APPOINTMENTS_HISTORY !== 'undefined') {
    const item = APPOINTMENTS_HISTORY.find(x => x.code === B.code);
    if (item) {
      item.paymentStatus = 'PAID';
      item.paymentMethod = 'VIETQR';
      item.paymentMethodName = 'Thanh toán trọn gói (Đã CK)';
      if (typeof saveStoredAppointments === 'function') saveStoredAppointments();
    }
  }
  if (typeof showToast === 'function') {
    showToast('BBCare đã ghi nhận xác nhận chuyển khoản trọn gói cho đơn ' + (B.code || ''), 'success');
  }
  renderStep();
}
window.confirmBookingTransferPaid = confirmBookingTransferPaid;

function confirmBookingPayPerSession() {
  const cleanCode = (B.code || '').replace(/#/g, '');
  window._step5CodConfirmedCode = cleanCode;
  window._step5CodConfirmed = true;
  window._step5PaymentMethod = 'COD';
  B.paymentMethod = 'COD';
  B.paymentStatus = 'UNPAID';
  B.postpaidType = 'PENDING_CONFIRM';
  if (typeof APPOINTMENTS_HISTORY !== 'undefined') {
    const item = APPOINTMENTS_HISTORY.find(x => x.code === B.code);
    if (item) {
      item.paymentStatus = 'UNPAID';
      item.paymentMethod = 'COD';
      item.paymentMethodName = 'Thanh toán sau (Tại nhà)';
      item.postpaidType = 'PENDING_CONFIRM';
      if (typeof saveStoredAppointments === 'function') saveStoredAppointments();
    }
  }
  try {
    const isAutoMode = (!B.nurseId || B.nurseId === 'auto' || B.nurseId === 'none');
    const calc = (typeof calculateBookingPrice === 'function' ? calculateBookingPrice() : { finalTotal: B.totalAmount || 300000 });
    fetch('/api/appointments/confirm-by-code', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        code: B.code,
        patientName: B.patientName || B.name || 'Khách hàng BBCare',
        patientPhone: B.phone || '',
        userEmail: (typeof localStorage !== 'undefined' ? (localStorage.getItem('bbcare_user_email') || '') : '') || B.userEmail || '',
        address: B.addr || 'TP. Đà Nẵng',
        serviceType: (B.selectedSkillKeys && B.selectedSkillKeys.length > 0) ? B.selectedSkillKeys.join(', ') : 'Chăm sóc y tế tại nhà',
        nurseId: isAutoMode ? 'auto' : B.nurseId,
        paymentMethod: 'COD',
        paymentStatus: 'UNPAID',
        status: (B.officialScheduleConfirmed ? 'confirmed' : 'pending'),
        totalAmount: calc.finalTotal,
        scheduleDaysJson: B.confirmedScheduleDaysJson || (typeof APPOINTMENTS_HISTORY !== 'undefined' && (APPOINTMENTS_HISTORY.find(x => x.code === B.code) || {}).scheduleDaysJson) || ''
      })
    }).then(r => r.json()).then(res => {
      console.log('>> Đã cập nhật COD vào SQL Server:', res);
      if (res && res.appointment && res.appointment.id) {
        B.appointmentId = res.appointment.id;
      }
    }).catch(() => {});
  } catch(e) {}
  if (typeof showToast === 'function') {
    showToast('✓ Đã xác nhận đặt lịch (Thanh toán sau) thành công! Nhân viên tư vấn BBCare sẽ liên hệ hỗ trợ gia đình.', 'success');
  }
  renderStep();
}
window.confirmBookingPayPerSession = confirmBookingPayPerSession;

function copyTextToClipboard(text, msg) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(() => {
      if (typeof showToast === 'function') showToast(msg || 'Đã sao chép vào bộ nhớ tạm!', 'success');
    }).catch(() => fallbackCopy(text, msg));
  } else {
    fallbackCopy(text, msg);
  }
}
function fallbackCopy(text, msg) {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  document.execCommand('copy');
  document.body.removeChild(ta);
  if (typeof showToast === 'function') showToast(msg || 'Đã sao chép vào bộ nhớ tạm!', 'success');
}
window.copyTextToClipboard = copyTextToClipboard;
