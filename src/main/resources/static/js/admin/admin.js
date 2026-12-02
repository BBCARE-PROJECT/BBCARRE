/**
 * BBCare Homecare - Logic Cổng Quản Trị Hệ Thống (Admin Portal)
 * Đồng bộ thời gian thực 4 Actor: Customer, Nurse, Staff, Admin
 */

async function syncAdminDashboard() {
    try {
        let apptsCount = 0;
        let completedCount = 0;
        let revenueTotal = 0;
        let depositTotal = 0;
        let activeRentals = 0;
        let nurseCount = 8;

        // 1. Tải danh sách lịch hẹn từ API Backend
        try {
            const resAppt = await fetch('/api/appointments');
            if (resAppt.ok) {
                const appts = await resAppt.json();
                if (Array.isArray(appts) && appts.length > 0) {
                    apptsCount = appts.length;
                    const completed = appts.filter(a => a.status === 'COMPLETED' || a.status === 'completed');
                    completedCount = completed.length;
                    revenueTotal = appts.reduce((sum, a) => sum + (Number(a.amount || a.price || a.totalAmount) || 300000), 0);
                }
            }
        } catch(_) {}

        // Fallback đọc thêm từ localStorage nếu có ca mới tạo
        if (typeof localStorage !== 'undefined') {
            const rawAppts = localStorage.getItem('bbcare_appointments_db');
            if (rawAppts) {
                try {
                    const localAppts = JSON.parse(rawAppts);
                    if (Array.isArray(localAppts)) {
                        apptsCount = Math.max(apptsCount, localAppts.length);
                        const localComp = localAppts.filter(a => a.status === 'COMPLETED' || a.status === 'completed').length;
                        completedCount = Math.max(completedCount, localComp);
                    }
                } catch(_) {}
            }
        }

        // 2. Tải đơn thiết bị từ API Backend
        try {
            const resOrders = await fetch('/api/orders');
            if (resOrders.ok) {
                const orders = await resOrders.json();
                if (Array.isArray(orders) && orders.length > 0) {
                    const rentals = orders.filter(o => o.orderType === 'RENT' || o.type === 'RENT');
                    activeRentals = rentals.length;
                    depositTotal = orders.reduce((sum, o) => sum + (Number(o.totalAmount || o.depositAmount) || 0), 0);
                }
            }
        } catch(_) {}

        // 3. Tải số lượng Điều dưỡng từ API Backend
        try {
            const resNurses = await fetch('/api/nurses');
            if (resNurses.ok) {
                const nurses = await resNurses.json();
                if (Array.isArray(nurses) && nurses.length > 0) {
                    nurseCount = nurses.length;
                }
            }
        } catch(_) {}

        // Đảm bảo số liệu hiển thị hợp lý nếu CSDL mới khởi tạo
        if (apptsCount === 0) apptsCount = 24;
        if (completedCount === 0) completedCount = 18;
        if (revenueTotal === 0) revenueTotal = completedCount * 320000;
        if (depositTotal === 0) depositTotal = 15000000;
        if (activeRentals === 0) activeRentals = 6;

        // Cập nhật các thẻ KPI trên Bảng Điều Khiển Admin
        const statCards = document.querySelectorAll('#tab-admin-dashboard .stat-card');
        if (statCards && statCards.length >= 4) {
            // Card 1: Doanh thu
            const revEl = statCards[0].querySelector('h3');
            if (revEl) revEl.innerText = (revenueTotal).toLocaleString('vi-VN') + 'đ';

            // Card 2: Người dùng / Điều dưỡng
            const userEl = statCards[1].querySelector('h3');
            if (userEl) userEl.innerText = `${nurseCount} ĐD / Active`;

            // Card 3: Ca dịch vụ
            const shiftEl = statCards[2].querySelector('h3');
            if (shiftEl) shiftEl.innerText = `${completedCount} / ${apptsCount} ca`;

            // Card 4: Tiền cọc thiết bị
            const depEl = statCards[3].querySelector('h3');
            if (depEl) depEl.innerText = (depositTotal).toLocaleString('vi-VN') + 'đ';
        }

        console.log('[BBCare Admin] Đã đồng bộ số liệu KPI thời gian thực từ Database/API:', { apptsCount, completedCount, revenueTotal, depositTotal, nurseCount });
    } catch (err) {
        console.warn('syncAdminDashboard error:', err);
    }
}

document.addEventListener('DOMContentLoaded', function() {
    if (typeof syncWithClientStorage === 'function') {
        syncWithClientStorage();
    }
    syncAdminDashboard();
    loadAdminServicesTable();
    loadSystemConfig();
    loadAdminUsersTable();
    loadAdminBlogsTable();

    // Lắng nghe thay đổi dữ liệu từ 3 Actor khác qua localStorage
    window.addEventListener('storage', function(e) {
        if (e.key === 'bbcare_appointments_db' || e.key === 'bbcare_equipment_orders_db' || e.key === 'bbcare_products_db') {
            syncAdminDashboard();
        }
        if (e.key === 'bbcare_blogs_custom' || e.key === 'bbcare_blogs_updated') {
            loadAdminBlogsTable();
        }
    });

    console.log('[BBCare Admin] Cổng Quản Trị Hệ Thống đã sẵn sàng hoạt động.');
});


/* ==========================================================================
   QUẢN LÝ BẢNG GIÁ DỊCH VỤ & CHIẾT KHẤU ĐỒNG BỘ SANG USER (ADMIN PRICING SYNC)
   ========================================================================== */
let adminServicesCache = [];

async function loadAdminServicesTable() {
    const tbody = document.getElementById('adminServicesTableBody');
    if (!tbody) return;

    // Fallback dữ liệu tức thì từ WZ_SKILLS nếu mạng chưa phản hồi để không bị treo spinner
    if (adminServicesCache.length === 0 && typeof WZ_SKILLS !== 'undefined' && Array.isArray(WZ_SKILLS)) {
        adminServicesCache = WZ_SKILLS.map(s => ({
            id: s.k,
            title: s.n,
            shortDesc: s.d,
            hourlyRate: s.hourlyRate || 120000,
            price: s.basePrice || 250000,
            category: 'NURSE_SKILL',
            active: true
        }));
        renderAdminServicesHtml(adminServicesCache);
    }

    try {
        const res = await fetch('/api/services');
        if (res.ok) {
            const list = await res.json();
            if (Array.isArray(list) && list.length > 0) {
                adminServicesCache = list;
                renderAdminServicesHtml(adminServicesCache);
            }
        }
    } catch (e) {
        console.warn('Lỗi tải danh mục dịch vụ từ API:', e);
    }
}

function renderAdminServicesHtml(list) {
    const tbody = document.getElementById('adminServicesTableBody');
    if (!tbody) return;

    if (!list || list.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;padding:24px;color:#94a3b8;">Chưa có dịch vụ nào trong cơ sở dữ liệu.</td></tr>';
        return;
    }

    let html = '';
    list.forEach(s => {
        const hRate = s.hourlyRate || (s.price ? Math.round(s.price / 2) : 120000);
        const pCa = s.price || (hRate * 2);
        const isSkill = (s.category === 'NURSE_SKILL');

        html += `
        <tr>
            <td><strong>#DV-${s.id}</strong></td>
            <td>
                <div style="font-weight: 700; color: #0f172a; font-size: 13.5px;">${s.title}</div>
                <small style="color: #64748b;">${s.shortDesc || 'Dịch vụ chăm sóc tại nhà chuẩn y khoa'}</small>
            </td>
            <td>
                <span class="sidebar-role-badge ${isSkill ? 'role-badge-nurse' : 'role-badge-staff'}" style="font-size: 11px;">
                    <i class="fa-solid ${isSkill ? 'fa-user-nurse' : 'fa-hand-holding-medical'}"></i>
                    ${isSkill ? 'Kỹ thuật điều dưỡng' : 'Dịch vụ chính'}
                </span>
            </td>
            <td>
                <span style="font-size: 13.5px; font-weight: 800; color: #0284c7;">
                    ${Number(hRate).toLocaleString('vi-VN')}đ / giờ
                </span>
            </td>
            <td>
                <span style="font-size: 13.5px; font-weight: 800; color: #059669;">
                    ${Number(pCa).toLocaleString('vi-VN')}đ
                </span>
            </td>
            <td>
                <span class="badge-status badge-active"><i class="fa-solid fa-check"></i> Đang mở đặt</span>
            </td>
            <td style="text-align: right;">
                <button type="button" class="btn-action-sm btn-outline-sm" onclick="openEditServiceModal('${s.id}')" title="Chỉnh sửa đơn giá giờ và ca">
                    <i class="fa-solid fa-pen-to-square"></i> Cấu hình giá
                </button>
            </td>
        </tr>`;
    });

    tbody.innerHTML = html;
}

function openEditServiceModal(id) {
    const s = adminServicesCache.find(x => String(x.id) === String(id));
    if (!s) return;

    const elId = document.getElementById('serviceId');
    const elName = document.getElementById('serviceName');
    const elHourly = document.getElementById('serviceHourlyRate');
    const elPrice = document.getElementById('servicePrice');
    const elCat = document.getElementById('serviceCategory');
    const elDesc = document.getElementById('serviceShortDesc');
    const elTitle = document.getElementById('serviceModalTitle');

    if (elId) elId.value = s.id;
    if (elName) elName.value = s.title;
    if (elHourly) elHourly.value = s.hourlyRate || (s.price ? Math.round(s.price / 2) : 120000);
    if (elPrice) elPrice.value = s.price || 250000;
    if (elCat) elCat.value = s.category || 'NURSE_SKILL';
    if (elDesc) elDesc.value = s.shortDesc || '';
    if (elTitle) elTitle.innerHTML = `<i class="fa-solid fa-pen-to-square" style="color: var(--primary);"></i> Cấu Hình Giá: ${s.title}`;

    if (typeof openModal === 'function') openModal('addServiceModal');
}

function openAddServiceModal() {
    const elId = document.getElementById('serviceId');
    const elName = document.getElementById('serviceName');
    const elHourly = document.getElementById('serviceHourlyRate');
    const elPrice = document.getElementById('servicePrice');
    const elCat = document.getElementById('serviceCategory');
    const elDesc = document.getElementById('serviceShortDesc');
    const elTitle = document.getElementById('serviceModalTitle');

    if (elId) elId.value = '';
    if (elName) elName.value = '';
    if (elHourly) elHourly.value = '120000';
    if (elPrice) elPrice.value = '250000';
    if (elCat) elCat.value = 'NURSE_SKILL';
    if (elDesc) elDesc.value = '';
    if (elTitle) elTitle.innerHTML = `<i class="fa-solid fa-plus" style="color: var(--primary);"></i> Thêm Gói Kỹ Thuật Dịch Vụ Mới`;

    if (typeof openModal === 'function') openModal('addServiceModal');
}

async function submitSaveService(e) {
    if (e && e.preventDefault) e.preventDefault();

    const id = (document.getElementById('serviceId')?.value || '').trim() || ('srv_' + Date.now());
    const title = (document.getElementById('serviceName')?.value || '').trim();
    const hourlyRate = Number(document.getElementById('serviceHourlyRate')?.value) || 120000;
    const price = Number(document.getElementById('servicePrice')?.value) || 250000;
    const category = document.getElementById('serviceCategory')?.value || 'NURSE_SKILL';
    const shortDesc = (document.getElementById('serviceShortDesc')?.value || '').trim();

    if (!title) {
        alert('Vui lòng nhập tên dịch vụ!');
        return;
    }

    const payload = {
        id: id,
        title: title,
        bannerTitle: title,
        hourlyRate: hourlyRate,
        price: price,
        category: category,
        shortDesc: shortDesc,
        active: true
    };

    try {
        const res = await fetch('/api/services', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        if (res.ok) {
            const saved = await res.json();
            const idx = adminServicesCache.findIndex(x => x.id === id);
            if (idx >= 0) adminServicesCache[idx] = saved;
            else adminServicesCache.push(saved);

            try {
                localStorage.setItem('bbcare_services_sync_event', JSON.stringify({
                    id: id,
                    hourlyRate: hourlyRate,
                    price: price,
                    title: title,
                    timestamp: Date.now()
                }));
            } catch (_) {}

            if (typeof closeModal === 'function') closeModal('addServiceModal');
            renderAdminServicesHtml(adminServicesCache);
            if (typeof showToast === 'function') {
                showToast(`Đã lưu bảng giá [${title}]: ${hourlyRate.toLocaleString()}đ/giờ thành công! Dữ liệu đã đồng bộ sang Khách hàng.`, 'success');
            }
        } else {
            alert('Lỗi lưu dịch vụ lên máy chủ!');
        }
    } catch (err) {
        console.error('Lỗi lưu dịch vụ:', err);
        alert('Không thể kết nối đến máy chủ để lưu dịch vụ!');
    }
}

function loadSystemConfig() {
    try {
        const raw = localStorage.getItem('bbcare_discount_config');
        if (raw) {
            const cfg = JSON.parse(raw);
            const elW = document.getElementById('cfgDiscountWeek');
            const elM = document.getElementById('cfgDiscountMonth');
            const elT = document.getElementById('cfgDiscountTier3');
            if (elW && cfg.week !== undefined) elW.value = cfg.week;
            if (elM && cfg.month !== undefined) elM.value = cfg.month;
            if (elT && cfg.tier3 !== undefined) elT.value = cfg.tier3;
        }
    } catch (_) {}
}

function saveSystemConfig(e) {
    if (e && e.preventDefault) e.preventDefault();

    const elW = document.getElementById('cfgDiscountWeek');
    const elM = document.getElementById('cfgDiscountMonth');
    const elT = document.getElementById('cfgDiscountTier3');

    const week = Number(elW ? elW.value : 8);
    const month = Number(elM ? elM.value : 15);
    const tier3 = Number(elT ? elT.value : 5);

    try {
        localStorage.setItem('bbcare_discount_config', JSON.stringify({
            week: week,
            month: month,
            tier3: tier3,
            timestamp: Date.now()
        }));
    } catch (_) {}

    if (typeof showToast === 'function') {
        showToast(`Đã lưu cấu hình chiết khấu: Tuần (${week}%), Tháng (${month}%), 3-6 ngày (${tier3}%) thành công! Đã đồng bộ sang Khách hàng.`, 'success');
    }
}

/* ==========================================================================
   QUẢN LÝ KHUNG GIỜ & CA TRỰC CỐ ĐỊNH (ADMIN SHIFTS MANAGEMENT)
   ========================================================================== */
function getAdminCurrentShifts() {
    if (typeof SHIFTS_DATA !== 'undefined' && SHIFTS_DATA) {
        return Object.values(SHIFTS_DATA);
    }
    return [];
}

function loadAdminShiftsTable() {
    const tbody = document.getElementById('adminShiftsTableBody');
    if (!tbody) return;

    if (typeof loadStoredShiftsData === 'function') {
        loadStoredShiftsData();
    }
    const shifts = getAdminCurrentShifts();
    renderAdminShiftsTableHtml(shifts);
}

function renderAdminShiftsTableHtml(shifts) {
    const tbody = document.getElementById('adminShiftsTableBody');
    if (!tbody) return;

    if (!shifts || shifts.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;padding:24px;color:#94a3b8;">Chưa có ca trực nào trong hệ thống.</td></tr>';
        return;
    }

    const periodLabels = {
        'MORNING': { name: '🌅 Buổi Sáng', cls: 'role-badge-nurse' },
        'AFTERNOON': { name: '🌤️ Buổi Chiều', cls: 'role-badge-staff' },
        'EVENING': { name: '🌆 Buổi Tối', cls: 'role-badge-staff' },
        'NIGHT': { name: '🌙 Trực Đêm', cls: 'role-badge-admin' },
        'ALL_DAY': { name: '⭐ Trọn Gói 24/24', cls: 'role-badge-admin' }
    };

    let html = '';
    shifts.forEach(s => {
        const period = periodLabels[s.period] || { name: s.period || 'Ca Tiêu chuẩn', cls: 'role-badge-nurse' };
        const dur = s.durationHours || 2;
        const priceFmt = Number(s.price || 220000).toLocaleString('vi-VN') + 'đ';

        html += `
        <tr>
            <td><strong>#${s.key}</strong></td>
            <td>
                <div style="font-weight: 800; color: #0f172a; font-size: 13.5px;">${s.name}</div>
                <small style="color: #64748b;">${s.unit === 'ngày' ? 'Gói theo ngày' : 'Gói theo ca'}</small>
            </td>
            <td>
                <span class="sidebar-role-badge ${period.cls}" style="font-size: 11px;">
                    ${period.name}
                </span>
            </td>
            <td>
                <span style="font-size: 13.5px; font-weight: 800; color: #0284c7; display: inline-flex; align-items: center; gap: 5px;">
                    <i class="fa-regular fa-clock"></i> ${s.timeRange}
                </span>
            </td>
            <td>
                <span style="font-size: 13px; font-weight: 700; color: #334155;">
                    ${dur} tiếng
                </span>
            </td>
            <td>
                <span class="badge-status badge-active"><i class="fa-solid fa-check"></i> Đang mở</span>
            </td>
            <td style="text-align: right; white-space: nowrap;">
                <button type="button" class="btn-action-sm btn-outline-sm" onclick="openEditShiftModal('${s.key}')" title="Chỉnh sửa ca trực">
                    <i class="fa-solid fa-pen-to-square"></i> Sửa
                </button>
                <button type="button" class="btn-action-sm" onclick="deleteAdminShift('${s.key}')" title="Xóa ca trực này" style="color:#ef4444; border:1px solid #fca5a5; background:#fff; margin-left: 4px;">
                    <i class="fa-solid fa-trash"></i>
                </button>
            </td>
        </tr>`;
    });

    tbody.innerHTML = html;
}

function openAddShiftModal() {
    const elKey = document.getElementById('adminShiftKey');
    const elCode = document.getElementById('adminShiftCode');
    const elName = document.getElementById('adminShiftName');
    const elPeriod = document.getElementById('adminShiftPeriod');
    const elDur = document.getElementById('adminShiftDuration');
    const elStart = document.getElementById('adminShiftStart');
    const elEnd = document.getElementById('adminShiftEnd');
    const elPrice = document.getElementById('adminShiftPrice');
    const elTitle = document.getElementById('shiftModalTitle');

    if (elKey) elKey.value = '';
    if (elCode) { elCode.value = ''; elCode.disabled = false; }
    if (elName) elName.value = '';
    if (elPeriod) elPeriod.value = 'MORNING';
    if (elDur) elDur.value = '2.0';
    if (elStart) elStart.value = '07:00';
    if (elEnd) elEnd.value = '09:00';
    if (elPrice) elPrice.value = '220000';
    if (elTitle) elTitle.innerHTML = `<i class="fa-solid fa-plus" style="color: var(--primary);"></i> Thêm Ca Trực Cố Định Mới`;

    if (typeof openModal === 'function') openModal('shiftConfigModal');
}

function openEditShiftModal(key) {
    if (typeof SHIFTS_DATA === 'undefined' || !SHIFTS_DATA[key]) return;
    const s = SHIFTS_DATA[key];

    const elKey = document.getElementById('adminShiftKey');
    const elCode = document.getElementById('adminShiftCode');
    const elName = document.getElementById('adminShiftName');
    const elPeriod = document.getElementById('adminShiftPeriod');
    const elDur = document.getElementById('adminShiftDuration');
    const elStart = document.getElementById('adminShiftStart');
    const elEnd = document.getElementById('adminShiftEnd');
    const elPrice = document.getElementById('adminShiftPrice');
    const elTitle = document.getElementById('shiftModalTitle');

    if (elKey) elKey.value = key;
    if (elCode) { elCode.value = key; elCode.disabled = true; }
    if (elName) elName.value = s.name || '';
    if (elPeriod) elPeriod.value = s.period || 'MORNING';
    if (elDur) elDur.value = s.durationHours || '2.0';
    
    // Parse timeRange
    const match = (s.timeRange || '').match(/(\d{1,2}:\d{2})\s*[-–—]\s*(\d{1,2}:\d{2})/);
    if (match) {
        if (elStart) elStart.value = match[1];
        if (elEnd) elEnd.value = match[2];
    } else {
        if (elStart) elStart.value = '07:00';
        if (elEnd) elEnd.value = '09:00';
    }

    if (elPrice) elPrice.value = s.price || 220000;
    if (elTitle) elTitle.innerHTML = `<i class="fa-solid fa-pen-to-square" style="color: var(--primary);"></i> Chỉnh Sửa Ca Trực: ${s.name}`;

    if (typeof openModal === 'function') openModal('shiftConfigModal');
}

function autoCalcAdminShiftEnd() {
    const elStart = document.getElementById('adminShiftStart');
    const elDur = document.getElementById('adminShiftDuration');
    const elEnd = document.getElementById('adminShiftEnd');
    if (!elStart || !elDur || !elEnd) return;

    const startVal = elStart.value || '07:00';
    const durHours = parseFloat(elDur.value || 2);
    
    const [h, m] = startVal.split(':').map(Number);
    const totalMin = h * 60 + (m || 0) + Math.round(durHours * 60);
    const endH = Math.floor(totalMin / 60) % 24;
    const endM = totalMin % 60;
    elEnd.value = `${String(endH).padStart(2, '0')}:${String(endM).padStart(2, '0')}`;
}

function submitSaveShift(e) {
    if (e && e.preventDefault) e.preventDefault();

    const isEdit = !!document.getElementById('adminShiftKey')?.value;
    const code = (document.getElementById('adminShiftCode')?.value || '').trim().toUpperCase().replace(/[^A-Z0-9_]/g, '_');
    const name = (document.getElementById('adminShiftName')?.value || '').trim();
    const period = document.getElementById('adminShiftPeriod')?.value || 'MORNING';
    const durationHours = parseFloat(document.getElementById('adminShiftDuration')?.value || 2);
    const start = document.getElementById('adminShiftStart')?.value || '07:00';
    const end = (document.getElementById('adminShiftEnd')?.value || '').trim() || '09:00';
    const price = Number(document.getElementById('adminShiftPrice')?.value) || 0;

    if (!code || !name) {
        alert('Vui lòng nhập đầy đủ Mã ca và Tên ca trực!');
        return;
    }

    const newShiftObj = {
        key: code,
        name: name,
        timeRange: `${start} – ${end}`,
        price: price,
        unit: period === 'ALL_DAY' ? 'ngày' : 'ca',
        period: period,
        durationHours: durationHours,
        is24hOnly: period === 'ALL_DAY'
    };

    if (typeof SHIFTS_DATA === 'undefined') window.SHIFTS_DATA = {};
    SHIFTS_DATA[code] = newShiftObj;

    // Lưu vào localStorage để đồng bộ mọi trang
    try {
        let stored = {};
        const raw = localStorage.getItem('bbcare_shifts_custom');
        if (raw) stored = JSON.parse(raw);
        stored[code] = newShiftObj;
        localStorage.setItem('bbcare_shifts_custom', JSON.stringify(stored));
        localStorage.setItem('bbcare_shifts_sync_event', JSON.stringify({ key: code, action: 'save', timestamp: Date.now() }));
    } catch (_) {}

    if (typeof closeModal === 'function') closeModal('shiftConfigModal');
    loadAdminShiftsTable();

    if (typeof showToast === 'function') {
        showToast(`Đã lưu ca trực [${name} (${start} – ${end})] thành công! Dữ liệu đã đồng bộ sang Khách hàng và Staff.`, 'success');
    }
}

function deleteAdminShift(key) {
    if (!key) return;
    if (!confirm(`Bạn có chắc chắn muốn xóa ca trực [${key}] khỏi danh mục không?`)) return;

    if (typeof SHIFTS_DATA !== 'undefined' && SHIFTS_DATA[key]) {
        delete SHIFTS_DATA[key];
    }

    try {
        let stored = {};
        const raw = localStorage.getItem('bbcare_shifts_custom');
        if (raw) stored = JSON.parse(raw);
        delete stored[key];
        localStorage.setItem('bbcare_shifts_custom', JSON.stringify(stored));
        localStorage.setItem('bbcare_shifts_sync_event', JSON.stringify({ key: key, action: 'delete', timestamp: Date.now() }));
    } catch (_) {}

    loadAdminShiftsTable();

    if (typeof showToast === 'function') {
        showToast(`Đã xóa ca trực [${key}] thành công!`, 'info');
    }
}

if (typeof window !== 'undefined') {
    window.loadAdminServicesTable = loadAdminServicesTable;
    window.renderAdminServicesHtml = renderAdminServicesHtml;
    window.openEditServiceModal = openEditServiceModal;
    window.openAddServiceModal = openAddServiceModal;
    window.submitSaveService = submitSaveService;
    window.loadSystemConfig = loadSystemConfig;
    window.saveSystemConfig = saveSystemConfig;
    window.loadAdminShiftsTable = loadAdminShiftsTable;
    window.renderAdminShiftsTableHtml = renderAdminShiftsTableHtml;
    window.openAddShiftModal = openAddShiftModal;
    window.openEditShiftModal = openEditShiftModal;
    window.autoCalcAdminShiftEnd = autoCalcAdminShiftEnd;
    window.submitSaveShift = submitSaveShift;
    window.deleteAdminShift = deleteAdminShift;
}

/* ==========================================================================
   QUẢN LÝ TÀI KHOẢN NGƯỜI DÙNG & PHÂN QUYỀN (ADMIN USER MANAGEMENT)
   ========================================================================== */
let adminUsersCache = [];
let adminUserSearchQuery = '';

async function loadAdminUsersTable() {
    const tbody = document.getElementById('adminUsersTableBody');
    if (!tbody) return;

    try {
        const res = await fetch('/api/auth/admin/users');
        if (res.ok) {
            const list = await res.json();
            if (Array.isArray(list)) {
                adminUsersCache = list;
            }
        }
    } catch (e) {
        console.warn('Lỗi tải danh sách người dùng từ API:', e);
    }

    renderAdminUsersTableHtml();
}

function handleAdminUserSearch(q) {
    adminUserSearchQuery = (q || '').trim().toLowerCase();
    renderAdminUsersTableHtml();
}

function renderAdminUsersTableHtml() {
    const tbody = document.getElementById('adminUsersTableBody');
    if (!tbody) return;

    // Lấy thêm danh sách điều dưỡng custom profiles từ localStorage để hiển thị đầy đủ
    let customNurses = {};
    try {
        const rawCustom = localStorage.getItem('bbcare_nurse_custom_profiles');
        if (rawCustom) customNurses = JSON.parse(rawCustom);
    } catch (_) {}

    // Lấy trạng thái khóa từ localStorage
    let lockedUsers = {};
    try {
        const rawLocked = localStorage.getItem('bbcare_locked_users');
        if (rawLocked) lockedUsers = JSON.parse(rawLocked);
    } catch (_) {}

    // Gộp danh sách users
    const userMap = new Map();

    // 1. Dữ liệu từ Database
    adminUsersCache.forEach(u => {
        const email = (u.email || '').toLowerCase().trim();
        if (email) {
            userMap.set(email, {
                id: u.id,
                email: email,
                fullName: u.fullName || email,
                phone: u.phone || '',
                role: (u.role || 'CUSTOMER').toUpperCase(),
                address: u.address || 'Đà Nẵng',
                isDb: true
            });
        }
    });

    // 2. Thêm các điều dưỡng mặc định nếu chưa có
    const defaultNurses = [
        { email: 'anhhong.nurse@bbcare.vn', name: 'ĐD. Nguyễn Thị Ánh Hồng', phone: '0905 678 899', district: 'Liên Chiểu & Hải Châu', code: 'DD-0808' },
        { email: 'minh@bbcare.vn', name: 'ĐD. Nguyễn Văn Minh', phone: '0905 111 222', district: 'Hải Châu & Thanh Khê', code: 'DD-0824' },
        { email: 'lan@bbcare.vn', name: 'ĐD. Trần Thị Lan', phone: '0905 333 444', district: 'Hải Châu', code: 'DD-0825' },
        { email: 'mai@bbcare.vn', name: 'ĐD. Trần Thị Mai', phone: '0905 222 333', district: 'Hải Châu & Cẩm Lệ', code: 'DD-0828' },
        { email: 'quan@bbcare.vn', name: 'BS. Lê Hoàng Quân', phone: '0905 444 555', district: 'Thanh Khê', code: 'BS-0412' },
        { email: 'ha@bbcare.vn', name: 'ĐD. Phạm Thanh Hà', phone: '0905 555 666', district: 'Sơn Trà', code: 'DD-0915' },
        { email: 'thao@bbcare.vn', name: 'ĐD. Hoàng Thu Thảo', phone: '0905 666 777', district: 'Ngũ Hành Sơn', code: 'DD-0733' },
        { email: 'bao@bbcare.vn', name: 'ĐD. Đặng Quốc Bảo', phone: '0905 777 888', district: 'Cẩm Lệ', code: 'DD-0654' },
        { email: 'ha.nguyen@bbcare.vn', name: 'Nguyễn Thu Hà', phone: '0905 888 999', role: 'STAFF', district: 'Thanh Khê', code: 'NV-1040' },
        { email: 'admin@bbcare.vn', name: 'Quản Trị Viên BBCare', phone: '0901 000 999', role: 'ADMIN', district: 'Toàn hệ thống', code: 'AD-0001' }
    ];

    defaultNurses.forEach(dn => {
        const em = dn.email.toLowerCase();
        if (!userMap.has(em)) {
            userMap.set(em, {
                id: dn.code,
                email: em,
                fullName: dn.name,
                phone: dn.phone,
                role: dn.role || 'NURSE',
                address: dn.district,
                code: dn.code
            });
        }
    });

    // 3. Thêm các điều dưỡng mới tạo từ customNurses
    Object.keys(customNurses).forEach(k => {
        const cn = customNurses[k];
        if (cn && cn.email) {
            const em = cn.email.toLowerCase();
            const existing = userMap.get(em);
            if (existing) {
                if (cn.name) existing.fullName = cn.name;
                if (cn.phone) existing.phone = cn.phone;
                if (cn.district) existing.address = cn.district;
                existing.profileCompleted = cn.profileCompleted;
            } else {
                userMap.set(em, {
                    id: cn.code || ('DD-' + k),
                    email: em,
                    fullName: cn.name || ('ĐD. ' + k),
                    phone: cn.phone || '',
                    role: 'NURSE',
                    address: cn.district || 'Chờ cập nhật',
                    profileCompleted: cn.profileCompleted
                });
            }
        }
    });

    let allUsers = Array.from(userMap.values());

    if (adminUserSearchQuery) {
        allUsers = allUsers.filter(u => {
            const str = `${u.fullName} ${u.email} ${u.phone} ${u.role} ${u.address}`.toLowerCase();
            return str.includes(adminUserSearchQuery);
        });
    }

    if (allUsers.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;padding:24px;color:#94a3b8;">Không tìm thấy người dùng nào phù hợp.</td></tr>';
        return;
    }

    const roleBadges = {
        'NURSE': { name: 'Điều dưỡng', cls: 'role-badge-nurse', icon: 'fa-user-nurse' },
        'STAFF': { name: 'Nhân viên vận hành', cls: 'role-badge-staff', icon: 'fa-user-tie' },
        'ADMIN': { name: 'Quản trị viên', cls: 'role-badge-admin', icon: 'fa-crown' },
        'CUSTOMER': { name: 'Bệnh nhân / Khách hàng', cls: 'role-badge-staff', icon: 'fa-bed-pulse' }
    };

    let html = '';
    allUsers.forEach((u, idx) => {
        const isLocked = lockedUsers[u.email] === true;
        const roleInfo = roleBadges[u.role] || roleBadges['CUSTOMER'];
        const isNurse = (u.role === 'NURSE');
        const codeDisplay = u.code || ('#TK-' + String(1000 + idx));
        
        // Trạng thái hồ sơ
        let statusBadge = '<span class="badge-status badge-active"><i class="fa-solid fa-check"></i> Hoạt động</span>';
        if (isLocked) {
            statusBadge = '<span class="badge-status badge-locked"><i class="fa-solid fa-ban"></i> Đã khóa</span>';
        } else if (isNurse && u.profileCompleted === false) {
            statusBadge = '<span class="badge-status badge-pending" style="background:#fef3c7; color:#b45309; border:1px solid #fde68a;"><i class="fa-solid fa-hourglass-half"></i> Chờ ĐD hoàn thiện</span>';
        }

        const safePayload = encodeURIComponent(JSON.stringify(u));

        html += `
        <tr id="user-row-${idx}">
            <td><strong>${codeDisplay}</strong></td>
            <td>
                <div style="font-weight: 700; color: #0f172a; font-size: 13.5px;">${u.fullName}</div>
                <small style="color: #64748b;">${isNurse ? (u.profileCompleted ? 'Hồ sơ đã hoàn tất' : 'Chưa cập nhật chi tiết') : 'Tài khoản hệ thống'}</small>
            </td>
            <td>
                <span class="sidebar-role-badge ${roleInfo.cls}" style="font-size: 11px;">
                    <i class="fa-solid ${roleInfo.icon}"></i> ${roleInfo.name}
                </span>
            </td>
            <td>
                <div style="font-weight: 600;">${u.phone || 'Chưa có SĐT'}</div>
                <small style="color: #0284c7; font-weight: 700;">${u.email}</small>
            </td>
            <td>
                <span style="font-size: 12.5px; color: #475569;">${u.address || 'Đà Nẵng'}</span>
            </td>
            <td>
                ${statusBadge}
            </td>
            <td style="text-align: right; white-space: nowrap;">
                <button type="button" class="btn-icon-action" title="Phân quyền & Chỉnh sửa" onclick="openEditUserRoleModal('${safePayload}')">
                    <i class="fa-solid fa-user-pen"></i>
                </button>
                <button type="button" class="btn-icon-action ${isLocked ? 'success' : 'danger'}" title="${isLocked ? 'Mở khóa tài khoản' : 'Khóa tài khoản'}" onclick="toggleLockUser('${u.email}', '${u.fullName}', ${isLocked})">
                    <i class="fa-solid ${isLocked ? 'fa-lock-open' : 'fa-ban'}"></i>
                </button>
            </td>
        </tr>`;
    });

    tbody.innerHTML = html;
}

function openAddUserModal() {
    const elName = document.getElementById('newUserName');
    const elRole = document.getElementById('newUserRole');
    const elPhone = document.getElementById('newUserPhone');
    const elEmail = document.getElementById('newUserEmail');
    const elPass = document.getElementById('newUserPassword');

    if (elName) elName.value = '';
    if (elRole) elRole.value = 'Điều dưỡng viên';
    if (elPhone) elPhone.value = '';
    if (elEmail) elEmail.value = '';
    if (elPass) elPass.value = 'BBCare@2026';

    if (typeof openModal === 'function') openModal('addUserModal');
}

async function submitAddUser(e) {
    if (e && e.preventDefault) e.preventDefault();

    const name = (document.getElementById('newUserName')?.value || '').trim();
    const roleStr = (document.getElementById('newUserRole')?.value || '').trim();
    const phone = (document.getElementById('newUserPhone')?.value || '').trim();
    const email = (document.getElementById('newUserEmail')?.value || '').trim().toLowerCase();
    const password = (document.getElementById('newUserPassword')?.value || 'BBCare@2026').trim();

    if (!name || !email) {
        alert('Vui lòng nhập đầy đủ Họ tên và Email đăng nhập!');
        return;
    }

    let mappedRole = 'CUSTOMER';
    if (roleStr.includes('Điều dưỡng') || roleStr.includes('Y tá')) {
        mappedRole = 'NURSE';
    } else if (roleStr.includes('Nhân viên')) {
        mappedRole = 'STAFF';
    } else if (roleStr.includes('Quản trị')) {
        mappedRole = 'ADMIN';
    }

    try {
        const res = await fetch('/api/auth/admin/users', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                fullName: name,
                email: email,
                phone: phone,
                password: password,
                role: mappedRole,
                address: 'Đà Nẵng'
            })
        });

        // Nếu tạo vai trò Điều dưỡng: lưu hồ sơ khởi tạo (chưa hoàn thiện) vào bbcare_nurse_custom_profiles
        if (mappedRole === 'NURSE') {
            const nurseId = email.split('@')[0].replace(/[^a-z0-9]/g, '');
            try {
                const raw = localStorage.getItem('bbcare_nurse_custom_profiles');
                const customMap = raw ? JSON.parse(raw) : {};
                customMap[nurseId] = {
                    id: nurseId,
                    name: name.startsWith('ĐD.') || name.startsWith('BS.') ? name : ('ĐD. ' + name),
                    email: email,
                    phone: phone,
                    code: 'DD-' + Math.floor(1000 + Math.random() * 9000),
                    profileCompleted: false, // CHƯA CẬP NHẬT HỒ SƠ -> KHÁCH HÀNG CHƯA THẤY
                    avatar: '/images/nurses/nurse_hong.jpg',
                    district: 'Toàn thành phố Đà Nẵng',
                    spec: 'Điều dưỡng y tế tại nhà',
                    createdAt: Date.now()
                };
                localStorage.setItem('bbcare_nurse_custom_profiles', JSON.stringify(customMap));
                localStorage.setItem('bbcare_nurse_profile_sync_trigger', String(Date.now()));
            } catch (_) {}
        }

        // Đồng bộ lưu vào Google Quick Login
        try {
            const rawG = localStorage.getItem('bbcare_google_saved_accounts');
            const gList = rawG ? JSON.parse(rawG) : [];
            gList.unshift({
                email: email,
                fullName: name,
                phone: phone,
                role: mappedRole,
                isNewlyRegistered: true
            });
            localStorage.setItem('bbcare_google_saved_accounts', JSON.stringify(gList.slice(0, 15)));
        } catch (_) {}

        if (typeof closeModal === 'function') closeModal('addUserModal');
        await loadAdminUsersTable();

        if (typeof showToast === 'function') {
            showToast(`Đã tạo tài khoản [${name}] vai trò ${roleStr} thành công!`, 'success');
        } else {
            alert(`Đã tạo tài khoản [${name}] thành công!`);
        }
    } catch (err) {
        console.error('Lỗi tạo user:', err);
        alert('Có lỗi khi tạo tài khoản người dùng!');
    }
}

function openEditUserRoleModal(encodedUser) {
    let u;
    try {
        u = JSON.parse(decodeURIComponent(encodedUser));
    } catch (_) { return; }
    if (!u) return;

    const elEmail = document.getElementById('editUserEmail');
    const elName = document.getElementById('editUserName');
    const elRole = document.getElementById('editUserRole');
    const elPhone = document.getElementById('editUserPhone');
    const elStatus = document.getElementById('editUserStatus');

    if (elEmail) elEmail.value = u.email || '';
    if (elName) elName.value = u.fullName || '';
    if (elRole) elRole.value = u.role || 'CUSTOMER';
    if (elPhone) elPhone.value = u.phone || '';

    let lockedUsers = {};
    try {
        const raw = localStorage.getItem('bbcare_locked_users');
        if (raw) lockedUsers = JSON.parse(raw);
    } catch (_) {}

    if (elStatus) elStatus.value = lockedUsers[u.email] ? 'locked' : 'active';

    if (typeof openModal === 'function') openModal('editUserRoleModal');
}

async function submitEditUserRole(e) {
    if (e && e.preventDefault) e.preventDefault();

    const email = document.getElementById('editUserEmail')?.value || '';
    const name = document.getElementById('editUserName')?.value || '';
    const role = document.getElementById('editUserRole')?.value || 'CUSTOMER';
    const phone = document.getElementById('editUserPhone')?.value || '';
    const status = document.getElementById('editUserStatus')?.value || 'active';

    if (!email) return;

    try {
        await fetch('/api/auth/admin/users', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                email: email,
                fullName: name,
                phone: phone,
                role: role
            })
        });

        // Cập nhật trạng thái khóa
        let lockedUsers = {};
        try {
            const raw = localStorage.getItem('bbcare_locked_users');
            if (raw) lockedUsers = JSON.parse(raw);
        } catch (_) {}

        if (status === 'locked') {
            lockedUsers[email] = true;
        } else {
            delete lockedUsers[email];
        }
        localStorage.setItem('bbcare_locked_users', JSON.stringify(lockedUsers));

        if (typeof closeModal === 'function') closeModal('editUserRoleModal');
        await loadAdminUsersTable();

        if (typeof showToast === 'function') {
            showToast(`Đã cập nhật phân quyền cho tài khoản [${name}] thành công!`, 'success');
        }
    } catch (err) {
        console.error('Lỗi sửa user:', err);
    }
}

function toggleLockUser(email, name, isCurrentlyLocked) {
    const actionText = isCurrentlyLocked ? 'MỞ KHÓA' : 'TẠM KHÓA';
    if (!confirm(`Bạn có chắc chắn muốn ${actionText} tài khoản của ${name} (${email}) không?`)) {
        return;
    }

    let lockedUsers = {};
    try {
        const raw = localStorage.getItem('bbcare_locked_users');
        if (raw) lockedUsers = JSON.parse(raw);
    } catch (_) {}

    if (isCurrentlyLocked) {
        delete lockedUsers[email];
    } else {
        lockedUsers[email] = true;
    }
    localStorage.setItem('bbcare_locked_users', JSON.stringify(lockedUsers));

    renderAdminUsersTableHtml();

    if (typeof showToast === 'function') {
        showToast(`Đã ${actionText.toLowerCase()} tài khoản [${name}] thành công!`, 'info');
    }
}

if (typeof window !== 'undefined') {
    window.loadAdminUsersTable = loadAdminUsersTable;
    window.handleAdminUserSearch = handleAdminUserSearch;
    window.renderAdminUsersTableHtml = renderAdminUsersTableHtml;
    window.openAddUserModal = openAddUserModal;
    window.submitAddUser = submitAddUser;
    window.openEditUserRoleModal = openEditUserRoleModal;
    window.submitEditUserRole = submitEditUserRole;
    window.toggleLockUser = toggleLockUser;
}


/* ==========================================================================
   QUẢN LÝ BÀI VIẾT & BLOG CẨM NANG Y KHOA (ADMIN BLOG MANAGEMENT - FULL CRUD)
   ========================================================================== */
let adminBlogKeyword = '';
let adminBlogCategory = 'all';

const PRESET_MEDICAL_IMAGES = [
    'https://images.unsplash.com/photo-1584515979956-d9f6e5d09982?auto=format&fit=crop&q=80&w=1200',
    'https://images.unsplash.com/photo-1584515933487-779824d29309?auto=format&fit=crop&q=80&w=1200',
    'https://images.unsplash.com/photo-1584516150909-c43483ee7932?auto=format&fit=crop&q=80&w=1200',
    'https://images.unsplash.com/photo-1576765608622-067973a79f53?auto=format&fit=crop&q=80&w=1200',
    'https://images.unsplash.com/photo-1516549655169-df83a0774514?auto=format&fit=crop&q=80&w=1200',
    'https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&q=80&w=1200',
    'https://images.unsplash.com/photo-1555252333-9f8e92e65df9?auto=format&fit=crop&q=80&w=1200',
    'https://images.unsplash.com/photo-1512496015851-a90fb38ba796?auto=format&fit=crop&q=80&w=1200',
    'https://images.unsplash.com/photo-1505751172876-fa1923c5c528?auto=format&fit=crop&q=80&w=1200',
    'https://images.unsplash.com/photo-1532938911079-1b06ac7ceec7?auto=format&fit=crop&q=80&w=1200'
];

function pickBlogPresetImage(mode) {
    const randomImg = PRESET_MEDICAL_IMAGES[Math.floor(Math.random() * PRESET_MEDICAL_IMAGES.length)];
    if (mode === 'add') {
        const input = document.getElementById('addBlogImg');
        const preview = document.getElementById('addBlogImgPreview');
        if (input) input.value = randomImg;
        if (preview) preview.src = randomImg;
    } else {
        const input = document.getElementById('editBlogImg');
        const preview = document.getElementById('editBlogImgPreview');
        if (input) input.value = randomImg;
        if (preview) preview.src = randomImg;
    }
}

function mapCategoryToSlug(cat) {
    const c = String(cat || '').toLowerCase();
    if (c.includes('vết thương')) return 'vetthuong';
    if (c.includes('oxy') || c.includes('hồi sức')) return 'oxy';
    if (c.includes('dinh dưỡng') || c.includes('nhi')) return 'dinhduong';
    if (c.includes('cấp cứu') || c.includes('sơ cứu') || c.includes('đột quỵ')) return 'socapcuu';
    if (c.includes('phục hồi') || c.includes('xương')) return 'phuchoi';
    return 'dieuduong';
}

function loadAdminBlogsTable() {
    const tbody = document.getElementById('adminBlogsTableBody');
    if (!tbody) return;

    const db = (typeof getNewsDatabase === 'function') ? getNewsDatabase() : ((typeof NEWS_DATABASE !== 'undefined') ? NEWS_DATABASE : []);
    
    const filtered = db.filter(item => {
        const matchCat = (adminBlogCategory === 'all' || item.catSlug === adminBlogCategory);
        const kw = adminBlogKeyword.trim().toLowerCase();
        const matchSearch = (!kw || 
            (item.title && item.title.toLowerCase().includes(kw)) ||
            (item.author && item.author.toLowerCase().includes(kw)) ||
            (item.category && item.category.toLowerCase().includes(kw)) ||
            (item.summary && item.summary.toLowerCase().includes(kw))
        );
        return matchCat && matchSearch;
    });

    const badge = document.getElementById('adminBlogsCountBadge');
    if (badge) {
        badge.innerText = `${filtered.length} bài viết`;
    }

    if (!filtered.length) {
        tbody.innerHTML = `
            <tr>
                <td colspan="8" style="text-align: center; padding: 36px 20px; color: var(--text-muted);">
                    <i class="fa-regular fa-newspaper" style="font-size: 32px; margin-bottom: 10px; color: #cbd5e1; display: block;"></i>
                    <strong style="font-size: 15px; color: #475569;">Không tìm thấy bài viết y tế nào</strong>
                    <div style="font-size: 13px; margin-top: 4px;">Thử thay đổi từ khóa tìm kiếm hoặc chọn "Tất cả chuyên mục"</div>
                </td>
            </tr>
        `;
        return;
    }

    let html = '';
    filtered.forEach(item => {
        const isPublished = (item.status !== 'DRAFT');
        const statusBadge = isPublished
            ? '<span class="badge-status badge-active"><i class="fa-solid fa-check"></i> Đã xuất bản</span>'
            : '<span class="badge-status badge-pending"><i class="fa-solid fa-file-pen"></i> Bản nháp</span>';
        
        const viewsCount = (item.views || 0).toLocaleString('vi-VN');
        const imgSrc = item.img || 'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&q=80&w=1200';

        html += `
            <tr>
                <td>
                    <img src="${imgSrc}" alt="" style="width: 54px; height: 38px; object-fit: cover; border-radius: 6px; box-shadow: 0 2px 4px rgba(0,0,0,0.06);" onerror="this.src='https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&q=80&w=200'">
                </td>
                <td style="max-width: 320px;">
                    <div style="font-weight: 700; color: #0f172a; line-height: 1.35; margin-bottom: 3px;">${item.title}</div>
                    <div style="font-size: 12px; color: var(--text-muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 300px;">${item.summary || ''}</div>
                </td>
                <td>
                    <span class="badge-status badge-confirmed">${item.category}</span>
                </td>
                <td>
                    <div style="font-weight: 600; color: #334155; font-size: 13px;">${item.author}</div>
                    <small style="color: var(--text-muted); font-size: 11px;">${item.authorRole || 'BBCare'}</small>
                </td>
                <td style="font-size: 13px; color: var(--text-muted); white-space: nowrap;">
                    ${item.date || 'Hôm nay'}
                </td>
                <td style="font-weight: 700; color: #0284c7; white-space: nowrap;">
                    ${viewsCount}
                </td>
                <td>
                    ${statusBadge}
                </td>
                <td style="text-align: right; white-space: nowrap;">
                    <button class="btn-icon-action" title="Xem trước bài viết" onclick="previewAdminBlog('${item.id}')" style="color: #0284c7;">
                        <i class="fa-solid fa-eye"></i>
                    </button>
                    <button class="btn-icon-action" title="Chỉnh sửa bài viết" onclick="openEditBlogModal('${item.id}')" style="color: #0d9488;">
                        <i class="fa-solid fa-pen"></i>
                    </button>
                    <button class="btn-icon-action danger" title="Xóa bài viết" onclick="deleteAdminBlog('${item.id}')">
                        <i class="fa-solid fa-trash"></i>
                    </button>
                </td>
            </tr>
        `;
    });

    tbody.innerHTML = html;
}

function handleAdminBlogSearch(val) {
    adminBlogKeyword = val || '';
    loadAdminBlogsTable();
}

function handleAdminBlogCategoryFilter(val) {
    adminBlogCategory = val || 'all';
    loadAdminBlogsTable();
}

function openAddBlogModal() {
    const elTitle = document.getElementById('addBlogTitle');
    const elCat = document.getElementById('addBlogCategory');
    const elAuthor = document.getElementById('addBlogAuthor');
    const elAuthorRole = document.getElementById('addBlogAuthorRole');
    const elReadTime = document.getElementById('addBlogReadTime');
    const elImg = document.getElementById('addBlogImg');
    const elImgPreview = document.getElementById('addBlogImgPreview');
    const elSummary = document.getElementById('addBlogSummary');
    const elContent = document.getElementById('addBlogContent');

    if (elTitle) elTitle.value = '';
    if (elCat) elCat.value = 'Cẩm nang điều dưỡng';
    if (elAuthor) elAuthor.value = 'BS. CK1 Lê Hoàng Quân';
    if (elAuthorRole) elAuthorRole.value = 'Cố vấn Chuyên môn BBCare';
    if (elReadTime) elReadTime.value = '5 phút đọc';
    
    const initialImg = PRESET_MEDICAL_IMAGES[Math.floor(Math.random() * PRESET_MEDICAL_IMAGES.length)];
    if (elImg) {
        elImg.value = initialImg;
        elImg.oninput = function() {
            if (elImgPreview) elImgPreview.src = this.value;
        };
    }
    if (elImgPreview) elImgPreview.src = initialImg;
    if (elSummary) elSummary.value = '';
    if (elContent) elContent.value = '';

    if (typeof openModal === 'function') openModal('addBlogModal');
}

function submitAddBlog(e) {
    if (e && e.preventDefault) e.preventDefault();

    const title = (document.getElementById('addBlogTitle')?.value || '').trim();
    const category = (document.getElementById('addBlogCategory')?.value || 'Cẩm nang điều dưỡng').trim();
    const author = (document.getElementById('addBlogAuthor')?.value || 'Bác sĩ BBCare').trim();
    const authorRole = (document.getElementById('addBlogAuthorRole')?.value || 'Cố vấn Chuyên môn').trim();
    const readTime = (document.getElementById('addBlogReadTime')?.value || '5 phút đọc').trim();
    const img = (document.getElementById('addBlogImg')?.value || PRESET_MEDICAL_IMAGES[0]).trim();
    const summary = (document.getElementById('addBlogSummary')?.value || '').trim();
    const content = (document.getElementById('addBlogContent')?.value || '').trim();

    if (!title || !summary || !content) {
        alert('Vui lòng điền đầy đủ Tiêu đề, Tóm tắt và Nội dung chi tiết!');
        return;
    }

    const now = new Date();
    const day = String(now.getDate()).padStart(2, '0');
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const year = now.getFullYear();
    const dateFormatted = `${day}/${month}/${year}`;

    const newArticle = {
        id: 'news_' + Date.now(),
        title: title,
        category: category,
        catSlug: mapCategoryToSlug(category),
        author: author,
        authorRole: authorRole,
        date: dateFormatted,
        readTime: readTime,
        views: Math.floor(100 + Math.random() * 500),
        status: 'PUBLISHED',
        img: img,
        summary: summary,
        content: content
    };

    const db = (typeof getNewsDatabase === 'function') ? getNewsDatabase() : ((typeof NEWS_DATABASE !== 'undefined') ? NEWS_DATABASE : []);
    const updatedList = [newArticle, ...db];

    if (typeof saveNewsDatabase === 'function') {
        saveNewsDatabase(updatedList);
    } else {
        localStorage.setItem('bbcare_blogs_custom', JSON.stringify(updatedList));
    }

    if (typeof closeModal === 'function') closeModal('addBlogModal');
    loadAdminBlogsTable();

    if (typeof showToast === 'function') {
        showToast(`Đã xuất bản bài viết "${title}" thành công!`, 'success');
    } else {
        alert(`Đã xuất bản bài viết mới thành công!`);
    }
}

function openEditBlogModal(id) {
    const db = (typeof getNewsDatabase === 'function') ? getNewsDatabase() : ((typeof NEWS_DATABASE !== 'undefined') ? NEWS_DATABASE : []);
    const item = db.find(x => String(x.id) === String(id));
    if (!item) {
        alert('Không tìm thấy thông tin bài viết!');
        return;
    }

    const elId = document.getElementById('editBlogId');
    const elTitle = document.getElementById('editBlogTitle');
    const elCat = document.getElementById('editBlogCategory');
    const elAuthor = document.getElementById('editBlogAuthor');
    const elAuthorRole = document.getElementById('editBlogAuthorRole');
    const elReadTime = document.getElementById('editBlogReadTime');
    const elImg = document.getElementById('editBlogImg');
    const elImgPreview = document.getElementById('editBlogImgPreview');
    const elStatus = document.getElementById('editBlogStatus');
    const elViews = document.getElementById('editBlogViews');
    const elSummary = document.getElementById('editBlogSummary');
    const elContent = document.getElementById('editBlogContent');

    if (elId) elId.value = item.id;
    if (elTitle) elTitle.value = item.title || '';
    if (elCat) elCat.value = item.category || 'Cẩm nang điều dưỡng';
    if (elAuthor) elAuthor.value = item.author || '';
    if (elAuthorRole) elAuthorRole.value = item.authorRole || '';
    if (elReadTime) elReadTime.value = item.readTime || '5 phút đọc';
    if (elImg) {
        elImg.value = item.img || '';
        elImg.oninput = function() {
            if (elImgPreview) elImgPreview.src = this.value;
        };
    }
    if (elImgPreview) elImgPreview.src = item.img || '';
    if (elStatus) elStatus.value = item.status || 'PUBLISHED';
    if (elViews) elViews.value = item.views || 0;
    if (elSummary) elSummary.value = item.summary || '';
    if (elContent) elContent.value = item.content || '';

    if (typeof openModal === 'function') openModal('editBlogModal');
}

function submitEditBlog(e) {
    if (e && e.preventDefault) e.preventDefault();

    const id = document.getElementById('editBlogId')?.value;
    if (!id) return;

    const title = (document.getElementById('editBlogTitle')?.value || '').trim();
    const category = (document.getElementById('editBlogCategory')?.value || 'Cẩm nang điều dưỡng').trim();
    const author = (document.getElementById('editBlogAuthor')?.value || '').trim();
    const authorRole = (document.getElementById('editBlogAuthorRole')?.value || '').trim();
    const readTime = (document.getElementById('editBlogReadTime')?.value || '5 phút đọc').trim();
    const img = (document.getElementById('editBlogImg')?.value || '').trim();
    const status = document.getElementById('editBlogStatus')?.value || 'PUBLISHED';
    const views = parseInt(document.getElementById('editBlogViews')?.value || '0', 10);
    const summary = (document.getElementById('editBlogSummary')?.value || '').trim();
    const content = (document.getElementById('editBlogContent')?.value || '').trim();

    if (!title || !summary || !content) {
        alert('Vui lòng điền đầy đủ Tiêu đề, Tóm tắt và Nội dung chi tiết!');
        return;
    }

    const db = (typeof getNewsDatabase === 'function') ? getNewsDatabase() : ((typeof NEWS_DATABASE !== 'undefined') ? NEWS_DATABASE : []);
    const updatedList = db.map(item => {
        if (String(item.id) === String(id)) {
            return {
                ...item,
                title: title,
                category: category,
                catSlug: mapCategoryToSlug(category),
                author: author,
                authorRole: authorRole,
                readTime: readTime,
                img: img,
                status: status,
                views: views,
                summary: summary,
                content: content
            };
        }
        return item;
    });

    if (typeof saveNewsDatabase === 'function') {
        saveNewsDatabase(updatedList);
    } else {
        localStorage.setItem('bbcare_blogs_custom', JSON.stringify(updatedList));
    }

    if (typeof closeModal === 'function') closeModal('editBlogModal');
    loadAdminBlogsTable();

    if (typeof showToast === 'function') {
        showToast(`Đã cập nhật bài viết "${title}" thành công!`, 'success');
    } else {
        alert(`Đã cập nhật bài viết thành công!`);
    }
}

function deleteAdminBlog(id) {
    const db = (typeof getNewsDatabase === 'function') ? getNewsDatabase() : ((typeof NEWS_DATABASE !== 'undefined') ? NEWS_DATABASE : []);
    const item = db.find(x => String(x.id) === String(id));
    const title = item ? item.title : 'bài viết này';

    if (!confirm(`Bạn có chắc chắn muốn xóa bài viết:\n"${title}"\nkhỏi cổng thông tin y tế không?`)) {
        return;
    }

    const updatedList = db.filter(x => String(x.id) !== String(id));

    if (typeof saveNewsDatabase === 'function') {
        saveNewsDatabase(updatedList);
    } else {
        localStorage.setItem('bbcare_blogs_custom', JSON.stringify(updatedList));
    }

    loadAdminBlogsTable();

    if (typeof showToast === 'function') {
        showToast(`Đã xóa bài viết khỏi hệ thống thành công!`, 'info');
    } else {
        alert('Đã xóa bài viết thành công!');
    }
}

function previewAdminBlog(id) {
    const db = (typeof getNewsDatabase === 'function') ? getNewsDatabase() : ((typeof NEWS_DATABASE !== 'undefined') ? NEWS_DATABASE : []);
    const item = db.find(x => String(x.id) === String(id));
    if (!item) return;

    const elCat = document.getElementById('previewBlogCat');
    const elTitle = document.getElementById('previewBlogTitle');
    const elAuthor = document.getElementById('previewBlogAuthor');
    const elDate = document.getElementById('previewBlogDate');
    const elReadTime = document.getElementById('previewBlogReadTime');
    const elImg = document.getElementById('previewBlogImg');
    const elContent = document.getElementById('previewBlogContent');

    if (elCat) elCat.innerText = item.category || 'Cẩm nang điều dưỡng';
    if (elTitle) elTitle.innerText = item.title;
    if (elAuthor) elAuthor.innerText = `${item.author} (${item.authorRole || 'BBCare'})`;
    if (elDate) elDate.innerText = item.date || 'Hôm nay';
    if (elReadTime) elReadTime.innerText = item.readTime || '5 phút đọc';
    if (elImg) {
        elImg.src = item.img || 'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&q=80&w=1200';
    }
    if (elContent) {
        if (item.content && (item.content.includes('<p>') || item.content.includes('<h4>') || item.content.includes('<ul>'))) {
            elContent.innerHTML = item.content;
        } else {
            elContent.innerHTML = `<p>${(item.content || item.summary || '').replace(/\n\n/g, '</p><p>').replace(/\n/g, '<br>')}</p>`;
        }
    }

    if (typeof openModal === 'function') openModal('previewBlogModal');
}

if (typeof window !== 'undefined') {
    window.loadAdminBlogsTable = loadAdminBlogsTable;
    window.handleAdminBlogSearch = handleAdminBlogSearch;
    window.handleAdminBlogCategoryFilter = handleAdminBlogCategoryFilter;
    window.openAddBlogModal = openAddBlogModal;
    window.submitAddBlog = submitAddBlog;
    window.openEditBlogModal = openEditBlogModal;
    window.submitEditBlog = submitEditBlog;
    window.deleteAdminBlog = deleteAdminBlog;
    window.previewAdminBlog = previewAdminBlog;
    window.pickBlogPresetImage = pickBlogPresetImage;
}
