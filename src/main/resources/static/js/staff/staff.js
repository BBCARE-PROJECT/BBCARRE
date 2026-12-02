
// ==========================================
// 1. CÁC HÀM XỬ LÝ THỜI GIAN ĐẶT CA & ĐẾM GIỜ CHỜ
// ==========================================
function formatApptBookingTime(createdAtStr) {
    if (!createdAtStr) return 'Vừa mới đặt';
    try {
        const clean = createdAtStr.replace('T', ' ');
        const parts = clean.split(' ');
        if (parts.length === 2) {
            const dateParts = parts[0].split('-');
            const timeParts = parts[1].split(':');
            if (dateParts.length === 3 && timeParts.length >= 2) {
                return `${timeParts[0]}:${timeParts[1]} ngày ${dateParts[2]}/${dateParts[1]}/${dateParts[0]}`;
            }
        }
    } catch(e) {}
    return createdAtStr;
}
window.formatApptBookingTime = formatApptBookingTime;

function getApptWaitInfo(createdAtStr, isNeedsAssign) {
    if (!createdAtStr) {
        return {
            text: 'Mới đặt',
            durationHours: 0,
            badgeHtml: '<span style="background:#eff6ff;color:#0284c7;border:1px solid #bfdbfe;padding:2px 8px;border-radius:12px;font-size:11px;font-weight:700;"><i class="fa-solid fa-clock"></i> Mới đặt</span>'
        };
    }
    try {
        // Parse "yyyy-MM-dd HH:mm:ss" or ISO "yyyy-MM-ddTHH:mm:ss"
        const cleanStr = createdAtStr.replace(' ', 'T');
        const createdDate = new Date(cleanStr);
        const now = new Date();
        const diffMs = Math.max(0, now.getTime() - createdDate.getTime());
        const totalMinutes = Math.floor(diffMs / 60000);
        const hours = Math.floor(totalMinutes / 60);
        const mins = totalMinutes % 60;

        let durationText = '';
        if (hours === 0) {
            durationText = `${Math.max(1, mins)} phút`;
        } else if (mins === 0) {
            durationText = `${hours} tiếng`;
        } else {
            durationText = `${hours} giờ ${mins} phút`;
        }

        if (!isNeedsAssign) {
            return {
                text: durationText,
                durationHours: hours,
                badgeHtml: `<span style="background:#f0fdf4;color:#15803d;border:1px solid #bbf7d0;padding:3px 10px;border-radius:99px;font-size:11.5px;font-weight:700;"><i class="fa-solid fa-check"></i> Đã đủ Y tá</span>`
            };
        }

        let bg = '#eff6ff', color = '#0284c7', border = '#bfdbfe', icon = 'fa-clock';
        if (hours >= 2) {
            bg = '#fee2e2'; color = '#b91c1c'; border = '#fca5a5'; icon = 'fa-triangle-exclamation';
        } else if (totalMinutes >= 30) {
            bg = '#fef3c7'; color = '#b45309'; border = '#fde68a'; icon = 'fa-hourglass-half fa-spin';
        }

        const badgeHtml = `<span style="background:${bg};color:${color};border:1px solid ${border};padding:3px 10px;border-radius:99px;font-size:11.5px;font-weight:800;display:inline-flex;align-items:center;gap:4px;"><i class="fa-solid ${icon}"></i> Đã chờ ${durationText}</span>`;

        return {
            text: durationText,
            durationHours: hours,
            badgeHtml: badgeHtml
        };
    } catch(e) {
        return {
            text: 'Mới đặt',
            durationHours: 0,
            badgeHtml: '<span style="background:#eff6ff;color:#0284c7;border:1px solid #bfdbfe;padding:2px 8px;border-radius:12px;font-size:11px;font-weight:700;"><i class="fa-solid fa-clock"></i> Mới đặt</span>'
        };
    }
}
window.getApptWaitInfo = getApptWaitInfo;

// Giải mã khung giờ ca trực thành [startMinutes, endMinutes]
function parseSlotToMinutesStaff(slot) {
    if (!slot) return { start: 0, end: 1440, is24h: false };
    const s = String(slot).trim().toLowerCase()
        .replace(/\u2013/g, '-').replace(/\u2014/g, '-').replace(/–/g, '-');
    if (s.includes('24 giờ') || s.includes('24/24') || s.includes('ca_24h') || s.includes('trọn gói')) {
        return { start: 0, end: 1440, is24h: true };
    }
    const timeMatches = s.match(/([0-9]{1,2}):([0-9]{2})/g);
    if (timeMatches && timeMatches.length >= 2) {
        const [h1, m1] = timeMatches[0].split(':').map(Number);
        const [h2, m2] = timeMatches[1].split(':').map(Number);
        let start = h1 * 60 + m1;
        let end = h2 * 60 + m2;
        if (end <= start) end += 1440;
        return { start, end, is24h: false };
    }
    if (s.includes('ca_ngay') || (s.includes('ngày') && !s.includes('đêm'))) return { start: 7 * 60, end: 19 * 60, is24h: false };
    if (s.includes('ca_dem') || s.includes('đêm')) return { start: 19 * 60, end: (24 + 7) * 60, is24h: false };
    if (s.includes('tối')) return { start: 18 * 60, end: 23 * 60, is24h: false };
    if (s.includes('chiều')) return { start: 13 * 60, end: 18 * 60, is24h: false };
    if (s.includes('sáng')) return { start: 7 * 60, end: 12 * 60, is24h: false };
    return { start: 8 * 60, end: 12 * 60, is24h: false };
}

function isTimeSlotConflictStaff(slot1, slot2) {
    const t1 = parseSlotToMinutesStaff(slot1);
    const t2 = parseSlotToMinutesStaff(slot2);
    if (t1.is24h || t2.is24h) return true;
    return Math.max(t1.start, t2.start) < Math.min(t1.end, t2.end);
}

// Kiểm tra xem điều dưỡng có bị kẹt ca trực khác trong hệ thống không (loại trừ chính ca hẹn đang xử lý & ca chưa xác nhận)
function isNurseBusyInStaffSystem(nurseKey, targetDate, targetSlot, currentApptCodeOrId) {
    if (!nurseKey || !targetDate) return false;
    const cleanNId = String(nurseKey).trim().toLowerCase();
    const cleanCurKey = String(currentApptCodeOrId || '').replace(/#/g, '').trim().toLowerCase();

    const allAppts = (typeof staffPatientBoardRawAppts !== 'undefined' && Array.isArray(staffPatientBoardRawAppts))
        ? staffPatientBoardRawAppts
        : (typeof STAFF_APPOINTMENTS_DATA !== 'undefined' && Array.isArray(STAFF_APPOINTMENTS_DATA) ? STAFF_APPOINTMENTS_DATA : []);

    for (const a of allAppts) {
        if (!a) continue;
        const st = String(a.status || '').toLowerCase();
        if (st.includes('cancel') || st.includes('huy') || st.includes('reject')) continue;

        // Chỉ khóa lịch nếu ca hẹn đã được xác nhận chính thức
        if (st === 'pending') continue;

        const aKey = String(a.code || a.id || '').replace(/#/g, '').trim().toLowerCase();
        const aIdStr = String(a.id || '');
        if (cleanCurKey && (aKey === cleanCurKey || aIdStr === cleanCurKey || (aKey && cleanCurKey.includes(aKey)) || (cleanCurKey && aKey.includes(cleanCurKey)))) {
            continue; // Tuyệt đối bỏ qua chính ca hẹn đang xử lý
        }

        const reason = String(a.reason || '').toLowerCase();
        if (reason.includes('từ chối') || reason.includes('reject')) continue;

        const apptNurseId = String((a.nurse && a.nurse.id) || a.nurseId || '').trim().toLowerCase();
        const days = parseApptDaysList(a);

        if (days && days.length > 0) {
            for (const d of days) {
                if (d.date !== targetDate) continue;
                const dSt = String(d.status || '').toLowerCase();
                if (dSt.includes('cancel') || dSt.includes('huy') || dSt.includes('reject')) continue;

                const dayNurseId = String(d.nurseId || apptNurseId || '').trim().toLowerCase();
                if (dayNurseId && dayNurseId === cleanNId) {
                    const existingSlot = d.slot || a.timeSlot || '07:00 – 12:00';
                    if (isTimeSlotConflictStaff(targetSlot, existingSlot)) {
                        return true;
                    }
                }
            }
        } else if (a.appointmentDate === targetDate) {
            if (apptNurseId && apptNurseId === cleanNId) {
                const existingSlot = a.timeSlot || '07:00 – 12:00';
                if (isTimeSlotConflictStaff(targetSlot, existingSlot)) {
                    return true;
                }
            }
        }
    }
    return false;
}

// THUẬT TOÁN ĐỀ XUẤT 1 ĐIỀU DƯỠNG DUY NHẤT RẢNH 100% CẢ GÓI (ƯU TIÊN TUYỆT ĐỐI)
function getBestNurseForFullPackage(appt, days, curApptKey) {
    if (typeof STAFF_NURSES_LIST === 'undefined' || !Array.isArray(STAFF_NURSES_LIST) || STAFF_NURSES_LIST.length === 0) {
        return null;
    }
    if (!days || days.length === 0) return null;
    const cleanKey = String(curApptKey || (appt ? (appt.code || appt.id) : '')).replace(/#/g, '').trim().toLowerCase();
    const addr = (appt ? (appt.patientAddress || appt.address || '') : '').toLowerCase();

    // 1. Quét danh sách các điều dưỡng rảnh 100% TẤT CẢ các buổi của gói
    const fullPackageCandidates = [];

    for (const n of STAFF_NURSES_LIST) {
        const nKey = n.key || n.id;
        let isFreeAll = true;

        for (const d of days) {
            const dDate = d.date || (appt ? appt.appointmentDate : '');
            const dSlot = d.slot || (appt ? appt.timeSlot : '07:00 – 12:00');
            if (isNurseBusyInStaffSystem(nKey, dDate, dSlot, cleanKey)) {
                isFreeAll = false;
                break;
            }
        }

        if (isFreeAll) {
            let score = 50;
            const dStr = (n.district || '').toLowerCase();
            if (addr.includes('liên chiểu') && dStr.includes('liên chiểu')) score += 30;
            else if (addr.includes('hải châu') && dStr.includes('hải châu')) score += 30;
            else if (addr.includes('thanh khê') && dStr.includes('thanh khê')) score += 30;
            else if (addr.includes('sơn trà') && dStr.includes('sơn trà')) score += 30;
            else if (addr.includes('cẩm lệ') && dStr.includes('cẩm lệ')) score += 30;

            if (n.rating) score += n.rating * 5;

            // Ưu tiên cao nhất nếu đây là điều dưỡng khách đã chọn ban đầu
            const curApptNurse = String((appt && appt.nurse ? (appt.nurse.id || appt.nurse.key) : (appt ? (appt.nurseId || appt.nurseKey) : '')) || '').trim().toLowerCase();
            if (curApptNurse && curApptNurse === String(nKey).toLowerCase()) {
                score += 100;
            }

            fullPackageCandidates.push({ nurse: n, score });
        }
    }

    if (fullPackageCandidates.length > 0) {
        fullPackageCandidates.sort((a, b) => b.score - a.score);
        const best = fullPackageCandidates[0].nurse;
        return {
            key: best.key || best.id,
            name: best.name,
            phone: best.phone,
            spec: best.spec || best.certs || 'Điều dưỡng chuyên nghiệp',
            avatar: best.avatar,
            isBusy: false,
            isFullPackage: true
        };
    }

    return null; // Không có ai rảnh 100% các buổi
}
window.getBestNurseForFullPackage = getBestNurseForFullPackage;

// Thuật toán tìm Điều dưỡng gợi ý phù hợp cho 1 buổi lẻ (chỉ dùng khi bất khả kháng không có ai rảnh cả gói)
function getBestSuggestedNurseForDay(appt, day) {
    if (typeof STAFF_NURSES_LIST === 'undefined' || !Array.isArray(STAFF_NURSES_LIST) || STAFF_NURSES_LIST.length === 0) {
        return { key: 'hong', name: 'ĐD. Nguyễn Thị Ánh Hồng', phone: '0905 678 899', spec: 'Hồi Sức Cấp Cứu & Chăm Sóc Người Cao Tuổi', avatar: 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&q=80&w=300', isBusy: false };
    }

    const curApptKey = appt ? (appt.code || appt.id || '') : '';
    const dayDate = (day && day.date) ? day.date : (appt ? appt.appointmentDate : '');
    const daySlot = (day && day.slot) ? day.slot : (appt ? appt.timeSlot : '07:00 – 12:00');
    const addr = (appt ? (appt.patientAddress || appt.address || '') : '').toLowerCase();

    // 1. Đánh giá trạng thái rảnh/bận và tính điểm phù hợp địa bàn & chuyên môn
    const evaluated = STAFF_NURSES_LIST.map(n => {
        const nKey = n.key || n.id;
        const isBusy = isNurseBusyInStaffSystem(nKey, dayDate, daySlot, curApptKey);

        let score = 50;
        const dStr = (n.district || '').toLowerCase();
        if (addr.includes('liên chiểu') && dStr.includes('liên chiểu')) score += 30;
        else if (addr.includes('hải châu') && dStr.includes('hải châu')) score += 30;
        else if (addr.includes('thanh khê') && dStr.includes('thanh khê')) score += 30;
        else if (addr.includes('sơn trà') && dStr.includes('sơn trà')) score += 30;
        else if (addr.includes('cẩm lệ') && dStr.includes('cẩm lệ')) score += 30;

        if (n.rating) score += n.rating * 5;
        return { nurse: n, score, isBusy };
    });

    // 2. CHỈ ƯU TIÊN CHỌN ĐIỀU DƯỠNG THỰC SỰ RẢNH KHÔNG BỊ TRÙNG CA TRỰC
    const freeCandidates = evaluated.filter(c => !c.isBusy);
    const chosenList = freeCandidates.length > 0 ? freeCandidates : evaluated;
    chosenList.sort((a, b) => b.score - a.score);

    const bestEntry = chosenList[0];
    const best = bestEntry.nurse;
    return {
        key: best.key || best.id,
        name: best.name,
        phone: best.phone,
        spec: best.spec || best.certs || 'Điều dưỡng chuyên nghiệp',
        avatar: best.avatar,
        isBusy: bestEntry.isBusy
    };
}
window.getBestSuggestedNurseForDay = getBestSuggestedNurseForDay;

function fixVietnameseEncoding(str) {
    if (!str) return '';
    let s = String(str);
    try {
        if (/[\u00C0-\u00FF]/.test(s) && (s.includes('Ãƒ') || s.includes('Ã¡Â»') || s.includes('Ã„') || s.includes('Ã¡Âº') || s.includes('Ã„â€˜') || s.includes('Nguyá»…n') || s.includes('NguyÃ¡Â»'))) {
            const decoded = decodeURIComponent(escape(s));
            if (decoded && !decoded.includes('')) s = decoded;
        }
    } catch(e) {}
    return s
        .replace(/Nguy[Ã¡a]Â»[\.\s\?]*n/gi, 'Nguyễn')
        .replace(/Nguyá»n/gi, 'Nguyễn')
        .replace(/Nguyá»…n/gi, 'Nguyễn')
        .replace(/Nguy\?n/gi, 'Nguyễn')
        .replace(/V[Ã„A]Æ’?n/gi, 'Văn')
        .replace(/VÄƒn/gi, 'Văn')
        .replace(/V\?n/gi, 'Văn')
        .replace(/Ã„â€˜/gi, 'đ')
        .replace(/Ä‘/gi, 'đ')
        .replace(/Ä/gi, 'Đ')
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
window.fixVietnameseEncoding = fixVietnameseEncoding;

function normalizeProductImageUrl(rawUrl) {
    if (!rawUrl || typeof rawUrl !== 'string') return '';
    let url = rawUrl.trim();
    const driveMatch = url.match(/\/file\/d\/([a-zA-Z0-9_-]+)/) || url.match(/[?&]id=([a-zA-Z0-9_-]+)/);
    if (driveMatch && driveMatch[1]) {
        return 'https://drive.google.com/thumbnail?id=' + driveMatch[1] + '&sz=w1000';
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

function handleEditProdImagePreview(url) {
    const previewEl = document.getElementById('editProdImagePreview');
    if (!previewEl) return;
    const cleanUrl = normalizeProductImageUrl(url);
    if (cleanUrl) {
        previewEl.src = cleanUrl;
    } else {
        const original = document.getElementById('editProdImageUrl')?.dataset?.original;
        previewEl.src = original || 'https://images.unsplash.com/photo-1584362917165-526a968579e8?auto=format&fit=crop&q=80&w=200';
    }
}
window.handleEditProdImagePreview = handleEditProdImagePreview;

function handleProdImagePreview(url) {
    const previewEl = document.getElementById('prodImagePreview');
    if (!previewEl) return;
    const cleanUrl = normalizeProductImageUrl(url);
    if (cleanUrl) {
        previewEl.src = cleanUrl;
    }
}
window.handleProdImagePreview = handleProdImagePreview;


// ==================== QUẢN LÝ KHIẾU NẠI KHÁCH HÀNG (SQL SERVER) ====================
async function loadStaffComplaints() {
    const tbody = document.getElementById('staffFeedbackTableBody');
    if (!tbody) return;

    try {
        const res = await fetch('/api/complaints');
        if (res.ok) {
            const list = await res.json();
            if (!list || list.length === 0) {
                tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;padding:30px;color:#64748b;font-size:13px;">Hiện tại không có khiếu nại nào từ khách hàng.</td></tr>';
                return;
            }

            const typeLabels = {
                'NURSE_ABSENT': '⚠️ Vắng mặt không đến trực',
                'LATE': '⏰ Đến muộn giờ hẹn',
                'ATTITUDE': '💬 Thái độ phục vụ',
                'QUALITY': '🩺 Chất lượng chuyên môn',
                'OTHER': '📝 Khác'
            };

            tbody.innerHTML = list.map(c => `
                <tr id="feedback-row-${c.id}">
                    <td><strong>#KN-${c.id}</strong><div style="font-size:11px;color:var(--text-muted);">${c.createdAt}</div></td>
                    <td>
                        <strong>${c.customerName}</strong>
                        <div style="font-size:12px;color:var(--text-muted);"><i class="fa-solid fa-phone"></i> ${c.customerPhone}</div>
                    </td>
                    <td>
                        <span class="badge-status badge-confirmed" style="font-size:12px;">Ca: ${c.appointmentCode} (${c.nurseName})</span>
                        <div style="font-size:11.5px;color:var(--text-muted);margin-top:2px;">Loại: ${typeLabels[c.complaintType] || c.complaintType}</div>
                    </td>
                    <td style="max-width:320px;">
                        <div style="font-style:italic;color:var(--text-main);font-size:13px;">"${c.content}"</div>
                        ${c.nurseNote ? `<div style="font-size:11.5px;color:#0284c7;margin-top:4px;"><strong>Giải trình ĐD:</strong> ${c.nurseNote}</div>` : ''}
                        ${c.staffNote ? `<div style="font-size:11.5px;color:#16a34a;margin-top:4px;"><strong>Ghi chú xử lý:</strong> ${c.staffNote}</div>` : ''}
                    </td>
                    <td>
                        <span style="font-size:12px;font-weight:700;color:#ef4444;">${c.complaintType === 'NURSE_ABSENT' ? 'Báo vắng mặt' : 'Khiếu nại'}</span>
                    </td>
                    <td>
                        <span class="badge-status ${c.status === 'RESOLVED' ? 'badge-completed' : 'badge-pending'}">
                            ${c.status === 'RESOLVED' ? '<i class="fa-solid fa-circle-check"></i> Đã xử lý' : '<i class="fa-solid fa-clock"></i> Chờ xử lý'}
                        </span>
                    </td>
                    <td style="text-align:right;white-space:nowrap;">
                        <a href="tel:${c.customerPhone}" class="btn-action-sm btn-outline-sm" style="text-decoration:none;display:inline-flex;align-items:center;gap:4px;">
                            <i class="fa-solid fa-phone"></i> Gọi khách
                        </a>
                        ${c.status !== 'RESOLVED' ? `
                            <button class="btn-action-sm btn-success-sm" onclick="resolveStaffComplaint(${c.id})">
                                <i class="fa-solid fa-check"></i> Hoàn tất
                            </button>
                        ` : ''}
                    </td>
                </tr>
            `).join('');
        }
    } catch(err) {
        console.error('Lỗi tải danh sách khiếu nại:', err);
    }
}
window.loadStaffComplaints = loadStaffComplaints;

let isSyncingStaffOrders = false;
async function syncStaffEquipmentOrdersFromBackend() {
    if (isSyncingStaffOrders) return;
    isSyncingStaffOrders = true;
    try {
        const res = await fetch('/api/orders');
        if (res.ok) {
            const apiOrders = await res.json();
            if (Array.isArray(apiOrders)) {
                if (apiOrders.length === 0) {
                    const fallback = getStoredEquipmentOrders();
                    if (!fallback || fallback.length === 0) {
                        saveStoredEquipmentOrders(DEFAULT_STAFF_ORDERS);
                        renderStaffEquipmentOrdersTable(DEFAULT_STAFF_ORDERS);
                        renderStaffEquipmentReturnTable();
                    } else {
                        renderStaffEquipmentOrdersTable(fallback);
                        renderStaffEquipmentReturnTable();
                    }
                    return;
                }
                const sorted = [...apiOrders].sort((a, b) => (b.id || 0) - (a.id || 0));
                const currentLocal = getStoredEquipmentOrders() || [];
                const mapped = sorted.map(o => {
                    const isRent = (o.orderType === 'RENT');
                    let statusStr = 'PENDING_APPROVAL';
                    if (o.status === 'COMPLETED' || o.status === 'RETURNED') statusStr = 'RETURNED';
                    else if (o.status === 'DELIVERING') statusStr = 'DELIVERING';
                    else if (o.status === 'DELIVERED') statusStr = 'DELIVERED';
                    else if (o.status === 'WAITING_RETURN') statusStr = 'WAITING_RETURN';
                    else if (o.status === 'ACTIVE_RENTING' || o.status === 'ACTIVE_RENT') statusStr = 'ACTIVE_RENT';
                    else if (o.status === 'PENDING') statusStr = 'PENDING_APPROVAL';
                    const endDateStr = o.endDate || (isRent ? '21/10/2026' : 'Theo hợp đồng');
                    let cleanCustName = o.customerName || (o.user ? o.user.fullName : 'Nguyễn Văn An');
                    if (!cleanCustName || cleanCustName.startsWith('ĐD.') || cleanCustName.startsWith('BS.') || cleanCustName.toLowerCase().includes('điều dưỡng') || cleanCustName.includes('Ánh Hồng')) {
                        cleanCustName = (o.user && o.user.fullName && !o.user.fullName.includes('Ánh Hồng')) ? o.user.fullName : 'Nguyễn Văn An';
                    }
                    if (cleanCustName.includes('?')) cleanCustName = 'Nguyễn Văn An';
                    let cleanAddr = o.address || 'Lô 02-B2-05 Hoàng Trung Thông, Q. Liên Chiểu, TP. Đà Nẵng';
                    if (cleanAddr.includes('LA') || cleanAddr.includes('?')) {
                        cleanAddr = 'Lô 02-B2-05 Hoàng Trung Thông, Q. Liên Chiểu, TP. Đà Nẵng';
                    }
                    let cleanNote = String(o.note || 'Thiết bị y tế BBCare').trim();
                    cleanNote = cleanNote.replace(/\[.*?\]/gs, '').trim();
                    if (!cleanNote || cleanNote.startsWith('Nghiệm thu') || cleanNote.startsWith('Thu hồi')) {
                        if (localMatch && localMatch.title && !localMatch.title.startsWith('Nghiệm thu')) {
                            cleanNote = localMatch.title;
                        } else {
                            cleanNote = isRent ? 'Máy Đo SpO2 Cầm Tay uPM50' : 'Băng Dán Vô Trùng Urgo Chống Nước';
                        }
                    }

                    let cleanCode = String(o.orderCode || ('ORD-' + o.id)).trim();
                    cleanCode = cleanCode.replace(/^[#\s]+/, '');

                    // Giữ nguyên trạng thái lạc quan nếu vừa cập nhật tại client trong 45 giây
                    const localMatch = findEquipmentOrder(cleanCode, currentLocal) || (o.id ? currentLocal.find(x => String(x.rawId || x.dbId) === String(o.id)) : null);
                    let finalStatus = statusStr;
                    let finalStatusText = undefined;
                    let finalReturnStatus = (o.earlyReturn === true || o.status === 'WAITING_RETURN') ? 'WAITING_STAFF' : (o.status === 'COMPLETED' ? 'RETURNED' : 'NOT_RETURNED');
                    let finalPaymentStatus = (o.paymentStatus || (o.paymentMethod === 'VIETQR' ? 'PAID' : 'UNPAID')).toUpperCase();

                    if (localMatch && localMatch._localUpdated && (Date.now() - localMatch._localUpdated < 45000)) {
                        finalStatus = localMatch.status || finalStatus;
                        finalStatusText = localMatch.statusText;
                        finalReturnStatus = localMatch.returnStatus || finalReturnStatus;
                        if (localMatch.paymentStatus) finalPaymentStatus = localMatch.paymentStatus;
                    }

                    return {
                        orderId: cleanCode,
                        rawId: o.id,
                        type: o.orderType || 'RENT',
                        typeLabel: isRent ? 'Thuê thiết bị' : 'Mua mới',
                        customerName: cleanCustName,
                        phone: o.customerPhone || (o.user ? o.user.phone : '0908 786 168'),
                        address: cleanAddr,
                        title: cleanNote,
                        img: (localMatch && localMatch.img) ? localMatch.img : undefined,
                        quantity: 1,
                        totalPrice: o.totalAmount || 0,
                        deposit: o.depositAmount ? (Number(o.depositAmount).toLocaleString('vi-VN') + 'đ') : '0đ',
                        paymentMethod: o.paymentMethod || 'COD',
                        paymentStatus: finalPaymentStatus,
                        status: finalStatus,
                        statusText: finalStatusText,
                        startDate: (localMatch && localMatch.startDate) ? localMatch.startDate : (o.startDate || '14/10/2026'),
                        endDate: (localMatch && localMatch.endDate) ? localMatch.endDate : endDateStr,
                        rentDays: o.rentDays || 7,
                        extendedDays: (o.extendedDays && Number(o.extendedDays) > 0) ? Number(o.extendedDays) : ((localMatch && localMatch.extendedDays) ? localMatch.extendedDays : 0),
                        extensionFee: (o.extensionFee && Number(o.extensionFee) > 0) ? Number(o.extensionFee) : ((localMatch && localMatch.extensionFee) ? localMatch.extensionFee : 0),
                        extensionPaymentMethod: o.extensionPaymentMethod || (localMatch ? localMatch.extensionPaymentMethod : '') || '',
                        extensionPaymentStatus: o.extensionPaymentStatus || (localMatch ? localMatch.extensionPaymentStatus : '') || '',
                        earlyReturn: (o.earlyReturn === true || o.status === 'WAITING_RETURN'),
                        returnReason: o.returnReason || (localMatch ? localMatch.returnReason : '') || '',
                        returnStatus: finalReturnStatus,
                        returnProofImg: o.returnProofImg || (localMatch ? localMatch.returnProofImg : '') || '',
                        returnRefundMethod: o.returnRefundMethod || (localMatch ? localMatch.returnRefundMethod : '') || '',
                        returnBankName: o.returnBankName || (localMatch ? localMatch.returnBankName : '') || '',
                        returnAccountNumber: o.returnAccountNumber || (localMatch ? localMatch.returnAccountNumber : '') || '',
                        returnRefundQrImage: o.returnRefundQrImage || (localMatch ? localMatch.returnRefundQrImage : '') || '',
                        expiryDate: isRent ? ('Hạn: ' + endDateStr) : 'Mua đứt vĩnh viễn',
                        _localUpdated: (localMatch && localMatch._localUpdated) ? localMatch._localUpdated : undefined
                    };
                });
                
                // Chỉ lưu và render lại nếu danh sách thực sự có thay đổi (tránh rung lắc giao diện)
                const currentSer = JSON.stringify(currentLocal.map(x => ({ id: x.rawId || x.orderId, st: x.status, ret: x.returnStatus, pay: x.paymentStatus, end: x.endDate })));
                const mappedSer = JSON.stringify(mapped.map(x => ({ id: x.rawId || x.orderId, st: x.status, ret: x.returnStatus, pay: x.paymentStatus, end: x.endDate })));
                if (currentSer !== mappedSer || currentLocal.length !== mapped.length) {
                    saveStoredEquipmentOrders(mapped);
                    renderStaffEquipmentOrdersTable(mapped);
                    renderStaffEquipmentReturnTable();
                    if (typeof renderStaffRentalExtensionsTable === 'function') renderStaffRentalExtensionsTable();
                }
                return;
            }
        }
    } catch(err) {
        console.warn('Lỗi kết nối API đơn hàng /api/orders, hiển thị cache fallback:', err);
    } finally {
        isSyncingStaffOrders = false;
    }
}


window.syncStaffEquipmentOrdersFromBackend = syncStaffEquipmentOrdersFromBackend;
window.renderStaffEquipmentOrdersTable = renderStaffEquipmentOrdersTable;
window.getStoredEquipmentOrders = getStoredEquipmentOrders;

/**
 * BBCare Homecare - Logic Cổng Nhân Viên Vận Hành & Điều Phối (Staff Portal)
 * Đồng bộ toàn diện: Kho Hàng, Đơn Thuê & Mua Thiết Bị, Thu Hồi & Hoàn Cọc, Lịch Hẹn ĐD. Ánh Hồng
 */

// Format tiền tệ VNĐ
function fmtVND(num) {
    return Number(num).toLocaleString('vi-VN') + 'đ';
}

/* ==========================================================================
   1. QUẢN LÝ KHO SẢN PHẨM & THIẾT BỊ Y TẾ (INVENTORY)
   ========================================================================== */

const DEFAULT_STAFF_INVENTORY = [
    {
        id: 'p_oxy_machine',
        code: '#P-OXY-MACHINE',
        name: 'Máy Tạo Oxy (5L / 10L)',
        cat: 'hohap',
        typeText: 'Thuê & Bán',
        typeBadge: 'badge-active',
        price: '350.000đ / ngày (Mua: 12.500.000đ)',
        stock: 12,
        unit: 'máy',
        img: '/uploads/may_tho.png',
        buyPrice: 12500000,
        rentPrice: 350000,
        depositPrice: 3000000,
        description: 'Tự lọc oxy tinh khiết từ không khí, cắm điện dùng liên tục 24/7.'
    },
    {
        id: 'p_cpap_bipap',
        code: '#P-CPAP-BIPAP',
        name: 'Bình OXI Y Tế 40L (Kèm đồng hồ & dây thở)',
        cat: 'hohap',
        typeText: 'Thuê & Bán',
        typeBadge: 'badge-active',
        price: '400.000đ / ngày (Mua: 18.000.000đ)',
        stock: 10,
        unit: 'bình',
        img: '/uploads/Screenshot_2026-10-14_090043_1791943286228.png',
        buyPrice: 18000000,
        rentPrice: 400000,
        depositPrice: 4000000,
        description: 'Bình oxy y tế tinh khiết 99.5%, có van điều áp và mặt nạ thở tại nhà.'
    },
    {
        id: 'p_ventilator',
        code: '#P-VENTILATOR',
        name: 'Máy Thở Đa Năng Ventilator',
        cat: 'hohap',
        typeText: 'Thuê & Bán',
        typeBadge: 'badge-active',
        price: '850.000đ / ngày (Mua: 45.000.000đ)',
        stock: 5,
        unit: 'máy',
        img: '/uploads/Screenshot_2026-10-14_085901_1791943175245.png',
        buyPrice: 45000000,
        rentPrice: 850000,
        depositPrice: 10000000,
        description: 'Máy thở xâm nhập và không xâm nhập điều trị hồi sức tích cực tại nhà.'
    },
    {
        id: 'p_suction_machine',
        code: '#P-SUCTION-MACHINE',
        name: 'Máy Hút Dịch Y Tế Yuwell 7E-A',
        cat: 'hohap',
        typeText: 'Thuê & Bán',
        typeBadge: 'badge-active',
        price: '120.000đ / ngày (Mua: 2.200.000đ)',
        stock: 15,
        unit: 'máy',
        img: '/uploads/Screenshot_2026-10-14_083105_1791941547792.png',
        buyPrice: 2200000,
        rentPrice: 120000,
        depositPrice: 1000000,
        description: 'Máy hút dịch mũi họng và đờm nhớt Yuwell giúp thông thoáng đường thở.'
    },
    {
        id: 'p_hospital_bed',
        code: '#P-HOSPITAL-BED',
        name: 'Giường Bệnh Nhân Y Tế Đa Năng (4 tay quay)',
        cat: 'dichuyen',
        typeText: 'Thuê & Bán',
        typeBadge: 'badge-active',
        price: '250.000đ / ngày (Mua: 9.500.000đ)',
        stock: 10,
        unit: 'chiếc',
        img: '/uploads/p_hospital_bed.jpg',
        buyPrice: 9500000,
        rentPrice: 250000,
        depositPrice: 3000000,
        description: 'Nâng hạ đầu, nâng hạ chân, tích hợp bô vệ sinh và thành chắn an toàn.'
    },
    {
        id: 'p_wheelchair',
        code: '#P-WHEELCHAIR',
        name: 'Xe Lăn Y Tế Gấp Gọn Khung Hợp Kim Nhôm',
        cat: 'dichuyen',
        typeText: 'Thuê & Bán',
        typeBadge: 'badge-active',
        price: '100.000đ / ngày (Mua: 2.800.000đ)',
        stock: 20,
        unit: 'chiếc',
        img: '/uploads/Screenshot_2026-10-14_085630_1791943067184.png',
        buyPrice: 2800000,
        rentPrice: 100000,
        depositPrice: 1000000,
        description: 'Xe lăn tay y tế gấp gọn có đệm tựa đầu và phanh an toàn cho người bệnh.'
    },
    {
        id: 'p_anti_bedsore_mat',
        code: '#P-ANTI-BEDSORE',
        name: 'Đệm Hơi Chống Loét Y Khoa',
        cat: 'dichuyen',
        typeText: 'Thuê & Bán',
        typeBadge: 'badge-active',
        price: '80.000đ / ngày (Mua: 1.150.000đ)',
        stock: 25,
        unit: 'tấm',
        img: '/uploads/p_anti_bedsore_mat.jpg',
        buyPrice: 1150000,
        rentPrice: 80000,
        depositPrice: 500000,
        description: 'Cơ chế đảo múi khí tự động chống hoại tử da cho người nằm liệt lâu ngày.'
    },
    {
        id: 'p_spo2_monitor',
        code: '#P-SPO2-MONITOR',
        name: 'Máy Đo SpO2 Cầm Tay uPM50',
        cat: 'hohap',
        typeText: 'Thuê & Bán',
        typeBadge: 'badge-active',
        price: '50.000đ / ngày (Mua: 850.000đ)',
        stock: 30,
        unit: 'máy',
        img: '/uploads/Screenshot_2026-10-14_083300_1791941608938.png',
        buyPrice: 850000,
        rentPrice: 50000,
        depositPrice: 500000,
        description: 'Theo dõi nồng độ bão hòa oxy trong máu và nhịp tim liên tục.'
    },
    {
        id: 'p_commode_walker',
        code: '#P-COMMODE-WALKER',
        name: 'Ghế Bô Vệ Sinh & Khung Tập Đi Đa Năng',
        cat: 'dichuyen',
        typeText: 'Thuê & Bán',
        typeBadge: 'badge-active',
        price: '50.000đ / ngày (Mua: 650.000đ)',
        stock: 20,
        unit: 'chiếc',
        img: '/uploads/p_commode_walker.jpg',
        buyPrice: 650000,
        rentPrice: 50000,
        depositPrice: 500000,
        description: 'Hỗ trợ bệnh nhân yếu sức đi lại và đi vệ sinh an toàn tại phòng.'
    },
    {
        id: 'p_syringe_pump',
        code: '#P-SYRINGE-PUMP',
        name: 'Bơm Tiêm Điện Terumo TE-SS700',
        cat: 'dieutri',
        typeText: 'Thuê & Bán',
        typeBadge: 'badge-active',
        price: '200.000đ / ngày (Mua: 14.000.000đ)',
        stock: 10,
        unit: 'máy',
        img: '/uploads/Screenshot_2026-10-14_085150_1791942745173.png',
        buyPrice: 14000000,
        rentPrice: 200000,
        depositPrice: 2000000,
        description: 'Truyền thuốc và dung dịch dinh dưỡng chính xác từng mililit/giờ.'
    },
    {
        id: 'p_infrared_lamp',
        code: '#P-INFRARED-LAMP',
        name: 'Đèn Hồng Ngoại / Máy Vật Lý Trị Liệu',
        cat: 'dieutri',
        typeText: 'Thuê & Bán',
        typeBadge: 'badge-active',
        price: '70.000đ / ngày (Mua: 1.200.000đ)',
        stock: 15,
        unit: 'bộ',
        img: '/uploads/p_infrared_lamp.jpg',
        buyPrice: 1200000,
        rentPrice: 70000,
        depositPrice: 500000,
        description: 'Giảm đau nhức cơ xương khớp, tăng tuần hoàn máu phục hồi chức năng.'
    },
    {
        id: 'p_jaundice_lamp',
        code: '#P-JAUNDICE-LAMP',
        name: 'Máy Chiếu Đèn Trị Vàng Da Trẻ Sơ Sinh',
        cat: 'dieutri',
        typeText: 'Thuê & Bán',
        typeBadge: 'badge-active',
        price: '200.000đ / ngày (Mua: 7.200.000đ)',
        stock: 6,
        unit: 'máy',
        img: '/uploads/p_jaundice_lamp.jpg',
        buyPrice: 7200000,
        rentPrice: 200000,
        depositPrice: 2000000,
        description: 'Ánh sáng xanh tiêu chuẩn quang trị liệu an toàn cho trẻ sơ sinh tại nhà.'
    },
    {
        id: 'p_tpcn1',
        code: '#P-TPCN-GLUCOSA',
        name: 'TPCN Bổ Khớp Blackmores Glucosamine 1500mg',
        cat: 'tpcn',
        typeText: 'Bán lẻ',
        typeBadge: 'badge-completed',
        price: '480.000đ / hộp',
        stock: 50,
        unit: 'hộp',
        img: '/uploads/Screenshot_2026-10-14_084650_1791942441805.png',
        buyPrice: 480000,
        rentPrice: 0,
        depositPrice: 0,
        description: 'Bổ sung dưỡng chất sụn khớp, tái tạo màng hoạt dịch cho người lớn tuổi.'
    },
    {
        id: 'p_tpcn3',
        code: '#P-TPCN-GINKGO',
        name: 'Viên Uống Hoạt Huyết Bổ Não Ginkgo Natto TTF',
        cat: 'tpcn',
        typeText: 'Bán lẻ',
        typeBadge: 'badge-completed',
        price: '360.000đ / hộp',
        stock: 40,
        unit: 'hộp',
        img: '/uploads/Screenshot_2026-10-14_085356_1791942877833.png',
        buyPrice: 360000,
        rentPrice: 0,
        depositPrice: 0,
        description: 'Tăng cường lưu thông tuần hoàn não, giảm chóng mặt đau đầu sau tai biến.'
    },
    {
        id: 'p_tpcn_omega',
        code: '#P-TPCN-OMEGA3',
        name: 'Dầu Cá Tinh Khiết Omega-3 Tim Mạch',
        cat: 'tpcn',
        typeText: 'Bán lẻ',
        typeBadge: 'badge-completed',
        price: '420.000đ / hộp',
        stock: 45,
        unit: 'hộp',
        img: '/uploads/p_tpcn_omega.jpg',
        buyPrice: 420000,
        rentPrice: 0,
        depositPrice: 0,
        description: 'Bảo vệ tim mạch, hỗ trợ giảm mỡ máu và huyết áp người cao tuổi.'
    },
    {
        id: 'p_tpcn_calci',
        code: '#P-TPCN-CALCI',
        name: 'Canxi Nano & Vitamin D3 Chống Loãng Xương',
        cat: 'tpcn',
        typeText: 'Bán lẻ',
        typeBadge: 'badge-completed',
        price: '250.000đ / hộp',
        stock: 60,
        unit: 'hộp',
        img: '/uploads/p_tpcn_calci.jpg',
        buyPrice: 250000,
        rentPrice: 0,
        depositPrice: 0,
        description: 'Hấp thu nhanh, ngừa loãng xương và gãy xương bệnh lý.'
    },
    {
        id: 'p_gac',
        code: '#P-VATTU-GAC',
        name: 'Nước Muối Sinh Lý Vĩnh Phúc 500ml & Gạc Y Tế',
        cat: 'vattu',
        typeText: 'Bán lẻ',
        typeBadge: 'badge-completed',
        price: '85.000đ / bộ',
        stock: 99,
        unit: 'bộ',
        img: '/uploads/Screenshot_2026-10-14_074909_1791941518066.png',
        buyPrice: 85000,
        rentPrice: 0,
        depositPrice: 0,
        description: 'Dung dịch vô trùng và gạc tiệt trùng vệ sinh vết thương hàng ngày.'
    },
    {
        id: 'p_bang',
        code: '#P-VATTU-URGO',
        name: 'Băng Dán Vô Trùng Urgo Waterproof Chống Nước',
        cat: 'vattu',
        typeText: 'Bán lẻ',
        typeBadge: 'badge-completed',
        price: '95.000đ / hộp',
        stock: 75,
        unit: 'hộp',
        img: '/uploads/Screenshot_2026-10-14_074443_1791938730848.png',
        buyPrice: 95000,
        rentPrice: 0,
        depositPrice: 0,
        description: 'Băng cá nhân vô trùng không thấm nước bảo vệ vết mổ khi tắm rửa.'
    }
];

let staffInventorySearchTerm = '';
function handleStaffInventorySearch(val) {
    staffInventorySearchTerm = (val || '').toLowerCase().trim();
    if (!staffInventorySearchTerm) {
        renderStaffInventoryTable();
        return;
    }
    const list = getStoredInventory();
    const filtered = list.filter(item => {
        const text = `${item.id} ${item.code} ${item.name} ${item.typeText} ${item.cat}`.toLowerCase();
        return text.includes(staffInventorySearchTerm);
    });
    renderStaffInventoryTable(filtered);
}
window.handleStaffInventorySearch = handleStaffInventorySearch;

function getStoredInventory() {
    try {
        const raw = localStorage.getItem('bbcare_inventory_db_v3') || localStorage.getItem('bbcare_inventory_db');
        if (raw) {
            const list = JSON.parse(raw);
            if (Array.isArray(list) && list.length > 0) {
                return list;
            }
        }
    } catch(e) {}
    return DEFAULT_STAFF_INVENTORY;
}

function saveStoredInventory(list) {
    try {
        const toSave = Array.isArray(list) ? list : [];
        localStorage.setItem('bbcare_inventory_db_v3', JSON.stringify(toSave));
        localStorage.setItem('bbcare_inventory_db', JSON.stringify(toSave));
    } catch(e) {}
}

function mapProductToStaffInventory(p) {
    let typeText = 'Thiết bị';
    let typeBadge = 'badge-confirmed';
    let priceStr = '';

    const rent = Number(p.rentPrice || 0);
    const buy = Number(p.buyPrice || 0);

    if (rent > 0 && buy > 0) {
        typeText = 'Thuê & Bán';
        typeBadge = 'badge-active';
        priceStr = rent.toLocaleString('vi-VN') + 'đ / ngày (Mua: ' + buy.toLocaleString('vi-VN') + 'đ)';
    } else if (rent > 0) {
        typeText = 'Cho thuê';
        typeBadge = 'badge-confirmed';
        priceStr = rent.toLocaleString('vi-VN') + 'đ / ngày';
    } else if (buy > 0) {
        typeText = 'Bán đứt';
        typeBadge = 'badge-completed';
        priceStr = buy.toLocaleString('vi-VN') + 'đ';
    } else {
        priceStr = 'Liên hệ';
    }

    let unit = 'sản phẩm';
    const lowerName = (p.name || '').toLowerCase();
    if (lowerName.includes('bình')) unit = 'bình';
    else if (lowerName.includes('máy')) unit = 'máy';
    else if (lowerName.includes('giường')) unit = 'chiếc';
    else if (lowerName.includes('băng') || lowerName.includes('gạc') || lowerName.includes('nước muối')) unit = 'hộp / chai';

    return {
        id: p.id,
        code: '#' + p.id,
        name: p.name,
        cat: p.category || 'hohap',
        typeText: typeText,
        typeBadge: typeBadge,
        price: priceStr,
        stock: p.stockQuantity != null ? p.stockQuantity : 10,
        unit: unit,
        img: p.imageUrl || '/uploads/p_oxy_machine.jpg',
        buyPrice: buy,
        rentPrice: rent,
        depositPrice: Number(p.depositPrice || 0),
        description: p.description || ''
    };
}

function renderStaffInventoryTable(customList) {
    const tbody = document.getElementById('staffInventoryTableBody');
    if (!tbody) return;

    const list = (customList && Array.isArray(customList) && customList.length > 0) ? customList : getStoredInventory();
    if (!list || list.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;padding:24px;color:#64748b;">Chưa có sản phẩm nào trong kho.</td></tr>';
        return;
    }

    tbody.innerHTML = list.map(item => `
        <tr id="inv-row-${item.id}">
            <td><strong style="color:#0284c7;">${item.code || ('#' + item.id)}</strong></td>
            <td>
                <img src="${(typeof normalizeProductImageUrl==='function'?normalizeProductImageUrl(item.img):item.img) || '/uploads/p_oxy_machine.jpg'}" referrerpolicy="no-referrer" alt="${item.name}" 
                     onerror="this.src='https://images.unsplash.com/photo-1584362917165-526a968579e8?auto=format&fit=crop&q=80&w=200'"
                     style="width: 50px; height: 50px; object-fit: cover; border-radius: 8px; border: 1px solid #cbd5e1;">
            </td>
            <td><strong id="prod-name-${item.id}">${item.name}</strong></td>
            <td><span class="badge-status ${item.typeBadge || 'badge-confirmed'}">${item.typeText || 'Thiết bị'}</span></td>
            <td><strong id="prod-price-${item.id}" style="color: var(--primary);">${item.price}</strong></td>
            <td><strong id="prod-stock-${item.id}">${item.stock} ${item.unit || 'sản phẩm'}</strong> sẵn sàng</td>
            <td style="text-align: right; white-space: nowrap;">
                <button type="button" class="btn-action-sm btn-outline-sm" onclick="openEditProductModal('${item.id}')" style="cursor: pointer; display: inline-flex; align-items: center; gap: 4px;">
                    <i class="fa-solid fa-pen-to-square"></i> Sửa
                </button>
                <button type="button" class="btn-action-sm" style="color: #dc2626; background: #fee2e2; border: 1px solid #fca5a5; margin-left: 6px; cursor: pointer; display: inline-flex; align-items: center; gap: 4px; padding: 5px 10px; border-radius: 6px; font-weight: 750;" onclick="deleteStaffProduct('${item.id}')" title="Xóa sản phẩm này">
                    <i class="fa-solid fa-trash-can"></i> Xóa
                </button>
            </td>
        </tr>
    `).join('');
}
window.renderStaffInventoryTable = renderStaffInventoryTable;

let isSyncingStaffInventory = false;
async function syncStaffInventoryFromBackend() {
    // 1. Hiển thị ngay từ bộ nhớ đệm để không bao giờ bị kẹt loading spinner
    renderStaffInventoryTable();

    if (isSyncingStaffInventory) return;
    isSyncingStaffInventory = true;

    try {
        const res = await fetch('/api/products');
        if (res.ok) {
            const apiProducts = await res.json();
            if (Array.isArray(apiProducts) && apiProducts.length > 0) {
                window.staffProductsList = apiProducts;
                const mapped = apiProducts.map(mapProductToStaffInventory);
                saveStoredInventory(mapped);
                renderStaffInventoryTable(mapped);
                return;
            }
        }
        renderStaffInventoryTable();
    } catch(err) {
        console.warn('Lỗi kết nối /api/products, hiển thị kho từ bộ nhớ tạm:', err);
        renderStaffInventoryTable();
    } finally {
        isSyncingStaffInventory = false;
    }
}
window.syncStaffInventoryFromBackend = syncStaffInventoryFromBackend;

function toggleEditProductPriceInputs(actionType) {
    const rentBox = document.getElementById('editProdRentBox');
    const buyBox = document.getElementById('editProdBuyBox');
    const depositBox = document.getElementById('editProdDepositBox');
    if (depositBox) depositBox.style.display = 'none';

    if (actionType === 'buy') {
        if (rentBox) rentBox.style.display = 'none';
        if (buyBox) buyBox.style.display = 'block';
    } else if (actionType === 'rent') {
        if (rentBox) rentBox.style.display = 'block';
        if (buyBox) buyBox.style.display = 'none';
    } else { // dual
        if (rentBox) rentBox.style.display = 'block';
        if (buyBox) buyBox.style.display = 'block';
    }
}
window.toggleEditProductPriceInputs = toggleEditProductPriceInputs;

function openEditProductModal(id, fallbackName, fallbackType, fallbackPrice, fallbackStock, fallbackImg) {
    let p = null;
    const cleanId = String(id || '').replace(/^#/, '').trim();
    if (window.staffProductsList && Array.isArray(window.staffProductsList)) {
        p = window.staffProductsList.find(x => String(x.id || '').replace(/^#/, '').trim() === cleanId);
    }
    if (!p && typeof getStoredInventory === 'function') {
        const stored = getStoredInventory();
        if (Array.isArray(stored)) {
            p = stored.find(x => String(x.id || '').replace(/^#/, '').trim() === cleanId);
        }
    }
    if (!p && typeof PRODUCTS !== 'undefined' && Array.isArray(PRODUCTS)) {
        p = PRODUCTS.find(x => String(x.id || '').replace(/^#/, '').trim() === cleanId);
    }
    if (!p && typeof DEFAULT_STAFF_INVENTORY !== 'undefined' && Array.isArray(DEFAULT_STAFF_INVENTORY)) {
        p = DEFAULT_STAFF_INVENTORY.find(x => String(x.id || '').replace(/^#/, '').trim() === cleanId);
    }

    const idEl = document.getElementById('editProdId');
    const codeEl = document.getElementById('editProdCode');
    const nameEl = document.getElementById('editProdName');
    const catEl = document.getElementById('editProdCategory');
    const actionEl = document.getElementById('editProdActionType');
    const rentEl = document.getElementById('editProdRentPrice');
    const buyEl = document.getElementById('editProdBuyPrice');
    const depositEl = document.getElementById('editProdDepositPrice');
    const stockEl = document.getElementById('editProdStock');
    const urlEl = document.getElementById('editProdImageUrl');
    const prevEl = document.getElementById('editProdImagePreview');
    const descEl = document.getElementById('editProdDesc');
    const fileInput = document.getElementById('editProdImageFile');

    if (idEl) idEl.value = cleanId;
    if (codeEl) codeEl.value = cleanId.startsWith('#') ? cleanId : ('#' + cleanId);

    const prodName = p ? (p.name || fallbackName || '') : (fallbackName || '');
    if (nameEl) nameEl.value = prodName;

    // Phân loại danh mục
    const cat = p ? (p.category || p.cat || 'hohap') : 'hohap';
    if (catEl) catEl.value = cat;

    // Xác định chính xác hình thức và đơn giá từ sản phẩm (KHÔNG gán giá mặc định 200.000đ bậy bạ)
    let rPrice = (p && p.rentPrice != null) ? Number(p.rentPrice) : 0;
    let bPrice = (p && p.buyPrice != null) ? Number(p.buyPrice) : 0;
    let dPrice = (p && p.depositPrice != null) ? Number(p.depositPrice) : 0;

    if (rPrice === 0 && bPrice === 0 && fallbackPrice) {
        const rentMatch = String(fallbackPrice).match(/([\d\.]+)\s*(?:đ|VND|đ\/ngày|\/ ngày)/i);
        const buyMatch = String(fallbackPrice).match(/Mua:\s*([\d\.]+)/i);
        if (buyMatch) {
            bPrice = Number(buyMatch[1].replace(/\./g, '')) || 0;
            if (rentMatch) rPrice = Number(rentMatch[1].replace(/\./g, '')) || 0;
        } else if (String(fallbackPrice).includes('/ ngày') || String(fallbackPrice).includes('/ngày')) {
            if (rentMatch) rPrice = Number(rentMatch[1].replace(/\./g, '')) || 0;
        } else {
            const singleMatch = String(fallbackPrice).match(/([\d\.]+)/);
            if (singleMatch) bPrice = Number(singleMatch[1].replace(/\./g, '')) || 0;
        }
    }

    let actionType = 'dual';
    if (rPrice > 0 && bPrice > 0) {
        actionType = 'dual';
    } else if (rPrice > 0) {
        actionType = 'rent';
    } else if (bPrice > 0) {
        actionType = 'buy';
    } else if (fallbackType === 'Bán đứt' || cat === 'vattu' || cat === 'tpcn') {
        actionType = 'buy';
    } else if (fallbackType === 'Cho thuê') {
        actionType = 'rent';
    }
    if (actionEl) actionEl.value = actionType;

    if (rentEl) rentEl.value = rPrice;
    if (buyEl) buyEl.value = bPrice;
    if (depositEl) depositEl.value = dPrice > 0 ? dPrice : (rPrice > 0 ? rPrice * 10 : 0);

    const stock = p ? (p.stockQuantity != null ? p.stockQuantity : (p.stock != null ? p.stock : 10)) : (Number(String(fallbackStock).replace(/[^0-9]/g, '')) || 10);
    if (stockEl) stockEl.value = stock;

    // ẢNH SẢN PHẨM: Giữ nguyên ảnh cũ, tự động chuyển đổi nếu là Google link
    const existingImg = p ? (p.imageUrl || p.img || '') : (fallbackImg || '');
    const cleanImg = (typeof normalizeProductImageUrl === 'function') ? normalizeProductImageUrl(existingImg) : existingImg;
    const defaultImg = cleanImg || 'https://images.unsplash.com/photo-1584362917165-526a968579e8?auto=format&fit=crop&q=80&w=600';
    if (urlEl) {
        urlEl.value = cleanImg;
        urlEl.dataset.original = cleanImg;
    }
    if (prevEl) prevEl.src = defaultImg;
    if (fileInput) fileInput.value = '';

    if (descEl) descEl.value = p ? (p.description || '') : '';
    const detailEl = document.getElementById('editProdDetailContent');
    if (detailEl) detailEl.value = p ? (p.detailContent || '') : '';

    toggleEditProductPriceInputs(actionType);
    openModal('editProductModal');
}
window.openEditProductModal = openEditProductModal;

async function submitEditProduct(e) {
    if (e && typeof e.preventDefault === 'function') e.preventDefault();
    const id = document.getElementById('editProdId')?.value || '';
    const name = document.getElementById('editProdName')?.value || '';
    const category = document.getElementById('editProdCategory')?.value || 'hohap';
    const actionType = document.getElementById('editProdActionType')?.value || 'dual';
    const stock = Number(document.getElementById('editProdStock')?.value) || 0;
    let img = (document.getElementById('editProdImageUrl')?.value || '').trim();
    const originalImg = (document.getElementById('editProdImageUrl')?.dataset?.original || '').trim();
    const desc = document.getElementById('editProdDesc')?.value || '';
    const detailContent = document.getElementById('editProdDetailContent')?.value || '';

    let rentPrice = Number(document.getElementById('editProdRentPrice')?.value) || 0;
    let buyPrice = Number(document.getElementById('editProdBuyPrice')?.value) || 0;
    let depositPrice = Number(document.getElementById('editProdDepositPrice')?.value) || 0;

    if (actionType === 'buy') {
        rentPrice = 0;
        depositPrice = 0;
    } else if (actionType === 'rent') {
        buyPrice = 0;
    }

    // 1. Kiểm tra nếu có chọn file ảnh mới từ máy tính
    const fileInput = document.getElementById('editProdImageFile');
    let hasNewFile = false;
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
                    img = upData.imageUrl;
                    hasNewFile = true;
                }
            }
        } catch(upErr) {
            console.warn('Lỗi tải ảnh sửa sản phẩm lên uploads:', upErr);
        }
    }

    // 2. Không chọn file mới và không nhập link mới -> GIỮ NGUYÊN ẢNH CŨ
    if (!hasNewFile && !img) {
        img = originalImg;
    }

    // 3. Chuẩn hóa link (tự động nhận dạng link Google Drive / Google Search)
    if (img && typeof normalizeProductImageUrl === 'function') {
        img = normalizeProductImageUrl(img);
    }

    if (!img) {
        img = 'https://images.unsplash.com/photo-1584362917165-526a968579e8?auto=format&fit=crop&q=80&w=600';
    }

    const payload = {
        id: id,
        name: name,
        category: category,
        buyPrice: buyPrice,
        rentPrice: rentPrice,
        depositPrice: depositPrice,
        stockQuantity: stock,
        imageUrl: img,
        description: desc,
        detailContent: detailContent
    };

    try {
        const res = await fetch('/api/products', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        if (!res.ok) {
            const errData = await res.json().catch(() => ({}));
            throw new Error(errData.message || 'Không thể cập nhật sản phẩm');
        }
    } catch(err) {
        console.warn('Lỗi lưu SQL Server:', err);
        alert('Lỗi lưu dữ liệu: ' + err.message);
        return;
    }

    await syncStaffInventoryFromBackend();
    if (typeof syncProductsFromSql === 'function') {
        await syncProductsFromSql();
    }
    localStorage.setItem('bbcare_products_updated_event', String(Date.now()));
    closeModal('editProductModal');
    if (typeof showToast === 'function') {
        showToast('✓ Đã cập nhật sản phẩm #' + id + ' thành công! Không bắt buộc đổi ảnh.', 'success');
    }
}
window.submitEditProduct = submitEditProduct;


/* ==========================================================================
   2. QUẢN LÝ ĐƠN HÀNG MUA & THUÊ THIẾT BỊ (EQUIPMENT ORDERS / RENTALS)
   ========================================================================== */

const DEFAULT_STAFF_ORDERS = [
    {
        orderId: 'BUY-2397',
        rawId: 20,
        type: 'BUY',
        typeLabel: 'Mua mới',
        customerName: 'Nguyễn Văn An',
        phone: '0908 786 168',
        address: 'Lô 02-B2-05 Hoàng Trung Thông, Q. Liên Chiểu, TP. Đà Nẵng',
        title: 'Băng Dán Vô Trùng Urgo Waterproof Chống Nước',
        quantity: 1,
        totalPrice: 95000,
        deposit: '0đ',
        status: 'DELIVERING',
        startDate: '14/10/2026',
        endDate: 'Theo hợp đồng',
        rentDays: 7,
        earlyReturn: false,
        returnReason: '',
        returnStatus: 'NOT_RETURNED',
        expiryDate: 'Mua đứt vĩnh viễn'
    },
    {
        orderId: 'BUY-6609',
        rawId: 21,
        type: 'BUY',
        typeLabel: 'Mua mới',
        customerName: 'Nguyễn Văn An',
        phone: '0908 786 168',
        address: 'Lô 02-B2-05 Hoàng Trung Thông, Q. Liên Chiểu, TP. Đà Nẵng',
        title: 'Máy Đo SpO2 Cầm Tay uPM50',
        quantity: 1,
        totalPrice: 850000,
        deposit: '0đ',
        status: 'PENDING_APPROVAL',
        startDate: '14/10/2026',
        endDate: 'Theo hợp đồng',
        rentDays: 7,
        earlyReturn: false,
        returnReason: '',
        returnStatus: 'NOT_RETURNED',
        expiryDate: 'Mua đứt vĩnh viễn'
    },
    {
        orderId: 'BUY-1250',
        rawId: 22,
        type: 'BUY',
        typeLabel: 'Mua mới',
        customerName: 'Trần Thị Mai',
        phone: '0912 345 678',
        address: '128 Nguyễn Thị Minh Khai, Q. Hải Châu, TP. Đà Nẵng',
        title: 'Máy Hút Dịch Y Tế Yuwell',
        quantity: 1,
        totalPrice: 2200000,
        deposit: '0đ',
        status: 'PENDING_APPROVAL',
        startDate: '14/10/2026',
        endDate: 'Theo hợp đồng',
        rentDays: 7,
        earlyReturn: false,
        returnReason: '',
        returnStatus: 'NOT_RETURNED',
        expiryDate: 'Mua đứt vĩnh viễn'
    },
    {
        orderId: 'BUY-3771',
        rawId: 23,
        type: 'BUY',
        typeLabel: 'Mua mới',
        customerName: 'Lê Văn Hùng',
        phone: '0935 999 888',
        address: '45 Điện Biên Phủ, Q. Thanh Khê, TP. Đà Nẵng',
        title: 'Bơm Tiêm Điện Terumo TE-SS700',
        quantity: 1,
        totalPrice: 14000000,
        deposit: '0đ',
        status: 'RETURNED',
        startDate: '12/10/2026',
        endDate: 'Theo hợp đồng',
        rentDays: 7,
        earlyReturn: false,
        returnReason: '',
        returnStatus: 'NOT_RETURNED',
        expiryDate: 'Mua đứt vĩnh viễn'
    },
    {
        orderId: 'RNT-1378',
        rawId: 24,
        type: 'RENT',
        typeLabel: 'Thuê thiết bị',
        customerName: 'Nguyễn Văn An',
        phone: '0908 786 168',
        address: 'Lô 02-B2-05 Hoàng Trung Thông, Q. Liên Chiểu, TP. Đà Nẵng',
        title: 'Máy Thở Đa Năng Ventilator',
        quantity: 1,
        totalPrice: 5950000,
        deposit: '10.000.000đ',
        status: 'ACTIVE_RENT',
        startDate: '14/10/2026',
        endDate: '21/10/2026',
        rentDays: 7,
        earlyReturn: false,
        returnReason: '',
        returnStatus: 'NOT_RETURNED',
        expiryDate: 'Hạn: 21/10/2026'
    },
    {
        orderId: 'RNT-3734',
        rawId: 25,
        type: 'RENT',
        typeLabel: 'Thuê thiết bị',
        customerName: 'Hoàng Văn Bách',
        phone: '0905 111 222',
        address: '89 Hùng Vương, Q. Hải Châu, TP. Đà Nẵng',
        title: 'Bình OXI Y Tế 40L (Kèm Đồng Hồ & Dây Thở)',
        quantity: 1,
        totalPrice: 2800000,
        deposit: '4.000.000đ',
        status: 'ACTIVE_RENT',
        startDate: '14/10/2026',
        endDate: '21/10/2026',
        rentDays: 7,
        earlyReturn: false,
        returnReason: '',
        returnStatus: 'NOT_RETURNED',
        expiryDate: 'Hạn: 21/10/2026'
    },
    {
        orderId: 'RNT-1081',
        rawId: 26,
        type: 'RENT',
        typeLabel: 'Thuê thiết bị',
        customerName: 'Nguyễn Quốc Bảo',
        phone: '0935 472 678',
        address: 'Lô 02-B2-05 Hoàng Trung Thông, Q. Liên Chiểu, TP. Đà Nẵng',
        title: 'Bơm Tiêm Điện Terumo TE-SS700',
        quantity: 1,
        totalPrice: 2000000,
        deposit: '3.000.000đ',
        status: 'ACTIVE_RENT',
        startDate: '09/11/2026',
        endDate: '19/11/2026',
        rentDays: 10,
        extendedDays: 7,
        extensionFee: 1400000,
        extensionPaymentMethod: 'VIETQR',
        extensionPaymentStatus: 'PAID',
        dailyRate: 200000,
        earlyReturn: false,
        returnReason: '',
        returnStatus: 'NOT_RETURNED',
        expiryDate: 'Hạn: 19/11/2026'
    },
    {
        orderId: 'RNT-4604',
        rawId: 27,
        type: 'RENT',
        typeLabel: 'Thuê thiết bị',
        customerName: 'Trần Thị Thu Thảo',
        phone: '0914 555 777',
        address: '120 Hải Phòng, Q. Hải Châu, TP. Đà Nẵng',
        title: 'Máy Đo SpO2 Cầm Tay uPM50',
        quantity: 1,
        totalPrice: 350000,
        deposit: '1.000.000đ',
        status: 'ACTIVE_RENT',
        startDate: '08/11/2026',
        endDate: '14/11/2026',
        rentDays: 6,
        extendedDays: 3,
        extensionFee: 150000,
        extensionPaymentMethod: 'CASH',
        extensionPaymentStatus: 'UNPAID',
        dailyRate: 50000,
        earlyReturn: false,
        returnReason: '',
        returnStatus: 'NOT_RETURNED',
        expiryDate: 'Hạn: 14/11/2026'
    }
];

let _staffEquipmentOrdersMemory = null;

function getStoredEquipmentOrders() {
    try {
        const raw = localStorage.getItem('bbcare_staff_equipment_orders_v1') || localStorage.getItem('bbcare_equipment_orders_v4') || localStorage.getItem('bbcare_equipment_orders_v3');
        let parsed = null;
        if (raw) {
            const arr = JSON.parse(raw);
            if (Array.isArray(arr) && arr.length > 0) {
                parsed = arr.filter(x => {
                    if (!x) return false;
                    const code = String(x.orderId || '');
                    const title = String(x.title || '');
                    const img = String(x.img || '');
                    if (code.includes('7860') || code.includes('5688') || code.includes('2889') || code.includes('4363') || code.includes('2348') || code.includes('1081') || code.includes('6488')) return false;
                    if (title.startsWith('Nghiệm thu & thu hồi') || title.startsWith('Nghiệm thu')) return false;
                    if (img.includes('photo-1584017911766')) return false;
                    return true;
                });
            }
        }
        if (!parsed || parsed.length === 0) parsed = [...DEFAULT_STAFF_ORDERS];

        // Quét bổ sung đơn gia hạn từ bộ nhớ khách hàng (bbcare_equipment_orders_v4) để không bao giờ bị sót
        try {
            const uRaw = localStorage.getItem('bbcare_equipment_orders_v4');
            if (uRaw) {
                const uList = JSON.parse(uRaw);
                if (Array.isArray(uList)) {
                    uList.forEach(u => {
                        if (u.extendedDays && u.extendedDays > 0) {
                            const uCode = String(u.orderId || '').replace(/^[#\s]+/, '').toLowerCase();
                            let match = parsed.find(s => String(s.orderId || '').replace(/^[#\s]+/, '').toLowerCase() === uCode);
                            if (match) {
                                match.extendedDays = u.extendedDays;
                                match.extensionFee = u.extensionFee;
                                match.extensionPaymentMethod = u.extensionPaymentMethod;
                                match.extensionPaymentStatus = u.extensionPaymentStatus;
                                match.endDate = u.endDate;
                                match.rentDays = u.durationDays;
                                if (u.totalPrice) match.totalPrice = u.totalPrice;
                            } else {
                                parsed.unshift({
                                    orderId: String(u.orderId || '').replace(/^[#\s]+/, ''),
                                    rawId: u.rawId || u.id,
                                    type: 'RENT',
                                    typeLabel: 'Thuê thiết bị',
                                    customerName: u.customerName || 'Nguyễn Quốc Bảo',
                                    phone: u.phone || '0935 472 678',
                                    address: u.address || 'Lô 02-B2-05 Hoàng Trung Thông, Q. Liên Chiểu, TP. Đà Nẵng',
                                    title: u.title,
                                    quantity: 1,
                                    totalPrice: u.totalPrice || 0,
                                    deposit: u.deposit || '2.000.000đ',
                                    status: u.status || 'ACTIVE_RENT',
                                    startDate: u.startDate || '09/11/2026',
                                    endDate: u.endDate,
                                    rentDays: u.durationDays || 10,
                                    durationDays: u.durationDays || 10,
                                    extendedDays: u.extendedDays,
                                    extensionFee: u.extensionFee,
                                    extensionPaymentMethod: u.extensionPaymentMethod,
                                    extensionPaymentStatus: u.extensionPaymentStatus
                                });
                            }
                        }
                    });
                }
            }
        } catch(e) {}

        _staffEquipmentOrdersMemory = parsed;
        return parsed;
    } catch(e) {}

    if (Array.isArray(_staffEquipmentOrdersMemory) && _staffEquipmentOrdersMemory.length > 0) {
        return _staffEquipmentOrdersMemory;
    }
    return DEFAULT_STAFF_ORDERS;
}

function saveStoredEquipmentOrders(list) {
    const toSave = Array.isArray(list) ? list : [];
    _staffEquipmentOrdersMemory = toSave;
    try {
        localStorage.removeItem('bbcare_equipment_orders_v3');
        const jsonStr = JSON.stringify(toSave);
        localStorage.setItem('bbcare_staff_equipment_orders_v1', jsonStr);

        // Đồng bộ trạng thái đơn hàng sang bộ nhớ khách hàng mà KHÔNG làm mất title & img sản phẩm
        try {
            const uRaw = localStorage.getItem('bbcare_equipment_orders_v4');
            if (uRaw) {
                const uList = JSON.parse(uRaw);
                if (Array.isArray(uList) && uList.length > 0) {
                    toSave.forEach(s => {
                        const sCode = String(s.orderId || '').replace(/^[#\s]+/, '').toLowerCase();
                        const match = uList.find(u => String(u.orderId || '').replace(/^[#\s]+/, '').toLowerCase() === sCode || (s.rawId && u.rawId && String(u.rawId) === String(s.rawId)));
                        if (match) {
                            match.status = s.status || match.status;
                            match.statusText = s.statusText || match.statusText;
                            match.returnStatus = s.returnStatus || match.returnStatus;
                            match.earlyReturn = (s.earlyReturn !== undefined) ? s.earlyReturn : match.earlyReturn;
                            if (s.returnReason) match.returnReason = s.returnReason;
                        }
                    });
                    localStorage.setItem('bbcare_equipment_orders_v4', JSON.stringify(uList));
                } else {
                    localStorage.setItem('bbcare_equipment_orders_v4', jsonStr);
                }
            }
        } catch(eCust) {}
    } catch(e) {
        try {
            localStorage.setItem('bbcare_staff_equipment_orders_v1', JSON.stringify(toSave));
        } catch(_) {}
    }
}

// =========================================================
// QUẢN LÝ QUÁ HẠN THUÊ & PHÁT HIỆN HẠN HỢP ĐỒNG
// =========================================================
function isRentalOverdue(order) {
    if (!order || order.type !== 'RENT') return false;
    const st = (order.status || '').toUpperCase();
    if (st === 'RETURNED' || st === 'COMPLETED') return false;
    if (!order.endDate || order.endDate.includes('Theo hợp đồng')) return false;

    let endD = null;
    if (order.endDate.includes('/')) {
        const parts = order.endDate.split('/');
        if (parts.length === 3) {
            endD = new Date(Number(parts[2]), Number(parts[1]) - 1, Number(parts[0]), 23, 59, 59);
        }
    } else {
        endD = new Date(order.endDate);
    }
    if (!endD || isNaN(endD.getTime())) return false;
    return endD.getTime() < Date.now();
}
window.isRentalOverdue = isRentalOverdue;

function getOverdueDays(order) {
    if (!isRentalOverdue(order)) return 0;
    let endD = null;
    if (order.endDate.includes('/')) {
        const parts = order.endDate.split('/');
        if (parts.length === 3) {
            endD = new Date(Number(parts[2]), Number(parts[1]) - 1, Number(parts[0]), 23, 59, 59);
        }
    } else {
        endD = new Date(order.endDate);
    }
    const diffMs = Date.now() - endD.getTime();
    return Math.max(1, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
}
window.getOverdueDays = getOverdueDays;

function updateStaffOverdueRentalBadge() {
    const list = getStoredEquipmentOrders();
    const overdueCount = list.filter(o => o.type === 'RENT' && isRentalOverdue(o)).length;
    const badgeEl = document.getElementById('staffOverdueRentalBadge');
    if (badgeEl) {
        if (overdueCount > 0) {
            badgeEl.textContent = overdueCount;
            badgeEl.style.display = 'inline-block';
        } else {
            badgeEl.style.display = 'none';
        }
    }
}
window.updateStaffOverdueRentalBadge = updateStaffOverdueRentalBadge;

// Bộ lọc & tìm kiếm riêng cho TAB THUÊ và TAB MUA
let staffRentalFilterStatus = 'all';
let staffRentalSearchTerm = '';
let staffPurchaseFilterStatus = 'all';
let staffPurchaseSearchTerm = '';
let staffReturnSearchTerm = '';

function filterStaffRentalTab(status, btn) {
    staffRentalFilterStatus = status;
    const pane = document.getElementById('tab-rental-orders');
    if (pane) {
        pane.querySelectorAll('.staff-pill-btn').forEach(b => b.classList.remove('active'));
    }
    if (btn) btn.classList.add('active');
    renderStaffRentalOrdersTable();
}
window.filterStaffRentalTab = filterStaffRentalTab;

function handleStaffRentalSearch(val) {
    staffRentalSearchTerm = (val || '').toLowerCase().trim();
    renderStaffRentalOrdersTable();
}
window.handleStaffRentalSearch = handleStaffRentalSearch;

function filterStaffPurchaseTab(status, btn) {
    staffPurchaseFilterStatus = status;
    const pane = document.getElementById('tab-purchase-orders');
    if (pane) {
        pane.querySelectorAll('.staff-pill-btn').forEach(b => b.classList.remove('active'));
    }
    if (btn) btn.classList.add('active');
    renderStaffPurchaseOrdersTable();
}
window.filterStaffPurchaseTab = filterStaffPurchaseTab;

function handleStaffPurchaseSearch(val) {
    staffPurchaseSearchTerm = (val || '').toLowerCase().trim();
    renderStaffPurchaseOrdersTable();
}
window.handleStaffPurchaseSearch = handleStaffPurchaseSearch;

function handleStaffReturnSearch(val) {
    staffReturnSearchTerm = (val || '').toLowerCase().trim();
    renderStaffEquipmentReturnTable();
}
window.handleStaffReturnSearch = handleStaffReturnSearch;

function escapeSingleQuote(str) {
    return String(str || '').replace(/'/g, "\\'");
}

// =========================================================
// =========================================================
// RENDER TAB 1: QUẢN LÝ THUÊ THIẾT BỊ (RENTALS)
// =========================================================
function renderStaffRentalOrdersTable(customList) {
    const tbody = document.getElementById('staffRentalOrdersTableBody');
    updateStaffOverdueRentalBadge();
    if (!tbody) return;

    let allOrders = (customList && Array.isArray(customList)) ? customList : getStoredEquipmentOrders();
    let allRentals = allOrders.filter(o => o.type === 'RENT');

    // Cập nhật số đếm trên các nút lọc (Filter Pills)
    const setCnt = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
    setCnt('cnt-rent-all', allRentals.length);
    setCnt('cnt-rent-pending', allRentals.filter(o => ['PENDING', 'PENDING_APPROVAL'].includes((o.status || '').toUpperCase())).length);
    setCnt('cnt-rent-delivering', allRentals.filter(o => (o.status || '').toUpperCase() === 'DELIVERING').length);
    setCnt('cnt-rent-active', allRentals.filter(o => ['ACTIVE_RENT', 'ACTIVE_RENTING'].includes((o.status || '').toUpperCase()) && !isRentalOverdue(o)).length);
    setCnt('cnt-rent-extended', allRentals.filter(o => isRentalExtended(o)).length);
    setCnt('cnt-rent-overdue', allRentals.filter(o => isRentalOverdue(o)).length);
    setCnt('cnt-rent-waiting', allRentals.filter(o => (o.status || '').toUpperCase() === 'WAITING_RETURN' || o.earlyReturn === true).length);
    setCnt('cnt-rent-returned', allRentals.filter(o => ['RETURNED', 'COMPLETED'].includes((o.status || '').toUpperCase())).length);

    let list = [...allRentals];

    if (staffRentalFilterStatus !== 'all') {
        list = list.filter(order => {
            const st = (order.status || '').toUpperCase();
            if (staffRentalFilterStatus === 'OVERDUE') {
                return isRentalOverdue(order);
            }
            if (staffRentalFilterStatus === 'EXTENDED') {
                return isRentalExtended(order);
            }
            if (staffRentalFilterStatus === 'PENDING') {
                return st === 'PENDING' || st === 'PENDING_APPROVAL';
            }
            if (staffRentalFilterStatus === 'DELIVERING') {
                return st === 'DELIVERING';
            }
            if (staffRentalFilterStatus === 'ACTIVE_RENT') {
                return (st === 'ACTIVE_RENT' || st === 'ACTIVE_RENTING') && !isRentalOverdue(order);
            }
            if (staffRentalFilterStatus === 'WAITING_RETURN') {
                return st === 'WAITING_RETURN' || order.earlyReturn === true;
            }
            if (staffRentalFilterStatus === 'RETURNED') {
                return st === 'RETURNED' || st === 'COMPLETED';
            }
            return st === staffRentalFilterStatus;
        });
    }

    if (staffRentalSearchTerm) {
        list = list.filter(order => {
            const text = `${order.orderId} ${order.customerName} ${order.phone} ${order.title} ${order.address}`.toLowerCase();
            return text.includes(staffRentalSearchTerm);
        });
    }

    if (list.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;padding:32px;color:#64748b;font-weight:600;"><i class="fa-solid fa-inbox" style="font-size:26px;display:block;margin-bottom:8px;color:#94a3b8;"></i>Không có hợp đồng thuê thiết bị nào phù hợp.</td></tr>';
        tbody.removeAttribute('data-rendered-hash');
        return;
    }

    const newHtml = list.map(order => {
        const cleanOrderId = String(order.orderId || '').replace(/^[#\s]+/, '');
        const custName = order.customerName || order.name || 'Khách hàng';
        const phone = order.phone || '';
        const addr = order.address || order.addr || 'Đà Nẵng';
        const qty = order.quantity || 1;
        const rentDays = order.rentDays || 7;
        const total = typeof order.totalPrice === 'number' 
            ? order.totalPrice.toLocaleString('vi-VN') + 'đ' 
            : (order.totalPrice || '1.400.000đ');
        const depositVal = order.deposit || '2.000.000đ';
        const overdue = isRentalOverdue(order);
        const overdueDays = overdue ? getOverdueDays(order) : 0;

        // Làm sạch tên thiết bị (bỏ chữ "(Thuê thiết bị)" lặp lại)
        const cleanTitle = String(order.title || 'Thiết bị y tế BBCare')
            .replace(/\[.*?\]/gs, '')
            .replace(/\(Thuê thiết bị\)/gi, '')
            .trim();

        let statusBadge = '';
        let primaryAction = '';
        let rowAccentClass = 'row-accent-info';
        const rawStatus = (order.status || '').toUpperCase();

        if (rawStatus === 'PENDING_APPROVAL' || rawStatus === 'PENDING') {
            rowAccentClass = 'row-accent-warning';
            statusBadge = '<span style="background:#fef3c7;color:#b45309;border:1px solid #fde68a;padding:4px 10px;border-radius:999px;font-size:11.5px;font-weight:800;display:inline-flex;align-items:center;gap:5px;"><i class="fa-solid fa-clock"></i> Chờ duyệt</span>';
            primaryAction = `<button type="button" class="btn-action-sm btn-primary-sm" onclick="approveEquipmentOrder('${order.orderId}', '${order.rawId || order.dbId || ''}', this)" style="white-space:nowrap;padding:6px 11px;font-weight:700;border-radius:8px;background:linear-gradient(135deg,#0284c7,#0369a1);border:none;"><i class="fa-solid fa-box-open"></i> Duyệt kho</button>`;
        } else if (rawStatus === 'DELIVERING') {
            rowAccentClass = 'row-accent-info';
            statusBadge = '<span style="background:#e0f2fe;color:#0369a1;border:1px solid #bae6fd;padding:4px 10px;border-radius:999px;font-size:11.5px;font-weight:800;display:inline-flex;align-items:center;gap:5px;"><i class="fa-solid fa-truck-fast"></i> Đang giao</span>';
            primaryAction = `<button type="button" class="btn-action-sm btn-outline-sm" onclick="confirmDeliveredEquipment('${order.orderId}', '${order.rawId || order.dbId || ''}', this)" style="white-space:nowrap;padding:6px 11px;font-weight:700;border-radius:8px;color:#0284c7;border-color:#7dd3fc;background:#f0f9ff;"><i class="fa-solid fa-check"></i> Đã giao</button>`;
        } else if (rawStatus === 'WAITING_RETURN' || order.earlyReturn === true || order.returnStatus === 'WAITING_STAFF') {
            rowAccentClass = 'row-accent-danger';
            statusBadge = '<span style="background:#fee2e2;color:#dc2626;border:1px solid #fca5a5;padding:4px 10px;border-radius:999px;font-size:11.5px;font-weight:800;display:inline-flex;align-items:center;gap:5px;"><i class="fa-solid fa-triangle-exclamation"></i> Khách báo thu hồi</span>';
            primaryAction = `<button type="button" class="btn-action-sm" onclick="goToStaffReturnTab('${order.orderId}')" style="white-space:nowrap;padding:6px 11px;font-weight:700;border-radius:8px;color:#dc2626;border:1px solid #fca5a5;background:#fee2e2;cursor:pointer;display:inline-flex;align-items:center;gap:4px;" title="Chuyển sang Quản lý thu hồi & đổi trả để nghiệm thu & hoàn tiền"><i class="fa-solid fa-rotate-left"></i> Xử lý thu hồi 👉</button>`;
        } else if (rawStatus === 'ACTIVE_RENT' || rawStatus === 'ACTIVE_RENTING') {
            if (overdue) {
                rowAccentClass = 'row-accent-danger';
                statusBadge = `<span style="background:#fee2e2;color:#dc2626;border:1px solid #fca5a5;padding:4px 10px;border-radius:999px;font-size:11.5px;font-weight:800;display:inline-flex;align-items:center;gap:5px;"><i class="fa-solid fa-triangle-exclamation"></i> Quá hạn ${overdueDays}n</span>`;
            } else {
                rowAccentClass = 'row-accent-info';
                statusBadge = '<span style="background:#ccfbf1;color:#0f766e;border:1px solid #99f6e4;padding:4px 10px;border-radius:999px;font-size:11.5px;font-weight:800;display:inline-flex;align-items:center;gap:5px;"><i class="fa-solid fa-rotate"></i> Đang thuê</span>';
            }
            primaryAction = `<button type="button" class="btn-action-sm btn-outline-sm" onclick="confirmCollectedEquipment('${order.orderId}', '${order.rawId || order.dbId || ''}', this)" style="white-space:nowrap;padding:6px 11px;font-weight:700;border-radius:8px;color:#ea580c;border-color:#fdba74;background:#fff7ed;" title="Bấm xác nhận khi đã thu hồi thiết bị về kho"><i class="fa-solid fa-box-archive"></i> Nghiệm thu & hoàn cọc</button>`;
        } else if (rawStatus === 'RETURNED' || rawStatus === 'COMPLETED') {
            rowAccentClass = 'row-accent-success';
            statusBadge = '<span style="background:#dcfce7;color:#15803d;border:1px solid #86efac;padding:4px 10px;border-radius:999px;font-size:11.5px;font-weight:800;display:inline-flex;align-items:center;gap:5px;"><i class="fa-solid fa-circle-check"></i> Hoàn tất</span>';
            primaryAction = '<span style="font-size:12px;color:#16a34a;font-weight:700;padding:4px 8px;background:#f0fdf4;border-radius:6px;"><i class="fa-solid fa-check-double"></i> Đã hoàn cọc</span>';
        } else {
            rowAccentClass = 'row-accent-success';
            statusBadge = '<span class="badge-status badge-completed">Đã xong</span>';
        }

        const notifBtn = `<button type="button" class="btn-bell-compact" onclick="openStaffSendNotificationModal('${order.orderId}')" title="Gửi thông báo nhắc nhở đến khách hàng"><i class="fa-solid fa-bell"></i></button>`;

        return `
            <tr id="rental-row-${order.orderId}" class="${rowAccentClass}">
                <td>
                    <div style="font-weight:800;color:#0f172a;font-size:13.5px;line-height:1.3;margin-bottom:2px;">${custName}</div>
                    <div style="margin-bottom:3px;">
                        ${phone ? `<span style="font-size:11.5px;color:#0284c7;font-weight:800;white-space:nowrap;display:inline-flex;align-items:center;gap:3px;background:#f0f9ff;padding:1px 6px;border-radius:4px;border:1px solid #bae6fd;"><i class="fa-solid fa-phone" style="font-size:9.5px;"></i> ${phone}</span>` : ''}
                    </div>
                    <div style="display:flex;align-items:center;gap:6px;margin-bottom:3px;">
                        <span style="background:#e0f2fe;color:#0369a1;font-size:10.5px;font-weight:800;padding:1px 6px;border-radius:4px;letter-spacing:0.3px;">#${cleanOrderId}</span>
                        <span style="font-size:11px;color:#64748b;">Hợp đồng thuê</span>
                    </div>
                    <div onclick="toggleExpandAddress(this)" style="font-size:11.5px;color:#64748b;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:240px;cursor:pointer;line-height:1.4;" title="Bấm để xem đầy đủ địa chỉ">
                        <i class="fa-solid fa-location-dot" style="color:#ef4444;font-size:10px;margin-right:2px;"></i>${addr}
                    </div>
                </td>
                <td>
                    <strong style="color:#0f172a;font-size:13px;line-height:1.35;display:block;margin-bottom:5px;">${cleanTitle}</strong>
                    <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                        <span style="background:#f0fdf4;color:#15803d;border:1px solid #bbf7d0;font-size:11px;font-weight:700;padding:1.5px 7px;border-radius:5px;"><i class="fa-solid fa-layer-group" style="font-size:10px;"></i> SL: ${qty} máy</span>
                        <span style="background:#f1f5f9;color:#475569;font-size:11px;font-weight:700;padding:1.5px 7px;border-radius:5px;"><i class="fa-regular fa-clock" style="font-size:10px;"></i> Gói ${rentDays} ngày</span>
                        ${isRentalExtended(order) ? `
                            <span style="background:#e0f2fe;color:#0369a1;border:1px solid #bae6fd;font-size:11px;font-weight:750;padding:1.5px 7px;border-radius:5px;display:inline-flex;align-items:center;gap:3px;" title="Cước gia hạn: ${(order.extensionFee || 0).toLocaleString('vi-VN')}đ">
                                <i class="fa-solid fa-calendar-plus" style="font-size:10px;"></i> +Gia hạn ${order.extendedDays || 7}n (${(order.extensionPaymentMethod === 'CASH') ? 'Tiền mặt' : 'CK'})
                            </span>
                        ` : ''}
                        ${order.rating ? `
                            <span style="background:#fef9c3;color:#854d0e;border:1px solid #fde047;font-size:11px;font-weight:800;padding:1.5px 7px;border-radius:5px;" title="${order.reviewText || ''}">
                                <i class="fa-solid fa-star" style="color:#eab308;font-size:10px;"></i> ${order.rating}/5 ⭐ ${order.reviewText ? `"${escapeHtml(order.reviewText.slice(0, 16))}..."` : ''}
                            </span>
                        ` : ''}
                    </div>
                </td>
                <td>
                    <div style="display:flex;align-items:baseline;gap:6px;">
                        <span style="font-size:11px;color:#64748b;font-weight:600;">Phí:</span>
                        <strong style="color:#059669;font-size:13.5px;font-weight:800;">${total}</strong>
                    </div>
                    ${order.endDate ? `<div style="font-size:11.5px;color:${overdue ? '#dc2626' : '#475569'};font-weight:${overdue ? '800' : '600'};margin-top:2px;"><i class="fa-regular fa-calendar-check"></i> Hạn: ${order.endDate}</div>` : ''}
                    <div style="margin-top:3px;">
                        ${(() => {
                            const isPaid = (order.paymentStatus === 'PAID');
                            const pMethod = String(order.paymentMethod || '').toUpperCase();
                            const isCash = (pMethod === 'CASH' || pMethod === 'COD');
                            if (isPaid) {
                                return `
                                    <div style="display:inline-flex;align-items:center;gap:3px;">
                                        <span style="background:#dcfce7;color:#15803d;border:1px solid #86efac;font-size:10.5px;font-weight:800;padding:2px 6px;border-radius:5px;display:inline-flex;align-items:center;gap:3px;cursor:pointer;" onclick="openStaffPaymentMethodChooser(event, '${order.orderId}', '${order.rawId || order.dbId || ''}')" title="Bấm để đổi: CK, Tiền mặt hoặc Chưa TT">
                                            <i class="fa-solid ${isCash ? 'fa-money-bill-wave' : 'fa-circle-check'}" style="color:#16a34a;"></i> ${isCash ? 'Đã TT (Tiền mặt)' : 'Đã TT (CK)'}
                                        </span>
                                        <button type="button" onclick="openStaffPaymentMethodChooser(event, '${order.orderId}', '${order.rawId || order.dbId || ''}')" title="Đổi phương thức thanh toán" style="background:#f1f5f9;border:1px solid #cbd5e1;color:#64748b;font-size:9.5px;font-weight:700;border-radius:4px;padding:1px 5px;cursor:pointer;"><i class="fa-solid fa-rotate-left"></i></button>
                                    </div>
                                `;
                            } else {
                                return `
                                    <div style="display:inline-flex;align-items:center;gap:3px;">
                                        <span style="background:#fff7ed;color:#c2410c;border:1px solid #fed7aa;font-size:10.5px;font-weight:800;padding:2px 6px;border-radius:5px;display:inline-flex;align-items:center;gap:3px;"><i class="fa-solid fa-clock" style="color:#ea580c;"></i> Chưa TT</span>
                                        <button type="button" onclick="openStaffPaymentMethodChooser(event, '${order.orderId}', '${order.rawId || order.dbId || ''}')" title="Chọn thu Chuyển khoản hoặc Tiền mặt" style="background:linear-gradient(135deg,#16a34a,#15803d);color:#fff;border:none;border-radius:5px;padding:2px 6px;font-size:10px;font-weight:750;cursor:pointer;display:inline-flex;align-items:center;gap:2px;"><i class="fa-solid fa-check"></i> Thu tiền</button>
                                    </div>
                                `;
                            }
                        })()}
                    </div>
                </td>
                <td style="text-align: center;">${statusBadge}</td>
                <td style="text-align: right; white-space:nowrap;">
                    ${notifBtn}${primaryAction}
                </td>
            </tr>
        `;
    }).join('');

    // Chỉ cập nhật DOM nếu nội dung HTML thực sự có thay đổi (tránh rung lắc giật trang)
    if (tbody.getAttribute('data-rendered-hash') !== newHtml) {
        tbody.innerHTML = newHtml;
        tbody.setAttribute('data-rendered-hash', newHtml);
    }
}
window.renderStaffRentalOrdersTable = renderStaffRentalOrdersTable;

// =========================================================
// RENDER TAB 2: QUẢN LÝ ĐƠN MUA THIẾT BỊ & THUỐC (PURCHASES)
// =========================================================
function renderStaffPurchaseOrdersTable(customList) {
    const tbody = document.getElementById('staffPurchaseOrdersTableBody');
    if (!tbody) return;

    let allOrders = (customList && Array.isArray(customList)) ? customList : getStoredEquipmentOrders();
    let allBuys = allOrders.filter(o => o.type === 'BUY');

    // Cập nhật số đếm trên các nút lọc (Filter Pills)
    const setCnt = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
    setCnt('cnt-buy-all', allBuys.length);
    setCnt('cnt-buy-pending', allBuys.filter(o => ['PENDING', 'PENDING_APPROVAL'].includes((o.status || '').toUpperCase())).length);
    setCnt('cnt-buy-delivering', allBuys.filter(o => (o.status || '').toUpperCase() === 'DELIVERING').length);
    setCnt('cnt-buy-delivered', allBuys.filter(o => ['DELIVERED', 'RETURNED', 'COMPLETED'].includes((o.status || '').toUpperCase())).length);

    let list = [...allBuys];

    if (staffPurchaseFilterStatus !== 'all') {
        list = list.filter(order => {
            const st = (order.status || '').toUpperCase();
            if (staffPurchaseFilterStatus === 'PENDING') {
                return st === 'PENDING' || st === 'PENDING_APPROVAL';
            }
            if (staffPurchaseFilterStatus === 'DELIVERING') {
                return st === 'DELIVERING';
            }
            if (staffPurchaseFilterStatus === 'DELIVERED') {
                return st === 'DELIVERED' || st === 'RETURNED' || st === 'COMPLETED';
            }
            return st === staffPurchaseFilterStatus;
        });
    }

    if (staffPurchaseSearchTerm) {
        list = list.filter(order => {
            const text = `${order.orderId} ${order.customerName} ${order.phone} ${order.title} ${order.address}`.toLowerCase();
            return text.includes(staffPurchaseSearchTerm);
        });
    }

    if (list.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;padding:32px;color:#64748b;font-weight:600;"><i class="fa-solid fa-inbox" style="font-size:26px;display:block;margin-bottom:8px;color:#94a3b8;"></i>Không có đơn mua thiết bị hoặc thuốc nào phù hợp.</td></tr>';
        tbody.removeAttribute('data-rendered-hash');
        return;
    }

    const newHtml = list.map(order => {
        const cleanOrderId = String(order.orderId || '').replace(/^[#\s]+/, '');
        const custName = order.customerName || order.name || 'Khách hàng';
        const phone = order.phone || '';
        const addr = order.address || order.addr || 'Đà Nẵng';
        const qty = order.quantity || 1;
        const total = typeof order.totalPrice === 'number' 
            ? order.totalPrice.toLocaleString('vi-VN') + 'đ' 
            : (order.totalPrice || '200.000đ');

        const cleanTitle = String(order.title || 'Sản phẩm y tế BBCare')
            .replace(/\[.*?\]/gs, '')
            .trim();

        let statusBadge = '';
        let primaryAction = '';
        let rowAccentClass = 'row-accent-info';
        const rawStatus = (order.status || '').toUpperCase();

        if (rawStatus === 'PENDING_APPROVAL' || rawStatus === 'PENDING') {
            rowAccentClass = 'row-accent-warning';
            statusBadge = '<span style="background:#fef3c7;color:#b45309;border:1px solid #fde68a;padding:4px 10px;border-radius:999px;font-size:11.5px;font-weight:800;display:inline-flex;align-items:center;gap:5px;"><i class="fa-solid fa-clock"></i> Chờ duyệt</span>';
            primaryAction = `<button type="button" class="btn-action-sm btn-primary-sm" onclick="approveEquipmentOrder('${order.orderId}', '${order.rawId || order.dbId || ''}', this)" style="white-space:nowrap;padding:6px 11px;font-weight:700;border-radius:8px;background:linear-gradient(135deg,#0284c7,#0369a1);border:none;"><i class="fa-solid fa-box-open"></i> Duyệt kho</button>`;
        } else if (rawStatus === 'DELIVERING') {
            rowAccentClass = 'row-accent-info';
            statusBadge = '<span style="background:#e0f2fe;color:#0369a1;border:1px solid #bae6fd;padding:4px 10px;border-radius:999px;font-size:11.5px;font-weight:800;display:inline-flex;align-items:center;gap:5px;"><i class="fa-solid fa-truck-fast"></i> Đang giao</span>';
            primaryAction = `<button type="button" class="btn-action-sm btn-outline-sm" onclick="confirmDeliveredEquipment('${order.orderId}', '${order.rawId || order.dbId || ''}', this)" style="white-space:nowrap;padding:6px 11px;font-weight:700;border-radius:8px;color:#0284c7;border-color:#7dd3fc;background:#f0f9ff;"><i class="fa-solid fa-check"></i> Đã giao</button>`;
        } else if (order.returnStatus === 'WAITING_STAFF' || order.earlyReturn === true || rawStatus === 'WAITING_RETURN') {
            rowAccentClass = 'row-accent-danger';
            statusBadge = '<span style="background:#fee2e2;color:#dc2626;border:1px solid #fca5a5;padding:4px 10px;border-radius:999px;font-size:11.5px;font-weight:800;display:inline-flex;align-items:center;gap:5px;"><i class="fa-solid fa-triangle-exclamation"></i> Khách báo đổi trả</span>';
            primaryAction = `<button type="button" class="btn-action-sm" onclick="goToStaffReturnTab('${order.orderId}')" style="white-space:nowrap;padding:6px 11px;font-weight:700;border-radius:8px;color:#dc2626;border:1px solid #fca5a5;background:#fee2e2;cursor:pointer;display:inline-flex;align-items:center;gap:4px;" title="Chuyển sang Quản lý thu hồi & đổi trả để xử lý"><i class="fa-solid fa-rotate-left"></i> Xử lý đổi trả 👉</button>`;
        } else if (order.returnStatus === 'RETURNED' || rawStatus === 'RETURNED') {
            rowAccentClass = 'row-accent-success';
            statusBadge = '<span style="background:#f1f5f9;color:#475569;border:1px solid #cbd5e1;padding:4px 10px;border-radius:999px;font-size:11.5px;font-weight:800;display:inline-flex;align-items:center;gap:5px;"><i class="fa-solid fa-circle-check"></i> Đã trả hàng</span>';
            primaryAction = '<span style="font-size:12px;color:#16a34a;font-weight:700;padding:4px 8px;background:#f0fdf4;border-radius:6px;"><i class="fa-solid fa-check-double"></i> Hoàn tất</span>';
        } else {
            rowAccentClass = 'row-accent-success';
            statusBadge = '<span style="background:#dcfce7;color:#15803d;border:1px solid #86efac;padding:4px 10px;border-radius:999px;font-size:11.5px;font-weight:800;display:inline-flex;align-items:center;gap:5px;"><i class="fa-solid fa-circle-check"></i> Đã giao</span>';
            primaryAction = '<span style="font-size:12px;color:#16a34a;font-weight:700;padding:4px 8px;background:#f0fdf4;border-radius:6px;"><i class="fa-solid fa-check-double"></i> Hoàn tất</span>';
        }

        const notifBtn = `<button type="button" class="btn-bell-compact" onclick="openStaffSendNotificationModal('${order.orderId}')" title="Gửi thông báo tiến độ đến khách hàng"><i class="fa-solid fa-bell"></i></button>`;

        return `
            <tr id="purchase-row-${order.orderId}" class="${rowAccentClass}">
                <td>
                    <div style="font-weight:800;color:#0f172a;font-size:13.5px;line-height:1.3;margin-bottom:2px;">${custName}</div>
                    <div style="margin-bottom:3px;">
                        ${phone ? `<span style="font-size:11.5px;color:#059669;font-weight:800;white-space:nowrap;display:inline-flex;align-items:center;gap:3px;background:#ecfdf5;padding:1px 6px;border-radius:4px;border:1px solid #a7f3d0;"><i class="fa-solid fa-phone" style="font-size:9.5px;"></i> ${phone}</span>` : ''}
                    </div>
                    <div style="display:flex;align-items:center;gap:6px;margin-bottom:3px;">
                        <span style="background:#ecfdf5;color:#047857;border:1px solid #a7f3d0;font-size:10.5px;font-weight:800;padding:1px 6px;border-radius:4px;letter-spacing:0.3px;">#${cleanOrderId}</span>
                        <span style="font-size:11px;color:#64748b;">Đơn mua</span>
                    </div>
                    <div onclick="toggleExpandAddress(this)" style="font-size:11.5px;color:#64748b;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:240px;cursor:pointer;line-height:1.4;" title="Bấm để xem đầy đủ địa chỉ">
                        <i class="fa-solid fa-location-dot" style="color:#ef4444;font-size:10px;margin-right:2px;"></i>${addr}
                    </div>
                </td>
                <td>
                    <strong style="color:#0f172a;font-size:13px;line-height:1.35;display:block;margin-bottom:4px;">${cleanTitle}</strong>
                    <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                        <span style="background:#f0fdf4;color:#15803d;border:1px solid #bbf7d0;font-size:11px;font-weight:700;padding:1.5px 7px;border-radius:5px;display:inline-flex;align-items:center;gap:3px;">
                            <i class="fa-solid fa-boxes-stacked" style="font-size:10px;"></i> SL: ${qty}
                        </span>
                        ${order.rating ? `
                            <span style="background:#fef9c3;color:#854d0e;border:1px solid #fde047;font-size:11px;font-weight:800;padding:1.5px 7px;border-radius:5px;" title="${order.reviewText || ''}">
                                <i class="fa-solid fa-star" style="color:#eab308;font-size:10px;"></i> ${order.rating}/5 ⭐
                            </span>
                        ` : ''}
                    </div>
                </td>
                <td>
                    <strong style="color:#059669;font-size:14px;font-weight:800;display:block;margin-bottom:3px;">${total}</strong>
                    <div>
                        ${(() => {
                            const isPaid = (order.paymentStatus === 'PAID');
                            const pMethod = String(order.paymentMethod || '').toUpperCase();
                            const isCash = (pMethod === 'CASH' || pMethod === 'COD');
                            if (isPaid) {
                                return `
                                    <div style="display:inline-flex;align-items:center;gap:3px;">
                                        <span style="background:#dcfce7;color:#15803d;border:1px solid #86efac;font-size:10.5px;font-weight:800;padding:2px 6px;border-radius:5px;display:inline-flex;align-items:center;gap:3px;cursor:pointer;" onclick="openStaffPaymentMethodChooser(event, '${order.orderId}', '${order.rawId || order.dbId || ''}')" title="Bấm để đổi: CK, Tiền mặt hoặc Chưa TT">
                                            <i class="fa-solid ${isCash ? 'fa-money-bill-wave' : 'fa-circle-check'}" style="color:#16a34a;"></i> ${isCash ? 'Đã TT (Tiền mặt)' : 'Đã TT (CK)'}
                                        </span>
                                        <button type="button" onclick="openStaffPaymentMethodChooser(event, '${order.orderId}', '${order.rawId || order.dbId || ''}')" title="Đổi phương thức thanh toán" style="background:#f1f5f9;border:1px solid #cbd5e1;color:#64748b;font-size:9.5px;font-weight:700;border-radius:4px;padding:1px 5px;cursor:pointer;"><i class="fa-solid fa-rotate-left"></i></button>
                                    </div>
                                `;
                            } else {
                                return `
                                    <div style="display:inline-flex;align-items:center;gap:3px;">
                                        <span style="background:#fff7ed;color:#c2410c;border:1px solid #fed7aa;font-size:10.5px;font-weight:800;padding:2px 6px;border-radius:5px;display:inline-flex;align-items:center;gap:3px;"><i class="fa-solid fa-clock" style="color:#ea580c;"></i> Chưa TT</span>
                                        <button type="button" onclick="openStaffPaymentMethodChooser(event, '${order.orderId}', '${order.rawId || order.dbId || ''}')" title="Chọn thu Chuyển khoản hoặc Tiền mặt" style="background:linear-gradient(135deg,#16a34a,#15803d);color:#fff;border:none;border-radius:5px;padding:2px 6px;font-size:10px;font-weight:750;cursor:pointer;display:inline-flex;align-items:center;gap:2px;"><i class="fa-solid fa-check"></i> Thu tiền</button>
                                    </div>
                                `;
                            }
                        })()}
                    </div>
                </td>
                <td style="text-align: center;">${statusBadge}</td>
                <td style="text-align: right; white-space:nowrap;">
                    ${notifBtn}${primaryAction}
                </td>
            </tr>
        `;
    }).join('');

    // Chỉ cập nhật DOM nếu nội dung HTML thực sự có thay đổi (tránh rung lắc giật trang)
    if (tbody.getAttribute('data-rendered-hash') !== newHtml) {
        tbody.innerHTML = newHtml;
        tbody.setAttribute('data-rendered-hash', newHtml);
    }
}
window.renderStaffPurchaseOrdersTable = renderStaffPurchaseOrdersTable;

// Backward-compatible wrapper
function renderStaffEquipmentOrdersTable(customList) {
    renderStaffRentalOrdersTable(customList);
    renderStaffPurchaseOrdersTable(customList);
    if (typeof renderStaffRentalExtensionsTable === 'function') renderStaffRentalExtensionsTable();
}
window.renderStaffEquipmentOrdersTable = renderStaffEquipmentOrdersTable;


function closeAllPaymentChoosers() {
    const existing = document.getElementById('staffPaymentChooserPopover');
    if (existing) existing.remove();
}
window.closeAllPaymentChoosers = closeAllPaymentChoosers;

function openStaffPaymentMethodChooser(event, orderId, rawId) {
    if (event) {
        if (typeof event.stopPropagation === 'function') event.stopPropagation();
        if (typeof event.preventDefault === 'function') event.preventDefault();
    }
    closeAllPaymentChoosers();

    const btn = event ? event.currentTarget : null;
    const rect = btn ? btn.getBoundingClientRect() : { bottom: 200, left: 300 };

    const pop = document.createElement('div');
    pop.id = 'staffPaymentChooserPopover';
    pop.style.position = 'fixed';
    pop.style.top = Math.min(window.innerHeight - 150, rect.bottom + 4) + 'px';
    pop.style.left = Math.max(12, Math.min(window.innerWidth - 190, rect.left - 40)) + 'px';
    pop.style.zIndex = '9999999';
    pop.style.background = '#ffffff';
    pop.style.border = '1px solid #cbd5e1';
    pop.style.borderRadius = '10px';
    pop.style.boxShadow = '0 10px 25px -3px rgba(0,0,0,0.2), 0 4px 6px -4px rgba(0,0,0,0.1)';
    pop.style.padding = '8px';
    pop.style.display = 'flex';
    pop.style.flexDirection = 'column';
    pop.style.gap = '5px';
    pop.style.minWidth = '180px';

    pop.innerHTML = `
        <div style="font-size:10.5px;font-weight:800;color:#64748b;padding:2px 4px;text-transform:uppercase;letter-spacing:0.4px;">
            <i class="fa-solid fa-hand-holding-dollar"></i> Chọn hình thức thu tiền:
        </div>
        <button type="button" onclick="staffSetOrderPayment('${orderId}', '${rawId}', 'PAID', 'VIETQR')" style="background:#eff6ff;border:1px solid #bfdbfe;color:#1d4ed8;padding:6px 10px;border-radius:6px;font-size:12px;font-weight:750;cursor:pointer;display:flex;align-items:center;gap:6px;text-align:left;transition:all 0.15s;">
            <i class="fa-solid fa-qrcode" style="color:#0284c7;font-size:13px;"></i> Chuyển khoản (CK)
        </button>
        <button type="button" onclick="staffSetOrderPayment('${orderId}', '${rawId}', 'PAID', 'CASH')" style="background:#f0fdf4;border:1px solid #bbf7d0;color:#15803d;padding:6px 10px;border-radius:6px;font-size:12px;font-weight:750;cursor:pointer;display:flex;align-items:center;gap:6px;text-align:left;transition:all 0.15s;">
            <i class="fa-solid fa-money-bill-wave" style="color:#16a34a;font-size:13px;"></i> Tiền mặt (TM)
        </button>
        <div style="border-top:1px dashed #e2e8f0;margin-top:2px;padding-top:4px;">
            <button type="button" onclick="staffSetOrderPayment('${orderId}', '${rawId}', 'UNPAID', 'COD')" style="background:#fff7ed;border:1px solid #fed7aa;color:#c2410c;padding:5px 8px;border-radius:6px;font-size:11px;font-weight:700;cursor:pointer;display:flex;align-items:center;gap:5px;width:100%;text-align:left;">
                <i class="fa-solid fa-rotate-left"></i> Đặt lại Chưa thanh toán
            </button>
        </div>
    `;
    document.body.appendChild(pop);

    const closeListener = function(e) {
        if (!pop.contains(e.target) && e.target !== btn && (!btn || !btn.contains(e.target))) {
            closeAllPaymentChoosers();
            document.removeEventListener('click', closeListener);
        }
    };
    setTimeout(() => document.addEventListener('click', closeListener), 10);
}
window.openStaffPaymentMethodChooser = openStaffPaymentMethodChooser;

window.staffSetOrderPayment = async function(orderId, rawId, newStatus = 'PAID', newMethod = 'VIETQR') {
    closeAllPaymentChoosers();
    const cleanId = String(orderId || '').replace(/^[#\s]+/, '');
    const list = getStoredEquipmentOrders();
    const target = findEquipmentOrder(orderId, list);
    if (target) {
        target.paymentStatus = newStatus;
        target.paymentMethod = newMethod;
        target._localUpdated = Date.now();
        saveStoredEquipmentOrders(list);
        renderStaffEquipmentOrdersTable(list);
    }
    try {
        const apiTarget = rawId || cleanId;
        await fetch(`/api/orders/${encodeURIComponent(apiTarget)}/payment-status`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                paymentStatus: newStatus,
                paymentMethod: newMethod
            })
        });
    } catch(e) {
        console.warn('Lỗi gọi API cập nhật thanh toán:', e);
    }
    try {
        localStorage.setItem('bbcare_order_status_updated_event', String(Date.now()));
    } catch(e) {}

    const methodLabel = (newMethod === 'CASH') ? 'Tiền mặt' : 'Chuyển khoản (CK)';
    if (typeof showToast === 'function') {
        if (newStatus === 'PAID') {
            showToast(`✓ Đã xác nhận thu tiền đơn #${cleanId} qua [${methodLabel}]!`, 'success');
        } else {
            showToast(`Đã chuyển đơn #${cleanId} về trạng thái Chưa thanh toán.`, 'info');
        }
    }
};

window.staffToggleOrderPaymentStatus = function(orderId, rawId, newStatus = 'PAID') {
    if (newStatus === 'UNPAID') {
        window.staffSetOrderPayment(orderId, rawId, 'UNPAID', 'COD');
    } else {
        window.staffSetOrderPayment(orderId, rawId, 'PAID', 'VIETQR');
    }
};

// =========================================================
// GỬI THÔNG BÁO TỪ STAFF VỀ CHO KHÁCH HÀNG (REALTIME SYNC)
// =========================================================
function openStaffSendNotificationModal(orderId) {
    const list = getStoredEquipmentOrders();
    const order = findEquipmentOrder(orderId, list);
    if (!order) {
        if (typeof showToast === 'function') showToast('Không tìm thấy thông tin đơn hàng!', 'warning');
        return;
    }

    const orderIdEl = document.getElementById('staffNotifOrderId');
    const typeEl = document.getElementById('staffNotifType');
    const phoneEl = document.getElementById('staffNotifPhone');
    const custInfoEl = document.getElementById('staffNotifCustomerInfo');
    const orderInfoEl = document.getElementById('staffNotifOrderInfo');
    const titleEl = document.getElementById('staffNotifTitle');
    const msgEl = document.getElementById('staffNotifMessage');

    const cleanCode = String(order.orderId || '').replace(/^[#\s]+/, '');
    const isRent = (order.type === 'RENT');
    const overdue = isRent && isRentalOverdue(order);
    const overdueDays = overdue ? getOverdueDays(order) : 0;
    const custName = order.customerName || order.name || 'Quý khách';
    const prodTitle = String(order.title || 'Thiết bị y tế').replace(/\[.*?\]/gs, '').trim();

    if (orderIdEl) orderIdEl.value = cleanCode;
    if (phoneEl) phoneEl.value = order.phone || '';
    if (custInfoEl) custInfoEl.textContent = `Khách hàng: ${custName} - SĐT: ${order.phone || 'Chưa cập nhật'}`;
    if (orderInfoEl) orderInfoEl.textContent = `Đơn: #${cleanCode} - ${prodTitle} (${isRent ? 'Thuê thiết bị' : 'Đơn mua'})`;

    if (overdue) {
        if (typeEl) typeEl.value = 'RENTAL_OVERDUE';
        if (titleEl) titleEl.value = `[Cảnh Báo Quá Hạn Thuê] HĐ #${cleanCode} - ${prodTitle}`;
        if (msgEl) {
            msgEl.value = `Kính gửi Quý khách ${custName}, hợp đồng thuê thiết bị ${prodTitle} (Mã HĐ: #${cleanCode}) của Quý khách đã quá thời hạn thuê ${overdueDays} ngày (Hạn trả: ${order.endDate}).\n\nQuý khách vui lòng bấm "Báo trả thiết bị" trong mục Lịch sử cửa hàng để nhân viên BBCare đến thu hồi và hoàn trả toàn bộ số tiền cọc ${order.deposit || ''}, hoặc liên hệ Hotline 0908 786 168 để tiếp tục gia hạn hợp đồng. Trân trọng cảm ơn Quý khách!`;
        }
    } else if (isRent) {
        if (typeEl) typeEl.value = 'RENTAL_REMINDER';
        if (titleEl) titleEl.value = `[Nhắc Hạn Thuê Thiết Bị] HĐ #${cleanCode} - ${prodTitle}`;
        if (msgEl) {
            msgEl.value = `Kính gửi Quý khách ${custName}, thiết bị y tế ${prodTitle} (Mã HĐ: #${cleanCode}) của Quý khách có thời hạn thuê đến ngày ${order.endDate}.\n\nNếu Quý khách có nhu cầu hoàn trả thiết bị nhận lại tiền cọc hoặc gia hạn thêm gói thuê, vui lòng liên hệ BBCare qua hotline 0908 786 168 hoặc quản lý trực tiếp trên ứng dụng.`;
        }
    } else {
        if (typeEl) typeEl.value = 'ORDER_UPDATE';
        if (titleEl) titleEl.value = `[Tiến Độ Giao Hàng] Đơn #${cleanCode} - ${prodTitle}`;
        if (msgEl) {
            msgEl.value = `Kính gửi Quý khách ${custName}, đơn đặt mua ${prodTitle} (Mã đơn: #${cleanCode}) đang được nhân viên BBCare xử lý và chuẩn bị giao tận nhà. Nhân viên giao hàng sẽ liên hệ Quý khách trước khi đến.`;
        }
    }

    openModal('modalStaffSendNotification');
}
window.openStaffSendNotificationModal = openStaffSendNotificationModal;

function submitStaffSendNotification(e) {
    if (e && typeof e.preventDefault === 'function') e.preventDefault();

    const orderId = document.getElementById('staffNotifOrderId')?.value || '';
    const type = document.getElementById('staffNotifType')?.value || 'RENTAL_OVERDUE';
    const phone = document.getElementById('staffNotifPhone')?.value || '';
    const title = document.getElementById('staffNotifTitle')?.value || 'Thông báo từ BBCare';
    const message = document.getElementById('staffNotifMessage')?.value || '';

    if (!title.trim() || !message.trim()) {
        alert('Vui lòng nhập đầy đủ tiêu đề và nội dung thông báo!');
        return;
    }

    const notifObj = {
        id: 'NOTIF-' + Date.now(),
        title: title.trim(),
        message: message.trim(),
        type: type,
        orderId: orderId,
        customerPhone: phone,
        timestamp: Date.now(),
        dateStr: new Date().toLocaleDateString('vi-VN') + ' ' + new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
        read: false
    };

    let allNotifs = [];
    try {
        const raw = localStorage.getItem('bbcare_customer_notifications');
        if (raw) {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed)) allNotifs = parsed;
        }
    } catch(err) { allNotifs = []; }

    allNotifs.unshift(notifObj);
    localStorage.setItem('bbcare_customer_notifications', JSON.stringify(allNotifs));

    // Bắn realtime storage event cho màn hình User
    localStorage.setItem('bbcare_customer_notification_event', JSON.stringify(notifObj));

    closeModal('modalStaffSendNotification');
    if (typeof showToast === 'function') {
        showToast(`✓ Đã gửi thông báo thành công đến khách hàng!`, 'success');
    }
}
window.submitStaffSendNotification = submitStaffSendNotification;

function findEquipmentOrder(orderId, list) {
    if (!orderId || !Array.isArray(list)) return null;
    const clean = s => String(s || '').replace(/^[#\s]+/, '').replace(/^(ORD|RNT|BUY|HD-RENT)-/i, '').trim().toLowerCase();
    const targetClean = clean(orderId);
    const targetRaw = String(orderId).replace(/^[#\s]+/, '').trim().toLowerCase();
    if (!targetRaw) return null;
    return list.find(x => {
        if (!x) return false;
        const xId = String(x.orderId || '').replace(/^[#\s]+/, '').trim().toLowerCase();
        const xCode = String(x.orderCode || '').replace(/^[#\s]+/, '').trim().toLowerCase();
        const rawId = String(x.rawId || x.dbId || x.id || '').trim().toLowerCase();
        if ((xId && xId === targetRaw) || (xCode && xCode === targetRaw) || (rawId && rawId === targetRaw)) return true;
        if (targetClean) {
            const cId = clean(x.orderId);
            const cCode = clean(x.orderCode);
            const cRaw = clean(x.rawId || x.dbId || x.id);
            if ((cId && cId === targetClean) || (cCode && cCode === targetClean) || (cRaw && cRaw === targetClean)) return true;
        }
        return false;
    });
}

async function approveEquipmentOrder(orderId, rawId, btnElement) {
    let btn = btnElement || (window.event ? (window.event.currentTarget || window.event.target) : null);
    if (btn && btn.closest) btn = btn.closest('button') || btn;
    if (btn) {
        btn.disabled = true;
        btn.style.pointerEvents = 'none';
        btn.style.opacity = '0.7';
        btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Đang duyệt...';
    }

    let list = getStoredEquipmentOrders();
    let order = findEquipmentOrder(orderId, list);
    if (!order && rawId) {
        order = list.find(x => String(x.rawId || x.dbId || x.id) === String(rawId));
    }
    if (!order) {
        order = {
            orderId: String(orderId).replace(/^[#\s]+/, ''),
            rawId: rawId || orderId,
            type: String(orderId).includes('BUY') ? 'BUY' : 'RENT',
            status: 'DELIVERING'
        };
        list.unshift(order);
    }

    order.status = 'DELIVERING';
    order.statusText = 'Đang giao hàng tận nhà';
    order._localUpdated = Date.now();
    saveStoredEquipmentOrders(list);

    try {
        const notifObj = {
            id: 'NOTIF-DELIV-' + Date.now(),
            type: 'ORDER_DELIVERING',
            category: 'STORE',
            orderId: order.orderId,
            code: '#' + order.orderId,
            title: `🚚 Đang giao đơn hàng #${order.orderId}`,
            productName: order.title,
            message: `Kỹ thuật viên BBCare đang vận chuyển sản phẩm [${order.title}] đến địa chỉ của bạn. Vui lòng chú ý điện thoại để nhận hàng!`,
            dateStr: new Date().toLocaleString('vi-VN'),
            timestamp: Date.now(),
            read: false
        };
        let allNotifs = [];
        try { allNotifs = JSON.parse(localStorage.getItem('bbcare_customer_notifications') || '[]'); } catch(_) {}
        if (!Array.isArray(allNotifs)) allNotifs = [];
        allNotifs.unshift(notifObj);
        localStorage.setItem('bbcare_customer_notifications', JSON.stringify(allNotifs));
        localStorage.setItem('bbcare_customer_notification_event', JSON.stringify(notifObj));
    } catch(e) {}

    renderStaffEquipmentOrdersTable(list);

    const targetId = rawId || order.rawId || order.dbId || order.orderId;
    try {
        const res = await fetch('/api/orders/' + encodeURIComponent(targetId) + '/status', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status: 'DELIVERING' })
        });
        if (res.ok) {
            const data = await res.json();
            if (data && data.order && data.order.id) {
                order.rawId = data.order.id;
                saveStoredEquipmentOrders(list);
            }
        }
    } catch(err) {
        console.warn('Lỗi gọi API cập nhật trạng thái đơn hàng:', err);
    }

    try {
        localStorage.setItem('bbcare_order_status_updated_event', String(Date.now()));
    } catch(e) {}

    if (typeof showToast === 'function') {
        showToast(`✓ Đã duyệt đơn #${order.orderId} và xuất kho thành công! KTV đang vận chuyển đến cho ${order.customerName || 'khách hàng'}.`, 'success');
    }
}
window.approveEquipmentOrder = approveEquipmentOrder;

async function confirmDeliveredEquipment(orderId, rawId, btnElement) {
    let btn = btnElement || (window.event ? (window.event.currentTarget || window.event.target) : null);
    if (btn && btn.closest) btn = btn.closest('button') || btn;
    if (btn) {
        btn.disabled = true;
        btn.style.pointerEvents = 'none';
        btn.style.opacity = '0.7';
        btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Đang lưu...';
    }

    let list = getStoredEquipmentOrders();
    let order = findEquipmentOrder(orderId, list);
    if (!order && rawId) {
        order = list.find(x => String(x.rawId || x.dbId || x.id) === String(rawId));
    }
    if (!order) {
        order = {
            orderId: String(orderId).replace(/^[#\s]+/, ''),
            rawId: rawId || orderId,
            type: String(orderId).includes('BUY') ? 'BUY' : 'RENT',
            status: 'DELIVERED'
        };
        list.unshift(order);
    }

    const today = new Date();
    const dStr = String(today.getDate()).padStart(2, '0') + '/' + String(today.getMonth() + 1).padStart(2, '0') + '/' + today.getFullYear();
    const rentDays = parseInt(order.durationDays || order.rentDays || 3, 10);
    const endD = new Date(today.getTime() + rentDays * 24 * 60 * 60 * 1000);
    const endStr = String(endD.getDate()).padStart(2, '0') + '/' + String(endD.getMonth() + 1).padStart(2, '0') + '/' + endD.getFullYear();

    const isRent = (order.type === 'RENT');
    const newStatus = isRent ? 'ACTIVE_RENT' : 'DELIVERED';
    const newDbStatus = isRent ? 'ACTIVE_RENTING' : 'COMPLETED';

    order.status = newStatus;
    order.statusText = isRent ? 'Đang thuê tại nhà' : 'Đã giao hàng tận nhà';
    order.deliveredDate = dStr;
    order._localUpdated = Date.now();

    // Với thiết bị thuê, ngày bắt đầu thuê được tính chính xác từ ngày bàn giao máy hôm nay!
    if (isRent) {
        order.startDate = dStr;
        order.endDate = endStr;
        order.durationDays = rentDays;
    }

    saveStoredEquipmentOrders(list);

    try {
        const notifObj = {
            id: 'NOTIF-DELIV-DONE-' + Date.now(),
            type: isRent ? 'RENTAL_STARTED' : 'ORDER_DELIVERED',
            category: 'STORE',
            orderId: order.orderId,
            code: '#' + order.orderId,
            title: isRent ? `📦 Bàn giao thiết bị #${order.orderId}` : `✓ Đã giao hàng thành công #${order.orderId}`,
            productName: order.title,
            message: isRent
                ? `Kỹ thuật viên BBCare đã bàn giao thiết bị [${order.title}] tận nhà thành công. Thời hạn thuê ${order.durationDays || rentDays || 7} ngày đã kích hoạt (${order.startDate} → ${order.endDate}). Chúc quý khách sớm hồi phục sức khỏe!`
                : `Đơn hàng [${order.title}] (#${order.orderId}) đã được giao tận tay cho quý khách thành công. Cảm ơn quý khách đã tin dùng dịch vụ BBCare!`,
            startDate: order.startDate,
            endDate: order.endDate,
            dateStr: new Date().toLocaleString('vi-VN'),
            timestamp: Date.now(),
            read: false
        };
        let allNotifs = [];
        try { allNotifs = JSON.parse(localStorage.getItem('bbcare_customer_notifications') || '[]'); } catch(_) {}
        if (!Array.isArray(allNotifs)) allNotifs = [];
        allNotifs.unshift(notifObj);
        localStorage.setItem('bbcare_customer_notifications', JSON.stringify(allNotifs));
        localStorage.setItem('bbcare_customer_notification_event', JSON.stringify(notifObj));
    } catch(e) {}

    renderStaffEquipmentOrdersTable(list);
    try { renderStaffEquipmentReturnTable(); } catch(e) { console.warn(e); }
    try { if (typeof loadStaffComplaints === 'function') loadStaffComplaints(); } catch(e) {}

    const targetId = rawId || order.rawId || order.dbId || order.orderId;
    try {
        const res = await fetch('/api/orders/' + encodeURIComponent(targetId) + '/status', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                status: newDbStatus,
                startDate: order.startDate,
                endDate: order.endDate
            })
        });
        if (res.ok) {
            const data = await res.json();
            if (data && data.order && data.order.id) {
                order.rawId = data.order.id;
                saveStoredEquipmentOrders(list);
            }
        }
    } catch(err) {
        console.warn('Lỗi gọi API cập nhật trạng thái đơn hàng:', err);
    }

    try {
        localStorage.setItem('bbcare_order_status_updated_event', String(Date.now()));
    } catch(e) {}

    if (typeof showToast === 'function') {
        const msg = isRent 
            ? `✓ Đã xác nhận bàn giao máy #${order.orderId}! Hạn thuê ${rentDays} ngày được kích hoạt tính từ hôm nay (${order.startDate} → ${order.endDate}).`
            : `✓ Xác nhận khách hàng ${order.customerName || 'Nguyễn Văn An'} đã nhận đơn hàng #${order.orderId}!`;
        showToast(msg, 'success');
    }
}
window.confirmDeliveredEquipment = confirmDeliveredEquipment;

async function confirmCollectedEquipment(orderId, rawId, btnElement) {
    let btn = btnElement || (window.event ? (window.event.currentTarget || window.event.target) : null);
    if (btn && btn.closest) btn = btn.closest('button') || btn;
    if (btn) {
        btn.disabled = true;
        btn.style.pointerEvents = 'none';
        btn.style.opacity = '0.7';
        btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Đang thu hồi...';
    }

    let list = getStoredEquipmentOrders();
    let order = findEquipmentOrder(orderId, list);
    if (!order && rawId) {
        order = list.find(x => String(x.rawId || x.dbId || x.id) === String(rawId));
    }
    if (!order) {
        order = {
            orderId: String(orderId).replace(/^[#\s]+/, ''),
            rawId: rawId || orderId,
            type: 'RENT',
            status: 'COMPLETED'
        };
        list.unshift(order);
    }

    order.status = 'COMPLETED';
    order.statusText = 'Đã nghiệm thu máy & hoàn cọc';
    order.returnStatus = 'RETURNED';
    order.earlyReturn = false;
    order._localUpdated = Date.now();
    saveStoredEquipmentOrders(list);

    // Cập nhật tăng lại tồn kho cục bộ nếu tìm thấy sản phẩm
    const invList = getStoredInventory();
    const matchedInv = invList.find(x => x && x.name && (order.title.includes(x.name) || x.name.includes(order.title.slice(0, 10))));
    if (matchedInv) {
        matchedInv.stock = (matchedInv.stock || 0) + (order.quantity || 1);
        saveStoredInventory(invList);
        renderStaffInventoryTable(invList);
    }

    renderStaffEquipmentOrdersTable(list);
    try { renderStaffEquipmentReturnTable(); } catch(e) { console.warn(e); }

    const targetId = rawId || order.rawId || order.dbId || order.orderId;
    try {
        const res = await fetch('/api/orders/' + encodeURIComponent(targetId) + '/status', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                status: 'COMPLETED'
            })
        });
        if (res.ok) {
            const data = await res.json();
            if (data && data.order && data.order.id) {
                order.rawId = data.order.id;
                saveStoredEquipmentOrders(list);
            }
        }
    } catch(err) {
        console.warn('Lỗi gọi API cập nhật trạng thái đơn hàng:', err);
    }

    // Bắn thông báo realtime
    try {
        localStorage.setItem('bbcare_products_updated_event', String(Date.now()));
        localStorage.setItem('bbcare_order_status_updated_event', String(Date.now()));
    } catch(e) {}

    if (typeof showToast === 'function') {
        showToast(`✓ Đã xác nhận thu hồi thiết bị #${order.orderId} về kho thành công! Thiết bị đã được hoàn trả vào kho.`, 'success');
    }
}
window.confirmCollectedEquipment = confirmCollectedEquipment;


/* ==========================================================================
   3. QUẢN LÝ THU HỒI THIẾT BỊ (EQUIPMENT RETURN)
   ========================================================================== */


function toggleExpandAddress(el) {
    if (!el) return;
    const isExpanded = el.getAttribute('data-expanded') === 'true';
    if (isExpanded) {
        el.setAttribute('data-expanded', 'false');
        el.style.whiteSpace = 'nowrap';
        el.style.wordBreak = 'normal';
        el.title = 'Bấm để xem đầy đủ địa chỉ';
    } else {
        el.setAttribute('data-expanded', 'true');
        el.style.whiteSpace = 'normal';
        el.style.wordBreak = 'break-word';
        el.title = 'Bấm để thu gọn địa chỉ';
    }
}
window.toggleExpandAddress = toggleExpandAddress;

function openPreviewDirectImg(src) {
    if (!src) return;
    const modal = document.getElementById('imageZoomPreviewModal');
    const target = document.getElementById('imageZoomPreviewTarget');
    if (modal && target) {
        target.src = src;
        modal.style.display = 'flex';
    } else {
        window.open(src, '_blank');
    }
}
window.openPreviewDirectImg = openPreviewDirectImg;

function copyTextToClipboard(text, msg) {
    if (!text) return;
    const toastMsg = msg || 'Đã sao chép vào bộ nhớ tạm!';
    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(() => {
            if (typeof showToast === 'function') showToast(toastMsg, 'success');
        }).catch(() => {
            if (typeof showToast === 'function') showToast(toastMsg, 'success');
        });
    } else {
        const ta = document.createElement('textarea');
        ta.value = text;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        if (typeof showToast === 'function') showToast(toastMsg, 'success');
    }
}
window.copyTextToClipboard = copyTextToClipboard;

function goToStaffReturnTab(orderId) {
    const returnSidebarLink = document.getElementById('sidebarLinkEquipmentReturn');
    if (typeof switchTab === 'function') {
        switchTab('tab-equipment-return', returnSidebarLink);
    }
    if (typeof renderStaffEquipmentReturnTable === 'function') {
        renderStaffEquipmentReturnTable();
    }
    setTimeout(() => {
        const cleanId = String(orderId || '').replace(/^[#\s]+/, '');
        const row = document.getElementById('return-row-' + cleanId) || document.getElementById('return-row-' + orderId);
        if (row) {
            row.scrollIntoView({ behavior: 'smooth', block: 'center' });
            row.style.transition = 'all 0.4s ease';
            const origBg = row.style.backgroundColor;
            row.style.backgroundColor = '#fef08a';
            row.style.boxShadow = '0 0 14px rgba(234, 179, 8, 0.6)';
            setTimeout(() => {
                row.style.backgroundColor = origBg;
                row.style.boxShadow = '';
            }, 3000);
        }
    }, 200);
}
window.goToStaffReturnTab = goToStaffReturnTab;

function renderStaffEquipmentReturnTable() {
    const tbody = document.getElementById('staffEquipmentReturnTableBody');
    if (!tbody) return;

    const list = getStoredEquipmentOrders();

    // Cập nhật số lượng thông báo trên sidebar badge
    const pendingReturns = list.filter(x => x.returnStatus === 'WAITING_STAFF' || x.earlyReturn === true || x.status === 'WAITING_RETURN');
    const badgeEl = document.getElementById('staffReturnRecallBadge');
    if (badgeEl) {
        if (pendingReturns.length > 0) {
            badgeEl.textContent = pendingReturns.length;
            badgeEl.style.display = 'inline-block';
        } else {
            badgeEl.style.display = 'none';
        }
    }

    // Danh sách hiển thị
    let returnOrders = list.filter(x => {
        if (x.returnStatus === 'WAITING_STAFF' || x.earlyReturn === true || x.status === 'WAITING_RETURN') return true;
        if (x.type === 'RENT' && (x.status === 'ACTIVE_RENT' || x.status === 'ACTIVE_RENTING' || x.status === 'RETURNED' || x.status === 'COMPLETED' || x.status === 'DELIVERING')) return true;
        if (x.type === 'BUY' && (x.returnStatus === 'RETURNED' || x.status === 'RETURNED')) return true;
        return false;
    });

    if (staffReturnSearchTerm) {
        returnOrders = returnOrders.filter(order => {
            const text = `${order.orderId} ${order.customerName} ${order.phone} ${order.title} ${order.returnReason || ''}`.toLowerCase();
            return text.includes(staffReturnSearchTerm);
        });
    }

    // Sắp xếp: Ưu tiên đơn đang chờ thu hồi / đổi trả lên ĐẦU TIÊN
    returnOrders.sort((a, b) => {
        const aWaiting = (a.returnStatus === 'WAITING_STAFF' || a.earlyReturn === true || a.status === 'WAITING_RETURN') ? 1 : 0;
        const bWaiting = (b.returnStatus === 'WAITING_STAFF' || b.earlyReturn === true || b.status === 'WAITING_RETURN') ? 1 : 0;
        if (aWaiting !== bWaiting) return bWaiting - aWaiting;
        return (b._localUpdated || 0) - (a._localUpdated || 0);
    });

    if (returnOrders.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;padding:28px;color:#64748b;font-weight:600;"><i class="fa-solid fa-inbox" style="font-size:24px;display:block;margin-bottom:6px;color:#94a3b8;"></i>Không có thiết bị hoặc đơn hàng nào cần thu hồi / đổi trả.</td></tr>';
        tbody.removeAttribute('data-rendered-hash');
        return;
    }

    const newHtml = returnOrders.map(order => {
        const cleanOrderId = String(order.orderId || '').replace(/^[#\s]+/, '');
        const isRent = (order.type === 'RENT');
        const isReturned = (order.status === 'RETURNED' || order.status === 'COMPLETED' || order.returnStatus === 'RETURNED');
        const isEarly = (order.earlyReturn === true || order.status === 'WAITING_RETURN' || order.returnStatus === 'WAITING_STAFF');
        const custName = order.customerName || order.name || 'Khách hàng';
        const phone = order.phone || '';
        const addr = order.address || order.addr || 'Đà Nẵng';

        // 1. Tính toán số tiền hoàn chuẩn (Không để 0đ)
        let refundAmt = 0;
        if (isRent) {
            const rawDep = String(order.deposit || '').replace(/[^0-9]/g, '');
            refundAmt = (rawDep && rawDep !== '0') ? Number(rawDep) : 2000000;
        } else {
            refundAmt = (typeof order.totalPrice === 'number' && order.totalPrice > 0) ? order.totalPrice : (order.unitPrice || 190000);
        }
        const refundDisplay = refundAmt.toLocaleString('vi-VN') + 'đ';

        // 2. Dọn dẹp lý do ngắn gọn, sạch sẽ
        let rawReason = String(order.returnReason || '').trim();
        if (rawReason.includes('Nghi?m thu') || rawReason.includes('Nghiệm thu')) {
            rawReason = 'Đã nghiệm thu thiết bị về kho';
        }
        let cleanReason = rawReason
            .replace(/^Khách yêu cầu trả sớm trước hạn \((.*?)\)/i, 'Trả trước hạn ($1)')
            .replace(/Người bệnh đã bình phục \/ đã xuất viện sớm/gi, 'Bệnh nhân bình phục sớm')
            .replace(/Sản phẩm bị lỗi \/ hỏng hóc hoặc rách bao bì/gi, 'Sản phẩm lỗi / rách bao bì')
            .replace(/Cần đổi sang dòng máy hoặc gói công suất khác/gi, 'Đổi sang dòng máy khác')
            .replace(/Gia đình không còn nhu cầu sử dụng tiếp/gi, 'Hết nhu cầu sử dụng')
            .trim();

        if (!cleanReason) {
            cleanReason = isRent ? (isEarly ? 'Khách báo thu hồi máy trước hạn' : 'Đến hạn thu hồi thiết bị') : 'Khách yêu cầu đổi trả';
        }

        // Bằng chứng ảnh
        let proofHtml = '';
        if (order.returnProofImg) {
            const escapedProof = escapeSingleQuote(order.returnProofImg);
            proofHtml = `
                <div style="margin-top:3px;">
                    <button type="button" onclick="openPreviewDirectImg('${escapedProof}')" style="background:#eff6ff;border:1px solid #bfdbfe;border-radius:4px;padding:1.5px 6px;font-size:11px;color:#0284c7;font-weight:700;cursor:pointer;display:inline-flex;align-items:center;gap:3px;" title="Bấm xem ảnh bằng chứng">
                        <i class="fa-regular fa-image"></i> Xem ảnh
                    </button>
                </div>
            `;
        }

        // 3. Thông tin hình thức hoàn tiền
        let methodHtml = '';
        const method = (order.returnRefundMethod || '').toUpperCase();
        if (method === 'QR' || order.returnRefundQrImage) {
            const escapedQr = escapeSingleQuote(order.returnRefundQrImage || '');
            methodHtml = `
                <div style="font-size:11.5px;color:#0284c7;font-weight:700;display:inline-flex;align-items:center;gap:3px;cursor:pointer;" onclick="openPreviewDirectImg('${escapedQr}')" title="Bấm để mở mã VietQR">
                    <i class="fa-solid fa-qrcode"></i> VietQR <span style="font-size:10px;text-decoration:underline;">(Mở)</span>
                </div>
            `;
        } else if (method === 'BANK' || order.returnAccountNumber) {
            const bName = order.returnBankName || 'Ngân hàng';
            const bAcc = order.returnAccountNumber || '';
            methodHtml = `
                <div style="font-size:11.5px;color:#334155;display:inline-flex;align-items:center;gap:3px;">
                    <i class="fa-solid fa-building-columns" style="color:#0284c7;font-size:10px;"></i>
                    <span>${bName}: <strong style="font-family:monospace;letter-spacing:0.3px;">${bAcc}</strong></span>
                    ${bAcc ? `<button type="button" onclick="copyTextToClipboard('${bAcc}', 'Đã copy STK ${bAcc}')" title="Copy STK" style="background:none;border:none;color:#0284c7;cursor:pointer;padding:0;font-size:10px;"><i class="fa-regular fa-copy"></i></button>` : ''}
                </div>
            `;
        } else {
            methodHtml = `
                <div style="font-size:11.5px;color:#64748b;display:inline-flex;align-items:center;gap:3px;">
                    <i class="fa-solid fa-money-bill-wave" style="color:#16a34a;font-size:10.5px;"></i> Tiền mặt tại nhà
                </div>
            `;
        }

        // 4. Thao tác căn giữa cân đối
        let actionWidget = '';
        if (isReturned) {
            actionWidget = `
                <span style="background:#dcfce7;color:#15803d;border:1px solid #86efac;font-weight:750;padding:4px 10px;border-radius:6px;font-size:11px;display:inline-flex;align-items:center;gap:3px;">
                    <i class="fa-solid fa-check"></i> Đã hoàn tất
                </span>
            `;
        } else if (isEarly) {
            actionWidget = `
                <button type="button" class="btn-action-sm" onclick="openReturnModal('${cleanOrderId}')" style="background:linear-gradient(135deg,#dc2626,#b91c1c);color:#fff;border:none;padding:6px 12px;border-radius:6px;font-weight:750;font-size:11px;cursor:pointer;display:inline-flex;align-items:center;gap:4px;box-shadow:0 1px 4px rgba(220,38,38,0.25);">
                    <i class="fa-solid fa-rotate-left"></i> Xử lý & Hoàn tiền
                </button>
            `;
        } else {
            actionWidget = `
                <button type="button" class="btn-action-sm" onclick="openReturnModal('${cleanOrderId}')" style="background:#f0f9ff;color:#0284c7;border:1px solid #bae6fd;padding:5px 10px;border-radius:6px;font-weight:700;font-size:11px;cursor:pointer;display:inline-flex;align-items:center;gap:3px;">
                    <i class="fa-solid fa-box-archive"></i> Nghiệm thu & hoàn cọc
                </button>
            `;
        }

        // Làm sạch tên sản phẩm
        const cleanProductTitle = String(order.title || 'Sản phẩm BBCare').replace(/\[.*?\]/gs, '').replace(/\(Thuê thiết bị\)/gi, '').trim();

        return `
            <tr id="return-row-${cleanOrderId}" style="${isEarly && !isReturned ? 'background:#fffbfb;' : ''}">
                <!-- CỘT 1: ĐƠN HÀNG & KHÁCH HÀNG (22%) -->
                <td style="padding: 10px 12px; vertical-align: middle;">
                    <div style="font-weight:800;color:#0f172a;font-size:13.5px;line-height:1.3;margin-bottom:2px;">${custName}</div>
                    <div style="margin-bottom:3px;">
                        ${phone ? `<span style="font-size:11.5px;color:#0284c7;font-weight:800;white-space:nowrap;display:inline-flex;align-items:center;gap:3px;background:#f0f9ff;padding:1px 6px;border-radius:4px;border:1px solid #bae6fd;"><i class="fa-solid fa-phone" style="font-size:9.5px;"></i> ${phone}</span>` : ''}
                    </div>
                    <div style="display:flex;align-items:center;gap:5px;margin-bottom:2px;">
                        <span style="background:${isRent ? '#eff6ff' : '#f0fdf4'};color:${isRent ? '#1d4ed8' : '#15803d'};border:1px solid ${isRent ? '#bfdbfe' : '#bbf7d0'};font-size:10px;font-weight:800;padding:0.5px 5px;border-radius:3px;">#${cleanOrderId}</span>
                        <span style="font-size:10.5px;color:#64748b;">${isRent ? (order.endDate ? `Hạn ${order.endDate}` : 'Thuê') : 'Đơn mua'}</span>
                    </div>
                    <div onclick="toggleExpandAddress(this)" style="font-size:11px;color:#64748b;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:230px;cursor:pointer;line-height:1.3;" title="Bấm xem đầy đủ địa chỉ">
                        <i class="fa-solid fa-location-dot" style="color:#ef4444;font-size:9.5px;margin-right:2px;"></i>${addr}
                    </div>
                </td>

                <!-- CỘT 2: SẢN PHẨM (25% - KHÔNG CẮT CHỮ BẬY BẠ) -->
                <td style="padding: 10px 12px; vertical-align: middle;">
                    <div style="margin-bottom:3px;">
                        <span style="background:${isRent ? '#dbeafe' : '#dcfce7'};color:${isRent ? '#1e40af' : '#166534'};font-size:9.5px;font-weight:800;padding:1px 5px;border-radius:3px;display:inline-block;margin-bottom:2px;">${isRent ? 'THUÊ THIẾT BỊ' : 'MUA HÀNG'}</span>
                    </div>
                    <strong style="color:#0f172a;font-size:12.5px;line-height:1.35;display:block;">${cleanProductTitle}</strong>
                </td>

                <!-- CỘT 3: LÝ DO & BẰNG CHỨNG (24%) -->
                <td style="padding: 10px 12px; vertical-align: middle;">
                    <div style="font-size:12px;color:${isEarly ? '#b91c1c' : '#475569'};font-weight:600;line-height:1.4;">
                        ${cleanReason}
                    </div>
                    ${proofHtml}
                </td>

                <!-- CỘT 4: TIỀN HOÀN & HÌNH THỨC (17%) -->
                <td style="padding: 10px 12px; vertical-align: middle;">
                    <div style="font-size:13.5px;font-weight:800;color:#dc2626;margin-bottom:2px;">${refundDisplay}</div>
                    ${methodHtml}
                </td>

                <!-- CỘT 5: THAO TÁC (14% - CĂN GIỮA CÂN ĐỐI) -->
                <td style="text-align: center; white-space:nowrap; padding: 10px 12px; vertical-align: middle;">
                    ${actionWidget}
                </td>
            </tr>
        `;
    }).join('');

    if (tbody.getAttribute('data-rendered-hash') !== newHtml) {
        tbody.innerHTML = newHtml;
        tbody.setAttribute('data-rendered-hash', newHtml);
    }
}
window.renderStaffEquipmentReturnTable = renderStaffEquipmentReturnTable;

function openReturnModal(rentalId, customerName, equipName, depositAmount) {
    const list = getStoredEquipmentOrders();
    const order = findEquipmentOrder(rentalId, list);

    const actualId = order ? order.orderId : (rentalId || '');
    const cleanId = String(actualId).replace(/^[#\s]+/, '');
    const isRent = order ? (order.type === 'RENT') : true;
    const actualCust = order ? (order.customerName || order.name) : (customerName || 'Khách hàng');
    const actualPhone = order ? (order.phone || '0908 786 168') : '0908 786 168';
    const actualEquip = order ? (order.title || order.equipName) : (equipName || 'Thiết bị y tế');

    let refundDisplay = '';
    if (isRent) {
        refundDisplay = order ? (order.deposit || '2.000.000đ') : (depositAmount || '2.000.000đ');
    } else {
        refundDisplay = order ? (typeof order.totalPrice === 'number' ? order.totalPrice.toLocaleString('vi-VN') + 'đ' : (order.totalPrice || '200.000đ')) : '200.000đ';
    }

    const idEl = document.getElementById('returnModalId'); if (idEl) idEl.value = cleanId;
    const codeEl = document.getElementById('returnModalOrderCode'); if (codeEl) codeEl.innerText = '#' + cleanId;
    const badgeEl = document.getElementById('returnModalTypeBadge');
    if (badgeEl) {
        badgeEl.innerText = isRent ? 'THUÊ THIẾT BỊ' : 'ĐƠN MUA HÀNG';
        badgeEl.style.background = isRent ? '#e0f2fe' : '#ecfdf5';
        badgeEl.style.color = isRent ? '#0369a1' : '#047857';
    }
    const cEl = document.getElementById('returnModalCustomer'); if (cEl) cEl.innerText = actualCust;
    const pEl = document.getElementById('returnModalPhone'); if (pEl) pEl.innerText = actualPhone;
    const eEl = document.getElementById('returnModalEquip'); if (eEl) eEl.innerText = actualEquip;
    const rDispEl = document.getElementById('returnModalRefundAmtDisplay'); if (rDispEl) rDispEl.innerText = refundDisplay;
    const rEl = document.getElementById('returnRefundAmt');
    if (rEl) {
        const cleanVal = String(refundDisplay).replace(/[^0-9]/g, '');
        rEl.value = cleanVal || '0';
    }

    // Reason
    const reasonEl = document.getElementById('returnModalReasonText');
    if (reasonEl) {
        const defaultReason = isRent ? 'Khách yêu cầu thu hồi thiết bị trước hạn' : 'Khách yêu cầu trả sản phẩm và nhận lại tiền';
        reasonEl.innerText = (order && order.returnReason) ? order.returnReason : defaultReason;
    }

    // Proof image
    const proofWrap = document.getElementById('returnModalProofWrapper');
    const proofImg = document.getElementById('returnModalProofImg');
    if (proofWrap && proofImg) {
        if (order && order.returnProofImg) {
            proofImg.src = order.returnProofImg;
            proofWrap.style.display = 'block';
        } else {
            proofWrap.style.display = 'none';
            proofImg.src = '';
        }
    }

    // Refund details (Bank STK or VietQR image or Cash)
    const refundBox = document.getElementById('returnModalRefundInfoBox');
    const qrWrap = document.getElementById('returnModalRefundQrWrapper');
    const qrImg = document.getElementById('returnModalRefundQrImg');

    const refundMethod = order ? (order.returnRefundMethod || '').toUpperCase() : '';
    if (qrWrap && qrImg) {
        if (order && (refundMethod === 'QR' || order.returnRefundQrImage)) {
            qrImg.src = order.returnRefundQrImage || '';
            qrWrap.style.display = order.returnRefundQrImage ? 'block' : 'none';
        } else {
            qrWrap.style.display = 'none';
            qrImg.src = '';
        }
    }

    if (refundBox) {
        if (order && (refundMethod === 'BANK' || order.returnAccountNumber)) {
            refundBox.innerHTML = `
                <div style="margin-bottom:3px;">Hình thức: <strong style="color:#0369a1;"><i class="fa-solid fa-building-columns"></i> Chuyển khoản ngân hàng</strong></div>
                <div style="margin-bottom:3px;">Ngân hàng nhận: <strong>${order.returnBankName || 'Ngân hàng'}</strong></div>
                <div style="display:flex;align-items:center;gap:6px;margin-bottom:3px;">
                    Số tài khoản: <strong style="font-family:monospace;font-size:14.5px;color:#0284c7;background:#fff;padding:2px 8px;border-radius:4px;border:1px solid #bae6fd;">${order.returnAccountNumber || ''}</strong>
                    <button type="button" onclick="copyTextToClipboard('${order.returnAccountNumber || ''}', 'Đã copy STK ${order.returnAccountNumber}')" style="background:#0284c7;color:#fff;border:none;border-radius:4px;padding:2px 8px;font-size:11px;font-weight:700;cursor:pointer;"><i class="fa-regular fa-copy"></i> Copy STK</button>
                </div>
                <div>Chủ tài khoản: <strong>${actualCust}</strong></div>
            `;
        } else if (order && (refundMethod === 'QR' || order.returnRefundQrImage)) {
            refundBox.innerHTML = `
                <div style="margin-bottom:3px;">Hình thức: <strong style="color:#0369a1;"><i class="fa-solid fa-qrcode"></i> Nhận tiền qua mã VietQR cá nhân</strong></div>
            `;
        } else if (order && refundMethod === 'CASH') {
            refundBox.innerHTML = `
                <div style="margin-bottom:3px;">Hình thức: <strong style="color:#b45309;"><i class="fa-solid fa-money-bill-wave"></i> Nhận tiền mặt tận nơi</strong></div>
                <div style="color:#64748b;font-size:12.5px;">Nhân viên kỹ thuật BBCare mang theo tiền mặt đến tận nhà khách khi nhận lại máy.</div>
            `;
        } else {
            refundBox.innerHTML = `
                <div style="margin-bottom:3px;">Hình thức: <strong>Theo hợp đồng / Tiền mặt hoặc chuyển khoản</strong></div>
                <div style="color:#64748b;font-size:12.5px;">Số tiền hoàn dự kiến: <strong style="color:#dc2626;">${refundDisplay}</strong></div>
            `;
        }
    }

    if (typeof openModal === 'function') {
        openModal('equipmentReturnModal');
    } else {
        const modal = document.getElementById('equipmentReturnModal');
        if (modal) {
            modal.classList.add('active');
            modal.style.display = 'flex';
            modal.style.visibility = 'visible';
            modal.style.opacity = '1';
            modal.style.zIndex = '99999';
        }
    }
}
window.openReturnModal = openReturnModal;
window.openReturnModalStaff = openReturnModal;

async function submitEquipmentReturn(e) {
    if (e && typeof e.preventDefault === 'function') e.preventDefault();
    const rentalId = document.getElementById('returnModalId')?.value;
    const condition = document.getElementById('returnCondition')?.value || 'Nguyên vẹn hoạt động tốt';

    const list = getStoredEquipmentOrders();
    const order = findEquipmentOrder(rentalId, list);
    const isRent = order ? (order.type === 'RENT') : true;

    if (order) {
        order.status = 'COMPLETED';
        order.statusText = isRent ? 'Đã nghiệm thu máy & hoàn cọc' : 'Đã nhận lại hàng & hoàn tiền';
        order.returnStatus = 'RETURNED';
        order.returnReason = `Nghiệm thu & thu hồi #${rentalId} (${condition}). Đã hoàn tiền cho khách.`;
        order.earlyReturn = false;
        order._localUpdated = Date.now();
        saveStoredEquipmentOrders(list);

        const invList = getStoredInventory();
        const matchedInv = invList.find(x => x && x.name && (order.title.includes(x.name) || x.name.includes(order.title.slice(0, 10))));
        if (matchedInv) {
            matchedInv.stock = (matchedInv.stock || 0) + (order.quantity || 1);
            saveStoredInventory(invList);
            renderStaffInventoryTable(invList);
        }
    }

    renderStaffEquipmentOrdersTable(list);
    renderStaffEquipmentReturnTable();

    const targetId = (order && (order.rawId || order.dbId)) ? (order.rawId || order.dbId) : rentalId;
    try {
        await fetch('/api/orders/' + encodeURIComponent(targetId) + '/status', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                status: 'COMPLETED',
                returnReason: `Nghiệm thu & thu hồi #${rentalId} (${condition}). Đã hoàn tiền cho khách.`
            })
        });
        console.log('✓ Đã cập nhật trạng thái đơn hàng sang COMPLETED trên SQL Server (bảo vệ tên & ảnh sản phẩm)');
    } catch(err) {
        console.warn('Lỗi gọi API cập nhật trạng thái đơn hàng SQL Server:', err);
    }

    // BẮN THÔNG BÁO VỀ CHO KHÁCH HÀNG (REALTIME)
    const returnNotif = {
        id: 'NOTIF-RETURN-' + Date.now(),
        category: 'STORE',
        type: 'RETURN',
        code: '#' + rentalId,
        orderId: rentalId,
        productName: order ? order.title : '',
        title: isRent ? ('✓ Đã Thu Hồi Thiết Bị: #' + rentalId) : ('✓ Đã Nhận Trả Hàng: #' + rentalId),
        message: isRent 
            ? `BBCare đã hoàn tất nghiệm thu và thu hồi thiết bị (${condition}) cho đơn #${rentalId}, tiền cọc đã được hoàn tất chuyển trả cho quý khách. Cảm ơn quý khách!`
            : `BBCare đã hoàn tất nhận lại sản phẩm (${condition}) cho đơn #${rentalId} và hoàn trả chi phí cho quý khách. Cảm ơn quý khách!`,
        dateStr: new Date().toLocaleString('vi-VN'),
        timestamp: Date.now(),
        read: false
    };

    try {
        let notifs = [];
        const rawNotifs = localStorage.getItem('bbcare_customer_notifications');
        if (rawNotifs) {
            try { notifs = JSON.parse(rawNotifs); } catch(_) {}
        }
        if (!Array.isArray(notifs)) notifs = [];
        notifs.unshift(returnNotif);
        localStorage.setItem('bbcare_customer_notifications', JSON.stringify(notifs));
        localStorage.setItem('bbcare_customer_notification_event', JSON.stringify(returnNotif));
        localStorage.setItem('bbcare_products_updated_event', String(Date.now()));
        localStorage.setItem('bbcare_order_status_updated_event', String(Date.now()));
        if (typeof BroadcastChannel !== 'undefined') {
            const bc = new BroadcastChannel('bbcare_notification_channel');
            bc.postMessage({ type: 'RETURN_COMPLETED', notification: returnNotif });
        }
    } catch(e) {}

    if (typeof closeModal === 'function') {
        closeModal('equipmentReturnModal');
    } else {
        const modal = document.getElementById('equipmentReturnModal');
        if (modal) modal.classList.remove('active');
    }

    if (typeof showToast === 'function') {
        showToast(isRent ? `✓ Đã nghiệm thu thiết bị #${rentalId} và hoàn cọc thành công!` : `✓ Đã nhận lại sản phẩm #${rentalId} và hoàn tất đổi trả!`, 'success');
    }

    setTimeout(() => {
        if (typeof syncStaffEquipmentOrdersFromBackend === 'function') syncStaffEquipmentOrdersFromBackend();
        if (typeof syncStaffInventoryFromBackend === 'function') syncStaffInventoryFromBackend();
    }, 600);
}
window.submitEquipmentReturn = submitEquipmentReturn;

/* ==========================================================================
   4. ĐỒNG BỘ BẢNG LỊCH HẸN VỚI ĐIỀU DƯỠNG ÁNH HỒNG
   ========================================================================== */

staffCurrentDateFilter = 'all'; // Mặc định hiển thị TẤT CẢ các ca hẹn bao gồm ca ĐD. Ánh Hồng

function setAppointmentQuickDate(type) {
    const dateInput = document.getElementById('appointmentDateFilter');
    const now = new Date();
    const pad = n => String(n).padStart(2, '0');
    const todayStr = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
    
    if (type === 'today') {
        staffCurrentDateFilter = todayStr;
        if (dateInput) dateInput.value = todayStr;
    } else if (type === 'tomorrow') {
        const tomorrow = new Date(now);
        tomorrow.setDate(tomorrow.getDate() + 1);
        const tomorrowStr = `${tomorrow.getFullYear()}-${pad(tomorrow.getMonth() + 1)}-${pad(tomorrow.getDate())}`;
        staffCurrentDateFilter = tomorrowStr;
        if (dateInput) dateInput.value = tomorrowStr;
    } else {
        staffCurrentDateFilter = 'all';
        if (dateInput) dateInput.value = '';
    }
    renderAppointmentsTable();
}

function filterAppointmentsByDate(val) {
    staffCurrentDateFilter = val || 'all';
    renderAppointmentsTable();
}


function playNotificationChime(isAlert = false) {
    try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        const ctx = new AudioCtx();
        const now = ctx.currentTime;
        if (isAlert) {
            [600, 800, 1000].forEach((freq, idx) => {
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                osc.type = 'triangle';
                osc.frequency.setValueAtTime(freq, now + idx * 0.12);
                gain.gain.setValueAtTime(0.3, now + idx * 0.12);
                gain.gain.exponentialRampToValueAtTime(0.001, now + (idx + 1) * 0.12);
                osc.connect(gain);
                gain.connect(ctx.destination);
                osc.start(now + idx * 0.12);
                osc.stop(now + (idx + 1) * 0.12);
            });
        } else {
            [587.33, 880].forEach((freq, idx) => {
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                osc.type = 'sine';
                osc.frequency.setValueAtTime(freq, now + idx * 0.15);
                gain.gain.setValueAtTime(0.25, now + idx * 0.15);
                gain.gain.exponentialRampToValueAtTime(0.001, now + (idx + 1) * 0.28);
                osc.connect(gain);
                gain.connect(ctx.destination);
                osc.start(now + idx * 0.15);
                osc.stop(now + (idx + 1) * 0.28);
            });
        }
    } catch(e) {}
}
window.playNotificationChime = playNotificationChime;

function showStaffEmergencyAlertModal(emData) {
    if (!emData) return;
    const cleanC = String(emData.code || '').replace(/\s*\(Buổi.*?\)/i, '').replace(/#/g, '').trim();
    if (sessionStorage.getItem('bbcare_dismissed_emergency_' + cleanC.toLowerCase())) return;

    playNotificationChime(true);
    let modal = document.getElementById('staffEmergencyAlertModal');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'staffEmergencyAlertModal';
        modal.style.cssText = 'position:fixed; inset:0; background:rgba(15,23,42,0.7); backdrop-filter:blur(4px); display:flex; align-items:center; justify-content:center; z-index:999999; animation:fadeIn 0.2s ease;';
        document.body.appendChild(modal);
    }
    const nName = emData.nurseName || 'Y tá';
    const pName = emData.patientName || 'bệnh nhân';
    const rReason = emData.reason || 'Có việc đột xuất không thể trực';
    const isCustomerReq = Boolean(
        emData.requestedBy === 'CUSTOMER' || 
        emData.isChangeNurseRequest || 
        emData.isCustomerRequest ||
        emData.requestType === 'CUSTOMER_CHANGE_NURSE' ||
        (emData.type && emData.type === 'CUSTOMER_CHANGE_NURSE_REQUEST') ||
        String(emData.reason || '').toLowerCase().includes('không hợp phong cách') ||
        String(emData.reason || '').toLowerCase().includes('đổi sang điều dưỡng') ||
        String(emData.reason || '').toLowerCase().includes('chuyên môn sâu') ||
        String(emData.reason || '').toLowerCase().includes('gia đình') ||
        String(emData.reason || '').toLowerCase().includes('khách')
    );

    if (isCustomerReq) {
        const isAllPkg = Boolean(
            emData.isAllPackage || 
            emData.scope === 'ALL_PACKAGE' || 
            String(emData.reason || '').includes('[ĐỔI CẢ GÓI]')
        );
        modal.innerHTML = `
            <div style="background:#ffffff; border-radius:18px; max-width:480px; width:92%; padding:24px 26px; box-shadow:0 25px 60px rgba(2,132,199,0.25); border:2.5px solid #0284c7; text-align:center;">
                <div style="width:68px; height:68px; border-radius:50%; background:#eff6ff; color:#0284c7; display:flex; align-items:center; justify-content:center; font-size:30px; margin:0 auto 14px auto; box-shadow:0 6px 18px rgba(2,132,199,0.2);">
                    <i class="fa-solid fa-user-pen"></i>
                </div>
                <div style="display:flex; justify-content:center; gap:6px; flex-wrap:wrap; margin-bottom:8px;">
                    <span style="background:#eff6ff; color:#0369a1; border:1px solid #bae6fd; font-size:12px; font-weight:800; padding:3px 12px; border-radius:99px; display:inline-block;">
                        👤 KHÁCH HÀNG YÊU CẦU ĐỔI ĐIỀU DƯỠNG
                    </span>
                    ${isAllPkg 
                        ? `<span style="background:#fef2f2; color:#b91c1c; border:1px solid #fecaca; font-size:11.5px; font-weight:800; padding:3px 10px; border-radius:99px; display:inline-block;"><i class="fa-solid fa-layer-group"></i> ĐỔI CẢ GÓI</span>`
                        : `<span style="background:#f0fdf4; color:#15803d; border:1px solid #bbf7d0; font-size:11.5px; font-weight:800; padding:3px 10px; border-radius:99px; display:inline-block;"><i class="fa-regular fa-calendar-day"></i> CHỈ ĐỔI BUỔI ${emData.dayIndex || 1}</span>`
                    }
                </div>
                <h3 style="font-size:19px; font-weight:900; color:#0f172a; margin:0 0 10px 0;">
                    ${isAllPkg ? 'Gia Đình Yêu Cầu Đổi Cả Gói!' : `Gia Đình Yêu Cầu Đổi Y Tá Buổi ${emData.dayIndex || 1}!`}
                </h3>
                <p style="font-size:13.5px; color:#475569; margin:0 0 16px 0; line-height:1.5;">
                    Gia đình bệnh nhân <strong style="color:#0f172a;">${escapeHtml(pName)}</strong> yêu cầu đổi Điều dưỡng cho ca trực <strong style="color:#0284c7;">#${cleanC}</strong> (ĐD hiện tại: <strong style="color:#64748b;">${escapeHtml(nName)}</strong>).<br>
                    <span style="font-size:12px; font-weight:700; color:${isAllPkg ? '#b91c1c' : '#0284c7'};">
                        Lựa chọn của khách: ${isAllPkg ? '👉 Đổi điều dưỡng cho TOÀN BỘ CÁC BUỔI CÒN LẠI' : `👉 Chỉ đổi điều dưỡng cho RIÊNG BUỔI ${emData.dayIndex || 1}`}
                    </span>
                </p>
                <div style="background:#f0f9ff; border:1.5px dashed #7dd3fc; border-radius:10px; padding:12px 14px; text-align:left; margin-bottom:20px; font-size:13px; color:#0369a1;">
                    <div style="font-weight:800; margin-bottom:4px;"><i class="fa-solid fa-comment-dots"></i> Lý do gia đình yêu cầu đổi:</div>
                    <div style="font-style:italic;">"${escapeHtml(rReason)}"</div>
                </div>
                <div style="display:flex; gap:10px;">
                    <button type="button" onclick="sessionStorage.setItem('bbcare_dismissed_emergency_${cleanC.toLowerCase()}', 'true'); document.getElementById('staffEmergencyAlertModal')?.remove()" style="flex:1; padding:11px 14px; background:#f1f5f9; color:#475569; border:none; border-radius:10px; font-weight:700; font-size:13px; cursor:pointer;">
                        Đóng lại
                    </button>
                    <button type="button" onclick="sessionStorage.setItem('bbcare_dismissed_emergency_${cleanC.toLowerCase()}', 'true'); document.getElementById('staffEmergencyAlertModal')?.remove(); openStaffDirectReassignFromAlert('${cleanC}', ${emData.dayIndex ? emData.dayIndex : 'null'})" style="flex:2; padding:11px 16px; background:linear-gradient(135deg, #0284c7, #0369a1); color:#fff; border:none; border-radius:10px; font-weight:800; font-size:13px; cursor:pointer; box-shadow:0 4px 14px rgba(2,132,199,0.3); display:inline-flex; align-items:center; justify-content:center; gap:6px;">
                        <i class="fa-solid fa-arrows-rotate"></i> Phân Công Y Tá Mới Ngay
                    </button>
                </div>
            </div>
        `;
    } else {
        modal.innerHTML = `
            <div style="background:#ffffff; border-radius:18px; max-width:480px; width:92%; padding:24px 26px; box-shadow:0 25px 60px rgba(220,38,38,0.3); border:2.5px solid #ef4444; text-align:center;">
                <div style="width:68px; height:68px; border-radius:50%; background:#fee2e2; color:#dc2626; display:flex; align-items:center; justify-content:center; font-size:32px; margin:0 auto 14px auto; box-shadow:0 6px 18px rgba(220,38,38,0.25);">
                    <i class="fa-solid fa-triangle-exclamation"></i>
                </div>
                <span style="background:#fef2f2; color:#b91c1c; border:1px solid #fca5a5; font-size:12px; font-weight:800; padding:3px 12px; border-radius:99px; display:inline-block; margin-bottom:8px;">
                    🚨 CẢNH BÁO ĐIỀU PHỐI KHẨN CẤP
                </span>
                <h3 style="font-size:19px; font-weight:900; color:#0f172a; margin:0 0 10px 0;">
                    Điều Dưỡng Báo Bận Đột Xuất!
                </h3>
                <p style="font-size:13.5px; color:#475569; margin:0 0 16px 0; line-height:1.5;">
                    ĐĐ. <strong style="color:#b91c1c;">${escapeHtml(nName)}</strong> đã báo bận cho ca trực <strong style="color:#0284c7;">#${cleanC}</strong> của bệnh nhân <strong style="color:#0f172a;">${escapeHtml(pName)}</strong>!
                </p>
                <div style="background:#fff5f5; border:1.5px dashed #f87171; border-radius:10px; padding:12px 14px; text-align:left; margin-bottom:20px; font-size:13px; color:#991b1b;">
                    <div style="font-weight:800; margin-bottom:4px;"><i class="fa-solid fa-comment-dots"></i> Lý do báo bận:</div>
                    <div style="font-style:italic;">"${escapeHtml(rReason)}"</div>
                </div>
                <div style="display:flex; gap:10px;">
                    <button type="button" onclick="sessionStorage.setItem('bbcare_dismissed_emergency_${cleanC.toLowerCase()}', 'true'); document.getElementById('staffEmergencyAlertModal')?.remove()" style="flex:1; padding:11px 14px; background:#f1f5f9; color:#475569; border:none; border-radius:10px; font-weight:700; font-size:13px; cursor:pointer;">
                        Đóng lại
                    </button>
                    <button type="button" onclick="sessionStorage.setItem('bbcare_dismissed_emergency_${cleanC.toLowerCase()}', 'true'); document.getElementById('staffEmergencyAlertModal')?.remove(); openStaffDirectReassignFromAlert('${cleanC}', ${emData.dayIndex ? emData.dayIndex : 'null'})" style="flex:2; padding:11px 16px; background:linear-gradient(135deg, #ef4444, #b91c1c); color:#fff; border:none; border-radius:10px; font-weight:800; font-size:13px; cursor:pointer; box-shadow:0 4px 14px rgba(220,38,38,0.3); display:inline-flex; align-items:center; justify-content:center; gap:6px;">
                        <i class="fa-solid fa-arrows-rotate"></i> Phân Công Thay Thế Ngay
                    </button>
                </div>
            </div>
        `;
    }
}
window.showStaffEmergencyAlertModal = showStaffEmergencyAlertModal;

window.openStaffDirectReassignFromAlert = async function(cleanCode, dayIndex) {
    if (!cleanCode) return;
    const norm = String(cleanCode).replace(/\s*\(Buổi.*?\)/i, '').replace(/#/g, '').trim().toLowerCase();
    
    // 1. Chuyển tab sang Lịch đặt ca theo bệnh nhân
    const tabLink = document.querySelector('.sidebar-link[onclick*="tab-patient-schedules"]') || 
                   document.querySelector('a[onclick*="tab-patient-schedules"]');
    if (typeof switchTab === 'function') {
        switchTab('tab-patient-schedules', tabLink);
    } else if (tabLink && typeof tabLink.click === 'function') {
        tabLink.click();
    }

    // 2. Tải và đồng bộ dữ liệu nếu chưa có
    if (!staffPatientBoardRawAppts || staffPatientBoardRawAppts.length === 0) {
        if (typeof loadStaffPatientSchedulesBoard === 'function') {
            await loadStaffPatientSchedulesBoard(true);
        }
    }

    // 3. Tìm ca hẹn
    let appt = (typeof staffPatientBoardRawAppts !== 'undefined' ? staffPatientBoardRawAppts : []).find(a => {
        const ac = String(a.code || '').replace(/\s*\(Buổi.*?\)/i, '').replace(/#/g, '').trim().toLowerCase();
        return String(a.id) === norm || ac === norm || ac.includes(norm) || norm.includes(ac);
    });

    if (!appt && typeof STAFF_APPOINTMENTS_DATA !== 'undefined' && Array.isArray(STAFF_APPOINTMENTS_DATA)) {
        appt = STAFF_APPOINTMENTS_DATA.find(a => {
            const ac = String(a.code || '').replace(/\s*\(Buổi.*?\)/i, '').replace(/#/g, '').trim().toLowerCase();
            return String(a.id) === norm || ac === norm || ac.includes(norm) || norm.includes(ac);
        });
    }

    if (!appt) {
        try {
            const raw = localStorage.getItem('bbcare_appointments_db');
            if (raw) {
                const list = JSON.parse(raw);
                appt = list.find(a => {
                    const ac = String(a.code || '').replace(/\s*\(Buổi.*?\)/i, '').replace(/#/g, '').trim().toLowerCase();
                    return String(a.id) === norm || ac === norm || ac.includes(norm) || norm.includes(ac);
                });
            }
        } catch(_) {}
    }

    if (appt) {
        // 4. Mở chi tiết tiến trình của bệnh nhân đó
        selectStaffPatientAppointment(appt.id);

        // 5. Xác định đúng buổi cần đổi Y tá và mở thẳng popup Phân công Điều dưỡng
        let targetDayIdx = (dayIndex !== undefined && dayIndex !== null) ? (Number(dayIndex) - 1) : -1;
        let targetDateStr = '';
        let targetSlotStr = '';
        if (appt.scheduleDays && appt.scheduleDays.length > 0) {
            if (targetDayIdx < 0 || targetDayIdx >= appt.scheduleDays.length) {
                const foundIdx = appt.scheduleDays.findIndex(d => d.needBackupNurse || d.isChangeNurseRequest || d.status !== 'completed');
                targetDayIdx = foundIdx >= 0 ? foundIdx : 0;
            }
            const sd = appt.scheduleDays[targetDayIdx];
            if (sd) {
                targetDateStr = sd.date;
                targetSlotStr = sd.slot || appt.timeSlot || '08:00 - 10:00';
            }
        } else {
            targetDateStr = appt.appointmentDate || appt.dateStr || (typeof ymd === 'function' ? ymd(0) : '2026-11-13');
            targetSlotStr = appt.timeSlot || appt.timeRange || '08:00 - 10:00';
            targetDayIdx = 0;
        }

        // Tự động mở đúng modal phân công Điều dưỡng mới (Smart Day Assign Modal)
        setTimeout(() => {
            if (typeof openSmartDayAssignModal === 'function') {
                openSmartDayAssignModal(appt.id, targetDayIdx, targetDateStr, targetSlotStr);
            }
        }, 350);
    }
};

/* ==========================================================================
   5. KHỞI CHẠY VÀ LẮNG NGHE STORAGE THỜI GIAN THỰC
   ========================================================================== */

document.addEventListener('DOMContentLoaded', function() {
    if (typeof syncStaffInventoryFromBackend === 'function') {
        syncStaffInventoryFromBackend();
    }
    // Render ngay lập tức từ cache/mặc định (0ms delay) để triệt tiêu vĩnh viễn tình trạng spinner quay
    if (typeof renderStaffEquipmentOrdersTable === 'function') {
        renderStaffEquipmentOrdersTable();
    }
    if (typeof renderStaffEquipmentReturnTable === 'function') {
        renderStaffEquipmentReturnTable();
    }

    syncStaffInventoryFromBackend();
    syncStaffEquipmentOrdersFromBackend();

    if (typeof syncWithClientStorage === 'function') {
        syncWithClientStorage();
    }
    if (typeof renderAppointmentsTable === 'function' && document.getElementById('appointmentListTableBody')) {
        renderAppointmentsTable();
    }
    if (typeof renderStaffNurseTable === 'function' && document.getElementById('nurseListTableBody')) {
        renderStaffNurseTable();
    }
    if (typeof loadStaffPatientSchedulesBoard === 'function') {
        loadStaffPatientSchedulesBoard();
    }

    // Kiểm tra nếu có Y tá báo bận chưa xử lý gần đây thì bật cảnh báo ngay
    try {
        const rawEm = localStorage.getItem('bbcare_emergency_nurse_event');
        if (rawEm) {
            const emData = JSON.parse(rawEm);
            const cleanC = String(emData.code || '').replace(/\s*\(Buổi.*?\)/i, '').replace(/#/g, '').trim();
            if (emData && (Date.now() - (emData.time || 0) < 24 * 60 * 60 * 1000)) {
                let isStillPending = true;
                try {
                    const rawAppts = localStorage.getItem('bbcare_appointments_db');
                    if (rawAppts) {
                        const apptsList = JSON.parse(rawAppts);
                        const match = apptsList.find(x => String(x.code || '').replace(/#/g, '').toLowerCase().includes(cleanC.toLowerCase()));
                        if (match && match.status !== 'PENDING_STAFF_REASSIGN' && !match.needBackupNurse) {
                            isStillPending = false;
                        }
                    }
                } catch(e) {}
                if (isStillPending) {
                    setTimeout(() => showStaffEmergencyAlertModal(emData), 450);
                }
            }
        }
    } catch(e) {}

    // Kiểm tra nếu có yêu cầu HỦY CA / HOÀN TIỀN từ khách hàng chưa xử lý thì bật cảnh báo ngay
    try {
        const rawCancel = localStorage.getItem('bbcare_appointment_cancelled_event');
        if (rawCancel) {
            const cancelData = JSON.parse(rawCancel);
            if (cancelData && (Date.now() - (cancelData.time || 0) < 24 * 60 * 60 * 1000)) {
                let isAlreadyRefunded = false;
                try {
                    const rawAppts = localStorage.getItem('bbcare_appointments_db');
                    if (rawAppts) {
                        const list = JSON.parse(rawAppts);
                        const cleanC = String(cancelData.code || '').replace(/#/g, '').trim().toLowerCase();
                        const match = list.find(x => String(x.code || '').replace(/#/g, '').trim().toLowerCase() === cleanC || String(x.id || '').toLowerCase() === cleanC);
                        if (match) {
                            if (match.refundStatus === 'REFUNDED') isAlreadyRefunded = true;
                            if (cancelData.dayIndex && Array.isArray(match.scheduleDays)) {
                                const dMatch = match.scheduleDays.find(d => Number(d.dayIndex) === Number(cancelData.dayIndex));
                                if (dMatch && dMatch.refundStatus === 'REFUNDED') isAlreadyRefunded = true;
                            }
                        }
                    }
                } catch(e) {}

                const cleanC = String(cancelData.code || '').replace(/\s*\(Buổi.*?\)/i, '').replace(/#/g, '').trim();
                const dayKey = cancelData.dayIndex ? ('_day_' + cancelData.dayIndex) : '_pkg';
                const dismissKey = 'bbcare_dismissed_cancel_' + cleanC.toLowerCase() + dayKey;
                const dismissedTime = sessionStorage.getItem(dismissKey);

                if (!isAlreadyRefunded && (!dismissedTime || Number(dismissedTime) !== Number(cancelData.time))) {
                    setTimeout(() => showStaffCancelAlertModal(cancelData, false), 600);
                }
            }
        }
    } catch(e) {}

    // renderStaffInventoryTable and renderStaffEquipmentOrdersTable are rendered via backend sync
    renderStaffEquipmentReturnTable();
    if (typeof updateStaffProductReviewsBadge === 'function') updateStaffProductReviewsBadge();

    window.addEventListener('storage', function(e) {
        if (e.key === 'bbcare_all_product_reviews' || e.key === 'bbcare_product_reviews_updated') {
            if (typeof renderStaffProductReviewsTable === 'function') renderStaffProductReviewsTable();
            if (typeof updateStaffProductReviewsBadge === 'function') updateStaffProductReviewsBadge();
        }
        if (e.key === 'bbcare_equipment_orders_v4' || e.key === 'bbcare_equipment_orders_v3' || e.key === 'bbcare_equipment_orders') {
            const list = getStoredEquipmentOrders();
            renderStaffEquipmentOrdersTable(list);
            renderStaffEquipmentReturnTable();
            if (typeof updateStaffProductReviewsBadge === 'function') updateStaffProductReviewsBadge();
        } else if (e.key === 'bbcare_new_order_event') {
            syncStaffEquipmentOrdersFromBackend();
        }
        if (e.key === 'bbcare_inventory_db_v3' || e.key === 'bbcare_inventory_db_v2' || e.key === 'bbcare_inventory_db' || e.key === 'bbcare_products_updated_event') {
            syncStaffInventoryFromBackend();
        }
        if (e.key === 'bbcare_emergency_nurse_event' && e.newValue) {
            try {
                const emData = JSON.parse(e.newValue);
                showStaffEmergencyAlertModal(emData);
                if (typeof syncStaffAppointmentsFromBackend === 'function') {
                    syncStaffAppointmentsFromBackend().then(() => {
                        if (typeof renderAppointmentsTable === 'function') renderAppointmentsTable();
                        if (typeof loadStaffPatientSchedulesBoard === 'function') loadStaffPatientSchedulesBoard();
                    });
                }
            } catch(err) {}
        }
        if (e.key === 'bbcare_appointment_cancelled_event') {
            try {
                if (e.newValue) {
                    const cancelData = JSON.parse(e.newValue);
                    if (typeof showStaffCancelAlertModal === 'function') {
                        showStaffCancelAlertModal(cancelData, true);
                    }
                }
            } catch(err) {}
        }
        if (e.key === 'bbcare_appointments_sync_trigger' || e.key === 'bbcare_live_nurse_request' || e.key === 'bbcare_feedbacks_db' || e.key === 'bbcare_feedback_updated_event' || e.key === 'bbcare_appointment_cancelled_event') {
            if (typeof syncStaffAppointmentsFromBackend === 'function') syncStaffAppointmentsFromBackend();
            if (typeof loadStaffPatientSchedulesBoard === 'function') loadStaffPatientSchedulesBoard();
            if (typeof renderAppointmentsTable === 'function') renderAppointmentsTable();
            if (typeof renderStaffFeedbacks === 'function') renderStaffFeedbacks();
            if (typeof loadStaffComplaints === 'function') loadStaffComplaints();
        }
    });

    if (typeof BroadcastChannel !== 'undefined') {
        const staffSyncChan = new BroadcastChannel('bbcare_nurse_sync');
        staffSyncChan.onmessage = function(ev) {
            if (ev.data && (ev.data.type === 'NURSE_EMERGENCY_REASSIGN' || ev.data.type === 'CUSTOMER_CHANGE_NURSE_REQUEST' || ev.data.isChangeNurseRequest)) {
                showStaffEmergencyAlertModal(ev.data);
                if (typeof syncStaffAppointmentsFromBackend === 'function') {
                    syncStaffAppointmentsFromBackend().then(() => {
                        if (typeof renderAppointmentsTable === 'function') renderAppointmentsTable();
                        if (typeof loadStaffPatientSchedulesBoard === 'function') loadStaffPatientSchedulesBoard();
                    });
                }
            } else if (ev.data && ev.data.type === 'APPOINTMENT_CANCELLED') {
                if (typeof showStaffCancelAlertModal === 'function') {
                    showStaffCancelAlertModal(ev.data, true);
                }
                if (typeof syncStaffAppointmentsFromBackend === 'function') {
                    syncStaffAppointmentsFromBackend().then(() => {
                        if (typeof renderAppointmentsTable === 'function') renderAppointmentsTable();
                        if (typeof loadStaffPatientSchedulesBoard === 'function') loadStaffPatientSchedulesBoard();
                    });
                }
            }
        };
    }

    setInterval(function() {
        syncStaffInventoryFromBackend();
        syncStaffEquipmentOrdersFromBackend();
        if (typeof syncStaffAppointmentsFromBackend === 'function') {
            syncStaffAppointmentsFromBackend().then(() => {
                if (typeof renderAppointmentsTable === 'function') renderAppointmentsTable();
                if (typeof loadStaffPatientSchedulesBoard === 'function') loadStaffPatientSchedulesBoard();
            });
        }
    }, 12000);
    console.log('[BBCare Staff] Cổng Nhân Viên Vận Hành: Đồng bộ tự động 12s với Khách Hàng & Y Tá.');
});


// =========================================================================
// BẢNG QUAN SÁT & ĐIỀU PHỐI LỊCH HẸN THEO TỪNG BỆNH NHÂN (ĐỒNG BỘ BACKEND)
// =========================================================================



let staffPatientBoardRawAppts = [];
let staffPatientBoardFilter = 'all';
let selectedPatientApptId = null;
let selectedTimelineDayFilter = 'all';

function formatTimelineDate(dateStr) {
    try {
        const d = new Date(dateStr + 'T00:00:00');
        if (isNaN(d.getTime())) return { dow: 'CA TRỰC', day: '--', month: '--' };
        const dows = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
        const dow = dows[d.getDay()];
        const day = String(d.getDate()).padStart(2, '0');
        const month = String(d.getMonth() + 1).padStart(2, '0');
        return { dow, day, month };
    } catch(e) {
        return { dow: 'CA TRỰC', day: '--', month: '--' };
    }
}

async function loadStaffPatientSchedulesBoard(forceReset = false) {
    if (forceReset) {
        selectedPatientApptId = null;
    }
    // Dọn dẹp ca hẹn bị kẹt BK-8616 nếu còn sót trong bộ nhớ
    try {
        const raw = localStorage.getItem('bbcare_appointments_db');
        if (raw) {
            let list = JSON.parse(raw);
            if (Array.isArray(list)) {
                const cleaned = list.filter(x => {
                    const c = String(x.code || x.id || '').replace(/#/g, '').trim();
                    return c !== 'BK-8616' && !c.includes('8616');
                });
                if (cleaned.length !== list.length) {
                    localStorage.setItem('bbcare_appointments_db', JSON.stringify(cleaned));
                }
            }
        }
        const emRaw = localStorage.getItem('bbcare_emergency_nurse_event');
        if (emRaw && emRaw.includes('8616')) {
            localStorage.removeItem('bbcare_emergency_nurse_event');
        }
    } catch (_) {}

    // 1. Render ngay lập tức từ bộ nhớ có sẵn để triệt tiêu spinner treo
    if (staffPatientBoardRawAppts.length === 0 && typeof STAFF_APPOINTMENTS_DATA !== 'undefined' && Array.isArray(STAFF_APPOINTMENTS_DATA)) {
        const seen = new Set();
        staffPatientBoardRawAppts = STAFF_APPOINTMENTS_DATA.filter(a => {
            const st = String(a.status || '').toLowerCase();
            if (st.includes('cancel') || st.includes('huy')) return false;
            const key = a.code || String(a.id);
            if (String(key).includes('8616')) return false;
            if (seen.has(key)) return false;
            seen.add(key);
            return true;
        });
    }

    const listView = document.getElementById('staffPatientListView');
    const detailView = document.getElementById('staffPatientDetailView');
    if (selectedPatientApptId) {
        if (listView) {
            listView.style.setProperty('display', 'none', 'important');
            listView.classList.add('is-hidden');
        }
        if (detailView) {
            detailView.style.setProperty('display', 'block', 'important');
            detailView.classList.remove('is-hidden');
        }
        renderStaffPatientScheduleDetail(selectedPatientApptId);
    } else {
        if (listView) {
            listView.style.setProperty('display', 'flex', 'important');
            listView.classList.remove('is-hidden');
        }
        if (detailView) {
            detailView.style.setProperty('display', 'none', 'important');
            detailView.classList.add('is-hidden');
        }
    }
    renderStaffPatientBoardList();

    // 2. Fetch dữ liệu mới nhất từ SQL Server
    try {
        const res = await fetch('/api/appointments');
        if (res.ok) {
            const data = await res.json() || [];
            const seenCodes = new Set();
            staffPatientBoardRawAppts = data.filter(a => {
                const st = String(a.status || '').toLowerCase();
                if (st.includes('cancel') || st.includes('huy')) return false;
                const key = a.code || String(a.id);
                if (String(key).includes('8616')) return false;
                if (seenCodes.has(key)) return false;
                seenCodes.add(key);
                return true;
            });
            if (selectedPatientApptId) {
                renderStaffPatientScheduleDetail(selectedPatientApptId);
            } else {
                renderStaffPatientBoardList();
            }
        }
    } catch (e) {
        console.warn('Lỗi tải danh sách ca bệnh nhân:', e);
    }

    if (typeof renderStaffPendingAppointmentsNotification === 'function') {
        renderStaffPendingAppointmentsNotification(staffPatientBoardRawAppts);
    }
}
window.loadStaffPatientSchedulesBoard = loadStaffPatientSchedulesBoard;

function backToStaffPatientList() {
    selectedPatientApptId = null;
    selectedTimelineDayFilter = 'all';
    const listView = document.getElementById('staffPatientListView');
    const detailView = document.getElementById('staffPatientDetailView');
    if (listView) {
        listView.style.setProperty('display', 'flex', 'important');
        listView.classList.remove('is-hidden');
    }
    if (detailView) {
        detailView.style.setProperty('display', 'none', 'important');
        detailView.classList.add('is-hidden');
    }
    renderStaffPatientBoardList();
    if (typeof renderStaffPendingAppointmentsNotification === 'function') {
        renderStaffPendingAppointmentsNotification(staffPatientBoardRawAppts);
    }
    const tabEl = document.getElementById('tab-patient-schedules');
    if (tabEl) tabEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
window.backToStaffPatientList = backToStaffPatientList;

function filterStaffTimelineDate(dateStr) {
    selectedTimelineDayFilter = dateStr || 'all';
    if (selectedPatientApptId) {
        renderStaffPatientScheduleDetail(selectedPatientApptId);
    }
}
window.filterStaffTimelineDate = filterStaffTimelineDate;

function navigateStaffTimelineDay(direction) {
    const appt = staffPatientBoardRawAppts.find(a => String(a.id) === String(selectedPatientApptId));
    if (!appt) return;
    const days = parseApptDaysList(appt);
    if (!days || days.length === 0) return;

    if (selectedTimelineDayFilter === 'all') {
        if (direction > 0) {
            filterStaffTimelineDate(days[0].date);
        } else {
            filterStaffTimelineDate(days[days.length - 1].date);
        }
        return;
    }

    const curIdx = days.findIndex(d => d.date === selectedTimelineDayFilter);
    if (curIdx === -1) {
        filterStaffTimelineDate(days[0].date);
        return;
    }

    let nextIdx = curIdx + direction;
    if (nextIdx < 0) nextIdx = days.length - 1;
    if (nextIdx >= days.length) nextIdx = 0;

    filterStaffTimelineDate(days[nextIdx].date);
}
window.navigateStaffTimelineDay = navigateStaffTimelineDay;

function setStaffPatientBoardFilter(mode) {
    staffPatientBoardFilter = mode || 'all';
    const btnAll = document.getElementById('spbFilterAll');
    const btnNeed = document.getElementById('spbFilterNeed');
    if (btnAll && btnNeed) {
        if (staffPatientBoardFilter === 'all') {
            btnAll.style.background = '#0284c7'; btnAll.style.color = '#fff'; btnAll.style.borderColor = '#0284c7';
            btnNeed.style.background = '#f8fafc'; btnNeed.style.color = '#475569'; btnNeed.style.borderColor = '#e2e8f0';
        } else {
            btnNeed.style.background = '#0284c7'; btnNeed.style.color = '#fff'; btnNeed.style.borderColor = '#0284c7';
            btnAll.style.background = '#f8fafc'; btnAll.style.color = '#475569'; btnAll.style.borderColor = '#e2e8f0';
        }
    }
    renderStaffPatientBoardList();
            if (typeof renderStaffPendingAppointmentsNotification === 'function') {
                renderStaffPendingAppointmentsNotification(staffPatientBoardRawAppts);
            }
}
window.setStaffPatientBoardFilter = setStaffPatientBoardFilter;

function parseApptDaysList(appt) {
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
        const nName = (appt.nurse && appt.nurse.fullName) ? appt.nurse.fullName : 'Chờ điều phối';
        days = [{
            dayIndex: 1,
            date: appt.appointmentDate || '2026-10-14',
            slot: appt.timeSlot || '07:00 – 12:00',
            nurseId: nId,
            nurseName: nName,
            status: appt.status || 'pending'
        }];
    }
    return days;
}

function hasUnassignedDayInAppt(appt) {
    if (!appt) return false;
    const st = String(appt.status || '').toLowerCase();
    if (st === 'cancelled' || st === 'da_huy') return false;
    if (st === 'pending') return true;
    if (!appt.nurse) return true;
    const days = parseApptDaysList(appt);
    return days.some(d => {
        const isCancelled = (String(d.status || '').toUpperCase() === 'CANCELLED' || String(d.status || '').toLowerCase() === 'da_huy');
        if (isCancelled) return false;
        return !d.nurseId || d.nurseId === 'auto' || d.nurseId === 'none' || String(d.status || '').toLowerCase() === 'pending';
    });
}

function renderStaffPatientBoardList() {
    const container = document.getElementById('staffPatientBoardListContainer');
    if (!container) return;
    const q = ((document.getElementById('staffPatientBoardSearch') || {}).value || '').toLowerCase().trim();

    let list = staffPatientBoardRawAppts.filter(a => {
        if (staffPatientBoardFilter === 'unassigned' && !hasUnassignedDayInAppt(a)) return false;
        if (!q) return true;
        const pName = (a.patientName || '').toLowerCase();
        const code = (a.code || '').toLowerCase();
        const phone = (a.patientPhone || '').toLowerCase();
        return pName.includes(q) || code.includes(q) || phone.includes(q);
    });

    // Ưu tiên đưa ca Y tá báo bận lên ĐẦU TIÊN để Staff xử lý ngay
    list.sort((a, b) => {
        const aEmerg = (String(a.status || '').toUpperCase() === 'PENDING_STAFF_REASSIGN') || a.needBackupNurse || (a.reason && a.reason.includes('BÁO BẬN'));
        const bEmerg = (String(b.status || '').toUpperCase() === 'PENDING_STAFF_REASSIGN') || b.needBackupNurse || (b.reason && b.reason.includes('BÁO BẬN'));
        if (aEmerg && !bEmerg) return -1;
        if (!aEmerg && bEmerg) return 1;
        return 0;
    });

    if (list.length === 0) {
        container.innerHTML = '<div style="text-align:center; padding: 40px 10px; color: #64748b; font-size: 13.5px; grid-column: 1 / -1;">Không có hồ sơ đặt ca phù hợp</div>';
        return;
    }

    container.innerHTML = list.map(a => {
        const days = parseApptDaysList(a);
        const needAssign = hasUnassignedDayInAppt(a);
        const isEmergency = (String(a.status || '').toUpperCase() === 'PENDING_STAFF_REASSIGN') || a.needBackupNurse || (a.reason && a.reason.includes('BÁO BẬN'));
        const isPending = (String(a.status || '').toLowerCase() === 'pending');

        // Tìm thông tin y tá mà khách chọn hoặc được gán
        const reqNurse = a.nurse || (days.find(d => d.nurseId && d.nurseId !== 'auto' && d.nurseId !== 'none') || {});
        let reqNurseName = reqNurse.fullName || reqNurse.name || reqNurse.nurseName || '';
        if (!reqNurseName && reqNurse.id && typeof STAFF_NURSES_LIST !== 'undefined') {
            const foundN = STAFF_NURSES_LIST.find(x => x.key === reqNurse.id || x.id === reqNurse.id);
            if (foundN) reqNurseName = foundN.name;
        }
        const hasReqNurse = Boolean(reqNurseName && reqNurseName !== 'Chờ điều phối');

        const waitInfo = getApptWaitInfo(a.createdAt, needAssign);
        const bookingTimeStr = formatApptBookingTime(a.createdAt);

        return `
        <div onclick="selectStaffPatientAppointment(${a.id})"
             onmouseenter="this.style.borderColor='${isEmergency ? '#dc2626' : '#0284c7'}'; this.style.transform='translateY(-3px)'; this.style.boxShadow='0 8px 20px ${isEmergency ? 'rgba(220,38,38,0.2)' : 'rgba(2,132,199,0.12)'}';"
             onmouseleave="this.style.borderColor='${isEmergency ? '#ef4444' : (needAssign ? '#fde68a' : '#e2e8f0')}'; this.style.transform='none'; this.style.boxShadow='${isEmergency ? '0 4px 14px rgba(220,38,38,0.1)' : '0 3px 10px rgba(15,23,42,0.04)'}';"
             style="cursor:pointer; padding:18px 20px; border-radius:14px; border:1.5px solid ${isEmergency ? '#ef4444' : (needAssign ? '#fde68a' : '#e2e8f0')}; background:${isEmergency ? '#fff5f5' : (needAssign ? '#fffdf7' : '#fff')}; box-shadow:${isEmergency ? '0 4px 14px rgba(220,38,38,0.1)' : '0 3px 10px rgba(15,23,42,0.04)'}; transition:all 0.2s; display:flex; flex-direction:column; justify-content:space-between;">
            <div>
                ${isEmergency ? (() => {
                    const isCustReq = Boolean(a.isChangeNurseRequest || a.changeNurseReason || (a.reason && (a.reason.includes('Khách') || a.reason.includes('Gia đình') || a.reason.includes('đổi y tá'))));
                    return `
                    <div style="margin-bottom:8px; padding:5px 10px; background:${isCustReq ? '#eff6ff' : '#fee2e2'}; border:1px solid ${isCustReq ? '#bfdbfe' : '#fca5a5'}; border-radius:8px; display:flex; align-items:center; justify-content:space-between; gap:6px;">
                        <span style="font-size:11.5px; font-weight:800; color:${isCustReq ? '#0369a1' : '#b91c1c'}; display:inline-flex; align-items:center; gap:5px;">
                            <i class="${isCustReq ? 'fa-solid fa-user-pen' : 'fa-solid fa-triangle-exclamation'}"></i> ${isCustReq ? 'KHÁCH YÊU CẦU ĐỔI Y TÁ' : 'Y TÁ BÁO BẬN - CẦN ĐỔI NGAY'}
                        </span>
                        <span style="background:${isCustReq ? '#0284c7' : '#dc2626'}; color:#fff; font-size:10px; font-weight:900; padding:1px 6px; border-radius:99px;">${isCustReq ? 'ĐỔI Y TÁ' : 'GẤP'}</span>
                    </div>`;
                })() : ''}
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
                    <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                        <span style="font-size:12.5px; font-weight:800; color:#0284c7; background:#e0f2fe; padding:2px 10px; border-radius:99px;">${a.code || ('#BK-' + a.id)}</span>
                        ${renderSpbPaymentPill(a, days)}
                        <span style="font-size:12px; font-weight:800; color:#b91c1c; background:#fee2e2; border:1px solid #fecaca; padding:2px 9px; border-radius:99px; display:inline-flex; align-items:center; gap:4px;">
                            <i class="fa-solid fa-coins" style="color:#d97706;"></i> ${(Number(a.price || (days.length > 0 ? days.length * 400000 : 400000))).toLocaleString('vi-VN')} VNĐ
                        </span>
                    </div>
                    ${waitInfo.badgeHtml}
                </div>
                <div style="font-size:16px; font-weight:800; color:#0f172a; margin-bottom:6px;">${a.patientName || 'Bệnh nhân'}</div>
                <div style="font-size:13px; color:#475569; display:flex; flex-direction:column; gap:4px; margin-bottom:8px;">
                    <span><i class="fa-solid fa-phone" style="color:#0284c7; width:16px;"></i> ${a.patientPhone || 'Chưa có SĐT'}</span>
                    <span><i class="fa-solid fa-location-dot" style="color:#ef4444; width:16px;"></i> ${a.patientAddress || a.address || 'Đà Nẵng'}</span>
                    <span><i class="fa-solid fa-notes-medical" style="color:#059669; width:16px;"></i> ${a.serviceName || a.serviceType || 'Chăm sóc y tế tại nhà'}</span>
                    <span><i class="fa-solid fa-money-bill-wave" style="color:#16a34a; width:16px;"></i> Giá tiền ca đặt: <strong style="color:#dc2626; font-size:13.5px;">${(Number(a.price || (days.length > 0 ? days.length * 400000 : 400000))).toLocaleString('vi-VN')} VNĐ</strong></span>
                </div>

                <!-- HIỂN THỊ Y TÁ ĐANG ĐƯỢC XÉT DUYỆT GÁN / ĐÃ GÁN -->
                ${hasReqNurse ? `
                    <div style="margin-bottom:12px; padding:7px 10px; background:${isPending ? '#eff6ff' : '#f0fdf4'}; border:1px solid ${isPending ? '#93c5fd' : '#bbf7d0'}; border-radius:8px; display:flex; align-items:center; justify-content:space-between; gap:6px;">
                        <span style="font-size:12px; font-weight:700; color:${isPending ? '#1e40af' : '#15803d'}; display:inline-flex; align-items:center; gap:5px;">
                            <i class="fa-solid fa-user-nurse" style="color:${isPending ? '#0284c7' : '#16a34a'};"></i> ${isPending ? 'Khách chọn: ' : 'ĐD phụ trách: '}<strong>${reqNurseName}</strong>
                        </span>
                        <span style="background:${isPending ? '#fef3c7' : '#dcfce7'}; color:${isPending ? '#b45309' : '#15803d'}; border:1px solid ${isPending ? '#fde68a' : '#86efac'}; font-size:10.5px; font-weight:800; padding:1.5px 7px; border-radius:99px;">
                            ${isPending ? 'Chờ duyệt' : 'Đã chốt'}
                        </span>
                    </div>
                ` : `
                    <div style="margin-bottom:12px; padding:7px 10px; background:#fffbeb; border:1px solid #fde68a; border-radius:8px; display:flex; align-items:center; justify-content:space-between; gap:6px;">
                        <span style="font-size:12px; font-weight:700; color:#b45309; display:inline-flex; align-items:center; gap:5px;">
                            <i class="fa-solid fa-wand-magic-sparkles" style="color:#d97706;"></i> Ghép ca tự động (Chờ Staff gán)
                        </span>
                    </div>
                `}
            </div>
            <div>
                <div style="font-size:11.5px; color:#64748b; margin-bottom:8px; display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:4px;">
                    <span><i class="fa-regular fa-clock" style="color:#0284c7;"></i> Đặt lúc: <strong>${bookingTimeStr}</strong></span>
                    ${isPending ? `<span style="color:#b45309; font-weight:750;">Đang chờ xử lý</span>` : ''}
                </div>
                <div style="padding-top:10px; border-top:1px solid #f1f5f9; display:flex; justify-content:space-between; align-items:center; gap:8px;">
                    <span style="font-size:12.5px; font-weight:700; color:#64748b;"><i class="fa-solid fa-calendar-days"></i> Gói ${days.length} buổi</span>
                    <div style="display:flex; align-items:center; gap:8px;">
                        ${isEmergency ? `
                            <button type="button" onclick="event.stopPropagation(); selectStaffPatientAppointment(${a.id})"
                                    style="background:linear-gradient(135deg, #ef4444, #b91c1c); color:#fff; border:none; padding:5px 12px; border-radius:7px; font-size:12px; font-weight:800; cursor:pointer; display:inline-flex; align-items:center; gap:4px; box-shadow:0 2px 6px rgba(220,38,38,0.25);">
                                <i class="fa-solid fa-arrows-rotate"></i> Đổi ĐD ngay
                            </button>
                        ` : (isPending ? `
                            <button type="button" onclick="event.stopPropagation(); staffDirectlyApproveAndAssignAppt('${a.id || a.code}')"
                                    title="Staff duyệt và gán chính thức ca trực này cho ${reqNurseName || 'Điều dưỡng'}"
                                    style="background:linear-gradient(135deg, #0284c7, #0369a1); color:#fff; border:none; padding:5px 12px; border-radius:7px; font-size:12px; font-weight:700; cursor:pointer; display:inline-flex; align-items:center; gap:4px; box-shadow:0 2px 6px rgba(2,132,199,0.25);">
                                <i class="fa-solid fa-circle-check"></i> Gán luôn
                            </button>
                        ` : '')}
                        <span style="font-size:12px; font-weight:700; color:#0284c7; display:inline-flex; align-items:center; gap:4px;">Xem lộ trình <i class="fa-solid fa-arrow-right"></i></span>
                    </div>
                </div>
            </div>
        </div>`;
    }).join('');
}
window.renderStaffPatientBoardList = renderStaffPatientBoardList;

async function staffDeletePatientAppointment(apptId, apptCode) {
    const cleanC = String(apptCode || apptId || '').replace(/#/g, '').trim();
    if (!confirm(`Bạn có chắc chắn muốn xóa vĩnh viễn ca hẹn #${cleanC} này?`)) return;

    // 1. Gọi API Backend xóa
    try {
        await fetch('/api/appointments/code/' + encodeURIComponent(cleanC), { method: 'DELETE' });
    } catch (e) {
        console.warn('Lỗi gọi API xóa ca hẹn:', e);
    }
    if (apptId) {
        try {
            await fetch('/api/appointments/' + encodeURIComponent(apptId), { method: 'DELETE' });
        } catch (_) {}
    }

    // 2. Xóa khỏi localStorage bbcare_appointments_db
    try {
        const raw = localStorage.getItem('bbcare_appointments_db');
        if (raw) {
            let list = JSON.parse(raw);
            list = list.filter(x => {
                const c = String(x.code || x.id || '').replace(/#/g, '').trim();
                return c !== cleanC && String(x.id) !== String(apptId);
            });
            localStorage.setItem('bbcare_appointments_db', JSON.stringify(list));
        }
        const emRaw = localStorage.getItem('bbcare_emergency_nurse_event');
        if (emRaw && emRaw.includes(cleanC)) {
            localStorage.removeItem('bbcare_emergency_nurse_event');
        }
    } catch (_) {}

    // 3. Xóa khỏi staffPatientBoardRawAppts và STAFF_APPOINTMENTS_DATA
    if (typeof staffPatientBoardRawAppts !== 'undefined' && Array.isArray(staffPatientBoardRawAppts)) {
        staffPatientBoardRawAppts = staffPatientBoardRawAppts.filter(x => {
            const c = String(x.code || x.id || '').replace(/#/g, '').trim();
            return c !== cleanC && String(x.id) !== String(apptId);
        });
    }
    if (typeof STAFF_APPOINTMENTS_DATA !== 'undefined' && Array.isArray(STAFF_APPOINTMENTS_DATA)) {
        STAFF_APPOINTMENTS_DATA = STAFF_APPOINTMENTS_DATA.filter(x => {
            const c = String(x.code || x.id || '').replace(/#/g, '').trim();
            return c !== cleanC && String(x.id) !== String(apptId);
        });
    }

    // 4. Render lại giao diện
    renderStaffPatientBoardList();
    if (typeof renderAppointmentsTable === 'function') renderAppointmentsTable();

    // 5. Bắn trigger đồng bộ
    localStorage.setItem('bbcare_appointments_sync_trigger', Date.now());
    if (typeof showToast === 'function') {
        showToast(`Đã xóa vĩnh viễn ca hẹn #${cleanC}!`, 'success');
    }
}
window.staffDeletePatientAppointment = staffDeletePatientAppointment;

function selectStaffPatientAppointment(apptId) {
    selectedPatientApptId = apptId;
    selectedTimelineDayFilter = 'all';
    const listView = document.getElementById('staffPatientListView');
    const detailView = document.getElementById('staffPatientDetailView');
    if (listView) {
        listView.style.setProperty('display', 'none', 'important');
        listView.classList.add('is-hidden');
    }
    if (detailView) {
        detailView.style.setProperty('display', 'block', 'important');
        detailView.classList.remove('is-hidden');
    }
    renderStaffPatientScheduleDetail(apptId);
    const tabEl = document.getElementById('tab-patient-schedules');
    if (tabEl) tabEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
window.selectStaffPatientAppointment = selectStaffPatientAppointment;

function renderStaffPatientScheduleDetail(apptId) {
    const card = document.getElementById('staffPatientScheduleDetailCard');
    if (!card) return;

    if (!apptId) {
        card.innerHTML = `
            <div style="padding: 60px 24px; text-align: center; color: #64748b;">
                <div style="width: 64px; height: 64px; border-radius: 16px; background: #e0f2fe; color: #0284c7; display: flex; align-items: center; justify-content: center; font-size: 28px; margin: 0 auto 16px auto; box-shadow: 0 4px 14px rgba(2, 132, 199, 0.1);">
                    <i class="fa-solid fa-address-book"></i>
                </div>
                <h4 style="margin: 0 0 6px 0; font-size: 16px; font-weight: 800; color: #0f172a;">Chưa chọn hồ sơ bệnh nhân</h4>
                <p style="margin: 0; font-size: 13px; color: #64748b; max-width: 360px; margin: 0 auto;">Vui lòng nhấn chọn một hồ sơ ở danh sách bên ngoài để xem tiến trình và phân công điều dưỡng.</p>
            </div>
        `;
        return;
    }

    const appt = staffPatientBoardRawAppts.find(a => String(a.id) === String(apptId) || (a.code && a.code.replace(/#/g, '').toLowerCase() === String(apptId).replace(/#/g, '').toLowerCase()));
    if (!appt) {
        card.innerHTML = `<div style="padding: 40px; text-align:center; color:#94a3b8;">Không tìm thấy ca hẹn</div>`;
        return;
    }

    const safeApptArg = appt.id ? String(appt.id) : (appt.code ? String(appt.code) : '');
    const days = parseApptDaysList(appt);

    // Tự động tìm và gợi ý sẵn Điều dưỡng phù hợp (ƯU TIÊN 1 ĐIỀU DƯỠNG DUY NHẤT RẢNH 100% CẢ GÓI)
    const fullPkgNurse = getBestNurseForFullPackage(appt, days, safeApptArg);
    let unassignedCount = 0;
    days.forEach(d => {
        const isCancelled = (String(d.status || '').toUpperCase() === 'CANCELLED' || String(d.status || '').toLowerCase() === 'da_huy');
        if (isCancelled) return;
        const nId = d.nurseId || (appt.nurse ? appt.nurse.id : 'auto');
        if (!nId || nId === 'auto' || nId === 'none') {
            unassignedCount++;
            if (fullPkgNurse) {
                // Đề xuất duy nhất 1 y tá xuyên suốt toàn bộ các buổi trong gói
                d.suggestedNurseId = fullPkgNurse.key;
                d.suggestedNurseName = fullPkgNurse.name;
                d.suggestedNursePhone = fullPkgNurse.phone;
                d.suggestedNurseTitle = fullPkgNurse.spec;
                d.suggestedNurseAvatar = fullPkgNurse.avatar;
                d.isBusy = false;
            } else {
                // Bất khả kháng mới ghép ca lẻ từng buổi
                const sug = getBestSuggestedNurseForDay(appt, d);
                d.suggestedNurseId = sug.key;
                d.suggestedNurseName = sug.name;
                d.suggestedNursePhone = sug.phone;
                d.suggestedNurseTitle = sug.spec;
                d.suggestedNurseAvatar = sug.avatar;
                d.isBusy = sug.isBusy;
            }
        }
    });

    const waitInfo = getApptWaitInfo(appt.createdAt, unassignedCount > 0);
    const bookingTimeStr = formatApptBookingTime(appt.createdAt);

    // Lọc danh sách buổi hiển thị theo selectedTimelineDayFilter
    const isFiltered = (selectedTimelineDayFilter && selectedTimelineDayFilter !== 'all');
    const displayDays = isFiltered 
        ? days.filter(d => d.date === selectedTimelineDayFilter)
        : days;

    // Render các Tab ngày nhanh (Day Chips)
    const isAllAct = (selectedTimelineDayFilter === 'all');
    const allTabHtml = `
        <button type="button" onclick="filterStaffTimelineDate('all')"
                style="padding:6px 14px; border-radius:8px; border:1px solid ${isAllAct ? '#0284c7' : '#cbd5e1'}; background:${isAllAct ? '#0284c7' : '#fff'}; color:${isAllAct ? '#fff' : '#334155'}; font-size:12.5px; font-weight:700; cursor:pointer; transition:all 0.15s; white-space:nowrap;">
            Tất cả (${days.length})
        </button>
    `;

    const daysTabsHtml = days.map((d, i) => {
        const isAct = (selectedTimelineDayFilter === d.date);
        const isDayCancelled = (String(d.status || '').toUpperCase() === 'CANCELLED' || String(d.status || '').toLowerCase() === 'da_huy');
        const nId = d.nurseId || (appt.nurse ? appt.nurse.id : 'auto');
        const isUnassigned = !nId || nId === 'auto' || nId === 'none';
        const dObj = formatTimelineDate(d.date);
        const dotColor = isDayCancelled ? '#ef4444' : (isUnassigned ? '#f59e0b' : '#10b981');
        const labelText = isDayCancelled ? `Buổi ${i + 1} (Đã hủy)` : `Buổi ${i + 1} (${dObj.dow} ${dObj.day}/${dObj.month})`;

        return `
        <button type="button" onclick="filterStaffTimelineDate('${d.date}')"
                style="padding:6px 14px; border-radius:8px; border:1px solid ${isAct ? (isDayCancelled ? '#ef4444' : '#0284c7') : (isDayCancelled ? '#fecaca' : '#e2e8f0')}; background:${isAct ? (isDayCancelled ? '#ef4444' : '#0284c7') : (isDayCancelled ? '#fef2f2' : '#fff')}; color:${isAct ? '#fff' : (isDayCancelled ? '#b91c1c' : '#334155')}; font-size:12.5px; font-weight:700; cursor:pointer; display:inline-flex; align-items:center; gap:6px; transition:all 0.15s; white-space:nowrap;">
            <span style="width:7px; height:7px; border-radius:50%; background:${isAct ? '#fff' : dotColor}; display:inline-block;"></span>
            <span>${labelText}</span>
        </button>`;
    }).join('');

    const timelineItemsHtml = displayDays.map((d, idx) => {
        const actualIdx = days.findIndex(x => x.date === d.date && x.slot === d.slot);
        const realIdx = actualIdx >= 0 ? actualIdx : idx;
        const nId = d.nurseId || (appt.nurse ? appt.nurse.id : 'auto');
        const isDayCancelled = (String(d.status || '').toUpperCase() === 'CANCELLED' || String(d.status || '').toLowerCase() === 'da_huy');
        const hasExplicitNurse = Boolean(nId && nId !== 'auto' && nId !== 'none');
        const isDayPending = !isDayCancelled && ((String(appt.status || '').toLowerCase() === 'pending') || !hasExplicitNurse || (String(d.status || '').toLowerCase() === 'pending'));

        let nurseDisplay = d.nurseName || (appt.nurse ? appt.nurse.fullName : '');
        if (hasExplicitNurse && typeof STAFF_NURSES_LIST !== 'undefined') {
            const foundN = STAFF_NURSES_LIST.find(x => x.key === nId || x.id === nId);
            if (foundN) nurseDisplay = foundN.name;
        }

        const targetNurseKey = hasExplicitNurse ? nId : (d.suggestedNurseId || (appt.nurse ? appt.nurse.id : 'hong'));
        const targetNurseName = (hasExplicitNurse ? nurseDisplay : (d.suggestedNurseName || (appt.nurse ? appt.nurse.fullName : 'ĐD. Nguyễn Thị Ánh Hồng'))) || 'ĐD. Nguyễn Thị Ánh Hồng';

        const dateObj = formatTimelineDate(d.date);

        let actionColHtml = '';
        if (isDayCancelled) {
            actionColHtml = `
                <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                    <span style="background:#fee2e2; color:#b91c1c; border:1px solid #fca5a5; font-size:12px; font-weight:800; padding:6px 14px; border-radius:99px; display:inline-flex; align-items:center; gap:6px;">
                        <i class="fa-solid fa-ban"></i> ĐÃ HỦY BUỔI NÀY ${d.refundAmount ? `· Chờ hoàn ${Number(d.refundAmount).toLocaleString()}đ` : ''}
                    </span>
                    ${d.refundAmount ? `
                    <button type="button" onclick="openStaffRefundModal('${safeApptArg}')"
                            style="padding:6px 14px; border-radius:8px; background:linear-gradient(135deg, #ef4444, #dc2626); border:none; color:#fff; font-size:12px; font-weight:700; cursor:pointer; display:inline-flex; align-items:center; gap:5px; box-shadow:0 2px 6px rgba(239,68,68,0.25);"
                            title="Mở bảng hoàn tiền cho ca này">
                        <i class="fa-solid fa-receipt"></i> Hoàn tiền ngay
                    </button>` : ''}
                </div>
            `;
        } else if (isDayPending) {
            const isSugBusy = Boolean(d.isBusy);
            const badgeHtml = isSugBusy 
                ? `<span style="background:#fee2e2; color:#b91c1c; font-size:10px; font-weight:700; padding:1px 6px; border-radius:8px;">🔴 Kín lịch</span>`
                : `<span style="background:#fef3c7; color:#b45309; font-size:10px; font-weight:700; padding:1px 6px; border-radius:8px;">⏳ Chờ duyệt</span>`;

            actionColHtml = `
                <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                    <div style="display:inline-flex; align-items:center; gap:7px; padding:6px 14px; border-radius:99px; background:#eff6ff; border:1.5px solid #0284c7; color:#0369a1; font-size:12.5px; font-weight:800;">
                        <i class="fa-solid fa-user-nurse" style="color:#0284c7;"></i>
                        <span>${hasExplicitNurse ? 'Khách chọn: ' : 'Đang xét duyệt gán: '}<strong>${targetNurseName}</strong></span>
                        ${badgeHtml}
                    </div>
                    ${renderTimelineSessionPayChip(safeApptArg, realIdx + 1, getStaffPaymentPlan(safeApptArg, appt))}
                    <button type="button" onclick="confirmSingleSuggestedDay('${safeApptArg}', ${realIdx}, '${targetNurseKey}', '${targetNurseName}')"
                            style="padding:7px 14px; border-radius:8px; background:linear-gradient(135deg, #0284c7, #0369a1); border:none; color:#fff; font-size:12px; font-weight:700; cursor:pointer; display:inline-flex; align-items:center; gap:5px; box-shadow:0 2px 6px rgba(2,132,199,0.25);"
                            title="Staff ấn gán luôn ca trực buổi này cho ${targetNurseName}">
                        <i class="fa-solid fa-circle-check"></i> Gán luôn
                    </button>
                    <button type="button" onclick="openSmartDayAssignModal('${safeApptArg}', ${realIdx}, '${d.date}', '${(d.slot || appt.timeSlot || '').replace(/'/g, '')}')"
                            style="padding:7px 12px; border-radius:8px; border:1px solid #cbd5e1; background:#fff; color:#334155; font-size:12px; font-weight:700; cursor:pointer; display:inline-flex; align-items:center; gap:4px; transition:all .15s;">
                        <i class="fa-solid fa-arrows-rotate"></i> Đổi Y tá
                    </button>
                </div>
            `;
        } else {
            actionColHtml = `
                <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                    <div style="display:inline-flex; align-items:center; gap:8px; padding:6px 16px; border-radius:99px; background:#f0fdf4; border:1px solid #bbf7d0; color:#15803d; font-size:12.5px; font-weight:700;">
                        <i class="fa-solid fa-circle-check" style="color:#16a34a;"></i> ${nurseDisplay} (Đã chốt)
                    </div>
                    ${renderTimelineSessionPayChip(safeApptArg, realIdx + 1, getStaffPaymentPlan(safeApptArg, appt))}
                    <button type="button" onclick="openSmartDayAssignModal('${safeApptArg}', ${realIdx}, '${d.date}', '${(d.slot || appt.timeSlot || '').replace(/'/g, '')}')"
                            style="padding:7px 14px; border-radius:8px; border:1px solid #cbd5e1; background:#fff; color:#334155; font-size:12px; font-weight:700; cursor:pointer; display:inline-flex; align-items:center; gap:5px; transition:all 0.15s;">
                        <i class="fa-solid fa-arrows-rotate"></i> Đổi Y tá
                    </button>
                </div>
            `;
        }

        const cardBg = isDayCancelled ? '#f8fafc' : '#fff';
        const cardBorder = isDayCancelled ? '1.5px dashed #fca5a5' : (isDayPending ? '#bae6fd' : '#e2e8f0');
        const dateBadgeBorder = isDayCancelled ? '#fca5a5' : '#bae6fd';
        const dateBadgeHeaderBg = isDayCancelled ? '#ef4444' : '#0284c7';
        const numColor = isDayCancelled ? '#94a3b8' : '#0f172a';

        return `
        <div style="position:relative; z-index:1; display:flex; align-items:stretch; gap:18px; opacity:${isDayCancelled ? '0.85' : '1'};">
            <!-- CỘT BÊN TRÁI: KHỐI LỊCH MINI (DATE BADGE) -->
            <div style="width:72px; min-width:72px; background:#fff; border:1.5px solid ${dateBadgeBorder}; border-radius:12px; text-align:center; overflow:hidden; box-shadow:0 3px 10px rgba(2,132,199,0.08); display:flex; flex-direction:column; justify-content:space-between;">
                <div style="background:${dateBadgeHeaderBg}; color:#fff; font-size:11.5px; font-weight:800; padding:4px 0; letter-spacing:0.5px;">${dateObj.dow}</div>
                <div style="padding:6px 0 6px 0; flex:1; display:flex; flex-direction:column; justify-content:center;">
                    <div style="font-size:22px; font-weight:900; color:${numColor}; line-height:1;">${dateObj.day}</div>
                    <div style="font-size:11.5px; font-weight:700; color:#64748b; margin-top:3px;">Th.${dateObj.month}</div>
                </div>
            </div>

            <!-- CỘT BÊN PHẢI: CARD CHI TIẾT BUỔI TRỰC -->
            <div style="flex:1; background:${cardBg}; border:${cardBorder}; border-radius:14px; padding:16px 20px; box-shadow:0 2px 8px rgba(15,23,42,0.03); display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:14px;">
                <div>
                    <div style="display:flex; align-items:center; gap:8px; margin-bottom:5px;">
                        <span style="font-size:11.5px; font-weight:800; color:${isDayCancelled ? '#b91c1c' : '#0284c7'}; background:${isDayCancelled ? '#fee2e2' : '#e0f2fe'}; padding:2px 8px; border-radius:6px;">Buổi ${realIdx + 1}</span>
                        <span style="font-size:14px; font-weight:800; color:${isDayCancelled ? '#64748b; text-decoration:line-through;' : '#0f172a;'}"><i class="fa-regular fa-clock" style="color:${isDayCancelled ? '#94a3b8' : '#0284c7'};"></i> ${d.slot || appt.timeSlot || '07:00 – 12:00'}</span>
                        ${isDayCancelled ? `<span style="font-size:11px; font-weight:800; color:#dc2626; background:#fef2f2; border:1px solid #fecaca; padding:1px 6px; border-radius:4px;">ĐÃ HỦY BUỔI</span>` : ''}
                    </div>
                    <div style="font-size:12.5px; color:#64748b;">${appt.serviceName || appt.serviceType || 'Chăm sóc điều dưỡng tại nhà'} ${d.cancelReason ? `• <em style="color:#dc2626;">${escapeHtml(d.cancelReason)}</em>` : ''}</div>
                </div>

                ${actionColHtml}
            </div>
        </div>`;
    }).join('');

    const pickerVal = isFiltered ? selectedTimelineDayFilter : (days[0] ? days[0].date : '');

    const isApptPending = (String(appt.status || '').toLowerCase() === 'pending');
    const reqNurseForHeader = appt.nurse || (days.find(d => d.nurseId && d.nurseId !== 'auto' && d.nurseId !== 'none') || {});
    let reqNurseNameHeader = reqNurseForHeader.fullName || reqNurseForHeader.name || reqNurseForHeader.nurseName || '';
    if (!reqNurseNameHeader && reqNurseForHeader.id && typeof STAFF_NURSES_LIST !== 'undefined') {
        const foundN = STAFF_NURSES_LIST.find(x => x.key === reqNurseForHeader.id || x.id === reqNurseForHeader.id);
        if (foundN) reqNurseNameHeader = foundN.name;
    }
    const hasReqNurseHeader = Boolean(reqNurseNameHeader && reqNurseNameHeader !== 'Chờ điều phối');

    const quickConfirmAllBtnHtml = (unassignedCount > 0 || isApptPending) ? `
        <button type="button" onclick="confirmAllSuggestedDays('${safeApptArg}', true)" style="background: linear-gradient(135deg, #0284c7, #0369a1); color: #fff; border: none; padding: 8px 18px; border-radius: 8px; font-size: 13px; font-weight: 800; cursor: pointer; display: inline-flex; align-items: center; gap: 6px; box-shadow: 0 3px 10px rgba(2, 132, 199, 0.25); transition: all .15s;">
            <i class="fa-solid fa-circle-check"></i> ${hasReqNurseHeader ? `Duyệt & Gán Ngay Cho ${reqNurseNameHeader}` : 'Xác nhận gán tất cả'} (${unassignedCount > 0 ? unassignedCount : days.length} buổi)
        </button>
    ` : '';

    card.innerHTML = `
        <div style="padding: 18px 22px; border-bottom: 1px solid #f1f5f9; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:14px; background:#fff;">
            <div>
                <div style="display:flex; align-items:center; gap:10px; margin-bottom:6px;">
                    <span style="background:#e0f2fe; color:#0284c7; font-weight:800; font-size:12.5px; padding:3px 12px; border-radius:99px;">${appt.code || ('#BK-' + appt.id)}</span>
                    <h3 style="margin:0; font-size:18px; font-weight:800; color:#0f172a;">${appt.patientName || 'Bệnh nhân'}</h3>
                </div>
                <div style="font-size:13px; color:#475569; display:flex; flex-wrap:wrap; gap:16px; margin-top:4px;">
                    <span><i class="fa-solid fa-phone" style="color:#0284c7;"></i> ${appt.patientPhone || ''}</span>
                    <span><i class="fa-solid fa-location-dot" style="color:#ef4444;"></i> ${appt.patientAddress || appt.address || 'Đà Nẵng'}</span>
                    <span><i class="fa-solid fa-notes-medical" style="color:#059669;"></i> ${appt.serviceName || appt.serviceType || 'Chăm sóc y tế tại nhà'}</span>
                </div>
                <div style="font-size:12.5px; margin-top:8px; display:flex; align-items:center; gap:14px; flex-wrap:wrap;">
                    <span style="color:#64748b; font-weight:600;"><i class="fa-regular fa-clock" style="color:#0284c7;"></i> Đặt lúc: <strong style="color:#0f172a;">${bookingTimeStr}</strong></span>
                    ${renderDetailPaymentPill(appt, days, safeApptArg)}
                    ${waitInfo.badgeHtml}
                    ${hasReqNurseHeader ? `
                        <span style="background:${isApptPending ? '#eff6ff' : '#f0fdf4'}; color:${isApptPending ? '#0284c7' : '#15803d'}; border:1px solid ${isApptPending ? '#bfdbfe' : '#bbf7d0'}; font-weight:800; padding:2px 10px; border-radius:99px; font-size:12px;">
                            <i class="fa-solid fa-user-nurse"></i> ${isApptPending ? 'Khách chọn: ' : 'Đã gán: '}<strong>${reqNurseNameHeader}</strong>
                        </span>
                    ` : ''}
                </div>
            </div>
            <div style="display:flex; align-items:center; gap:12px; flex-wrap:wrap;">
                ${quickConfirmAllBtnHtml}
                <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:10px; padding:8px 16px; text-align:right;">
                    <div style="font-size:11px; color:#64748b; font-weight:600;">Tổng gói đặt lịch</div>
                    <div style="font-size:14px; font-weight:800; color:#0284c7;">${days.length} buổi chăm sóc</div>
                </div>
            </div>
        </div>
        </div>

        <div style="padding: 18px 22px; background:#fff;">
            <!-- THANH ĐIỀU HƯỚNG & CHỌN NGÀY CỤ THỂ -->
            <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:14px; padding:12px 18px; margin-bottom:20px; display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:12px;">
                <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap; flex:1; overflow-x:auto;">
                    <span style="font-size:12.5px; font-weight:800; color:#334155; margin-right:4px; display:inline-flex; align-items:center; gap:5px;">
                        <i class="fa-solid fa-calendar-day" style="color:#0284c7;"></i> Chọn ngày:
                    </span>
                    ${allTabHtml}
                    ${daysTabsHtml}
                </div>

                <!-- BỘ ĐIỀU HƯỚNG MŨI TÊN & LỊCH DATEPICKER -->
                <div style="display:flex; align-items:center; gap:8px;">
                    <button type="button" onclick="navigateStaffTimelineDay(-1)" title="Buổi trước"
                            style="width:34px; height:34px; border-radius:8px; border:1px solid #cbd5e1; background:#fff; color:#334155; display:inline-flex; align-items:center; justify-content:center; cursor:pointer; transition:all 0.15s;">
                        <i class="fa-solid fa-chevron-left"></i>
                    </button>
                    <input type="date" value="${pickerVal}" onchange="filterStaffTimelineDate(this.value)"
                           title="Chọn ngày trực tiếp trên lịch"
                           style="border:1px solid #cbd5e1; border-radius:8px; padding:6px 10px; font-size:12.5px; font-weight:700; color:#0f172a; background:#fff; cursor:pointer;">
                    <button type="button" onclick="navigateStaffTimelineDay(1)" title="Buổi tiếp theo"
                            style="width:34px; height:34px; border-radius:8px; border:1px solid #cbd5e1; background:#fff; color:#334155; display:inline-flex; align-items:center; justify-content:center; cursor:pointer; transition:all 0.15s;">
                        <i class="fa-solid fa-chevron-right"></i>
                    </button>
                </div>
            </div>

            <div style="font-size:14px; font-weight:800; color:#0f172a; margin-bottom:16px; display:flex; justify-content:space-between; align-items:center;">
                <span><i class="fa-solid fa-timeline" style="color:#0284c7;"></i> ${isFiltered ? ('Lộ Trình Ngày ' + selectedTimelineDayFilter) : 'Toàn Bộ Lộ Trình Ca Trực'}</span>
                <span style="font-size:12.5px; font-weight:600; color:#64748b;">Hiển thị ${displayDays.length} / ${days.length} buổi</span>
            </div>

            <!-- TIMELINE CONTAINER CÓ VẠCH KẺ NỐI -->
            ${displayDays.length === 0 ? `
                <div style="text-align:center; padding:36px; color:#64748b; background:#f8fafc; border-radius:12px; border:1px dashed #cbd5e1;">
                    <i class="fa-regular fa-calendar-xmark" style="font-size:32px; color:#94a3b8; margin-bottom:8px; display:block;"></i>
                    Không có ca trực nào vào ngày ${selectedTimelineDayFilter} trong gói này.
                    <div style="margin-top:10px;">
                        <button type="button" onclick="filterStaffTimelineDate('all')" style="background:#0284c7; color:#fff; border:none; padding:7px 16px; border-radius:8px; font-size:12px; font-weight:700; cursor:pointer;">
                            Xem tất cả các buổi
                        </button>
                    </div>
                </div>
            ` : `
                <div style="position:relative; display:flex; flex-direction:column; gap:18px;">
                    <div style="position:absolute; top:32px; bottom:32px; left:35px; width:2px; background:#e2e8f0; z-index:0;"></div>
                    ${timelineItemsHtml}
                </div>
            `}
        </div>
    `;
}
window.renderStaffPatientScheduleDetail = renderStaffPatientScheduleDetail;

async function openSmartDayAssignModal(apptId, dayIdx, dateStr, slotStr) {
    const cleanApptId = String(apptId || '').replace(/#/g, '').trim().toLowerCase();
    const appt = (typeof staffPatientBoardRawAppts !== 'undefined' ? staffPatientBoardRawAppts : []).find(a => 
        String(a.id) === String(apptId) || 
        (a.code && a.code.replace(/#/g, '').trim().toLowerCase() === cleanApptId) ||
        (a.id && String(a.id) === cleanApptId)
    ) || (typeof STAFF_APPOINTMENTS_DATA !== 'undefined' ? STAFF_APPOINTMENTS_DATA.find(a => 
        String(a.id) === String(apptId) || 
        (a.code && a.code.replace(/#/g, '').trim().toLowerCase() === cleanApptId) ||
        (a.id && String(a.id) === cleanApptId)
    ) : null);
    if (!appt) return;

    const safeApptArg = appt.id ? String(appt.id) : (appt.code ? String(appt.code) : String(apptId));
    const days = parseApptDaysList(appt);

    if ((!dateStr || dateStr === 'undefined') && days[dayIdx]) dateStr = days[dayIdx].date;
    if ((!slotStr || slotStr === 'undefined') && days[dayIdx]) slotStr = days[dayIdx].slot;
    if (!dateStr || dateStr === 'undefined') dateStr = appt.appointmentDate || '2026-11-22';
    if (!slotStr || slotStr === 'undefined') slotStr = appt.timeSlot || '07:00 – 09:00';

    let oldModal = document.getElementById('smartDayNurseAssignModal');
    if (oldModal) oldModal.remove();

    const isCustomerReqAllPkg = Boolean(appt.changeNurseIsAllPackage || appt.changeNurseScope === 'ALL_PACKAGE' || String(appt.changeNurseReason || '').includes('[ĐỔI CẢ GÓI]'));
    const isCustomerReqSingleDay = Boolean(appt.changeNurseScope === 'SINGLE_DAY' || String(appt.changeNurseReason || '').includes('[ĐỔI BUỔI'));
    let guideBanner = '';
    if (isCustomerReqAllPkg) {
        guideBanner = `
            <div style="margin:12px 20px 0 20px; padding:10px 14px; background:#fef2f2; border:1.5px solid #fecaca; border-radius:10px; font-size:12px; color:#991b1b; display:flex; align-items:center; gap:10px;">
                <i class="fa-solid fa-layer-group" style="font-size:18px; color:#dc2626; flex-shrink:0;"></i>
                <div>
                    <strong style="font-size:12.5px;">Khách hàng lựa chọn: ĐỔI TOÀN BỘ CẢ GÓI</strong>
                    <div style="font-size:11.5px; color:#b91c1c; margin-top:2px;">Gia đình muốn đổi ĐD mới cho toàn bộ các buổi còn lại trong gói. Vui lòng bấm nút <em>"Đổi cả gói"</em> bên dưới.</div>
                </div>
            </div>
        `;
    } else if (isCustomerReqSingleDay) {
        guideBanner = `
            <div style="margin:12px 20px 0 20px; padding:10px 14px; background:#eff6ff; border:1.5px solid #bfdbfe; border-radius:10px; font-size:12px; color:#1e40af; display:flex; align-items:center; gap:10px;">
                <i class="fa-regular fa-calendar-day" style="font-size:18px; color:#0284c7; flex-shrink:0;"></i>
                <div>
                    <strong style="font-size:12.5px;">Khách hàng lựa chọn: CHỈ ĐỔI RIÊNG BUỔI ${dayIdx + 1}</strong>
                    <div style="font-size:11.5px; color:#0369a1; margin-top:2px;">Gia đình chỉ đổi điều dưỡng cho ca trực này, các buổi khác giữ nguyên. Vui lòng bấm nút <em>"Gán buổi này"</em> bên dưới.</div>
                </div>
            </div>
        `;
    }

    const modal = document.createElement('div');
    modal.id = 'smartDayNurseAssignModal';
    modal.style.cssText = 'position:fixed; inset:0; background:rgba(15,23,42,0.55); z-index:99999; display:flex; align-items:center; justify-content:center; padding:16px;';
    modal.innerHTML = `
        <div style="background:#fff; width:100%; max-width:540px; border-radius:16px; box-shadow:0 20px 45px rgba(15,23,42,0.2); overflow:hidden;">
            <div style="padding:16px 20px; background:#0284c7; color:#fff; display:flex; justify-content:space-between; align-items:center;">
                <div>
                    <h4 style="margin:0; font-size:15.5px; font-weight:800;">Đề Xuất & Phân Công Điều Dưỡng</h4>
                    <div style="font-size:12px; opacity:0.9; margin-top:2px;">Buổi ${dayIdx + 1}: Ngày ${dateStr} (${slotStr})</div>
                </div>
                <button type="button" onclick="document.getElementById('smartDayNurseAssignModal').remove()" style="background:rgba(255,255,255,0.2); border:none; color:#fff; width:30px; height:30px; border-radius:50%; cursor:pointer; font-weight:800;">✕</button>
            </div>
            ${guideBanner}
            <div id="smartDayNurseSuggestionsList" style="padding:16px 20px; max-height:420px; overflow-y:auto; display:flex; flex-direction:column; gap:10px;">
                <div style="text-align:center; padding:24px; color:#64748b;"><i class="fa-solid fa-spinner fa-spin"></i> Đang tải danh sách Điều dưỡng phù hợp...</div>
            </div>
        </div>
    `;
    document.body.appendChild(modal);

    let districtParam = '';
    const fullAddr = appt.patientAddress || appt.address || '';
    const matchDist = fullAddr.match(/(Hải Châu|Thanh Khê|Sơn Trà|Ngũ Hành Sơn|Liên Chiểu|Cẩm Lệ|Hòa Vang)/i);
    if (matchDist) districtParam = matchDist[1];

    const curCodeParam = appt.code || '';
    const curIdParam = appt.id || '';
    try {
        let nurses = [];
        try {
            const res = await fetch(`/api/nurses/suggest-for-day?date=${encodeURIComponent(dateStr)}&slot=${encodeURIComponent(slotStr)}&district=${encodeURIComponent(districtParam)}&excludeCode=${encodeURIComponent(curCodeParam)}&excludeAppointmentId=${encodeURIComponent(curIdParam)}`);
            if (res.ok) {
                nurses = await res.json() || [];
            }
        } catch (fetchErr) {
            console.warn('Lỗi fetch /api/nurses/suggest-for-day:', fetchErr);
        }

        const listEl = document.getElementById('smartDayNurseSuggestionsList');
        if (!listEl) return;

        if (!nurses || nurses.length === 0) {
            const fallbackList = (typeof STAFF_NURSES_LIST !== 'undefined' && Array.isArray(STAFF_NURSES_LIST)) ? STAFF_NURSES_LIST : [];
            nurses = fallbackList.map(fn => {
                const busy = (typeof isNurseBusyInStaffSystem === 'function')
                    ? isNurseBusyInStaffSystem(fn.key || fn.id, dateStr, slotStr, appt.code || appt.id)
                    : false;
                return {
                    id: fn.key || fn.id,
                    fullName: fn.name,
                    avatar: fn.avatar || `/images/nurses/nurse_${fn.key || fn.id}.jpg`,
                    ratingAvg: 5.0,
                    district: fn.district || 'Đà Nẵng',
                    specialty: fn.spec || 'Điều dưỡng chăm sóc tại nhà',
                    available: !busy,
                    busyReason: busy ? 'Đã có ca trực trùng giờ' : ''
                };
            });
        }

        listEl.innerHTML = nurses.map(n => {
            const avail = n.available;
            const statusTag = avail
                ? `<span style="background:#dcfce7; color:#15803d; font-size:11px; font-weight:700; padding:2px 8px; border-radius:99px;">🟢 Đang rảnh</span>`
                : `<span style="background:#fee2e2; color:#b91c1c; font-size:11px; font-weight:700; padding:2px 8px; border-radius:99px;">🔴 ${n.busyReason || 'Đang bận'}</span>`;

            const safeNurseName = (n.fullName || 'Điều dưỡng').replace(/'/g, "\\'");

            return `<div style="display:flex; align-items:center; justify-content:space-between; gap:10px; padding:10px 14px; border-radius:12px; border:1px solid ${avail ? '#bbf7d0' : '#e2e8f0'}; background:${avail ? '#f0fdf4' : '#f8fafc'};">
                <div style="display:flex; align-items:center; gap:10px;">
                    <img src="${n.avatar || '/images/nurses/nurse_hong.jpg'}" onerror="this.src='/images/nurses/nurse_hong.jpg'" style="width:40px; height:40px; border-radius:50%; object-fit:cover; border:2px solid #fff; box-shadow:0 2px 5px rgba(0,0,0,0.08);">
                    <div>
                        <div style="font-size:13.5px; font-weight:800; color:#0f172a;">${escapeHtml(n.fullName || 'Điều dưỡng')} <span style="color:#f59e0b; font-size:12px;">★ ${Number(n.ratingAvg || 5).toFixed(1)}</span></div>
                        <div style="font-size:11.5px; color:#64748b; margin:2px 0;">${escapeHtml(n.district || 'Đà Nẵng')} • ${escapeHtml(n.specialty || 'Chăm sóc y tế')}</div>
                        ${statusTag}
                    </div>
                </div>
                <div style="display:flex; align-items:center; gap:6px; flex-shrink:0;">
                    <button type="button" onclick="confirmSmartDayAssignNurse('${safeApptArg}', ${dayIdx}, '${n.id}', '${safeNurseName}', false)"
                            style="padding:6px 11px; border-radius:8px; border:1.5px solid ${avail ? '#0284c7' : '#cbd5e1'}; background:${avail ? '#fff' : '#f1f5f9'}; color:${avail ? '#0284c7' : '#94a3b8'}; font-size:11.5px; font-weight:750; cursor:${avail ? 'pointer' : 'not-allowed'}; white-space:nowrap;" title="Chỉ đổi riêng buổi trực này">
                        Gán buổi này
                    </button>
                    ${(days && days.length > 1) ? `
                        <button type="button" onclick="confirmSmartDayAssignNurse('${safeApptArg}', ${dayIdx}, '${n.id}', '${safeNurseName}', true)"
                                style="padding:6px 12px; border-radius:8px; border:none; background:${avail ? 'linear-gradient(135deg, #0284c7, #0369a1)' : '#94a3b8'}; color:#fff; font-size:11.5px; font-weight:800; cursor:${avail ? 'pointer' : 'not-allowed'}; white-space:nowrap; box-shadow:${avail ? '0 2px 6px rgba(2,132,199,0.3)' : 'none'};" title="Đổi điều dưỡng này cho toàn bộ ${days.length} buổi trong gói">
                            <i class="fa-solid fa-arrows-rotate"></i> Đổi cả gói (${days.length} buổi)
                        </button>
                    ` : ''}
                </div>
            </div>`;
        }).join('');
    } catch (e) {
        console.error('Lỗi tải danh sách gợi ý điều dưỡng:', e);
        const listEl = document.getElementById('smartDayNurseSuggestionsList');
        if (listEl) {
            listEl.innerHTML = `
                <div style="text-align:center; padding:24px 10px; color:#b91c1c;">
                    <div style="font-size:14px; font-weight:800; margin-bottom:6px;">⚠️ Lỗi hiển thị danh sách điều dưỡng</div>
                    <div style="font-size:12px; color:#64748b; margin-bottom:14px;">Không thể tải dữ liệu điều dưỡng. Vui lòng bấm thử lại.</div>
                    <button type="button" onclick="openSmartDayAssignModal('${safeApptArg}', ${dayIdx}, '${dateStr}', '${slotStr}')" style="background:#0284c7; color:#fff; border:none; padding:8px 18px; border-radius:8px; font-size:12.5px; font-weight:700; cursor:pointer;">
                        <i class="fa-solid fa-rotate-right"></i> Thử lại
                    </button>
                </div>
            `;
        }
    }
}

/* ==========================================================================
   POPUP CẢNH BÁO CHO STAFF KHI KHÁCH HÀNG HỦY CA / BUỔI TRỰC
   ========================================================================== */
let staffActiveCancelData = null;

function showStaffCancelAlertModal(cancelData, isLiveEvent = false) {
    if (!cancelData) return;
    staffActiveCancelData = cancelData;
    window.__staffLastCancelData = cancelData;

    const cleanC = String(cancelData.code || '').replace(/\s*\(Buổi.*?\)/i, '').replace(/#/g, '').trim();
    const dayKey = cancelData.dayIndex ? ('_day_' + cancelData.dayIndex) : '_pkg';
    const dismissKey = 'bbcare_dismissed_cancel_' + cleanC.toLowerCase() + dayKey;
    const dismissedTime = sessionStorage.getItem(dismissKey);

    // Chỉ chặn nếu người dùng vừa mới bấm "Đóng lại" đúng sự kiện hủy có timestamp này
    if (!isLiveEvent && dismissedTime && cancelData.time && Number(dismissedTime) === Number(cancelData.time)) {
        return;
    }

    if (typeof playNotificationChime === 'function') {
        playNotificationChime(true);
    }
    let modal = document.getElementById('staffCancelAlertModal');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'staffCancelAlertModal';
        modal.style.cssText = 'position:fixed; inset:0; background:rgba(15,23,42,0.75); backdrop-filter:blur(4px); display:flex; align-items:center; justify-content:center; z-index:999999; animation:fadeIn 0.2s ease;';
        document.body.appendChild(modal);
    }

    const pName = cancelData.patientName || 'Bệnh nhân';
    const rReason = cancelData.reason || 'Khách báo bận đột xuất';
    const isSingleDay = Boolean(cancelData.dayIndex || cancelData.cancelledDate || cancelData.cancelType === 'SESSION');
    const dayText = cancelData.dayIndex ? ('Buổi ' + cancelData.dayIndex) : '';
    const dateText = cancelData.cancelledDate ? ('(Ngày ' + cancelData.cancelledDate + ')') : '';
    const refAmount = Number(cancelData.refundAmount || 0);

    modal.innerHTML = `
        <div style="background:#ffffff; border-radius:20px; max-width:520px; width:92%; padding:26px 28px; box-shadow:0 25px 60px rgba(220,38,38,0.3); border:2.5px solid #ef4444; text-align:center; position:relative;">
            <div style="width:72px; height:72px; border-radius:50%; background:#fee2e2; color:#dc2626; display:flex; align-items:center; justify-content:center; font-size:34px; margin:0 auto 14px auto; box-shadow:0 8px 20px rgba(220,38,38,0.25);">
                <i class="fa-solid fa-triangle-exclamation"></i>
            </div>
            <span style="background:#fef2f2; color:#b91c1c; border:1.5px solid #fca5a5; font-size:12px; font-weight:800; padding:4px 14px; border-radius:99px; display:inline-block; margin-bottom:10px;">
                🚨 CẢNH BÁO: KHÁCH HÀNG YÊU CẦU HỦY CA TRỰC
            </span>
            <h3 style="font-size:20px; font-weight:900; color:#0f172a; margin:0 0 10px 0;">
                ${isSingleDay ? ('Khách Hủy ' + dayText + '!') : 'Khách Hủy Toàn Bộ Gói!'}
            </h3>
            <p style="font-size:14px; color:#475569; margin:0 0 16px 0; line-height:1.5;">
                Gia đình bệnh nhân <strong style="color:#0f172a;">${escapeHtml(pName)}</strong> vừa yêu cầu hủy ${isSingleDay ? ('<strong style="color:#dc2626;">' + dayText + ' ' + dateText + '</strong> của ') : ''}ca hẹn <strong style="color:#0284c7;">#${cleanC}</strong>.
            </p>

            <div style="background:#fff5f5; border:1.5px dashed #f87171; border-radius:12px; padding:14px 16px; text-align:left; margin-bottom:16px; font-size:13px; color:#991b1b;">
                <div style="font-weight:800; margin-bottom:5px;"><i class="fa-solid fa-comment-dots"></i> Lý do hủy từ khách hàng:</div>
                <div style="font-style:italic; margin-bottom:10px;">"${escapeHtml(rReason)}"</div>
                ${refAmount > 0 ? `
                <div style="background:#ffffff; border-radius:8px; padding:10px 12px; border:1px solid #fecaca; display:flex; justify-content:space-between; align-items:center;">
                    <span style="font-weight:700; color:#475569;"><i class="fa-solid fa-money-bill-transfer" style="color:#16a34a;"></i> Tiền cần hoàn cho khách:</span>
                    <strong style="color:#dc2626; font-size:16px; font-weight:900;">${refAmount.toLocaleString()} VNĐ</strong>
                </div>
                ` : `
                <div style="background:#ffffff; border-radius:8px; padding:8px 12px; border:1px solid #fecaca; font-size:12px; color:#64748b;">
                    <i class="fa-solid fa-circle-info"></i> Ca thanh toán sau / không phát sinh hoàn tiền trước.
                </div>
                `}
            </div>

            <div style="display:flex; gap:10px;">
                <button type="button" onclick="sessionStorage.setItem('${dismissKey}', '${cancelData.time || Date.now()}'); document.getElementById('staffCancelAlertModal')?.remove()" style="flex:1; padding:12px 14px; background:#f1f5f9; color:#475569; border:none; border-radius:10px; font-weight:700; font-size:13.5px; cursor:pointer;">
                    Đóng lại
                </button>
                <button type="button" onclick="sessionStorage.setItem('${dismissKey}', '${cancelData.time || Date.now()}'); handleStaffProceedCancelAlert('${cleanC}', ${refAmount})" style="flex:2; padding:12px 16px; background:linear-gradient(135deg, #ef4444, #dc2626); color:#fff; border:none; border-radius:10px; font-weight:800; font-size:13.5px; cursor:pointer; box-shadow:0 4px 14px rgba(220,38,38,0.3); display:inline-flex; align-items:center; justify-content:center; gap:6px;">
                    <i class="fa-solid fa-receipt"></i> ${refAmount > 0 ? 'Xử Lý Hoàn Tiền Ngay' : 'Kiểm Tra & Hoàn Tiền Ngay'}
                </button>
            </div>
        </div>
    `;
}
window.showStaffCancelAlertModal = showStaffCancelAlertModal;

window.handleStaffProceedCancelAlert = function(cleanCode, refAmount) {
    document.getElementById('staffCancelAlertModal')?.remove();
    const data = window.__staffLastCancelData || staffActiveCancelData || { code: cleanCode, refundAmount: refAmount };
    const cleanC = String(cleanCode || data?.code || '').replace(/\s*\(Buổi.*?\)/i, '').replace(/#/g, '').trim();

    // 1. MỞ NGAY MODAL HOÀN TIỀN VIETQR (DẪN THẲNG TỚI CHỖ HOÀN TIỀN)
    if (typeof openStaffRefundModal === 'function') {
        openStaffRefundModal(data || cleanC);
    }

    // 2. Đồng thời chuyển tab sang Lịch Đặt Ca Theo Bệnh Nhân để tiện theo dõi
    if (typeof switchTab === 'function') {
        const linkElem = document.querySelector('a[onclick*="tab-patient-schedules"]') || document.querySelector('a[onclick*="tab-appointments"]');
        switchTab('tab-patient-schedules', linkElem);
        setTimeout(() => {
            const searchInp = document.getElementById('staffPatientBoardSearch');
            if (searchInp) {
                searchInp.value = cleanC;
                searchInp.dispatchEvent(new Event('input'));
            }
        }, 300);
    }
};

window.openSmartDayAssignModal = openSmartDayAssignModal;

async function confirmSmartDayAssignNurse(apptId, dayIdx, nurseId, nurseName, isAllPackage = false) {
    const appt = staffPatientBoardRawAppts.find(a => String(a.id) === String(apptId) || (a.code && a.code.replace(/#/g, '').toLowerCase() === String(apptId).replace(/#/g, '').toLowerCase()));
    if (!appt) return;
    const apiTarget = appt.id || appt.code || apptId;
    const days = parseApptDaysList(appt);

    // Tìm thông tin đầy đủ của Điều Dưỡng từ danh sách
    const nurseInfo = (typeof STAFF_NURSES_LIST !== 'undefined' && Array.isArray(STAFF_NURSES_LIST))
        ? STAFF_NURSES_LIST.find(n => n.id === nurseId || n.key === nurseId)
        : null;

    const assignedName = (nurseInfo ? nurseInfo.name : nurseName) || 'ĐD. Nguyễn Thị Ánh Hồng';
    const assignedPhone = (nurseInfo ? nurseInfo.phone : '') || '0905 678 899';
    const assignedTitle = (nurseInfo ? nurseInfo.spec : '') || 'Cử nhân Điều dưỡng ĐH Y Dược Đà Nẵng';
    const assignedAvatar = (nurseInfo ? nurseInfo.avatar : '') || '';

    if (isAllPackage) {
        // ĐỔI CẢ GÓI: Cập nhật toàn bộ các buổi trong gói
        days.forEach(d => {
            const dst = String(d.status || '').toLowerCase();
            if (dst !== 'completed' && dst !== 'cancelled' && dst !== 'da_huy') {
                d.nurseId = nurseId;
                d.nurseName = assignedName;
                d.nursePhone = assignedPhone;
                d.nurseTitle = assignedTitle;
                d.nurseAvatar = assignedAvatar;
                d.status = 'confirmed';
                d.assignedByStaff = true;
            }
        });
        appt.nurse = { id: nurseId, fullName: assignedName, name: assignedName, phone: assignedPhone, title: assignedTitle, avatar: assignedAvatar };
        appt.nurseId = nurseId;
        appt.nurseName = assignedName;
    } else {
        // GÁN BUỔI NÀY
        if (days[dayIdx]) {
            days[dayIdx].nurseId = nurseId;
            days[dayIdx].nurseName = assignedName;
            days[dayIdx].nursePhone = assignedPhone;
            days[dayIdx].nurseTitle = assignedTitle;
            days[dayIdx].nurseAvatar = assignedAvatar;
            days[dayIdx].status = 'confirmed';
            days[dayIdx].assignedByStaff = true;
        }
        if (!appt.nurse || appt.nurse.id === 'auto' || appt.nurse.id === 'none') {
            appt.nurse = { id: nurseId, fullName: assignedName, name: assignedName, phone: assignedPhone, title: assignedTitle, avatar: assignedAvatar };
            appt.nurseId = nurseId;
            appt.nurseName = assignedName;
        }
    }

    appt.assignedByStaff = true;
    appt.status = 'confirmed';
    appt.needBackupNurse = false;
    appt.isChangeNurseRequest = false;
    delete appt.changeNurseReason;
    delete appt.emergencyReason;
    appt.reason = 'Staff đã phân công / đổi điều dưỡng';

    const cleanCode = String(appt.code || '').replace(/^#/, '').trim().toLowerCase();
    localStorage.setItem('bbcare_staff_assigned_' + appt.id, 'true');
    if (cleanCode) localStorage.setItem('bbcare_staff_assigned_' + cleanCode, 'true');
    if (cleanCode) localStorage.setItem('bbcare_staff_assigned_nurse_' + cleanCode, nurseId);
    if (cleanCode) localStorage.setItem('bbcare_shift_claimed_' + cleanCode, nurseId);
    localStorage.setItem('bbcare_nurse_confirmed_' + appt.id + '_' + nurseId, 'true');

    sessionStorage.setItem('bbcare_dismissed_emergency_' + cleanCode, 'true');
    const cleanNoBk = cleanCode.replace(/^bk-/, '');
    if (cleanNoBk) sessionStorage.setItem('bbcare_dismissed_emergency_' + cleanNoBk, 'true');

    const alertModal = document.getElementById('staffEmergencyAlertModal');
    if (alertModal) alertModal.remove();

    // Đồng bộ vào STAFF_APPOINTMENTS_DATA trong bộ nhớ
    if (typeof STAFF_APPOINTMENTS_DATA !== 'undefined' && Array.isArray(STAFF_APPOINTMENTS_DATA)) {
        STAFF_APPOINTMENTS_DATA.forEach(sa => {
            const sc = String(sa.code || '').replace(/#/g, '').trim().toLowerCase();
            const sid = String(sa.id || '').toLowerCase();
            const spc = String(sa.parentCode || '').replace(/#/g, '').trim().toLowerCase();
            if (sc === cleanCode || sid === String(appt.id).toLowerCase() || spc === cleanCode || sc.includes(cleanCode)) {
                sa.status = 'confirmed';
                sa.needBackupNurse = false;
                delete sa.emergencyReason;
                delete sa.changeNurseReason;
                if (isAllPackage || String(sa.dayIndex) === String(dayIdx + 1)) {
                    sa.nurseKey = nurseId;
                    sa.nurseName = assignedName;
                }
            }
        });
    }

    const updatedJson = JSON.stringify(days);
    appt.scheduleDaysJson = updatedJson;
    appt.scheduleDays = days;
    try {
        const res = await fetch(`/api/appointments/${apiTarget}/assign-day-nurse`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                date: days[dayIdx] ? days[dayIdx].date : appt.appointmentDate,
                nurseId,
                scheduleDaysJson: updatedJson
            })
        });
        if (res.ok) {
            const modal = document.getElementById('smartDayNurseAssignModal');
            if (modal) modal.remove();

            // Cập nhật tất cả các khóa cache bộ nhớ của Khách hàng & Điều dưỡng
            try {
                for (let kIdx = 0; kIdx < localStorage.length; kIdx++) {
                    const lk = localStorage.key(kIdx);
                    if (lk && (lk === 'bbcare_appointments_db' || lk.startsWith('bbcare_appointments_db_'))) {
                        try {
                            const localList = JSON.parse(localStorage.getItem(lk));
                            if (Array.isArray(localList)) {
                                const match = localList.find(x => String(x.id) === String(appt.id) || (x.code && x.code.replace(/#/g, '').toLowerCase() === String(appt.code || '').replace(/#/g, '').toLowerCase()));
                                if (match) {
                                    match.scheduleDaysJson = updatedJson;
                                    match.scheduleDays = days;
                                    match.status = 'confirmed';
                                    match.needBackupNurse = false;
                                    delete match.emergencyReason;
                                    localStorage.setItem(lk, JSON.stringify(localList));
                                }
                            }
                        } catch(_) {}
                    }
                }
                localStorage.removeItem('bbcare_emergency_nurse_event');
                try {
                    const rawReqs = localStorage.getItem('bbcare_emergency_nurse_requests');
                    if (rawReqs) {
                        const parsed = JSON.parse(rawReqs).filter(x => String(x.code || '').replace(/#/g, '').toLowerCase() !== cleanCode);
                        localStorage.setItem('bbcare_emergency_nurse_requests', JSON.stringify(parsed));
                    }
                } catch(e) {}
                localStorage.setItem('bbcare_appointments_sync_trigger', String(Date.now()));
            } catch(e) {}

            // Thông báo cho Khách hàng qua popup + chuông
            try {
                const reassignPayload = {
                    type: 'STAFF_REASSIGNED_NURSE',
                    code: cleanCode,
                    patientName: appt.patientName,
                    nurseId: nurseId,
                    nurseName: (nurseInfo ? nurseInfo.name : nurseName) || 'Điều dưỡng BBCare',
                    nursePhone: (nurseInfo ? nurseInfo.phone : '') || '0905 678 899',
                    time: Date.now()
                };
                localStorage.setItem('bbcare_staff_reassigned_nurse_event', JSON.stringify(reassignPayload));
                localStorage.setItem('bbcare_appointments_sync_trigger', String(Date.now()));
                if (typeof BroadcastChannel !== 'undefined') {
                    new BroadcastChannel('bbcare_nurse_sync').postMessage(reassignPayload);
                }
            } catch(e) {}

            if (typeof showToast === 'function') {
                showToast(isAllPackage 
                    ? `✓ Đã đổi Điều dưỡng ${assignedName} cho toàn bộ gói ${days.length} buổi!` 
                    : `✓ Đã gán ${assignedName} cho buổi ${dayIdx + 1}!`, 
                'success');
            }
            await loadStaffPatientSchedulesBoard();
            renderStaffPatientScheduleDetail(apiTarget);
            if (typeof syncStaffAppointmentsFromBackend === 'function') syncStaffAppointmentsFromBackend();
        } else {
            const errData = await res.json().catch(() => ({}));
            const errMsg = errData.message || 'Có lỗi khi phân công điều dưỡng.';
            if (typeof showToast === 'function') showToast(errMsg, 'error');
        }
    } catch (e) {
        console.error('Lỗi gán y tá:', e);
        if (typeof showToast === 'function') showToast('Không thể kết nối đến máy chủ.', 'error');
    }
}
window.confirmSmartDayAssignNurse = confirmSmartDayAssignNurse;

// ==========================================
// 2. XÁC NHẬN GÁN GỢI Ý (ĐƠN BUỔI HOẶC TOÀN BỘ)
// ==========================================
async function confirmSingleSuggestedDay(apptId, dayIdx, nurseId, nurseName) {
    await confirmSmartDayAssignNurse(apptId, dayIdx, nurseId, nurseName);
}
window.confirmSingleSuggestedDay = confirmSingleSuggestedDay;

async function confirmAllSuggestedDays(apptId, isForceOverride = false) {
    const targetId = apptId || (typeof selectedPatientApptId !== 'undefined' ? selectedPatientApptId : null);
    const cleanTargetId = String(targetId || '').replace(/#/g, '').trim().toLowerCase();
    const appt = (typeof staffPatientBoardRawAppts !== 'undefined' ? staffPatientBoardRawAppts : []).find(a => 
        String(a.id) === String(targetId) ||
        (a.code && a.code.replace(/#/g, '').trim().toLowerCase() === cleanTargetId)
    ) || (typeof STAFF_APPOINTMENTS_DATA !== 'undefined' ? STAFF_APPOINTMENTS_DATA.find(a => 
        String(a.id) === String(targetId) ||
        (a.code && a.code.replace(/#/g, '').trim().toLowerCase() === cleanTargetId)
    ) : null);

    if (!appt) {
        console.warn('confirmAllSuggestedDays: Không tìm thấy ca hẹn', targetId);
        return;
    }
    const days = parseApptDaysList(appt);
    let changedCount = 0;
    const used = [];

    days.forEach((d, idx) => {
        d.assignedByStaff = true;
        const hasExplicitNurse = d.nurseId && d.nurseId !== 'auto' && d.nurseId !== 'none';
        if (hasExplicitNurse) {
            // Giữ nguyên Điều dưỡng mà Staff/Khách đã chỉ định thủ công
            d.status = 'confirmed';
            used.push(d.nurseId);
        } else if (d.suggestedNurseId && !d.isBusy) {
            // Sử dụng chính xác Điều dưỡng được đề xuất trọn gói bởi thuật toán
            const nInfo = (typeof STAFF_NURSES_LIST !== 'undefined') ? STAFF_NURSES_LIST.find(x => x.key === d.suggestedNurseId || x.id === d.suggestedNurseId) : null;
            d.nurseId = d.suggestedNurseId;
            d.nurseName = d.suggestedNurseName || (nInfo ? nInfo.name : 'Điều dưỡng BBCare');
            d.nursePhone = d.suggestedNursePhone || (nInfo ? nInfo.phone : '');
            d.nurseTitle = d.suggestedNurseTitle || (nInfo ? nInfo.spec : '');
            d.nurseAvatar = d.suggestedNurseAvatar || (nInfo ? nInfo.avatar : '');
            d.status = 'confirmed';
            changedCount++;
            used.push(d.suggestedNurseId);
        } else if (appt.nurse && appt.nurse.id && appt.nurse.id !== 'auto' && appt.nurse.id !== 'none') {
            // Ưu tiên chỉ định Y tá mà người dùng đã tự chọn khi đặt lịch
            d.nurseId = appt.nurse.id;
            d.nurseName = appt.nurse.fullName || appt.nurse.name || 'Điều dưỡng phụ trách';
            d.nursePhone = appt.nurse.phone || '';
            d.nurseTitle = appt.nurse.specialty || '';
            d.nurseAvatar = appt.nurse.avatar || '';
            d.status = 'confirmed';
            changedCount++;
            used.push(appt.nurse.id);
        } else {
            const sug = getBestSuggestedNurseForDay(appt, d);
            d.nurseId = sug.key;
            d.nurseName = sug.name;
            d.nursePhone = sug.phone;
            d.nurseTitle = sug.spec;
            d.nurseAvatar = sug.avatar;
            d.isBusy = sug.isBusy;
            d.status = 'confirmed';
            changedCount++;
            used.push(sug.key);
        }
    });
    appt.assignedByStaff = true;

    const busyDay = days.find(d => d.isBusy);
    if (busyDay) {
        if (typeof showToast === 'function') {
            showToast(`⚠️ Buổi ngày ${busyDay.date} (${busyDay.slot || ''}) tất cả điều dưỡng đều đã có ca trực. Vui lòng bấm "Đổi Y tá" hoặc chọn ca khác!`, 'warning');
        }
        return;
    }

    if (changedCount === 0 && !isForceOverride && appt.status === 'confirmed') {
        if (typeof showToast === 'function') showToast('Toàn bộ các buổi đã được gán Điều dưỡng & chốt lịch!', 'info');
        return;
    }

    const updatedJson = JSON.stringify(days);
    try {
        const firstAssigned = days.find(d => d.nurseId && d.nurseId !== 'auto');
        const primaryNurseId = firstAssigned ? firstAssigned.nurseId : 'hong';
        const apiTarget = appt.id || appt.code || targetId;

        const res = await fetch(`/api/appointments/${apiTarget}/assign-day-nurse`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                date: appt.appointmentDate,
                nurseId: primaryNurseId,
                scheduleDaysJson: updatedJson
            })
        });

        if (res.ok) {
            appt.status = 'confirmed';
            appt.assignedByStaff = true;
            appt.scheduleDaysJson = updatedJson;
            appt.scheduleDays = days;
            appt.nurse = appt.nurse || { id: primaryNurseId, name: firstAssigned ? firstAssigned.nurseName : 'Điều dưỡng' };

            const cCode = String(appt.code || '').replace(/^#/, '').trim();
            localStorage.setItem('bbcare_staff_assigned_' + appt.id, 'true');
            if (cCode) localStorage.setItem('bbcare_staff_assigned_' + cCode, 'true');
            if (cCode) localStorage.setItem('bbcare_staff_assigned_nurse_' + cCode, primaryNurseId);
            if (cCode) localStorage.setItem('bbcare_shift_claimed_' + cCode, primaryNurseId);
            localStorage.setItem('bbcare_nurse_confirmed_' + appt.id + '_' + primaryNurseId, 'true');

            try {
                for (let kIdx = 0; kIdx < localStorage.length; kIdx++) {
                    const lk = localStorage.key(kIdx);
                    if (lk && (lk === 'bbcare_appointments_db' || lk.startsWith('bbcare_appointments_db_'))) {
                        try {
                            const localList = JSON.parse(localStorage.getItem(lk));
                            if (Array.isArray(localList)) {
                                const match = localList.find(x => String(x.id) === String(appt.id) || (x.code && x.code.replace(/#/g, '').toLowerCase() === cleanTargetId));
                                if (match) {
                                    match.scheduleDaysJson = updatedJson;
                                    match.scheduleDays = days;
                                    match.status = 'confirmed';
                                    match.needBackupNurse = false;
                                    delete match.emergencyReason;
                                    match.nurseId = primaryNurseId;
                                    match.nurseName = firstAssigned ? firstAssigned.nurseName : match.nurseName;
                                    localStorage.setItem(lk, JSON.stringify(localList));
                                }
                            }
                        } catch(_) {}
                    }
                }
                localStorage.removeItem('bbcare_emergency_nurse_event');
                try {
                    const rawReqs = localStorage.getItem('bbcare_emergency_nurse_requests');
                    if (rawReqs) {
                        const parsed = JSON.parse(rawReqs).filter(x => String(x.code || '').replace(/#/g, '').toLowerCase() !== cleanTargetId);
                        localStorage.setItem('bbcare_emergency_nurse_requests', JSON.stringify(parsed));
                    }
                } catch(e) {}
                localStorage.setItem('bbcare_appointments_sync_trigger', String(Date.now()));
            } catch(e) {}

            // Thông báo cho Khách hàng qua popup + chuông
            try {
                const reassignPayload = {
                    type: 'STAFF_REASSIGNED_NURSE',
                    code: cCode,
                    patientName: appt.patientName,
                    nurseId: primaryNurseId,
                    nurseName: firstAssigned ? firstAssigned.nurseName : 'Điều dưỡng BBCare',
                    nursePhone: firstAssigned ? firstAssigned.nursePhone : '0905 123 456',
                    time: Date.now()
                };
                localStorage.setItem('bbcare_staff_reassigned_nurse_event', JSON.stringify(reassignPayload));
                localStorage.setItem('bbcare_appointments_sync_trigger', String(Date.now()));
                if (typeof BroadcastChannel !== 'undefined') {
                    new BroadcastChannel('bbcare_nurse_sync').postMessage(reassignPayload);
                }
            } catch(e) {}

            if (typeof showToast === 'function') {
                showToast(`✓ Đã phân công & kích hoạt toàn bộ ${days.length} buổi trực thành công!`, 'success');
            }
            await loadStaffPatientSchedulesBoard();
            renderStaffPatientScheduleDetail(appt.id || appt.code || targetId);
            if (typeof syncStaffAppointmentsFromBackend === 'function') syncStaffAppointmentsFromBackend();
        } else {
            const errData = await res.json().catch(() => ({}));
            const errMsg = errData.message || 'Có lỗi khi phân công điều dưỡng.';
            if (typeof showToast === 'function') {
                showToast(errMsg, 'error');
            }
        }
    } catch(err) {
        console.error('Lỗi xác nhận gán tất cả:', err);
        if (typeof showToast === 'function') {
            showToast('Không thể kết nối đến máy chủ.', 'error');
        }
    }
}
window.confirmAllSuggestedDays = confirmAllSuggestedDays;

async function staffDirectlyApproveAndAssignAppt(apptId) {
    if (!apptId) return;
    const cleanId = String(apptId).replace(/#/g, '').trim().toLowerCase();
    const appt = (typeof staffPatientBoardRawAppts !== 'undefined' ? staffPatientBoardRawAppts : []).find(a => 
        String(a.id) === String(apptId) ||
        (a.code && a.code.replace(/#/g, '').trim().toLowerCase() === cleanId)
    );
    if (!appt) return;

    const days = parseApptDaysList(appt);
    const reqNurse = appt.nurse || (days.find(d => d.nurseId && d.nurseId !== 'auto' && d.nurseId !== 'none') || {});
    let nName = reqNurse.fullName || reqNurse.name || reqNurse.nurseName || 'Điều dưỡng phù hợp';
    if (!nName && reqNurse.id && typeof STAFF_NURSES_LIST !== 'undefined') {
        const foundN = STAFF_NURSES_LIST.find(x => x.key === reqNurse.id || x.id === reqNurse.id);
        if (foundN) nName = foundN.name;
    }

    await confirmAllSuggestedDays(appt.id || appt.code || apptId, true);
    if (typeof showToast === 'function') {
        showToast(`✓ Staff đã duyệt & gán chính thức ca trực cho ${nName}!`, 'success');
    }
}
window.staffDirectlyApproveAndAssignAppt = staffDirectlyApproveAndAssignAppt;

// ==========================================
// 3. POPUP THÔNG BÁO CHO STAFF KHI CÓ CA CẦN XÁC NHẬN / PHÂN CÔNG
// ==========================================
let dismissedStaffNotificationCode = null;

function renderStaffPendingAppointmentsNotification(rawAppts) {
    if (!Array.isArray(rawAppts)) return;
    const pendingList = rawAppts.filter(a => {
        if (!a) return false;
        const st = (a.status || '').toLowerCase();
        const hasUnassigned = hasUnassignedDayInAppt(a);
        return st === 'pending' || hasUnassigned;
    });

    const oldPopup = document.getElementById('staffNewBookingNotificationPopup');

    if (pendingList.length === 0) {
        if (oldPopup) oldPopup.remove();
        return;
    }

    const topPending = pendingList[pendingList.length - 1];
    if (dismissedStaffNotificationCode === topPending.code) {
        return;
    }

    const waitInfo = getApptWaitInfo(topPending.createdAt, true);
    const bookingTimeStr = formatApptBookingTime(topPending.createdAt);
    const days = parseApptDaysList(topPending);

    let popupEl = oldPopup;
    if (!popupEl) {
        popupEl = document.createElement('div');
        popupEl.id = 'staffNewBookingNotificationPopup';
        popupEl.style.cssText = 'position:fixed; bottom:24px; right:24px; width:360px; max-width:calc(100vw - 32px); background:#ffffff; border:2px solid #0284c7; border-radius:16px; box-shadow:0 14px 40px -6px rgba(2, 132, 199, 0.4), 0 0 0 1px rgba(2, 132, 199, 0.15); padding:16px 18px; z-index:99998; cursor:pointer; transition:all 0.25s ease; font-family:inherit;';
        document.body.appendChild(popupEl);
    }

    popupEl.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
            <div style="display:inline-flex; align-items:center; gap:6px; background:#eff6ff; color:#0284c7; font-size:11.5px; font-weight:800; padding:3px 10px; border-radius:20px; border:1px solid #bfdbfe;">
                <span style="width:8px; height:8px; border-radius:50%; background:#ef4444; display:inline-block;"></span>
                <span>CÓ CA MỚI CẦN ĐIỀU PHỐI (${pendingList.length})</span>
            </div>
            <button type="button" onclick="event.stopPropagation(); dismissStaffNotificationPopup('${topPending.code}')" title="Bỏ qua thông báo" style="background:none; border:none; color:#94a3b8; font-size:16px; font-weight:800; cursor:pointer; padding:2px 6px;">✕</button>
        </div>
        <div style="font-size:15px; font-weight:800; color:#0f172a; margin-bottom:3px;">
            ${topPending.patientName || 'Bệnh nhân'} <span style="font-size:12.5px; color:#0284c7; font-weight:700;">(${topPending.code || ('#BK-' + topPending.id)})</span>
        </div>
        <div style="font-size:12px; color:#475569; margin-bottom:8px;">
            <i class="fa-solid fa-notes-medical" style="color:#059669;"></i> ${topPending.serviceName || 'Chăm sóc tại nhà'} • <strong>${days.length} buổi</strong>
        </div>
        <div style="display:flex; justify-content:space-between; align-items:center; border-top:1px dashed #e2e8f0; padding-top:8px; margin-top:6px; font-size:11.5px;">
            <span style="color:#64748b;"><i class="fa-regular fa-clock"></i> Đặt lúc: <strong>${bookingTimeStr}</strong></span>
            ${waitInfo.badgeHtml}
        </div>
        <div style="margin-top:12px; text-align:center;">
            <div style="background:linear-gradient(135deg, #0284c7, #0369a1); color:#fff; font-size:12.5px; font-weight:800; padding:8px 14px; border-radius:8px; display:inline-flex; align-items:center; gap:6px; width:100%; justify-content:center; box-shadow:0 3px 8px rgba(2,132,199,0.25);">
                <i class="fa-solid fa-arrow-right"></i> Nhấn để vào phân công ca ngay
            </div>
        </div>
    `;

    popupEl.onclick = function() {
        jumpToStaffPatientSchedule(topPending.id);
    };
}
window.renderStaffPendingAppointmentsNotification = renderStaffPendingAppointmentsNotification;

function dismissStaffNotificationPopup(code) {
    dismissedStaffNotificationCode = code;
    const popup = document.getElementById('staffNewBookingNotificationPopup');
    if (popup) popup.remove();
}
window.dismissStaffNotificationPopup = dismissStaffNotificationPopup;

function jumpToStaffPatientSchedule(apptId) {
    const popup = document.getElementById('staffNewBookingNotificationPopup');
    if (popup) popup.remove();

    const link = document.querySelector('.sidebar-link[onclick*="tab-patient-schedules"]');
    if (typeof switchTab === 'function') {
        switchTab('tab-patient-schedules', link);
    } else {
        document.querySelectorAll('.tab-pane').forEach(p => p.classList.remove('active'));
        const pTab = document.getElementById('tab-patient-schedules');
        if (pTab) pTab.classList.add('active');
        if (link) {
            document.querySelectorAll('.sidebar-link').forEach(l => l.classList.remove('active'));
            link.classList.add('active');
        }
    }
    selectedPatientApptId = apptId;
    const listView = document.getElementById('staffPatientListView');
    const detailView = document.getElementById('staffPatientDetailView');
    if (listView) {
        listView.style.setProperty('display', 'none', 'important');
        listView.classList.add('is-hidden');
    }
    if (detailView) {
        detailView.style.setProperty('display', 'block', 'important');
        detailView.classList.remove('is-hidden');
    }
    if (typeof renderStaffPatientScheduleDetail === 'function') {
        renderStaffPatientScheduleDetail(apptId);
    }
}
window.jumpToStaffPatientSchedule = jumpToStaffPatientSchedule;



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


// ==================== QUẢN LÝ XÓA SẢN PHẨM KHỎI KHO ====================
async function deleteStaffProduct(id) {
    if (!id) return;
    const cleanId = String(id).replace(/^#/, '').trim();
    const confirmed = confirm('Bạn có chắc chắn muốn XÓA sản phẩm #' + cleanId + ' khỏi kho hàng không?\nThao tác này sẽ đồng bộ xóa sản phẩm khỏi SQL Server và trang Store của Khách Hàng.');
    if (!confirmed) return;

    try {
        const res = await fetch('/api/products/' + encodeURIComponent(cleanId), {
            method: 'DELETE'
        });
        if (!res.ok) {
            const errData = await res.json().catch(() => ({}));
            throw new Error(errData.message || 'Không thể xóa sản phẩm khỏi hệ thống');
        }

        // Cập nhật bộ nhớ tạm
        if (window.staffProductsList && Array.isArray(window.staffProductsList)) {
            window.staffProductsList = window.staffProductsList.filter(x => String(x.id || '').replace(/^#/, '').trim() !== cleanId);
        }
        if (typeof PRODUCTS !== 'undefined' && Array.isArray(PRODUCTS)) {
            PRODUCTS = PRODUCTS.filter(x => String(x.id || '').replace(/^#/, '').trim() !== cleanId);
        }
        if (typeof getStoredInventory === 'function') {
            let stored = getStoredInventory();
            if (Array.isArray(stored)) {
                stored = stored.filter(x => String(x.id || '').replace(/^#/, '').trim() !== cleanId);
                saveStoredInventory(stored);
            }
        }

        // Xóa DOM trực tiếp
        const row = document.getElementById('inv-row-' + cleanId) || document.getElementById('inv-row-#' + cleanId);
        if (row) row.remove();

        renderStaffInventoryTable();
        closeModal('editProductModal');
        localStorage.setItem('bbcare_products_updated_event', String(Date.now()));
        if (typeof showToast === 'function') {
            showToast('✓ Đã xóa sản phẩm #' + cleanId + ' khỏi kho thành công!', 'success');
        } else {
            alert('✓ Đã xóa sản phẩm #' + cleanId + ' khỏi kho thành công!');
        }
    } catch(err) {
        console.error('Lỗi xóa sản phẩm:', err);
        alert('Lỗi khi xóa sản phẩm: ' + err.message);
    }
}
window.deleteStaffProduct = deleteStaffProduct;

function toggleAddProductPriceInputs(actionType) {
    const rentBox = document.getElementById('prodRentBox');
    const buyBox = document.getElementById('prodBuyBox');
    if (actionType === 'buy') {
        if (rentBox) rentBox.style.display = 'none';
        if (buyBox) buyBox.style.display = 'block';
    } else if (actionType === 'rent') {
        if (rentBox) rentBox.style.display = 'block';
        if (buyBox) buyBox.style.display = 'none';
    } else {
        if (rentBox) rentBox.style.display = 'block';
        if (buyBox) buyBox.style.display = 'block';
    }
}
window.toggleAddProductPriceInputs = toggleAddProductPriceInputs;

window.editStaffProduct = openEditProductModal;
window.editProduct = openEditProductModal;

// Tự động dọn sạch các ca dữ liệu test rác khỏi trình duyệt
function sanitizeLocalTestAppointments() {
    try {
        let removed = 0;
        let cancelledList = [];
        try {
            cancelledList = JSON.parse(localStorage.getItem('bbcare_cancelled_appt_codes') || '[]');
        } catch(_) {}

        for (let ki = 0; ki < localStorage.length; ki++) {
            const lk = localStorage.key(ki);
            if (lk && (lk === 'bbcare_appointments_db' || lk.startsWith('bbcare_appointments_db_') || lk === 'bbcare_client_appointments')) {
                try {
                    let list = JSON.parse(localStorage.getItem(lk));
                    if (Array.isArray(list)) {
                        const origLen = list.length;
                        list = list.filter(item => {
                            const pName = String(item.patientName || item.patient || '').toLowerCase();
                            const code = String(item.code || item.id || '').replace(/#/g, '').trim().toLowerCase();
                            const noPrefix = code.replace(/^bk-/, '');
                            const isTestGarbage = pName.includes('xccc') || pName.includes('llllan') || (pName.includes('abc') && pName.includes('tuổi')) || pName.includes('test bệnh nhân') || pName.includes('test 9');
                            const isCancelled = item.status === 'cancelled' || item.status === 'CANCELLED' || cancelledList.includes(code) || cancelledList.includes(noPrefix);
                            return !isTestGarbage && !isCancelled;
                        });
                        if (list.length !== origLen) {
                            removed += (origLen - list.length);
                            localStorage.setItem(lk, JSON.stringify(list));
                        }
                    }
                } catch(_) {}
            }
        }
        if (removed > 0) {
            console.log(`[BBCARE Staff] Đã tự động dọn sạch ${removed} ca dữ liệu test rác khỏi localStorage.`);
            localStorage.setItem('bbcare_appointments_sync_trigger', String(Date.now()));
        }
    } catch(e) {}
}
window.sanitizeLocalTestAppointments = sanitizeLocalTestAppointments;
try { sanitizeLocalTestAppointments(); } catch(_) {}


/* ==========================================================================
   QUẢN LÝ HÌNH THỨC THANH TOÁN SAU CHO CA BỆNH NHÂN (STAFF POSTPAID MGMT)
   ========================================================================== */

function resolveStaffApptObj(codeOrId) {
    const rawKey = String(codeOrId || '').replace(/#/g, '').trim().toUpperCase();
    const numPart = rawKey.replace(/\D/g, '');
    let appt = null;

    if (typeof staffPatientBoardRawAppts !== 'undefined' && Array.isArray(staffPatientBoardRawAppts)) {
        appt = staffPatientBoardRawAppts.find(a => 
            String(a.id) === rawKey || 
            (a.code && a.code.replace(/#/g, '').toUpperCase() === rawKey) ||
            (numPart && String(a.id) === numPart) ||
            (numPart && a.code && a.code.replace(/\D/g, '') === numPart)
        );
    }
    if (!appt) {
        try {
            const rawAppts = localStorage.getItem('bbcare_appointments_db');
            if (rawAppts) {
                const list = JSON.parse(rawAppts);
                appt = list.find(x => 
                    String(x.id) === rawKey || 
                    String(x.code || '').replace(/#/g, '').toUpperCase() === rawKey ||
                    (numPart && String(x.id) === numPart) ||
                    (numPart && x.code && String(x.code).replace(/\D/g, '') === numPart)
                );
            }
        } catch (_) {}
    }
    return appt;
}

function getStaffPaymentPlan(cleanCode, passedAppt) {
    const rawKey = String(cleanCode || '').replace(/#/g, '').trim().toUpperCase();
    const numPart = rawKey.replace(/\D/g, '');
    let plansMap = {};
    try {
        const raw = localStorage.getItem('bbcare_staff_payment_plans');
        if (raw) plansMap = JSON.parse(raw);
    } catch (_) {}

    const appt = passedAppt || resolveStaffApptObj(rawKey);

    let isVietQrPaid = false;
    let rawPayMethod = '';
    let rawPayStatus = '';

    if (appt) {
        rawPayMethod = String(appt.paymentMethod || '').toUpperCase();
        rawPayStatus = String(appt.paymentStatus || '').toUpperCase();
        if (appt.refundNote === 'PAID_VIA_PAYOS') rawPayStatus = 'PAID';
    }

    // CHỈ coi là Đã thanh toán nếu đúng là VIETQR / BANK_TRANSFER và trạng thái PAID
    if (rawPayStatus === 'PAID' && (rawPayMethod === 'VIETQR' || rawPayMethod === 'BANK_TRANSFER')) {
        isVietQrPaid = true;
    }

    // Tìm cấu hình đã lưu theo các alias để không bao giờ bị lệch ID vs Code (101 vs APP-101)
    let stored = plansMap[rawKey];
    if (!stored && appt) {
        if (appt.id && plansMap[String(appt.id).toUpperCase()]) stored = plansMap[String(appt.id).toUpperCase()];
        else if (appt.code && plansMap[String(appt.code).replace(/#/g, '').trim().toUpperCase()]) stored = plansMap[String(appt.code).replace(/#/g, '').trim().toUpperCase()];
    }
    if (!stored && numPart) {
        for (const k in plansMap) {
            if (k.replace(/\D/g, '') === numPart) {
                stored = plansMap[k];
                break;
            }
        }
    }
    if (!stored) stored = {};

    // QUY TẮC CỐT LÕI: Mặc định KHÔNG ĐƯỢC TỰ ĐỘNG LÀ THU TỪNG BUỔI.
    // Chỉ khi Staff đã mở modal và ấn Lưu chọn hình thức thì mới có plan ('PER_SESSION' hoặc 'FULL').
    let plan = null;
    if (stored.explicitlyChosen && stored.plan) {
        plan = stored.plan;
    }

    // QUY TẮC: Khi người dùng chọn "Thanh toán sau" bên User, mặc định là ĐÃ THANH TOÁN.
    // Nhân viên Staff có thể bấm trực tiếp vào nút để chuyển đổi qua lại giữa Đã thanh toán và Chưa thanh toán.
    let isFullPaid = true;
    if (stored && stored.explicitlyChosen && typeof stored.isFullPaid === 'boolean') {
        isFullPaid = stored.isFullPaid;
    } else if (stored && stored.status === 'UNPAID') {
        isFullPaid = false;
    } else if (stored && stored.status === 'PAID') {
        isFullPaid = true;
    } else {
        // Mặc định ban đầu khi User đặt 'Thanh toán sau': ĐÃ THANH TOÁN
        isFullPaid = true;
    }
    const paidSessions = Array.isArray(stored.paidSessions) ? stored.paidSessions.map(Number) : [];

    let totalAmt = 0;
    if (appt && appt.totalAmount) totalAmt = Number(appt.totalAmount);
    else if (appt && appt.price) totalAmt = Number(appt.price);
    else totalAmt = 650000;

    let daysCount = 1;
    if (appt && Array.isArray(appt.scheduleDays) && appt.scheduleDays.length > 0) {
        daysCount = appt.scheduleDays.length;
    } else if (appt && appt.totalDays) {
        daysCount = Number(appt.totalDays);
    }

    const perSessionAmt = Math.round(totalAmt / (daysCount || 1));

    return {
        key: rawKey,
        isVietQrPaid: isVietQrPaid,
        plan: plan, // null nếu chưa chọn, 'PER_SESSION' hoặc 'FULL' nếu Staff đã chọn
        isFullPaid: isFullPaid,
        paidSessions: paidSessions,
        totalAmount: totalAmt,
        daysCount: daysCount,
        perSessionAmount: perSessionAmt
    };
}

function saveStaffPaymentPlanData(cleanKey, data) {
    const rawKey = String(cleanKey || '').replace(/#/g, '').trim().toUpperCase();
    if (!rawKey) return;
    const numPart = rawKey.replace(/\D/g, '');

    let plansMap = {};
    try {
        const raw = localStorage.getItem('bbcare_staff_payment_plans');
        if (raw) plansMap = JSON.parse(raw);
    } catch (_) {}

    const appt = resolveStaffApptObj(rawKey);

    const prev = plansMap[rawKey] || (appt && appt.id && plansMap[String(appt.id)]) || {};
    const payload = {
        ...prev,
        ...data,
        updatedAt: Date.now()
    };

    // Lưu vào mọi alias để không bao giờ bị lệch khi gọi lại
    plansMap[rawKey] = payload;
    if (appt) {
        if (appt.id) plansMap[String(appt.id).toUpperCase()] = payload;
        if (appt.code) plansMap[String(appt.code).replace(/#/g, '').trim().toUpperCase()] = payload;
    }
    if (numPart) {
        plansMap[numPart] = payload;
        plansMap['APP-' + numPart] = payload;
    }

    localStorage.setItem('bbcare_staff_payment_plans', JSON.stringify(plansMap));
}

let currentSppSelectedPlan = 'PER_SESSION';
let currentSppApptKey = '';

function openStaffPaymentPlanModal(codeOrId) {
    const rawKey = String(codeOrId || '').replace(/#/g, '').trim().toUpperCase();
    currentSppApptKey = rawKey;

    const appt = resolveStaffApptObj(rawKey);
    const planInfo = getStaffPaymentPlan(rawKey, appt);

    // Mặc định trong modal gợi ý 'PER_SESSION' nếu chưa chọn, hoặc giữ nguyên lựa chọn trước đó
    currentSppSelectedPlan = planInfo.plan || 'PER_SESSION';

    const elCode = document.getElementById('sppModalCode');
    const elPatient = document.getElementById('sppModalPatient');
    const elTotal = document.getElementById('sppModalTotal');
    const elDays = document.getElementById('sppModalDays');
    const elPer = document.getElementById('sppPerSessionAmount');
    const elFull = document.getElementById('sppFullAmount');
    const elCheck = document.getElementById('sppFullPaidCheckbox');

    const displayCode = appt && appt.code ? appt.code : ('#' + rawKey);
    if (elCode) elCode.textContent = displayCode;
    if (elPatient) elPatient.textContent = (appt ? (appt.patientName || appt.name) : 'Bệnh nhân') || 'Bệnh nhân';
    if (elTotal) elTotal.textContent = Number(planInfo.totalAmount).toLocaleString('vi-VN') + 'đ';
    if (elDays) elDays.textContent = planInfo.daysCount;
    if (elPer) elPer.textContent = Number(planInfo.perSessionAmount).toLocaleString('vi-VN') + 'đ';
    if (elFull) elFull.textContent = Number(planInfo.totalAmount).toLocaleString('vi-VN') + 'đ';
    if (elCheck) elCheck.checked = Boolean(planInfo.isFullPaid);

    selectStaffPaymentPlanOption(currentSppSelectedPlan);

    if (typeof openModal === 'function') openModal('staffPaymentPlanModal');
}

function selectStaffPaymentPlanOption(opt) {
    currentSppSelectedPlan = opt;
    const optPer = document.getElementById('sppOptionPerSession');
    const optFull = document.getElementById('sppOptionFull');
    const iconPer = document.getElementById('sppCheckPerSession');
    const iconFull = document.getElementById('sppCheckFull');
    const statusBox = document.getElementById('sppFullStatusBox');

    if (opt === 'PER_SESSION') {
        if (optPer) {
            optPer.style.borderColor = '#0284c7';
            optPer.style.background = '#eff6ff';
        }
        if (optFull) {
            optFull.style.borderColor = '#e2e8f0';
            optFull.style.background = '#fff';
        }
        if (iconPer) {
            iconPer.className = 'fa-solid fa-circle-check';
            iconPer.style.color = '#0284c7';
        }
        if (iconFull) {
            iconFull.className = 'fa-regular fa-circle';
            iconFull.style.color = '#cbd5e1';
        }
        if (statusBox) statusBox.style.display = 'none';
    } else {
        if (optPer) {
            optPer.style.borderColor = '#e2e8f0';
            optPer.style.background = '#fff';
        }
        if (optFull) {
            optFull.style.borderColor = '#16a34a';
            optFull.style.background = '#f0fdf4';
        }
        if (iconPer) {
            iconPer.className = 'fa-regular fa-circle';
            iconPer.style.color = '#cbd5e1';
        }
        if (iconFull) {
            iconFull.className = 'fa-solid fa-circle-check';
            iconFull.style.color = '#16a34a';
        }
        if (statusBox) statusBox.style.display = 'block';
    }
}

function saveStaffPaymentPlanSelection() {
    if (!currentSppApptKey) return;
    const isFullPaid = Boolean(document.getElementById('sppFullPaidCheckbox')?.checked);

    saveStaffPaymentPlanData(currentSppApptKey, {
        plan: currentSppSelectedPlan,
        explicitlyChosen: true, // Đánh dấu Staff đã đích thân ấn chọn và lưu
        isFullPaid: (currentSppSelectedPlan === 'FULL') ? isFullPaid : false
    });

    if (typeof closeModal === 'function') closeModal('staffPaymentPlanModal');

    // Cập nhật lại giao diện ngay lập tức cho cả 2 view
    if (typeof selectedPatientApptId !== 'undefined' && selectedPatientApptId) {
        renderStaffPatientScheduleDetail(selectedPatientApptId);
    }
    if (typeof renderStaffPatientBoardList === 'function') {
        renderStaffPatientBoardList();
    }

    const planLabel = (currentSppSelectedPlan === 'PER_SESSION') ? 'Thu tiền theo từng buổi' : 'Thanh toán hết trọn gói';
    if (typeof showToast === 'function') {
        showToast(`Đã lưu hình thức: ${planLabel} cho ca #${currentSppApptKey}`, 'success');
    }
}

function toggleStaffDayPaid(safeApptArg, dayNum) {
    const rawKey = String(safeApptArg || '').replace(/#/g, '').trim().toUpperCase();
    const dNum = Number(dayNum);
    const planInfo = getStaffPaymentPlan(rawKey);

    let curPaid = [...planInfo.paidSessions];
    const idx = curPaid.indexOf(dNum);
    let isNowPaid = false;

    if (idx >= 0) {
        curPaid.splice(idx, 1);
        isNowPaid = false;
    } else {
        curPaid.push(dNum);
        isNowPaid = true;
    }
    curPaid.sort((a, b) => a - b);

    saveStaffPaymentPlanData(rawKey, {
        paidSessions: curPaid
    });

    if (typeof selectedPatientApptId !== 'undefined' && selectedPatientApptId) {
        renderStaffPatientScheduleDetail(selectedPatientApptId);
    }
    if (typeof renderStaffPatientBoardList === 'function') {
        renderStaffPatientBoardList();
    }

    if (typeof showToast === 'function') {
        showToast(isNowPaid ? `Đã xác nhận thu tiền Buổi ${dNum}!` : `Đã chuyển Buổi ${dNum} về Chưa thu tiền`, isNowPaid ? 'success' : 'info');
    }
}

function isApptWaitingAssign(appt, days) {
    if (!appt) return false;
    if (appt.isNeedsAssign === true) return true;
    if (typeof hasUnassignedDayInAppt === 'function' && hasUnassignedDayInAppt(appt)) return true;
    const st = String(appt.status || '').toLowerCase();
    if (st === 'pending' || st === 'pending_staff_reassign' || st === 'unassigned') return true;
    const reqNurse = appt.nurse || (Array.isArray(days) ? days.find(d => d.nurseId && d.nurseId !== 'auto' && d.nurseId !== 'none') : null);
    const nName = reqNurse ? (reqNurse.fullName || reqNurse.name || reqNurse.nurseName || '') : '';
    if (!nName || nName === 'Chờ điều phối') return true;
    if (Array.isArray(days) && days.length > 0) {
        return days.some(d => !d.nurseId || d.nurseId === 'auto' || d.nurseId === 'none' || String(d.status || '').toLowerCase() === 'pending');
    }
    return false;
}

// Render badge thanh toán siêu gọn gàng cho thẻ bệnh nhân ngoài danh sách (View 1)
function toggleStaffFullPaidQuick(safeApptArg) {
    const rawKey = String(safeApptArg || '').replace(/#/g, '').trim().toUpperCase();
    const planInfo = getStaffPaymentPlan(rawKey);
    const newStatus = !planInfo.isFullPaid;

    saveStaffPaymentPlanData(rawKey, {
        plan: 'FULL',
        explicitlyChosen: true,
        isFullPaid: newStatus
    });

    const appt = resolveStaffApptObj(rawKey);
    if (appt) {
        appt.paymentStatus = newStatus ? 'PAID' : 'UNPAID';
        if (typeof APPOINTMENTS_HISTORY !== 'undefined') {
            const item = APPOINTMENTS_HISTORY.find(x => x.code === appt.code || String(x.id) === String(appt.id));
            if (item) item.paymentStatus = appt.paymentStatus;
        }
        try {
            if (typeof saveStoredAppointments === 'function') saveStoredAppointments();
        } catch(_) {}
        try { localStorage.setItem('bbcare_appointments_sync_trigger', Date.now()); } catch (_) {}
    }

    if (typeof selectedPatientApptId !== 'undefined' && selectedPatientApptId) {
        renderStaffPatientScheduleDetail(selectedPatientApptId);
    }
    if (typeof renderStaffPatientBoardList === 'function') {
        renderStaffPatientBoardList();
    }

    if (typeof showToast === 'function') {
        showToast(newStatus ? `Đã xác nhận Thanh toán sau: Đã thanh toán cho ca #${rawKey}!` : `Đã chuyển sang Thanh toán sau: Chưa thanh toán cho ca #${rawKey}!`, newStatus ? 'success' : 'info');
    }
}
window.toggleStaffFullPaidQuick = toggleStaffFullPaidQuick;

function renderSpbPaymentPill(appt, days) {
    const cleanCode = String(appt.code || ('#BK-' + appt.id)).replace(/#/g, '').trim();
    const safeArg = appt.id ? String(appt.id) : cleanCode;
    const planInfo = getStaffPaymentPlan(cleanCode, appt);

    if (planInfo.isVietQrPaid) {
        return `<span style="background:#dcfce7; color:#15803d; border:1px solid #86efac; font-size:10.5px; font-weight:800; padding:2px 7px; border-radius:99px; display:inline-flex; align-items:center; gap:3px;" title="Khách đã thanh toán chuyển khoản VietQR"><i class="fa-solid fa-circle-check" style="font-size:10px;"></i> Đã CK</span>`;
    }

    if (isApptWaitingAssign(appt, days)) {
        return '';
    }

    if (planInfo.isFullPaid) {
        return `
            <button type="button" onclick="event.stopPropagation(); toggleStaffFullPaidQuick('${safeArg}')"
                    style="background:#dcfce7; color:#15803d; border:1px solid #86efac; font-size:10.5px; font-weight:800; padding:2px 7px; border-radius:99px; cursor:pointer; display:inline-flex; align-items:center; gap:3px; transition:all 0.15s;"
                    title="Bấm để chuyển sang Chưa thanh toán">
                <i class="fa-solid fa-circle-check" style="font-size:10px;"></i>
                <span>Thanh toán sau: Đã thanh toán</span>
            </button>
        `;
    }

    return `
        <button type="button" onclick="event.stopPropagation(); toggleStaffFullPaidQuick('${safeArg}')"
                style="background:#fff7ed; color:#c2410c; border:1px solid #fed7aa; font-size:10.5px; font-weight:800; padding:2px 7px; border-radius:99px; cursor:pointer; display:inline-flex; align-items:center; gap:3px; transition:all 0.15s;"
                title="Bấm để chuyển sang Đã thanh toán">
            <i class="fa-solid fa-clock-rotate-left" style="font-size:10px;"></i>
            <span>Thanh toán sau: Chưa thanh toán</span>
        </button>
    `;
}

// Render badge thanh toán siêu gọn trong Header chi tiết lộ trình (View 2)
function renderDetailPaymentPill(appt, days, safeApptArg) {
    const cleanCode = String(appt.code || ('#BK-' + appt.id)).replace(/#/g, '').trim();
    const safeArg = safeApptArg || (appt.id ? String(appt.id) : cleanCode);
    const planInfo = getStaffPaymentPlan(cleanCode, appt);

    if (planInfo.isVietQrPaid) {
        return `
            <span style="background:#f0fdf4; color:#15803d; border:1px solid #bbf7d0; font-weight:800; padding:2px 10px; border-radius:99px; font-size:12px; display:inline-flex; align-items:center; gap:5px;">
                <i class="fa-solid fa-circle-check" style="color:#16a34a;"></i> Chuyển khoản VietQR: <strong>Đã thanh toán</strong>
            </span>
        `;
    }

    if (isApptWaitingAssign(appt, days)) {
        return '';
    }

    if (planInfo.isFullPaid) {
        return `
            <button type="button" onclick="toggleStaffFullPaidQuick('${safeArg}')"
                    style="background:#f0fdf4; color:#15803d; border:1.5px solid #bbf7d0; font-weight:800; padding:3px 12px; border-radius:99px; font-size:12px; display:inline-flex; align-items:center; gap:6px; cursor:pointer; box-shadow:0 1px 3px rgba(22,163,74,0.12);"
                    title="Bấm để chuyển sang Chưa thanh toán">
                <i class="fa-solid fa-circle-check" style="color:#16a34a;"></i>
                <span>Thanh toán sau: <strong>Đã thanh toán</strong></span>
            </button>
        `;
    }

    return `
        <button type="button" onclick="toggleStaffFullPaidQuick('${safeArg}')"
                style="background:#fff7ed; color:#c2410c; border:1.5px solid #fed7aa; font-weight:800; padding:3px 12px; border-radius:99px; font-size:12px; display:inline-flex; align-items:center; gap:6px; cursor:pointer; box-shadow:0 1px 3px rgba(194,65,12,0.08);"
                title="Bấm để chuyển sang Đã thanh toán">
            <i class="fa-solid fa-clock-rotate-left" style="color:#ea580c;"></i>
            <span>Thanh toán sau: <strong>Chưa thanh toán</strong></span>
        </button>
    `;
}

// Render chip thu tiền buổi trong timeline từng ngày (View 2)
function renderTimelineSessionPayChip() {
    return '';
}

if (typeof window !== 'undefined') {
    window.getStaffPaymentPlan = getStaffPaymentPlan;
    window.openStaffPaymentPlanModal = openStaffPaymentPlanModal;
    window.selectStaffPaymentPlanOption = selectStaffPaymentPlanOption;
    window.saveStaffPaymentPlanSelection = saveStaffPaymentPlanSelection;
    window.toggleStaffDayPaid = toggleStaffDayPaid;
    window.renderSpbPaymentPill = renderSpbPaymentPill;
    window.renderDetailPaymentPill = renderDetailPaymentPill;
    window.renderTimelineSessionPayChip = renderTimelineSessionPayChip;
}


// =========================================================
// QUẢN LÝ GIA HẠN THUÊ THIẾT BỊ (RENTAL EXTENSIONS)
// =========================================================
let staffExtensionFilterStatus = 'all';
let staffExtensionSearchTerm = '';

function isRentalExtended(order) {
    if (!order) return false;
    if (order.extendedDays && Number(order.extendedDays) > 0) return true;
    if (order.extensionFee && Number(order.extensionFee) > 0) return true;
    const note = String(order.note || '').toLowerCase();
    return note.includes('gia hạn') || note.includes('gia han');
}
window.isRentalExtended = isRentalExtended;

function filterStaffExtensionTab(filter, btn) {
    staffExtensionFilterStatus = filter;
    document.querySelectorAll('#tab-rental-extensions .staff-pill-btn').forEach(b => b.classList.remove('active'));
    if (btn) btn.classList.add('active');
    renderStaffRentalExtensionsTable();
}
window.filterStaffExtensionTab = filterStaffExtensionTab;

function handleStaffExtensionSearch(term) {
    staffExtensionSearchTerm = (term || '').trim().toLowerCase();
    renderStaffRentalExtensionsTable();
}
window.handleStaffExtensionSearch = handleStaffExtensionSearch;

function updateStaffRentalExtensionBadge(count) {
    const badgeEl = document.getElementById('staffRentalExtensionBadge');
    if (badgeEl) {
        if (count > 0) {
            badgeEl.textContent = count;
            badgeEl.style.display = 'inline-block';
        } else {
            badgeEl.style.display = 'none';
        }
    }
}
window.updateStaffRentalExtensionBadge = updateStaffRentalExtensionBadge;

function renderStaffRentalExtensionsTable() {
    const tbody = document.getElementById('staffRentalExtensionsTableBody');
    if (!tbody) return;

    const list = getStoredEquipmentOrders();
    let extOrders = list.filter(o => o.type === 'RENT' && isRentalExtended(o));

    // Cập nhật số đếm trên Filter Pills
    const setCnt = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
    setCnt('cnt-ext-all', extOrders.length);
    setCnt('cnt-ext-vietqr', extOrders.filter(o => o.extensionPaymentMethod === 'VIETQR' || o.extensionPaymentStatus === 'PAID').length);
    setCnt('cnt-ext-cash', extOrders.filter(o => o.extensionPaymentMethod === 'CASH' || o.extensionPaymentMethod === 'COD').length);
    setCnt('cnt-ext-unpaid', extOrders.filter(o => o.extensionPaymentStatus !== 'PAID').length);

    // Cập nhật sidebar badge: số đơn gia hạn chưa thu tiền
    const unpaidCount = extOrders.filter(o => o.extensionPaymentStatus !== 'PAID').length;
    updateStaffRentalExtensionBadge(unpaidCount > 0 ? unpaidCount : extOrders.length);

    // Lọc theo trạng thái
    if (staffExtensionFilterStatus === 'VIETQR_PAID') {
        extOrders = extOrders.filter(o => o.extensionPaymentMethod === 'VIETQR' || o.extensionPaymentStatus === 'PAID');
    } else if (staffExtensionFilterStatus === 'CASH_COLLECT') {
        extOrders = extOrders.filter(o => o.extensionPaymentMethod === 'CASH' || o.extensionPaymentMethod === 'COD');
    } else if (staffExtensionFilterStatus === 'UNPAID') {
        extOrders = extOrders.filter(o => o.extensionPaymentStatus !== 'PAID');
    }

    // Tìm kiếm
    if (staffExtensionSearchTerm) {
        extOrders = extOrders.filter(o => {
            const text = `${o.orderId} ${o.customerName} ${o.phone} ${o.title} ${o.address}`.toLowerCase();
            return text.includes(staffExtensionSearchTerm);
        });
    }

    if (extOrders.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;padding:32px;color:#64748b;font-weight:600;"><i class="fa-solid fa-inbox" style="font-size:26px;display:block;margin-bottom:8px;color:#94a3b8;"></i>Chưa có đơn thuê nào được gia hạn thêm ngày.</td></tr>';
        tbody.removeAttribute('data-rendered-hash');
        return;
    }

    const newHtml = extOrders.map(order => {
        const cleanOrderId = String(order.orderId || '').replace(/^[#\s]+/, '');
        const custName = order.customerName || 'Khách hàng';
        const phone = order.phone || '';
        const addr = order.address || 'Đà Nẵng';
        const cleanTitle = String(order.title || 'Thiết bị y tế BBCare').replace(/\[.*?\]/gs, '').replace(/\(Thuê thiết bị\)/gi, '').trim();

        const extDays = Number(order.extendedDays) || 7;
        const totalRentDays = Number(order.rentDays) || (3 + extDays);
        const originalDays = Math.max(1, totalRentDays - extDays);

        // Tính cước gia hạn
        const dailyRate = Number(order.dailyRate) || Math.round((Number(order.totalPrice) || 1400000) / totalRentDays) || 200000;
        const extFee = (typeof order.extensionFee === 'number' && order.extensionFee > 0) ? order.extensionFee : (extDays * dailyRate);
        const extFeeDisplay = extFee.toLocaleString('vi-VN') + 'đ';

        // Phương thức thanh toán
        const pMethod = String(order.extensionPaymentMethod || (order.paymentMethod === 'VIETQR' ? 'VIETQR' : 'CASH')).toUpperCase();
        const isCash = (pMethod === 'CASH' || pMethod === 'COD');
        const isPaid = (order.extensionPaymentStatus === 'PAID');

        let paymentBadge = '';
        if (isPaid) {
            paymentBadge = `
                <div style="display:inline-flex;flex-direction:column;gap:3px;">
                    <span style="background:#dcfce7;color:#15803d;border:1px solid #86efac;font-size:11px;font-weight:800;padding:3px 8px;border-radius:6px;display:inline-flex;align-items:center;gap:4px;">
                        <i class="fa-solid ${isCash ? 'fa-money-bill-wave' : 'fa-qrcode'}"></i> ${isCash ? 'Đã thu tiền mặt' : 'Đã TT (Chuyển khoản)'}
                    </span>
                    <button type="button" onclick="openStaffExtensionPaymentChooser(event, '${order.orderId}', '${order.rawId || order.dbId || ''}')" style="background:none;border:none;color:#0284c7;font-size:10px;font-weight:700;cursor:pointer;text-align:left;padding:0;text-decoration:underline;">Đổi trạng thái</button>
                </div>
            `;
        } else {
            paymentBadge = `
                <div style="display:inline-flex;flex-direction:column;gap:3px;">
                    <span style="background:#fff7ed;color:#c2410c;border:1px solid #fed7aa;font-size:11px;font-weight:800;padding:3px 8px;border-radius:6px;display:inline-flex;align-items:center;gap:4px;">
                        <i class="fa-solid fa-money-bill-wave" style="color:#ea580c;"></i> Tiền mặt tại nhà (Chưa TT)
                    </span>
                    <button type="button" onclick="confirmStaffExtensionPayment('${order.orderId}', 'PAID', 'CASH')" style="background:linear-gradient(135deg,#16a34a,#15803d);color:#fff;border:none;border-radius:6px;padding:3px 8px;font-size:10.5px;font-weight:750;cursor:pointer;display:inline-flex;align-items:center;gap:3px;box-shadow:0 2px 4px rgba(22,163,74,0.2);">
                        <i class="fa-solid fa-check"></i> Xác nhận đã thu ${extFeeDisplay}
                    </button>
                </div>
            `;
        }

        return `
            <tr id="ext-row-${order.orderId}">
                <td>
                    <div style="font-weight:800;color:#0f172a;font-size:13.5px;line-height:1.3;margin-bottom:2px;">${custName}</div>
                    <div style="margin-bottom:3px;">
                        ${phone ? `<span style="font-size:11.5px;color:#0284c7;font-weight:800;white-space:nowrap;display:inline-flex;align-items:center;gap:3px;background:#f0f9ff;padding:1px 6px;border-radius:4px;border:1px solid #bae6fd;"><i class="fa-solid fa-phone" style="font-size:9.5px;"></i> ${phone}</span>` : ''}
                    </div>
                    <div style="display:flex;align-items:center;gap:6px;margin-bottom:3px;">
                        <span style="background:#e0f2fe;color:#0369a1;font-size:10.5px;font-weight:800;padding:1px 6px;border-radius:4px;">#${cleanOrderId}</span>
                        <span style="font-size:11px;color:#64748b;">Hợp đồng thuê</span>
                    </div>
                    <div onclick="toggleExpandAddress(this)" style="font-size:11px;color:#64748b;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:230px;cursor:pointer;line-height:1.3;" title="Bấm xem đầy đủ địa chỉ">
                        <i class="fa-solid fa-location-dot" style="color:#ef4444;font-size:9.5px;margin-right:2px;"></i>${addr}
                    </div>
                </td>
                <td>
                    <strong style="color:#0f172a;font-size:13px;line-height:1.35;display:block;margin-bottom:4px;">${cleanTitle}</strong>
                    <div style="font-size:11.5px;color:#0f172a;margin-bottom:2px;">
                        Hạn thuê mới: <strong style="color:#0284c7;font-size:12.5px;">${order.endDate || 'Theo hợp đồng'}</strong>
                    </div>
                    <div style="font-size:11px;color:#64748b;">
                        Tổng chu kỳ: <strong>${totalRentDays} ngày</strong> (Gốc: ${originalDays} ngày + Gia hạn: <strong>${extDays} ngày</strong>)
                    </div>
                </td>
                <td>
                    <div style="display:inline-flex;align-items:center;gap:4px;background:#f0f9ff;border:1px solid #bae6fd;padding:2px 7px;border-radius:6px;font-size:11.5px;font-weight:800;color:#0369a1;margin-bottom:4px;">
                        <i class="fa-solid fa-calendar-plus"></i> +${extDays} ngày thêm
                    </div>
                    <div style="font-size:11px;color:#64748b;margin-bottom:2px;">
                        Đơn giá: ${dailyRate.toLocaleString('vi-VN')}đ / ngày
                    </div>
                    <div>
                        <span style="font-size:11px;color:#475569;font-weight:600;">Cước phát sinh:</span>
                        <strong style="color:#059669;font-size:14px;font-weight:850;display:block;">+${extFeeDisplay}</strong>
                    </div>
                </td>
                <td>
                    ${paymentBadge}
                </td>
                <td style="text-align:center; vertical-align:middle;">
                    <div style="display:flex;flex-direction:column;align-items:center;gap:5px;">
                        <button type="button" class="btn-action-sm" onclick="openStaffSendNotificationModal('${order.orderId}')" style="padding:5px 10px;border-radius:7px;border:1px solid #cbd5e1;background:#fff;color:#0f172a;font-size:11px;font-weight:700;cursor:pointer;display:inline-flex;align-items:center;gap:4px;" title="Gửi thông báo xác nhận gia hạn">
                            <i class="fa-solid fa-bell" style="color:#0284c7;"></i> Báo khách
                        </button>
                        <button type="button" onclick="openStaffExtensionPaymentChooser(event, '${order.orderId}', '${order.rawId || order.dbId || ''}')" style="padding:4px 8px;border-radius:6px;border:1px solid #e2e8f0;background:#f8fafc;color:#475569;font-size:10.5px;font-weight:600;cursor:pointer;">
                            <i class="fa-solid fa-sliders"></i> Tùy chọn TT
                        </button>
                    </div>
                </td>
            </tr>
        `;
    }).join('');

    if (tbody.getAttribute('data-rendered-hash') !== newHtml) {
        tbody.innerHTML = newHtml;
        tbody.setAttribute('data-rendered-hash', newHtml);
    }
}
window.renderStaffRentalExtensionsTable = renderStaffRentalExtensionsTable;

async function confirmStaffExtensionPayment(orderId, newStatus, newMethod) {
    const list = getStoredEquipmentOrders();
    const order = findEquipmentOrder(orderId, list);
    if (!order) return;

    order.extensionPaymentStatus = newStatus || 'PAID';
    if (newMethod) order.extensionPaymentMethod = newMethod;
    order._localUpdated = Date.now();

    saveStoredEquipmentOrders(list);
    renderStaffRentalExtensionsTable();
    renderStaffRentalOrdersTable();

    // Đồng bộ API SQL Server
    try {
        const targetId = order.rawId || order.orderId;
        await fetch(`/api/orders/${encodeURIComponent(targetId)}/extension-payment-status`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                paymentStatus: newStatus || 'PAID',
                paymentMethod: newMethod || order.extensionPaymentMethod || 'CASH'
            })
        });
    } catch(e) {
        console.warn('Sync extension payment error:', e);
    }

    const methodLabel = (newMethod === 'CASH' || order.extensionPaymentMethod === 'CASH') ? 'Tiền mặt' : 'Chuyển khoản (CK)';
    showToast(`Đã xác nhận thu tiền gia hạn đơn #${order.orderId} (${methodLabel}) thành công!`, 'success');
}
window.confirmStaffExtensionPayment = confirmStaffExtensionPayment;

function openStaffExtensionPaymentChooser(event, orderId, rawId) {
    if (event) {
        if (typeof event.stopPropagation === 'function') event.stopPropagation();
        if (typeof event.preventDefault === 'function') event.preventDefault();
    }
    closeAllPaymentChoosers();

    const btn = event ? event.currentTarget : null;
    const rect = btn ? btn.getBoundingClientRect() : { bottom: 200, left: 300 };

    const pop = document.createElement('div');
    pop.id = 'staffPaymentChooserPopover';
    pop.style.position = 'fixed';
    pop.style.top = Math.min(window.innerHeight - 180, rect.bottom + 4) + 'px';
    pop.style.left = Math.max(12, Math.min(window.innerWidth - 210, rect.left - 50)) + 'px';
    pop.style.zIndex = '9999999';
    pop.style.background = '#ffffff';
    pop.style.border = '1px solid #cbd5e1';
    pop.style.borderRadius = '10px';
    pop.style.boxShadow = '0 10px 25px -3px rgba(0,0,0,0.2), 0 4px 6px -4px rgba(0,0,0,0.1)';
    pop.style.padding = '8px';
    pop.style.display = 'flex';
    pop.style.flexDirection = 'column';
    pop.style.gap = '5px';
    pop.style.minWidth = '200px';

    pop.innerHTML = `
        <div style="font-size:10.5px;font-weight:800;color:#64748b;padding:2px 4px;text-transform:uppercase;letter-spacing:0.4px;">
            <i class="fa-solid fa-calendar-plus"></i> Thanh toán tiền gia hạn:
        </div>
        <button type="button" onclick="staffSetExtensionPayment('${orderId}', '${rawId}', 'PAID', 'VIETQR')" style="background:#eff6ff;border:1px solid #bfdbfe;color:#1d4ed8;padding:6px 10px;border-radius:6px;font-size:12px;font-weight:750;cursor:pointer;display:flex;align-items:center;gap:6px;text-align:left;">
            <i class="fa-solid fa-qrcode" style="color:#0284c7;font-size:13px;"></i> Đã TT (Chuyển khoản)
        </button>
        <button type="button" onclick="staffSetExtensionPayment('${orderId}', '${rawId}', 'PAID', 'CASH')" style="background:#f0fdf4;border:1px solid #bbf7d0;color:#15803d;padding:6px 10px;border-radius:6px;font-size:12px;font-weight:750;cursor:pointer;display:flex;align-items:center;gap:6px;text-align:left;">
            <i class="fa-solid fa-money-bill-wave" style="color:#16a34a;font-size:13px;"></i> Đã thu tiền mặt tại nhà
        </button>
        <div style="border-top:1px dashed #e2e8f0;margin-top:2px;padding-top:4px;">
            <button type="button" onclick="staffSetExtensionPayment('${orderId}', '${rawId}', 'UNPAID', 'CASH')" style="background:#fff7ed;border:1px solid #fed7aa;color:#c2410c;padding:5px 8px;border-radius:6px;font-size:11px;font-weight:700;cursor:pointer;display:flex;align-items:center;gap:5px;width:100%;text-align:left;">
                <i class="fa-solid fa-clock"></i> Chưa TT (Chờ thu tiền mặt)
            </button>
        </div>
    `;
    document.body.appendChild(pop);

    const closeListener = function(e) {
        if (!pop.contains(e.target) && e.target !== btn && (!btn || !btn.contains(e.target))) {
            closeAllPaymentChoosers();
            document.removeEventListener('click', closeListener);
        }
    };
    setTimeout(() => document.addEventListener('click', closeListener), 10);
}
window.openStaffExtensionPaymentChooser = openStaffExtensionPaymentChooser;

window.staffSetExtensionPayment = async function(orderId, rawId, newStatus = 'PAID', newMethod = 'VIETQR') {
    closeAllPaymentChoosers();
    confirmStaffExtensionPayment(orderId, newStatus, newMethod);
};

// Tự động lắng nghe sự kiện gia hạn từ màn hình khách hàng qua BroadcastChannel
if (typeof BroadcastChannel !== 'undefined') {
  try {
    const bc = new BroadcastChannel('bbcare_notification_channel');
    bc.onmessage = function(ev) {
      if (ev.data && (ev.data.type === 'ORDER_EXTENDED' || ev.data.type === 'ORDER_UPDATED')) {
        _staffEquipmentOrdersMemory = null;
        const list = getStoredEquipmentOrders();
        renderStaffEquipmentOrdersTable(list);
        renderStaffEquipmentReturnTable();
        if (typeof renderStaffRentalExtensionsTable === 'function') renderStaffRentalExtensionsTable();
        if (typeof updateStaffProductReviewsBadge === 'function') updateStaffProductReviewsBadge();
      }
      if (ev.data && (ev.data.type === 'PRODUCT_REVIEW_ADDED' || ev.data.type === 'PRODUCT_REVIEW_UPDATED')) {
        if (typeof renderStaffProductReviewsTable === 'function') renderStaffProductReviewsTable();
      }
    };
  } catch(e) {}
}

// =========================================================
// QUẢN LÝ ĐÁNH GIÁ SẢN PHẨM & THIẾT BỊ Y TẾ (STAFF PORTAL)
// =========================================================

let currentStaffProductReviewsList = [];
let staffProductReviewFilterStar = 'all';

function resolveStaffProductImage(title, fallbackImg) {
    if (fallbackImg && !fallbackImg.includes('unsplash.com') && !fallbackImg.includes('1584017911766') && fallbackImg.startsWith('/uploads/')) return fallbackImg;
    const t = String(title || '').toLowerCase();
    if (t.includes('nhiệt kế') || t.includes('omron') || t.includes('mc-720') || t.includes('thân nhiệt')) return '/uploads/Screenshot_2026-10-14_085150_1791942745173.png';
    if (t.includes('bình oxy') || t.includes('bình oxi') || t.includes('khí oxy') || t.includes('40l')) return '/uploads/Screenshot_2026-10-14_090043_1791943286228.png';
    if (t.includes('muối') || t.includes('gạc') || t.includes('vĩnh phúc')) return '/uploads/Screenshot_2026-10-14_074909_1791941518066.png';
    if (t.includes('spo2') || t.includes('upm50') || t.includes('nhịp tim')) return '/uploads/Screenshot_2026-10-14_083300_1791941608938.png';
    if (t.includes('hút dịch') || t.includes('yuwell 7e') || t.includes('hút đờm')) return '/uploads/Screenshot_2026-10-14_083105_1791941547792.png';
    if (t.includes('giường') || t.includes('nakawa')) return '/uploads/p_hospital_bed.jpg';
    if (t.includes('máy tạo oxy') || (t.includes('oxy') && t.includes('5 lít')) || t.includes('7f-5d')) return '/uploads/may_tho.png';
    if (t.includes('máy thở') || t.includes('ventilator') || t.includes('không xâm lấn')) return '/uploads/Screenshot_2026-10-14_085901_1791943175245.png';
    if (t.includes('đệm') || t.includes('loét')) return '/uploads/p_anti_bedsore_mat.jpg';
    if (t.includes('xe lăn')) return '/uploads/Screenshot_2026-10-14_085630_1791943067184.png';
    if (t.includes('khung tập đi')) return '/uploads/p_commode_walker.jpg';
    if (t.includes('đường huyết') || t.includes('on call')) return '/uploads/Screenshot_2026-10-14_085150_1791942745173.png';
    if (t.includes('hồng ngoại') && !t.includes('nhiệt kế')) return '/uploads/p_infrared_lamp.jpg';
    if (t.includes('vàng da')) return '/uploads/p_jaundice_lamp.jpg';
    if (t.includes('glucosamine') || t.includes('khớp')) return '/uploads/Screenshot_2026-10-14_084650_1791942441805.png';
    if (t.includes('sữa') || t.includes('colostrum')) return '/uploads/Screenshot_2026-10-14_085356_1791942877833.png';
    if (t.includes('omega') || t.includes('dầu cá')) return '/uploads/p_tpcn_omega.jpg';
    if (t.includes('canxi') || t.includes('calci')) return '/uploads/p_tpcn_calci.jpg';
    if (t.includes('bơm tiêm') || t.includes('terumo')) return '/uploads/p_syringe_pump.jpg';
    if (t.includes('tiêm')) return '/uploads/Screenshot_2026-10-14_074443_1791938730848.png';
    if (fallbackImg && !fallbackImg.includes('unsplash.com') && !fallbackImg.includes('1584017911766')) return fallbackImg;
    return '/uploads/may_tho.png';
}

function sanitizeVietnameseReviewText(str) {
    if (!str) return '';
    let s = String(str);
    s = s.replace(/Ch\?t lu\?ng thi\?t b\? v[aàÃ\s]*d\?ch v\? r\?t t\?t,?\s*gia\s*d[iì]nh\s*h[aà]i\s*l[oò]ng\.?/gi, 'Chất lượng thiết bị và dịch vụ rất tốt, gia đình hài lòng.')
         .replace(/Ch\?t lu\?ng thi\?t b\? v[aàÃ\s]*d\?ch v\? r\?t t\?t/gi, 'Chất lượng thiết bị và dịch vụ rất tốt')
         .replace(/\?\s*M[aá]y m\?i\s*&\s*ho\?t d\?ng r\?t t\?t/gi, '✨ Máy mới & hoạt động rất tốt')
         .replace(/\?+\s*Giao h[aà]ng nhanh\s*&\s*d[uú]ng h\?n/gi, '🚚 Giao hàng nhanh & đúng hẹn')
         .replace(/KTV hÆ°á»›ng dáº«n/gi, 'KTV hướng dẫn')
         .replace(/gia dình hài lòng\.?/gi, 'Gia đình rất hài lòng.')
         .replace(/\bCh\?t lu\?ng\b/gi, 'Chất lượng')
         .replace(/\bthi\?t b\?\b/gi, 'thiết bị')
         .replace(/\bd\?ch v\?\b/gi, 'dịch vụ')
         .replace(/\br\?t t\?t\b/gi, 'rất tốt')
         .replace(/\bho\?t d\?ng\b/gi, 'hoạt động')
         .replace(/\bm\?i\b/gi, 'mới');
    return s;
}

function getStaffProductReviews() {
    let list = [];
    try {
        const raw = localStorage.getItem('bbcare_all_product_reviews');
        if (raw) {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed) && parsed.length > 0) list = parsed;
        }
    } catch (e) { }

    if (list.length === 0) {
        list = [
            {
                id: 'REV-101',
                productId: 'p_oxy_machine',
                orderId: '#RNT-2026-101',
                productTitle: 'Máy Tạo Oxy 5 Lít Yuwell 7F-5D',
                customerName: 'Bác Nguyễn Văn An',
                customerPhone: '0908 786 168',
                rating: 5,
                tags: ['✨ Máy mới & hoạt động rất tốt', '🚚 Giao hàng nhanh & đúng hẹn', '🩺 KTV hướng dẫn sử dụng chu đáo'],
                comment: 'Máy chạy êm ái, lượng oxy ra đều và rất khỏe. Kỹ thuật viên giao tận nhà đúng giờ, đo thử nồng độ chuẩn xác mới bàn giao. Gia đình tôi rất an tâm.',
                reviewDate: '05/11/2026',
                img: '/uploads/may_tho.png'
            },
            {
                id: 'REV-102',
                productId: 'p_hospital_bed',
                orderId: '#RNT-2026-102',
                productTitle: 'Giường Y Tế Đa Năng Tay Quay Nakawa',
                customerName: 'Chị Lê Thị Thu Hà',
                customerPhone: '0912 345 678',
                rating: 5,
                tags: ['✨ Máy mới & hoạt động rất tốt', '📦 Đóng gói cẩn thận & vô khuẩn'],
                comment: 'Giường rất chắc chắn, nâng lưng và hạ chân nhẹ nhàng, có bàn ăn và bô vệ sinh tiện lợi giúp việc chăm sóc mẹ tôi đỡ vất vả hơn nhiều.',
                reviewDate: '06/11/2026',
                img: '/uploads/p_hospital_bed.jpg'
            },
            {
                id: 'REV-103',
                productId: 'p_spo2_monitor',
                orderId: '#RNT-2026-103',
                productTitle: 'Máy Đo Nồng Độ Oxy SpO2 & Nhịp Tim Cầm Tay uPM50',
                customerName: 'Anh Trần Quốc Bảo',
                customerPhone: '0935 888 999',
                rating: 5,
                tags: ['💯 Hàng chính hãng chuẩn y tế', '🚚 Giao hàng nhanh & đúng hẹn'],
                comment: 'Đo nhịp tim và SpO2 cực nhạy, hiển thị sóng đồ thị chuẩn xác. Rất đáng tin cậy.',
                reviewDate: '07/11/2026',
                img: '/uploads/Screenshot_2026-10-14_083300_1791941608938.png'
            },
            {
                id: 'REV-104',
                productId: 'p_tpcn1',
                orderId: '#BUY-2026-104',
                productTitle: 'Viên Uống Bổ Khớp Glucosamine & Chondroitin 1500mg',
                customerName: 'Cô Phạm Thị Mai',
                customerPhone: '0905 111 222',
                rating: 5,
                tags: ['💯 Hàng chính hãng chuẩn y tế', '✨ Hàng mới chính hãng'],
                comment: 'Sản phẩm date xa, tem mác chính hãng rõ ràng. Mẹ tôi dùng đều đặn khớp gối đỡ đau nhức khi đi lại.',
                reviewDate: '07/11/2026',
                img: '/uploads/Screenshot_2026-10-14_084650_1791942441805.png'
            }
        ];
    }

    // Tự động gộp các đơn hàng đã được khách hàng đánh giá trong kho thiết bị
    const storedOrders = (typeof getStoredEquipmentOrders === 'function') ? getStoredEquipmentOrders() : [];
    storedOrders.forEach(o => {
        if (o && o.rating && Number(o.rating) > 0) {
            const rawId = String(o.orderId || o.code || o.id || '').trim();
            const withHash = rawId.startsWith('#') ? rawId : '#' + rawId;
            const exists = list.some(r => r.orderId && (r.orderId === withHash || r.orderId.replace(/#/g, '') === rawId.replace(/#/g, '')));
            
            const rawTitle = (o.title || o.name || 'Thiết bị y tế BBCare')
                .replace(/\[.*?\]/gs, '')
                .replace(/\(Thuê thiết bị\)/gi, '')
                .replace(/\(Mua mới\)/gi, '')
                .trim();
            const cleanImg = resolveStaffProductImage(rawTitle, o.img);
            const cleanComment = sanitizeVietnameseReviewText(o.reviewText || 'Thiết bị hoạt động rất tốt, kỹ thuật viên giao hàng tận nơi hướng dẫn chu đáo.');
            let cleanTags = ['✨ Thiết bị hoạt động tốt', '👍 Phục vụ tận tâm'];
            if (o.reviewTags) {
                if (Array.isArray(o.reviewTags)) cleanTags = o.reviewTags.map(sanitizeVietnameseReviewText);
                else if (typeof o.reviewTags === 'string') cleanTags = o.reviewTags.split(',').map(s => sanitizeVietnameseReviewText(s.trim()));
            }

            if (!exists) {
                list.unshift({
                    id: 'REV-' + rawId.replace(/#/g, ''),
                    productId: o.productId || '',
                    orderId: withHash,
                    productTitle: rawTitle,
                    customerName: o.customerName || 'Nguyễn Văn An',
                    customerPhone: o.customerPhone || '0908 786 168',
                    rating: Number(o.rating),
                    tags: cleanTags,
                    comment: cleanComment,
                    reviewDate: o.reviewDate || '13/11/2026',
                    img: cleanImg
                });
            } else {
                const match = list.find(r => r.orderId && (r.orderId === withHash || r.orderId.replace(/#/g, '') === rawId.replace(/#/g, '')));
                if (match) {
                    match.productTitle = rawTitle;
                    match.img = cleanImg;
                    match.comment = cleanComment;
                    match.tags = cleanTags;
                }
            }
        }
    });

    // Làm sạch toàn bộ text và ảnh cho tất cả review
    list.forEach(item => {
        item.productTitle = (item.productTitle || 'Thiết bị y tế BBCare').replace(/\[.*?\]/gs, '').replace(/\(Thuê thiết bị\)/gi, '').replace(/\(Mua mới\)/gi, '').trim();
        item.img = resolveStaffProductImage(item.productTitle, item.img);
        item.comment = sanitizeVietnameseReviewText(item.comment);
        if (Array.isArray(item.tags)) {
            item.tags = item.tags.map(sanitizeVietnameseReviewText);
        }
    });

    try {
        localStorage.setItem('bbcare_all_product_reviews', JSON.stringify(list));
    } catch(e) {}

    // Nạp các phản hồi từ Staff đã lưu
    let repliesMap = {};
    try {
        const rawReplies = localStorage.getItem('bbcare_staff_product_replies');
        if (rawReplies) repliesMap = JSON.parse(rawReplies);
    } catch(e) {}

    list.forEach(item => {
        if (repliesMap[item.id] || repliesMap[item.orderId]) {
            item.staffReply = repliesMap[item.id] || repliesMap[item.orderId];
        }
    });

    return list;
}

let staffProductCardCatFilter = 'all';
let selectedStaffProductForReview = null;

function getStaffStoreProductsList() {
    let prods = [];
    if (typeof PRODUCTS !== 'undefined' && Array.isArray(PRODUCTS) && PRODUCTS.length > 0) {
        prods = JSON.parse(JSON.stringify(PRODUCTS));
    } else {
        prods = [
            { id: 'p_oxy_machine', title: 'Máy Tạo Oxy (5L / 10L)', cat: 'hohap', img: '/uploads/may_tho.png', rentPrice: 350000, buyPrice: 12500000 },
            { id: 'p_hospital_bed', title: 'Giường Y Tế Đa Năng Tay Quay Nakawa', cat: 'chamsoc', img: '/uploads/p_hospital_bed.jpg', rentPrice: 500000, buyPrice: 16800000 },
            { id: 'p_spo2_monitor', title: 'Máy Đo SpO2 Cầm Tay uPM50', cat: 'the-thao', img: '/uploads/Screenshot_2026-10-14_083300_1791941608938.png', rentPrice: 100000, buyPrice: 2850000 },
            { id: 'p_suction', title: 'Máy Hút Dịch Y Tế Yuwell', cat: 'hohap', img: '/uploads/Screenshot_2026-10-14_083105_1791941547792.png', rentPrice: 150000, buyPrice: 2450000 },
            { id: 'p_oxy_tank', title: 'Bình Khí Oxy Y Tế Chuyên Dụng (6L / 10L / 40L)', cat: 'hohap', img: '/uploads/Screenshot_2026-10-14_090043_1791943286228.png', rentPrice: 150000, buyPrice: 2100000 },
            { id: 'p_ventilator', title: 'Máy Thở Không Xâm Lấn BiPAP / CPAP', cat: 'hohap', img: '/uploads/Screenshot_2026-10-14_085901_1791943175245.png', rentPrice: 850000, buyPrice: 48000000 },
            { id: 'p_anti_bedsore_mat', title: 'Đệm Hơi Chống Loét Cao Cấp Có Bơm Điện Tự Động', cat: 'chamsoc', img: '/uploads/p_anti_bedsore_mat.jpg', rentPrice: 120000, buyPrice: 1850000 },
            { id: 'p_wheelchair', title: 'Xe Lăn Tay Tiêu Chuẩn & Xe Lăn Đa Năng', cat: 'hotro', img: '/uploads/Screenshot_2026-10-14_085630_1791943067184.png', rentPrice: 120000, buyPrice: 2450000 },
            { id: 'p_commode_walker', title: 'Khung Tập Đi Hỗ Trợ Phục Hồi Chức Năng', cat: 'phuc-hoi', img: '/uploads/p_commode_walker.jpg', rentPrice: 80000, buyPrice: 1250000 },
            { id: 'p_glucose_meter', title: 'Máy Đo Đường Huyết Tự Động On-Call Plus', cat: 'vat-tu', img: '/uploads/Screenshot_2026-10-14_085150_1791942745173.png', buyPrice: 650000 },
            { id: 'p_infrared_lamp', title: 'Đèn Hồng Ngoại Trị Liệu Giảm Đau Xương Khớp', cat: 'phuc-hoi', img: '/uploads/p_infrared_lamp.jpg', rentPrice: 80000, buyPrice: 950000 },
            { id: 'p_jaundice_lamp', title: 'Đèn Chiếu Vàng Da Sơ Sinh', cat: 'chamsoc', img: '/uploads/p_jaundice_lamp.jpg', rentPrice: 300000, buyPrice: 12000000 },
            { id: 'p_tpcn1', title: 'Viên Uống Bổ Xương Khớp Glucosamine & Chondroitin 1500mg', cat: 'tpcn', img: '/uploads/Screenshot_2026-10-14_084650_1791942441805.png', buyPrice: 680000 }
        ];
    }
    // Gộp thêm các sản phẩm xuất hiện trong danh sách review nhưng chưa có trong danh mục
    try {
        const allRevs = getStaffProductReviews();
        allRevs.forEach(r => {
            if (!r || !r.productTitle) return;
            const rTitle = r.productTitle.trim();
            const exists = prods.some(p => {
                if (r.productId && p.id === r.productId) return true;
                const pTitle = (p.title || p.full || '').trim();
                return pTitle.toLowerCase() === rTitle.toLowerCase();
            });
            if (!exists) {
                prods.push({
                    id: r.productId || ('p_' + Math.random().toString(36).substring(2, 7)),
                    title: rTitle,
                    full: rTitle,
                    cat: rTitle.toLowerCase().includes('viên') ? 'tpcn' : 'hohap',
                    img: resolveStaffProductImage(rTitle, r.img),
                    rentPrice: 200000
                });
            }
        });
    } catch (e) {}

    prods.forEach(p => {
        p.img = resolveStaffProductImage(p.title || p.full, p.img);
    });
    return prods;
}

function getReviewsForProduct(product) {
    if (!product) return [];
    const allReviews = getStaffProductReviews();
    const pTitle = (product.title || product.full || '').toLowerCase().trim();
    const pId = String(product.id || '').toLowerCase().trim();

    return allReviews.filter(r => {
        if (!r) return false;
        if (r.productId && String(r.productId).toLowerCase().trim() === pId) return true;
        const rTitle = (r.productTitle || '').toLowerCase().trim();
        if (rTitle && pTitle && (rTitle === pTitle || rTitle.includes(pTitle) || pTitle.includes(rTitle))) return true;
        if (pTitle.includes('spo2') && rTitle.includes('spo2')) return true;
        if (pTitle.includes('hút dịch') && (rTitle.includes('hút dịch') || rTitle.includes('hút đờm'))) return true;
        if (pTitle.includes('tạo oxy') && rTitle.includes('tạo oxy')) return true;
        if (pTitle.includes('giường') && rTitle.includes('giường')) return true;
        if (pTitle.includes('bình') && pTitle.includes('oxy') && rTitle.includes('bình') && rTitle.includes('oxy')) return true;
        if (pTitle.includes('máy thở') && rTitle.includes('máy thở')) return true;
        if (pTitle.includes('đệm') && rTitle.includes('đệm')) return true;
        if (pTitle.includes('xe lăn') && rTitle.includes('xe lăn')) return true;
        if (pTitle.includes('khung tập') && rTitle.includes('khung tập')) return true;
        if (pTitle.includes('đường huyết') && rTitle.includes('đường huyết')) return true;
        if (pTitle.includes('hồng ngoại') && rTitle.includes('hồng ngoại')) return true;
        if (pTitle.includes('vàng da') && rTitle.includes('vàng da')) return true;
        if (pTitle.includes('glucosamine') && rTitle.includes('glucosamine')) return true;
        return false;
    });
}

function renderStaffProductsReviewGrid() {
    const grid = document.getElementById('staffProductCardsGrid');
    if (!grid) return;

    const searchInput = document.getElementById('staffProductCardSearchInput');
    const searchVal = (searchInput ? searchInput.value : '').toLowerCase().trim();

    const prods = getStaffStoreProductsList();

    const filteredProds = prods.filter(p => {
        if (staffProductCardCatFilter === 'rent') {
            if (!p.rentPrice && !p.hasDualAction && p.cat === 'tpcn') return false;
        } else if (staffProductCardCatFilter === 'buy') {
            if (!p.buyPrice && !p.hasDualAction && !p.price) return false;
        } else if (staffProductCardCatFilter === 'tpcn') {
            const t = (p.title || '').toLowerCase();
            if (p.cat !== 'tpcn' && p.cat !== 'vat-tu' && !t.includes('viên') && !t.includes('glucosamine') && !t.includes('thuốc')) return false;
        }

        if (searchVal) {
            const t = (p.title || p.full || '').toLowerCase();
            const d = (p.desc || '').toLowerCase();
            return t.includes(searchVal) || d.includes(searchVal);
        }
        return true;
    });

    if (filteredProds.length === 0) {
        grid.innerHTML = `
            <div style="grid-column:1/-1;text-align:center;padding:60px 20px;color:#64748b;background:#fff;border-radius:14px;border:1px dashed #cbd5e1;">
                <i class="fa-solid fa-box-open" style="font-size:36px;color:#94a3b8;margin-bottom:12px;display:block;"></i>
                <strong style="font-size:15px;color:#334155;">Không tìm thấy sản phẩm nào phù hợp</strong>
                <p style="margin:6px 0 0;font-size:12.5px;color:#94a3b8;">Vui lòng thử chọn phân loại khác hoặc xóa từ khóa tìm kiếm.</p>
            </div>
        `;
        return;
    }

    grid.innerHTML = filteredProds.map(p => {
        const pReviews = getReviewsForProduct(p);
        const reviewCount = pReviews.length;
        let avgRating = 5.0;
        if (reviewCount > 0) {
            const sum = pReviews.reduce((acc, r) => acc + (Number(r.rating) || 5), 0);
            avgRating = (sum / reviewCount).toFixed(1);
        }

        const safeImg = resolveStaffProductImage(p.title || p.full, p.img);
        const pTitle = p.title || p.full || 'Thiết bị y tế';

        let catBadge = '';
        if (p.cat === 'tpcn' || pTitle.toLowerCase().includes('viên')) {
            catBadge = `<span style="background:#fef3c7;color:#b45309;border:1px solid #fde68a;font-size:11px;font-weight:750;padding:2px 8px;border-radius:6px;"><i class="fa-solid fa-capsules"></i> Thuốc & TPCN</span>`;
        } else if (p.rentPrice) {
            catBadge = `<span style="background:#eff6ff;color:#0284c7;border:1px solid #bfdbfe;font-size:11px;font-weight:750;padding:2px 8px;border-radius:6px;"><i class="fa-solid fa-clock-rotate-left"></i> Cho thuê</span>`;
        } else {
            catBadge = `<span style="background:#f0fdf4;color:#16a34a;border:1px solid #bbf7d0;font-size:11px;font-weight:750;padding:2px 8px;border-radius:6px;"><i class="fa-solid fa-cart-shopping"></i> Mua mới</span>`;
        }

        let priceHtml = '';
        if (p.rentPrice) {
            priceHtml = `<span style="font-weight:750;color:#0284c7;font-size:12.5px;">Thuê: ${(Number(p.rentPrice)).toLocaleString('vi-VN')}đ/ngày</span>`;
        } else if (p.buyPrice || p.price) {
            priceHtml = `<span style="font-weight:750;color:#16a34a;font-size:12.5px;">Giá: ${(Number(p.buyPrice || p.price)).toLocaleString('vi-VN')}đ</span>`;
        }

        const escapedKey = escapeSingleQuote(p.id || pTitle);

        return `
            <div class="staff-product-review-card" onclick="openStaffProductReviewDetail('${escapedKey}')"
                style="background:#fff;border-radius:14px;border:1.5px solid #e2e8f0;box-shadow:0 3px 12px rgba(15,23,42,0.04);padding:16px;display:flex;flex-direction:column;justify-content:space-between;cursor:pointer;transition:all 0.2s ease;"
                onmouseover="this.style.borderColor='#0284c7';this.style.transform='translateY(-3px)';this.style.boxShadow='0 8px 24px rgba(2,132,199,0.12)';"
                onmouseout="this.style.borderColor='#e2e8f0';this.style.transform='none';this.style.boxShadow='0 3px 12px rgba(15,23,42,0.04)';">
                <div>
                    <!-- Ảnh & phân loại -->
                    <div style="position:relative;width:100%;height:160px;border-radius:10px;background:#fff;overflow:hidden;margin-bottom:12px;display:flex;align-items:center;justify-content:center;border:1.5px solid #f1f5f9;padding:8px;">
                        <img src="${safeImg}" alt="${escapeHtml(pTitle)}"
                            style="max-width:100%;max-height:100%;width:auto;height:auto;object-fit:contain;transition:transform 0.3s;"
                            onerror="this.src='/uploads/may_tho.png'">
                        <div style="position:absolute;top:8px;left:8px;">
                            ${catBadge}
                        </div>
                        <div style="position:absolute;bottom:8px;right:8px;background:rgba(15,23,42,0.75);color:#fff;backdrop-filter:blur(4px);padding:3px 8px;border-radius:6px;font-size:11px;font-weight:750;display:flex;align-items:center;gap:4px;">
                            <i class="fa-solid fa-star" style="color:#f59e0b;"></i> ${avgRating} (${reviewCount})
                        </div>
                    </div>

                    <!-- Tên sản phẩm -->
                    <h4 style="margin:0 0 6px 0;font-size:14.5px;font-weight:800;color:#0f172a;line-height:1.4;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;min-height:40px;" title="${escapeHtml(pTitle)}">
                        ${escapeHtml(pTitle)}
                    </h4>

                    <!-- Giá tiền -->
                    <div style="margin-bottom:10px;display:flex;align-items:center;justify-content:space-between;">
                        ${priceHtml}
                        <span style="font-size:11.5px;color:#64748b;font-weight:600;">Mã: ${escapeHtml(p.id || 'SP')}</span>
                    </div>

                    <!-- Đánh giá tóm tắt -->
                    <div style="background:#fffbeb;border:1px solid #fde68a;border-radius:8px;padding:7px 10px;margin-bottom:14px;display:flex;align-items:center;justify-content:space-between;">
                        <div style="display:flex;align-items:center;gap:4px;">
                            <span style="font-weight:800;color:#b45309;font-size:13px;">${avgRating}</span>
                            <span style="color:#f59e0b;font-size:12px;">★</span>
                            <span style="font-size:11px;color:#92400e;font-weight:600;">(BBCare)</span>
                        </div>
                        <span style="font-size:11.5px;font-weight:750;color:#0284c7;">
                            ${reviewCount > 0 ? `${reviewCount} nhận xét` : 'Chưa có đánh giá'}
                        </span>
                    </div>
                </div>

                <!-- Nút xem toàn trang đánh giá -->
                <button type="button" onclick="event.stopPropagation(); openStaffProductReviewDetail('${escapedKey}')"
                    style="width:100%;padding:9px 12px;border-radius:9px;background:linear-gradient(135deg, #0284c7, #0369a1);border:none;color:#fff;font-size:12.5px;font-weight:750;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:6px;box-shadow:0 2px 6px rgba(2,132,199,0.2);transition:all 0.15s;">
                    <i class="fa-solid fa-comments"></i> Xem ${reviewCount} Đánh Giá Khách Hàng
                </button>
            </div>
        `;
    }).join('');
}

function filterStaffProductCardsByCat(cat, btn) {
    staffProductCardCatFilter = cat;
    const allBtns = document.querySelectorAll('.staff-prod-cat-btn');
    allBtns.forEach(b => {
        b.style.background = '#f8fafc';
        b.style.borderColor = '#cbd5e1';
        b.style.color = '#475569';
    });
    if (btn) {
        btn.style.background = '#0284c7';
        btn.style.borderColor = '#0284c7';
        btn.style.color = '#fff';
    }
    renderStaffProductsReviewGrid();
}

function backToStaffProductReviewsList() {
    selectedStaffProductForReview = null;
    const listView = document.getElementById('staffProductReviewsListView');
    const detailView = document.getElementById('staffProductReviewsDetailView');
    if (listView) listView.style.display = 'block';
    if (detailView) detailView.style.display = 'none';
    renderStaffProductsReviewGrid();
}

function openStaffProductReviewDetail(productIdOrTitle) {
    selectedStaffProductForReview = productIdOrTitle;
    const listView = document.getElementById('staffProductReviewsListView');
    const detailView = document.getElementById('staffProductReviewsDetailView');
    if (listView) listView.style.display = 'none';
    if (detailView) detailView.style.display = 'block';

    const prods = getStaffStoreProductsList();
    const cleanArg = String(productIdOrTitle || '').toLowerCase().trim();
    const product = prods.find(p => {
        if (p.id && String(p.id).toLowerCase().trim() === cleanArg) return true;
        const pT = (p.title || p.full || '').toLowerCase().trim();
        return pT === cleanArg || pT.includes(cleanArg) || cleanArg.includes(pT);
    }) || { id: 'p_custom', title: productIdOrTitle, full: productIdOrTitle, cat: 'hohap', img: resolveStaffProductImage(productIdOrTitle) };

    const pReviews = getReviewsForProduct(product);

    // Tính điểm trung bình và phân bố sao
    const totalRev = pReviews.length;
    let sumRating = 0;
    let starCounts = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    pReviews.forEach(r => {
        const s = Math.min(5, Math.max(1, Number(r.rating) || 5));
        sumRating += s;
        starCounts[s] = (starCounts[s] || 0) + 1;
    });
    const avgScore = totalRev > 0 ? (sumRating / totalRev).toFixed(1) : '5.0';

    const safeImg = resolveStaffProductImage(product.title || product.full, product.img);
    const pTitle = product.title || product.full || 'Thiết bị y tế BBCare';

    // 1. Render Header Card chi tiết sản phẩm
    const headerCard = document.getElementById('staffProductReviewDetailHeaderCard');
    if (headerCard) {
        headerCard.innerHTML = `
            <div style="display:flex;align-items:flex-start;justify-content:space-between;flex-wrap:wrap;gap:20px;">
                <div style="display:flex;align-items:center;gap:18px;">
                    <div style="width:110px;height:110px;border-radius:14px;border:1.5px solid #e2e8f0;background:#fff;overflow:hidden;flex-shrink:0;display:flex;align-items:center;justify-content:center;padding:6px;box-shadow:0 3px 8px rgba(0,0,0,0.05);">
                        <img src="${safeImg}" alt="${escapeHtml(pTitle)}" style="max-width:100%;max-height:100%;width:auto;height:auto;object-fit:contain;" onerror="this.src='/uploads/may_tho.png'">
                    </div>
                    <div>
                        <div style="display:flex;align-items:center;gap:8px;margin-bottom:6px;">
                            <span style="background:#e0f2fe;color:#0284c7;font-size:11.5px;font-weight:800;padding:2px 8px;border-radius:6px;">MÃ: ${escapeHtml(product.id || 'STORE')}</span>
                            <span style="background:#f0fdf4;color:#16a34a;font-size:11.5px;font-weight:800;padding:2px 8px;border-radius:6px;"><i class="fa-solid fa-circle-check"></i> Đang phân phối tại BBCare</span>
                        </div>
                        <h2 style="margin:0 0 8px 0;font-size:20px;font-weight:800;color:#0f172a;">${escapeHtml(pTitle)}</h2>
                        <div style="font-size:13px;color:#64748b;display:flex;align-items:center;gap:14px;flex-wrap:wrap;">
                            ${product.rentPrice ? `<span><i class="fa-solid fa-clock-rotate-left" style="color:#0284c7;"></i> Giá thuê: <strong style="color:#0284c7;">${(Number(product.rentPrice)).toLocaleString('vi-VN')} VNĐ/ngày</strong></span>` : ''}
                            ${(product.buyPrice || product.price) ? `<span><i class="fa-solid fa-tag" style="color:#16a34a;"></i> Giá bán: <strong style="color:#16a34a;">${(Number(product.buyPrice || product.price)).toLocaleString('vi-VN')} VNĐ</strong></span>` : ''}
                        </div>
                    </div>
                </div>

                <!-- Cột đánh giá tổng hợp -->
                <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;padding:14px 20px;display:flex;align-items:center;gap:20px;min-width:280px;">
                    <div style="text-align:center;">
                        <div style="font-size:32px;font-weight:900;color:#b45309;line-height:1;">${avgScore}</div>
                        <div style="color:#f59e0b;font-size:14px;margin:4px 0;">★★★★★</div>
                        <div style="font-size:11.5px;color:#64748b;font-weight:700;">${totalRev} lượt đánh giá</div>
                    </div>
                    <div style="flex:1;border-left:1px solid #e2e8f0;padding-left:16px;font-size:11.5px;color:#475569;display:flex;flex-direction:column;gap:3px;">
                        <div style="display:flex;align-items:center;justify-content:space-between;">
                            <span>5 sao</span>
                            <span style="font-weight:750;color:#15803d;">${starCounts[5]}</span>
                        </div>
                        <div style="display:flex;align-items:center;justify-content:space-between;">
                            <span>4 sao</span>
                            <span style="font-weight:750;color:#0369a1;">${starCounts[4]}</span>
                        </div>
                        <div style="display:flex;align-items:center;justify-content:space-between;">
                            <span>3 sao</span>
                            <span style="font-weight:750;color:#d97706;">${starCounts[3]}</span>
                        </div>
                        <div style="display:flex;align-items:center;justify-content:space-between;">
                            <span>≤ 2 sao</span>
                            <span style="font-weight:750;color:#dc2626;">${starCounts[2] + starCounts[1]}</span>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    const badge = document.getElementById('staffProductReviewCountBadge');
    if (badge) badge.innerText = `${totalRev} đánh giá`;

    renderStaffProductReviewsTable(pReviews);
}

function updateStaffProductReviewsBadge() {
    const badge = document.getElementById('staffProductReviewsBadge');
    if (!badge) return;
    const list = getStaffProductReviews();
    badge.innerText = list.length;
    badge.style.display = list.length > 0 ? 'inline-block' : 'none';
}

function renderStaffProductReviewsTable(customList) {
    updateStaffProductReviewsBadge();

    // Luôn cập nhật grid danh sách sản phẩm nếu đang ở view 1
    const listView = document.getElementById('staffProductReviewsListView');
    if (listView && listView.style.display !== 'none') {
        renderStaffProductsReviewGrid();
    }

    const tbody = document.getElementById('staffProductReviewsTableBody');
    if (!tbody) return;

    let list = (customList && Array.isArray(customList)) ? customList : getStaffProductReviews();
    currentStaffProductReviewsList = list;

    // 1. Cập nhật Thống kê (Stat Cards)
    const totalEl = document.getElementById('staffRevStatTotal');
    const avgEl = document.getElementById('staffRevStatAvg');
    const star5El = document.getElementById('staffRevStat5Star');
    const commentEl = document.getElementById('staffRevStatWithComment');

    const allRevs = getStaffProductReviews();
    const totalCount = allRevs.length;
    let sumRating = 0;
    let count5Star = 0;
    let countComment = 0;

    allRevs.forEach(r => {
        const val = Number(r.rating) || 5;
        sumRating += val;
        if (val >= 5) count5Star++;
        if (r.comment && r.comment.trim().length > 5) countComment++;
    });

    const avgVal = totalCount > 0 ? (sumRating / totalCount).toFixed(1) : '5.0';
    const percent5Star = totalCount > 0 ? Math.round((count5Star / totalCount) * 100) : 100;

    if (totalEl) totalEl.innerText = totalCount;
    if (avgEl) avgEl.innerText = `${avgVal} / 5.0 ⭐`;
    if (star5El) star5El.innerText = `${count5Star} (${percent5Star}%)`;
    if (commentEl) commentEl.innerText = countComment;

    // 2. Render từng hàng
    if (list.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="6" style="text-align: center; padding: 48px 16px; color: #64748b;">
                    <div style="font-size: 38px; color: #cbd5e1; margin-bottom: 10px;"><i class="fa-regular fa-comment-dots"></i></div>
                    <div style="font-size: 15px; font-weight: 700; color: #334155;">Chưa tìm thấy đánh giá sản phẩm nào</div>
                    <div style="font-size: 12.5px; color: #94a3b8; margin-top: 4px;">Hãy thử chọn lại bộ lọc sao hoặc xóa từ khóa tìm kiếm</div>
                </td>
            </tr>
        `;
        return;
    }

    tbody.innerHTML = list.map((item, idx) => {
        const ratingNum = Math.min(5, Math.max(1, Number(item.rating) || 5));
        const starsHtml = [1, 2, 3, 4, 5].map(s => {
            return `<i class="fa-solid fa-star" style="color: ${s <= ratingNum ? '#f59e0b' : '#cbd5e1'}; font-size: 12px;"></i>`;
        }).join('');

        const orderCode = item.orderId || ('#RNT-' + (1000 + idx));
        const isRent = orderCode.toUpperCase().includes('RNT');
        const typeBadge = isRent 
            ? `<span style="background:#eff6ff;color:#0284c7;border:1px solid #bfdbfe;font-size:10.5px;font-weight:800;padding:2px 7px;border-radius:6px;display:inline-flex;align-items:center;gap:3px;"><i class="fa-solid fa-clock-rotate-left"></i> THUÊ THIẾT BỊ</span>`
            : `<span style="background:#f0fdf4;color:#16a34a;border:1px solid #bbf7d0;font-size:10.5px;font-weight:800;padding:2px 7px;border-radius:6px;display:inline-flex;align-items:center;gap:3px;"><i class="fa-solid fa-bag-shopping"></i> MUA SẢN PHẨM</span>`;

        const prodImg = resolveStaffProductImage(item.productTitle, item.img);

        const tagsHtml = (item.tags && Array.isArray(item.tags) && item.tags.length > 0)
            ? item.tags.map(t => `<span style="background:#f1f5f9;color:#475569;font-size:11px;font-weight:600;padding:2px 8px;border-radius:99px;border:1px solid #e2e8f0;display:inline-block;margin-right:4px;margin-bottom:3px;">${escapeHtml(t)}</span>`).join('')
            : '';

        const replyHtml = item.staffReply
            ? `
                <div style="margin-top:8px;background:#f0f9ff;border-left:3px solid #0284c7;border-radius:0 8px 8px 0;padding:7px 10px;font-size:11.5px;color:#0369a1;">
                    <div style="font-weight:750;display:flex;align-items:center;gap:4px;margin-bottom:2px;">
                        <i class="fa-solid fa-reply"></i> BBCare phản hồi:
                    </div>
                    <div style="font-style:italic;">"${escapeHtml(item.staffReply)}"</div>
                </div>
              `
            : '';

        const escapedRevId = escapeSingleQuote(item.id || orderCode);

        return `
            <tr style="border-bottom: 1px solid #f1f5f9; transition: background 0.15s ease;" onmouseover="this.style.background='#f8fafc';" onmouseout="this.style.background='#fff';">
                <!-- CỘT 1: MÃ ĐƠN & NGÀY -->
                <td style="padding: 12px 14px; vertical-align: top;">
                    <div style="font-weight: 800; font-size: 13px; color: var(--primary);">${escapeHtml(orderCode)}</div>
                    <div style="font-size: 11.5px; color: #64748b; margin-top: 3px; display:flex; align-items:center; gap:4px;">
                        <i class="fa-regular fa-calendar" style="font-size:11px;"></i> ${escapeHtml(item.reviewDate || 'Hôm nay')}
                    </div>
                    <div style="margin-top:6px;">
                        ${typeBadge}
                    </div>
                </td>

                <!-- CỘT 2: SẢN PHẨM / THIẾT BỊ -->
                <td style="padding: 12px 14px; vertical-align: top;">
                    <div style="display:flex; gap:10px; align-items:flex-start;">
                        <img src="${prodImg}" alt="Product" 
                            style="width:46px; height:46px; border-radius:8px; object-fit:contain; border:1px solid #e2e8f0; flex-shrink:0; padding:2px; background:#fff;"
                            onerror="this.src='/uploads/may_tho.png';">
                        <div style="min-width:0;">
                            <div style="font-weight: 750; font-size: 13px; color: #0f172a; line-height: 1.35; margin-bottom: 2px;">
                                ${escapeHtml(item.productTitle || 'Thiết bị y tế BBCare')}
                            </div>
                            <div style="font-size:11px;color:#94a3b8;">Mã thiết bị: DEV-${Math.abs((orderCode.split('').reduce((a,b)=>a+b.charCodeAt(0),0)%900)+100)}</div>
                        </div>
                    </div>
                </td>

                <!-- CỘT 3: KHÁCH HÀNG -->
                <td style="padding: 12px 14px; vertical-align: top;">
                    <div style="font-weight: 750; font-size: 13px; color: #1e293b; display:flex; align-items:center; gap:5px;">
                        <i class="fa-regular fa-user" style="color:#0284c7;font-size:11.5px;"></i>
                        <span>${escapeHtml(item.customerName || 'Khách hàng')}</span>
                    </div>
                    <div style="font-size: 11.5px; color: #64748b; margin-top: 3px; display:flex; align-items:center; gap:4px;">
                        <i class="fa-solid fa-phone" style="font-size:10px; color:#10b981;"></i> ${escapeHtml(item.customerPhone || '0908 786 168')}
                    </div>
                    <div style="margin-top:5px;">
                        <span style="background:#ecfdf5; color:#047857; font-size:10.5px; font-weight:700; padding:2px 7px; border-radius:99px; border:1px solid #a7f3d0; display:inline-flex; align-items:center; gap:3px;">
                            <i class="fa-solid fa-circle-check" style="font-size:9.5px;"></i> Đã xác thực đơn
                        </span>
                    </div>
                </td>

                <!-- CỘT 4: MỨC ĐÁNH GIÁ -->
                <td style="padding: 12px 14px; vertical-align: top;">
                    <div style="display:flex; align-items:center; gap:6px; margin-bottom:4px;">
                        <div style="display:inline-flex; gap:1.5px;">${starsHtml}</div>
                        <span style="font-weight:800; font-size:12.5px; color:#b45309;">${ratingNum}/5</span>
                    </div>
                    <div style="font-size:11px; font-weight:700; color:${ratingNum >= 5 ? '#15803d' : (ratingNum >= 4 ? '#0284c7' : '#b45309')};">
                        ${ratingNum >= 5 ? '🌟 Rất hài lòng' : (ratingNum >= 4 ? '👍 Hài lòng' : 'Bình thường')}
                    </div>
                </td>

                <!-- CỘT 5: NHẬN XÉT & TIÊU CHÍ -->
                <td style="padding: 12px 14px; vertical-align: top;">
                    <div style="font-size: 12.5px; color: #334155; line-height: 1.5; font-weight: 500; background:#f8fafc; border:1px dashed #cbd5e1; border-radius:8px; padding:8px 10px; margin-bottom:6px;">
                        "${escapeHtml(sanitizeVietnameseReviewText(item.comment || 'Khách hàng không để lại nhận xét bằng lời'))}"
                    </div>
                    <div style="display:flex; flex-wrap:wrap;">
                        ${tagsHtml}
                    </div>
                    ${replyHtml}
                </td>

                <!-- CỘT 6: THAO TÁC / PHẢN HỒI -->
                <td style="padding: 12px 14px; vertical-align: top; text-align: center;">
                    <button type="button" onclick="openStaffReplyReviewModal('${escapedRevId}')"
                        style="padding:6px 12px; font-size:12px; font-weight:750; border-radius:8px; border:1px solid #bfdbfe; background:#eff6ff; color:#1d4ed8; cursor:pointer; display:inline-flex; align-items:center; gap:5px; transition:all 0.15s ease;"
                        onmouseover="this.style.background='#dbeafe';" onmouseout="this.style.background='#eff6ff';"
                        title="${item.staffReply ? 'Chỉnh sửa phản hồi' : 'Gửi phản hồi cảm ơn khách hàng'}">
                        <i class="fa-solid fa-reply"></i> ${item.staffReply ? 'Sửa lời đáp' : 'Phản hồi'}
                    </button>
                </td>
            </tr>
        `;
    }).join('');
}

function handleStaffProductReviewSearch() {
    const searchVal = (document.getElementById('staffProductReviewSearch')?.value || '').trim().toLowerCase();
    const typeFilter = document.getElementById('staffProductReviewTypeFilter')?.value || 'ALL';

    const all = getStaffProductReviews();
    const filtered = all.filter(r => {
        // Lọc sao
        if (staffProductReviewFilterStar !== 'all') {
            const star = Number(r.rating) || 5;
            if (staffProductReviewFilterStar === 'under3') {
                if (star > 2) return false;
            } else if (Number(staffProductReviewFilterStar) !== star) {
                return false;
            }
        }

        // Lọc phân loại
        const code = String(r.orderId || '').toUpperCase();
        if (typeFilter === 'RENT' && !code.includes('RNT')) return false;
        if (typeFilter === 'BUY' && !code.includes('BUY')) return false;
        if (typeFilter === 'TPCN') {
            const title = String(r.productTitle || '').toLowerCase();
            if (!title.includes('viên') && !title.includes('glucosamine') && !title.includes('bổ') && !title.includes('tpcn')) return false;
        }

        // Lọc từ khóa
        if (searchVal) {
            const tCode = String(r.orderId || '').toLowerCase();
            const tTitle = String(r.productTitle || '').toLowerCase();
            const tCust = String(r.customerName || '').toLowerCase();
            const tComment = String(r.comment || '').toLowerCase();
            const tPhone = String(r.customerPhone || '').toLowerCase();
            return tCode.includes(searchVal) || tTitle.includes(searchVal) || tCust.includes(searchVal) || tComment.includes(searchVal) || tPhone.includes(searchVal);
        }

        return true;
    });

    renderStaffProductReviewsTable(filtered);
}

function filterStaffProductReviewsByStar(stars, btn) {
    staffProductReviewFilterStar = stars;
    const allBtns = document.querySelectorAll('.staff-rev-filter-btn');
    allBtns.forEach(b => {
        b.style.background = '#f8fafc';
        b.style.borderColor = '#e2e8f0';
        b.style.color = '#475569';
    });
    if (btn) {
        btn.style.background = '#fffbeb';
        btn.style.borderColor = '#f59e0b';
        btn.style.color = '#b45309';
    }
    handleStaffProductReviewSearch();
}

function openStaffReplyReviewModal(reviewId) {
    const list = getStaffProductReviews();
    const item = list.find(r => r.id === reviewId || r.orderId === reviewId);
    if (!item) return;

    const modal = document.getElementById('modalStaffReplyReview');
    if (!modal) return;

    document.getElementById('staffReplyReviewId').value = item.id || item.orderId;
    document.getElementById('staffReplyOrderId').value = item.orderId || '';
    document.getElementById('staffReplyCustomerName').innerText = (item.customerName || 'Quý khách') + (item.customerPhone ? ` (${item.customerPhone})` : '');
    document.getElementById('staffReplyProductTitle').innerText = '📦 ' + (item.productTitle || 'Sản phẩm y tế BBCare');
    document.getElementById('staffReplyCustomerComment').innerText = `"${item.comment || 'Không có nhận xét chi tiết'}"`;

    const rNum = Number(item.rating) || 5;
    document.getElementById('staffReplyStars').innerText = '⭐'.repeat(rNum);

    const input = document.getElementById('staffReplyContentInput');
    if (input) input.value = item.staffReply || '';

    modal.style.display = 'flex';
}

function setQuickReplyText(txt) {
    const input = document.getElementById('staffReplyContentInput');
    if (input) {
        input.value = txt;
        input.focus();
    }
}

function submitStaffReviewReply(e) {
    if (e && e.preventDefault) e.preventDefault();

    const reviewId = document.getElementById('staffReplyReviewId')?.value;
    const orderId = document.getElementById('staffReplyOrderId')?.value;
    const content = (document.getElementById('staffReplyContentInput')?.value || '').trim();

    if (!reviewId || !content) return;

    let repliesMap = {};
    try {
        const raw = localStorage.getItem('bbcare_staff_product_replies');
        if (raw) repliesMap = JSON.parse(raw);
    } catch(e) {}

    repliesMap[reviewId] = content;
    if (orderId) repliesMap[orderId] = content;
    localStorage.setItem('bbcare_staff_product_replies', JSON.stringify(repliesMap));

    // Cập nhật mảng reviews trong storage
    try {
        const rawReviews = localStorage.getItem('bbcare_all_product_reviews');
        if (rawReviews) {
            const arr = JSON.parse(rawReviews);
            const found = arr.find(r => r.id === reviewId || r.orderId === orderId);
            if (found) {
                found.staffReply = content;
                localStorage.setItem('bbcare_all_product_reviews', JSON.stringify(arr));
            }
        }
    } catch(e) {}

    if (typeof closeModal === 'function') closeModal('modalStaffReplyReview');
    if (typeof showToast === 'function') showToast('✓ Đã lưu và gửi phản hồi thành công đến khách hàng!', 'success');

    handleStaffProductReviewSearch();
}

window.getStaffProductReviews = getStaffProductReviews;
window.renderStaffProductReviewsTable = renderStaffProductReviewsTable;
window.renderStaffProductsReviewGrid = renderStaffProductsReviewGrid;
window.filterStaffProductCardsByCat = filterStaffProductCardsByCat;
window.openStaffProductReviewDetail = openStaffProductReviewDetail;
window.backToStaffProductReviewsList = backToStaffProductReviewsList;
window.handleStaffProductReviewSearch = handleStaffProductReviewSearch;
window.filterStaffProductReviewsByStar = filterStaffProductReviewsByStar;
window.openStaffReplyReviewModal = openStaffReplyReviewModal;
window.setQuickReplyText = setQuickReplyText;
window.submitStaffReviewReply = submitStaffReviewReply;
window.updateStaffProductReviewsBadge = updateStaffProductReviewsBadge;

// Tự động khởi tạo huy hiệu đánh giá sản phẩm khi tải trang
if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => {
            updateStaffProductReviewsBadge();
            restoreCertStatuses();
            if (document.getElementById('staffProductReviewsTableBody')) {
                renderStaffProductReviewsTable();
            }
        });
    } else {
        updateStaffProductReviewsBadge();
        restoreCertStatuses();
        if (document.getElementById('staffProductReviewsTableBody')) {
            renderStaffProductReviewsTable();
        }
    }
}

// =========================================================
// THẨM ĐỊNH & PHÊ DUYỆT BẰNG CẤP / CHỨNG CHỈ ĐIỀU DƯỠNG
// =========================================================
function getStoredCertStatuses() {
    try {
        const raw = localStorage.getItem('bbcare_verified_certs');
        return raw ? JSON.parse(raw) : {};
    } catch (_) {
        return {};
    }
}

function saveCertStatus(certId, status) {
    const statuses = getStoredCertStatuses();
    statuses[certId] = status;
    try {
        localStorage.setItem('bbcare_verified_certs', JSON.stringify(statuses));
    } catch (_) {}
}

function verifyNurseCert(certId, nurseName, certName) {
    const row = document.getElementById(`cert-row-${certId}`);
    if (row) {
        const statusCell = row.cells[4];
        const actionCell = row.cells[5];
        if (statusCell) {
            statusCell.innerHTML = `<span class="badge-status badge-completed"><i class="fa-solid fa-circle-check"></i> Đã phê duyệt</span>`;
        }
        if (actionCell) {
            actionCell.innerHTML = `<span style="color:#15803d; font-weight:800; font-size:12.5px;"><i class="fa-solid fa-shield-check"></i> Đã thẩm định hợp lệ</span>`;
        }
    }
    saveCertStatus(certId, 'APPROVED');
    updateCertBadgeCount();
    if (typeof showToast === 'function') {
        showToast(`✓ Đã phê duyệt bằng cấp hợp lệ cho ${nurseName || 'Điều dưỡng'}!`, 'success');
    }
}

function rejectNurseCert(certId, nurseName, certName) {
    const row = document.getElementById(`cert-row-${certId}`);
    if (row) {
        const statusCell = row.cells[4];
        const actionCell = row.cells[5];
        if (statusCell) {
            statusCell.innerHTML = `<span class="badge-status badge-danger" style="background:#fee2e2; color:#b91c1c;"><i class="fa-solid fa-circle-xmark"></i> Cần bổ sung</span>`;
        }
        if (actionCell) {
            actionCell.innerHTML = `
                <button class="btn-action-sm btn-success-sm" onclick="verifyNurseCert('${certId}', '${nurseName}', '${certName}')">
                    <i class="fa-solid fa-check"></i> Duyệt lại
                </button>
            `;
        }
    }
    saveCertStatus(certId, 'REJECTED');
    updateCertBadgeCount();
    if (typeof showToast === 'function') {
        showToast(`Đã gửi yêu cầu bổ sung hồ sơ tới ${nurseName || 'Điều dưỡng'}!`, 'info');
    }
}

function updateCertBadgeCount() {
    const statuses = getStoredCertStatuses();
    let pendingCount = 2;
    if (statuses['2']) pendingCount--;
    if (statuses['3']) pendingCount--;
    if (pendingCount < 0) pendingCount = 0;

    const badge = document.getElementById('staffPendingCertsBadge');
    if (badge) {
        badge.innerText = pendingCount;
        badge.style.display = pendingCount > 0 ? 'inline-block' : 'none';
    }
    const headerBadge = document.querySelector('#tab-verify-certs .badge-pending');
    if (headerBadge) {
        headerBadge.innerHTML = `<i class="fa-solid fa-clock"></i> ${pendingCount} chứng chỉ chờ duyệt`;
    }
}

function restoreCertStatuses() {
    const statuses = getStoredCertStatuses();
    for (const certId in statuses) {
        const st = statuses[certId];
        const row = document.getElementById(`cert-row-${certId}`);
        if (!row) continue;
        const statusCell = row.cells[4];
        const actionCell = row.cells[5];
        if (st === 'APPROVED') {
            if (statusCell) statusCell.innerHTML = `<span class="badge-status badge-completed"><i class="fa-solid fa-circle-check"></i> Đã phê duyệt</span>`;
            if (actionCell) actionCell.innerHTML = `<span style="color:#15803d; font-weight:800; font-size:12.5px;"><i class="fa-solid fa-shield-check"></i> Đã thẩm định hợp lệ</span>`;
        } else if (st === 'REJECTED') {
            if (statusCell) statusCell.innerHTML = `<span class="badge-status badge-danger" style="background:#fee2e2; color:#b91c1c;"><i class="fa-solid fa-circle-xmark"></i> Cần bổ sung</span>`;
            if (actionCell) actionCell.innerHTML = `<button class="btn-action-sm btn-success-sm" onclick="verifyNurseCert('${certId}', '', '')"><i class="fa-solid fa-check"></i> Duyệt lại</button>`;
        }
    }
    updateCertBadgeCount();
}

window.verifyNurseCert = verifyNurseCert;
window.rejectNurseCert = rejectNurseCert;
window.updateCertBadgeCount = updateCertBadgeCount;
window.restoreCertStatuses = restoreCertStatuses;
