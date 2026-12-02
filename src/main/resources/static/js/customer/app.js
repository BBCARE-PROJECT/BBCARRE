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

// ==================== KHIẾU NẠI CA TRỰC (ĐỒNG BỘ SQL SERVER) ====================
let currentComplaintApptCode = '';
let currentComplaintNurseName = '';

function openComplaintModal(apptCode, nurseName) {
  currentComplaintApptCode = apptCode || '#BK-UNKNOWN';
  currentComplaintNurseName = nurseName || 'Điều dưỡng phụ trách';

  let modal = document.getElementById('customerComplaintModal');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'customerComplaintModal';
    modal.style.cssText = `
      position:fixed;inset:0;background:rgba(15,23,42,0.7);backdrop-filter:blur(4px);
      z-index:999999;display:flex;align-items:center;justify-content:center;padding:16px;font-family:'Inter',system-ui,sans-serif;
    `;
    document.body.appendChild(modal);
  }

  const curName = localStorage.getItem('bbcare_user_name') || 'Nguyễn Văn An';
  const curPhone = localStorage.getItem('bbcare_user_phone') || '';

  modal.innerHTML = `
    <div style="background:#ffffff;border-radius:18px;max-width:520px;width:100%;box-shadow:0 25px 50px -12px rgba(0,0,0,0.35);overflow:hidden;border:2px solid #ef4444;">
      <div style="background:linear-gradient(135deg, #ef4444 0%, #b91c1c 100%);color:#fff;padding:18px 22px;display:flex;justify-content:space-between;align-items:center;">
        <div style="display:flex;align-items:center;gap:10px;">
          <div style="width:36px;height:36px;border-radius:50%;background:rgba(255,255,255,0.2);display:flex;align-items:center;justify-content:center;font-size:18px;">
            <i class="fa-solid fa-triangle-exclamation"></i>
          </div>
          <div>
            <h4 style="margin:0;font-size:16px;font-weight:800;letter-spacing:0.3px;">KHIẾU NẠI & BÁO CÁO CA TRỰC</h4>
            <span style="font-size:12px;opacity:0.9;">Ca hẹn: ${currentComplaintApptCode} · Điều dưỡng: ${currentComplaintNurseName}</span>
          </div>
        </div>
        <button type="button" onclick="closeCustomerComplaintModal()" style="background:rgba(255,255,255,0.2);border:none;color:#fff;width:30px;height:30px;border-radius:50%;cursor:pointer;font-size:15px;">✕</button>
      </div>

      <form onsubmit="submitCustomerComplaint(event)" style="padding:22px;">
        <div style="margin-bottom:14px;">
          <label style="display:block;font-size:13px;font-weight:700;color:#334155;margin-bottom:6px;">Lý do khiếu nại / Phản ánh *</label>
          <select id="complaintTypeSelect" style="width:100%;padding:10px 12px;border:1.5px solid #cbd5e1;border-radius:10px;font-size:13.5px;font-weight:600;color:#0f172a;outline:none;" required>
            <option value="NURSE_ABSENT">⚠️ Điều dưỡng vắng mặt, không đến trực</option>
            <option value="LATE">⏰ Điều dưỡng đến muộn so với lịch hẹn</option>
            <option value="ATTITUDE">💬 Thái độ phục vụ chưa tận tình, chưa đạt yêu cầu</option>
            <option value="QUALITY">🩺 Chất lượng chăm sóc / kỹ thuật chuyên môn chưa tốt</option>
            <option value="OTHER">📝 Lý do khác...</option>
          </select>
        </div>

        <div style="margin-bottom:14px;">
          <label style="display:block;font-size:13px;font-weight:700;color:#334155;margin-bottom:6px;">Mô tả chi tiết sự việc *</label>
          <textarea id="complaintContentInput" rows="4" placeholder="Vui lòng mô tả chi tiết: giờ giấc, sự cố xảy ra, mong muốn xử lý..." style="width:100%;padding:10px 12px;border:1.5px solid #cbd5e1;border-radius:10px;font-size:13px;outline:none;box-sizing:border-box;" required></textarea>
        </div>

        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:16px;">
          <div>
            <label style="display:block;font-size:12px;font-weight:700;color:#64748b;margin-bottom:4px;">Người gửi</label>
            <input type="text" id="complaintCustomerName" value="${curName}" style="width:100%;padding:8px 10px;border:1px solid #cbd5e1;border-radius:8px;font-size:12.5px;box-sizing:border-box;">
          </div>
          <div>
            <label style="display:block;font-size:12px;font-weight:700;color:#64748b;margin-bottom:4px;">SĐT liên hệ</label>
            <input type="text" id="complaintCustomerPhone" value="${curPhone}" style="width:100%;padding:8px 10px;border:1px solid #cbd5e1;border-radius:8px;font-size:12.5px;box-sizing:border-box;">
          </div>
        </div>

        <div style="background:#fef2f2;border:1px solid #fecaca;padding:10px 12px;border-radius:8px;font-size:12px;color:#991b1b;margin-bottom:16px;line-height:1.4;">
          <i class="fa-solid fa-shield-halved"></i> Khiếu nại sẽ được gửi đồng thời đến <strong>Bộ Phận Vận Hành (Staff)</strong> và <strong>Điều Dưỡng Phụ Trách</strong> để xác minh và giải quyết trong vòng 15-30 phút.
        </div>

        <div style="display:flex;gap:10px;">
          <button type="button" onclick="closeCustomerComplaintModal()" style="flex:1;padding:11px;border:1.5px solid #cbd5e1;background:#f1f5f9;color:#475569;border-radius:10px;font-weight:700;cursor:pointer;">Hủy bỏ</button>
          <button type="submit" id="btnSubmitComplaint" style="flex:2;padding:11px;border:none;background:#ef4444;color:#fff;border-radius:10px;font-weight:800;font-size:14px;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:6px;">
            <i class="fa-solid fa-paper-plane"></i> GỬI KHIẾU NẠI NGAY
          </button>
        </div>
      </form>
    </div>`;

  modal.style.display = 'flex';
}

function closeCustomerComplaintModal() {
  const modal = document.getElementById('customerComplaintModal');
  if (modal) modal.style.display = 'none';
}

async function submitCustomerComplaint(e) {
  e.preventDefault();
  const complaintType = document.getElementById('complaintTypeSelect')?.value || 'OTHER';
  const content = document.getElementById('complaintContentInput')?.value.trim() || '';
  const customerName = document.getElementById('complaintCustomerName')?.value.trim() || 'Khách hàng BBCare';
  const customerPhone = document.getElementById('complaintCustomerPhone')?.value.trim() || '0908786168';

  if (!content) {
    alert('Vui lòng nhập nội dung mô tả chi tiết khiếu nại!');
    return;
  }

  const btn = document.getElementById('btnSubmitComplaint');
  if (btn) {
    btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Đang gửi khiếu nại...';
    btn.disabled = true;
  }

  try {
    const res = await fetch('/api/complaints', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        appointmentCode: currentComplaintApptCode,
        customerName: customerName,
        customerPhone: customerPhone,
        nurseId: (function() {
          const nName = String(currentComplaintNurseName || '').toLowerCase();
          if (nName.includes('minh')) return 'minh';
          if (nName.includes('mai')) return 'mai';
          if (nName.includes('lan')) return 'lan';
          if (nName.includes('hà') || nName.includes('ha')) return 'ha';
          if (nName.includes('quân') || nName.includes('quan')) return 'quan';
          if (nName.includes('thảo') || nName.includes('thao')) return 'thao';
          if (nName.includes('bảo') || nName.includes('bao')) return 'bao';
          return 'hong';
        })(),
        nurseName: currentComplaintNurseName,
        complaintType: complaintType,
        content: content
      })
    });

    const data = await res.json();
    closeCustomerComplaintModal();
    alert('✓ Khiếu nại đã được gửi thành công đến Ban Vận Hành (Staff) và Điều Dưỡng! Chúng tôi sẽ kiểm tra và liên hệ hỗ trợ bạn ngay qua SĐT ' + customerPhone + '.');
  } catch (err) {
    console.warn('Lỗi gửi khiếu nại:', err);
    alert('Không thể gửi khiếu nại. Vui lòng kiểm tra lại kết nối!');
  } finally {
    if (btn) {
      btn.innerHTML = '<i class="fa-solid fa-paper-plane"></i> GỬI KHIẾU NẠI NGAY';
      btn.disabled = false;
    }
  }
}


function saveStoredEquipmentOrders(customList) {
  try {
    const toSave = (customList && Array.isArray(customList)) ? customList : (typeof USER_EQUIPMENT_ORDERS !== 'undefined' ? USER_EQUIPMENT_ORDERS : []);
    localStorage.setItem('bbcare_equipment_orders_v4', JSON.stringify(toSave));
    localStorage.setItem('bbcare_equipment_orders_v3', JSON.stringify(toSave));

    // ĐỒNG BỘ TRỰC TIẾP VÀO STAFF STORAGE ĐỂ BẢNG THU HỒI / ĐỔI TRẢ CỦA STAFF THẤY NGAY LẬP TỨC
    try {
      let staffOrders = [];
      const rawStaff = localStorage.getItem('bbcare_staff_equipment_orders_v1');
      if (rawStaff) {
        const parsed = JSON.parse(rawStaff);
        if (Array.isArray(parsed)) staffOrders = parsed;
      }
      toSave.forEach(uOrd => {
        const cleanId = String(uOrd.orderId || '').replace(/^[#\s]+/, '').toLowerCase();
        let match = staffOrders.find(s => String(s.orderId || '').replace(/^[#\s]+/, '').toLowerCase() === cleanId);
        if (match) {
          if (uOrd.extendedDays !== undefined && Number(uOrd.extendedDays) > 0) match.extendedDays = uOrd.extendedDays;
          if (uOrd.extensionFee !== undefined && Number(uOrd.extensionFee) > 0) match.extensionFee = uOrd.extensionFee;
          if (uOrd.extensionPaymentMethod) match.extensionPaymentMethod = uOrd.extensionPaymentMethod;
          if (uOrd.extensionPaymentStatus) match.extensionPaymentStatus = uOrd.extensionPaymentStatus;
          if (uOrd.endDate) match.endDate = uOrd.endDate;
          if (uOrd.durationDays) {
            match.rentDays = uOrd.durationDays;
            match.durationDays = uOrd.durationDays;
          }
          if (uOrd.totalPrice) match.totalPrice = uOrd.totalPrice;
          if (uOrd.returnStatus) match.returnStatus = uOrd.returnStatus;
          if (uOrd.earlyReturn !== undefined) match.earlyReturn = uOrd.earlyReturn;
          if (uOrd.returnStatus === 'WAITING_STAFF') match.status = 'WAITING_RETURN';
          if (uOrd.returnReason) match.returnReason = uOrd.returnReason;
          if (uOrd.returnProofImg) match.returnProofImg = uOrd.returnProofImg;
          if (uOrd.returnRefundMethod) match.returnRefundMethod = uOrd.returnRefundMethod;
          if (uOrd.returnBankName) match.returnBankName = uOrd.returnBankName;
          if (uOrd.returnAccountNumber) match.returnAccountNumber = uOrd.returnAccountNumber;
          if (uOrd.returnRefundQrImage) match.returnRefundQrImage = uOrd.returnRefundQrImage;
          match._localUpdated = Date.now();
        } else if (uOrd.earlyReturn || uOrd.returnStatus === 'WAITING_STAFF' || (uOrd.extendedDays && uOrd.extendedDays > 0)) {
          staffOrders.unshift({
            orderId: String(uOrd.orderId || '').replace(/^[#\s]+/, ''),
            rawId: uOrd.rawId || uOrd.id,
            type: uOrd.type || 'RENT',
            typeLabel: (uOrd.type === 'RENT') ? 'Thuê thiết bị' : 'Mua mới',
            customerName: uOrd.customerName || 'Nguyễn Quốc Bảo',
            phone: uOrd.phone || '0935 472 678',
            address: uOrd.address || 'Lô 02-B2-05 Hoàng Trung Thông, Q. Liên Chiểu, TP. Đà Nẵng',
            title: uOrd.title,
            quantity: uOrd.quantity || 1,
            totalPrice: uOrd.totalPrice || 0,
            deposit: uOrd.deposit || '2.000.000đ',
            status: (uOrd.earlyReturn || uOrd.returnStatus === 'WAITING_STAFF') ? 'WAITING_RETURN' : (uOrd.status || 'ACTIVE_RENT'),
            returnStatus: uOrd.returnStatus || (uOrd.earlyReturn ? 'WAITING_STAFF' : 'NOT_RETURNED'),
            earlyReturn: !!uOrd.earlyReturn,
            returnReason: uOrd.returnReason,
            returnProofImg: uOrd.returnProofImg,
            returnRefundMethod: uOrd.returnRefundMethod,
            returnBankName: uOrd.returnBankName,
            returnAccountNumber: uOrd.returnAccountNumber,
            returnRefundQrImage: uOrd.returnRefundQrImage,
            startDate: uOrd.startDate || '09/11/2026',
            endDate: uOrd.endDate || '19/11/2026',
            rentDays: uOrd.durationDays || 10,
            durationDays: uOrd.durationDays || 10,
            extendedDays: uOrd.extendedDays || 0,
            extensionFee: uOrd.extensionFee || 0,
            extensionPaymentMethod: uOrd.extensionPaymentMethod || '',
            extensionPaymentStatus: uOrd.extensionPaymentStatus || '',
            _localUpdated: Date.now()
          });
        }
      });
      localStorage.setItem('bbcare_staff_equipment_orders_v1', JSON.stringify(staffOrders));
      localStorage.setItem('bbcare_order_status_updated_event', String(Date.now()));
      if (typeof BroadcastChannel !== 'undefined') {
        try {
          const bc = new BroadcastChannel('bbcare_notification_channel');
          bc.postMessage({ type: 'ORDER_EXTENDED', timestamp: Date.now() });
        } catch(e) {}
      }
    } catch(errSync) {
      console.warn('Sync to staff storage warning:', errSync);
    }
  } catch(e) {}
}

function loadStoredEquipmentOrders() {
  try {
    localStorage.removeItem('bbcare_equipment_orders_db');
    localStorage.removeItem('bbcare_equipment_orders');
    localStorage.removeItem('bbcare_equipment_orders_v3');
    const raw = localStorage.getItem('bbcare_equipment_orders_v4');
    if (raw) {
      let parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        // Tự động lọc sạch những đơn hàng cũ từng bị lỗi ảnh hoa cam / tiêu đề Nghiệm thu
        parsed = parsed.filter(x => {
          if (!x) return false;
          const code = String(x.orderId || '');
          const title = String(x.title || '');
          const img = String(x.img || '');
          if (code.includes('7860') || code.includes('5688') || code.includes('2889') || code.includes('4363') || code.includes('2348') || code.includes('1081') || code.includes('6488')) return false;
          if (title.startsWith('Nghiệm thu & thu hồi') || title.startsWith('Nghiệm thu')) return false;
          if (img.includes('photo-1584017911766')) return false;
          return true;
        });
        USER_EQUIPMENT_ORDERS = parsed;
        localStorage.setItem('bbcare_equipment_orders_v4', JSON.stringify(USER_EQUIPMENT_ORDERS));
      }
    } else {
      USER_EQUIPMENT_ORDERS = [];
      localStorage.setItem('bbcare_equipment_orders_v4', JSON.stringify(USER_EQUIPMENT_ORDERS));
    }
  } catch(e) {}
}

/* =========================================================
   2. HÀM ĐIỀU HƯỚNG TRANG & CHUYỂN MỤC
========================================================= */
if (typeof $ === 'undefined') {
  window.$ = id => document.getElementById(id);
}
let currentStoreCategory = 'all';
let currentStoreKeyword = '';

function updateActiveNav(pageOrAnchor) {
  document.querySelectorAll('.nav-list .nav-link, .nav-list .nav-cart-btn').forEach(el => el.classList.remove('active'));
  const target = document.querySelector(`.nav-list [data-nav-page="${pageOrAnchor}"]`);
  if (target) {
    target.classList.add('active');
  }
}

function isCustomerProfileIncomplete() {
  if (typeof localStorage === 'undefined') return false;
  const isLogged = localStorage.getItem('bbcare_logged_in') === 'true' || localStorage.getItem('isLoggedIn') === 'true';
  const role = (localStorage.getItem('bbcare_user_role') || '').toLowerCase();
  const email = (localStorage.getItem('bbcare_user_email') || '').toLowerCase();
  if (!isLogged || role === 'nurse' || role === 'staff' || role === 'admin' || email.includes('@bbcare.vn')) {
    return false;
  }
  const phone = (localStorage.getItem('bbcare_user_phone') || localStorage.getItem('bbcare_client_phone') || '').trim();
  const addr = (localStorage.getItem('bbcare_user_addr') || localStorage.getItem('bbcare_client_addr') || '').trim();
  return (!phone || !addr);
}
window.isCustomerProfileIncomplete = isCustomerProfileIncomplete;

function navigateTo(pageId){
  if (pageId === 'cartPage' && typeof isCustomerProfileIncomplete === 'function' && isCustomerProfileIncomplete()) {
    if (typeof showToast === 'function') {
      showToast('⚠️ Quý khách vui lòng cập nhật đầy đủ Số điện thoại và Địa chỉ để nhận hàng thiết bị!', 'warning');
    }
    navigateTo('accountPage');
    return;
  }

  if (pageId === 'serviceDetailPage') {
    if (typeof checkAuthBeforeAction === 'function') {
      if (!checkAuthBeforeAction('Vui lòng đăng nhập tài khoản để đặt ca y tá điều dưỡng!')) return;
    }
  }
  if (pageId === 'profilePage') {
    if (typeof checkAuthBeforeAction === 'function') {
      if (!checkAuthBeforeAction('Vui lòng đăng nhập tài khoản để xem hồ sơ đặt ca!')) return;
    }
  }

  // Nếu đang ở bước hoàn tất đặt ca mà chuyển sang trang khác, tự động reset booking về ban đầu
  if(pageId !== 'serviceDetailPage' && typeof B !== 'undefined' && B.step === 5){
    resetBooking();
    renderStep();
  }

  updateActiveNav(pageId);

  document.querySelectorAll('.page-section').forEach(p => {
    p.classList.remove('page-active');
    p.style.display = '';
  });
  const target = $(pageId);
  if(target){
    target.classList.add('page-active');
    target.style.display = 'block';
    window.scrollTo({top:0, behavior:'smooth'});
  }
  if(pageId==='cartPage') renderCartPage();
  if(pageId==='storePage') renderStorePage(currentStoreCategory, currentStoreKeyword);
  if(pageId==='profilePage') renderProfilePage();
  if(pageId==='newsPage') renderNewsPage();
  if(pageId==='accountPage' && typeof renderAccountProfilePage === 'function') renderAccountProfilePage();
}

function scrollToEl(id){
  const el = $(id);
  if(el){ 
    const navHeight = 70;
    const elementPosition = el.getBoundingClientRect().top + window.pageYOffset;
    window.scrollTo({ top: elementPosition - navHeight, behavior: 'smooth' });
  }
}

function goHomeAnchor(id){
  navigateTo('homePage');
  if (id === 'about-story') updateActiveNav('about');
  else if (id === 'staff') updateActiveNav('staff');
  else if (id === 'contact') updateActiveNav('contact');
  setTimeout(()=> scrollToEl(id), 120);
}

function openModal(id){
  const m = $(id);
  if(!m) return;
  m.classList.add('open');
  m.style.setProperty('display', 'flex', 'important');
  document.body.style.overflow = 'hidden';
}
function closeModal(id){
  const m = $(id);
  if(!m) return;
  m.classList.remove('open');
  m.style.setProperty('display', 'none', 'important');
  document.body.style.overflow = '';
}

function openEmergencyModal(){
  openModal('emergencyModal');
}
function closeEmergencyModal(){
  closeModal('emergencyModal');
}
function handleEmergencySubmit(e){
  e.preventDefault();
  alert('🚨 YÊU CẦU ĐÃ ĐƯỢC TIẾP NHẬN!\nĐội điều phối xe cấp cứu BBCare đang liên hệ lại ngay lập tức trong 60 giây và xuất phát xe đến địa chỉ của bạn.');
  closeEmergencyModal();
}

function scrollToApplyForm(job){
  navigateTo('recruitmentPage');
  setTimeout(()=>{
    const s=$('applyJobSelect'); if(s) s.value=job;
    scrollToEl('applyFormBox');
  }, 100);
}

/* =========================================================
   4. GIỎ HÀNG SẢN PHẨM & CỬA HÀNG Y TẾ
========================================================= */
let currentHomeProductCategory = 'all';

function filterHomeProducts(cat, btn) {
  currentHomeProductCategory = cat;
  document.querySelectorAll('.home-ptab').forEach(b => b.classList.remove('active'));
  if (btn) btn.classList.add('active');
  renderProducts(cat);
}

function buyNow(title, price, img) {
  if (typeof checkAuthBeforeAction === 'function' && !checkAuthBeforeAction('Vui lòng đăng nhập tài khoản trước khi mua hoặc thuê thiết bị y tế!')) return;
  addToCart(title, price, img);
  navigateTo('cartPage');
}

function renderProducts(category = 'all'){
  const grid = $('productGrid');
  if(!grid || typeof PRODUCTS === 'undefined') return;

  let displayItems = [];
  if (category === 'all') {
    // 4 sản phẩm tiêu biểu đa dạng từ các nhóm: Máy thở/oxy, Giường y tế, Máy đo SpO2, TPCN khớp
    const featuredIds = ['p_oxy_machine', 'p_hospital_bed', 'p_spo2_monitor', 'p_tpcn1'];
    displayItems = featuredIds.map(id => PRODUCTS.find(p => p.id === id)).filter(Boolean);
    if (displayItems.length < 4) displayItems = PRODUCTS.slice(0, 4);
  } else {
    displayItems = PRODUCTS.filter(p => p.cat === category).slice(0, 4);
  }

  grid.innerHTML = displayItems.map(p => {
    const isDual = p.hasDualAction;
    const catIcon = p.cat === 'hohap' ? 'fa-lungs' : (p.cat === 'dichuyen' ? 'fa-bed-pulse' : (p.cat === 'tpcn' ? 'fa-pills' : 'fa-shield-heart'));
    const stock = (p.stockQuantity != null) ? p.stockQuantity : 10;
    const unitStr = p.cat === 'tpcn' ? 'hộp' : (p.cat === 'vattu' ? 'bộ' : 'chiếc');

    const ratingInfo = (typeof getProductRatingInfo === 'function') ? getProductRatingInfo(p.id || p.full || p.title) : { avgRating: 5.0, count: 12 };

    return `
      <div class="product-card" data-testid="product-card-${p.id}">
        <div class="product-img-box">
          <img src="${p.img}" alt="${escapeHtml(p.title)}" class="product-img" onerror="this.src='https://images.unsplash.com/photo-1516549655169-df83a0774514?auto=format&fit=crop&q=80&w=600'">
          <span class="product-tag"><i class="fa-solid ${catIcon}"></i> ${escapeHtml(p.tag)}</span>
        </div>
        <h4 class="product-title" data-testid="product-title-${p.id}" title="${escapeHtml(p.full || p.title)}">${escapeHtml(p.full || p.title)}</h4>
        
        <!-- ĐÁNH GIÁ SAO ĐỒNG BỘ -->
        <div style="display:inline-flex;align-items:center;gap:4px;font-size:11.5px;font-weight:750;color:#854d0e;background:#fef9c3;padding:2px 8px;border-radius:6px;border:1px solid #fde047;margin:3px 0 6px;">
          <i class="fa-solid fa-star" style="color:#eab308;font-size:11px;"></i>
          <span>${ratingInfo.avgRating.toFixed(1)}</span>
          <span style="color:#a16207;font-size:11px;font-weight:600;">(${ratingInfo.count} đánh giá)</span>
        </div>

        <p class="product-desc">${escapeHtml(p.desc || '')}</p>

        <!-- HIỂN THỊ TỔNG KHO THỜI GIAN THỰC ĐỒNG BỘ SQL SERVER -->
        <div class="product-stock-tag" data-testid="product-stock-${p.id}" style="margin: 5px 0 6px; font-size: 11.5px; font-weight: 750; color: ${stock > 0 ? '#0284c7' : '#ef4444'}; display: inline-flex; align-items: center; gap: 4px; background: ${stock > 0 ? '#f0f9ff' : '#fef2f2'}; padding: 2px 8px; border-radius: 6px; border: 1px solid ${stock > 0 ? '#bae6fd' : '#fecaca'};">
          <i class="fa-solid ${stock > 0 ? 'fa-boxes-stacked' : 'fa-circle-xmark'}"></i>
          Trong kho: <strong>${stock > 0 ? (stock + ' sản phẩm') : 'Hết hàng'}</strong>
        </div>
        
        <div class="product-price-box">
          ${isDual ? `
            <div class="price-row-item rent">
              <span class="p-lbl"><i class="fa-regular fa-clock"></i> Thuê:</span>
              <span class="p-val">${escapeHtml(p.rentText)}</span>
            </div>
            <div class="price-row-item deposit" style="display:flex;justify-content:space-between;align-items:center;background:#f0f9ff;border:1px dashed #bae6fd;padding:2px 7px;border-radius:4px;margin:2px 0;font-size:11px;">
              <span class="p-lbl" style="color:#0369a1;font-weight:700;"><i class="fa-solid fa-shield-halved" style="color:#0284c7;"></i> Cọc:</span>
              <span class="p-val" style="color:#0284c7;font-weight:800;">${(p.depositPrice || (p.rentPrice * 10) || 2000000).toLocaleString('vi-VN')}đ <span style="font-size:9.5px;color:#059669;font-weight:600;">(Hoàn 100%)</span></span>
            </div>
            <div class="price-row-item buy">
              <span class="p-lbl"><i class="fa-solid fa-bag-shopping"></i> Mua:</span>
              <span class="p-val">${escapeHtml(p.buyText)}</span>
            </div>
          ` : `
            <div class="price-single-tag">
              <span class="p-lbl"><i class="fa-solid fa-tag"></i> Đơn giá:</span>
              <span class="p-val">${escapeHtml(p.buyText || p.priceText || (fmt(p.buyPrice || p.price) + ' VNĐ'))}</span>
            </div>
          `}
        </div>

        <div class="product-actions-duo">
          ${isDual ? `
            <button type="button" class="btn-card-rent" data-testid="btn-rent-${p.id}" ${stock <= 0 ? 'disabled style="opacity:0.5;cursor:not-allowed;"' : ''} onclick="addEquipmentToCart('${p.id}', 'rent')">
              <i class="fa-solid fa-calendar-days"></i> ${stock > 0 ? 'Thuê Máy' : 'Hết Hàng'}
            </button>
            <button type="button" class="btn-card-buy" data-testid="btn-buy-${p.id}" ${stock <= 0 ? 'disabled style="opacity:0.5;cursor:not-allowed;"' : ''} onclick="addEquipmentToCart('${p.id}', 'buy')">
              <i class="fa-solid fa-cart-plus"></i> ${stock > 0 ? 'Mua Mới' : 'Hết Hàng'}
            </button>
          ` : `
            <button type="button" class="btn-card-rent" data-testid="btn-add-cart-${p.id}" ${stock <= 0 ? 'disabled style="opacity:0.5;cursor:not-allowed;"' : ''} onclick="addToCart('${p.title}', ${p.buyPrice || p.price}, '${p.img}')" style="background:#f1f5f9;color:#334155;border-color:#cbd5e1">
              <i class="fa-solid fa-cart-plus"></i> ${stock > 0 ? 'Thêm Giỏ' : 'Hết Hàng'}
            </button>
            <button type="button" class="btn-card-buy" data-testid="btn-buy-now-${p.id}" ${stock <= 0 ? 'disabled style="opacity:0.5;cursor:not-allowed;"' : ''} onclick="buyNow('${p.title}', ${p.buyPrice || p.price}, '${p.img}')">
              <i class="fa-solid fa-bolt"></i> ${stock > 0 ? 'Mua Ngay' : 'Hết Hàng'}
            </button>
          `}
        </div>
      </div>
    `;
  }).join('');
}

function renderStorePage(category = 'all', keyword = '') {
  currentStoreCategory = category;
  currentStoreKeyword = keyword.toLowerCase().trim();
  const grid = $('storeProductGrid');
  if(!grid) return;

  let filtered = PRODUCTS;
  if(category !== 'all'){
    filtered = filtered.filter(p => p.cat === category);
  }
  if(currentStoreKeyword){
    filtered = filtered.filter(p => 
      p.title.toLowerCase().includes(currentStoreKeyword) || 
      p.full.toLowerCase().includes(currentStoreKeyword) ||
      p.tag.toLowerCase().includes(currentStoreKeyword) ||
      (p.desc && p.desc.toLowerCase().includes(currentStoreKeyword))
    );
  }

  if(filtered.length === 0){
    grid.innerHTML = `
      <div data-testid="store-empty-msg" style="grid-column:1/-1;text-align:center;padding:50px 20px;background:#f8fafc;border-radius:14px;border:1px dashed #cbd5e1">
        <i class="fa-solid fa-box-open" style="font-size:38px;color:#94a3b8;margin-bottom:12px"></i>
        <h4 data-testid="store-empty-title" style="font-size:16px;font-weight:800;color:#334155">Không tìm thấy thiết bị y tế phù hợp</h4>
        <p style="font-size:13px;color:#64748b;margin-top:4px">Vui lòng thử lại với từ khóa khác hoặc chọn xem Tất cả thiết bị.</p>
        <button type="button" class="btn-pill" data-testid="store-reset-btn" style="margin-top:12px;background:var(--primary-blue);color:#fff" onclick="filterStore('all', document.querySelector('.store-tab-btn[data-cat=\\'all\\']'))">Xem tất cả thiết bị</button>
      </div>`;
    return;
  }

  grid.innerHTML = filtered.map(p => {
    const stock = (p.stockQuantity != null) ? p.stockQuantity : 10;
    const unitStr = p.cat === 'tpcn' ? 'hộp' : (p.cat === 'vattu' ? 'bộ' : 'chiếc');
    const ratingInfo = (typeof getProductRatingInfo === 'function') ? getProductRatingInfo(p.id || p.full || p.title) : { avgRating: 5.0, count: 12 };

    if (p.hasDualAction) {
      return `
        <div class="product-card store-card-item" data-testid="store-card-${p.id}" onclick="openProductDetailPage('${p.id}')" style="cursor:pointer;" title="Bấm để xem chi tiết thông số thiết bị ${escapeHtml(p.full || p.title)}">
          <div class="product-img-box">
            <img src="${p.img}" alt="${escapeHtml(p.title)}" class="product-img" onerror="this.src='https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?auto=format&fit=crop&q=80&w=400'">
            <span class="store-device-cat-badge" data-testid="store-cat-badge-${p.id}"><i class="fa-solid fa-shield-heart"></i> ${escapeHtml(p.tag)}</span>
          </div>
          <h4 class="store-device-title" data-testid="store-title-${p.id}">${escapeHtml(p.full)}</h4>

          <!-- ĐÁNH GIÁ SAO ĐỒNG BỘ -->
          <div style="display:inline-flex;align-items:center;gap:4px;font-size:11.5px;font-weight:750;color:#854d0e;background:#fef9c3;padding:2px 8px;border-radius:6px;border:1px solid #fde047;margin:2px 0 6px;">
            <i class="fa-solid fa-star" style="color:#eab308;font-size:11px;"></i>
            <span>${ratingInfo.avgRating.toFixed(1)}</span>
            <span style="color:#a16207;font-size:11px;font-weight:600;">(${ratingInfo.count} đánh giá)</span>
          </div>

          <p class="store-device-desc">${escapeHtml(p.desc || '')}</p>

          <!-- HIỂN THỊ TỔNG KHO THỜI GIAN THỰC -->
          <div class="store-stock-info" data-testid="store-stock-${p.id}" style="font-size:12px; font-weight:750; color:${stock > 0 ? '#0284c7' : '#ef4444'}; margin:4px 0 8px; display:flex; align-items:center; justify-content:space-between; background:${stock > 0 ? '#f0f9ff' : '#fef2f2'}; padding:4px 10px; border-radius:6px; border:1px solid ${stock > 0 ? '#bae6fd' : '#fecaca'};">
            <span style="display:inline-flex;align-items:center;gap:5px;"><i class="fa-solid fa-warehouse"></i> Trong kho:</span>
            <strong>${stock > 0 ? (stock + ' sản phẩm') : 'Tạm hết hàng'}</strong>
          </div>

          <div class="shop-prices-duo">
            <div class="price-duo-row rent">
              <span class="price-label"><i class="fa-regular fa-clock"></i> Giá thuê:</span>
              <span class="price-val" data-testid="store-rent-price-${p.id}">${escapeHtml(p.rentText)}</span>
            </div>
            <div class="price-duo-row deposit" style="display:flex;justify-content:space-between;align-items:center;background:#f0f9ff;border:1px dashed #bae6fd;padding:2px 8px;border-radius:5px;margin:3px 0;font-size:11.5px;">
              <span class="price-label" style="color:#0369a1;font-weight:700;"><i class="fa-solid fa-shield-halved" style="color:#0284c7;"></i> Tiền cọc:</span>
              <span class="price-val" style="color:#0284c7;font-weight:800;">${(p.depositPrice || (p.rentPrice * 10) || 2000000).toLocaleString('vi-VN')} VNĐ <span style="font-size:10px;font-weight:600;color:#059669;">(Hoàn 100%)</span></span>
            </div>
            <div class="price-duo-row buy">
              <span class="price-label"><i class="fa-solid fa-bag-shopping"></i> Giá mua:</span>
              <span class="price-val" data-testid="store-buy-price-${p.id}">${escapeHtml(p.buyText)}</span>
            </div>
          </div>
          <div class="store-dual-action-btns">
            <button type="button" class="btn-shop-rent" data-testid="store-btn-rent-${p.id}" ${stock <= 0 ? 'disabled style="opacity:0.5;cursor:not-allowed;"' : ''} onclick="event.stopPropagation(); addEquipmentToCart('${p.id}', 'rent')">
              <i class="fa-solid fa-calendar-days"></i> ${stock > 0 ? 'Thuê Thiết Bị' : 'Hết Hàng'}
            </button>
            <button type="button" class="btn-shop-buy" data-testid="store-btn-buy-${p.id}" ${stock <= 0 ? 'disabled style="opacity:0.5;cursor:not-allowed;"' : ''} onclick="event.stopPropagation(); addEquipmentToCart('${p.id}', 'buy')">
              <i class="fa-solid fa-cart-plus"></i> ${stock > 0 ? 'Mua Mới' : 'Hết Hàng'}
            </button>
          </div>
        </div>
      `;
    } else {
      return `
        <div class="product-card store-card-item" data-testid="store-card-${p.id}" onclick="openProductDetailPage('${p.id}')" style="cursor:pointer;" title="Bấm để xem chi tiết thông số ${escapeHtml(p.full || p.title)}">
          <div class="product-img-box">
            <img src="${p.img}" alt="${escapeHtml(p.title)}" class="product-img" onerror="this.src='https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?auto=format&fit=crop&q=80&w=400'">
            <span class="store-device-cat-badge" data-testid="store-cat-badge-${p.id}">${escapeHtml(p.tag)}</span>
          </div>
          <h4 class="store-device-title" data-testid="store-title-${p.id}">${escapeHtml(p.full)}</h4>

          <!-- ĐÁNH GIÁ SAO ĐỒNG BỘ -->
          <div style="display:inline-flex;align-items:center;gap:4px;font-size:11.5px;font-weight:750;color:#854d0e;background:#fef9c3;padding:2px 8px;border-radius:6px;border:1px solid #fde047;margin:2px 0 6px;">
            <i class="fa-solid fa-star" style="color:#eab308;font-size:11px;"></i>
            <span>${ratingInfo.avgRating.toFixed(1)}</span>
            <span style="color:#a16207;font-size:11px;font-weight:600;">(${ratingInfo.count} đánh giá)</span>
          </div>

          <p class="store-device-desc">${escapeHtml(p.desc || '')}</p>

          <!-- HIỂN THỊ TỔNG KHO THỜI GIAN THỰC -->
          <div class="store-stock-info" data-testid="store-stock-${p.id}" style="font-size:12px; font-weight:750; color:${stock > 0 ? '#0284c7' : '#ef4444'}; margin:4px 0 8px; display:flex; align-items:center; justify-content:space-between; background:${stock > 0 ? '#f0f9ff' : '#fef2f2'}; padding:4px 10px; border-radius:6px; border:1px solid ${stock > 0 ? '#bae6fd' : '#fecaca'};">
            <span style="display:inline-flex;align-items:center;gap:5px;"><i class="fa-solid fa-warehouse"></i> Trong kho:</span>
            <strong>${stock > 0 ? (stock + ' sản phẩm') : 'Tạm hết hàng'}</strong>
          </div>

          <div class="shop-prices-duo">
            <div class="price-duo-row buy">
              <span class="price-label"><i class="fa-solid fa-bag-shopping"></i> Đơn giá mua:</span>
              <span class="price-val" data-testid="store-buy-price-${p.id}">${escapeHtml(p.buyText)}</span>
            </div>
          </div>
          <div class="store-dual-action-btns" style="grid-template-columns:1fr">
            <button type="button" class="btn-shop-buy" data-testid="store-btn-buy-${p.id}" ${stock <= 0 ? 'disabled style="opacity:0.5;cursor:not-allowed;"' : ''} onclick="event.stopPropagation(); addEquipmentToCart('${p.id}', 'buy')">
              <i class="fa-solid fa-cart-plus"></i> ${stock > 0 ? 'Mua Ngay' : 'Hết Hàng'}
            </button>
          </div>
        </div>
      `;
    }
  }).join('');

  renderUserEquipmentList();
}

function filterStore(cat, el) {
  document.querySelectorAll('.store-tab-btn').forEach(b => b.classList.remove('active'));
  if(el) el.classList.add('active');
  renderStorePage(cat, currentStoreKeyword);
}

function onStoreSearch(e) {
  const kw = e.target.value;
  renderStorePage(currentStoreCategory, kw);
}

function addEquipmentToCart(productId, actionType, customQty = 1) {
  if (typeof checkAuthBeforeAction === 'function' && !checkAuthBeforeAction('Vui lòng đăng nhập tài khoản trước khi mua hoặc thuê thiết bị y tế!')) return;
  const p = PRODUCTS.find(x => x.id === productId);
  if (!p) return;

  const stock = (p.stockQuantity != null) ? p.stockQuantity : 10;
  if (stock <= 0) {
    alert('Vượt quá số lượng tồn kho! Sản phẩm này hiện đã hết hàng.');
    if (typeof showToast === 'function') {
      showToast('⚠️ Vượt quá số lượng tồn kho! Sản phẩm hiện đã hết hàng.', 'warning');
    }
    return;
  }

  const isRent = (actionType === 'rent');
  const price = isRent ? p.rentPrice : p.buyPrice;
  const title = isRent ? `${p.title} (Thuê thiết bị)` : `${p.title} (Mua mới)`;
  const typeTag = isRent ? 'rent' : 'buy';

  const depositAmt = isRent ? (p.depositPrice || (p.rentPrice ? p.rentPrice * 10 : 2000000)) : 0;
  const ex = cart.find(x => x.productId === productId && x.type === typeTag);
  const currentInCart = ex ? ex.qty : 0;
  const addQty = Math.max(1, parseInt(customQty) || 1);

  // KIỂM TRA TỒN KHO: Nếu số lượng tăng vượt quá tồn kho thì báo lỗi ngay
  if (currentInCart + addQty > stock) {
    alert(`Vượt quá số lượng tồn kho! (Trong kho chỉ còn: ${stock} sản phẩm)`);
    if (typeof showToast === 'function') {
      showToast(`⚠️ Vượt quá số lượng tồn kho! (Còn lại: ${stock} sản phẩm)`, 'warning');
    }
    return;
  }

  if (ex) {
    ex.qty += addQty;
  } else {
    cart.push({
      id: Date.now(),
      productId: p.id,
      title: title,
      price: price,
      deposit: depositAmt,
      qty: addQty,
      img: p.img,
      type: typeTag,
      typeLabel: isRent ? 'Thuê Thiết Bị' : 'Mua Mới'
    });
  }

  updateSummary();
  showToast(`Đã thêm ${addQty > 1 ? addQty + ' ' : ''}[${isRent ? 'Thuê' : 'Mua'}] ${p.title} vào giỏ hàng!`);
}

/* =========================================================
   TRANG CHI TIẾT SẢN PHẨM RIÊNG BIỆT (PRODUCT DETAIL PAGE)
   ========================================================= */
let currentDetailProductId = null;

function openProductDetailPage(productId) {
  if (!productId) return;
  const p = (typeof PRODUCTS !== 'undefined' && Array.isArray(PRODUCTS)) ? PRODUCTS.find(x => x.id === productId) : null;
  if (!p) {
    if (typeof showToast === 'function') showToast('Không tìm thấy thông tin sản phẩm!', 'warning');
    return;
  }
  currentDetailProductId = productId;
  renderProductDetailPage(productId);
  navigateTo('productDetailPage');
  const target = document.getElementById('productDetailPage');
  if (target) {
    target.classList.add('page-active');
    target.style.display = 'block';
  }
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
window.openProductDetailPage = openProductDetailPage;

function changeProductDetailQty(delta) {
  const input = document.getElementById('detailProdQtyInput');
  if (!input) return;
  let val = parseInt(input.value) || 1;
  val = Math.max(1, val + delta);

  const p = (typeof PRODUCTS !== 'undefined' && Array.isArray(PRODUCTS)) ? PRODUCTS.find(x => x.id === currentDetailProductId) : null;
  const maxStock = (p && p.stockQuantity != null) ? p.stockQuantity : 999;
  if (val > maxStock) {
    val = maxStock;
    if (typeof showToast === 'function') showToast(`Chỉ còn ${maxStock} sản phẩm trong kho!`, 'warning');
  }
  input.value = val;
}
window.changeProductDetailQty = changeProductDetailQty;

function addEquipmentDetailToCart(actionType) {
  if (!currentDetailProductId) return;
  const qtyInput = document.getElementById('detailProdQtyInput');
  const qty = qtyInput ? (parseInt(qtyInput.value) || 1) : 1;
  addEquipmentToCart(currentDetailProductId, actionType, qty);
}
window.addEquipmentDetailToCart = addEquipmentDetailToCart;

function getProductSpecs(p) {
  if (!p) return { brand: 'BBCare', origin: 'Chính hãng', warranty: '12 tháng', standard: 'Chuẩn Bộ Y Tế', rows: [] };
  const id = p.id || '';
  const specsMap = {
    'p_gac': {
      brand: 'Vĩnh Phúc & Bảo Thạch Pharma',
      origin: 'Việt Nam 🇻🇳',
      warranty: '36 tháng (In trên bao bì)',
      standard: 'Chuẩn Dược Điển VN V & Tiệt trùng khí EO',
      rows: [
        { label: 'Thương hiệu', value: 'Vĩnh Phúc & Bảo Thạch Pharma' },
        { label: 'Xuất xứ sản xuất', value: 'Việt Nam (Bộ Y Tế cấp phép lưu hành)' },
        { label: 'Thành phần dung dịch', value: 'Natri Clorid 0.9% vô trùng 500ml (3 chai tiệt trùng)' },
        { label: 'Gạc tiệt trùng y tế', value: 'Gạc y tế Bảo Thạch 8x10cm (5 gói x 10 miếng, 100% cotton)' },
        { label: 'Băng dán y tế', value: 'Băng cuộn lụa Urgopore 1.25cm x 5m thông thoáng da' },
        { label: 'Quy cách tiệt trùng', value: 'Tiệt trùng từng túi gạc riêng biệt bằng khí EO y tế' },
        { label: 'Số đăng ký lưu hành', value: 'Số 21000123/PCBA-VP do Sở Y Tế cấp' },
        { label: 'Hạn sử dụng', value: '36 tháng kể từ ngày sản xuất in trên nhãn' }
      ]
    },
    'p_cpap_bipap': {
      brand: 'Khí Y Tế Đà Nẵng / BTIC',
      origin: 'Việt Nam (Vỏ chuẩn ISO 9809) 🇻🇳',
      warranty: 'Kiểm định an toàn định kỳ / 1 đổi 1 tận nơi',
      standard: 'Oxy y tế tinh khiết 99.5% Dược Điển VN',
      rows: [
        { label: 'Thương hiệu', value: 'Khí Y Tế Đà Nẵng (Đạt chuẩn y khoa)' },
        { label: 'Xuất xứ vỏ bình', value: 'Hợp kim thép đúc tiêu chuẩn quốc tế ISO 9809' },
        { label: 'Dung tích chứa', value: '40 Lít (chứa tương đương ~6.000 Lít khí oxy nén)' },
        { label: 'Độ tinh khiết khí', value: 'Oxy y tế nén đạt 99.5% tinh khiết vô khuẩn' },
        { label: 'Áp suất làm việc', value: '150 Bar (2.200 PSI) | Áp suất thử thủy lực: 250 Bar' },
        { label: 'Bộ phụ kiện kèm theo', value: 'Đồng hồ lưu lượng Tanaka, van giảm áp, bình làm ẩm & mặt nạ thở' },
        { label: 'Kiểm định an toàn', value: 'Tem kiểm định của Trung tâm Kiểm định Kỹ thuật An toàn còn hiệu lực' },
        { label: 'Dịch vụ cấp tốc', value: 'Giao hỏa tốc 15 - 30 phút tận giường bệnh nhân tại Đà Nẵng' }
      ]
    },
    'p_out_of_stock': {
      brand: 'Omron Healthcare',
      origin: 'Nhật Bản (Made in Japan) 🇯🇵',
      warranty: '24 tháng chính hãng Omron',
      standard: 'ISO 13485 & CE 0197 tiêu chuẩn Châu Âu',
      rows: [
        { label: 'Thương hiệu', value: 'Omron Healthcare Co., Ltd (Kyoto, Nhật Bản)' },
        { label: 'Xuất xứ', value: 'Nhật Bản (Chính hãng Omron đầy đủ CO/CQ)' },
        { label: 'Model máy', value: 'Omron Gentle Temp MC-720' },
        { label: 'Công nghệ đo', value: 'Cảm biến hồng ngoại không chạm trán (khoảng cách 1 - 3cm)' },
        { label: 'Thời gian đo', value: '1 giây tức thì (Độ chính xác cao ±0.2°C)' },
        { label: 'Chế độ 3 trong 1', value: 'Đo thân nhiệt trán, đo nhiệt độ phòng, đo bề mặt sữa/nước tắm' },
        { label: 'Bộ nhớ lưu trữ', value: 'Tự động lưu 25 kết quả đo gần nhất' },
        { label: 'Màn hình hiển thị', value: 'Màn hình LCD có đèn nền chiếu sáng ban đêm' }
      ]
    },
    'p_spo2_monitor': {
      brand: 'Contec Medical Systems',
      origin: 'Công nghệ CHLB Đức 🇩🇪',
      warranty: '12 tháng chính hãng',
      standard: 'Chứng nhận FDA Hoa Kỳ & CE Châu Âu',
      rows: [
        { label: 'Thương hiệu', value: 'Contec Medical Systems' },
        { label: 'Xuất xứ', value: 'Công nghệ CHLB Đức / Lắp ráp Contec' },
        { label: 'Model máy', value: 'uPM50 Handheld Patient Vital Signs Monitor' },
        { label: 'Dải đo SpO2', value: '0% - 100% (Độ chính xác cao ±2% trong vùng 70% - 100%)' },
        { label: 'Dải đo nhịp tim (PR)', value: '30 - 250 bpm (Độ chính xác ±2 bpm)' },
        { label: 'Màn hình hiển thị', value: 'Màu TFT 3.5 inch có đồ thị sóng Plethysmogram thời gian thực' },
        { label: 'Cảnh báo lâm sàng', value: 'Báo động âm thanh & đèn chớp đỏ khi SpO2 < 90% hoặc mạch nguy hiểm' },
        { label: 'Nguồn & Pin', value: 'Pin Lithium sạc lại, thời lượng hoạt động liên tục 20 giờ' }
      ]
    },
    'p_suction_machine': {
      brand: 'Yuwell Medical',
      origin: 'Tập đoàn Yuwell chính hãng 🇨🇳',
      warranty: '24 tháng chính hãng',
      standard: 'ISO 13485 & CE Châu Âu',
      rows: [
        { label: 'Thương hiệu', value: 'Yuwell Medical Corporation' },
        { label: 'Xuất xứ', value: 'Chính hãng Yuwell (Thương hiệu y tế hàng đầu Châu Á)' },
        { label: 'Model máy', value: 'Yuwell 7E-A Chuyên Dụng Hút Đờm Nhớ Họng' },
        { label: 'Áp lực hút cực đại', value: '≥ 0.075 MPa (điều chỉnh êm ái từ 0.02 MPa)' },
        { label: 'Lưu lượng hút khí', value: '≥ 18 Lít/phút (làm sạch sâu dịch đường hô hấp)' },
        { label: 'Bình chứa dịch', value: '1.000ml nhựa Polycarbonate chịu nhiệt, có van phao chống tràn' },
        { label: 'Động cơ bơm', value: 'Bơm Piston không dầu (Oil-free), vận hành êm và sạch môi trường' },
        { label: 'Độ ồn hoạt động', value: 'Dưới 65 dB(A) - an toàn không gây giật mình cho người bệnh' }
      ]
    },
    'p_syringe_pump': {
      brand: 'Terumo Corporation',
      origin: 'Nhật Bản (Made in Japan) 🇯🇵',
      warranty: '24 tháng chính hãng',
      standard: 'Tiêu chuẩn hồi sức tích cực ICU Nhật Bản',
      rows: [
        { label: 'Thương hiệu', value: 'Terumo Corporation Japan' },
        { label: 'Xuất xứ', value: 'Nhật Bản (Dòng bơm tiêm điện cao cấp phòng mổ/ICU)' },
        { label: 'Model máy', value: 'Terumo TE-SS700 Smart Infusion' },
        { label: 'Tốc độ truyền thuốc', value: '0.1 - 1.200 ml/h (bước chỉnh siêu nhuyễn 0.1 ml/h)' },
        { label: 'Tương thích xi lanh', value: '10ml, 20ml, 30ml, 50ml/60ml của tất cả các hãng y tế' },
        { label: 'Độ chính xác thể tích', value: '±1% cơ học, ±3% tổng thể' },
        { label: 'Hệ thống an toàn', value: 'Cảm biến bọt khí siêu âm, tắc nghẽn áp lực, lỏng xi lanh' },
        { label: 'Pin dự phòng', value: 'Pin sạc trong máy hoạt động liên tục 12 giờ khi mất điện' }
      ]
    },
    'p_tpcn1': {
      brand: 'Blackmores',
      origin: 'Úc (Australia) 🇦🇺',
      warranty: 'Hạn sử dụng 3 năm (Có tem chống giả & tem phụ)',
      standard: 'Chuẩn TGA nghiêm ngặt Bộ Y Tế Úc',
      rows: [
        { label: 'Thương hiệu', value: 'Blackmores Australia (Số 1 về chăm sóc sức khỏe tại Úc)' },
        { label: 'Xuất xứ', value: 'Úc (Australia) - Nhập khẩu chính ngạch có tem phụ' },
        { label: 'Quy cách đóng gói', value: 'Hộp 180 viên nén (Uống trong 6 tháng)' },
        { label: 'Hàm lượng hoạt chất', value: 'Glucosamine Sulfate 1500mg dạng One-A-Day' },
        { label: 'Chỉ định lâm sàng', value: 'Giảm khô cứng khớp, tái tạo sụn khớp thoái hóa cho người già' },
        { label: 'Cách dùng khuyến cáo', value: 'Uống 1 viên mỗi ngày sau bữa ăn chính' }
      ]
    },
    'p_tpcn3': {
      brand: 'Dược Phẩm TTF Pharma',
      origin: 'Việt Nam (Chuẩn GMP-WHO) 🇻🇳',
      warranty: '36 tháng kể từ ngày sản xuất',
      standard: 'Chứng nhận Cục An Toàn Thực Phẩm - Bộ Y Tế',
      rows: [
        { label: 'Thương hiệu', value: 'Dược Phẩm TTF Pharma' },
        { label: 'Xuất xứ', value: 'Việt Nam (Nhà máy đạt chuẩn thực hành tốt sản xuất thuốc GMP-WHO)' },
        { label: 'Quy cách đóng gói', value: 'Hộp 10 vỉ x 10 viên nang mềm (100 viên)' },
        { label: 'Thành phần nổi bật', value: 'Cao Bạch Quả (Ginkgo Biloba) 120mg, Nattokinase 300FU, Magie B6' },
        { label: 'Công dụng chính', value: 'Tăng lưu lượng máu lên não, phòng ngừa tai biến, giảm hoa mắt đau đầu' },
        { label: 'Liều dùng khuyên nghị', value: '1 viên x 2 lần/ngày sau khi ăn sáng và chiều' }
      ]
    },
    'p_ventilator': {
      brand: 'ResMed / BMC Healthcare',
      origin: 'Úc / CHLB Đức 🇦🇺',
      warranty: '24 tháng / Kỹ thuật viên bảo trì định kỳ',
      standard: 'Chuẩn thông khí nhân tạo ICU Quốc Tế',
      rows: [
        { label: 'Thương hiệu', value: 'ResMed / BMC Healthcare' },
        { label: 'Xuất xứ', value: 'Úc / CHLB Đức' },
        { label: 'Chế độ thông khí', value: 'Thở xâm nhập (canun mở khí quản) & Không xâm nhập (Mask thở)' },
        { label: 'Các mode thở chính', value: 'CPAP, S, S/T, T, PC (Kiểm soát áp lực), AVAPS (Mục tiêu thể tích)' },
        { label: 'Dải áp lực hỗ trợ', value: 'IPAP: 4 - 30 cmH2O | EPAP: 4 - 25 cmH2O' },
        { label: 'Màn hình quan sát', value: 'Màu LCD cảm ứng 7 inch hiển thị áp lực, Vt và rò rỉ rãnh Mask' },
        { label: 'Pin dự phòng an toàn', value: 'Lithium tích hợp bảo đảm 6 giờ vận hành liên tục khi mất điện' },
        { label: 'Dịch vụ đi kèm', value: 'Bác sĩ & Điều dưỡng trưởng BBCare cài đặt thông số và túc trực 24/7' }
      ]
    },
    'p_wheelchair': {
      brand: 'Lucass Medical',
      origin: 'Hoa Kỳ / Công nghệ Đài Loan 🇺🇸',
      warranty: '12 tháng khung sườn',
      standard: 'Tiêu chuẩn phục hồi chức năng vận động y khoa',
      rows: [
        { label: 'Thương hiệu', value: 'Lucass Medical' },
        { label: 'Xuất xứ', value: 'Hoa Kỳ / Lắp ráp quốc tế' },
        { label: 'Model', value: 'Lucass X-9 Đa Năng Có Phanh Hãm' },
        { label: 'Chất liệu khung', value: 'Thép carbon mạ crom sáng bóng, chịu lực tĩnh 120 kg' },
        { label: 'Bánh xe', value: 'Bánh đặc Polyurethane không cần bơm hơi, không lo thủng săm' },
        { label: 'Hệ thống an toàn', value: 'Phanh tay cho người đẩy + Cần gạt hãm bánh cho người ngồi' },
        { label: 'Khả năng gập', value: 'Gập phẳng chỉ trong 3 giây, trọng lượng 16kg bỏ vừa cốp ô tô' }
      ]
    },
    'p_oxy_machine': {
      brand: 'Yuwell Medical',
      origin: 'Công nghệ CHLB Đức 🇩🇪',
      warranty: '24 tháng chính hãng',
      standard: 'ISO 13485 & CE Châu Âu',
      rows: [
        { label: 'Thương hiệu', value: 'Yuwell Medical' },
        { label: 'Xuất xứ', value: 'Công nghệ CHLB Đức / Lắp ráp chính hãng' },
        { label: 'Model máy', value: 'Máy Tạo Oxy Y Tế 5L/10L Liên Tục 24/7' },
        { label: 'Lưu lượng oxy tạo ra', value: '1.0 - 5.0 Lít/phút (chuẩn 93% ± 3% oxy y tế tinh khiết)' },
        { label: 'Cột lọc phân tử', value: 'Zeolite Lithium Pháp tự động tách lọc oxy từ không khí liên tục' },
        { label: 'Độ ồn hoạt động', value: 'Dưới 43dB - siêu êm ái cho phòng ngủ bệnh nhân' },
        { label: 'Hệ thống báo động', value: 'Cảnh báo mất nguồn điện, áp suất bất thường và nồng độ oxy thấp' },
        { label: 'Dịch vụ BBCare', value: 'Lắp đặt tận giường, tặng kèm bộ dây thở Cannula mới 100%' }
      ]
    },
    'p_hospital_bed': {
      brand: 'Nikita / Lucass Medical',
      origin: 'Công nghệ Nhật Bản 🇯🇵',
      warranty: '36 tháng chính hãng',
      standard: 'Tiêu chuẩn giường bệnh viện Quốc Tế',
      rows: [
        { label: 'Thương hiệu', value: 'Nikita / Lucass Medical' },
        { label: 'Xuất xứ', value: 'Công nghệ Nhật Bản' },
        { label: 'Chức năng vận hành', value: 'Nâng tựa lưng 0-85°, nâng hạ chân, bô vệ sinh tại giường' },
        { label: 'Tải trọng an toàn', value: '250 kg (Khung thép hộp dập lỗ sơn tĩnh điện kháng khuẩn)' },
        { label: 'Đệm nằm chuyên dụng', value: 'Đệm 2 lớp xơ dừa bọc PU chống thấm, chống loét lún' },
        { label: 'Lan can bảo vệ', value: 'Thanh chắn hợp kim nhôm gập mở linh hoạt chống té ngã' },
        { label: 'Phụ kiện tặng kèm', value: 'Bàn ăn di động gác giường, cây truyền dịch inox 4 móc' }
      ]
    },
    'p_anti_bedsore_mat': {
      brand: 'Lucass Medical',
      origin: 'Công nghệ Hoa Kỳ 🇺🇸',
      warranty: '12 tháng máy bơm đảo khí',
      standard: 'Chứng nhận chống loét tì đè FDA Hoa Kỳ',
      rows: [
        { label: 'Thương hiệu', value: 'Lucass Medical' },
        { label: 'Xuất xứ', value: 'Công nghệ Hoa Kỳ' },
        { label: 'Cấu tạo múi khí', value: '130 múi khí dạng bóng quả trám đảo phồng xẹp luân phiên chu kỳ 10-12p' },
        { label: 'Chất liệu nệm', value: 'PVC y tế dẻo dai chuẩn EN-71 không mùi, dễ lau chùi sát khuẩn' },
        { label: 'Máy bơm đảo khí', value: 'Công suất 7W siêu tiết kiệm điện, vận hành êm ái 24/24' },
        { label: 'Hiệu quả lâm sàng', value: 'Phân tán đều áp lực tì đè, phòng chống loét hoại tử da vùng mông và lưng' }
      ]
    },
    'p_bang': {
      brand: 'Laboratoires Urgo',
      origin: 'Pháp / Thái Lan 🇫🇷',
      warranty: 'Hạn dùng 5 năm (In trên bao bì)',
      standard: 'Chuẩn vô trùng y khoa Châu Âu',
      rows: [
        { label: 'Thương hiệu', value: 'Laboratoires Urgo (Tập đoàn Urgo Pháp)' },
        { label: 'Xuất xứ', value: 'Pháp / Thái Lan' },
        { label: 'Quy cách đóng gói', value: 'Hộp 50 miếng băng dán tiệt trùng riêng biệt từng miếng' },
        { label: 'Tính năng nổi bật', value: 'Màng film PU chống thấm nước 100%, bảo vệ an toàn khi tắm rửa' },
        { label: 'Gạc thấm hút', value: 'Gạc có lớp lưới chống dính vào miệng vết thương, không đau khi thay' },
        { label: 'Độ co giãn', value: 'Co giãn đa chiều theo cử động khớp ngón tay và vùng da uốn cong' }
      ]
    }
  };

  if (specsMap[id]) return specsMap[id];

  // Fallback thông minh cho các sản phẩm khác
  const isVattu = (p.cat === 'vattu');
  const isTpcn = (p.cat === 'tpcn');
  const isHohap = (p.cat === 'hohap');

  return {
    brand: p.brand || (isTpcn ? 'Dược Phẩm Chính Hãng' : 'BBCare Medical Equipment'),
    origin: p.origin || (isVattu ? 'Việt Nam 🇻🇳' : (isTpcn ? 'Nhập khẩu chính ngạch' : 'Công nghệ Quốc Tế')),
    warranty: p.warranty || (isVattu || isTpcn ? 'In trên bao bì (Hạn dùng 3 năm)' : '12 - 24 tháng chính hãng'),
    standard: 'Đạt chuẩn kiểm định an toàn của Bộ Y Tế',
    rows: [
      { label: 'Mã thiết bị / sản phẩm', value: '#' + p.id },
      { label: 'Thương hiệu', value: p.brand || (isTpcn ? 'Dược Phẩm Tiêu Chuẩn' : 'BBCare Medical') },
      { label: 'Xuất xứ sản xuất', value: p.origin || (isVattu ? 'Việt Nam 🇻🇳' : 'Nhập khẩu chính ngạch có tem phụ') },
      { label: 'Tiêu chuẩn chất lượng', value: 'Đạt chuẩn lưu hành của Bộ Y Tế & Tiêu chuẩn Y khoa' },
      { label: 'Chế độ bảo hành', value: p.warranty || (isVattu || isTpcn ? 'Hạn sử dụng in trên bao bì' : '12 tháng chính hãng (1 đổi 1 tận nhà)') },
      { label: 'Quy chuẩn đóng gói', value: 'Tiệt trùng y tế, đóng gói niêm phong nguyên seal' },
      { label: 'Dịch vụ giao nhận', value: 'Giao nhanh 15 - 30 phút tại Đà Nẵng, có Điều dưỡng hướng dẫn' }
    ]
  };
}

function renderProductDetailPage(productId) {
  const p = (typeof PRODUCTS !== 'undefined' && Array.isArray(PRODUCTS)) ? PRODUCTS.find(x => x.id === productId) : null;
  const area = document.getElementById('productDetailContentArea');
  const breadcrumbTitle = document.getElementById('prodDetailBreadcrumbTitle');
  if (!area || !p) return;

  if (breadcrumbTitle) breadcrumbTitle.textContent = p.title || p.full;

  const specs = getProductSpecs(p);
  const stock = (p.stockQuantity != null) ? p.stockQuantity : 10;
  const isDual = p.hasDualAction;
  const unitStr = p.cat === 'tpcn' ? 'hộp' : (p.cat === 'vattu' ? 'bộ' : 'chiếc');
  const ratingInfo = (typeof getProductRatingInfo === 'function') ? getProductRatingInfo(p.id || p.full || p.title) : { avgRating: 5.0, count: 12 };

  const allReviews = (typeof getAllProductReviews === 'function') ? getAllProductReviews() : [];
  const needle = String(p.id || p.full || p.title).toLowerCase().trim();
  let matchedReviews = allReviews.filter(r => isProductReviewMatch(needle, r));
  if (matchedReviews.length === 0) {
    matchedReviews = [
      {
        customerName: 'Bác Nguyễn Văn An',
        rating: 5,
        reviewDate: 'Gần đây',
        tags: ['✨ Thiết bị mới & hoạt động tốt', '🚚 Giao hàng nhanh & đúng hẹn'],
        comment: 'Thiết bị hoạt động rất ổn định, Điều dưỡng và KTV bàn giao tận tình, hướng dẫn sử dụng rất rõ ràng. Rất tin tưởng BBCare!'
      },
      {
        customerName: 'Chị Lê Thị Thu Hà',
        rating: 5,
        reviewDate: 'Gần đây',
        tags: ['💯 Hàng chính hãng chuẩn y tế', '🤝 Phục vụ tận tâm, lịch sự'],
        comment: 'Máy êm, đầy đủ phụ kiện chính hãng nguyên seal. Kỹ thuật viên hỗ trợ nhiệt tình chu đáo.'
      }
    ];
  }

  // Tính tiền cọc bảo chứng nếu là thiết bị thuê
  const depositText = p.depositPrice ? (p.depositPrice.toLocaleString('vi-VN') + ' VNĐ') : (p.rentPrice ? (p.rentPrice * 10).toLocaleString('vi-VN') + ' VNĐ' : '2.000.000 VNĐ');

  const detailHtml = p.detailContent || `
    <h4>Thông Tin & Quy Chuẩn Sản Phẩm:</h4>
    <p>${escapeHtml(p.desc || 'Thiết bị y tế cao cấp phục vụ chăm sóc tại nhà đạt tiêu chuẩn chất lượng của Bộ Y Tế.')}</p>
    <ul>
      <li>Quy cách đóng gói: Tiệt trùng y khoa tiêu chuẩn, đóng gói kín nguyên seal.</li>
      <li>Bảo hành chính hãng: ${escapeHtml(specs.warranty)}.</li>
      <li>Xuất xứ sản xuất: ${escapeHtml(specs.origin)}, có đầy đủ chứng từ chứng nhận y tế.</li>
    </ul>
    <h4>Hướng Dẫn Vận Hành & Khuyến Cáo Y Tế:</h4>
    <p>Sử dụng theo đúng hướng dẫn của Bác sĩ điều trị hoặc Điều dưỡng viên BBCare khi bàn giao máy tại nhà.</p>
  `;

  area.innerHTML = `
    <div class="detail-main-card">
      <div class="detail-product-grid">
        <!-- CỘT TRÁI: ẢNH SẢN PHẨM TINH GỌN, CHUYÊN NGHIỆP -->
        <div class="detail-img-col">
          <div class="detail-main-img-box">
            <img src="${p.img}" alt="${escapeHtml(p.full || p.title)}" class="detail-main-img" onerror="this.src='https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?auto=format&fit=crop&q=80&w=600'">
            <span class="detail-badge-cat"><i class="fa-solid fa-shield-heart"></i> ${escapeHtml(p.tag)}</span>
          </div>
        </div>

        <!-- CỘT PHẢI: THÔNG TIN CHI TIẾT & BẢNG GIÁ ĐẬM NÉT, ĐỔ BÓNG NỔI KHỐI -->
        <div class="detail-info-col">
          <div class="detail-meta-tags">
            <span class="detail-sku-tag"><i class="fa-solid fa-barcode"></i> Mã SP: #${escapeHtml(p.id)}</span>
          </div>

          <h1 class="detail-prod-title">${escapeHtml(p.full || p.title)}</h1>

          <!-- ĐÁNH GIÁ SAO VÀ SỐ LƯỢNG NHẬN XÉT -->
          <div style="display:flex;align-items:center;gap:12px;margin:8px 0 12px;flex-wrap:wrap;">
            <div style="display:inline-flex;align-items:center;gap:5px;background:#fef9c3;color:#854d0e;border:1px solid #fde047;padding:3px 10px;border-radius:8px;font-size:13px;font-weight:800;">
              <i class="fa-solid fa-star" style="color:#eab308;"></i>
              <span>${ratingInfo.avgRating.toFixed(1)} / 5.0</span>
            </div>
            <a href="#prodReviewsSection" style="font-size:13px;color:#0284c7;font-weight:700;text-decoration:none;display:inline-flex;align-items:center;gap:5px;">
              <i class="fa-solid fa-comment-dots"></i> ${ratingInfo.count} lượt đánh giá thực tế từ khách hàng
            </a>
          </div>

          <div class="detail-short-desc">
            <p>${escapeHtml(p.desc || 'Thiết bị y tế chính hãng chất lượng cao.')}</p>
          </div>

          <!-- TRẠNG THÁI KHO HÀNG -->
          <div class="detail-stock-box ${stock > 0 ? 'in-stock' : 'out-of-stock'}">
            <div class="stock-left">
              <span class="stock-dot"></span>
              <span>Tình trạng kho:</span>
            </div>
            <div class="stock-right">
              <strong>${stock > 0 ? ('Còn ' + stock + ' ' + unitStr + ' sẵn sàng tại Đà Nẵng') : 'Tạm hết hàng'}</strong>
            </div>
          </div>

          <!-- KHUNG GIÁ CẢ & NÚT HÀNH ĐỘNG 3D NỔI BẬT -->
          <div class="detail-pricing-panel">
            ${isDual ? `
              <div class="detail-price-duo-grid">
                <div class="detail-price-box rent">
                  <div class="price-header-row">
                    <span class="price-tag-title"><i class="fa-regular fa-clock"></i> Thuê thiết bị</span>
                    <span class="price-badge-pill rent-pill">Theo ngày</span>
                  </div>
                  <div class="price-number">${escapeHtml(p.rentText)}</div>
                  <div class="detail-price-subnote">Linh hoạt theo ngày/tháng</div>
                </div>
                <div class="detail-price-box buy">
                  <div class="price-header-row">
                    <span class="price-tag-title"><i class="fa-solid fa-bag-shopping"></i> Mua mới</span>
                    <span class="price-badge-pill buy-pill">Mới 100%</span>
                  </div>
                  <div class="price-number">${escapeHtml(p.buyText)}</div>
                  <div class="detail-price-subnote">Nguyên seal chính hãng</div>
                </div>
              </div>
              <div class="detail-deposit-note">
                <i class="fa-solid fa-circle-info"></i>
                <span>Tiền cọc bảo chứng thiết bị thuê: <strong>${depositText}</strong> (Hoàn lại 100% khi hoàn tất thuê)</span>
              </div>
            ` : `
              <div class="detail-price-box buy" style="grid-column:1/-1;">
                <div class="price-header-row">
                  <span class="price-tag-title"><i class="fa-solid fa-tag"></i> Đơn giá niêm yết</span>
                  <span class="price-badge-pill buy-pill">Chính hãng</span>
                </div>
                <div class="price-number">${escapeHtml(p.buyText || p.priceText)}</div>
                <div class="detail-price-subnote">Đã bao gồm thuế và kiểm định y tế</div>
              </div>
            `}

            <!-- SỐ LƯỢNG VÀ NÚT BẤM MUA / THUÊ -->
            <div class="detail-actions-row">
              <div class="detail-qty-control">
                <button type="button" class="detail-qty-btn" onclick="changeProductDetailQty(-1)" title="Giảm số lượng">-</button>
                <input type="text" id="detailProdQtyInput" class="detail-qty-input" value="1" readonly>
                <button type="button" class="detail-qty-btn" onclick="changeProductDetailQty(1)" title="Tăng số lượng">+</button>
              </div>

              ${isDual ? `
                <button type="button" class="btn-detail-rent" ${stock <= 0 ? 'disabled style="opacity:0.5;cursor:not-allowed;"' : ''} onclick="addEquipmentDetailToCart('rent')">
                  <i class="fa-solid fa-calendar-check"></i> ${stock > 0 ? 'Thuê Thiết Bị' : 'Hết Hàng'}
                </button>
                <button type="button" class="btn-detail-buy" ${stock <= 0 ? 'disabled style="opacity:0.5;cursor:not-allowed;"' : ''} onclick="addEquipmentDetailToCart('buy')">
                  <i class="fa-solid fa-cart-arrow-down"></i> ${stock > 0 ? 'Đặt Mua Mới' : 'Hết Hàng'}
                </button>
              ` : `
                <button type="button" class="btn-detail-buy btn-buy-single" ${stock <= 0 ? 'disabled style="opacity:0.5;cursor:not-allowed;"' : ''} onclick="addEquipmentDetailToCart('buy')">
                  <i class="fa-solid fa-bolt"></i> ${stock > 0 ? 'Mua Ngay' : 'Hết Hàng'}
                </button>
              `}
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- KHUNG NỘI DUNG CHI TIẾT SẢN PHẨM: 2 CỘT (THÔNG SỐ KỸ THUẬT & HƯỚNG DẪN Y KHOA) -->
    <div class="detail-content-card">
      <div class="detail-content-header">
        <div class="content-header-icon">
          <i class="fa-solid fa-sliders"></i>
        </div>
        <div>
          <h3>Thông Số Kỹ Thuật & Xuất Xứ Sản Phẩm</h3>
          <p>Chi tiết thông số kỹ thuật, nguồn gốc xuất xứ và quy chuẩn y tế chuyên môn</p>
        </div>
      </div>

      <div class="detail-dual-content-grid">
        <!-- CỘT 1: BẢNG THÔNG SỐ KỸ THUẬT & XUẤT XỨ CHUẨN XÁC -->
        <div class="detail-specs-col">
          <div class="specs-col-header"><i class="fa-solid fa-clipboard-list"></i> Bảng Thông Số & Xuất Xứ</div>
          <table class="detail-specs-table">
            <tbody>
              ${specs.rows.map(r => `
                <tr>
                  <th>${escapeHtml(r.label)}</th>
                  <td>${escapeHtml(r.value)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>

        <!-- CỘT 2: NỘI DUNG CHI TIẾT & HƯỚNG DẪN LÂM SÀNG TỪ ĐIỀU DƯỠNG -->
        <div class="detail-guide-col">
          <div class="specs-col-header"><i class="fa-solid fa-user-doctor"></i> Hướng Dẫn Sử Dụng & Khuyến Cáo Y Tế</div>
          <div class="detail-rich-body">
            ${detailHtml}
          </div>

          <div class="detail-nurse-tip-box">
            <div class="tip-icon"><i class="fa-solid fa-shield-halved"></i></div>
            <div class="tip-text">
              <strong>Quy chuẩn phục vụ y tế BBCare:</strong>
              <p>Mỗi ca giao thiết bị y tế tận nơi, Điều dưỡng viên BBCare sẽ tiến hành kiểm tra thông số kỹ thuật, tiệt khuẩn trước mặt gia đình và hướng dẫn an toàn trực tiếp.</p>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- KHUNG ĐÁNH GIÁ THỰC TẾ TỪ KHÁCH HÀNG (REVIEWS) -->
    <div id="prodReviewsSection" class="detail-content-card" style="margin-top:24px;">
      <div class="detail-content-header" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;border-bottom:1px solid #f1f5f9;padding-bottom:16px;">
        <div style="display:flex;align-items:center;gap:12px;">
          <div class="content-header-icon" style="background:#fef9c3;color:#ca8a04;">
            <i class="fa-solid fa-star"></i>
          </div>
          <div>
            <h3 style="margin:0;font-size:17px;font-weight:900;color:#0f172a;">Đánh Giá & Trải Nghiệm Thực Tế Từ Khách Hàng</h3>
            <p style="margin:2px 0 0;font-size:12.5px;color:#64748b;">Phản hồi từ bệnh nhân và gia đình đã sử dụng sản phẩm / thiết bị tại BBCare</p>
          </div>
        </div>
        <div style="text-align:right;background:#f8fafc;padding:8px 16px;border-radius:12px;border:1px solid #e2e8f0;">
          <span style="font-size:24px;font-weight:900;color:#0f172a;">${ratingInfo.avgRating.toFixed(1)}</span>
          <span style="font-size:14px;color:#eab308;font-weight:800;"> / 5.0 ⭐</span>
          <div style="font-size:11.5px;color:#16a34a;font-weight:750;margin-top:2px;"><i class="fa-solid fa-circle-check"></i> 100% Khách hàng hài lòng</div>
        </div>
      </div>

      <div style="padding:18px 24px;display:flex;flex-direction:column;gap:14px;">
        ${matchedReviews.map(r => {
          const starsHtml = Array.from({ length: 5 }).map((_, i) => `<i class="fa-solid fa-star" style="color:${i < (r.rating || 5) ? '#eab308' : '#cbd5e1'};font-size:12px;"></i>`).join('');
          const tags = Array.isArray(r.tags) ? r.tags : (r.tags ? String(r.tags).split(',') : []);
          return `
            <div style="padding:14px 16px;background:#f8fafc;border-radius:14px;border:1px solid #e2e8f0;display:flex;flex-direction:column;gap:8px;">
              <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
                <div style="display:flex;align-items:center;gap:10px;">
                  <div style="width:34px;height:34px;border-radius:50%;background:#e0f2fe;color:#0284c7;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:13px;">
                    ${(r.customerName || 'KH').charAt(0)}
                  </div>
                  <div>
                    <strong style="color:#0f172a;font-size:13.5px;">${escapeHtml(r.customerName || 'Khách hàng BBCare')}</strong>
                    <span style="background:#dcfce7;color:#15803d;font-size:10.5px;font-weight:750;padding:1px 6px;border-radius:4px;margin-left:6px;display:inline-flex;align-items:center;gap:3px;">
                      <i class="fa-solid fa-check"></i> Đã mua / thuê tại BBCare
                    </span>
                  </div>
                </div>
                <div style="font-size:12px;color:#64748b;">${r.reviewDate || 'Đã kiểm chứng'}</div>
              </div>

              <div style="display:flex;align-items:center;gap:4px;">
                ${starsHtml}
              </div>

              ${tags.length > 0 ? `
                <div style="display:flex;flex-wrap:wrap;gap:6px;margin:2px 0;">
                  ${tags.map(t => `<span style="background:#e0f2fe;color:#0369a1;font-size:11px;font-weight:700;padding:2px 8px;border-radius:6px;border:1px solid #bae6fd;">${escapeHtml(t.trim())}</span>`).join('')}
                </div>
              ` : ''}

              <p style="margin:0;font-size:13px;color:#334155;line-height:1.5;">${escapeHtml(r.comment || '')}</p>
            </div>
          `;
        }).join('')}
      </div>
    </div>
  `;
}
window.renderProductDetailPage = renderProductDetailPage;

/* =========================================================
   HỆ THỐNG CHUÔNG THÔNG BÁO & POPUP CHO KHÁCH HÀNG (REALTIME)
   ========================================================= */
let customerNotificationsList = [];

function getStoredCustomerNotifications() {
  try {
    const raw = localStorage.getItem('bbcare_customer_notifications');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch(e) {}

  return [
    {
      id: 'NOTIF-INIT-1',
      title: 'Chào mừng bạn đến với BBCare Homecare!',
      message: 'Hệ thống hỗ trợ đặt ca điều dưỡng tại nhà và thuê máy tạo oxy, máy đo sinh hiệu 24/7 tại Đà Nẵng.',
      type: 'INFO',
      dateStr: new Date().toLocaleDateString('vi-VN'),
      timestamp: Date.now() - 3600000,
      read: true
    }
  ];
}

function saveCustomerNotifications(list) {
  try {
    localStorage.setItem('bbcare_customer_notifications', JSON.stringify(list || []));
  } catch(e) {}
}

function renderCustomerNotifications() {
  customerNotificationsList = getStoredCustomerNotifications();
  const listEl = document.getElementById('customerNotificationList');
  const badgeEl = document.getElementById('notificationBadge');

  const unreadCount = customerNotificationsList.filter(n => !n.read).length;
  if (badgeEl) {
    if (unreadCount > 0) {
      badgeEl.textContent = unreadCount > 9 ? '9+' : unreadCount;
      badgeEl.style.display = 'inline-block';
    } else {
      badgeEl.style.display = 'none';
    }
  }

  if (!listEl) return;
  if (customerNotificationsList.length === 0) {
    listEl.innerHTML = `
      <div class="notif-empty-state">
        <i class="fa-regular fa-bell-slash"></i>
        <p>Chưa có thông báo nào</p>
      </div>
    `;
    return;
  }

  listEl.innerHTML = customerNotificationsList.map(n => {
    let iconClass = 'fa-info';
    let iconType = 'info';
    if (n.type === 'RENTAL_OVERDUE' || n.type === 'OVERDUE' || n.type === 'DANGER') {
      iconClass = 'fa-triangle-exclamation';
      iconType = 'danger';
    } else if (n.type === 'RENTAL_REMINDER' || n.type === 'WARNING') {
      iconClass = 'fa-clock';
      iconType = 'warning';
    } else if (n.type === 'REFUND') {
      iconClass = 'fa-money-bill-transfer';
      iconType = 'success';
    } else if (n.type === 'SUCCESS') {
      iconClass = 'fa-circle-check';
      iconType = 'success';
    }

    return `
      <div class="notif-item ${!n.read ? 'unread' : ''}" onclick="handleCustomerNotificationClick('${n.id}')">
        <div class="notif-item-icon ${iconType}">
          <i class="fa-solid ${iconClass}"></i>
        </div>
        <div class="notif-item-content">
          <div class="notif-item-title">${escapeHtml(n.title)}</div>
          <div class="notif-item-desc">${escapeHtml(n.message)}</div>
          <div class="notif-item-time"><i class="fa-regular fa-clock"></i> ${escapeHtml(n.dateStr || '')}</div>
        </div>
        ${!n.read ? '<span class="notif-unread-dot"></span>' : ''}
      </div>
    `;
  }).join('');
}
window.renderCustomerNotifications = renderCustomerNotifications;

function toggleCustomerNotificationDropdown() {
  const dd = document.getElementById('customerNotificationDropdown');
  if (!dd) return;
  const isHidden = (dd.style.display === 'none' || !dd.style.display);
  dd.style.display = isHidden ? 'flex' : 'none';
  if (isHidden) {
    renderCustomerNotifications();
  }
}
window.toggleCustomerNotificationDropdown = toggleCustomerNotificationDropdown;

function markAllNotificationsAsRead() {
  customerNotificationsList.forEach(n => { n.read = true; });
  saveCustomerNotifications(customerNotificationsList);
  renderCustomerNotifications();
  if (typeof showToast === 'function') showToast('Đã đánh dấu tất cả thông báo là đã đọc', 'info');
}
window.markAllNotificationsAsRead = markAllNotificationsAsRead;

function handleCustomerNotificationClick(notifId) {
  const n = customerNotificationsList.find(x => x.id === notifId);
  if (!n) return;
  n.read = true;
  saveCustomerNotifications(customerNotificationsList);
  renderCustomerNotifications();
  showCustomerNotificationPopup(n);
  const dd = document.getElementById('customerNotificationDropdown');
  if (dd) dd.style.display = 'none';
}
window.handleCustomerNotificationClick = handleCustomerNotificationClick;

function showCustomerNotificationPopup(notif) {
  if (!notif) return;
  const modal = document.getElementById('customerNotificationModal');
  const titleEl = document.getElementById('custNotifModalTitle');
  const timeEl = document.getElementById('custNotifModalTime');
  const badgeEl = document.getElementById('custNotifModalBadge');
  const bodyEl = document.getElementById('custNotifModalBody');
  const actBtn = document.getElementById('custNotifModalActionBtn');

  const rawType = String(notif.type || '').toUpperCase();
  const rawCode = String(notif.code || notif.orderId || '').toUpperCase();
  const rawTitle = String(notif.title || '').trim();

  // Xác định rõ: Đây là thông báo CỬA HÀNG (đơn mua, đơn thuê máy, hoàn cọc thiết bị)
  const isStoreNotification = (
    notif.category === 'STORE' ||
    rawType.startsWith('ORDER_') ||
    rawType.startsWith('RENTAL_') ||
    rawType === 'RETURN' ||
    rawType === 'RETURN_COMPLETED' ||
    rawType === 'REFUND' ||
    rawCode.includes('RNT') ||
    rawCode.includes('BUY') ||
    rawCode.includes('ORD') ||
    (notif.orderId && !rawCode.startsWith('BK-') && !rawCode.startsWith('CA-') && !rawCode.startsWith('APP-'))
  );

  // Xử lý tiêu đề rõ ràng, mang tính hành động cụ thể
  let displayTitle = rawTitle;
  if (!displayTitle || displayTitle.length < 3) {
    displayTitle = isStoreNotification ? 'Thông Báo Đơn Hàng & Thiết Bị' : 'Thông Báo Lịch Hẹn Khám';
  } else if (!displayTitle.includes('🚚') && !displayTitle.includes('📦') && !displayTitle.includes('✓') && !displayTitle.includes('⚠️') && !displayTitle.includes('⏰') && !displayTitle.includes('🔔')) {
    if (rawType === 'ORDER_DELIVERING') displayTitle = `🚚 Đang giao hàng: ${rawTitle}`;
    else if (rawType === 'RENTAL_STARTED') displayTitle = `📦 Đã bàn giao thiết bị: ${rawTitle}`;
    else if (rawType === 'ORDER_DELIVERED') displayTitle = `✓ Đã giao hàng thành công: ${rawTitle}`;
    else if (rawType === 'RETURN' || rawType === 'RETURN_COMPLETED' || rawType === 'REFUND') displayTitle = `✓ Đã hoàn tất thu hồi & hoàn cọc: ${rawTitle}`;
  }

  if (titleEl) titleEl.textContent = displayTitle;
  if (timeEl) timeEl.textContent = notif.dateStr || new Date().toLocaleString('vi-VN');

  // Xử lý Badge chuyên biệt
  if (badgeEl) {
    if (rawType === 'RENTAL_OVERDUE' || rawType === 'OVERDUE') {
      badgeEl.innerHTML = `<span style="background:#fee2e2;color:#dc2626;font-size:12.5px;font-weight:800;padding:4px 10px;border-radius:6px;border:1px solid #fecaca;display:inline-flex;align-items:center;gap:6px;"><i class="fa-solid fa-triangle-exclamation"></i> CẢNH BÁO QUÁ HẠN THUÊ THIẾT BỊ</span>`;
    } else if (rawType === 'RENTAL_REMINDER') {
      badgeEl.innerHTML = `<span style="background:#fef3c7;color:#b45309;font-size:12.5px;font-weight:800;padding:4px 10px;border-radius:6px;border:1px solid #fde68a;display:inline-flex;align-items:center;gap:6px;"><i class="fa-solid fa-clock"></i> NHẮC NHỞ HẠN THUÊ THIẾT BỊ</span>`;
    } else if (rawType === 'ORDER_DELIVERING') {
      badgeEl.innerHTML = `<span style="background:#e0f2fe;color:#0369a1;font-size:12.5px;font-weight:800;padding:4px 10px;border-radius:6px;border:1px solid #bae6fd;display:inline-flex;align-items:center;gap:6px;"><i class="fa-solid fa-truck-fast"></i> ĐANG VẬN CHUYỂN TẬN NHÀ</span>`;
    } else if (rawType === 'RENTAL_STARTED') {
      badgeEl.innerHTML = `<span style="background:#ecfdf5;color:#047857;font-size:12.5px;font-weight:800;padding:4px 10px;border-radius:6px;border:1px solid #a7f3d0;display:inline-flex;align-items:center;gap:6px;"><i class="fa-solid fa-boxes-packing"></i> BÀN GIAO THIẾT BỊ THÀNH CÔNG</span>`;
    } else if (rawType === 'ORDER_DELIVERED') {
      badgeEl.innerHTML = `<span style="background:#ecfdf5;color:#047857;font-size:12.5px;font-weight:800;padding:4px 10px;border-radius:6px;border:1px solid #a7f3d0;display:inline-flex;align-items:center;gap:6px;"><i class="fa-solid fa-circle-check"></i> ĐÃ GIAO HÀNG TẬN NHÀ</span>`;
    } else if (rawType === 'RETURN' || rawType === 'RETURN_COMPLETED' || rawType === 'REFUND' || rawType === 'SUCCESS') {
      badgeEl.innerHTML = `<span style="background:#ecfdf5;color:#047857;font-size:12.5px;font-weight:800;padding:4px 10px;border-radius:6px;border:1px solid #a7f3d0;display:inline-flex;align-items:center;gap:6px;"><i class="fa-solid fa-circle-check"></i> ĐÃ NGHIỆM THU & HOÀN CỌC</span>`;
    } else {
      badgeEl.innerHTML = `<span style="background:#e0f2fe;color:#0369a1;font-size:12.5px;font-weight:800;padding:4px 10px;border-radius:6px;border:1px solid #bae6fd;display:inline-flex;align-items:center;gap:6px;"><i class="fa-solid fa-bell"></i> THÔNG BÁO TỪ CỬA HÀNG BBCARE</span>`;
    }
  }

  // Xử lý nội dung thông báo chi tiết, giải thích rõ ràng hành động
  let msg = (notif.message || '').trim();
  if (!msg) {
    const pName = notif.productName || rawTitle || notif.orderId || 'Sản phẩm/Thiết bị';
    if (rawType === 'ORDER_DELIVERING') {
      msg = `Kỹ thuật viên BBCare đang trên đường vận chuyển sản phẩm [${pName}] đến địa chỉ của bạn. Quý khách vui lòng để ý điện thoại để nhận hàng!`;
    } else if (rawType === 'RENTAL_STARTED') {
      const dates = (notif.startDate && notif.endDate) ? `Thời hạn thuê: ${notif.startDate} → ${notif.endDate}. ` : '';
      msg = `Kỹ thuật viên BBCare đã hoàn tất bàn giao thiết bị [${pName}] tận nhà. ${dates}Chúc quý khách mau chóng hồi phục sức khỏe!`;
    } else if (rawType === 'ORDER_DELIVERED') {
      msg = `Đơn hàng [${pName}] đã được nhân viên giao tận nơi thành công. Cảm ơn quý khách đã tin dùng dịch vụ của BBCare!`;
    } else if (rawType === 'RETURN' || rawType === 'RETURN_COMPLETED' || rawType === 'REFUND') {
      msg = `BBCare đã hoàn tất nhận lại và nghiệm thu thiết bị [${pName}], số tiền cọc đã được chuyển hoàn trả đầy đủ cho quý khách.`;
    } else if (rawType === 'RENTAL_OVERDUE' || rawType === 'OVERDUE') {
      msg = `Hợp đồng thuê thiết bị [${pName}] của quý khách đã quá hạn bàn giao. Quý khách vui lòng gia hạn thêm hoặc bấm Yêu cầu thu hồi để nhận lại tiền cọc.`;
    } else if (rawType === 'RENTAL_REMINDER') {
      msg = `Hợp đồng thuê thiết bị [${pName}] sắp đến hạn kết thúc gói thuê. Quý khách có thể gia hạn hoặc gửi yêu cầu thu hồi sớm trên hệ thống.`;
    } else {
      msg = `BBCare xin thông báo cập nhật mới về đơn hàng [${pName}]. Quý khách có thể xem chi tiết trong mục Lịch sử cửa hàng.`;
    }
  }

  if (bodyEl) {
    bodyEl.innerHTML = `<p style="margin:0;white-space:pre-line;line-height:1.6;font-size:14px;color:#1e293b;">${escapeHtml(msg)}</p>`;
  }

  // NÚT HÀNH ĐỘNG: BỎ NÚT "Xem Trong Sổ Lịch Khám" NẾU ĐÂY LÀ BÊN CỬA HÀNG
  if (actBtn) {
    actBtn.style.display = 'inline-flex';
    if (isStoreNotification) {
      actBtn.innerHTML = '<i class="fa-solid fa-boxes-stacked"></i> Xem Lịch Sử Đơn Hàng';
      actBtn.onclick = function() {
        closeCustomerNotificationModal();
        if (typeof navigateTo === 'function') navigateTo('storePage');
        if (typeof switchStoreMainTab === 'function') switchStoreMainTab('history');
      };
    } else {
      // Chỉ dành riêng cho lịch hẹn y tá điều dưỡng (chăm sóc tại nhà)
      actBtn.innerHTML = '<i class="fa-solid fa-calendar-check"></i> Xem Trong Sổ Lịch Khám';
      actBtn.onclick = function() {
        closeCustomerNotificationModal();
        if (typeof navigateTo === 'function') navigateTo('profilePage');
        if (typeof renderProfilePage === 'function') renderProfilePage(true);
      };
    }
  }

  if (modal) {
    modal.style.display = 'flex';
  }

  // Chime sound notification
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(587.33, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.15);
    gain.gain.setValueAtTime(0.2, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.35);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.35);
  } catch(e) {}
}
window.showCustomerNotificationPopup = showCustomerNotificationPopup;

function closeCustomerNotificationModal() {
  const modal = document.getElementById('customerNotificationModal');
  if (modal) modal.style.display = 'none';
}
window.closeCustomerNotificationModal = closeCustomerNotificationModal;

function handleCustomerNotificationModalAction() {
  closeCustomerNotificationModal();
  navigateTo('storePage');
  if (typeof switchStoreMainTab === 'function') {
    switchStoreMainTab('history');
  }
}
window.handleCustomerNotificationModalAction = handleCustomerNotificationModalAction;

function buyNow(title, price, img) {
  if (typeof checkAuthBeforeAction === 'function' && !checkAuthBeforeAction('Vui lòng đăng nhập tài khoản trước khi mua hoặc thuê thiết bị y tế!')) return;
  addToCart(title, price, img);
  navigateTo('cartPage');
}

function renderCartPage(){
  const area = $('cartContentArea');
  const summaryCol = $('cartSummaryCol');
  const gridContainer = $('cartGridContainer');
  if(!area) return;

  if(!cart.length){
    // Khi giỏ hàng trống: ẩn cột thanh toán bên phải, hiển thị banner giỏ hàng trống toàn màn hình
    if (summaryCol) summaryCol.style.display = 'none';
    if (gridContainer) gridContainer.style.gridTemplateColumns = '1fr';

    area.innerHTML = `
      <div class="cart-empty-card" data-testid="cart-empty-msg">
        <div class="cart-empty-icon">
          <i class="fa-solid fa-cart-shopping"></i>
        </div>
        <h3 data-testid="cart-empty-title" style="font-size: 20px; font-weight: 900; color: #0f172a; margin-bottom: 8px;">Giỏ hàng của bạn đang trống</h3>
        <p style="font-size: 14px; color: #64748b; max-width: 460px; margin: 0 auto 24px; line-height: 1.5;">
          Bạn chưa chọn sản phẩm, thiết bị y tế hay vật tư nào. Hãy khám phá các thiết bị hỗ trợ thở, phục hồi và thuốc tại Cửa Hàng Y Tế BBCare!
        </p>
        <button type="button" data-testid="cart-go-store-btn" onclick="navigateTo('storePage')" class="btn-checkout-page" style="max-width: 280px; margin: 0 auto; background: linear-gradient(135deg, #0284c7 0%, #0369a1 100%);">
          <i class="fa-solid fa-store"></i> Đến Cửa Hàng Y Tế Ngay
        </button>
      </div>
    `;
  } else {
    // Có sản phẩm: hiển thị cột tóm tắt đơn hàng & thanh toán
    if (summaryCol) summaryCol.style.display = 'block';
    if (gridContainer) gridContainer.style.gridTemplateColumns = '';

    area.innerHTML = `
      <div class="cart-items-list-container" data-testid="cart-items-list">
        ${cart.map((it, idx) => {
          const isRent = (it.type === 'rent');
          const days = it.rentDays || 7;
          const lineTotal = isRent ? (it.price * it.qty * days) : (it.price * it.qty);

          return `
            <div class="cart-item-row" data-testid="cart-item-row-${idx}" data-product-id="${it.productId || ''}">
              <div class="cart-item-img-wrap">
                <img src="${it.img || 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=200'}" alt="${escapeHtml(it.title)}" class="cart-item-img">
              </div>

              <div class="cart-item-info">
                <div class="cart-item-title" data-testid="cart-item-title-${idx}">${escapeHtml(it.title)}</div>
                ${(() => {
                  const pMatch = PRODUCTS.find(p => p.id === it.productId || p.title === it.title || (it.title && it.title.includes(p.title)));
                  const pStock = (pMatch && pMatch.stockQuantity != null) ? pMatch.stockQuantity : 10;
                  return `<div data-testid="cart-item-stock-${idx}" style="font-size:11px; color:#0284c7; font-weight:700; margin-top:2px;">
                    <i class="fa-solid fa-boxes-stacked"></i> Trong kho: <strong>${pStock} sản phẩm</strong>
                    ${it.qty >= pStock ? '<span data-testid="cart-max-stock-badge" style="color:#ef4444;margin-left:6px;font-weight:800;">(Đã đạt tối đa kho)</span>' : ''}
                  </div>`;
                })()}
                <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
                  <span class="cart-item-type-badge ${isRent ? 'rent' : 'buy'}">
                    <i class="fa-solid ${isRent ? 'fa-calendar-days' : 'fa-bag-shopping'}"></i> ${isRent ? 'Thuê thiết bị' : 'Mua mới'}
                  </span>
                  ${isRent ? `
                    <div style="font-size: 11.5px; color: #0284c7; font-weight: 700; background: #f0f9ff; padding: 2px 8px; border-radius: 6px; border: 1px solid #bae6fd;">
                      <i class="fa-solid fa-shield"></i> Tiền cọc giữ: 3.000.000đ (Hoàn trả khi trả máy)
                    </div>
                  ` : ''}
                </div>
                ${isRent ? `
                  <div style="font-size: 12px; color: #334155; font-weight: 700; margin-top: 4px; display: flex; align-items: center; gap: 6px;">
                    <span>Thời hạn thuê:</span>
                    <select data-testid="cart-rent-days-${idx}" onchange="updateCartRentDays(${idx}, this.value)" style="padding: 3px 8px; font-size: 12px; border-radius: 6px; border: 1.5px solid #0284c7; font-weight: 800; background: #ffffff; color: #0369a1; outline: none; cursor: pointer;">
                      <option value="3" ${days === 3 ? 'selected' : ''}>3 ngày</option>
                      <option value="7" ${days === 7 ? 'selected' : ''}>7 ngày (1 tuần)</option>
                      <option value="14" ${days === 14 ? 'selected' : ''}>14 ngày (2 tuần)</option>
                      <option value="30" ${days === 30 ? 'selected' : ''}>30 ngày (1 tháng)</option>
                    </select>
                  </div>
                ` : ''}
              </div>

              <div class="cart-item-price-unit">
                <div style="color: #64748b; font-size: 11px; font-weight: 700; text-transform: uppercase;">Đơn giá</div>
                <div data-testid="cart-item-unit-price-${idx}" style="font-weight: 800; color: #0f172a; margin-top: 2px;">
                  ${fmt(it.price)} VNĐ ${isRent ? '<small style="color:#64748b; font-weight: 600;">/ngày</small>' : ''}
                </div>
              </div>

              <div class="cart-qty-ctrl cart-qty-control" style="display:inline-flex;align-items:center;justify-content:center;border:1.5px solid #cbd5e1;border-radius:8px;background:#ffffff;overflow:hidden;height:34px;">
                <button type="button" class="cart-qty-btn" data-testid="cart-btn-dec-${idx}" onclick="changeCartQty(${idx}, -1)" title="Giảm số lượng" style="width:32px;height:32px;min-width:32px;border:none;background:#f8fafc;font-size:16px;font-weight:700;color:#334155;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;line-height:1;transition:background 0.15s;">-</button>
                <span class="cart-qty-val cart-qty-num" data-testid="cart-item-qty-${idx}" style="min-width:36px;padding:0 6px;text-align:center;font-size:14px;font-weight:800;color:#0f172a;display:inline-flex;align-items:center;justify-content:center;line-height:1;">${it.qty}</span>
                <button type="button" class="cart-qty-btn" data-testid="cart-btn-inc-${idx}" onclick="changeCartQty(${idx}, 1)" title="Tăng số lượng" style="width:32px;height:32px;min-width:32px;border:none;background:#f8fafc;font-size:16px;font-weight:700;color:#334155;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;line-height:1;transition:background 0.15s;">+</button>
              </div>

              <div class="cart-item-total">
                <div style="color: #64748b; font-size: 11px; font-weight: 700; text-transform: uppercase;">Thành tiền</div>
                <div data-testid="cart-item-subtotal-${idx}" style="font-weight: 900; color: #ef4444; font-size: 16px; margin-top: 2px;">
                  ${fmt(lineTotal)} VNĐ
                </div>
              </div>

              <div>
                <button type="button" class="cart-item-remove-btn" data-testid="cart-btn-remove-${idx}" onclick="removeCartItem(${idx})" title="Xóa khỏi giỏ hàng">
                  <i class="fa-solid fa-trash-can"></i>
                </button>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;
  }
  updateSummary();
}

function updateCartRentDays(idx, days) {
  if (cart[idx]) {
    cart[idx].rentDays = Number(days);
    renderCartPage();
  }
}
window.updateCartRentDays = updateCartRentDays;

function changeCartQty(idx, delta) {
  if(!cart[idx]) return;
  const item = cart[idx];

  // NẾU TĂNG SỐ LƯỢNG: Kiểm tra chặt chẽ số lượng tồn kho
  if (delta > 0) {
    const prod = PRODUCTS.find(p => p.id === item.productId || p.title === item.title || (item.title && item.title.includes(p.title)));
    const stock = (prod && prod.stockQuantity != null) ? prod.stockQuantity : 10;

    if (item.qty + delta > stock) {
      alert(`Vượt quá số lượng tồn kho! (Trong kho chỉ còn: ${stock} sản phẩm)`);
      if (typeof showToast === 'function') {
        showToast(`⚠️ Vượt quá số lượng tồn kho! (Trong kho chỉ còn: ${stock} sản phẩm)`, 'warning');
      }
      return; // CHẶN LẠI NGAY LẬP TỨC!
    }
  }

  item.qty += delta;
  if(item.qty <= 0) cart.splice(idx, 1);
  renderCartPage();
}

function removeCartItem(idx) {
  cart.splice(idx, 1);
  renderCartPage();
}

function addToCart(title, price, img){
  if (typeof checkAuthBeforeAction === 'function' && !checkAuthBeforeAction('Vui lòng đăng nhập tài khoản trước khi mua hoặc thuê thiết bị y tế!')) return;
  const prod = PRODUCTS.find(p => p.title === title || p.full === title || (title && (title.includes(p.title) || title.includes(p.full))));
  const stock = (prod && prod.stockQuantity != null) ? prod.stockQuantity : 10;

  if (stock <= 0) {
    alert('Vượt quá số lượng tồn kho! Sản phẩm này hiện đã hết hàng.');
    if (typeof showToast === 'function') {
      showToast('⚠️ Vượt quá số lượng tồn kho! Sản phẩm hiện đã hết hàng.', 'warning');
    }
    return;
  }

  const ex = cart.find(x => x.title === title);
  const currentQty = ex ? ex.qty : 0;

  // KIỂM TRA TỒN KHO
  if (currentQty + 1 > stock) {
    alert(`Vượt quá số lượng tồn kho! (Trong kho chỉ còn: ${stock} sản phẩm)`);
    if (typeof showToast === 'function') {
      showToast(`⚠️ Vượt quá số lượng tồn kho! (Còn lại: ${stock} sản phẩm)`, 'warning');
    }
    return;
  }

  if(ex) {
    ex.qty++;
  } else {
    cart.push({
      id: Date.now(),
      productId: prod ? prod.id : ('prod_' + Date.now()),
      title,
      price,
      qty: 1,
      img,
      type: 'buy',
      typeLabel: 'Mua mới'
    });
  }
  updateSummary();
  showToast(`Đã thêm "${title}" vào giỏ hàng!`);
}

function showToast(msg) {
  let toast = $('bbcareToast');
  if(!toast) {
    toast = document.createElement('div');
    toast.id = 'bbcareToast';
    toast.setAttribute('data-testid', 'toast-notification');
    toast.className = 'bbcare-toast';
    document.body.appendChild(toast);
  }
  toast.innerHTML = `<i class="fa-solid fa-circle-check"></i> <span data-testid="toast-message">${msg}</span>`;
  toast.classList.add('show');
  if (window._bbcareToastTimer) clearTimeout(window._bbcareToastTimer);
  window._bbcareToastTimer = setTimeout(() => toast.classList.remove('show'), 8000);
}

function handlePayRadioChange(val) {
  const select = $('payMethodSelect');
  if (select) select.value = val;
  const qrBox = $('cartBankQrBox');
  if (!qrBox) return;

  if (val === 'BANK') {
    updateCartQrCode();
    qrBox.style.display = 'block';
  } else {
    qrBox.style.display = 'none';
  }
}
window.handlePayRadioChange = handlePayRadioChange;

function handlePayMethodChange() {
  const method = $('payMethodSelect')?.value || 'COD';
  handlePayRadioChange(method);
}
window.handlePayMethodChange = handlePayMethodChange;

function updateCartQrCode() {
  const total = cart.reduce((s,i) => {
    const days = (i.type === 'rent') ? (i.rentDays || 7) : 1;
    return s + (i.price * i.qty * days);
  }, 0);

  const amountStr = total > 0 ? total : 0;
  if (!window._cartOrderCodeToken) {
    window._cartOrderCodeToken = 'DH' + Math.floor(1000 + Math.random() * 9000);
  }
  const content = 'BBCARE ' + window._cartOrderCodeToken;
  const qrUrl = `https://img.vietqr.io/image/MB-0908786168-compact2.png?amount=${amountStr}&addInfo=${encodeURIComponent(content)}&accountName=CONG%20TY%20CO%20PHAN%20Y%20TE%20BBCARE`;

  const qrImg = $('cartQrImage');
  if (qrImg) qrImg.src = qrUrl;
  const amountEl = $('cartQrAmountText');
  if (amountEl) amountEl.innerText = fmt(amountStr) + ' VNĐ';
  const contentEl = $('cartQrContentText');
  if (contentEl) contentEl.innerText = content;

  // Cập nhật lên popup modal nếu đang mở
  const modalQrImg = $('modalCartQrImage') || $('checkoutModalQrImage');
  if (modalQrImg) modalQrImg.src = qrUrl;
  const modalAmount = $('modalCartQrAmount') || $('checkoutModalQrAmountText');
  if (modalAmount) modalAmount.innerText = fmt(amountStr) + ' VNĐ';
  const modalContent = $('modalCartQrContent') || $('checkoutModalQrContentText');
  if (modalContent) modalContent.innerText = content;
}
window.updateCartQrCode = updateCartQrCode;

function updateSummary(){
  const q=cart.reduce((s,i)=>s+i.qty,0);
  const t=cart.reduce((s,i)=> {
    const days = (i.type === 'rent') ? (i.rentDays || 7) : 1;
    return s + (i.price * i.qty * days);
  }, 0);
  const cBadge = $('cartCount'); if(cBadge) cBadge.innerText=q;
  const sTotal = $('cartSubtotal'); if(sTotal) sTotal.innerText=fmt(t)+' VNĐ';
  const cTotal = $('cartTotal'); if(cTotal) cTotal.innerText=fmt(t)+' VNĐ';
  const itemCountBadge = $('cartSummaryItemCount');
  if(itemCountBadge) itemCountBadge.innerText = `${q} sản phẩm`;

  // Tự động kiểm tra hiển thị / ẩn cột tóm tắt thanh toán nếu giỏ hàng trống
  const summaryCol = $('cartSummaryCol');
  const gridContainer = $('cartGridContainer');
  if (summaryCol && gridContainer) {
    if (cart.length === 0) {
      summaryCol.style.display = 'none';
      gridContainer.style.gridTemplateColumns = '1fr';
    } else {
      summaryCol.style.display = 'block';
      gridContainer.style.gridTemplateColumns = '';
    }
  }

  const method = $('payMethodSelect')?.value || 'COD';
  if (method === 'BANK') {
    updateCartQrCode();
  }
}

function openCheckoutOrderModal() {
  if (typeof checkAuthBeforeAction === 'function' && !checkAuthBeforeAction('Vui l\u00f2ng \u0111\u0103ng nh\u1eadp t\u00e0i kho\u1ea3n tr\u01b0\u1edbc khi xem gi\u1ecf h\u00e0ng v\u00e0 \u0111\u1eb7t h\u00e0ng!')) return;
  if (!cart.length) {
    alert('Giỏ hàng của bạn đang trống! Vui lòng chọn sản phẩm vào giỏ.');
    return;
  }

  // KIỂM TRA TỒN KHO TRƯỚC KHI MỞ POPUP
  for (const item of cart) {
    const prod = PRODUCTS.find(p => p.id === item.productId || p.title === item.title || (item.title && item.title.includes(p.title)));
    const stock = (prod && prod.stockQuantity != null) ? prod.stockQuantity : 10;
    if (item.qty > stock) {
      alert('Vượt quá số lượng tồn kho! Sản phẩm "' + item.title + '" yêu cầu ' + item.qty + ' nhưng trong kho chỉ còn ' + stock + '. Vui lòng giảm số lượng.');
      return;
    }
  }

  // LẤY THÔNG TIN MẶC ĐỊNH TỪ TÀI KHOẢN NGƯỜI DÙNG
  let defName = 'Nguyễn Văn An';
  if (typeof currentUser !== 'undefined' && currentUser && currentUser.name && !currentUser.name.startsWith('ĐD.') && !currentUser.name.startsWith('BS.') && !currentUser.name.toLowerCase().includes('điều dưỡng') && !currentUser.name.includes('Ánh Hồng')) {
    defName = currentUser.name;
  } else {
    const stored = localStorage.getItem('bbcare_user_name') || localStorage.getItem('bbcare_client_name');
    if (stored && !stored.startsWith('ĐD.') && !stored.startsWith('BS.') && !stored.includes('Ánh Hồng')) {
      defName = stored;
    }
  }

  let defPhone = '0908 786 168';
  if (typeof currentUser !== 'undefined' && currentUser && currentUser.phone && !currentUser.name?.startsWith('ĐD.')) {
    defPhone = currentUser.phone;
  } else {
    const storedPhone = localStorage.getItem('bbcare_user_phone');
    if (storedPhone) defPhone = storedPhone;
  }

  let defAddr = localStorage.getItem('bbcare_user_addr') || (typeof currentUser !== 'undefined' && currentUser ? currentUser.address : '') || 'Lô 02-B2-05 Hoàng Trung Thông, Q. Liên Chiểu, TP. Đà Nẵng';

  // ĐIỀN VÀO FORM NHẬN HÀNG TRÊN MODAL
  const nameEl = $('checkoutReceiverName');
  if (nameEl) nameEl.value = defName;
  const phoneEl = $('checkoutReceiverPhone');
  if (phoneEl) phoneEl.value = defPhone;
  const addrEl = $('checkoutReceiverAddress');
  if (addrEl) addrEl.value = defAddr;
  const noteEl = $('checkoutReceiverNote');
  if (noteEl) noteEl.value = '';

  // TÍNH TOÁN VÀ HIỂN THỊ DANH SÁCH SẢN PHẨM & TỔNG TIỀN
  const total = cart.reduce((s,i) => {
    const days = (i.type === 'rent') ? (i.rentDays || 7) : 1;
    return s + (i.price * i.qty * days);
  }, 0);
  const totalQty = cart.reduce((s,i) => s + i.qty, 0);

  const itemCountEl = $('checkoutModalItemCount');
  if (itemCountEl) itemCountEl.innerText = `${totalQty} sản phẩm`;
  const totalEl = $('checkoutModalTotalAmount');
  if (totalEl) totalEl.innerText = fmt(total) + ' VNĐ';

  const listEl = $('checkoutModalItemList');
  if (listEl) {
    listEl.innerHTML = cart.map(item => {
      // Loại bỏ các chữ dư thừa trùng lặp như (Mua mới), (Thuê thiết bị)
      const cleanTitle = (item.title || '')
        .replace(/\s*\((?:Mua mới|Thuê.*?)\)/gi, '')
        .trim();
      const isRent = (item.type === 'rent');
      const days = isRent ? (item.rentDays || 7) : 1;
      const sub = item.price * item.qty * days;
      const badgeStyle = isRent 
        ? 'background:#fef3c7;color:#b45309;border:1px solid #fde68a;' 
        : 'background:#e0f2fe;color:#0284c7;border:1px solid #bae6fd;';
      const badgeText = isRent ? `Thuê ${days}N` : 'Mua mới';

      return `
        <div style="display:flex;justify-content:space-between;align-items:center;background:#ffffff;padding:7px 10px;border-radius:9px;border:1px solid #f1f5f9;box-shadow:0 1px 3px rgba(0,0,0,0.02);font-size:12.5px;">
          <div style="display:flex;align-items:center;gap:7px;overflow:hidden;margin-right:10px;">
            <span style="${badgeStyle}padding:1.5px 6px;border-radius:5px;font-size:10.5px;font-weight:800;flex-shrink:0;">${badgeText}</span>
            <span style="font-weight:700;color:#1e293b;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;" title="${cleanTitle}">${cleanTitle}</span>
            <span style="color:#0284c7;font-weight:800;background:#f0f9ff;padding:1px 5px;border-radius:4px;font-size:11px;flex-shrink:0;">x${item.qty}</span>
          </div>
          <strong style="color:#0f172a;flex-shrink:0;font-size:13px;">${fmt(sub)} VNĐ</strong>
        </div>
      `;
    }).join('');
  }

  // RESET PHƯƠNG THỨC THANH TOÁN VỀ COD (THANH TOÁN SAU)
  const codRadio = $('checkoutPayCOD');
  if (codRadio) codRadio.checked = true;
  const qrBox = $('checkoutModalQrBox');
  if (qrBox) qrBox.style.display = 'none';
  const btnSubmit = $('btnSubmitCheckoutOrder');
  if (btnSubmit) btnSubmit.style.display = 'inline-flex';
  const badgeListening = $('checkoutPayListeningBadge');
  if (badgeListening) badgeListening.style.display = 'none';

  openModal('checkoutOrderModal');
}
window.openCheckoutOrderModal = openCheckoutOrderModal;
window.openCheckoutModal = openCheckoutOrderModal;
window.checkoutCartPage = openCheckoutOrderModal;

let _cartPayosPollTimer = null;
async function handleCheckoutModalPayChange(method) {
  const qrBox = $('checkoutModalQrBox');
  const btnSubmit = $('btnSubmitCheckoutOrder');
  const badgeListening = $('checkoutPayListeningBadge');
  if (!qrBox) return;

  if (_cartPayosPollTimer) {
    clearInterval(_cartPayosPollTimer);
    _cartPayosPollTimer = null;
  }

  if (method === 'BANK') {
    if (btnSubmit) btnSubmit.style.display = 'none';
    if (badgeListening) badgeListening.style.display = 'inline-flex';

    const total = cart.reduce((s,i) => {
      const days = (i.type === 'rent') ? (i.rentDays || 7) : 1;
      return s + (i.price * i.qty * days);
    }, 0);
    const amountStr = total > 0 ? total : 0;
    
    // Tạo mã đơn hàng số nguyên ngẫu nhiên cho PayOS
    const numericCode = Math.floor(100000 + Math.random() * 899999);
    window._currentCartPayosOrderCode = numericCode;
    window._cartOrderCodeToken = 'DH' + numericCode;
    const content = 'BBCARE ' + window._cartOrderCodeToken;

    // Hiển thị khung QR và tự động cuộn mượt xuống mã QR
    const amountEl = $('checkoutModalQrAmountText');
    if (amountEl) amountEl.innerText = fmt(amountStr) + ' VNĐ';
    const contentEl = $('checkoutModalQrContentText');
    if (contentEl) contentEl.innerText = content;
    qrBox.style.display = 'block';

    setTimeout(() => {
      qrBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 120);

    // Gọi API sinh link thanh toán PayOS thật của tài khoản BBCARE
    try {
      const res = await fetch('/api/payment/payos/create-payment-link', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderCode: numericCode,
          amount: amountStr,
          description: content,
          returnUrl: window.location.origin + '/?payment=success',
          cancelUrl: window.location.origin + '/?payment=cancel'
        })
      });
      const data = await res.json();
      if (data && (data.checkoutUrl || data.qrCode || data.qrImageUrl || data.accountNumber)) {
        const qrImg = $('checkoutModalQrImage');
        if (qrImg) {
          if (data.qrImageUrl) {
            qrImg.src = data.qrImageUrl.replace(/accountName=([^&]+)/i, 'accountName=BBCARE');
          } else if (data.accountNumber) {
            qrImg.src = 'https://img.vietqr.io/image/MB-' + data.accountNumber + '-compact2.png?amount=' + (data.amount || total) + '&addInfo=' + encodeURIComponent(data.description || content) + '&accountName=BBCARE';
          } else if (data.qrCode && typeof data.qrCode === 'string' && (data.qrCode.startsWith('http') || data.qrCode.startsWith('data:'))) {
            qrImg.src = data.qrCode;
          } else if (data.qrCode && typeof data.qrCode === 'string') {
            qrImg.src = 'https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=' + encodeURIComponent(data.qrCode);
          }
        }

        const bankEl = $('checkoutModalQrBankName');
        if (bankEl && data.bankName) bankEl.innerText = data.bankName;

        const accNumEl = $('checkoutModalQrAccountNum');
        if (accNumEl && data.accountNumber) accNumEl.innerText = data.accountNumber;

        const accNameEl = $('checkoutModalQrAccountName');
        if (accNameEl) accNameEl.innerText = 'BBCARE';
      }
      
      // Bắt đầu lắng nghe trạng thái thanh toán PayOS tự động
      _cartPayosPollTimer = setInterval(async () => {
        try {
          const stRes = await fetch('/api/payment/payos/check-status/' + numericCode);
          const stData = await stRes.json();
          if (stData && stData.paid) {
            clearInterval(_cartPayosPollTimer);
            _cartPayosPollTimer = null;
            if (typeof showToast === 'function') {
              showToast('Thanh toán đơn hàng thành công qua PayOS!', 'success');
            }
            // Tự động chốt đơn hàng luôn mà không cần bấm nút
            submitCheckoutOrderFromModal();
          }
        } catch (e) {}
      }, 2500);
    } catch (err) {
      console.warn('PayOS online link fallback:', err);
    }
  } else {
    qrBox.style.display = 'none';
    if (btnSubmit) btnSubmit.style.display = 'inline-flex';
    if (badgeListening) badgeListening.style.display = 'none';
  }
}
window.handleCheckoutModalPayChange = handleCheckoutModalPayChange;

async function submitCheckoutOrderFromModal() {
  if (_cartPayosPollTimer) {
    clearInterval(_cartPayosPollTimer);
    _cartPayosPollTimer = null;
  }
  if (!cart.length) {
    alert('Giỏ hàng trống!');
    closeModal('checkoutOrderModal');
    return;
  }

  const nameInput = $('checkoutReceiverName');
  const phoneInput = $('checkoutReceiverPhone');
  const addrInput = $('checkoutReceiverAddress');
  const noteInput = $('checkoutReceiverNote');

  const receiverName = nameInput ? nameInput.value.trim() : '';
  const receiverPhone = phoneInput ? phoneInput.value.trim() : '';
  const receiverAddress = addrInput ? addrInput.value.trim() : '';
  const receiverNote = noteInput ? noteInput.value.trim() : '';

  const errBox = $('checkoutError');
  const errText = $('checkoutErrorText');
  const showCheckoutErr = (msg) => {
    if (errBox && errText) {
      errText.innerText = msg;
      errBox.style.display = 'block';
    } else {
      alert(msg);
    }
  };
  if (errBox) errBox.style.display = 'none';

  if (!receiverName) {
    showCheckoutErr('Vui lòng nhập Họ và tên người nhận hàng!');
    if (nameInput) nameInput.focus();
    return;
  }
  if (!receiverPhone) {
    showCheckoutErr('Vui lòng nhập Số điện thoại nhận hàng!');
    if (phoneInput) phoneInput.focus();
    return;
  }
  if (!receiverAddress) {
    showCheckoutErr('Vui lòng nhập Địa chỉ giao hàng tận nơi!');
    if (addrInput) addrInput.focus();
    return;
  }

  // Tự động lưu địa chỉ và SĐT mới vào bộ nhớ trình duyệt để lần sau sử dụng
  localStorage.setItem('bbcare_user_addr', receiverAddress);
  if (typeof currentUser !== 'undefined' && currentUser) {
    currentUser.address = receiverAddress;
  }

  const isBank = document.querySelector('input[name="checkoutModalPayRadio"]:checked')?.value === 'BANK';
  const paymentMethod = isBank ? 'BANK_TRANSFER' : 'COD';
  const paymentNote = isBank ? 'Chuyển khoản QR Ngân hàng MBBank (Đã thanh toán)' : 'Thanh toán khi nhận hàng (COD)';

  const submitBtn = $('btnSubmitCheckoutOrder');
  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Đang tạo đơn...';
  }

  try {
    // Đóng popup thanh toán ngay lập tức để không bị treo giao diện
    closeModal('checkoutOrderModal');

    await doFinalizeCartCheckout(paymentMethod, paymentNote, {
      name: receiverName,
      phone: receiverPhone,
      address: receiverAddress,
      note: receiverNote
    });
  } catch (err) {
    console.error('Lỗi khi hoàn tất đơn hàng:', err);
    alert('Có thông báo khi tạo đơn: ' + (err.message || 'Vui lòng kiểm tra lại đơn hàng!'));
  } finally {
    // Đảm bảo đóng modal và phục hồi nút bấm
    closeModal('checkoutOrderModal');
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.innerHTML = '<i class="fa-solid fa-shield-heart"></i> XÁC NHẬN ĐẶT HÀNG';
    }
  }
}
window.submitCheckoutOrderFromModal = submitCheckoutOrderFromModal;

function confirmQrPaymentSuccess() {
  closeModal('checkoutOrderModal');
  doFinalizeCartCheckout('BANK_TRANSFER', 'Chuyển khoản QR Ngân hàng MBBank (Đã thanh toán)');
}
window.confirmQrPaymentSuccess = confirmQrPaymentSuccess;

async function doFinalizeCartCheckout(paymentMethod, paymentNote, customReceiverInfo) {
  if (!cart.length) return;

  // 1. KIỂM TRA TỒN KHO TRƯỚC KHI TẠO ĐƠN
  for (const item of cart) {
    const prod = (typeof PRODUCTS !== 'undefined' && Array.isArray(PRODUCTS))
      ? PRODUCTS.find(p => p.id === item.productId || p.title === item.title || (item.title && item.title.includes(p.title)))
      : null;
    const stock = (prod && prod.stockQuantity != null) ? prod.stockQuantity : 10;
    if (item.qty > stock) {
      alert('Vượt quá số lượng tồn kho! Sản phẩm "' + item.title + '" yêu cầu ' + item.qty + ' nhưng trong kho chỉ còn ' + stock + '. Vui lòng giảm số lượng.');
      return;
    }
  }

  const now = new Date();
  const todayStr = `${String(now.getDate()).padStart(2,'0')}/${String(now.getMonth()+1).padStart(2,'0')}/${now.getFullYear()}`;
  const boughtCount = cart.length;

  // 2. LƯU CÁC ĐƠN HÀNG XUỐNG CƠ SỞ DỮ LIỆU SQL SERVER
  const newOrdersCreated = [];
  const orderPromises = cart.map(async item => {
    const isRent = (item.type === 'rent');
    const rDays = isRent ? (item.rentDays || 7) : 0;
    const endD = new Date(now.getTime() + (rDays || 7) * 24 * 3600 * 1000);
    const endStr = `${String(endD.getDate()).padStart(2,'0')}/${String(endD.getMonth()+1).padStart(2,'0')}/${endD.getFullYear()}`;
    const orderCode = '#' + (isRent ? 'RNT-' : 'BUY-') + Math.floor(1000 + Math.random() * 9000);

    let resolvedCustName = 'Nguyễn Văn An';
    if (typeof currentUser !== 'undefined' && currentUser && currentUser.name && !currentUser.name.startsWith('ĐD.') && !currentUser.name.startsWith('BS.') && !currentUser.name.toLowerCase().includes('điều dưỡng') && !currentUser.name.includes('Ánh Hồng')) {
      resolvedCustName = currentUser.name;
    } else {
      const stored = localStorage.getItem('bbcare_client_name') || localStorage.getItem('bbcare_user_name');
      if (stored && !stored.startsWith('ĐD.') && !stored.startsWith('BS.') && !stored.toLowerCase().includes('điều dưỡng') && !stored.includes('Ánh Hồng')) {
        resolvedCustName = stored;
      }
    }

    const custName = (customReceiverInfo && customReceiverInfo.name) ? customReceiverInfo.name : resolvedCustName;
    const custPhone = (customReceiverInfo && customReceiverInfo.phone) ? customReceiverInfo.phone : ((typeof currentUser !== 'undefined' && currentUser && currentUser.phone && !currentUser.name.startsWith('ĐD.')) ? currentUser.phone : (localStorage.getItem('bbcare_user_phone') || '0908 786 168'));
    const custAddr = (customReceiverInfo && customReceiverInfo.address) ? customReceiverInfo.address : (localStorage.getItem('bbcare_user_addr') || 'Lô 02-B2-05 Hoàng Trung Thông, Q. Liên Chiểu, TP. Đà Nẵng');
    const extraNote = (customReceiverInfo && customReceiverInfo.note) ? ` [Ghi chú: ${customReceiverInfo.note}]` : '';

    const cleanTitle = (item.title || 'Thiết bị y tế BBCare').replace(/\s*\((?:Mua mới|Thuê.*?)\)/gi, '').trim();
    const orderTotal = isRent ? ((item.price || 0) * (item.qty || 1) * (rDays || 7)) : ((item.price || 0) * (item.qty || 1));

    const isPaidNow = (paymentMethod === 'BANK_TRANSFER' || paymentMethod === 'VIETQR' || (paymentNote && paymentNote.includes('Đã thanh toán')));
    const orderPayload = {
      orderCode: orderCode,
      customerName: custName,
      customerPhone: custPhone,
      address: custAddr,
      orderType: isRent ? 'RENT' : 'BUY',
      totalAmount: orderTotal,
      depositAmount: isRent ? (item.deposit || 2000000) : 0.0,
      note: cleanTitle + extraNote + ` [${paymentNote}]` + (isRent ? ` [Tiền cọc: ${((item.deposit || 2000000)).toLocaleString('vi-VN')}đ]` : ''),
      paymentMethod: isPaidNow ? 'VIETQR' : 'COD',
      paymentStatus: isPaidNow ? 'PAID' : 'UNPAID',
      productId: item.productId || item.id || null,
      quantity: item.qty || 1,
      rentDays: isRent ? rDays : null,
      startDate: todayStr,
      endDate: isRent ? endStr : null
    };

    // Tạo sẵn đối tượng đơn hàng trong danh sách nội bộ để hiển thị ngay lập tức (Chờ xuất kho & vận chuyển)
    const localOrderItem = {
      orderId: orderCode,
      productId: item.productId || item.id || null,
      type: isRent ? 'RENT' : 'BUY',
      itemType: isRent ? 'device' : 'vattu',
      title: cleanTitle,
      img: (item.img && !item.img.includes('photo-1584017911766')) ? item.img : '/uploads/Screenshot_2026-10-14_085150_1791942745173.png',
      startDate: todayStr,
      endDate: isRent ? endStr : todayStr,
      orderDate: todayStr,
      durationDays: rDays || 7,
      dailyRate: isRent ? Math.round((orderTotal || 200000) / (rDays || 7)) : 0,
      unitPrice: item.price || 0,
      quantity: item.qty || 1,
      totalPrice: orderTotal,
      deposit: isRent ? (((item.deposit || 2000000)).toLocaleString('vi-VN') + 'đ') : '0đ',
      depositAmount: isRent ? (item.deposit || 2000000) : 0,
      paymentMethod: isPaidNow ? 'VIETQR' : 'COD',
      paymentStatus: isPaidNow ? 'PAID' : 'UNPAID',
      status: 'PENDING',
      statusText: isRent ? 'Chờ xuất kho & Kiểm tra máy' : 'Chờ duyệt xuất kho',
      deliveredDate: null,
      rating: null,
      reviewText: null,
      returnStatus: 'NOT_RETURNED',
      assignedStaff: 'ĐĐ. Trần Thị Mai (KTV Kho BBCare)',
      staffPhone: '0905 123 456',
      serialNumber: isRent ? ('DEV-' + Math.floor(100 + Math.random() * 900)) : '',
      categoryName: isRent ? 'Thiết bị y tế thuê' : 'Thuốc & Dụng cụ y tế',
      notes: cleanTitle + ` [${paymentNote}]`,
      customerName: custName,
      customerPhone: custPhone
    };
    newOrdersCreated.push(localOrderItem);

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 6000);
      const resp = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify(orderPayload)
      });
      clearTimeout(timeoutId);
      return await resp.json();
    } catch(err) {
      console.warn('Lỗi lưu CSDL SQL Server:', err);
      return null;
    }
  });

  try {
    await Promise.all(orderPromises);
  } catch(e) {
    console.warn('Promise.all orders error:', e);
  }

  // 3. ĐỒNG BỘ LOCAL ORDERS ĐỂ HIỂN THỊ TỨC THÌ TRÊN TAB LỊCH SỬ
  try {
    if (newOrdersCreated.length > 0) {
      if (typeof USER_EQUIPMENT_ORDERS === 'undefined' || !Array.isArray(USER_EQUIPMENT_ORDERS)) {
        USER_EQUIPMENT_ORDERS = [];
      }
      USER_EQUIPMENT_ORDERS = [...newOrdersCreated, ...USER_EQUIPMENT_ORDERS];
      if (typeof window !== 'undefined') {
        window.USER_EQUIPMENT_ORDERS = USER_EQUIPMENT_ORDERS;
      }
      if (typeof saveStoredEquipmentOrders === 'function') {
        saveStoredEquipmentOrders(USER_EQUIPMENT_ORDERS);
      }
    }
  } catch(e) {
    console.warn('Local orders update warning:', e);
  }

  // 4. ĐỒNG BỘ TOÀN DIỆN TỪ SQL SERVER NẾU CÓ
  try {
    if (typeof syncOrdersFromSql === 'function') {
      await syncOrdersFromSql();
    }
  } catch(e) {
    console.warn('syncOrdersFromSql error:', e);
  }

  try {
    if (typeof syncProductsFromSql === 'function') {
      await syncProductsFromSql();
    }
  } catch(e) {
    console.warn('syncProductsFromSql error:', e);
  }

  try {
    localStorage.setItem('bbcare_products_updated_event', String(Date.now()));
    localStorage.setItem('bbcare_order_status_updated_event', String(Date.now()));
  } catch(e) {}

  // 5. TRỪ TỒN KHO TRONG LOCALSTORAGE CHO CỔNG NHÂN VIÊN VẬN HÀNH (STAFF)
  try {
    ['bbcare_inventory_db', 'bbcare_inventory_db_v3'].forEach(invKey => {
      const rawInv = localStorage.getItem(invKey);
      if (rawInv) {
        try {
          const invList = JSON.parse(rawInv);
          if (Array.isArray(invList)) {
            cart.forEach(item => {
              const itemTitle = (item.title || '').toLowerCase();
              const found = invList.find(x => x && x.name && (x.name.toLowerCase().includes(itemTitle) || itemTitle.includes(x.name.toLowerCase()) || (item.productId && x.id === item.productId)));
              if (found && found.stock > 0) {
                found.stock = Math.max(0, found.stock - (item.qty || 1));
              }
            });
            localStorage.setItem(invKey, JSON.stringify(invList));
          }
        } catch(_) {}
      }
    });
    localStorage.setItem('bbcare_products_updated_event', String(Date.now()));
  } catch(e) { console.warn(e); }

  // 6. XÓA GIỎ HÀNG VÀ CẬP NHẬT GIAO DIỆN
  cart = [];
  window._cartOrderCodeToken = null;
  if (typeof renderCartPage === 'function') renderCartPage();
  if (typeof updateSummary === 'function') updateSummary();
  if (typeof renderUserEquipmentList === 'function') renderUserEquipmentList();

  // 7. THÔNG BÁO VÀ CHUYỂN TRANG
  const successMsg = (paymentMethod === 'BANK_TRANSFER')
    ? `THANH TOÁN QR THÀNH CÔNG! Đã tiếp nhận ${boughtCount} sản phẩm/thiết bị qua chuyển khoản VietQR MBBank.`
    : `ĐẶT HÀNG THÀNH CÔNG! Đã tiếp nhận ${boughtCount} sản phẩm/thiết bị (Thanh toán khi nhận hàng COD).`;

  showToast(successMsg);

  if (typeof navigateTo === 'function') navigateTo('storePage');
  if (typeof switchStoreMainTab === 'function') switchStoreMainTab('history');
}

function renderAccountProfilePage() {
  if (typeof localStorage === 'undefined') return;
  const isLogged = localStorage.getItem('bbcare_logged_in') === 'true';
  if (!isLogged) return;

  const savedName = (localStorage.getItem('bbcare_user_name') || localStorage.getItem('bbcare_client_name') || '').trim();
  const savedPhone = (localStorage.getItem('bbcare_user_phone') || localStorage.getItem('bbcare_client_phone') || '').trim();
  const savedEmail = (localStorage.getItem('bbcare_user_email') || localStorage.getItem('bbcare_client_email') || '').trim();
  const savedAddr = (localStorage.getItem('bbcare_user_addr') || localStorage.getItem('bbcare_client_addr') || '').trim();

  const applyToDom = (name, phone, email, addr) => {
    const cleanName = (name || savedName || 'Khách hàng').trim();
    const cleanPhone = (phone || savedPhone || '').trim();
    const cleanEmail = (email || savedEmail || '').trim();
    const cleanAddr = (addr || savedAddr || '').trim();

    const elAccLbl = document.getElementById('accountLabel');
    if (elAccLbl) elAccLbl.innerText = cleanName;
    const elAvatarChar = document.getElementById('accAvatarChar');
    if (elAvatarChar) elAvatarChar.innerText = cleanName.charAt(0).toUpperCase();
    const elDisplayName = document.getElementById('accDisplayName');
    if (elDisplayName) elDisplayName.innerText = cleanName.toUpperCase();
    const elDisplayPhone = document.getElementById('accDisplayPhone');
    if (elDisplayPhone) elDisplayPhone.innerText = cleanPhone ? ('SĐT: ' + cleanPhone) : 'SĐT: ---';

    const elInputName = document.getElementById('accInputName');
    if (elInputName) elInputName.value = cleanName;
    const elInputPhone = document.getElementById('accInputPhone');
    if (elInputPhone) elInputPhone.value = cleanPhone;
    const elInputEmail = document.getElementById('accInputEmail');
    if (elInputEmail) elInputEmail.value = cleanEmail;
    const elInputAddr = document.getElementById('accInputAddr');
    if (elInputAddr) elInputAddr.value = cleanAddr;
  };

  applyToDom(savedName, savedPhone, savedEmail, savedAddr);
  const elAlert = document.getElementById('accIncompleteProfileAlert');
  if (elAlert && typeof isCustomerProfileIncomplete === 'function') {
    elAlert.style.display = isCustomerProfileIncomplete() ? 'block' : 'none';
  }


  const lookupKey = savedEmail || savedPhone;
  if (lookupKey) {
    fetch('/api/auth/me?email=' + encodeURIComponent(lookupKey))
      .then(r => r.ok ? r.json() : null)
      .then(data => {
        if (data && data.authenticated) {
          const dbName = (data.fullName || savedName || '').trim();
          const dbPhone = (data.phone || savedPhone || '').trim();
          const dbEmail = (data.email || savedEmail || '').trim();
          const dbAddr = (data.address || savedAddr || '').trim();

          // BẢO VỆ CHẶN CỨNG: Nếu dữ liệu trả về dính Y tá (NURSE / @bbcare.vn / ĐD. / BS.), TUYỆT ĐỐI KHÔNG GHI ĐÈ VÀO USER
          const isNurseData = (data.role === 'NURSE' || data.role === 'nurse') ||
                              (data.email && data.email.toLowerCase().includes('@bbcare.vn')) ||
                              (data.fullName && (data.fullName.startsWith('ĐD.') || data.fullName.startsWith('BS.') || data.fullName.toLowerCase().includes('điều dưỡng')));
          if (isNurseData) {
            return;
          }

          if (dbName) {
            localStorage.setItem('bbcare_user_name', dbName);
            localStorage.setItem('bbcare_client_name', dbName);
            localStorage.setItem('bbcare_customer_persistent_name', dbName);
          }
          if (dbPhone) {
            localStorage.setItem('bbcare_user_phone', dbPhone);
            localStorage.setItem('bbcare_client_phone', dbPhone);
          }
          if (dbEmail) {
            localStorage.setItem('bbcare_user_email', dbEmail);
            localStorage.setItem('bbcare_client_email', dbEmail);
          }
          if (dbAddr) {
            localStorage.setItem('bbcare_user_addr', dbAddr);
            localStorage.setItem('bbcare_client_addr', dbAddr);
          }
          applyToDom(dbName, dbPhone, dbEmail, dbAddr);
        }
      })
      .catch(() => {});
  }
}
if (typeof window !== 'undefined') {
  window.renderAccountProfilePage = renderAccountProfilePage;
}

function handleAccountClick(){
  if (typeof isCustomerAuthenticated === 'function' ? isCustomerAuthenticated() : isLoggedIn) {
    renderAccountProfilePage();
    navigateTo('accountPage');
  } else {
    window.location.href = '/login';
  }
}
function handleConsultSubmit(e){ e.preventDefault(); alert('BBCare sẽ gọi tư vấn trong 5 phút!'); closeModal('bookingModal'); }

function logoutAccount(){
  isLoggedIn = false;
  localStorage.removeItem('bbcare_logged_in');
  localStorage.removeItem('bbcare_client_logged_in');
  localStorage.removeItem('bbcare_user_name');
  localStorage.removeItem('bbcare_user_email');
  localStorage.removeItem('bbcare_user_phone');
  localStorage.removeItem('bbcare_user_addr');
  localStorage.removeItem('bbcare_client_name');
  localStorage.removeItem('bbcare_client_phone');
  localStorage.removeItem('bbcare_client_email');
  localStorage.removeItem('bbcare_client_addr');
  localStorage.removeItem('bbcare_role');
  const lbl = document.getElementById('accountLabel'); if (lbl) lbl.innerText = 'Đăng nhập / Đăng ký';
  fetch('/api/auth/logout', { method: 'POST' }).catch(() => {});
  window.location.href = '/login';
}

function switchAccTab(tab, el){
  document.querySelectorAll('.account-menu-item').forEach(i => i.classList.remove('active'));
  if(el) el.classList.add('active');
  ['profile', 'orders', 'booking', 'feedback', 'password'].forEach(t => {
    const target = $('accTab' + t.charAt(0).toUpperCase() + t.slice(1));
    if(target) target.style.display = (t === tab) ? 'block' : 'none';
  });
  if(tab === 'feedback') renderCustomerFeedbacks();
}

function saveAccProfile(e){
  e.preventDefault();
  const name = document.getElementById('accInputName')?.value.trim() || localStorage.getItem('bbcare_user_name') || 'Khách hàng';
  const phone = document.getElementById('accInputPhone')?.value.trim() || localStorage.getItem('bbcare_user_phone') || '';
  const email = document.getElementById('accInputEmail')?.value.trim() || localStorage.getItem('bbcare_user_email') || '';
  const addr = document.getElementById('accInputAddr')?.value.trim() || '';

  if (!phone || !addr) {
    if (typeof showToast === 'function') {
      showToast('⚠️ Vui lòng điền đầy đủ cả Số điện thoại và Địa chỉ nhà!', 'warning');
    } else {
      alert('⚠️ Vui lòng điền đầy đủ cả Số điện thoại và Địa chỉ nhà!');
    }
    return;
  }
  const cleanPhone = phone.replace(/\D/g, '');
  if (!/^0\d{9}$/.test(cleanPhone)) {
    if (typeof showToast === 'function') {
      showToast('⚠️ Số điện thoại không hợp lệ! Vui lòng nhập đúng 10 số (Bắt đầu bằng số 0)', 'warning');
    } else {
      alert('⚠️ Số điện thoại không hợp lệ! Vui lòng nhập đúng 10 số (Bắt đầu bằng số 0)');
    }
    return;
  }

  localStorage.setItem('bbcare_logged_in', 'true');
  localStorage.setItem('bbcare_user_name', name);
  localStorage.setItem('bbcare_client_name', name);
  localStorage.setItem('bbcare_user_phone', phone);
  localStorage.setItem('bbcare_client_phone', phone);
  if(email) {
    localStorage.setItem('bbcare_user_email', email);
    localStorage.setItem('bbcare_client_email', email);
  }
  if(addr) {
    localStorage.setItem('bbcare_user_addr', addr);
    localStorage.setItem('bbcare_client_addr', addr);
  }

  if (!currentUser) currentUser = {};
  currentUser.name = name;
  currentUser.phone = phone;

  const lbl = document.getElementById('accountLabel'); if(lbl) lbl.innerText = name;
  const avatarChar = document.getElementById('accAvatarChar'); if(avatarChar) avatarChar.innerText = name.charAt(0).toUpperCase();
  const elDisplayName = document.getElementById('accDisplayName'); if(elDisplayName) elDisplayName.innerText = name.toUpperCase();
  const elDisplayPhone = document.getElementById('accDisplayPhone'); if(elDisplayPhone) elDisplayPhone.innerText = phone ? ('SĐT: ' + phone) : 'SĐT: ---';

  fetch('/api/auth/update-profile', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: email || phone, fullName: name, phone: phone, address: addr })
  }).catch(() => {});

  if(typeof B !== 'undefined') {
    B.name = name;
    B.phone = phone;
    if(addr) B.addr = addr;
    if(typeof renderStep === 'function') renderStep();
  }

  const elAlert = document.getElementById('accIncompleteProfileAlert'); if (elAlert) elAlert.style.display = 'none';
  if (typeof showToast === 'function') { showToast('🎉 Cập nhật hồ sơ thành công! Bây giờ bạn có thể sử dụng tất cả dịch vụ của BBCare.', 'success'); } else { alert('🎉 Cập nhật hồ sơ thành công! Bây giờ bạn có thể sử dụng tất cả dịch vụ của BBCare.'); }
}

/* =========================================================
   5. HỒ SƠ SỨC KHỎE CHI TIẾT & CUỐN LỊCH TƯƠNG TÁC
========================================================= */
let profCalYear = new Date().getFullYear();
let profCalMonth = new Date().getMonth();
let selectedProfDate = null;
function safeDmy(s) {
  if (!s) return '';
  if (typeof dmy === 'function') return dmy(s);
  return String(s).split('-').reverse().join('/');
}
window.safeDmy = safeDmy;

// Chuẩn hóa ngày về dạng YYYY-MM-DD (dùng chung toàn file, kể cả khi hủy ca)
function normDate(s) {
  if (!s) return '';
  const str = String(s).slice(0, 10);
  const parts = str.split('-');
  if (parts.length === 3) {
    return `${parts[0]}-${String(parts[1]).padStart(2, '0')}-${String(parts[2]).padStart(2, '0')}`;
  }
  return str;
}
window.normDate = normDate;

function changeProfCalMonth(delta) {
  profCalMonth += delta;
  if (profCalMonth < 0) { profCalMonth = 11; profCalYear--; }
  else if (profCalMonth > 11) { profCalMonth = 0; profCalYear++; }
  const pad = n => String(n).padStart(2, '0');
  const monthPrefix = `${profCalYear}-${pad(profCalMonth + 1)}`;
  let found = null;
  const userAppts = typeof getUserAppointments === 'function' ? getUserAppointments() : (window.APPOINTMENTS_HISTORY || []);
  userAppts.forEach(a => {
    if (typeof isCancelledStatus === 'function' && isCancelledStatus(a.status, a.code, a.id) && (!a.scheduleDays || !a.scheduleDays.length)) return;
    if (!found && a.dateStr && a.dateStr.startsWith(monthPrefix)) found = a.dateStr;
    if (!found && a.scheduleDays) {
      const sd = a.scheduleDays.find(s => s.date && s.date.startsWith(monthPrefix) && !isCancelledStatus(s.status));
      if (sd) found = sd.date;
    }
  });
  selectedProfDate = found || `${profCalYear}-${pad(profCalMonth + 1)}-01`;
  try { sessionStorage.setItem('bbcare_active_prof_date', selectedProfDate); } catch(_) {}
  renderProfilePage(true);
}
window.changeProfCalMonth = changeProfCalMonth;

function gotoTodayProfCal() {
  const now = new Date();
  profCalYear = now.getFullYear();
  profCalMonth = now.getMonth();
  selectedProfDate = (typeof ymd === 'function' ? ymd(0) : now.toISOString().slice(0, 10));
  try { sessionStorage.setItem('bbcare_active_prof_date', selectedProfDate); } catch(_) {}
  renderProfilePage(true);
}
window.gotoTodayProfCal = gotoTodayProfCal;

function selectProfDate(dateStr) {
  if (!dateStr) return;
  selectedProfDate = dateStr;
  try { sessionStorage.setItem('bbcare_active_prof_date', dateStr); } catch(_) {}
  const parts = String(dateStr).split('-');
  if (parts.length === 3) {
    profCalYear = parseInt(parts[0], 10);
    profCalMonth = parseInt(parts[1], 10) - 1;
  }
  renderProfilePage(true);
}
window.selectProfDate = selectProfDate;


function isCancelledStatus(s, code, id) {
  const st = String(s || '').trim().toLowerCase();
  if (st === 'cancelled' || st === 'da_huy' || st === 'compensated' || st === 'rejected' || st === 'cancel') return true;
  let cancelledList = [];
  try {
    if (typeof localStorage !== 'undefined') {
      cancelledList = JSON.parse(localStorage.getItem('bbcare_cancelled_appt_codes') || '[]');
    }
  } catch(_) {}
  const c = (code || '').replace(/#/g, '').trim().toLowerCase();
  const cNoPrefix = c.replace(/^bk-/, '');
  const i = String(id || '').toLowerCase();
  if (c && (cancelledList.includes(c) || cancelledList.includes(cNoPrefix))) return true;
  if (i && cancelledList.includes(i)) return true;
  if (typeof localStorage !== 'undefined') {
    if (c && localStorage.getItem('bbcare_nurse_rejected_' + c) === 'true') return true;
    if (i && localStorage.getItem('bbcare_nurse_rejected_' + i) === 'true') return true;
  }
  return false;
}
window.isCancelledStatus = isCancelledStatus;

// =========================================================================
// KIỂM TRA TỰ ĐỘNG CA TRỰC ĐÃ KẾT THÚC THEO THỜI GIAN & QUY TẮC DẤU XANH LỊCH
// 1. Quá ngày hoặc hết giờ ca: Tự động là "Đã kết thúc" (không cần y tá/khách bấm gì).
// 2. Mới qua 1 ngày (Hôm nay & Hôm qua): Vẫn hiện dấu xanh để khách bấm đánh giá.
// 3. Quá từ ngày thứ 2 trở đi: Tự động MẤT DẤU XANH trên ô lịch tháng để lịch gọn gàng.
// 4. Khách có thể xem lại toàn bộ ca đã kết thúc qua nút "Ca trực đã kết thúc".
// =========================================================================
function isAutoEndedShift(dateStr, timeSlot, status) {
  if (!dateStr) return false;
  const st = String(status || '').toLowerCase();
  if (st.includes('cancel') || st.includes('huy') || st.includes('da_huy')) return false;
  if (st.includes('completed') || st.includes('shift_ended')) return true;

  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const todayStr = `${y}-${m}-${d}`;
  const cleanDate = String(dateStr).slice(0, 10);

  if (cleanDate < todayStr) return true; // Quá ngày -> Tự động kết thúc
  if (cleanDate === todayStr) {
    let endHour = 12; // Mặc định ca sáng hết lúc 12:00
    const s = String(timeSlot || '').toLowerCase();
    if (s.includes('18:00') || s.includes('chiều') || s.includes('17:00')) endHour = 18;
    else if (s.includes('23:00') || s.includes('tối') || s.includes('21:00')) endHour = 23;
    else if (s.includes('24h') || s.includes('trọn gói')) endHour = 24;
    else if (s.includes('-')) {
      const parts = s.split('-');
      if (parts.length > 1) {
        const match = parts[1].match(/(\d{1,2}):(\d{2})/);
        if (match) endHour = parseInt(match[1]);
      }
    }
    return now.getHours() >= endHour;
  }
  return false;
}

function getDaysSinceEnded(dateStr) {
  if (!dateStr) return 999;
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const p = String(dateStr).slice(0, 10).split('-');
  if (p.length !== 3) return 999;
  const target = new Date(parseInt(p[0]), parseInt(p[1]) - 1, parseInt(p[2]));
  const diffMs = today.getTime() - target.getTime();
  return Math.floor(diffMs / (1000 * 60 * 60 * 24));
}

function getAllCompletedShifts() {
  const list = [];
  const source = typeof getUserAppointments === 'function' ? getUserAppointments() : (typeof APPOINTMENTS_HISTORY !== 'undefined' ? APPOINTMENTS_HISTORY : []);
  if (!source || !Array.isArray(source)) return list;
  source.forEach(appt => {
    if (isCancelledStatus(appt.status, appt.code, appt.id)) return;
    if (appt.scheduleDays && appt.scheduleDays.length) {
      appt.scheduleDays.forEach(sd => {
        if (isCancelledStatus(sd.status)) return;
        const dStr = sd.date || appt.dateStr;
        const slotStr = sd.slot || appt.timeRange || appt.time;
        if (isAutoEndedShift(dStr, slotStr, sd.status || appt.status)) {
          list.push({ appt, day: sd, dateStr: dStr, slotStr });
        }
      });
    } else {
      const dStr = appt.dateStr || appt.appointmentDate;
      const slotStr = appt.timeRange || appt.time || appt.timeSlot;
      if (isAutoEndedShift(dStr, slotStr, appt.status)) {
        list.push({ appt, day: { status: appt.status, vitals: appt.vitals || null, dayIndex: 1 }, dateStr: dStr, slotStr });
      }
    }
  });
  list.sort((a, b) => String(b.dateStr || '').localeCompare(String(a.dateStr || '')));
  return list;
}

function renderStarIcons(rating) {
  const r = Math.max(1, Math.min(5, Math.round(Number(rating) || 5)));
  let stars = '';
  for (let i = 1; i <= 5; i++) {
    if (i <= r) {
      stars += '<i class="fa-solid fa-star" style="color:#f59e0b;"></i>';
    } else {
      stars += '<i class="fa-solid fa-star" style="color:#cbd5e1;"></i>';
    }
  }
  return stars;
}
window.renderStarIcons = renderStarIcons;

function openCompletedShiftsModal() {
  const modal = document.getElementById('completedShiftsModal');
  const container = document.getElementById('completedShiftsListContainer');
  if (!modal || !container) return;

  const completedList = getAllCompletedShifts();
  if (!completedList || completedList.length === 0) {
    container.innerHTML = `
      <div style="text-align:center;padding:40px 20px;background:#f8fafc;border:1.5px dashed #cbd5e1;border-radius:16px;">
        <i class="fa-solid fa-clock-rotate-left" style="font-size:36px;color:#94a3b8;margin-bottom:10px;display:block;"></i>
        <h4 style="font-size:15px;font-weight:800;color:#334155;margin:0 0 6px 0;">Chưa có ca trực nào đã kết thúc</h4>
        <p style="font-size:13px;color:#64748b;margin:0;">Các ca trực sau khi hết giờ hoặc quá ngày sẽ tự động được lưu trữ tại đây để quý khách tiện theo dõi và đánh giá.</p>
      </div>`;
  } else {
    container.innerHTML = completedList.map(({ appt, day, dateStr, slotStr }) => {
      const nurseName = appt.nurseName || 'ĐD. Nguyễn Thị Ánh Hồng';
      const nursePhone = appt.nursePhone || '0908 786 168';
      const vitals = day.vitals || appt.vitals || null;
      const isRated = (appt.rating && appt.rating > 0);

      let vitalsBadge = '';
      if (vitals && (vitals.bp || vitals.spo2 || vitals.hr)) {
        vitalsBadge = `
          <div style="display:inline-flex;align-items:center;gap:10px;background:#f0fdf4;border:1px solid #bbf7d0;padding:4px 10px;border-radius:8px;font-size:11.5px;color:#166534;font-weight:700;">
            ${vitals.bp ? `<span><i class="fa-solid fa-heart-pulse" style="color:#ef4444;"></i> HA: ${escapeHtml(vitals.bp)}</span>` : ''}
            ${vitals.hr ? `<span>Mạch: ${escapeHtml(vitals.hr)} l/p</span>` : ''}
            ${vitals.spo2 ? `<span>SpO2: ${escapeHtml(vitals.spo2)}%</span>` : ''}
          </div>`;
      }

      return `
        <div class="completed-shift-card" style="background:#ffffff;border:1.5px solid #e2e8f0;border-radius:14px;padding:16px;box-shadow:0 2px 8px rgba(0,0,0,0.04);transition:all .15s ease;">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:8px;margin-bottom:12px;">
            <div>
              <div style="display:flex;align-items:center;gap:8px;">
                <span style="font-size:12px;font-weight:900;color:#0284c7;background:#e0f2fe;padding:2px 8px;border-radius:6px;">${appt.code}</span>
                <span style="font-size:14px;font-weight:800;color:#0f172a;">${escapeHtml(appt.service || 'Chăm sóc y tế tại nhà')}</span>
              </div>
              <div style="font-size:12.5px;color:#64748b;font-weight:600;margin-top:4px;">
                <i class="fa-regular fa-calendar" style="color:#0284c7;margin-right:4px;"></i>Ngày: <strong>${typeof safeDmy === 'function' ? safeDmy(dateStr) : dateStr}</strong>
                <span style="margin:0 6px;color:#cbd5e1;">•</span>
                <i class="fa-regular fa-clock" style="color:#0284c7;margin-right:4px;"></i><strong>${escapeHtml(resolveExactShiftDisplay(slotStr, appt, day))}</strong>
              </div>
            </div>
            <div style="display:flex;align-items:center;gap:6px;">
              <span style="background:#ecfdf5;color:#047857;border:1px solid #6ee7b7;font-weight:800;font-size:11.5px;padding:3px 10px;border-radius:20px;display:inline-flex;align-items:center;gap:4px;">
                <i class="fa-solid fa-circle-check" style="color:#10b981;"></i> ĐÃ KẾT THÚC
              </span>
              <button type="button" title="Xóa ca này khỏi lịch sử" onclick="deleteCompletedShift('${appt.code || ''}', ${appt.id || 'null'})" style="background:#fee2e2;color:#ef4444;border:1px solid #fca5a5;border-radius:50%;width:26px;height:26px;display:flex;align-items:center;justify-content:center;cursor:pointer;font-size:12px;transition:all .15s ease;">
                <i class="fa-solid fa-xmark"></i>
              </button>
            </div>
          </div>

          <div style="background:#f8fafc;border-radius:10px;padding:10px 14px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:12px;">
            <div style="display:flex;align-items:center;gap:10px;">
              <div style="width:36px;height:36px;border-radius:50%;background:#e0f2fe;color:#0284c7;display:flex;align-items:center;justify-content:center;font-size:15px;flex-shrink:0;">
                <i class="fa-solid fa-user-nurse"></i>
              </div>
              <div>
                <div style="font-size:13px;font-weight:800;color:#1e293b;">${escapeHtml(nurseName)}</div>
                <div style="font-size:11.5px;color:#64748b;">SĐT: ${escapeHtml(nursePhone)}</div>
              </div>
            </div>
            ${vitalsBadge}
          </div>

          <!-- KHỐI ĐÁNH GIÁ ĐỒNG BỘ RIÊNG BIỆT DÀNH CHO CA ĐÃ KẾT THÚC -->
          <div class="completed-shift-rating-section" style="padding-top:10px;border-top:1px dashed #e2e8f0;">
            ${isRated ? `
              <div class="pcs-rated-box">
                <div class="pcs-rated-info">
                  <div class="pcs-stars-group">
                    ${renderStarIcons(appt.rating)}
                  </div>
                  <span class="pcs-rating-score-badge">${appt.rating}/5★</span>
                  <span class="pcs-rated-quote" title="${escapeHtml(appt.review || appt.reviewText || 'Rất hài lòng')}">
                    "${escapeHtml(appt.review || appt.reviewText || 'Rất hài lòng')}"
                  </span>
                </div>
                <button type="button" class="btn-review-edit" data-code="${appt.code || ''}" data-nurse="${escapeHtml(nurseName || '')}" onclick="closeModal('completedShiftsModal'); openFeedbackModal(this.getAttribute('data-code'), this.getAttribute('data-nurse'))">
                  <i class="fa-solid fa-pen-to-square"></i> Đổi đánh giá
                </button>
              </div>
            ` : `
              <div class="pcs-unrated-box">
                <span class="pcs-ended-tag">
                  <i class="fa-regular fa-comment-dots"></i> Chưa gửi phản hồi ca trực
                </span>
                <button type="button" class="btn-rate-shift" data-code="${appt.code || ''}" data-nurse="${escapeHtml(nurseName || '')}" onclick="closeModal('completedShiftsModal'); openFeedbackModal(this.getAttribute('data-code'), this.getAttribute('data-nurse'))">
                  <i class="fa-solid fa-star"></i> Đánh giá ca trực này
                </button>
              </div>
            `}
          </div>
        </div>`;
    }).join('');
  }

  openModal('completedShiftsModal');
}
window.openCompletedShiftsModal = openCompletedShiftsModal;

async function deleteCompletedShift(code, id) {
  if (!confirm('Bạn có chắc chắn muốn xóa ca trực này khỏi lịch sử không?')) return;
  try {
    const url = code ? ('/api/appointments/code/' + encodeURIComponent(code)) : ('/api/appointments/' + id);
    const res = await fetch(url, { method: 'DELETE' });
    if (res.ok) {
      if (typeof showToast === 'function') showToast('Đã xóa ca trực thành công!', 'success');
      else alert('Đã xóa ca trực thành công!');
      if (typeof APPOINTMENTS_HISTORY !== 'undefined' && Array.isArray(APPOINTMENTS_HISTORY)) {
        APPOINTMENTS_HISTORY = APPOINTMENTS_HISTORY.filter(a => a.code !== code && (!id || String(a.id) !== String(id)));
        try { 
          localStorage.setItem('bbcare_appointments_db', JSON.stringify(APPOINTMENTS_HISTORY)); 
          if (typeof getApptStorageKey === 'function') {
            localStorage.setItem(getApptStorageKey(), JSON.stringify(APPOINTMENTS_HISTORY));
          }
          localStorage.setItem('bbcare_appointments_sync_trigger', String(Date.now()));
        } catch(_) {}
      }
      openCompletedShiftsModal();
      if (typeof renderProfilePage === 'function') renderProfilePage(true);
    } else {
      alert('Không thể xóa ca trực. Vui lòng thử lại!');
    }
  } catch(e) {
    console.error('Lỗi xóa ca trực:', e);
  }
}
window.deleteCompletedShift = deleteCompletedShift;

// Tự động dọn sạch rác cache localStorage phiên cũ
(function autoCleanTestApptCache() {
  try {
    const CLEAN_KEY = 'bbcare_clean_test_v20261105_r9';
    if (localStorage.getItem(CLEAN_KEY) !== 'done') {
      localStorage.removeItem('bbcare_live_nurse_request');
      localStorage.removeItem('bbcare_live_nurse_response');
      localStorage.removeItem('bbcare_staff_appointments');
      localStorage.removeItem('bbcare_appointments_db');
      localStorage.removeItem('bbcare_latest_booked_date');
      localStorage.setItem(CLEAN_KEY, 'done');
      console.log('>> Đã tự động dọn sạch bộ nhớ cache ca trực cũ!');
    }
  } catch(e) {}
})();

window.getAllCompletedShifts = getAllCompletedShifts;
window.isAutoEndedShift = isAutoEndedShift;
window.getDaysSinceEnded = getDaysSinceEnded;

function renderProfilePage(skipSync = false) {
  const area = $('profileScheduleArea');
  if(!area || typeof APPOINTMENTS_HISTORY === 'undefined') return;

  if (typeof loadStoredAppointments === 'function') {
    loadStoredAppointments();
  }
  const userAppts = typeof getUserAppointments === 'function' ? getUserAppointments() : APPOINTMENTS_HISTORY;

  let cancelledList = [];
  try {
    cancelledList = JSON.parse(localStorage.getItem('bbcare_cancelled_appt_codes') || '[]');
  } catch(_) {}
  // Bỏ chặn APP-101 và APP-102 vì đây là ca trực mẫu chính thức của Nguyễn Văn An
  cancelledList = cancelledList.filter(c => c !== 'app-101' && c !== 'app-102' && c !== '101' && c !== '102');

  const isCancelledStatus = (s, code, id, appt) => {
    const st = String(s || '').trim().toLowerCase();
    if (st === 'cancelled' || st === 'da_huy' || st === 'compensated' || st === 'rejected' || st === 'cancel') return true;

    // Kiểm tra xem gói có còn các buổi hoạt động không
    let sDays = appt ? appt.scheduleDays : null;
    if (appt && !sDays && appt.scheduleDaysJson) {
      try { sDays = JSON.parse(appt.scheduleDaysJson); } catch(_) {}
    }
    const hasActiveDays = Array.isArray(sDays) && sDays.some(d => {
      const dst = String(d.status || '').trim().toLowerCase();
      return dst !== 'cancelled' && dst !== 'da_huy' && dst !== 'cancel' && dst !== 'compensated';
    });

    if (appt) {
      const aSt = String(appt.status || '').trim().toLowerCase();
      if (aSt === 'cancelled' || aSt === 'da_huy' || aSt === 'rejected' || aSt === 'cancel') return true;
      if (aSt === 'refunded' || appt.refundStatus === 'PENDING' || appt.refundStatus === 'REFUNDED') {
        if (!hasActiveDays) return true;
      }
    }

    const c = (code || '').replace(/#/g, '').trim().toLowerCase();
    const cNoPrefix = c.replace(/^bk-/, '');
    const i = String(id || '').toLowerCase();
    if (!hasActiveDays) {
      if (c && (cancelledList.includes(c) || cancelledList.includes(cNoPrefix))) return true;
      if (i && cancelledList.includes(i)) return true;
      if (typeof localStorage !== 'undefined') {
        if (c && localStorage.getItem('bbcare_nurse_rejected_' + c) === 'true') return true;
        if (i && localStorage.getItem('bbcare_nurse_rejected_' + i) === 'true') return true;
      }
    }
    return false;
  };

  const countBadge = document.getElementById('completedShiftsCountBadge');
  if (countBadge && typeof getAllCompletedShifts === 'function') {
    const list = getAllCompletedShifts();
    countBadge.textContent = `(${list.length})`;
  }

  if (!skipSync && typeof syncAppointmentsFromSql === 'function' && !window.__isSyncingAppts) {
    window.__isSyncingAppts = true;
    syncAppointmentsFromSql().finally(() => {
      setTimeout(() => { window.__isSyncingAppts = false; }, 3000);
    });
  }

  // Tự động nhảy sang ngày có ca vừa đặt hoặc ngày người dùng vừa chọn trong phiên
  let rememberedDate = null;
  try { rememberedDate = sessionStorage.getItem('bbcare_active_prof_date'); } catch(_) {}
  const latestDate = (typeof localStorage !== 'undefined') ? localStorage.getItem('bbcare_latest_booked_date') : null;
  
  if (latestDate) {
    try { localStorage.removeItem('bbcare_latest_booked_date'); } catch(e) {}
    selectedProfDate = latestDate;
    try { sessionStorage.setItem('bbcare_active_prof_date', latestDate); } catch(_) {}
    const parts = latestDate.split('-');
    if (parts.length === 3) {
      profCalYear = parseInt(parts[0], 10);
      profCalMonth = parseInt(parts[1], 10) - 1;
    }
  } else if (selectedProfDate) {
    // Đã có selectedProfDate do người dùng click chọn hoặc điều hướng lịch
    const parts = String(selectedProfDate).split('-');
    if (parts.length === 3) {
      profCalYear = parseInt(parts[0], 10);
      profCalMonth = parseInt(parts[1], 10) - 1;
    }
  } else if (rememberedDate) {
    selectedProfDate = rememberedDate;
    const parts = rememberedDate.split('-');
    if (parts.length === 3) {
      profCalYear = parseInt(parts[0], 10);
      profCalMonth = parseInt(parts[1], 10) - 1;
    }
  } else {
    // Chưa từng chọn ngày nào: ưu tiên ca sắp tới của người dùng hoặc ngày hôm nay
    const todayStr = (typeof ymd === 'function') ? ymd(0) : new Date().toISOString().slice(0, 10);
    let bestDate = null;
    userAppts.forEach(a => {
      if (isCancelledStatus(a.status, a.code, a.id) && (!a.scheduleDays || !a.scheduleDays.length)) return;
      if (a.scheduleDays && a.scheduleDays.length) {
        a.scheduleDays.forEach(sd => {
          if (sd.status === 'CANCELLED' || sd.status === 'cancelled' || sd.status === 'da_huy') return;
          if (sd.date && !bestDate && sd.date >= todayStr) bestDate = sd.date;
        });
      } else if (a.dateStr && !bestDate && a.dateStr >= todayStr) {
        bestDate = a.dateStr;
      }
    });
    if (!bestDate) {
      const activeAppt = userAppts.find(a => !isCancelledStatus(a.status, a.code, a.id) || (a.scheduleDays && a.scheduleDays.length > 0));
      if (activeAppt) {
        bestDate = activeAppt.dateStr || (activeAppt.scheduleDays && activeAppt.scheduleDays[0] ? activeAppt.scheduleDays[0].date : null);
      }
    }
    selectedProfDate = bestDate || todayStr;
    try { sessionStorage.setItem('bbcare_active_prof_date', selectedProfDate); } catch(_) {}
    if (selectedProfDate) {
      const parts = selectedProfDate.split('-');
      if (parts.length === 3) {
        profCalYear = parseInt(parts[0], 10);
        profCalMonth = parseInt(parts[1], 10) - 1;
      }
    }
  }

  const pad = n => String(n).padStart(2, '0');
  const safeDmy = s => (typeof dmy === 'function' ? dmy(s) : (s ? s.split('-').reverse().join('/') : ''));
  const safeYmd = off => (typeof ymd === 'function' ? ymd(off) : '2026-10-10');

  // Luôn đồng bộ tháng/năm của cuốn lịch khớp với ngày đang chọn selectedProfDate
  if (selectedProfDate) {
    const selP = selectedProfDate.split('-');
    if (selP.length === 3) {
      profCalYear = parseInt(selP[0], 10);
      profCalMonth = parseInt(selP[1], 10) - 1;
    }
  }

  const dim = new Date(profCalYear, profCalMonth + 1, 0).getDate();
  const offset = (new Date(profCalYear, profCalMonth, 1).getDay() + 6) % 7; // T2 = 0

  // 1. TẠO MA TRẬN CUỐN LỊCH
  let calCells = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map(d => `<div class="pcal-dow ${d === 'CN' ? 'sunday' : ''}">${d}</div>`).join('');
  for(let i = 0; i < offset; i++) {
    calCells += `<div class="pcal-cell empty"></div>`;
  }

  const normDate = s => {
    if (!s) return '';
    const parts = s.split('-');
    if (parts.length === 3) {
      return `${parts[0]}-${String(parts[1]).padStart(2, '0')}-${String(parts[2]).padStart(2, '0')}`;
    }
    return s;
  };

  for(let d = 1; d <= dim; d++) {
    const curDateStr = `${profCalYear}-${pad(profCalMonth + 1)}-${pad(d)}`;
    
    // Tìm các ca có trong ngày này (Ca/buổi đã hủy biến mất hoàn toàn trên sổ lịch ngay lập tức)
    const apptsInDay = [];
    userAppts.forEach(appt => {
      const isFullCancelled = isCancelledStatus(appt.status, appt.code, appt.id, appt);
      if (isFullCancelled) return;

      if (appt.scheduleDays && appt.scheduleDays.length) {
        appt.scheduleDays.forEach(sd => {
          const isSdCancelled = (sd.status === 'CANCELLED' || sd.status === 'cancelled' || sd.status === 'da_huy');
          if (isSdCancelled) return;
          if (normDate(sd.date) === curDateStr) apptsInDay.push({ appt, day: sd });
        });
      } else if (normDate(appt.dateStr) === curDateStr) {
        if (!isCancelledStatus(appt.status, appt.code, appt.id, appt)) {
          apptsInDay.push({ appt, day: { status: appt.status, vitals: null } });
        }
      }
    });

    let cellColorClass = '';
    let pillBadge = '';
    if (apptsInDay.length > 0) {
      const isBooked = s => (s === 'UPCOMING' || s === 'upcoming' || s === 'CONFIRMED' || s === 'confirmed' || s === 'pending' || s === 'PENDING');

      const hasUpcoming = apptsInDay.some(x => {
        const slot = x.day?.slot || x.appt?.timeRange || x.appt?.time;
        const st = x.day?.status || x.appt?.status;
        return !isAutoEndedShift(curDateStr, slot, st) && isBooked(st);
      });

      const hasEnded = apptsInDay.some(x => {
        const slot = x.day?.slot || x.appt?.timeRange || x.appt?.time;
        const st = x.day?.status || x.appt?.status;
        return isAutoEndedShift(curDateStr, slot, st);
      });

      const diffDays = getDaysSinceEnded(curDateStr);

      if (hasUpcoming && hasEnded) {
        cellColorClass = 'cal-has-booked';
        pillBadge = `<span class="pcal-pill blue">${apptsInDay.length} ca</span>`;
      } else if (hasUpcoming) {
        cellColorClass = 'cal-has-booked';
        pillBadge = '<span class="pcal-pill blue">Đã đặt</span>';
      } else if (hasEnded) {
        cellColorClass = 'cal-has-done';
        pillBadge = '<span class="pcal-pill green">✓ Đã kết thúc</span>';
      }
    }

    const isSelected = curDateStr === normDate(selectedProfDate);
    const isToday = curDateStr === (typeof ymd === 'function' ? ymd(0) : '2026-10-14');

    const cellTooltip = curDateStr;
    const dayTimes = apptsInDay.map(x => resolveExactShiftDisplay(x.day?.slot || x.appt?.timeRange || x.appt?.time, x.appt, x.day)).filter(Boolean).join(", ");
    const fullCellTitle = dayTimes ? (cellTooltip + " • " + dayTimes) : cellTooltip;
    calCells += `
      <div class="pcal-cell ${cellColorClass} ${isSelected ? "selected" : ""} ${isToday ? "today" : ""}" onclick="selectProfDate('${curDateStr}')" title="${fullCellTitle}">
        <span class="pcal-num">${d}</span>
        ${pillBadge}
      </div>
    `;
  }

  // 2. LỌC CHI TIẾT CÁC CA TRONG NGÀY ĐANG CHỌN (selectedProfDate - Ca hủy hoặc đã hoàn tiền không xuất hiện trên sổ lịch)
  const selectedDayAppts = [];
  const cleanSelectedDate = normDate(selectedProfDate);
  userAppts.forEach(appt => {
    const isFullCancelled = isCancelledStatus(appt.status, appt.code, appt.id, appt);
    if (isFullCancelled) return;

    if (appt.scheduleDays && appt.scheduleDays.length) {
      appt.scheduleDays.forEach(sd => {
        const isSdCancelled = (sd.status === 'CANCELLED' || sd.status === 'cancelled' || sd.status === 'da_huy');
        if (isSdCancelled) return;
        if (normDate(sd.date) === cleanSelectedDate) selectedDayAppts.push({ appt, day: sd });
      });
    } else if (normDate(appt.dateStr) === cleanSelectedDate) {
      if (!isCancelledStatus(appt.status, appt.code, appt.id, appt)) {
        selectedDayAppts.push({ appt, day: { status: appt.status, label: appt.time, vitals: appt.vitals || null, dayIndex: 1 } });
      }
    }
  });

  const dayVitals = selectedDayAppts.find(x => (x.day && x.day.vitals))?.day?.vitals ||
                    selectedDayAppts.find(x => (x.appt && x.appt.vitals))?.appt?.vitals || null;

  let dayDetailsHtml = '';
  if (!selectedDayAppts.length) {
    dayDetailsHtml = `
      <div class="pcs-empty-card">
        <div class="pcs-empty-icon"><i class="fa-regular fa-calendar-plus"></i></div>
        <h4>Ngày ${safeDmy(selectedProfDate)} chưa có ca trực</h4>
        <p>Quý khách có thể đặt ca điều dưỡng chăm sóc sức khỏe, thay băng hoặc theo dõi sinh hiệu tận nhà cho ngày này.</p>
        <button type="button" class="btn btn-primary" onclick="bookForSpecificDate('${selectedProfDate}')" style="margin-top:14px;padding:12px 24px">
          <i class="fa-solid fa-plus"></i> Đặt Ca Y Tá Cho Ngày ${safeDmy(selectedProfDate)}
        </button>
      </div>
    `;
  } else {
    dayDetailsHtml = selectedDayAppts.map(({ appt, day }) => {
      const isDayCancelled = (day.status === 'CANCELLED' || day.status === 'cancelled' || day.status === 'DA_HUY');
      const isApptCancelled = (appt.status === 'CANCELLED' || appt.status === 'cancelled' || appt.status === 'DA_HUY');
      const isCancelled = isApptCancelled || isDayCancelled;

      const isPending = appt.status === 'pending' || appt.status === 'PENDING';
      const apptDateStr = day.date || appt.dateStr || appt.appointmentDate || (typeof ymd === 'function' ? ymd(0) : '2026-10-14');
      const todayStr = typeof ymd === 'function' ? ymd(0) : '2026-10-14';
      const curHour = new Date().getHours();
      
      let endHour = 12; // Mặc định ca sáng hết lúc 12:00
      const timeStr = (appt.timeRange || appt.time || appt.timeSlot || '').toLowerCase();
      if (timeStr.includes('chiều') || timeStr.includes('17:00') || timeStr.includes('13:00')) {
        endHour = 17;
      } else if (timeStr.includes('tối') || timeStr.includes('21:00') || timeStr.includes('18:00')) {
        endHour = 21;
      } else if (timeStr.includes('24h') || timeStr.includes('trọn gói')) {
        endHour = 23;
      }

      const isPastShift = (apptDateStr < todayStr) || (apptDateStr === todayStr && curHour >= endHour);
      const isShiftEnded = isPastShift || (day.status === 'COMPLETED' || appt.status === 'COMPLETED' || appt.status === 'shift_ended');

      let statusBadge = '';
      if (isCancelled) {
        statusBadge = '<span class="pcs-badge-status cancelled"><i class="fa-solid fa-circle-xmark"></i> ĐÃ HỦY CA</span>';
      } else if (isShiftEnded) {
        statusBadge = '<span class="pcs-badge-status" style="background:#ecfdf5;color:#047857;border:1.5px solid #6ee7b7;font-weight:800;padding:3px 9px;border-radius:12px;"><i class="fa-solid fa-circle-check" style="color:#10b981;"></i> ĐÃ KẾT THÚC</span>';
      } else if (isPending) {
        statusBadge = '<span class="pcs-badge-status" style="background:#fef3c7;color:#b45309;border:1px solid #fde68a;font-weight:800;padding:3px 9px;border-radius:12px;"><i class="fa-solid fa-hourglass-half"></i> CHỜ TIẾP NHẬN</span>';
      } else if (apptDateStr === todayStr) {
        statusBadge = '<span class="pcs-badge-status" style="background:#ecfdf5;color:#047857;border:1px solid #6ee7b7;font-weight:800;padding:3px 9px;border-radius:12px;"><i class="fa-solid fa-spinner fa-spin" style="color:#10b981;"></i> ĐANG TRỰC</span>';
      } else {
        statusBadge = '<span class="pcs-badge-status booked" style="padding:3px 9px;border-radius:12px;"><i class="fa-regular fa-clock"></i> SẮP TRỰC</span>';
      }

      
      const nId = (day.nurseId && day.nurseId !== 'auto' && day.nurseId !== 'none') ? String(day.nurseId).toLowerCase() : '';
      let nurseObj = null;
      if (nId && typeof NURSES_DATABASE !== 'undefined' && Array.isArray(NURSES_DATABASE)) {
        nurseObj = NURSES_DATABASE.find(n => n.id && n.id.toLowerCase() === nId);
      }
      if (!nurseObj && nId && typeof STAFF_NURSES_LIST !== 'undefined' && Array.isArray(STAFF_NURSES_LIST)) {
        nurseObj = STAFF_NURSES_LIST.find(n => (n.key && n.key.toLowerCase() === nId) || (n.id && n.id.toLowerCase() === nId));
      }

      let nurseName = day.nurseName;
      if (nurseObj) {
        nurseName = nurseObj.fullName || nurseObj.name || nurseName;
      }
      if (!nurseName || nurseName.includes('?') || nurseName === 'auto' || nurseName.includes('Chờ') || nurseName.includes('phân công')) {
        nurseName = (appt.nurse && appt.nurse.fullName) || appt.nurseName || 'Chờ điều phối';
      }
      if (typeof fixVietnameseEncoding === 'function') nurseName = fixVietnameseEncoding(nurseName);

      let nursePhone = day.nursePhone;
      if (nurseObj && nurseObj.phone) nursePhone = nurseObj.phone;
      if (!nursePhone || nursePhone.includes('Hotline') || nursePhone.length < 8) {
        nursePhone = (appt.nurse && appt.nurse.phone) || appt.nursePhone || 'Hotline 0905 123 456';
      }

      let nurseTitle = day.nurseTitle;
      if (nurseObj && (nurseObj.specialty || nurseObj.spec || nurseObj.title)) {
        nurseTitle = nurseObj.specialty || nurseObj.spec || nurseObj.title;
      }
      if (!nurseTitle || nurseTitle.includes('?')) {
        nurseTitle = (appt.nurse && (appt.nurse.specialty || appt.nurse.title)) || appt.nurseTitle || 'Đội ngũ Điều dưỡng BBCare';
      }
      if (typeof fixVietnameseEncoding === 'function') nurseTitle = fixVietnameseEncoding(nurseTitle);

      const nurseAvatar = nurseObj ? (nurseObj.avatar || '') : (day.nurseAvatar || '');
      const rawSlot = day.slot || appt.timeRange || appt.time || appt.timeSlot || appt.duration;
      const nurseTime = resolveExactShiftDisplay(rawSlot, appt, day);
      const sessionLabel = (day.dayIndex && appt.totalDays && appt.totalDays > 1) ? ` <span style="font-size:12px;background:#e0f2fe;color:#0369a1;padding:2px 8px;border-radius:12px;font-weight:800;margin-left:6px">Buổi ${day.dayIndex}/${appt.totalDays}</span>` : '';

      let patientName = appt.patientName || appt.name;
      if (!patientName && appt.patient) {
        patientName = (typeof appt.patient === 'object') ? appt.patient.name : appt.patient;
      }
      if (!patientName && typeof currentCustomerData !== 'undefined' && currentCustomerData) {
        patientName = currentCustomerData.patientName || currentCustomerData.name;
      }
      if (!patientName && typeof getCurrentUserName === 'function') {
        patientName = getCurrentUserName();
      }
      if (!patientName && typeof localStorage !== 'undefined') {
        patientName = localStorage.getItem('bbcare_user_name') || localStorage.getItem('loggedUserName') || '';
      }
      if (!patientName || patientName.includes('?') || patientName === 'Bệnh nhân') {
        const isAn = (typeof isDefaultDemoUser === 'function') ? isDefaultDemoUser() : false;
        patientName = isAn ? 'Nguyễn Văn An' : ((typeof getCurrentUserName === 'function' ? getCurrentUserName() : '') || (typeof localStorage !== 'undefined' ? (localStorage.getItem('bbcare_user_name') || localStorage.getItem('bbcare_client_name') || '') : '') || 'Khách hàng BBCare');
      }
      if (typeof fixVietnameseEncoding === 'function') patientName = fixVietnameseEncoding(patientName);

      const cleanCodeId = (appt.code || '').replace(/[^a-zA-Z0-9_-]/g, '');
      return `
        <div class="pcs-card" data-testid="appt-card-${cleanCodeId}">
          <!-- 1. HEADER CA TRỰC GỌN GÀNG: MÃ, TÊN DỊCH VỤ, GIỜ VÀ TRẠNG THÁI -->
          <div class="pcs-head">
            <div class="pcs-title-row">
              <span class="pcs-code" data-testid="appt-code-${cleanCodeId}">${appt.code}</span>
              <h4 class="pcs-service-title">${escapeHtml(appt.service)}${sessionLabel}</h4>
              <span class="pcs-time-badge-top">
                <i class="fa-regular fa-clock"></i> ${escapeHtml(nurseTime)}
              </span>
              <span class="pcs-patient-badge" style="font-size:11.5px;color:#0369a1;background:#f0f9ff;border:1px solid #bae6fd;padding:2px 8px;border-radius:6px;font-weight:750;display:inline-flex;align-items:center;gap:4px;" title="Người nhận chăm sóc">
                <i class="fa-solid fa-user" style="font-size:9.5px;color:#0284c7;"></i> BN: ${escapeHtml(patientName)}
              </span>
            </div>
            <div style="display:flex;align-items:center;gap:8px;">
              <div data-testid="appt-status-${cleanCodeId}">${statusBadge}</div>
              ${isShiftEnded ? `
                <button type="button" title="Xóa ca đã qua này khỏi lịch" onclick="deleteCompletedShift('${appt.code || ''}', ${appt.id || 'null'})" style="background:#fee2e2;color:#ef4444;border:1px solid #fca5a5;border-radius:50%;width:26px;height:26px;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;font-size:12px;transition:all .15s ease;">
                  <i class="fa-solid fa-xmark"></i>
                </button>
              ` : ''}
            </div>
          </div>

          <!-- TẦNG 1: QUẢN TRỊ TOÀN BỘ GÓI (CHỈ HIỂN THỊ KHI GÓI > 1 BUỔI) -->
          ${(((appt.totalDays && appt.totalDays > 1) || (appt.scheduleDays && appt.scheduleDays.length > 1)) && !isCancelled) ? `
            <div class="pcs-package-badge-actions" style="margin:8px 0 12px;padding:8px 12px;background:#f8fafc;border:1px dashed #cbd5e1;border-radius:10px;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;">
              <span style="font-size:12px;color:#334155;font-weight:750;"><i class="fa-solid fa-layer-group" style="color:#0284c7;"></i> Quản lý toàn bộ gói (${appt.totalDays || appt.scheduleDays.length} buổi):</span>
              <div style="display:flex;gap:6px;align-items:center;">
                ${!(appt.status === 'COMPLETED' || appt.status === 'shift_ended' || (appt.scheduleDays && appt.scheduleDays.every(s => (s.status === 'completed' || (s.date && s.date < todayStr))))) ? `
                  <button type="button" class="btn-action-appt" style="padding:5px 12px;font-size:11.5px;font-weight:750;background:#0284c7;color:#fff;border:none;border-radius:7px;cursor:pointer;display:inline-flex;align-items:center;gap:4px;box-shadow:0 2px 5px rgba(2,132,199,0.25);" onclick="openEditEntirePackageModal('${appt.code}')" title="Dời đồng loạt các ngày hoặc lùi ngày bắt đầu gói">
                    <i class="fa-solid fa-repeat"></i> Đổi Lịch Cả Gói
                  </button>
                  <button type="button" class="btn-action-appt" style="padding:5px 12px;font-size:11.5px;font-weight:750;background:#fee2e2;border:1px solid #f87171;color:#b91c1c;border-radius:7px;cursor:pointer;display:inline-flex;align-items:center;gap:4px;" onclick="openCancelEntirePackageModal('${appt.code}')" title="Hủy toàn bộ hợp đồng gói và yêu cầu hoàn tiền các buổi chưa đi">
                    <i class="fa-solid fa-ban"></i> Hủy Toàn Bộ Gói
                  </button>
                ` : `
                  <span style="font-size:11.5px;color:#059669;font-weight:750;background:#ecfdf5;border:1px solid #a7f3d0;padding:4px 9px;border-radius:7px;display:inline-flex;align-items:center;gap:4px;"><i class="fa-solid fa-circle-check"></i> Toàn bộ gói đã hoàn tất</span>
                `}
              </div>
            </div>
          ` : ''}

          <!-- 2. MỤC Y TÁ GỌN GÀNG, BỎ CHỮ THỪA (TẦNG 2: THAO TÁC THEO Y TÁ) -->
          <div class="pcs-nurse-highlight-box">
            <div class="nurse-highlight-avatar" style="overflow:hidden;border-radius:50%;width:48px;height:48px;border:2px solid #bae6fd;display:flex;align-items:center;justify-content:center;background:#e0f2fe;flex-shrink:0;">
              ${nurseAvatar ? `<img src="${nurseAvatar}" style="width:100%;height:100%;object-fit:cover;" onerror="this.outerHTML='<i class=\'fa-solid fa-user-nurse\'></i>'">` : `<i class="fa-solid fa-user-nurse" style="font-size:22px;color:#0284c7;"></i>`}
            </div>
            <div class="nurse-highlight-details">
              <div class="nurse-highlight-badge"><i class="fa-solid fa-user-nurse"></i> Điều dưỡng phụ trách ngày ${safeDmy(apptDateStr)}</div>
              <h3 class="nurse-highlight-name">${escapeHtml(typeof fixVietnameseEncoding === "function" ? fixVietnameseEncoding(nurseName) : nurseName)}</h3>
              <div class="nurse-highlight-sub">${escapeHtml(typeof fixVietnameseEncoding === "function" ? fixVietnameseEncoding(nurseTitle) : nurseTitle)}</div>
              <div class="nurse-highlight-contact" style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:6px;">
                <span class="nurse-phone-badge-text"><i class="fa-solid fa-phone" style="font-size:11px;"></i> SĐT: <strong>${escapeHtml(nursePhone)}</strong></span>
                <button type="button" class="btn-action-appt" onclick="openCustomerChatWithNurse('${nId}', '${escapeHtml(nurseName)}', '${escapeHtml(nursePhone)}')" style="padding:3px 9px;font-size:11px;font-weight:750;background:#eff6ff;border:1px solid #bfdbfe;color:#1d4ed8;border-radius:6px;cursor:pointer;display:inline-flex;align-items:center;gap:4px;" title="Nhắn tin trực tiếp với Điều dưỡng phụ trách">
                  <i class="fa-solid fa-comments"></i> Chat Với Y Tá
                </button>
                ${!isCancelled && !isShiftEnded ? `
                  <button type="button" class="btn-action-appt" onclick="openRequestChangeNurseModal('${appt.code}', ${day.dayIndex || 1}, '${nId}', '${escapeHtml(nurseName)}')" style="padding:3px 9px;font-size:11px;font-weight:750;background:#fffbeb;border:1px solid #fde68a;color:#b45309;border-radius:6px;cursor:pointer;display:inline-flex;align-items:center;gap:4px;" title="Gia đình không ưng hoặc y tá bận? Staff sẽ gán y tá khác, giữ nguyên lịch">
                    <i class="fa-solid fa-user-pen"></i> Đổi Y Tá Khác
                  </button>
                ` : ''}
              </div>
            </div>
          </div>

          <!-- 3. NÚT THAO TÁC GỌN GÀNG & ĐÁNH GIÁ CA TRỰC (TẦNG 3: THAO TÁC TRÊN TỪNG BUỔI LẺ) -->
          <div class="pcs-actions-row">
            ${isCancelled ? `
              <span style="font-size:12px;color:#dc2626;font-weight:700;display:inline-flex;align-items:center;gap:5px;">
                <i class="fa-solid fa-ban"></i> Đã hủy ca trực
              </span>
              <button type="button" class="btn-rate-shift" data-testid="btn-rate-shift-${cleanCodeId}" data-code="${appt.code || ''}" data-nurse="${escapeHtml(nurseName || '')}" onclick="openFeedbackModal(this.getAttribute('data-code'), this.getAttribute('data-nurse'))">
                <i class="fa-solid fa-star"></i> Đánh giá
              </button>
            ` : `
              <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
                ${(appt.changeShiftRequest && appt.changeShiftRequest.status === 'PENDING_NURSE') ? `
                  <span style="background:#fef3c7;border:1.5px solid #fde68a;color:#b45309;font-size:11.5px;font-weight:800;padding:3px 10px;border-radius:12px;display:inline-flex;align-items:center;gap:5px;">
                    <i class="fa-solid fa-clock-rotate-left"></i> Chờ ĐD xác nhận đổi: ${escapeHtml(appt.changeShiftRequest.requestedSlot || '')} (${appt.changeShiftRequest.requestedDate ? safeDmy(appt.changeShiftRequest.requestedDate) : ''})
                  </span>
                ` : (appt.changeShiftRequest && appt.changeShiftRequest.status === 'REJECTED') ? `
                  <span style="background:#fef2f2;border:1.5px solid #fecaca;color:#b91c1c;font-size:11.5px;font-weight:800;padding:3px 10px;border-radius:12px;display:inline-flex;align-items:center;gap:5px;">
                    <i class="fa-solid fa-circle-exclamation"></i> ĐD bận, không thể đổi sang giờ này
                  </span>
                ` : isShiftEnded ? `
                  ${(appt.rating && appt.rating > 0) ? `
                    <div class="pcs-rated-box" data-testid="appt-rated-box-${cleanCodeId}" style="margin:0;padding:4px 8px;">
                      <div class="pcs-rated-info">
                        <div class="pcs-stars-group">${renderStarIcons(appt.rating)}</div>
                        <span class="pcs-rating-score-badge">${appt.rating}/5★</span>
                      </div>
                    </div>
                  ` : `
                    <span class="pcs-ended-tag"><i class="fa-solid fa-circle-check"></i> Ca trực đã hoàn thành</span>
                  `}
                ` : `
                  <span style="font-size:12px;color:#0284c7;font-weight:700;"><i class="fa-regular fa-calendar-check"></i> Ca trực sắp tới</span>
                `}
              </div>
              <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
                ${((appt.totalDays && appt.totalDays > 1) || (appt.scheduleDays && appt.scheduleDays.length > 1)) ? `
                  ${!isShiftEnded ? `
                    <button type="button" class="btn-action-appt btn-edit-appt" data-testid="btn-open-edit-${cleanCodeId}" style="padding:6px 12px;font-size:12px;font-weight:750;background:#f0f9ff;border:1.5px solid #bae6fd;color:#0284c7;border-radius:8px;cursor:pointer;display:inline-flex;align-items:center;gap:5px;" onclick="openEditSingleSessionModal('${appt.code}', '${apptDateStr}', ${day.dayIndex || 1})" title="Chỉ đổi ngày/giờ cho riêng buổi này">
                      <i class="fa-solid fa-clock-rotate-left"></i> Đổi Buổi Này
                    </button>
                  ` : ''}
                  ${isShiftEnded ? `
                    <button type="button" class="btn-rate-shift" data-testid="btn-rate-shift-${cleanCodeId}" data-code="${appt.code || ''}" data-nurse="${escapeHtml(nurseName || '')}" onclick="openFeedbackModal(this.getAttribute('data-code'), this.getAttribute('data-nurse'))">
                      <i class="fa-solid fa-star"></i> ${appt.rating ? 'Đổi đánh giá' : 'Đánh giá buổi này'}
                    </button>
                  ` : `
                    <button type="button" class="btn-action-appt btn-cancel-appt" data-testid="btn-open-cancel-${cleanCodeId}" style="padding:6px 14px;font-size:12px;font-weight:750;background:#fee2e2;border:1px solid #fca5a5;color:#dc2626;border-radius:8px;cursor:pointer;" onclick="openCancelSingleSessionModal('${appt.code}', ${day.dayIndex || 1}, '${apptDateStr}')">
                      <i class="fa-solid fa-ban"></i> Hủy Buổi Này
                    </button>
                  `}
                ` : `
                  ${!isShiftEnded ? `
                    <button type="button" class="btn-action-appt btn-edit-appt" data-testid="btn-open-edit-${cleanCodeId}" style="padding:6px 12px;font-size:12px;font-weight:750;background:#f0f9ff;border:1.5px solid #bae6fd;color:#0284c7;border-radius:8px;cursor:pointer;display:inline-flex;align-items:center;gap:5px;" onclick="openEditAppointmentModal('${appt.code}')" title="Đổi giờ hoặc dời ngày trực">
                      <i class="fa-solid fa-clock-rotate-left"></i> Đổi Lịch / Đổi Giờ
                    </button>
                  ` : ''}
                  ${isShiftEnded ? `
                    <button type="button" class="btn-rate-shift" data-testid="btn-rate-shift-${cleanCodeId}" data-code="${appt.code || ''}" data-nurse="${escapeHtml(nurseName || '')}" onclick="openFeedbackModal(this.getAttribute('data-code'), this.getAttribute('data-nurse'))">
                      <i class="fa-solid fa-star"></i> ${appt.rating ? 'Đổi đánh giá' : 'Đánh giá ca trực'}
                    </button>
                  ` : `
                    <button type="button" class="btn-action-appt btn-cancel-appt" data-testid="btn-open-cancel-${cleanCodeId}" style="padding:6px 14px;font-size:12px;font-weight:750;background:#fee2e2;border:1px solid #fca5a5;color:#dc2626;border-radius:8px;cursor:pointer;" onclick="openCancelAppointmentModal('${appt.code}')">
                      <i class="fa-solid fa-ban"></i> Hủy Ca
                    </button>
                  `}
                `}
              </div>
            `}
          </div>
        </div>
      `;
    }).join('');
  }

  // 3. RENDER TỔNG THỂ DẠNG CUỐN LỊCH VÀ CHI TIẾT
  area.innerHTML = `
    <div class="prof-calendar-layout">
      <!-- CỘT TRÁI: CUỐN LỊCH ĐỂ BÀN / SỔ LỊCH CHĂM SÓC -->
      <div class="pcal-desk-book">
        <!-- NẸP GÁY SỔ LỊCH KIM LOẠI SANG TRỌNG -->
        <div class="pcal-binder-strip">
          <span class="binder-ring"></span>
          <span class="binder-ring"></span>
          <span class="binder-ring"></span>
          <span class="binder-ring"></span>
          <span class="binder-ring"></span>
          <span class="binder-ring"></span>
        </div>

        <!-- HEADER TRANG LỊCH -->
        <div class="pcal-month-head">
          <div class="pcal-head-top">
            <span class="pcal-badge-hdr"><i class="fa-solid fa-book-medical"></i> SỔ LỊCH CHĂM SÓC</span>
            <div style="display:flex;align-items:center;gap:6px;">
              <input type="date" value="${normDate(selectedProfDate)}" onchange="selectProfDate(this.value)" title="Chọn ngày cụ thể" style="padding:2px 8px;border-radius:6px;border:1px solid #bae6fd;background:#fff;font-size:11.5px;font-weight:700;color:#0284c7;cursor:pointer;">
              <button type="button" class="pcal-today-btn" onclick="gotoTodayProfCal()"><i class="fa-solid fa-clock-rotate-left"></i> Hôm nay</button>
            </div>
          </div>
          <div class="pcal-month-nav">
            <button type="button" class="pcal-nav-btn" onclick="changeProfCalMonth(-1)" title="Tháng trước">&lt;</button>
            <div class="pcal-month-title">THÁNG ${profCalMonth + 1} / ${profCalYear}</div>
            <button type="button" class="pcal-nav-btn" onclick="changeProfCalMonth(1)" title="Tháng sau">&gt;</button>
          </div>
        </div>

        <!-- MA TRẬN CÁC NGÀY TRONG THÁNG -->
        <div class="pcal-grid">
          ${calCells}
        </div>

        <!-- CHÚ THÍCH MÀU SẮC RÕ RÀNG (LEGEND) -->
        <div class="pcal-legend-box">
          <div class="pcal-legend-row">
            <div class="pcal-legend-item">
              <span class="pcal-color-box blue"></span>
              <span><strong>Màu Xanh Dương:</strong> Ca đã đặt / Sắp trực</span>
            </div>
            <div class="pcal-legend-item">
              <span class="pcal-color-box green"></span>
              <span><strong>Màu Xanh Lá:</strong> Ca đã hoàn thành</span>
            </div>
            <div class="pcal-legend-item">
              <span class="pcal-color-box white"></span>
              <span><strong>Màu Trắng:</strong> Ngày trống lịch</span>
            </div>
          </div>
          <div class="pcal-legend-hint">

          </div>
        </div>
      </div>

      <!-- CỘT PHẢI: BẢNG CHI TIẾT NGÀY ĐƯỢC CHỌN (NHẬT KÝ CA TRỰC) -->
      <div class="pcal-details-panel">
        <div class="pcs-panel-head">
          <div style="display:flex;align-items:center;gap:14px;flex-wrap:wrap">
            <div class="pcs-panel-icon"><i class="fa-solid fa-calendar-check"></i></div>
            <div>
              <div class="pcs-title-vitals-row">
                <h3 class="pcs-panel-title">
                  Nhật Ký Chăm Sóc: Ngày ${safeDmy(selectedProfDate)}
                  
                </h3>

              </div>
              <p class="pcs-panel-subtitle" style="margin:2px 0 0;font-size:12.5px;color:#64748b;">Chi tiết điều dưỡng & thời gian ca trực.</p>
            </div>
          </div>
          <div class="pcs-head-count-badge">
            ${selectedDayAppts.length} ca trực
          </div>
        </div>

        <div class="pcal-details-body">
          ${dayDetailsHtml}
        </div>
      </div>
    </div>
  `;

  renderUserEquipmentList();
}

/* =========================================================
   QUẢN LÝ TỦ THIẾT BỊ & ĐƠN THUỐC / TPCN (PROFILE & STORE TABS)
========================================================= */
let currentEquipFilter = 'all';

function switchStoreMainTab(tab) {
  const btnCatalog = $('storeMainTabCatalog');
  const btnHistory = $('storeMainTabHistory');
  const panelCatalog = $('storeCatalogArea');
  const panelHistory = $('storeHistoryArea');

  if (tab === 'catalog') {
    if (btnCatalog) btnCatalog.classList.add('active');
    if (btnHistory) btnHistory.classList.remove('active');
    if (panelCatalog) { panelCatalog.style.display = 'block'; panelCatalog.classList.add('active'); }
    if (panelHistory) { panelHistory.style.display = 'none'; panelHistory.classList.remove('active'); }
  } else {
    if (btnCatalog) btnCatalog.classList.remove('active');
    if (btnHistory) btnHistory.classList.add('active');
    if (panelCatalog) { panelCatalog.style.display = 'none'; panelCatalog.classList.remove('active'); }
    if (panelHistory) { panelHistory.style.display = 'block'; panelHistory.classList.add('active'); }
    renderUserEquipmentList();
  }
}

function switchProfileMainTab(tab) {
  const btnSchedule = $('profTabBtnSchedule');
  const btnEquip = $('profTabBtnEquipment');
  const panelSchedule = $('profileScheduleArea');
  const panelEquip = $('profileEquipmentArea');

  if (tab === 'schedule') {
    if (btnSchedule) btnSchedule.classList.add('active');
    if (btnEquip) btnEquip.classList.remove('active');
    if (panelSchedule) { panelSchedule.style.display = 'block'; panelSchedule.classList.add('active'); }
    if (panelEquip) { panelEquip.style.display = 'none'; panelEquip.classList.remove('active'); }
  } else {
    if (btnSchedule) btnSchedule.classList.remove('active');
    if (btnEquip) btnEquip.classList.add('active');
    if (panelSchedule) { panelSchedule.style.display = 'none'; panelSchedule.classList.remove('active'); }
    if (panelEquip) { panelEquip.style.display = 'block'; panelEquip.classList.add('active'); }
    renderUserEquipmentList();
  }
}

function filterUserEquipment(filterType, el) {
  currentEquipFilter = filterType;
  document.querySelectorAll('.equip-ftab').forEach(b => {
    if (b.getAttribute('data-filter') === filterType) b.classList.add('active');
    else b.classList.remove('active');
  });
  renderUserEquipmentList();
}

function isRentalOrder(x) {
  if (!x) return false;
  const t = String(x.type || x.orderType || '').toUpperCase();
  const c = String(x.orderId || x.orderCode || x.code || '').toUpperCase();
  const title = String(x.title || x.notes || x.note || '').toLowerCase();
  return t === 'RENT' || t === 'RENTAL' || c.includes('RNT') || title.includes('thuê');
}

function isRentalReturned(x) {
  if (!x) return false;
  const st = String(x.status || '').toUpperCase();
  const retSt = String(x.returnStatus || '').toUpperCase();
  const reason = String(x.returnReason || '').toLowerCase();
  if (st === 'RETURNED' || retSt === 'CONFIRMED' || reason.includes('hoàn cọc') || reason.includes('nghiệm thu')) return true;
  if (st === 'COMPLETED' && (x.earlyReturn || retSt === 'CONFIRMED' || reason.includes('hoàn cọc') || reason.includes('nghiệm thu') || (x.refundAmount && x.refundAmount > 0))) return true;
  return false;
}

function isActiveRentOrder(x) {
  return isRentalOrder(x) && !isRentalReturned(x);
}

function isBuyOrder(x) {
  if (!x) return false;
  if (isRentalOrder(x)) return false;
  const t = String(x.type || x.orderType || '').toUpperCase();
  const c = String(x.orderId || x.orderCode || x.code || '').toUpperCase();
  return t === 'BUY' || c.includes('BUY') || !isRentalOrder(x);
}

function isTpcnOrder(x) {
  if (!x) return false;
  const it = String(x.itemType || '').toLowerCase();
  const title = String(x.title || x.notes || x.note || '').toLowerCase();
  return it === 'tpcn' || title.includes('tpcn') || title.includes('glucosamine') || title.includes('ginkgo') || title.includes('omega') || title.includes('vitamin') || title.includes('bổ não');
}

// =========================================================
// QUẢN LÝ ĐÁNH GIÁ SẢN PHẨM & THIẾT BỊ (PRODUCT REVIEWS)
// =========================================================
const DEFAULT_PRODUCT_REVIEWS = [
  {
    id: 'REV-101',
    productId: 'p_oxy_machine',
    orderId: '#RNT-2026-101',
    productTitle: 'Máy Tạo Oxy 5 Lít Yuwell 7F-5D',
    customerName: 'Bác Nguyễn Văn An',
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
    rating: 5,
    tags: ['💯 Hàng chính hãng chuẩn y tế', '✨ Hàng mới chính hãng'],
    comment: 'Sản phẩm date xa, tem mác chính hãng rõ ràng. Mẹ tôi dùng đều đặn khớp gối đỡ đau nhức khi đi lại.',
    reviewDate: '07/11/2026',
    img: '/uploads/Screenshot_2026-10-14_084650_1791942441805.png'
  }
];


// =========================================================
// HELPER SO KHỚP SẢN PHẨM & ĐÁNH GIÁ ĐỒNG BỘ
// =========================================================
function isProductReviewMatch(productNeedle, review) {
  if (!productNeedle || !review) return false;
  const pId = String(review.productId || '').toLowerCase().trim();
  const rTitle = String(review.productTitle || '').toLowerCase().trim();
  const needle = String(productNeedle).toLowerCase().trim();

  if (pId && (pId === needle || needle.includes(pId) || pId.includes(needle))) return true;

  const cleanNeedle = needle.replace(/\[.*?\]/g, '').replace(/\(.*?\)/g, '').replace(/[^a-z0-9àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/g, ' ').replace(/\s+/g, ' ').trim();
  const cleanRTitle = rTitle.replace(/\[.*?\]/g, '').replace(/\(.*?\)/g, '').replace(/[^a-z0-9àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/g, ' ').replace(/\s+/g, ' ').trim();

  if (cleanNeedle && cleanRTitle) {
    if (cleanNeedle.includes(cleanRTitle) || cleanRTitle.includes(cleanNeedle)) return true;
    const keyPhrases = ['máy hút dịch', 'bình oxi', 'spo2', 'oxy 5 lít', 'giường y tế', 'nhiệt kế', 'nước muối', 'glucosamine', 'bơm tiêm'];
    for (const kp of keyPhrases) {
      if (cleanNeedle.includes(kp) && cleanRTitle.includes(kp)) return true;
    }
  }
  return false;
}

function renderEquipRatingSection(item, cleanTitle, typeLabel = 'Thiết Bị') {
  const hasRated = (item.rating != null && item.rating > 0);
  const orderKey = item.orderId || item.code || item.id || '';
  const prodKey = item.productId || '';
  const escapedTitle = escapeHtml(cleanTitle).replace(/'/g, "\\'");
  const escapedImg = (item.img || '').replace(/'/g, "\\'");

  if (hasRated) {
    const starsHtml = [1, 2, 3, 4, 5].map(starNum => {
      return `<i class="fa-solid fa-star" style="color:${starNum <= item.rating ? '#f59e0b' : '#cbd5e1'};font-size:12px;"></i>`;
    }).join('');

    return `
      <div style="margin-top:10px;padding:8px 12px;background:#fffbeb;border:1px solid #fef3c7;border-radius:10px;display:flex;align-items:center;justify-content:space-between;gap:8px;">
        <div style="display:flex;align-items:center;gap:7px;min-width:0;">
          <div style="display:inline-flex;gap:1.5px;flex-shrink:0;">${starsHtml}</div>
          <div style="font-size:12px;color:#92400e;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
            <strong style="color:#b45309;">${item.rating}/5</strong>
            ${item.reviewText ? `<span style="color:#78350f;font-style:italic;margin-left:4px;">"${escapeHtml(item.reviewText.slice(0, 30))}${item.reviewText.length > 30 ? '...' : ''}"</span>` : ''}
          </div>
        </div>
        <button type="button" onclick="openProductReviewModal('${orderKey}', '${prodKey}', '${escapedTitle}', '${escapedImg}')" 
                style="background:#fff;color:#b45309;border:1px solid #fde68a;padding:3px 10px;border-radius:6px;font-size:11.5px;font-weight:750;cursor:pointer;flex-shrink:0;display:inline-flex;align-items:center;gap:4px;box-shadow:0 1px 2px rgba(0,0,0,0.03);transition:all 0.15s ease;"
                onmouseover="this.style.background='#fef3c7';" onmouseout="this.style.background='#fff';">
          <i class="fa-solid fa-pen" style="font-size:10px;"></i> Sửa
        </button>
      </div>
    `;
  }

  return `
    <div style="margin-top:10px;padding:8px 12px;background:#f8fafc;border:1px dashed #cbd5e1;border-radius:10px;display:flex;align-items:center;justify-content:space-between;gap:8px;">
      <div style="display:flex;align-items:center;gap:6px;">
        <div style="color:#cbd5e1;display:inline-flex;gap:2px;font-size:12px;">
          <i class="fa-regular fa-star"></i>
          <i class="fa-regular fa-star"></i>
          <i class="fa-regular fa-star"></i>
          <i class="fa-regular fa-star"></i>
          <i class="fa-regular fa-star"></i>
        </div>
        <span style="font-size:12px;color:#64748b;font-weight:600;">Chưa đánh giá</span>
      </div>
      <button type="button" onclick="openProductReviewModal('${orderKey}', '${prodKey}', '${escapedTitle}', '${escapedImg}')"
              style="background:#fff;color:#d97706;border:1px solid #fcd34d;padding:4px 12px;border-radius:6px;font-size:12px;font-weight:750;cursor:pointer;display:inline-flex;align-items:center;gap:4px;box-shadow:0 1px 2px rgba(0,0,0,0.04);transition:all 0.15s ease;"
              onmouseover="this.style.background='#fffbeb';this.style.borderColor='#f59e0b';" onmouseout="this.style.background='#fff';this.style.borderColor='#fcd34d';">
        <i class="fa-regular fa-star" style="font-size:11px;"></i> Đánh giá
      </button>
    </div>
  `;
}

function getAllProductReviews() {
  let reviews = [];
  try {
    const raw = localStorage.getItem('bbcare_all_product_reviews');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) reviews = parsed;
    }
  } catch(e) {}
  if (reviews.length === 0) {
    reviews = [...DEFAULT_PRODUCT_REVIEWS];
  }

  // TỰ ĐỘNG ĐỒNG BỘ ĐÁNH GIÁ CỦA NGƯỜI DÙNG TỪ USER_EQUIPMENT_ORDERS VÀO TẬP REVIEWS TOÀN CỤC
  if (typeof USER_EQUIPMENT_ORDERS !== 'undefined' && Array.isArray(USER_EQUIPMENT_ORDERS)) {
    const curUserName = localStorage.getItem('bbcare_user_name') || 'Quý khách hàng';
    USER_EQUIPMENT_ORDERS.forEach(order => {
      if (order && order.rating && Number(order.rating) > 0) {
        const orderKey = String(order.orderId || order.code || order.id || '');
        const exists = reviews.some(r => r.orderId && orderKey && (r.orderId === orderKey || r.orderId.replace(/#/g, '') === orderKey.replace(/#/g, '')));
        if (!exists) {
          reviews.unshift({
            id: 'REV-' + orderKey.replace(/#/g, ''),
            productId: order.productId || '',
            orderId: orderKey,
            productTitle: order.title || order.name || '',
            customerName: curUserName,
            rating: Number(order.rating),
            tags: order.reviewTags || ['✨ Thiết bị hoạt động tốt', '👍 Dịch vụ chu đáo'],
            comment: order.reviewText || 'Thiết bị hoạt động rất tốt, kỹ thuật viên hỗ trợ nhiệt tình, gia đình rất hài lòng.',
            reviewDate: order.reviewDate || 'Gần đây'
          });
        } else {
          const rItem = reviews.find(r => r.orderId && orderKey && (r.orderId === orderKey || r.orderId.replace(/#/g, '') === orderKey.replace(/#/g, '')));
          if (rItem) {
            rItem.rating = Number(order.rating);
            if (order.reviewText) rItem.comment = order.reviewText;
            if (order.reviewTags) rItem.tags = order.reviewTags;
          }
        }
      }
    });
  }

  return reviews;
}

function getProductRatingInfo(productIdOrTitle) {
  if (!productIdOrTitle) return { avgRating: 5.0, count: 12, reviews: [] };
  const all = getAllProductReviews();
  const needle = String(productIdOrTitle).toLowerCase().trim();
  const matched = all.filter(r => isProductReviewMatch(needle, r));

  if (matched.length === 0) {
    const pseudoCount = 10 + (Math.abs(needle.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0)) % 15);
    return { avgRating: 5.0, count: pseudoCount, reviews: [] };
  }

  const baseCount = 8;
  const baseScore = 5.0 * baseCount;
  const userSum = matched.reduce((acc, r) => acc + (Number(r.rating) || 5), 0);
  const totalCount = matched.length + baseCount;
  const avg = Math.round(((baseScore + userSum) / totalCount) * 10) / 10;
  return { avgRating: avg, count: totalCount, reviews: matched };
}

function openProductReviewModal(orderId, productId, title, img) {
  let item = null;
  const cleanId = String(orderId || '').replace(/#/g, '').trim().toLowerCase();
  if (typeof USER_EQUIPMENT_ORDERS !== 'undefined' && Array.isArray(USER_EQUIPMENT_ORDERS)) {
    item = USER_EQUIPMENT_ORDERS.find(x => {
      const xId = String(x.orderId || x.code || x.id || '').replace(/#/g, '').trim().toLowerCase();
      return xId === cleanId || xId.includes(cleanId) || cleanId.includes(xId);
    });
  }
  if (!item) {
    try {
      const raw = localStorage.getItem('bbcare_user_equipment_orders') || localStorage.getItem('bbcare_cart_history') || localStorage.getItem('bbcare_orders_db');
      if (raw) {
        const list = JSON.parse(raw);
        item = list.find(x => {
          const xId = String(x.orderId || x.code || x.id || '').replace(/#/g, '').trim().toLowerCase();
          return xId === cleanId || xId.includes(cleanId) || cleanId.includes(xId);
        });
      }
    } catch(e) {}
  }

  const prodTitle = title || (item && (item.title || item.productTitle || item.name)) || 'Sản phẩm BBCare';
  const prodImg = (img && !img.includes('photo-1584017911766')) ? img : ((item && item.img && !item.img.includes('photo-1584017911766')) ? item.img : '/uploads/Screenshot_2026-10-14_085150_1791942745173.png');
  const prodId = productId || (item && (item.productId || item.dbId || item.id)) || '';

  const modal = document.getElementById('productReviewModal');
  if (!modal) {
    console.warn('Không tìm thấy productReviewModal trong DOM');
    return;
  }

  const orderIdEl = document.getElementById('reviewModalOrderId');
  if (orderIdEl) orderIdEl.value = orderId || '';
  const prodIdEl = document.getElementById('reviewModalProductId');
  if (prodIdEl) prodIdEl.value = prodId;
  const prodTitleEl = document.getElementById('reviewModalProductTitle');
  if (prodTitleEl) prodTitleEl.value = prodTitle;
  const titleDisplay = document.getElementById('reviewModalProdTitle');
  if (titleDisplay) titleDisplay.textContent = prodTitle;
  const orderBadge = document.getElementById('reviewModalOrderCodeBadge');
  if (orderBadge) orderBadge.textContent = orderId ? `#${String(orderId).replace(/^#/, '')}` : '#BB-ORDER';
  const imgEl = document.getElementById('reviewModalProdImg');
  if (imgEl) imgEl.src = prodImg;

  // Nếu đơn hàng này đã từng đánh giá trước đó, điền lại
  const curRating = (item && item.rating) ? Number(item.rating) : 5;
  setReviewRatingStar(curRating);

  const commentInput = document.getElementById('reviewCommentInput');
  if (commentInput) {
    commentInput.value = (item && item.reviewText) ? item.reviewText : '';
  }

  // Khôi phục chip active nếu có
  const existingTags = (item && item.reviewTags) ? (Array.isArray(item.reviewTags) ? item.reviewTags : String(item.reviewTags).split(',')) : [];
  document.querySelectorAll('#reviewChipsContainer .review-chip').forEach(chip => {
    if (existingTags.length > 0) {
      if (existingTags.some(t => chip.textContent.includes(t.trim()))) {
        chip.classList.add('active');
      } else {
        chip.classList.remove('active');
      }
    } else {
      chip.classList.remove('active');
    }
  });
  if (existingTags.length === 0) {
    const chips = document.querySelectorAll('#reviewChipsContainer .review-chip');
    if (chips[0]) chips[0].classList.add('active');
    if (chips[1]) chips[1].classList.add('active');
  }

  modal.classList.add('open');
  modal.classList.add('active');
  modal.style.cssText = 'display:flex !important; position:fixed !important; inset:0 !important; z-index:999999 !important; background:rgba(15,23,42,0.72) !important; align-items:center !important; justify-content:center !important; padding:16px !important;';
  document.body.style.overflow = 'hidden';
}

function closeProductReviewModal() {
  const modal = document.getElementById('productReviewModal');
  if (modal) {
    modal.classList.remove('open');
    modal.classList.remove('active');
    modal.style.setProperty('display', 'none', 'important');
    document.body.style.overflow = '';
  }
}

function setReviewRatingStar(val) {
  const ratingInput = document.getElementById('reviewModalRatingVal');
  if (ratingInput) ratingInput.value = val;

  const stars = document.querySelectorAll('#reviewStarsInteractive .star-rate-item');
  stars.forEach((star, idx) => {
    if (idx < val) {
      star.style.color = '#eab308';
    } else {
      star.style.color = '#cbd5e1';
    }
  });

  const labelEl = document.getElementById('reviewRatingLabel');
  if (labelEl) {
    const labels = [
      '',
      '1/5 Sao - Rất thất vọng',
      '2/5 Sao - Chưa hài lòng',
      '3/5 Sao - Bình thường',
      '4/5 Sao - Hài lòng',
      '5/5 Sao - Tuyệt vời & Rất hài lòng'
    ];
    labelEl.textContent = labels[val] || `${val}/5 Sao`;
  }
}

function toggleReviewChip(el) {
  if (el) el.classList.toggle('active');
}

async function handleProductReviewSubmit(e) {
  if (e && e.preventDefault) e.preventDefault();

  const orderId = document.getElementById('reviewModalOrderId')?.value || '';
  const prodId = document.getElementById('reviewModalProductId')?.value || '';
  const prodTitle = document.getElementById('reviewModalProductTitle')?.value || 'Sản phẩm BBCare';
  const rating = Number(document.getElementById('reviewModalRatingVal')?.value || 5);
  const comment = document.getElementById('reviewCommentInput')?.value.trim() || '';

  const activeChips = Array.from(document.querySelectorAll('#reviewChipsContainer .review-chip.active')).map(c => c.textContent.trim());

  const curUserName = localStorage.getItem('bbcare_user_name') || 'Quý khách hàng';
  const curUserPhone = localStorage.getItem('bbcare_user_phone') || '';

  const now = new Date();
  const dateStr = `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()}`;

  // 1. Cập nhật vào list đánh giá toàn cục
  const allReviews = getAllProductReviews();
  const existingIdx = allReviews.findIndex(r => r.orderId === orderId);
  const reviewObj = {
    id: existingIdx >= 0 ? allReviews[existingIdx].id : ('REV-' + Date.now()),
    productId: prodId,
    orderId: orderId,
    productTitle: prodTitle,
    customerName: curUserName,
    customerPhone: curUserPhone,
    rating: rating,
    tags: activeChips,
    comment: comment || 'Chất lượng thiết bị và dịch vụ rất tốt, gia đình hài lòng.',
    reviewDate: dateStr
  };
  if (existingIdx >= 0) {
    allReviews[existingIdx] = reviewObj;
  } else {
    allReviews.unshift(reviewObj);
  }
  localStorage.setItem('bbcare_all_product_reviews', JSON.stringify(allReviews));

  // 2. Cập nhật vào đơn hàng USER_EQUIPMENT_ORDERS & storage
  if (typeof USER_EQUIPMENT_ORDERS !== 'undefined') {
    const item = USER_EQUIPMENT_ORDERS.find(x => x.orderId === orderId);
    if (item) {
      item.rating = rating;
      item.reviewText = reviewObj.comment;
      item.reviewTags = activeChips;
      item.reviewDate = dateStr;
    }
    if (typeof saveStoredEquipmentOrders === 'function') saveStoredEquipmentOrders();
  }

  // 3. Đồng bộ với SQL Server backend
  try {
    await fetch('/api/orders/' + encodeURIComponent(orderId) + '/rate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        rating: rating,
        reviewText: reviewObj.comment,
        reviewTags: activeChips.join(', ')
      })
    });
  } catch(err) {
    console.warn('Lỗi lưu rating lên SQL server:', err);
  }

  try {
    await fetch('/api/reviews', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customerName: curUserName,
        patientRole: 'Khách hàng đặt thiết bị/sản phẩm',
        serviceName: prodTitle,
        nurseName: 'KTV Kho BBCare',
        rating: rating,
        comment: reviewObj.comment,
        reviewDate: dateStr,
        verified: true
      })
    });
  } catch(err) {}

  // 4. Kích hoạt sự kiện để các tab khác (Staff, Storefront) tự động nhận đánh giá mới
  localStorage.setItem('bbcare_product_reviews_updated', String(Date.now()));
  localStorage.setItem('bbcare_order_status_updated_event', String(Date.now()));

  closeProductReviewModal();
  renderUserEquipmentList();
  renderProducts();
  if (typeof currentDetailProductId !== 'undefined' && currentDetailProductId) {
    renderProductDetailPage(currentDetailProductId);
  }

  if (typeof showToast === 'function') {
    showToast(`✓ Cảm ơn bạn đã gửi đánh giá ${rating}⭐ cho [${prodTitle}]!`, 'success');
  }
}

function renderUserEquipmentList() {
  const grids = [$('userEquipmentListGrid'), $('storeEquipmentListGrid')].filter(Boolean);
  if (!grids.length || typeof USER_EQUIPMENT_ORDERS === 'undefined') return;

  const allCount = USER_EQUIPMENT_ORDERS.length;
  const activeRentCount = USER_EQUIPMENT_ORDERS.filter(isActiveRentOrder).length;
  const returnedCount = USER_EQUIPMENT_ORDERS.filter(isRentalReturned).length;
  const tpcnCount = USER_EQUIPMENT_ORDERS.filter(isTpcnOrder).length;
  const buyCount = USER_EQUIPMENT_ORDERS.filter(x => isBuyOrder(x) && !isTpcnOrder(x)).length;

  document.querySelectorAll('.countEquipAll, #countEquipAll').forEach(el => el.innerText = allCount);
  document.querySelectorAll('.countEquipActiveRent, #countEquipActiveRent').forEach(el => el.innerText = activeRentCount);
  document.querySelectorAll('.countEquipReturned, #countEquipReturned').forEach(el => el.innerText = returnedCount);
  document.querySelectorAll('.countEquipTpcn, #countEquipTpcn').forEach(el => el.innerText = tpcnCount);
  document.querySelectorAll('.countEquipBuy, #countEquipBuy').forEach(el => el.innerText = buyCount);

  const badgeText = `${activeRentCount} đang thuê`;
  const badgeTabProf = $('profRentingBadge'); if (badgeTabProf) badgeTabProf.innerText = badgeText;
  const badgeTabStore = $('storeHistoryBadge'); if (badgeTabStore) badgeTabStore.innerText = badgeText;

  let list = USER_EQUIPMENT_ORDERS;
  if (currentEquipFilter === 'active_rent') {
    list = list.filter(isActiveRentOrder);
  } else if (currentEquipFilter === 'returned') {
    list = list.filter(isRentalReturned);
  } else if (currentEquipFilter === 'tpcn') {
    list = list.filter(isTpcnOrder);
  } else if (currentEquipFilter === 'purchased') {
    list = list.filter(x => isBuyOrder(x) && !isTpcnOrder(x));
  }

  if (!list.length) {
    const emptyHtml = `
      <div style="grid-column:1/-1;text-align:center;padding:50px 20px;background:#f8fafc;border-radius:14px;border:1.5px dashed #cbd5e1">
        <i class="fa-solid fa-box-open" style="font-size:40px;color:#94a3b8;margin-bottom:12px"></i>
        <h4 style="font-size:16px;font-weight:800;color:#334155">Chưa có mục nào trong danh mục này</h4>
        <p style="font-size:13px;color:#64748b;margin-top:4px">Quý khách có thể thuê thêm thiết bị y tế hoặc mua thực phẩm chức năng / thuốc tại cửa hàng.</p>
        <button type="button" class="btn btn-primary" onclick="switchStoreMainTab('catalog');navigateTo('storePage')" style="margin-top:14px;padding:9px 20px">
          <i class="fa-solid fa-store"></i> Đến Danh Mục Sản Phẩm & Thiết Bị
        </button>
      </div>
    `;
    grids.forEach(g => { g.innerHTML = emptyHtml; });
    return;
  }

  const cardsHtml = list.map(item => {
    const rawStatus = (item.status || '').toUpperCase();
    const isReturned = (rawStatus === 'RETURNED' || item.status === 'RETURNED');
    const isWaitingStaff = (item.returnStatus === 'WAITING_STAFF' || rawStatus === 'WAITING_RETURN');
    const isDelivering = (rawStatus === 'DELIVERING');
    const isPending = (rawStatus === 'PENDING' || rawStatus === 'PENDING_APPROVAL');
    const isActiveRent = (rawStatus === 'ACTIVE_RENT' || rawStatus === 'ACTIVE_RENTING');

    const cleanTitle = String(item.title || 'Thiết bị y tế').replace(/\[.*?\]/gs, '').replace(/\(Thuê thiết bị\)/gi, '').replace(/\(Đơn mua\)/gi, '').trim();
    const hasRated = (item.rating != null && item.rating > 0);

    if (item.type === 'RENT') {
      let statusBadge = '';
      let timeDesc = '';
      let transportAlert = '';

      if (isPending) {
        statusBadge = `<span class="equip-status-badge pending" style="background:#fef3c7;color:#b45309;border:1px solid #fde68a;font-weight:800;padding:4px 10px;border-radius:999px;display:inline-flex;align-items:center;gap:5px;"><i class="fa-solid fa-boxes-packing"></i> CHỜ XUẤT KHO & KIỂM TRA</span>`;
        timeDesc = `<span style="color:#b45309;font-weight:750;"><i class="fa-solid fa-clock-rotate-left"></i> Chờ bàn giao máy (Gói ${item.durationDays || 3} ngày)</span>`;
        transportAlert = `
          <div style="padding:6px 10px;border-radius:8px;background:#fffbeb;border:1px solid #fef3c7;margin-bottom:8px;font-size:11.5px;color:#92400e;"><i class="fa-solid fa-circle-info" style="color:#f59e0b;"></i> Đang chuẩn bị thiết bị xuất kho để bàn giao tận nhà.</div>
        `;
      } else if (isDelivering) {
        statusBadge = `<span class="equip-status-badge delivering" style="background:#e0f2fe;color:#0369a1;border:1px solid #bae6fd;font-weight:800;padding:4px 10px;border-radius:999px;display:inline-flex;align-items:center;gap:5px;"><i class="fa-solid fa-truck-fast"></i> ĐANG VẬN CHUYỂN TẬN NHÀ</span>`;
        timeDesc = `<span style="color:#0284c7;font-weight:750;"><i class="fa-solid fa-truck"></i> Đang trên đường giao (Gói ${item.durationDays || 3} ngày)</span>`;
        transportAlert = `
          <div style="padding:6px 10px;border-radius:8px;background:#f0f9ff;border:1px solid #e0f2fe;margin-bottom:8px;font-size:11.5px;color:#0369a1;"><i class="fa-solid fa-truck-fast" style="color:#0284c7;"></i> Kỹ thuật viên đang giao máy tận nhà cho quý khách.</div>
        `;
      } else if (isReturned) {
        statusBadge = `<span class="equip-status-badge returned" style="background:#dcfce7;color:#15803d;border:1px solid #86efac;font-weight:800;padding:4px 10px;border-radius:999px;display:inline-flex;align-items:center;gap:5px;"><i class="fa-solid fa-circle-check"></i> ĐÃ NGHIỆM THU & HOÀN CỌC</span>`;
        timeDesc = `<strong>${item.startDate} – ${item.endDate} (${item.durationDays} ngày)</strong>`;
        transportAlert = ''; // Đã nghiệm thu & hoàn cọc: Bỏ dòng chú thích dài dòng theo yêu cầu
      } else if (isWaitingStaff) {
        statusBadge = `<span class="equip-status-badge waiting" style="background:#ffedd5;color:#c2410c;border:1px solid #fed7aa;font-weight:800;padding:4px 10px;border-radius:999px;display:inline-flex;align-items:center;gap:5px;"><i class="fa-solid fa-triangle-exclamation"></i> ĐÃ BÁO THU HỒI SỚM</span>`;
        timeDesc = `<strong>${item.startDate} – ${item.endDate} (${item.durationDays} ngày)</strong>`;
        let refundMethodText = 'Tiền mặt tận nơi';
        if (item.returnRefundMethod === 'QR') refundMethodText = 'Mã VietQR';
        else if (item.returnRefundMethod === 'BANK') refundMethodText = `STK ${item.returnAccountNumber || ''} (${item.returnBankName || ''})`;

        transportAlert = `
          <div style="padding:9px 12px;border-radius:10px;background:#fff7ed;border:1px solid #fed7aa;margin-bottom:12px;font-size:12px;color:#c2410c;line-height:1.45;">
            <div style="display:flex;align-items:center;gap:6px;font-weight:750;margin-bottom:3px;">
              <i class="fa-solid fa-hourglass-half"></i> Đã gửi yêu cầu thu hồi sớm & hoàn cọc
            </div>
            <div style="color:#78350f;">
              ${item.returnReason ? `Lý do: <em>${escapeHtml(item.returnReason)}</em><br>` : ''}
              Nhận hoàn tiền: <strong>${refundMethodText}</strong>
            </div>
          </div>
        `;
      } else {
        // ACTIVE_RENT
        statusBadge = `<span class="equip-status-badge renting" style="background:#ecfdf5;color:#047857;border:1px solid #a7f3d0;font-weight:800;padding:4px 10px;border-radius:999px;display:inline-flex;align-items:center;gap:5px;"><i class="fa-solid fa-house-chimney-medical"></i> ĐANG THUÊ TẠI NHÀ</span>`;
        const extBadge = (item.extendedDays && Number(item.extendedDays) > 0) ? `<span style="font-size:11px;background:#e0f2fe;color:#0369a1;border:1px solid #bae6fd;padding:1px 7px;border-radius:6px;font-weight:750;margin-left:4px;">+Đã gia hạn ${item.extendedDays} ngày</span>` : '';
        timeDesc = `<strong>${item.startDate} – ${item.endDate} (${item.durationDays} ngày)</strong>${extBadge}`;
      }

      // Đánh giá thiết bị (Thiết kế mới thanh thoát, dễ nhìn)
      let ratingSection = '';
      if (isActiveRent || isReturned) {
        ratingSection = renderEquipRatingSection(item, cleanTitle, 'Thiết Bị');
      }

      return `
        <div class="equip-card ${isReturned ? 'returned' : 'renting'}">
          <div class="equip-card-top">
            <img src="${item.img}" alt="${escapeHtml(cleanTitle)}" class="equip-thumb-img" onerror="this.src='/uploads/Screenshot_2026-10-14_085150_1791942745173.png'">
            <div class="equip-info-head">
              <span class="equip-order-code">${item.orderId} · THUÊ THIẾT BỊ</span>
              <h4 class="equip-card-title">${escapeHtml(cleanTitle)}</h4>
            </div>
          </div>

          <div class="equip-meta-rows">
            <div class="equip-meta-row">
              <span>Thời gian thuê:</span>
              <div>${timeDesc}</div>
            </div>
            <div class="equip-meta-row">
              <span>Đơn giá thuê:</span>
              <strong>${fmt(item.dailyRate)} VNĐ / ngày</strong>
            </div>
            <div class="equip-meta-row">
              <span>Tiền cọc thiết bị:</span>
              <strong style="color:${isReturned ? '#15803d' : '#0284c7'};">
                ${(item.depositAmount || (item.deposit ? Number(String(item.deposit).replace(/[^0-9]/g, '')) : 2000000)).toLocaleString('vi-VN')} VNĐ
                ${isReturned ? '<span style="font-size:11px;color:#16a34a;font-weight:750;"> (Đã hoàn cọc 100%)</span>' : '<span style="font-size:11px;color:#0369a1;font-weight:600;"> (Hoàn 100% khi nghiệm thu)</span>'}
              </strong>
            </div>
            <div class="equip-meta-row">
              <span>Trạng thái:</span>
              ${statusBadge}
            </div>
          </div>

          ${transportAlert}

          ${ratingSection}

          <!-- NÚT THAO TÁC CỦA KHÁCH HÀNG -->
          ${isActiveRent && !isWaitingStaff ? `
            <div class="equip-client-actions" style="margin-top:10px;">
              <button type="button" class="btn-equip-req-return" onclick="openReturnRequestModal('${item.orderId}', 'RENT')" title="Báo thu hồi thiết bị trước khi hết hạn hợp đồng">
                <i class="fa-solid fa-rotate-left"></i> Yêu Cầu Thu Hồi Sớm
              </button>
              <button type="button" class="btn-equip-extend" onclick="extendRental('${item.orderId}')">
                <i class="fa-solid fa-calendar-plus"></i> Gia Hạn Thuê
              </button>
            </div>
          ` : (isWaitingStaff ? `
            <div class="equip-client-actions" style="margin-top:10px;">
              <button type="button" class="btn-equip-req-return" style="background:#fef3c7;border-color:#fde68a;color:#b45309;font-weight:700;width:100%;" disabled>
                <i class="fa-solid fa-hourglass-half"></i> Đã Gửi Báo Thu Hồi Sớm
              </button>
            </div>
          ` : '')}
        </div>
      `;
    } else {
      // ĐƠN MUA HÀNG (TPCN / THUỐC / DỤNG CỤ)
      const isTpcn = (item.itemType === 'tpcn');
      const isDelivered = (rawStatus === 'DELIVERED' || rawStatus === 'COMPLETED' || rawStatus === 'RETURNED');
      const isDelivering = (rawStatus === 'DELIVERING');
      const isPending = (rawStatus === 'PENDING' || rawStatus === 'PENDING_APPROVAL');

      let buyStatusBadge = '';
      if (isDelivering) {
        buyStatusBadge = `<span class="equip-status-badge delivering" style="background:#e0f2fe;color:#0369a1;border:1px solid #bae6fd;font-weight:800;padding:4px 10px;border-radius:999px;display:inline-flex;align-items:center;gap:5px;"><i class="fa-solid fa-truck-fast"></i> ĐANG GIAO HÀNG TẬN NHÀ</span>`;
      } else if (isPending) {
        buyStatusBadge = `<span class="equip-status-badge pending" style="background:#fef3c7;color:#b45309;border:1px solid #fde68a;font-weight:800;padding:4px 10px;border-radius:999px;display:inline-flex;align-items:center;gap:5px;"><i class="fa-solid fa-clock"></i> CHỜ DUYỆT XUẤT KHO</span>`;
      } else {
        buyStatusBadge = `<span class="equip-status-badge delivered" style="background:#dcfce7;color:#15803d;border:1px solid #86efac;font-weight:800;padding:4px 10px;border-radius:999px;display:inline-flex;align-items:center;gap:5px;"><i class="fa-solid fa-circle-check" style="color:#16a34a"></i> ĐÃ GIAO HÀNG TẬN NHÀ</span>`;
      }

      let buyRatingSection = '';
      if (isDelivered) {
        buyRatingSection = renderEquipRatingSection(item, cleanTitle, 'Sản Phẩm');
      }

      return `
        <div class="equip-card purchased">
          <div class="equip-card-top">
            <img src="${item.img}" alt="${escapeHtml(cleanTitle)}" class="equip-thumb-img" onerror="this.src='https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?auto=format&fit=crop&q=80&w=400'">
            <div class="equip-info-head">
              <span class="equip-order-code" style="background:${isTpcn ? '#dcfce7' : '#f1f5f9'};color:${isTpcn ? '#15803d' : '#334155'}">
                ${item.orderId} · ${isTpcn ? 'THỰC PHẨM CHỨC NĂNG' : 'THUỐC & DỤNG CỤ'}
              </span>
              <h4 class="equip-card-title">${escapeHtml(cleanTitle)}</h4>
              <div class="equip-serial-tag"><i class="fa-solid fa-tag"></i> Phân loại: <strong>${escapeHtml(item.categoryName || 'Sản phẩm mua')}</strong></div>
            </div>
          </div>

          <div class="equip-meta-rows">
            <div class="equip-meta-row">
              <span>Ngày mua / Đặt hàng:</span>
              <strong>${item.orderDate || '01/10/2026'}</strong>
            </div>
            <div class="equip-meta-row">
              <span>Đơn giá:</span>
              <strong>${fmt(item.unitPrice || item.totalPrice)} VNĐ</strong>
            </div>
            <div class="equip-meta-row">
              <span>Tổng thanh toán:</span>
              <strong style="color:var(--danger-red)">${fmt(item.totalPrice)} VNĐ</strong>
            </div>
            <div class="equip-meta-row">
              <span>Tình trạng đơn:</span>
              ${buyStatusBadge}
            </div>
          </div>

          ${buyRatingSection}

          ${(item.returnStatus === 'WAITING_STAFF' || item.earlyReturn) ? `
            <div style="padding:9px 12px;border-radius:10px;background:#fff7ed;border:1px solid #fed7aa;margin-bottom:10px;font-size:12px;color:#c2410c;line-height:1.45;">
              <div style="display:flex;align-items:center;gap:6px;font-weight:750;margin-bottom:3px;">
                <i class="fa-solid fa-hourglass-half"></i> Đã gửi yêu cầu đổi trả & hoàn tiền
              </div>
              <div style="color:#78350f;">
                ${item.returnReason ? `Lý do: <em>${escapeHtml(item.returnReason)}</em><br>` : ''}
                Nhận hoàn tiền: <strong>${item.returnRefundMethod === 'QR' ? 'Mã VietQR' : (item.returnRefundMethod === 'BANK' ? `STK ${item.returnAccountNumber || ''} (${item.returnBankName || ''})` : 'Tiền mặt tận nơi')}</strong>
              </div>
            </div>
          ` : ''}

          <div class="equip-client-actions" style="margin-top:10px; display:flex; gap:8px;">
            ${(isDelivered && item.returnStatus !== 'WAITING_STAFF' && !item.earlyReturn && !isReturned) ? `
              <button type="button" class="btn-equip-req-return" onclick="openReturnRequestModal('${item.orderId}', 'BUY')" style="flex:1; border:1px solid #cbd5e1; background:#ffffff; color:#475569; font-weight:700; font-size:12px; padding:7px 10px; border-radius:8px; cursor:pointer; display:inline-flex; align-items:center; justify-content:center; gap:5px;" title="Yêu cầu trả sản phẩm và nhận hoàn tiền">
                <i class="fa-solid fa-rotate-left"></i> Trả Sản Phẩm
              </button>
            ` : ''}
            <button type="button" class="btn-equip-req-return" onclick="buyAgain('${item.title}', ${item.unitPrice || item.totalPrice}, '${item.img}')" style="flex:1; width:auto;">
              <i class="fa-solid fa-cart-plus"></i> Mua Lại
            </button>
          </div>
        </div>
      `;
    }
  }).join('');

  grids.forEach(g => {
    g.innerHTML = cardsHtml;
  });
}

let currentReturnTargetOrderId = '';
let currentReturnTargetType = 'BUY';
let currentReturnProofBase64 = '';
let currentReturnRefundQrBase64 = '';

function openReturnRequestModal(orderId, type) {
  const item = USER_EQUIPMENT_ORDERS.find(x => x.orderId === orderId);
  if (!item) return;

  currentReturnTargetOrderId = orderId;
  currentReturnTargetType = type || (item.type === 'RENT' ? 'RENT' : 'BUY');
  currentReturnProofBase64 = '';

  const elTitle = document.getElementById('returnModalTitle');
  const elSubtitle = document.getElementById('returnModalSubtitle');
  const elImg = document.getElementById('returnModalImg');
  const elName = document.getElementById('returnModalItemName');
  const elMoney = document.getElementById('returnModalMoneyLabel');
  const elSelect = document.getElementById('returnReasonSelect');
  const elDetail = document.getElementById('returnReasonDetail');
  const elFileInput = document.getElementById('returnProofFileInput');
  const elDropzone = document.getElementById('returnProofDropzone');
  const elPreviewBox = document.getElementById('returnProofPreviewBox');
  const elPreviewImg = document.getElementById('returnProofImg');

  const isRent = (currentReturnTargetType === 'RENT');
  if (elTitle) elTitle.textContent = isRent ? 'Yêu Cầu Thu Hồi Sớm & Hoàn Cọc' : 'Yêu Cầu Trả Hàng & Hoàn Tiền';
  if (elSubtitle) elSubtitle.textContent = 'Mã đơn: ' + (item.orderId || '#ORD-');
  if (elImg) elImg.src = (item.img && !item.img.includes('photo-1584017911766')) ? item.img : '/uploads/Screenshot_2026-10-14_085150_1791942745173.png';
  if (elName) elName.textContent = item.title || 'Thiết bị / Sản phẩm';

  const depositAmt = (item.deposit && Number(item.deposit) > 0) ? Number(item.deposit) : (isRent ? 2000000 : Number(item.totalPrice || item.unitPrice || 0));
  if (elMoney) {
    elMoney.textContent = isRent ? `Tiền hoàn cọc dự kiến: ${fmt(depositAmt)}đ` : `Số tiền hoàn lại: ${fmt(item.totalPrice || 0)}đ`;
  }

  if (elSelect) {
    if (isRent) {
      elSelect.innerHTML = `
        <option value="khoi_benh">Người bệnh đã bình phục / đã xuất viện sớm</option>
        <option value="su_co">Máy móc gặp trục trặc kỹ thuật / báo lỗi</option>
        <option value="doi_may">Cần đổi sang dòng máy hoặc gói công suất khác</option>
        <option value="khong_nhu_cau">Gia đình không còn nhu cầu sử dụng tiếp</option>
        <option value="khac">Lý do khác</option>
      `;
    } else {
      elSelect.innerHTML = `
        <option value="san_pham_loi">Sản phẩm bị lỗi / hỏng hóc hoặc rách bao bì</option>
        <option value="sai_mau">Giao sai mẫu mã, quy cách so với đơn đặt</option>
        <option value="can_han">Sản phẩm cận hạn hoặc hết hạn sử dụng</option>
        <option value="khong_nhu_cau">Không còn nhu cầu sử dụng (chưa mở nắp)</option>
        <option value="khac">Lý do khác</option>
      `;
    }
  }

  if (elDetail) elDetail.value = '';
  if (elFileInput) elFileInput.value = '';
  if (elDropzone) elDropzone.style.display = 'block';
  if (elPreviewBox) elPreviewBox.style.display = 'none';
  if (elPreviewImg) elPreviewImg.src = '';

  currentReturnRefundQrBase64 = '';
  const elQrFileInput = document.getElementById('returnQrFileInput');
  const elQrDropzone = document.getElementById('returnQrDropzone');
  const elQrPreviewBox = document.getElementById('returnQrPreviewBox');
  const elQrPreviewImg = document.getElementById('returnQrPreviewImg');
  if (elQrFileInput) elQrFileInput.value = '';
  if (elQrDropzone) elQrDropzone.style.display = 'block';
  if (elQrPreviewBox) elQrPreviewBox.style.display = 'none';
  if (elQrPreviewImg) elQrPreviewImg.src = '';

  const cashRadio = document.querySelector('input[name="returnRefundMethod"][value="CASH"]');
  if (cashRadio) cashRadio.checked = true;
  toggleReturnRefundFields('CASH');

  if (typeof openModal === 'function') openModal('returnRequestModal');
}
window.openReturnRequestModal = openReturnRequestModal;

function handleReturnProofSelected(event) {
  const file = event.target.files && event.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = function(e) {
    currentReturnProofBase64 = e.target.result;
    const elDropzone = document.getElementById('returnProofDropzone');
    const elPreviewBox = document.getElementById('returnProofPreviewBox');
    const elPreviewImg = document.getElementById('returnProofImg');
    if (elPreviewImg) elPreviewImg.src = currentReturnProofBase64;
    if (elDropzone) elDropzone.style.display = 'none';
    if (elPreviewBox) elPreviewBox.style.display = 'inline-block';
  };
  reader.readAsDataURL(file);
}
window.handleReturnProofSelected = handleReturnProofSelected;

function removeReturnProofImage() {
  currentReturnProofBase64 = '';
  const elFileInput = document.getElementById('returnProofFileInput');
  const elDropzone = document.getElementById('returnProofDropzone');
  const elPreviewBox = document.getElementById('returnProofPreviewBox');
  const elPreviewImg = document.getElementById('returnProofImg');
  if (elFileInput) elFileInput.value = '';
  if (elPreviewImg) elPreviewImg.src = '';
  if (elPreviewBox) elPreviewBox.style.display = 'none';
  if (elDropzone) elDropzone.style.display = 'block';
}
window.removeReturnProofImage = removeReturnProofImage;

function toggleReturnRefundFields(val) {
  const bankFields = document.getElementById('returnBankFields');
  const qrFields = document.getElementById('returnQrFields');
  if (bankFields) bankFields.style.display = (val === 'BANK') ? 'grid' : 'none';
  if (qrFields) qrFields.style.display = (val === 'QR') ? 'block' : 'none';
}
window.toggleReturnRefundFields = toggleReturnRefundFields;

function handleReturnQrSelected(event) {
  const file = event.target.files && event.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = function(e) {
    currentReturnRefundQrBase64 = e.target.result;
    const elDropzone = document.getElementById('returnQrDropzone');
    const elPreviewBox = document.getElementById('returnQrPreviewBox');
    const elPreviewImg = document.getElementById('returnQrPreviewImg');
    if (elPreviewImg) elPreviewImg.src = currentReturnRefundQrBase64;
    if (elDropzone) elDropzone.style.display = 'none';
    if (elPreviewBox) elPreviewBox.style.display = 'inline-block';
  };
  reader.readAsDataURL(file);
}
window.handleReturnQrSelected = handleReturnQrSelected;

function removeReturnQrImage() {
  currentReturnRefundQrBase64 = '';
  const elFileInput = document.getElementById('returnQrFileInput');
  const elDropzone = document.getElementById('returnQrDropzone');
  const elPreviewBox = document.getElementById('returnQrPreviewBox');
  const elPreviewImg = document.getElementById('returnQrPreviewImg');
  if (elFileInput) elFileInput.value = '';
  if (elPreviewImg) elPreviewImg.src = '';
  if (elPreviewBox) elPreviewBox.style.display = 'none';
  if (elDropzone) elDropzone.style.display = 'block';
}
window.removeReturnQrImage = removeReturnQrImage;

function executeSubmitReturnRequest() {
  if (!currentReturnTargetOrderId) return;
  const item = USER_EQUIPMENT_ORDERS.find(x => x.orderId === currentReturnTargetOrderId);
  if (!item) return;

  const sel = document.getElementById('returnReasonSelect');
  const reasonText = (sel && sel.options[sel.selectedIndex]) ? sel.options[sel.selectedIndex].text : 'Khách yêu cầu đổi trả';
  const detail = (document.getElementById('returnReasonDetail')?.value || '').trim();
  const fullReason = detail ? `${reasonText} (${detail})` : reasonText;

  const refundMethod = document.querySelector('input[name="returnRefundMethod"]:checked')?.value || 'CASH';
  const bankName = document.getElementById('returnBankName')?.value || 'MB';
  const accNum = (document.getElementById('returnAccountNumber')?.value || '').trim();

  item.returnStatus = 'WAITING_STAFF';
  item.earlyReturn = true;
  item.returnReason = fullReason;
  item.returnProofImg = currentReturnProofBase64 || null;
  item.returnRefundMethod = refundMethod;
  item.returnBankName = (refundMethod === 'BANK') ? bankName : null;
  item.returnAccountNumber = (refundMethod === 'BANK') ? accNum : null;
  item.returnRefundQrImage = (refundMethod === 'QR') ? (currentReturnRefundQrBase64 || null) : null;

  // Gửi API báo thu hồi / trả hàng về SQL Server
  try {
    fetch('/api/orders/early-return', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        orderCode: currentReturnTargetOrderId,
        reason: fullReason,
        refundMethod: refundMethod,
        bankName: (refundMethod === 'BANK') ? bankName : '',
        accountNumber: (refundMethod === 'BANK') ? accNum : '',
        proofImage: currentReturnProofBase64 || '',
        refundQrImage: (refundMethod === 'QR') ? (currentReturnRefundQrBase64 || '') : ''
      })
    }).then(r => r.json()).then(res => {
      console.log('>> Đã gửi yêu cầu đổi trả / thu hồi lên SQL Server:', res);
      localStorage.setItem('bbcare_order_status_updated_event', String(Date.now()));
    }).catch(err => console.warn('Lỗi gửi API đổi trả:', err));
  } catch(e) {}

  if (typeof saveStoredEquipmentOrders === 'function') saveStoredEquipmentOrders();
  renderUserEquipmentList();

  if (typeof closeModal === 'function') closeModal('returnRequestModal');
  const isRent = (currentReturnTargetType === 'RENT');
  showToast(isRent ? `Đã gửi yêu cầu thu hồi sớm [${item.title}]! KTV sẽ liên hệ để thu hồi & hoàn cọc.` : `Đã gửi yêu cầu trả hàng [${item.title}]! Nhân viên sẽ liên hệ để nhận lại sản phẩm.`, 'success');
}
window.executeSubmitReturnRequest = executeSubmitReturnRequest;

function requestReturnEquipment(orderId) {
  openReturnRequestModal(orderId, 'RENT');
}
window.requestReturnEquipment = requestReturnEquipment;

// ========================================================
// HỆ THỐNG GIA HẠN THUÊ THIẾT BỊ CHUYÊN NGHIỆP BBCARE
// ========================================================
let currentExtendingOrderId = null;
let currentExtendingDays = 7;

function parseExtendDdMmYyyy(str) {
  if (!str) return new Date();
  const parts = String(str).trim().split('/');
  if (parts.length === 3) {
    const d = parseInt(parts[0], 10);
    const m = parseInt(parts[1], 10) - 1;
    const y = parseInt(parts[2], 10);
    if (!isNaN(d) && !isNaN(m) && !isNaN(y)) {
      return new Date(y, m, d);
    }
  }
  const dt = new Date(str);
  return isNaN(dt.getTime()) ? new Date() : dt;
}

function formatExtendDdMmYyyy(dt) {
  const d = String(dt.getDate()).padStart(2, '0');
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const y = dt.getFullYear();
  return `${d}/${m}/${y}`;
}

function openExtendRentalModal(orderId) {
  const item = USER_EQUIPMENT_ORDERS.find(x => x.orderId === orderId);
  if (!item) {
    showToast('Không tìm thấy thông tin đơn hàng thuê!', 'error');
    return;
  }

  currentExtendingOrderId = orderId;
  currentExtendingDays = 7;

  const cleanTitle = String(item.title || 'Thiết bị y tế').replace(/\[.*?\]/gs, '').trim();
  const dailyRate = Number(item.dailyRate) || 0;

  // Điền dữ liệu vào Modal
  const elOrderCode = document.getElementById('extModalOrderCode');
  const elImg = document.getElementById('extModalImg');
  const elTitle = document.getElementById('extModalTitle');
  const elDailyRate = document.getElementById('extModalDailyRate');
  const elCurrentPeriod = document.getElementById('extModalCurrentPeriod');
  const elCustomInput = document.getElementById('extCustomDaysInput');

  if (elOrderCode) elOrderCode.textContent = item.orderId || '#RNT-';
  if (elImg) elImg.src = (item.img && !item.img.includes('photo-1584017911766')) ? item.img : '/uploads/Screenshot_2026-10-14_085150_1791942745173.png';
  if (elTitle) elTitle.textContent = cleanTitle;
  if (elDailyRate) elDailyRate.textContent = `${fmt(dailyRate)} VNĐ / ngày`;
  if (elCurrentPeriod) {
    elCurrentPeriod.textContent = `${item.startDate || '--'} – ${item.endDate || '--'} (${item.durationDays || 3} ngày)`;
  }
  if (elCustomInput) elCustomInput.value = '7';

  // Active nút +7 ngày
  document.querySelectorAll('#extQuickDaysGroup .btn-ext-quick').forEach(btn => {
    const d = parseInt(btn.getAttribute('data-days'), 10);
    if (d === 7) {
      btn.style.borderColor = '#0284c7';
      btn.style.background = '#e0f2fe';
      btn.style.color = '#0369a1';
    } else {
      btn.style.borderColor = '#cbd5e1';
      btn.style.background = '#fff';
      btn.style.color = '#334155';
    }
  });

  // Mặc định chọn VietQR
  const radioQr = document.querySelector('input[name="extPaymentMethod"][value="VIETQR"]');
  if (radioQr) radioQr.checked = true;
  toggleExtPaymentMethod('VIETQR');

  updateExtendRentalPreview();

  if (typeof openModal === 'function') {
    openModal('extendRentalModal');
  } else {
    const m = document.getElementById('extendRentalModal');
    if (m) m.style.display = 'flex';
  }
}
window.openExtendRentalModal = openExtendRentalModal;

function extendRental(orderId) {
  openExtendRentalModal(orderId);
}
window.extendRental = extendRental;

function selectExtendDays(days) {
  currentExtendingDays = parseInt(days, 10) || 7;
  const elCustomInput = document.getElementById('extCustomDaysInput');
  if (elCustomInput) elCustomInput.value = currentExtendingDays;

  document.querySelectorAll('#extQuickDaysGroup .btn-ext-quick').forEach(btn => {
    const d = parseInt(btn.getAttribute('data-days'), 10);
    if (d === currentExtendingDays) {
      btn.style.borderColor = '#0284c7';
      btn.style.background = '#e0f2fe';
      btn.style.color = '#0369a1';
    } else {
      btn.style.borderColor = '#cbd5e1';
      btn.style.background = '#fff';
      btn.style.color = '#334155';
    }
  });

  updateExtendRentalPreview();
}
window.selectExtendDays = selectExtendDays;

function onExtendDaysCustomInput(val) {
  let num = parseInt(val, 10);
  if (isNaN(num) || num <= 0) num = 1;
  if (num > 365) num = 365;
  currentExtendingDays = num;

  document.querySelectorAll('#extQuickDaysGroup .btn-ext-quick').forEach(btn => {
    const d = parseInt(btn.getAttribute('data-days'), 10);
    if (d === currentExtendingDays) {
      btn.style.borderColor = '#0284c7';
      btn.style.background = '#e0f2fe';
      btn.style.color = '#0369a1';
    } else {
      btn.style.borderColor = '#cbd5e1';
      btn.style.background = '#fff';
      btn.style.color = '#334155';
    }
  });

  updateExtendRentalPreview();
}
window.onExtendDaysCustomInput = onExtendDaysCustomInput;

function updateExtendRentalPreview() {
  if (!currentExtendingOrderId) return;
  const item = USER_EQUIPMENT_ORDERS.find(x => x.orderId === currentExtendingOrderId);
  if (!item) return;

  const days = Math.max(1, parseInt(currentExtendingDays, 10) || 1);
  const dailyRate = Number(item.dailyRate) || 0;
  const fee = days * dailyRate;

  // Tính ngày hết hạn mới
  let curEnd = parseExtendDdMmYyyy(item.endDate);
  let newEnd = new Date(curEnd.getFullYear(), curEnd.getMonth(), curEnd.getDate());
  newEnd.setDate(newEnd.getDate() + days);
  const newEndDateStr = formatExtendDdMmYyyy(newEnd);

  const curTotalDays = Number(item.durationDays) || 3;
  const newTotalDays = curTotalDays + days;

  const elNewEndDate = document.getElementById('extModalNewEndDate');
  const elTotalDays = document.getElementById('extModalTotalDays');
  const elCalcDetail = document.getElementById('extModalCalcDetail');
  const elFeeTotal = document.getElementById('extModalFeeTotal');
  const elBtnSubmit = document.getElementById('btnSubmitExtendRental');

  if (elNewEndDate) elNewEndDate.textContent = `${newEndDateStr} (+${days} ngày)`;
  if (elTotalDays) elTotalDays.textContent = `${newTotalDays} ngày (Ban đầu: ${curTotalDays} ngày)`;
  if (elCalcDetail) elCalcDetail.textContent = `${days} ngày × ${fmt(dailyRate)}đ`;
  if (elFeeTotal) elFeeTotal.textContent = `${fmt(fee)}đ`;
  if (elBtnSubmit) elBtnSubmit.innerHTML = `<i class="fa-solid fa-check"></i> Xác Nhận Gia Hạn (${fmt(fee)}đ)`;

  // Cập nhật VietQR Code
  const cleanOrderCode = String(item.orderId || 'DON').replace(/[^a-zA-Z0-9]/g, '');
  const transferNote = `GIAHAN ${cleanOrderCode}`;
  const elNote = document.getElementById('extTransferNote');
  if (elNote) elNote.textContent = transferNote;

  const qrUrl = `https://api.vietqr.io/image/970422-0935472678-compact2.jpg?amount=${fee}&addInfo=${encodeURIComponent(transferNote)}&accountName=NGUYEN%20QUOC%20BAO`;
  const elQrImg = document.getElementById('extVietQrImg');
  if (elQrImg) elQrImg.src = qrUrl;
}
window.updateExtendRentalPreview = updateExtendRentalPreview;

let _payosExtendPollTimer = null;

function stopPayOSExtendPolling() {
  if (_payosExtendPollTimer) {
    clearInterval(_payosExtendPollTimer);
    _payosExtendPollTimer = null;
  }
}
window.stopPayOSExtendPolling = stopPayOSExtendPolling;

function startPayOSExtendPolling() {
  stopPayOSExtendPolling();
  if (!currentExtendingOrderId) return;
  const item = USER_EQUIPMENT_ORDERS.find(x => x.orderId === currentExtendingOrderId);
  if (!item) return;

  const cleanCode = String(item.orderId || '').replace(/[^a-zA-Z0-9]/g, '');

  _payosExtendPollTimer = setInterval(async () => {
    try {
      const res = await fetch('/api/payment/payos/check-status/' + encodeURIComponent(cleanCode));
      if (res.ok) {
        const data = await res.json();
        if (data && data.paid) {
          stopPayOSExtendPolling();
          const statusText = document.getElementById('extPayOSStatusText');
          if (statusText) {
            statusText.innerHTML = '<span style="color:#16a34a; font-weight:800;"><i class="fa-solid fa-circle-check"></i> Chuyển khoản thành công! PayOS đã ghi nhận.</span>';
          }
          setTimeout(() => {
            completeExtendRentalSuccess('VIETQR', 'PAID');
          }, 800);
        }
      }
    } catch(e) {}
  }, 2200);
}
window.startPayOSExtendPolling = startPayOSExtendPolling;

async function checkPayOSExtendNow() {
  if (!currentExtendingOrderId) return;
  const item = USER_EQUIPMENT_ORDERS.find(x => x.orderId === currentExtendingOrderId);
  if (!item) return;

  const cleanCode = String(item.orderId || '').replace(/[^a-zA-Z0-9]/g, '');
  const btn = document.getElementById('btnCheckPayOSNow');
  if (btn) btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Đang kiểm tra...';

  try {
    const res = await fetch('/api/payment/payos/check-status/' + encodeURIComponent(cleanCode));
    if (res.ok) {
      const data = await res.json();
      if (data && data.paid) {
        stopPayOSExtendPolling();
        completeExtendRentalSuccess('VIETQR', 'PAID');
        return;
      }
    }
  } catch(e) {}

  // Thông báo xác nhận nếu PayOS chưa nhận hoặc đang test chuyển khoản
  const confirmMock = confirm(`Hệ thống PayOS đang lắng nghe chuyển khoản cho hợp đồng #${item.orderId}.\n\nBạn đã chuyển khoản thành công qua ứng dụng ngân hàng chưa?\nBấm OK để hoàn tất kích hoạt hạn thuê mới và đồng bộ sang Staff.`);
  if (confirmMock) {
    try {
      await fetch('/api/payment/payos/mark-paid/' + encodeURIComponent(cleanCode), { method: 'POST' });
    } catch(e) {}
    stopPayOSExtendPolling();
    completeExtendRentalSuccess('VIETQR', 'PAID');
  } else {
    if (btn) btn.innerHTML = '<i class="fa-solid fa-rotate"></i> Kiểm tra PayOS ngay';
  }
}
window.checkPayOSExtendNow = checkPayOSExtendNow;

function submitExtendRentalCash() {
  completeExtendRentalSuccess('CASH', 'UNPAID');
}
window.submitExtendRentalCash = submitExtendRentalCash;

function completeExtendRentalSuccess(method, paymentStatus) {
  stopPayOSExtendPolling();
  if (!currentExtendingOrderId) return;
  const item = USER_EQUIPMENT_ORDERS.find(x => x.orderId === currentExtendingOrderId);
  if (!item) return;

  const days = Math.max(1, parseInt(currentExtendingDays, 10) || 1);
  const dailyRate = Number(item.dailyRate) || 0;
  const fee = days * dailyRate;

  // Tính lại ngày kết thúc mới
  let curEnd = parseExtendDdMmYyyy(item.endDate);
  let newEnd = new Date(curEnd.getFullYear(), curEnd.getMonth(), curEnd.getDate());
  newEnd.setDate(newEnd.getDate() + days);
  const newEndDateStr = formatExtendDdMmYyyy(newEnd);

  // Cập nhật dữ liệu thiết bị
  item.durationDays = (Number(item.durationDays) || 3) + days;
  item.endDate = newEndDateStr;
  item.totalPrice = (Number(item.totalPrice) || 0) + fee;
  item.extendedDays = (Number(item.extendedDays) || 0) + days;
  item.extensionFee = (Number(item.extensionFee) || 0) + fee;
  item.extensionPaymentMethod = method;
  item.extensionPaymentStatus = paymentStatus;

  const cleanTitle = String(item.title || 'Thiết bị y tế').replace(/\[.*?\]/gs, '').trim();

  // Gọi API lưu về SQL Server backend
  try {
    fetch('/api/orders/extend-rental', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        orderCode: item.orderId || item.code || item.id,
        additionalDays: days,
        additionalAmount: fee,
        paymentMethod: method,
        paymentStatus: paymentStatus
      })
    }).catch(e => console.warn('Sync extend error:', e));
  } catch (e) {}

  // Lưu vào localStorage và đồng bộ Staff Storage
  if (typeof saveStoredEquipmentOrders === 'function') {
    saveStoredEquipmentOrders(USER_EQUIPMENT_ORDERS);
  }

  // Đóng Modal & Cập nhật danh sách hiển thị
  if (typeof closeModal === 'function') {
    closeModal('extendRentalModal');
  } else {
    const m = document.getElementById('extendRentalModal');
    if (m) m.style.display = 'none';
  }

  if (typeof renderUserEquipmentList === 'function') {
    renderUserEquipmentList();
  }

  const methodLabel = (method === 'CASH') ? 'Thanh toán sau' : 'Chuyển khoản VietQR (PayOS)';
  showToast(`Đã gia hạn thuê thành công thêm ${days} ngày cho [${cleanTitle}]! Hạn trả máy mới: ${newEndDateStr} (${methodLabel}).`, 'success');
}
window.completeExtendRentalSuccess = completeExtendRentalSuccess;
window.submitExtendRental = submitExtendRentalCash;

function toggleExtPaymentMethod(method) {
  const optQr = document.getElementById('extPayOptionVietQr');
  const optCash = document.getElementById('extPayOptionCash');
  const qrBox = document.getElementById('extVietQrBox');
  const btnCheckPayOS = document.getElementById('btnCheckPayOSNow');
  const btnSubmitCash = document.getElementById('btnSubmitExtendCash');

  if (method === 'VIETQR') {
    if (optQr) {
      optQr.style.borderColor = '#0284c7';
      optQr.style.background = '#f0f9ff';
    }
    if (optCash) {
      optCash.style.borderColor = '#cbd5e1';
      optCash.style.background = '#fff';
    }
    if (qrBox) {
      qrBox.style.display = 'block';
      setTimeout(() => {
        qrBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }, 120);
    }
    if (btnCheckPayOS) btnCheckPayOS.style.display = 'none';
    if (btnSubmitCash) btnSubmitCash.style.display = 'none';
    startPayOSExtendPolling();
  } else {
    if (optQr) {
      optQr.style.borderColor = '#cbd5e1';
      optQr.style.background = '#fff';
    }
    if (optCash) {
      optCash.style.borderColor = '#059669';
      optCash.style.background = '#f0fdf4';
    }
    if (qrBox) qrBox.style.display = 'none';
    if (btnCheckPayOS) btnCheckPayOS.style.display = 'none';
    if (btnSubmitCash) {
      btnSubmitCash.style.display = 'inline-flex';
      btnSubmitCash.innerHTML = '<i class="fa-solid fa-check"></i> Xác Nhận Gia Hạn (Thanh toán sau)';
    }
    stopPayOSExtendPolling();
  }
}
window.toggleExtPaymentMethod = toggleExtPaymentMethod;

function buyAgain(title, price, img) {
  addToCart(title, price, img);
  navigateTo('cartPage');
}

function bookForSpecificDate(dateStr) {
  if (typeof openBooking === 'function') {
    openBooking(null, dateStr);
  } else {
    if (typeof B !== 'undefined') {
      B.dateStr = dateStr;
      B.pickedDates = [dateStr];
      B.timeMode = 'custom';
      B.step = 1;
      if (typeof renderStep === 'function') renderStep();
    }
    if (typeof openBooking === 'function') openBooking();
  }
}
window.bookForSpecificDate = bookForSpecificDate;

function recordVitalsForDay(code, dayIndex) {
  const appt = APPOINTMENTS_HISTORY.find(x => x.code === code);
  if (!appt || !appt.scheduleDays) return;

  const dayObj = appt.scheduleDays.find(d => d.dayIndex === dayIndex) || appt.scheduleDays[0];
  if (!dayObj) return;

  const bp = prompt(`[${dayObj.label}]\nNhập huyết áp do y tá đo được (Ví dụ: 120/80 mmHg):`, '120/80 mmHg');
  if (!bp) return;
  const hr = prompt('Nhập nhịp tim (nhịp/phút):', '75 nhịp/phút');
  if (!hr) return;
  const spo2 = prompt('Nhập nồng độ SpO2 (%):', '98%');
  if (!spo2) return;

  dayObj.vitals = {
    bp: bp,
    hr: hr,
    spo2: spo2,
    measuredAt: `Đo lúc ${new Date().getHours()}:${String(new Date().getMinutes()).padStart(2,'0')} bởi ${appt.nurseName}`
  };

  renderProfilePage();
  showToast(`Đã lưu chỉ số sinh hiệu cho [${dayObj.label}]!`);
}

/* =========================================================
   POPUP CHỈ SỐ SINH HIỆU BỆNH NHÂN (MODAL)
========================================================= */
function openVitalsPopupForDate(dateStr) {
  const targetDate = dateStr || selectedProfDate;
  const modal = $('vitalsDetailModal');
  const body = $('vitalsModalBody');
  const dateEl = $('vitalsModalDate');
  if (!modal || !body) return;

  if (dateEl) dateEl.innerText = `Ghi nhận ngày ${safeDmy(targetDate)}`;

  let foundVitals = null;
  let nurseInfo = '';

  const vitalsSource = typeof getUserAppointments === 'function' ? getUserAppointments() : (typeof APPOINTMENTS_HISTORY !== 'undefined' ? APPOINTMENTS_HISTORY : []);
  vitalsSource.forEach(appt => {
    if (appt.scheduleDays && appt.scheduleDays.length) {
      appt.scheduleDays.forEach(sd => {
        if (sd.date === targetDate && sd.vitals) {
          foundVitals = sd.vitals;
          nurseInfo = appt.nurseName ? `${appt.nurseName} (${appt.service})` : '';
        }
      });
    } else if (appt.dateStr === targetDate && appt.vitals) {
      foundVitals = appt.vitals;
      nurseInfo = appt.nurseName ? `${appt.nurseName} (${appt.service})` : '';
    }
  });

  if (foundVitals) {
    body.innerHTML = `
      <div class="vmd-meta-bar">
        <div><i class="fa-regular fa-clock"></i> Thời điểm đo: <strong>${escapeHtml(foundVitals.measuredAt || 'Trong ca trực')}</strong></div>
        ${nurseInfo ? `<div style="font-size:12px;color:#0284c7;margin-top:3px"><i class="fa-solid fa-user-nurse"></i> Điều dưỡng phụ trách: <strong>${escapeHtml(nurseInfo)}</strong></div>` : ''}
      </div>

      <div class="vmd-grid">
        <div class="vmd-card blood-pressure">
          <div class="vmd-card-top">
            <span class="vmd-card-label">Huyết Áp</span>
            <span class="vmd-card-badge normal">✓ ${escapeHtml(foundVitals.bpStatus || 'Ổn định')}</span>
          </div>
          <div class="vmd-card-num" style="color:#0284c7">${escapeHtml(foundVitals.bp)}</div>
          <div class="vmd-card-sub">Chuẩn y khoa: 110/70 - 130/80 mmHg</div>
        </div>

        <div class="vmd-card heart-rate">
          <div class="vmd-card-top">
            <span class="vmd-card-label">Nhịp Tim / Mạch</span>
            <span class="vmd-card-badge normal">✓ Đều</span>
          </div>
          <div class="vmd-card-num" style="color:#ef4444">${escapeHtml(foundVitals.hr)}</div>
          <div class="vmd-card-sub">Chuẩn nghỉ ngơi: 60 - 90 bpm</div>
        </div>

        <div class="vmd-card spo2">
          <div class="vmd-card-top">
            <span class="vmd-card-label">Nồng Độ SpO2</span>
            <span class="vmd-card-badge normal">✓ Tốt</span>
          </div>
          <div class="vmd-card-num" style="color:#16a34a">${escapeHtml(foundVitals.spo2)}</div>
          <div class="vmd-card-sub">Mức an toàn oxy máu: ≥ 95%</div>
        </div>
      </div>

      <div class="vmd-summary-note">
        <i class="fa-solid fa-stethoscope" style="color:#0284c7;font-size:18px"></i>
        <div>
          <strong style="color:#0f172a;display:block;margin-bottom:2px">Đánh giá chung của Điều dưỡng:</strong>
          <span>Các chỉ số sinh hiệu của bệnh nhân trong ca trực đạt ngưỡng an toàn, nhịp thở đều và đáp ứng chăm sóc tốt.</span>
        </div>
      </div>
    `;
  } else {
    body.innerHTML = `
      <div class="vmd-empty-box">
        <div class="vmd-empty-ico"><i class="fa-solid fa-heart-pulse"></i></div>
        <h4>Chưa có dữ liệu sinh hiệu cho ngày ${safeDmy(targetDate)}</h4>
        <p>Điều dưỡng phụ trách sẽ tiến hành đo 3 chỉ số sinh hiệu (Huyết áp, Mạch, SpO2) và cập nhật ngay khi đến phục vụ tại nhà.</p>
        <button type="button" class="btn btn-primary" onclick="promptUpdateVitalsCurrentDate()" style="margin-top:14px;padding:9px 20px">
          <i class="fa-solid fa-plus"></i> Nhập Chỉ Số Đo Thủ Công
        </button>
      </div>
    `;
  }

  openModal('vitalsDetailModal');
}

function promptUpdateVitalsCurrentDate() {
  const targetDate = selectedProfDate;
  const bp = prompt(`Nhập huyết áp ngày ${safeDmy(targetDate)} (Ví dụ: 120/80 mmHg):`, '120/80 mmHg');
  if (!bp) return;
  const hr = prompt('Nhập nhịp tim / mạch (nhịp/phút):', '75 nhịp/phút');
  if (!hr) return;
  const spo2 = prompt('Nhập nồng độ SpO2 (%):', '98%');
  if (!spo2) return;

  const newVitals = {
    bp: bp,
    bpStatus: 'Ổn định',
    hr: hr,
    spo2: spo2,
    measuredAt: `Đo lúc ${new Date().getHours()}h${String(new Date().getMinutes()).padStart(2, '0')} (Gia đình cập nhật)`
  };

  let saved = false;
  APPOINTMENTS_HISTORY.forEach(appt => {
    if (appt.scheduleDays && appt.scheduleDays.length) {
      const matchDay = appt.scheduleDays.find(sd => sd.date === targetDate);
      if (matchDay) {
        matchDay.vitals = newVitals;
        saved = true;
      }
    } else if (appt.dateStr === targetDate) {
      appt.vitals = newVitals;
      saved = true;
    }
  });

  if (!saved && APPOINTMENTS_HISTORY.length) {
    if (!APPOINTMENTS_HISTORY[0].scheduleDays) APPOINTMENTS_HISTORY[0].scheduleDays = [];
    APPOINTMENTS_HISTORY[0].scheduleDays.push({
      date: targetDate,
      label: `Ngày ${safeDmy(targetDate)}`,
      status: 'CONFIRMED',
      vitals: newVitals
    });
  }

  renderProfilePage();
  openVitalsPopupForDate(targetDate);
  showToast(`Đã lưu chỉ số sinh hiệu cho ngày ${safeDmy(targetDate)}!`);
}

// =========================================================
// 1. TÍNH NĂNG HỦY CA ĐẶT QUA POPUP XÁC NHẬN CHUYÊN NGHIỆP
// =========================================================
let currentCancellingApptCode = null;
let currentCancelQrBase64 = null;
let activeCancelRefundTab = 'bank';

function switchCancelRefundTab(tab) {
  activeCancelRefundTab = tab;
  const btnBank = $('cancelTabBtnBank');
  const btnQr = $('cancelTabBtnQr');
  const paneBank = $('cancelPaneBank');
  const paneQr = $('cancelPaneQr');

  if (tab === 'bank') {
    if (btnBank) btnBank.classList.add('active');
    if (btnQr) btnQr.classList.remove('active');
    if (paneBank) paneBank.style.display = 'block';
    if (paneQr) paneQr.style.display = 'none';
  } else {
    if (btnQr) btnQr.classList.add('active');
    if (btnBank) btnBank.classList.remove('active');
    if (paneQr) paneQr.style.display = 'block';
    if (paneBank) paneBank.style.display = 'none';
  }
}

function handleCancelQrFileSelected(event) {
  const file = event.target.files && event.target.files[0];
  if (!file) return;

  if (!file.type.startsWith('image/')) {
    alert('Vui lòng chọn tệp hình ảnh hợp lệ (PNG, JPG, JPEG)!');
    return;
  }

  const reader = new FileReader();
  reader.onload = function(e) {
    currentCancelQrBase64 = e.target.result;
    const previewImg = $('cancelQrPreviewImg');
    const previewBox = $('cancelQrPreviewBox');
    const dropzone = $('cancelQrDropzone');

    if (previewImg) previewImg.src = currentCancelQrBase64;
    if (previewBox) previewBox.style.display = 'flex';
    if (dropzone) dropzone.style.display = 'none';
  };
  reader.readAsDataURL(file);
}

function removeCancelQrFile() {
  currentCancelQrBase64 = null;
  const previewBox = $('cancelQrPreviewBox');
  const dropzone = $('cancelQrDropzone');
  const fileInput = $('cancelQrFileInput');

  if (previewBox) previewBox.style.display = 'none';
  if (dropzone) dropzone.style.display = 'block';
  if (fileInput) fileInput.value = '';
}


function findApptByCode(code) {
  // 1. Nếu không truyền code hoặc rỗng, thử lấy từ ca đang chọn/đang đặt B
  if (!code && typeof B !== 'undefined' && B && (B.code || B.appointmentId)) {
    code = B.code || B.appointmentId;
  }
  const userAppts = typeof getUserAppointments === 'function' ? getUserAppointments() : (typeof APPOINTMENTS_HISTORY !== 'undefined' ? APPOINTMENTS_HISTORY : []);
  // Nếu vẫn rỗng, lấy ca gần nhất của chính người dùng này
  if (!code && userAppts.length > 0) {
    return userAppts[0];
  }
  if (!code) return null;

  const cleanCode = String(code).replace(/#/g, '').trim().toLowerCase();

  // 2. Tìm trong danh sách ca hẹn của user hiện tại
  if (userAppts.length > 0) {
    const found = userAppts.find(x => {
      const c = (x.code || '').replace(/#/g, '').trim().toLowerCase();
      const id = String(x.id || '').toLowerCase();
      const p = (x.parentCode || '').replace(/#/g, '').trim().toLowerCase();
      return c === cleanCode || id === cleanCode || p === cleanCode || c.includes(cleanCode) || cleanCode.includes(c);
    });
    if (found) return found;
  }

  // 3. Tìm trong localStorage bbcare_appointments_db
  try {
    const raw = localStorage.getItem('bbcare_appointments_db');
    if (raw) {
      const list = JSON.parse(raw);
      if (Array.isArray(list)) {
        const found = list.find(x => {
          const c = (x.code || '').replace(/#/g, '').trim().toLowerCase();
          const id = String(x.id || '').toLowerCase();
          const p = (x.parentCode || '').replace(/#/g, '').trim().toLowerCase();
          return c === cleanCode || id === cleanCode || p === cleanCode || c.includes(cleanCode) || cleanCode.includes(c);
        });
        if (found) return found;
      }
    }
  } catch(e) {}

  // 4. Fallback: Nếu là ca vừa đặt trong biến B
  if (typeof B !== 'undefined' && B) {
    const bCode = (B.code || '').replace(/#/g, '').trim().toLowerCase();
    const bId = String(B.appointmentId || '').toLowerCase();
    if (!cleanCode || bCode === cleanCode || bId === cleanCode || bCode.includes(cleanCode) || cleanCode.includes(bCode)) {
      return {
        code: B.code || ('#BK-' + (B.appointmentId || 'NOW')),
        id: B.appointmentId || 999,
        patientName: B.patientName || 'Khách hàng',
        nurseName: B.nurseName || 'Điều dưỡng BBCare',
        nursePhone: B.nursePhone || 'Hotline',
        service: B.serviceName || 'Chăm sóc y tế tại nhà',
        dateStr: B.startDate || '2026-10-28',
        timeRange: B.timeSlot || '08:00 - 12:00',
        price: B.totalPrice || B.price || 500000,
        amount: B.totalPrice || B.price || 500000,
        paymentMethod: B.paymentMethod || 'VIETQR',
        paymentStatus: 'PAID'
      };
    }
  }

  return null;
}

let currentCancellingDayIndex = null;
let currentCancellingDateStr = null;

function openCancelSingleSessionModal(code, dayIndex, dateStr) {
  currentCancellingApptCode = code;
  currentCancellingDayIndex = (dayIndex !== undefined && dayIndex !== null) ? Number(dayIndex) : 1;
  currentCancellingDateStr = dateStr || selectedProfDate || null;
  openCancelAppointmentModal(code, currentCancellingDayIndex, currentCancellingDateStr);
}
window.openCancelSingleSessionModal = openCancelSingleSessionModal;

function openCancelEntirePackageModal(code) {
  currentCancellingApptCode = code;
  currentCancellingDayIndex = null;
  currentCancellingDateStr = null;
  openCancelAppointmentModal(code, null, null);
}
window.openCancelEntirePackageModal = openCancelEntirePackageModal;

function onSessionCancelModeChange(mode) {
  const isCompensate = mode === 'COMPENSATE';
  const policyCard = $('cancelRefundPolicyCard');
  const destCard = $('cancelRefundDetailsCard');
  const tipComp = $('cancelSessionCompensateTip');
  const btnConfirm = $('btnConfirmCancelAppt');
  const lblComp = $('lblCancelModeCompensate');
  const lblRef = $('lblCancelModeRefund');

  if (lblComp) lblComp.style.borderColor = isCompensate ? '#3b82f6' : '#cbd5e1';
  if (lblRef) lblRef.style.borderColor = isCompensate ? '#cbd5e1' : '#3b82f6';

  if (isCompensate) {
    if (policyCard) policyCard.style.display = 'none';
    if (destCard) destCard.style.display = 'none';
    if (tipComp) tipComp.style.display = 'block';
    if (btnConfirm) {
      btnConfirm.innerHTML = '<i class="fa-solid fa-repeat"></i> Xác Nhận Dời Bù Vào Cuối Gói (Miễn Phí)';
      btnConfirm.style.background = 'linear-gradient(135deg, #0284c7, #0369a1)';
    }
  } else {
    if (policyCard) policyCard.style.display = 'block';
    if (destCard) destCard.style.display = 'block';
    if (tipComp) tipComp.style.display = 'none';
    const refundAmt = $('cancelModalRefundAmount')?.innerText || 'tiền buổi này';
    if (btnConfirm) {
      btnConfirm.innerHTML = `<i class="fa-solid fa-coins"></i> Xác Nhận Hủy Buổi Này & Nhận Hoàn ${refundAmt}`;
      btnConfirm.style.background = 'linear-gradient(135deg, #dc2626, #b91c1c)';
    }
  }
}
window.onSessionCancelModeChange = onSessionCancelModeChange;

function onChangeNurseScopeChange() {
  const scope = document.querySelector('input[name="changeNurseScope"]:checked')?.value || 'SINGLE_DAY';
  const dayCard = document.getElementById('changeNurseScopeDayCard');
  const allCard = document.getElementById('changeNurseScopeAllCard');
  if (dayCard && allCard) {
    if (scope === 'SINGLE_DAY') {
      dayCard.style.borderColor = '#0284c7';
      dayCard.style.background = '#f0f9ff';
      allCard.style.borderColor = '#cbd5e1';
      allCard.style.background = '#fff';
    } else {
      allCard.style.borderColor = '#0284c7';
      allCard.style.background = '#f0f9ff';
      dayCard.style.borderColor = '#cbd5e1';
      dayCard.style.background = '#fff';
    }
  }
}
window.onChangeNurseScopeChange = onChangeNurseScopeChange;

function openRequestChangeNurseModal(code, dayIndex, nurseId, nurseName) {
  const codeInp = $('changeNurseApptCode'); if (codeInp) codeInp.value = code;
  const dayInp = $('changeNurseDayIndex'); if (dayInp) dayInp.value = dayIndex || 1;
  const idInp = $('changeNurseCurId'); if (idInp) idInp.value = nurseId || '';
  const nameEl = $('changeNurseCurrentName'); if (nameEl) nameEl.innerText = nurseName || 'Điều dưỡng BBCare';
  const badgeEl = $('changeNurseCodeBadge'); if (badgeEl) badgeEl.innerText = code || '';
  const noteEl = $('changeNurseNoteInput'); if (noteEl) noteEl.value = '';

  const dIndex = dayIndex || 1;
  const subEl = document.getElementById('changeNurseScopeDaySub');
  if (subEl) {
    subEl.innerText = `Chỉ đổi điều dưỡng cho Buổi ${dIndex}, các ngày khác giữ nguyên`;
  }
  const radioDay = document.getElementById('changeNurseScopeDay');
  if (radioDay) radioDay.checked = true;
  onChangeNurseScopeChange();

  openModal('requestChangeNurseModal');
}
window.openRequestChangeNurseModal = openRequestChangeNurseModal;

function submitRequestChangeNurse() {
  const code = $('changeNurseApptCode')?.value || '';
  const dayIndex = $('changeNurseDayIndex')?.value || 1;
  const nurseId = $('changeNurseCurId')?.value || '';
  const nurseName = $('changeNurseCurrentName')?.innerText || '';
  const reasonSelect = $('changeNurseReasonSelect');
  const reasonText = reasonSelect ? (reasonSelect.options[reasonSelect.selectedIndex]?.text || reasonSelect.value) : 'Gia đình muốn đổi y tá';
  const note = $('changeNurseNoteInput')?.value.trim() || '';

  if (!code) return;
  const cleanCode = code.replace(/#/g, '').trim();

  // Đọc lựa chọn của khách: Đổi cả gói hay đổi ngày đó thôi
  const scope = document.querySelector('input[name="changeNurseScope"]:checked')?.value || 'SINGLE_DAY';
  const isAllPackage = (scope === 'ALL_PACKAGE');
  const scopePrefix = isAllPackage ? '[ĐỔI CẢ GÓI] ' : `[ĐỔI BUỔI ${dayIndex}] `;

  const appt = (typeof findApptByCode === 'function') ? findApptByCode(code) : null;
  const patientName = appt ? (appt.patientName || appt.name || 'Bệnh nhân') : 'Bệnh nhân';

  // Đánh dấu yêu cầu đổi y tá vào cơ sở dữ liệu
  try {
    const raw = localStorage.getItem('bbcare_appointments_db');
    if (raw) {
      let list = JSON.parse(raw);
      const target = list.find(x => (x.code && x.code.replace(/#/g, '').trim().toLowerCase() === cleanCode.toLowerCase()));
      if (target) {
        target.needBackupNurse = true;
        target.isChangeNurseRequest = true;
        target.status = 'PENDING_STAFF_REASSIGN';
        target.changeNurseScope = scope;
        target.changeNurseIsAllPackage = isAllPackage;
        target.changeNurseDayIndex = dayIndex;
        target.changeNurseReason = scopePrefix + reasonText + (note ? ` (${note})` : '');
        target.changeNurseOldName = nurseName;
        localStorage.setItem('bbcare_appointments_db', JSON.stringify(list));
      }
    }
  } catch(e) {}

  // Bắn event khẩn cấp sang Staff Portal
  try {
    const custEventPayload = {
      type: 'NURSE_EMERGENCY_REASSIGN',
      code: cleanCode,
      dayIndex: dayIndex,
      currentNurseId: nurseId,
      nurseId: nurseId,
      nurseName: nurseName,
      patientName: patientName,
      scope: scope,
      isAllPackage: isAllPackage,
      scopeText: isAllPackage ? 'Đổi cả gói' : `Chỉ đổi ngày/buổi ${dayIndex}`,
      reason: scopePrefix + reasonText + (note ? ` (${note})` : ''),
      time: Date.now(),
      isChangeNurseRequest: true,
      isCustomerRequest: true,
      requestedBy: 'CUSTOMER',
      requestType: 'CUSTOMER_CHANGE_NURSE'
    };
    localStorage.setItem('bbcare_emergency_nurse_event', JSON.stringify(custEventPayload));
    localStorage.setItem('bbcare_appointments_sync_trigger', Date.now());
    if (typeof BroadcastChannel !== 'undefined') {
      try {
        new BroadcastChannel('bbcare_nurse_sync').postMessage(custEventPayload);
      } catch(_) {}
    }
  } catch(e) {}

  closeModal('requestChangeNurseModal');
  showToast(isAllPackage 
    ? '✓ Đã gửi yêu cầu ĐỔI CẢ GÓI cho Cổng Staff! Điều phối viên sẽ phân công Y tá mới cho toàn bộ các ca trực còn lại.' 
    : `✓ Đã gửi yêu cầu đổi Y tá cho Buổi ${dayIndex}! Điều phối viên sẽ gán Y tá mới cho ngày này ngay.`, 
    'success');
  if (typeof renderProfilePage === 'function') renderProfilePage(true);
}
window.submitRequestChangeNurse = submitRequestChangeNurse;

// Helper kiểm tra xem ca hẹn / gói hợp đồng đã được thanh toán đủ chưa
function isAppointmentFullyPaid(appt) {
  if (!appt) return false;

  const rawPayStatus = String(appt.paymentStatus || '').trim().toUpperCase();
  const rawPayMethod = String(appt.paymentMethod || '').trim().toUpperCase();

  // 1. Nếu trạng thái chỉ định rõ là UNPAID hoặc CHUA_THU -> Chưa thanh toán đủ
  if (rawPayStatus === 'UNPAID' || rawPayStatus === 'CHUA_THU' || rawPayStatus === 'PENDING_PAYMENT') {
    return false;
  }

  // 2. Đồng bộ thời gian thực từ cấu hình Staff Payment Plans đã lưu trong localStorage (từ Cổng Staff)
  const rawKey = String(appt.code || appt.id || '').replace(/#/g, '').trim().toUpperCase();
  const numPart = rawKey.replace(/\D/g, '');
  try {
    const rawPlans = localStorage.getItem('bbcare_staff_payment_plans');
    if (rawPlans) {
      const plansMap = JSON.parse(rawPlans);
      let stored = plansMap[rawKey] || (appt.id && plansMap[String(appt.id).toUpperCase()]);
      if (!stored && numPart) {
        for (const k in plansMap) {
          if (k.replace(/\D/g, '') === numPart) {
            stored = plansMap[k];
            break;
          }
        }
      }
      if (stored) {
        if (stored.isFullPaid === false || stored.status === 'UNPAID') return false;
        if (stored.isFullPaid === true || stored.status === 'PAID') return true;
      }
    }
  } catch (_) {}

  // 3. Nếu là VietQR, Chuyển khoản ngân hàng hoặc PayOS đã ghi nhận PAID
  if (appt.refundNote === 'PAID_VIA_PAYOS') return true;
  if (rawPayStatus === 'PAID') return true;
  if ((rawPayMethod === 'VIETQR' || rawPayMethod === 'BANK_TRANSFER') && rawPayStatus !== 'UNPAID') return true;

  // 4. Kiểm tra trạng thái UNPAID
  if (rawPayStatus === 'UNPAID') {
    return false;
  }

  // 5. Mặc định đối với ca trực: mặc định là Đã thanh toán theo yêu cầu
  return true;
}
window.isAppointmentFullyPaid = isAppointmentFullyPaid;

function openCancelAppointmentModal(code, dayIndex, dateStr) {
  const appt = findApptByCode(code);
  if (!appt) {
    console.warn('Không tìm thấy ca hẹn:', code);
    alert('Không tìm thấy ca hẹn để hủy: ' + code);
    return;
  }

  currentCancellingApptCode = appt.code || code;
  currentCancellingDayIndex = (dayIndex !== undefined && dayIndex !== null) ? Number(dayIndex) : null;
  currentCancellingDateStr = dateStr || (currentCancellingDayIndex ? selectedProfDate : null);

  // Kiểm tra trạng thái đã thu tiền đủ hay chưa
  const isPaid = isAppointmentFullyPaid(appt);

  const cCode = $('cancelModalCode'); 
  if (cCode) {
    const dateLabel = currentCancellingDateStr ? ` ngày ${safeDmy(currentCancellingDateStr)}` : '';
    cCode.innerText = currentCancellingApptCode + (currentCancellingDayIndex ? ` (Buổi ${currentCancellingDayIndex}${dateLabel})` : ' (Toàn bộ gói)');
  }
  const cServ = $('cancelModalService'); if (cServ) cServ.innerText = appt.service || 'Chăm sóc y tế tại nhà';
  const cNurse = $('cancelModalNurse'); if (cNurse) cNurse.innerText = `${appt.nurseName || 'Điều dưỡng BBCare'} (${appt.nursePhone || 'Hotline'})`;
  const cTime = $('cancelModalTime'); if (cTime) cTime.innerText = `${safeDmy(currentCancellingDateStr || appt.dateStr || selectedProfDate)} | ${appt.timeRange || appt.duration || 'Ca trực'}`;

  const unpaidBox = $('cancelUnpaidConfirmBox');
  const policyCard = $('cancelRefundPolicyCard');
  const detailsCard = $('cancelRefundDetailsCard');
  const codCard = $('cancelCodNoticeCard');
  const sessionChoiceBox = $('cancelSessionActionChoice');
  const btnConfirm = $('btnConfirmCancelAppt');
  const modalSub = $('cancelModalSubtitle') || document.querySelector('#cancelApptModal p');

  // NẾU CA / GÓI Ở CHẾ ĐỘ CHƯA THANH TOÁN:
  // KHÔNG CÓ POPUP HOÀN TIỀN (ẨN HẾT THẺ HOÀN TIỀN & NHẬP STK/QR)
  // CHỈ CÓ POPUP ĐỂ XÁC NHẬN CÓ CHẮC MUỐN HỦY KHÔNG
  if (!isPaid) {
    if (unpaidBox) unpaidBox.style.display = 'block';
    if (policyCard) policyCard.style.display = 'none';
    if (detailsCard) detailsCard.style.display = 'none';
    if (codCard) codCard.style.display = 'none';
    if (sessionChoiceBox) sessionChoiceBox.style.display = 'none';
    if (modalSub) modalSub.innerText = 'Ca trực ở chế độ Chưa thanh toán · Xác nhận hủy ca trực tiếp';
    if (btnConfirm) {
      btnConfirm.innerHTML = currentCancellingDayIndex
        ? `<i class="fa-solid fa-trash-can"></i> Xác Nhận Hủy Buổi ${currentCancellingDayIndex}`
        : '<i class="fa-solid fa-trash-can"></i> Xác Nhận Hủy Ca Trực';
      btnConfirm.style.background = 'linear-gradient(135deg, #ef4444, #dc2626)';
    }

    const reasonSelect = $('cancelReasonSelect'); if (reasonSelect) reasonSelect.selectedIndex = 0;
    const reasonDetail = $('cancelReasonDetail'); if (reasonDetail) reasonDetail.value = '';

    openModal('cancelApptModal');
    return;
  }

  // ĐÃ THANH TOÁN ĐỦ -> MỞ POPUP HOÀN TIỀN NHƯ THÔNG THƯỜNG
  if (unpaidBox) unpaidBox.style.display = 'none';
  if (modalSub) modalSub.innerText = 'Chi phí được hoàn trả trực tiếp về tài khoản của bạn';
  const isPrepaid = true;

  // Đảm bảo scheduleDays được nạp đầy đủ nếu chỉ có chuỗi JSON
  if ((!appt.scheduleDays || !appt.scheduleDays.length) && appt.scheduleDaysJson) {
    try {
      appt.scheduleDays = typeof appt.scheduleDaysJson === 'string' ? JSON.parse(appt.scheduleDaysJson) : appt.scheduleDaysJson;
    } catch(e) {}
  }

  const totalDays = Number(appt.shiftCount || (appt.scheduleDays ? appt.scheduleDays.length : appt.totalDays)) || 1;
  const rawTotal = Number(appt.price || appt.amount || 500000);
  const pricePerDay = (Number(appt.pricePerShift) > 0) ? Number(appt.pricePerShift) : Math.round(rawTotal / totalDays);

  let refundAmount = 0;
  let refundDesc = '';

  if (sessionChoiceBox) sessionChoiceBox.style.display = 'none';

  if (currentCancellingDayIndex) {
    // HỦY 1 BUỔI LẺ: Hoàn 70% chi phí cho buổi này
    refundAmount = Math.round(pricePerDay * 0.7);
    refundDesc = `Hủy buổi ${currentCancellingDayIndex}/${totalDays} · Hoàn 70% chi phí (${refundAmount.toLocaleString()}đ) theo quy định`;
  } else {
    // HỦY CẢ GÓI: Hoàn tiền 70% các ngày chưa thực hiện
    let remainingDays = totalDays;
    if (appt.scheduleDays && appt.scheduleDays.length > 0) {
      const uncompleted = appt.scheduleDays.filter(d => d.status !== 'COMPLETED' && d.status !== 'CANCELLED' && d.status !== 'cancelled' && d.status !== 'da_huy');
      if (uncompleted.length > 0) remainingDays = uncompleted.length;
    }
    refundAmount = Math.round(pricePerDay * remainingDays * 0.7);
    refundDesc = totalDays > 1 
      ? `Hủy gói · Hoàn 70% chi phí (${remainingDays}/${totalDays} buổi: ${refundAmount.toLocaleString()}đ)`
      : `Hoàn 70% chi phí ca trực chưa thực hiện (${refundAmount.toLocaleString()}đ)`;
  }

  const elTotal = $('cancelModalTotalPaid'); if (elTotal) elTotal.innerText = rawTotal.toLocaleString() + 'đ';
  const elFee = $('cancelModalFee'); if (elFee) elFee.innerText = '0đ (Miễn phí)';
  const elRef = $('cancelModalRefundAmount'); if (elRef) elRef.innerText = refundAmount.toLocaleString() + 'đ';
  const subEl = document.querySelector('#cancelRefundPolicyCard .bb-crb-sub');
  if (subEl) subEl.innerHTML = `<strong style="color:#047857">${refundDesc}</strong>`;

  if (isPrepaid) {
    if (policyCard) policyCard.style.display = 'flex';
    if (detailsCard) detailsCard.style.display = 'block';
    if (codCard) codCard.style.display = 'none';
    if (btnConfirm) {
      btnConfirm.innerHTML = currentCancellingDayIndex
        ? `<i class="fa-solid fa-circle-check"></i> Xác Nhận Hủy Buổi ${currentCancellingDayIndex} & Hoàn ${refundAmount.toLocaleString()}đ`
        : `<i class="fa-solid fa-circle-check"></i> Xác Nhận Hủy & Nhận Hoàn ${refundAmount.toLocaleString()}đ`;
      btnConfirm.style.background = 'linear-gradient(135deg, #f43f5e, #e11d48)';
    }
  } else {
    if (policyCard) policyCard.style.display = 'none';
    if (detailsCard) detailsCard.style.display = 'none';
    if (codCard) codCard.style.display = 'flex';
    if (btnConfirm) {
      btnConfirm.innerHTML = currentCancellingDayIndex
        ? `<i class="fa-solid fa-circle-check"></i> Xác Nhận Hủy Buổi ${currentCancellingDayIndex} (Miễn Phí)`
        : '<i class="fa-solid fa-circle-check"></i> Xác Nhận Hủy Ca (Miễn Phí)';
      btnConfirm.style.background = 'linear-gradient(135deg, #f43f5e, #e11d48)';
    }
  }

  // Khởi tạo lại trường nhập liệu nhận tiền (Ưu tiên tên User tài khoản yêu cầu hủy, không dùng tên bệnh nhân)
  const bankAccNum = $('cancelAccountNumber'); if (bankAccNum) bankAccNum.value = '';
  const bankAccHolder = $('cancelAccountHolder'); 
  const curUserName = (typeof getCurrentUserName === 'function' ? getCurrentUserName() : '') || (typeof localStorage !== 'undefined' ? (localStorage.getItem('bbcare_user_name') || localStorage.getItem('loggedUserName') || '') : '') || appt.contactPerson || 'NGUYỄN VĂN AN';
  if (bankAccHolder) {
    bankAccHolder.value = (appt.refundAccountHolder || curUserName).toUpperCase();
  }
  removeCancelQrFile();
  switchCancelRefundTab('bank');

  // Khởi tạo dropdown lý do
  const reasonSelect = $('cancelReasonSelect'); if (reasonSelect) reasonSelect.selectedIndex = 0;
  const reasonDetail = $('cancelReasonDetail'); if (reasonDetail) reasonDetail.value = '';

  openModal('cancelApptModal');
}

function executeCancelAppointment() {
  if (!currentCancellingApptCode) return;
  const appt = findApptByCode(currentCancellingApptCode);
  if (!appt) return;

  const isPrepaid = isAppointmentFullyPaid(appt);

  // Đảm bảo scheduleDays được nạp đầy đủ nếu chỉ có chuỗi JSON
  if ((!appt.scheduleDays || !appt.scheduleDays.length) && appt.scheduleDaysJson) {
    try {
      appt.scheduleDays = typeof appt.scheduleDaysJson === 'string' ? JSON.parse(appt.scheduleDaysJson) : appt.scheduleDaysJson;
    } catch(e) {}
  }

  const totalDays = Number(appt.shiftCount || (appt.scheduleDays ? appt.scheduleDays.length : appt.totalDays)) || 1;
  const rawTotal = Number(appt.price || appt.amount || 500000);
  const pricePerDay = (Number(appt.pricePerShift) > 0) ? Number(appt.pricePerShift) : Math.round(rawTotal / totalDays);

  let refundAmount = 0;
  if (currentCancellingDayIndex) {
    refundAmount = Math.round(pricePerDay * 0.7);
  } else {
    let remainingDays = totalDays;
    if (appt.scheduleDays && appt.scheduleDays.length > 0) {
      const uncompleted = appt.scheduleDays.filter(d => d.status !== 'COMPLETED' && d.status !== 'CANCELLED' && d.status !== 'cancelled' && d.status !== 'da_huy');
      if (uncompleted.length > 0) remainingDays = uncompleted.length;
    }
    refundAmount = isPrepaid ? Math.round(pricePerDay * remainingDays * 0.7) : 0;
  }

  let refundBankName = null;
  let refundAccountNumber = null;
  let refundAccountHolder = null;
  let refundQrImage = null;

  if (isPrepaid) {
    const curLoggedInName = (typeof getCurrentUserName === 'function' ? getCurrentUserName() : '') || (typeof localStorage !== 'undefined' ? (localStorage.getItem('bbcare_user_name') || localStorage.getItem('loggedUserName') || '') : '') || appt.contactPerson || 'Khách hàng';
    if (activeCancelRefundTab === 'bank') {
      const bankSelect = $('cancelBankSelect');
      const numInput = $('cancelAccountNumber');
      const holderInput = $('cancelAccountHolder');

      const rawNum = numInput ? numInput.value.trim() : '';
      const rawHolder = holderInput ? holderInput.value.trim().toUpperCase() : '';

      const cleanDigits = rawNum.replace(/[^0-9]/g, '');
      if (!cleanDigits || cleanDigits.length < 6) {
        if (numInput) {
          numInput.focus();
          numInput.style.border = '2px solid #ef4444';
          numInput.style.background = '#fef2f2';
          setTimeout(() => {
            numInput.style.border = '';
            numInput.style.background = '';
          }, 3500);
        }
        alert('Vui lòng nhập số tài khoản ngân hàng chính xác (tối thiểu 6 chữ số) để BBCare chuyển khoản hoàn tiền!');
        return;
      }

      if (!rawHolder || rawHolder.length < 2) {
        if (holderInput) {
          holderInput.focus();
          holderInput.style.border = '2px solid #ef4444';
          holderInput.style.background = '#fef2f2';
          setTimeout(() => {
            holderInput.style.border = '';
            holderInput.style.background = '';
          }, 3500);
        }
        alert('Vui lòng nhập họ và tên chủ tài khoản ngân hàng hợp lệ để đối soát chuyển khoản!');
        return;
      }

      refundBankName = bankSelect ? bankSelect.options[bankSelect.selectedIndex].text : 'MB Bank';
      refundAccountNumber = cleanDigits;
      refundAccountHolder = rawHolder;
      // Khách chọn nhận tiền qua STK ngân hàng (không gửi mã QR)
      refundQrImage = null;
    } else {
      if (!currentCancelQrBase64) {
        alert('Vui lòng tải lên ảnh Mã VietQR cá nhân để BBCare quét và chuyển khoản hoàn tiền!');
        return;
      }
      refundQrImage = currentCancelQrBase64;
      refundBankName = 'Mã QR Cá Nhân (Ảnh tải lên)';
      refundAccountNumber = 'Xem ảnh QR';
      refundAccountHolder = curLoggedInName.toUpperCase();
    }
  }

  const reasonSelect = $('cancelReasonSelect');
  const baseReason = reasonSelect ? (reasonSelect.options[reasonSelect.selectedIndex]?.text || reasonSelect.value) : 'Gia đình có kế hoạch thay đổi đột xuất';
  const detailNote = $('cancelReasonDetail') ? $('cancelReasonDetail').value.trim() : '';
  const finalReasonText = detailNote ? `${baseReason} (${detailNote})` : baseReason;
  const cleanTargetCode = currentCancellingApptCode.replace(/#/g, '').trim().toLowerCase();

  // Đảm bảo scheduleDays được nạp đầy đủ nếu chỉ có chuỗi JSON
  if ((!appt.scheduleDays || !appt.scheduleDays.length) && appt.scheduleDaysJson) {
    try {
      appt.scheduleDays = JSON.parse(appt.scheduleDaysJson);
    } catch(e) {}
  }
  if (!appt.scheduleDays || !appt.scheduleDays.length) {
    appt.scheduleDays = [{
      dayIndex: 1,
      date: appt.dateStr || (typeof selectedProfDate !== 'undefined' ? selectedProfDate : '2026-11-06'),
      slot: appt.timeRange || appt.time || 'Ca trực',
      status: 'UPCOMING',
      statusText: 'Sắp trực'
    }];
  }

  // =========================================================================
  // TRƯỜNG HỢP A: HỦY 1 BUỔI LẺ (SINGLE SESSION) -> TUYỆT ĐỐI KHÔNG XÓA CẢ GÓI!
  // =========================================================================
  if (currentCancellingDayIndex || currentCancellingDateStr) {
    const cancelMode = 'REFUND';
    let targetDay = null;
    if (currentCancellingDateStr && Array.isArray(appt.scheduleDays)) {
      targetDay = appt.scheduleDays.find(d => normDate(d.date) === normDate(currentCancellingDateStr));
    }
    if (!targetDay && typeof selectedProfDate !== 'undefined' && selectedProfDate && Array.isArray(appt.scheduleDays)) {
      targetDay = appt.scheduleDays.find(d => normDate(d.date) === normDate(selectedProfDate));
    }
    if (!targetDay && currentCancellingDayIndex && Array.isArray(appt.scheduleDays)) {
      targetDay = appt.scheduleDays.find(d => Number(d.dayIndex) === Number(currentCancellingDayIndex));
    }
    if (!targetDay && Array.isArray(appt.scheduleDays) && appt.scheduleDays.length > 0) {
      targetDay = appt.scheduleDays[0];
    }
    const targetDate = targetDay ? normDate(targetDay.date) : (currentCancellingDateStr ? normDate(currentCancellingDateStr) : null);

    if (cancelMode === 'COMPENSATE') {
      // 1. DỜI NGÀY BÙ VÀO CUỐI GÓI
      let maxDate = appt.dateStr || '2026-11-06';
      appt.scheduleDays.forEach(d => {
        if (d.date && d.date > maxDate) maxDate = d.date;
      });
      const dObj = new Date(maxDate);
      dObj.setDate(dObj.getDate() + 1);
      const nextY = dObj.getFullYear();
      const nextM = String(dObj.getMonth() + 1).padStart(2, '0');
      const nextD = String(dObj.getDate()).padStart(2, '0');
      const compDateStr = `${nextY}-${nextM}-${nextD}`;

      if (targetDay) {
        targetDay.status = 'CANCELLED';
        targetDay.statusText = `Đã dời bù sang ngày ${safeDmy(compDateStr)}`;
        targetDay.compensatedDate = compDateStr;
      }

      // Thêm ngày bù vào cuối gói
      const newSessionIndex = appt.scheduleDays.length + 1;
      appt.scheduleDays.push({
        dayIndex: newSessionIndex,
        date: compDateStr,
        slot: targetDay ? targetDay.slot : (appt.timeRange || 'Ca Sáng · 08:00 – 12:00'),
        nurseId: targetDay ? targetDay.nurseId : 'auto',
        nurseName: targetDay ? targetDay.nurseName : 'Chờ điều phối',
        nursePhone: targetDay ? targetDay.nursePhone : '',
        status: 'UPCOMING',
        statusText: `Buổi bù cho ngày ${targetDay ? safeDmy(targetDay.date) : ''}`,
        isCompensated: true
      });

      appt.scheduleDaysJson = JSON.stringify(appt.scheduleDays);
      appt.status = 'confirmed';

      // Cập nhật trực tiếp vào đối tượng trong APPOINTMENTS_HISTORY
      if (typeof APPOINTMENTS_HISTORY !== 'undefined' && Array.isArray(APPOINTMENTS_HISTORY)) {
        const hIdx = APPOINTMENTS_HISTORY.findIndex(x => {
          const c = (x.code || '').replace(/#/g, '').trim().toLowerCase();
          const id = String(x.id || '').toLowerCase();
          return c === cleanTargetCode || id === cleanTargetCode || c.includes(cleanTargetCode) || cleanTargetCode.includes(c);
        });
        if (hIdx !== -1) {
          APPOINTMENTS_HISTORY[hIdx].scheduleDays = appt.scheduleDays;
          APPOINTMENTS_HISTORY[hIdx].scheduleDaysJson = appt.scheduleDaysJson;
          APPOINTMENTS_HISTORY[hIdx].status = 'confirmed';
        }
      }
      if (typeof window !== 'undefined') window.APPOINTMENTS_HISTORY = APPOINTMENTS_HISTORY;

      // Lưu chuẩn bằng saveStoredAppointments() để không bị loadStoredAppointments() ghi đè
      if (typeof saveStoredAppointments === 'function') {
        saveStoredAppointments();
      }
      try {
        localStorage.setItem('bbcare_appointments_db', JSON.stringify(APPOINTMENTS_HISTORY));
      } catch(e) {}

      // Gửi API cập nhật ngày trực bù xuống SQL
      fetch('/api/appointments/cancel-by-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: currentCancellingApptCode,
          cancelType: 'SESSION',
          scheduleDaysJson: JSON.stringify(appt.scheduleDays),
          reason: `Dời bù buổi ${currentCancellingDayIndex} sang ngày ${safeDmy(compDateStr)}`
        })
      }).catch(e => console.warn(e));

      try {
        localStorage.setItem('bbcare_appointments_sync_trigger', Date.now());
      } catch(e) {}

      closeModal('cancelApptModal');
      showToast(`✓ Đã dời Buổi ${currentCancellingDayIndex} thành ngày chăm sóc bù (${safeDmy(compDateStr)}) vào cuối gói thành công!`, 'success');
      if (typeof renderProfilePage === 'function') renderProfilePage(true);
      return;
    } else {
      // 2. HOÀN TIỀN RIÊNG BUỔI LẺ NÀY: GIỮ NGUYÊN LỊCH CÁC BUỔI KHÁC, ĐÁNH DẤU ĐÚNG NGÀY BUỔI HỦY ĐỂ STAFF HOÀN TIỀN CHUẨN XÁC
      const curCancellingUserName = (typeof getCurrentUserName === 'function' ? getCurrentUserName() : '') || (typeof localStorage !== 'undefined' ? (localStorage.getItem('bbcare_user_name') || localStorage.getItem('loggedUserName') || '') : '') || appt.contactPerson || 'Nguyễn Văn An';
      const curCancellingUserEmail = (typeof getCurrentUserEmail === 'function' ? getCurrentUserEmail() : '') || (typeof localStorage !== 'undefined' ? (localStorage.getItem('bbcare_user_email') || '') : '') || appt.userEmail || '';

      const cancelledDayIdx = (targetDay && targetDay.dayIndex) ? Number(targetDay.dayIndex) : (currentCancellingDayIndex || 1);
      const cancelledDateStr = targetDate || (targetDay && targetDay.date) || currentCancellingDateStr || appt.dateStr;
      const sessionReasonText = `Hủy buổi ${cancelledDayIdx} (ngày ${safeDmy(cancelledDateStr)}): ${finalReasonText}`;

      if (Array.isArray(appt.scheduleDays)) {
        appt.scheduleDays.forEach((d, idx) => {
          if (!d.dayIndex) d.dayIndex = idx + 1;
          const isTarget = (targetDay && d === targetDay) ||
                           (cancelledDateStr && normDate(d.date) === normDate(cancelledDateStr)) ||
                           (!cancelledDateStr && Number(d.dayIndex) === Number(cancelledDayIdx));
          if (isTarget) {
            d.status = 'CANCELLED';
            d.statusText = `Đã hủy buổi ${d.dayIndex}`;
            d.cancelledDate = cancelledDateStr;
            d.cancelReason = sessionReasonText;
            d.refundAmount = isPrepaid ? refundAmount : 0;
            d.refundStatus = (isPrepaid && refundAmount > 0) ? 'PENDING' : 'NONE';
            d.refundBankName = refundBankName;
            d.refundAccountNumber = refundAccountNumber;
            d.refundAccountHolder = refundAccountHolder || curCancellingUserName;
            d.refundQrImage = refundQrImage;
          }
        });
      }

      const activeDays = (appt.scheduleDays || []).filter(d => {
        const dst = String(d.status || '').toLowerCase();
        return dst !== 'cancelled' && dst !== 'da_huy' && dst !== 'cancel';
      });
      const stillHasActiveDays = activeDays.length > 0;

      appt.totalDays = (appt.scheduleDays && appt.scheduleDays.length > 0) ? appt.scheduleDays.length : totalDays;
      appt.shiftCount = activeDays.length;
      if (stillHasActiveDays) {
        appt.dateStr = activeDays[0].date;
        appt.appointmentDate = activeDays[0].date;
        appt.timeRange = activeDays[0].slot || appt.timeRange;
        appt.timeSlot = activeDays[0].slot || appt.timeSlot;
      } else if (cancelledDateStr) {
        appt.dateStr = cancelledDateStr;
        appt.appointmentDate = cancelledDateStr;
      }
      appt.scheduleDaysJson = JSON.stringify(appt.scheduleDays || []);
      appt.status = stillHasActiveDays ? 'confirmed' : 'CANCELLED';

      if (!stillHasActiveDays) {
        try {
          let cancelledList = JSON.parse(localStorage.getItem('bbcare_cancelled_appt_codes') || '[]');
          if (!cancelledList.includes(cleanTargetCode)) cancelledList.push(cleanTargetCode);
          const cleanNoPrefix = cleanTargetCode.replace(/^bk-/, '');
          if (!cancelledList.includes(cleanNoPrefix)) cancelledList.push(cleanNoPrefix);
          if (appt.id && !cancelledList.includes(String(appt.id).toLowerCase())) {
            cancelledList.push(String(appt.id).toLowerCase());
          }
          localStorage.setItem('bbcare_cancelled_appt_codes', JSON.stringify(cancelledList));
        } catch(e) {}
      }

      // Cập nhật trực tiếp vào đối tượng trong APPOINTMENTS_HISTORY
      if (typeof APPOINTMENTS_HISTORY !== 'undefined' && Array.isArray(APPOINTMENTS_HISTORY)) {
        const hIdx = APPOINTMENTS_HISTORY.findIndex(x => {
          const c = (x.code || '').replace(/#/g, '').trim().toLowerCase();
          const id = String(x.id || '').toLowerCase();
          return c === cleanTargetCode || id === cleanTargetCode || c.includes(cleanTargetCode) || cleanTargetCode.includes(c);
        });
        if (hIdx !== -1) {
          APPOINTMENTS_HISTORY[hIdx].scheduleDays = appt.scheduleDays;
          APPOINTMENTS_HISTORY[hIdx].scheduleDaysJson = appt.scheduleDaysJson;
          APPOINTMENTS_HISTORY[hIdx].status = appt.status;
          APPOINTMENTS_HISTORY[hIdx].dateStr = appt.dateStr;
          APPOINTMENTS_HISTORY[hIdx].appointmentDate = appt.appointmentDate;
        }
      }
      if (typeof window !== 'undefined') window.APPOINTMENTS_HISTORY = APPOINTMENTS_HISTORY;

      // Lưu chuẩn bằng saveStoredAppointments() để không bị loadStoredAppointments() ghi đè
      if (typeof saveStoredAppointments === 'function') {
        saveStoredAppointments();
      }
      try {
        localStorage.setItem('bbcare_appointments_db', JSON.stringify(APPOINTMENTS_HISTORY));
      } catch(e) {}

      // Gửi API yêu cầu hoàn tiền buổi lẻ về Cổng Staff
      fetch('/api/appointments/cancel-by-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: currentCancellingApptCode,
          cancelType: 'SESSION',
          cancelledDate: cancelledDateStr,
          dayIndex: cancelledDayIdx,
          scheduleDaysJson: JSON.stringify(appt.scheduleDays),
          reason: sessionReasonText,
          refundAmount: refundAmount,
          refundBankName: refundBankName,
          refundAccountNumber: refundAccountNumber,
          refundAccountHolder: refundAccountHolder || curCancellingUserName,
          refundQrImage: refundQrImage,
          requesterName: curCancellingUserName,
          userEmail: curCancellingUserEmail
        })
      }).catch(e => console.warn(e));

      // Tìm Y tá cụ thể phụ trách buổi bị hủy này
      let targetCancelledNurseId = '';
      let targetCancelledNurseName = '';
      if (targetDay && targetDay.nurseId && targetDay.nurseId !== 'auto' && targetDay.nurseId !== 'none') {
        targetCancelledNurseId = String(targetDay.nurseId).toLowerCase();
        targetCancelledNurseName = targetDay.nurseName || '';
      } else if (appt) {
        if (appt.nurse && appt.nurse.id) targetCancelledNurseId = String(appt.nurse.id).toLowerCase();
        else if (appt.nurseId) targetCancelledNurseId = String(appt.nurseId).toLowerCase();
        if (appt.nurse && (appt.nurse.fullName || appt.nurse.name)) {
          targetCancelledNurseName = appt.nurse.fullName || appt.nurse.name;
        } else if (appt.nurseName) {
          targetCancelledNurseName = appt.nurseName;
        }
      }

      const singleCancelPayload = {
        type: 'APPOINTMENT_CANCELLED',
        cancelType: 'SESSION',
        code: currentCancellingApptCode,
        cancelledDate: cancelledDateStr,
        dayIndex: cancelledDayIdx,
        patientName: (appt ? (appt.patientName || appt.name) : '') || 'Bệnh nhân',
        reason: sessionReasonText || finalReasonText || 'Khách báo bận đột xuất',
        refundAmount: refundAmount || 0,
        refundBankName: refundBankName || '',
        refundAccountNumber: refundAccountNumber || '',
        refundAccountHolder: refundAccountHolder || curCancellingUserName,
        targetNurseId: targetCancelledNurseId,
        targetNurseName: targetCancelledNurseName,
        time: Date.now()
      };

      // Đồng bộ tức thời sang Cổng Y Tá & Staff
      if (typeof BroadcastChannel !== 'undefined') {
        try {
          new BroadcastChannel('bbcare_nurse_sync').postMessage(singleCancelPayload);
        } catch(_) {}
      }
      try {
        localStorage.setItem('bbcare_appointment_cancelled_event', JSON.stringify(singleCancelPayload));
        localStorage.setItem('bbcare_appointments_sync_trigger', Date.now());
      } catch(e) {}

      closeModal('cancelApptModal');
      showToast(`✓ Đã hủy Buổi ${cancelledDayIdx} (${safeDmy(cancelledDateStr)}). Yêu cầu hoàn tiền ${refundAmount.toLocaleString()}đ đã gửi tới Cổng Staff!`, 'success');
      if (typeof renderProfilePage === 'function') renderProfilePage(true);
      return;
    }
  }

  // =========================================================================
  // TRƯỜNG HỢP B: HỦY TOÀN BỘ GÓI HỢP ĐỒNG (FULL PACKAGE CANCEL)
  // =========================================================================
  if (appt.scheduleDays && appt.scheduleDays.length) {
    appt.scheduleDays.forEach(d => {
      if (d.status !== 'COMPLETED') {
        d.status = 'CANCELLED';
        d.statusText = 'Đã hủy theo toàn bộ gói';
      }
    });
  }

  appt.status = 'CANCELLED';
  appt.statusText = 'Đã hủy toàn bộ hợp đồng';
  appt.cancelReason = finalReasonText;
  if (isPrepaid) {
    appt.refundAmount = refundAmount;
    appt.refundBankName = refundBankName;
    appt.refundAccountNumber = refundAccountNumber;
    appt.refundAccountHolder = refundAccountHolder;
    appt.refundQrImage = refundQrImage;
    appt.refundStatus = 'PENDING';
  }

  // Luôn luôn đưa mã vào danh sách đen cancelledList để vĩnh viễn không hiển thị lại ở màn hình khách
  try {
    let cancelledList = JSON.parse(localStorage.getItem('bbcare_cancelled_appt_codes') || '[]');
    if (!cancelledList.includes(cleanTargetCode)) cancelledList.push(cleanTargetCode);
    const cleanNoPrefix = cleanTargetCode.replace(/^bk-/, '');
    if (!cancelledList.includes(cleanNoPrefix)) cancelledList.push(cleanNoPrefix);
    if (appt.id && !cancelledList.includes(String(appt.id).toLowerCase())) {
      cancelledList.push(String(appt.id).toLowerCase());
    }
    localStorage.setItem('bbcare_cancelled_appt_codes', JSON.stringify(cancelledList));
  } catch(e) {}

  // Xóa sạch hoàn toàn khỏi APPOINTMENTS_HISTORY của khách
  APPOINTMENTS_HISTORY = APPOINTMENTS_HISTORY.filter(x => {
    const c = (x.code || '').replace(/#/g, '').trim().toLowerCase();
    const id = String(x.id || '').toLowerCase();
    return c !== cleanTargetCode && id !== cleanTargetCode && !cleanTargetCode.includes(c) && !c.includes(cleanTargetCode);
  });
  if (typeof window !== 'undefined') window.APPOINTMENTS_HISTORY = APPOINTMENTS_HISTORY;

  // Cập nhật db và xóa sạch khỏi localStorage
  try {
    if (typeof saveStoredAppointments === 'function') saveStoredAppointments();
    const raw = localStorage.getItem('bbcare_appointments_db');
    if (raw) {
      let list = JSON.parse(raw);
      list = list.filter(x => {
        const c = (x.code || '').replace(/#/g, '').trim().toLowerCase();
        const id = String(x.id || '').toLowerCase();
        return c !== cleanTargetCode && id !== cleanTargetCode && !cleanTargetCode.includes(c) && !c.includes(cleanTargetCode);
      });
      localStorage.setItem('bbcare_appointments_db', JSON.stringify(list));
    }
    const userKey = (typeof getApptStorageKey === 'function') ? getApptStorageKey() : null;
    if (userKey) {
      const rawU = localStorage.getItem(userKey);
      if (rawU) {
        let listU = JSON.parse(rawU);
        listU = listU.filter(x => {
          const c = (x.code || '').replace(/#/g, '').trim().toLowerCase();
          const id = String(x.id || '').toLowerCase();
          return c !== cleanTargetCode && id !== cleanTargetCode && !cleanTargetCode.includes(c) && !c.includes(cleanTargetCode);
        });
        localStorage.setItem(userKey, JSON.stringify(listU));
      }
    }
  } catch(e) {}

  // Xóa latest_booked_date nếu trùng ngày
  try {
    const latestDate = localStorage.getItem('bbcare_latest_booked_date');
    if (latestDate && (appt.dateStr === latestDate || (appt.scheduleDays && appt.scheduleDays.some(s => s.date === latestDate)))) {
      localStorage.removeItem('bbcare_latest_booked_date');
    }
  } catch(e) {}

  // Gửi lệnh hủy cả gói xuống CSDL SQL
  const curCancellingPkgUserName = (typeof getCurrentUserName === 'function' ? getCurrentUserName() : '') || (typeof localStorage !== 'undefined' ? (localStorage.getItem('bbcare_user_name') || localStorage.getItem('loggedUserName') || '') : '') || appt.contactPerson || 'Nguyễn Văn An';
  const curCancellingPkgUserEmail = (typeof getCurrentUserEmail === 'function' ? getCurrentUserEmail() : '') || (typeof localStorage !== 'undefined' ? (localStorage.getItem('bbcare_user_email') || '') : '') || appt.userEmail || '';

  fetch('/api/appointments/cancel-by-code', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      code: currentCancellingApptCode,
      cancelType: 'FULL_PACKAGE',
      scheduleDaysJson: JSON.stringify(appt.scheduleDays || []),
      reason: finalReasonText,
      refundAmount: refundAmount,
      refundBankName: refundBankName,
      refundAccountNumber: refundAccountNumber,
      refundAccountHolder: refundAccountHolder || curCancellingPkgUserName,
      refundQrImage: refundQrImage,
      requesterName: curCancellingPkgUserName,
      userEmail: curCancellingPkgUserEmail
    })
  }).then(r => r.json()).then(res => {
    console.log('>> Đã hủy toàn bộ gói trên SQL Server:', res);
  }).catch(err => console.warn('Lỗi gọi API hủy ca:', err));

  // Thu thập tất cả các Y tá tham gia gói hợp đồng này
  const allPkgNurseIds = new Set();
  const allPkgNurseNames = new Set();
  if (appt) {
    if (appt.nurse && appt.nurse.id) allPkgNurseIds.add(String(appt.nurse.id).toLowerCase());
    if (appt.nurseId) allPkgNurseIds.add(String(appt.nurseId).toLowerCase());
    if (appt.nurse && (appt.nurse.fullName || appt.nurse.name)) allPkgNurseNames.add(appt.nurse.fullName || appt.nurse.name);
    if (appt.nurseName) allPkgNurseNames.add(appt.nurseName);
    if (Array.isArray(appt.scheduleDays)) {
      appt.scheduleDays.forEach(d => {
        if (d && d.nurseId && d.nurseId !== 'auto' && d.nurseId !== 'none') allPkgNurseIds.add(String(d.nurseId).toLowerCase());
        if (d && d.nurseName) allPkgNurseNames.add(d.nurseName);
      });
    }
  }

  const pkgCancelPayload = {
    type: 'APPOINTMENT_CANCELLED',
    cancelType: 'PACKAGE',
    code: currentCancellingApptCode,
    dayIndex: null,
    patientName: (appt ? (appt.patientName || appt.name) : '') || 'Bệnh nhân',
    reason: finalReasonText || 'Khách hủy toàn bộ hợp đồng gói',
    refundAmount: refundAmount || 0,
    refundBankName: refundBankName || '',
    refundAccountNumber: refundAccountNumber || '',
    refundAccountHolder: refundAccountHolder || curCancellingUserName,
    isPrepaid: isPrepaid,
    targetNurseIds: Array.from(allPkgNurseIds),
    targetNurseNames: Array.from(allPkgNurseNames),
    time: Date.now()
  };

  // Đồng bộ tức thời sang Cổng Y Tá & Staff
  if (typeof BroadcastChannel !== 'undefined') {
    try {
      new BroadcastChannel('bbcare_nurse_sync').postMessage(pkgCancelPayload);
    } catch(_) {}
  }
  try {
    localStorage.setItem('bbcare_appointment_cancelled_event', JSON.stringify(pkgCancelPayload));
    localStorage.setItem('bbcare_appointments_sync_trigger', Date.now());
  } catch(e) {}

  closeModal('cancelApptModal');
  showToast(isPrepaid 
    ? `✓ Đã hủy toàn bộ gói hợp đồng! Yêu cầu hoàn tiền ${refundAmount.toLocaleString()}đ đã gửi tới Cổng Staff.` 
    : `✓ Đã hủy ca trực #${currentCancellingApptCode} thành công!`, 
  'info');
  if (typeof renderProfilePage === 'function') renderProfilePage(true);
}

function cancelAppointment(code) {
  openCancelAppointmentModal(code);
}

// =========================================================
// 2. TÍNH NĂNG CHỈNH SỬA CA ĐẶT & ĐỔI LỊCH TOÀN BỘ GÓI
// =========================================================
let currentEditingApptCode = null;
let currentEditingDayIndex = null;
let currentEditingPackageCode = null;
let currentEditingOriginalDate = null;
let currentEditingOriginalSlot = null;
let currentEditingOriginalAddr = null;
let currentEditingOriginalNotes = null;

function getSlotBasePrice(slot) {
  if (!slot) return 220000;
  const s = slot.toLowerCase();
  if (s.includes('24/24') || s.includes('toàn thời gian')) return 1200000;
  if (s.includes('đêm') || s.includes('19:00 - 07:00') || s.includes('khuya')) return 650000;
  if (s.includes('tối') || s.includes('17:00') || s.includes('18:00') || s.includes('20:00')) return 350000;
  return 220000; // Ca sáng, trưa, chiều
}

// Hàm kiểm tra trùng khung giờ khi dời lịch ca trực (Cùng ngày nhưng khác khung giờ: ĐƯỢC PHÉP; Trùng khung giờ: CHẶN CẢNH BÁO)
function checkCustomerRescheduleConflict(editingCode, targetDate, targetSlot, editingDayIndex) {
  if (!targetDate || !targetSlot) return null;
  const normDate = s => {
    if (!s) return '';
    const parts = String(s).split('-');
    if (parts.length === 3) {
      return `${parts[0]}-${String(parts[1]).padStart(2, '0')}-${String(parts[2]).padStart(2, '0')}`;
    }
    return s;
  };
  const targetDateClean = normDate(targetDate);
  const cleanBaseCode = (editingCode || '').replace(/\s*\(Buổi.*?\)/i, '').replace(/#/g, '').trim().toLowerCase();
  
  const userAppts = (typeof getUserAppointments === 'function') ? getUserAppointments() : (typeof APPOINTMENTS_HISTORY !== 'undefined' ? APPOINTMENTS_HISTORY : []);
  const safeDmy = s => (typeof dmy === 'function' ? dmy(s) : (s ? s.split('-').reverse().join('/') : ''));

  const testConflict = (slotA, slotB) => {
    if (typeof window.isTimeSlotConflict === 'function') {
      return window.isTimeSlotConflict(slotA, slotB);
    }
    const parseSlot = slot => {
      const s = String(slot || '').toLowerCase();
      if (s.includes('24 giờ') || s.includes('24/24') || s.includes('ca_24h') || s.includes('trọn gói')) return { start: 0, end: 1440, is24h: true };
      const m = s.match(/([0-9]{1,2}):([0-9]{2})/g);
      if (m && m.length >= 2) {
        const [h1, m1] = m[0].split(':').map(Number);
        const [h2, m2] = m[1].split(':').map(Number);
        let start = h1 * 60 + m1, end = h2 * 60 + m2;
        if (end <= start) end += 1440;
        return { start, end, is24h: false };
      }
      return { start: 8 * 60, end: 12 * 60, is24h: false };
    };
    const t1 = parseSlot(slotA), t2 = parseSlot(slotB);
    if (t1.is24h || t2.is24h) return true;
    return Math.max(t1.start, t2.start) < Math.min(t1.end, t2.end);
  };

  for (const appt of userAppts) {
    if (typeof isCancelledStatus === 'function' && isCancelledStatus(appt.status, appt.code, appt.id, appt)) continue;
    const apptCode = String(appt.code || appt.id || '').replace(/\s*\(Buổi.*?\)/i, '').replace(/#/g, '').trim().toLowerCase();
    const isSameAppt = (apptCode === cleanBaseCode);

    if (appt.scheduleDays && Array.isArray(appt.scheduleDays) && appt.scheduleDays.length > 0) {
      for (const sd of appt.scheduleDays) {
        if (!sd || !sd.date) continue;
        const sdStatus = String(sd.status || '').toLowerCase();
        if (sdStatus === 'cancelled' || sdStatus === 'da_huy' || sd.refundStatus === 'REFUNDED') continue;
        
        // Nếu là cùng 1 đơn: bỏ qua chính buổi hẹn đang sửa
        if (isSameAppt) {
          if (editingDayIndex && sd.dayIndex === Number(editingDayIndex)) continue;
          if (!editingDayIndex && normDate(sd.date) === targetDateClean) continue;
        }

        if (normDate(sd.date) === targetDateClean) {
          const existingSlot = sd.slot || appt.timeRange || appt.time || 'Ca Sáng (08:00 - 12:00)';
          if (testConflict(targetSlot, existingSlot)) {
            return {
              conflict: true,
              slot: existingSlot,
              date: targetDateClean,
              message: `Bạn đã có ca trực vào khung giờ (${existingSlot}) ngày ${safeDmy(targetDateClean)}. Quý khách có thể chọn khung giờ khác trong ngày này (như Ca Chiều hoặc Ca Tối), hoặc chọn ngày khác nhé!`
            };
          }
        }
      }
    } else {
      if (isSameAppt) continue;
      const apptDate = appt.dateStr || appt.appointmentDate;
      if (normDate(apptDate) === targetDateClean) {
        const existingSlot = appt.timeRange || appt.time || appt.timeSlot || 'Ca Sáng (08:00 - 12:00)';
        if (testConflict(targetSlot, existingSlot)) {
          return {
            conflict: true,
            slot: existingSlot,
            date: targetDateClean,
            message: `Bạn đã có ca trực vào khung giờ (${existingSlot}) ngày ${safeDmy(targetDateClean)} (Mã: ${appt.code || 'đã đặt'}). Quý khách có thể chọn khung giờ khác trong ngày này (như Ca Chiều hoặc Ca Tối), hoặc chọn ngày khác nhé!`
          };
        }
      }
    }
  }
  return null;
}
window.checkCustomerRescheduleConflict = checkCustomerRescheduleConflict;

window.onEditApptSlotChanged = function() {
  const appt = findApptByCode(currentEditingApptCode);
  if (!appt) return;

  const dateVal = $('editApptDate')?.value || '';
  const newSlot = $('editApptTimeRange')?.value || '';
  const origDate = currentEditingOriginalDate || selectedProfDate || appt.dateStr;
  const origSlot = currentEditingOriginalSlot || appt.timeRange || appt.time || '08:00 - 10:00 (Sáng)';

  const cleanSlot = s => (s || '').replace(/[^0-9]/g, '').slice(0, 8);
  const isSameDate = (dateVal === origDate);
  const isSameSlot = cleanSlot(newSlot) === cleanSlot(origSlot);
  const isUnchanged = (isSameDate && isSameSlot);

  const oldPrice = getSlotBasePrice(origSlot);
  const newPrice = getSlotBasePrice(newSlot);
  const diff = newPrice - oldPrice;

  const contentBox = $('editPriceDiffContent');
  if (!contentBox) return;

  const submitBtn = $('btnSubmitEditAppt');
  const fmt = n => Number(n).toLocaleString('vi-VN');
  const safeDmy = s => (typeof dmy === 'function' ? dmy(s) : (s ? s.split('-').reverse().join('/') : ''));

  // Kiểm tra trùng lịch trước nếu có dời ngày hoặc giờ
  if (!isUnchanged) {
    const conflict = checkCustomerRescheduleConflict(currentEditingApptCode, dateVal, newSlot, currentEditingDayIndex);
    if (conflict) {
      contentBox.innerHTML = `
        <div style="background:#fef2f2; border:1.5px solid #f87171; border-radius:10px; padding:12px 14px; color:#991b1b; font-size:12.5px; box-shadow:0 2px 8px rgba(239,68,68,0.1);">
          <div style="font-weight:800; display:flex; align-items:center; gap:6px; margin-bottom:5px; font-size:13px;">
            <i class="fa-solid fa-triangle-exclamation" style="color:#ef4444; font-size:15px;"></i> Trùng khung giờ ca trực đã đặt!
          </div>
          <div style="line-height:1.5; color:#7f1d1d;">${conflict.message}</div>
        </div>
      `;
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<i class="fa-solid fa-ban"></i> Khung Giờ Bị Trùng Lịch';
        submitBtn.style.background = '#94a3b8';
        submitBtn.style.cursor = 'not-allowed';
      }
      return;
    }
  }

  if (submitBtn) {
    submitBtn.disabled = false;
    submitBtn.style.cursor = 'pointer';
  }

  if (isUnchanged) {
    // 1. TRƯỜNG HỢP: GIỮ NGUYÊN NGÀY VÀ GIỜ BAN ĐẦU
    contentBox.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
        <div>
          <span style="font-size:11px; font-weight:800; color:#475569; background:#f1f5f9; padding:3px 8px; border-radius:6px; display:inline-flex; align-items:center; gap:4px; border:1px solid #cbd5e1;">
            <i class="fa-solid fa-lock"></i> ĐANG GIỮ NGUYÊN LỊCH CŨ
          </span>
          <div style="font-size:12.5px; color:#334155; margin-top:5px; font-weight:700;">
            Lịch hiện tại: ${safeDmy(origDate)} &bull; ${origSlot}
          </div>
          <div style="font-size:11.5px; color:#64748b; margin-top:2px;">
            Vui lòng chọn ngày hoặc khung giờ mới nếu bạn muốn dời lịch.
          </div>
        </div>
        <span style="font-size:18px; font-weight:900; color:#64748b;">0 đ</span>
      </div>
    `;
    if (submitBtn) {
      submitBtn.innerHTML = '<i class="fa-solid fa-floppy-disk"></i> Lưu Thông Tin Ca Trực';
      submitBtn.style.background = 'linear-gradient(135deg, #64748b, #475569)';
    }
  } else if (diff === 0) {
    // 2. TRƯỜNG HỢP: ĐỔI NGANG GIÁ (CÙNG GIÁ TIỀN, ĐỔI SANG NGÀY HOẶC GIỜ KHÁC)
    contentBox.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
        <div>
          <span style="font-size:11px; font-weight:800; color:#15803d; background:#dcfce7; padding:3px 8px; border-radius:6px; display:inline-flex; align-items:center; gap:4px;">
            <i class="fa-solid fa-circle-check"></i> ĐỔI LỊCH MIỄN PHÍ
          </span>
          <div style="font-size:12.5px; color:#166534; margin-top:5px; font-weight:700;">
            Không phát sinh chi phí chênh lệch (${fmt(newPrice)}đ)
          </div>
          <div style="font-size:11.5px; color:#15803d; margin-top:2px;">
            Điều dưỡng phụ trách sẽ nhận thông báo và xác nhận giờ mới cho bạn.
          </div>
        </div>
        <span style="font-size:18px; font-weight:900; color:#16a34a;">0 đ</span>
      </div>
    `;
    if (submitBtn) {
      submitBtn.innerHTML = '<i class="fa-solid fa-floppy-disk"></i> Gửi Yêu Cầu Đổi Ca';
      submitBtn.style.background = 'linear-gradient(135deg, #10b981, #059669)';
    }
  } else if (diff > 0) {
    // 3. TRƯỜNG HỢP: ĐỔI CA ĐẮT HƠN (KHÁCH BÙ TIỀN - CÓ MÃ VIETQR)
    const cleanCode = (currentEditingApptCode || '').replace(/\s*\(Buổi.*?\)/i, '').replace(/#/g, '').trim();
    const qrUrl = `https://img.vietqr.io/image/MB-0935472678-compact2.png?amount=${diff}&addInfo=BBCARE%20DOI%20CA%20${encodeURIComponent(cleanCode)}&accountName=BBCARE`;

    contentBox.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:8px;">
        <div>
          <span style="font-size:11px; font-weight:800; color:#b45309; background:#fef3c7; padding:3px 8px; border-radius:6px; display:inline-flex; align-items:center; gap:4px;">
            <i class="fa-solid fa-coins"></i> PHÍ CHÊNH LỆCH CA MỚI
          </span>
          <div style="font-size:12.5px; color:#92400e; margin-top:5px; font-weight:700;">
            Giá ca thay đổi: ${fmt(oldPrice)}đ &rarr; ${fmt(newPrice)}đ
          </div>
        </div>
        <span style="font-size:18px; font-weight:900; color:#dc2626;">+${fmt(diff)} đ</span>
      </div>
      <div style="background:#fff; border:1px solid #fde68a; border-radius:8px; padding:10px 12px;">
        <label style="font-size:12px; font-weight:800; color:#78350f; display:block; margin-bottom:6px;">Hình thức thanh toán chênh lệch (${fmt(diff)}đ):</label>
        <div style="display:flex; gap:16px; font-size:12.5px; color:#92400e; flex-wrap:wrap; margin-bottom:8px;">
          <label style="cursor:pointer; display:flex; align-items:center; gap:6px;">
            <input type="radio" name="editPayMethod" value="VIETQR" checked onchange="toggleEditApptPayMethod('VIETQR')">
            <strong>Chuyển khoản VietQR</strong>
          </label>
          <label style="cursor:pointer; display:flex; align-items:center; gap:6px;">
            <input type="radio" name="editPayMethod" value="CASH" onchange="toggleEditApptPayMethod('CASH')">
            <strong>Tiền mặt khi điều dưỡng đến</strong>
          </label>
        </div>

        <!-- KHUNG HIỂN THỊ MÃ VIETQR CHUYỂN KHOẢN TỰ ĐỘNG -->
        <div id="editApptQrBox" style="margin-top:8px; padding:12px; background:#f8fafc; border:1.5px dashed #0284c7; border-radius:10px; display:flex; gap:14px; align-items:center; flex-wrap:wrap;">
          <div style="background:#fff; padding:6px; border-radius:8px; border:1px solid #e2e8f0; display:flex; align-items:center; justify-content:center; width:110px; height:110px; flex-shrink:0;">
            <img src="${qrUrl}" alt="Mã VietQR" style="width:100%; height:100%; object-fit:contain;">
          </div>
          <div style="flex:1; min-width:180px; font-size:12px; color:#1e293b;">
            <div style="font-weight:800; color:#0369a1; margin-bottom:4px; font-size:12.5px;"><i class="fa-solid fa-qrcode"></i> Quét mã VietQR chuyển khoản bù phí:</div>
            <div style="margin-bottom:2px;">Ngân hàng: <strong>MB Bank (Quân Đội)</strong></div>
            <div style="margin-bottom:2px;">Số tài khoản: <strong style="color:#0284c7; font-size:13px; letter-spacing:0.5px;">0935472678</strong></div>
            <div style="margin-bottom:2px;">Chủ tài khoản: <strong>BBCARE</strong></div>
            <div style="margin-bottom:2px;">Số tiền: <strong style="color:#dc2626; font-size:13px;">+${fmt(diff)}đ</strong></div>
            <div style="font-size:11px; color:#64748b; margin-top:4px;">Nội dung CK: <strong style="color:#0f172a;">BBCARE DOI CA ${cleanCode}</strong></div>
          </div>
        </div>

        <div id="editApptCashBox" style="display:none; margin-top:8px; padding:10px 12px; background:#f0fdf4; border:1px solid #86efac; border-radius:8px; font-size:12px; color:#166534;">
          <i class="fa-solid fa-hand-holding-dollar"></i> <strong>Thanh toán trực tiếp:</strong> Quý khách vui lòng gửi khoản tiền bù <strong>+${fmt(diff)}đ</strong> trực tiếp cho Điều dưỡng khi đến phục vụ ca này.
        </div>
      </div>
    `;
    if (submitBtn) {
      submitBtn.innerHTML = `<i class="fa-solid fa-floppy-disk"></i> Gửi Yêu Cầu Đổi Ca (+${fmt(diff)}đ)`;
      submitBtn.style.background = 'linear-gradient(135deg, #d97706, #b45309)';
    }
  } else {
    // 4. TRƯỜNG HỢP: ĐỔI CA RẺ HƠN (HOÀN TIỀN THỪA)
    const surplus = Math.abs(diff);
    contentBox.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
        <div>
          <span style="font-size:11px; font-weight:800; color:#0369a1; background:#e0f2fe; padding:3px 8px; border-radius:6px; display:inline-flex; align-items:center; gap:4px;">
            <i class="fa-solid fa-wallet"></i> HOÀN TIỀN CHÊNH LỆCH
          </span>
          <div style="font-size:12.5px; color:#0c4a6e; margin-top:5px; font-weight:700;">
            Giá ca thay đổi: ${fmt(oldPrice)}đ &rarr; ${fmt(newPrice)}đ
          </div>
          <div style="font-size:11.5px; color:#0369a1; margin-top:2px;">
            Hoàn lại ${fmt(surplus)}đ vào Ví số dư BBCare của bạn.
          </div>
        </div>
        <span style="font-size:18px; font-weight:900; color:#0284c7;">-${fmt(surplus)} đ</span>
      </div>
    `;
    if (submitBtn) {
      submitBtn.innerHTML = `<i class="fa-solid fa-floppy-disk"></i> Gửi Yêu Cầu Đổi Ca (Hoàn ${fmt(surplus)}đ)`;
      submitBtn.style.background = 'linear-gradient(135deg, #0284c7, #0369a1)';
    }
  }
};

window.toggleEditApptPayMethod = function(method) {
  const qrBox = $('editApptQrBox');
  const cashBox = $('editApptCashBox');
  if (method === 'CASH') {
    if (qrBox) qrBox.style.display = 'none';
    if (cashBox) cashBox.style.display = 'block';
  } else {
    if (qrBox) qrBox.style.display = 'flex';
    if (cashBox) cashBox.style.display = 'none';
  }
};

window.toggleEditPackagePayMethod = function(method) {
  const qrBox = $('editPackageQrBox');
  const cashBox = $('editPackageCashBox');
  if (method === 'CASH') {
    if (qrBox) qrBox.style.display = 'none';
    if (cashBox) cashBox.style.display = 'block';
  } else {
    if (qrBox) qrBox.style.display = 'flex';
    if (cashBox) cashBox.style.display = 'none';
  }
};

window.appendEditNote = function(text) {
  const notesEl = $('editApptNotes');
  if (!notesEl) return;
  if (notesEl.value.trim()) {
    notesEl.value += ' · ' + text;
  } else {
    notesEl.value = text;
  }
};

function openEditAppointmentModal(code, isSingleSession, sessionDate, dayIndex) {
  const appt = findApptByCode(code);
  if (!appt) {
    console.warn('Không tìm thấy ca hẹn để chỉnh sửa:', code);
    alert('Không tìm thấy ca hẹn để chỉnh sửa: ' + code);
    return;
  }

  // Kiểm tra ngăn chặn nếu ca trực hoặc buổi hẹn đã qua ngày hoặc đã kết thúc
  const todayStr = (window.ymd ? window.ymd(0) : new Date().toISOString().split('T')[0]);
  const curHour = new Date().getHours();

  let targetSessionDate = sessionDate;
  if (!targetSessionDate && dayIndex && appt.scheduleDays) {
    const sd = appt.scheduleDays.find(d => d.dayIndex === Number(dayIndex));
    if (sd) targetSessionDate = sd.date;
  }
  if (!targetSessionDate) {
    targetSessionDate = appt.dateStr || appt.appointmentDate;
  }

  let endHour = 12;
  const timeStr = String(appt.timeRange || appt.time || '').toLowerCase();
  if (timeStr.includes('chiều') || timeStr.includes('17:00') || timeStr.includes('13:00')) {
    endHour = 17;
  } else if (timeStr.includes('tối') || timeStr.includes('21:00') || timeStr.includes('18:00')) {
    endHour = 21;
  } else if (timeStr.includes('24h') || timeStr.includes('trọn gói')) {
    endHour = 23;
  }

  const isPast = (targetSessionDate && targetSessionDate < todayStr) || (targetSessionDate === todayStr && curHour >= endHour);
  const isCompleted = appt.status === 'COMPLETED' || appt.status === 'shift_ended' ||
    (dayIndex && appt.scheduleDays && appt.scheduleDays.some(d => d.dayIndex === Number(dayIndex) && d.status === 'completed'));

  if (isPast || isCompleted) {
    showToast('⚠️ Ca trực này đã diễn ra hoặc đã kết thúc trong quá khứ, không thể đổi lịch!', 'warning');
    return;
  }

  currentEditingApptCode = appt.code || code;
  currentEditingDayIndex = (dayIndex !== undefined && dayIndex !== null) ? Number(dayIndex) : null;

  const codeEl = $('editApptCode'); 
  if (codeEl) {
    codeEl.innerText = currentEditingApptCode + (currentEditingDayIndex ? ` (Buổi ${currentEditingDayIndex})` : '');
  }
  const servEl = $('editApptService'); if (servEl) servEl.innerText = appt.service || 'Chăm sóc y tế tại nhà';
  const nurseEl = $('editApptNurse'); if (nurseEl) nurseEl.innerText = `${appt.nurseName || 'ĐĐ. Nguyễn Thị Ánh Hồng'} (SĐT: ${appt.nursePhone || '0905 678 899'})`;
  const callBtn = $('editApptCallNurseBtn');
  if (callBtn) {
    const rawP = (appt.nursePhone || '0905678899').replace(/[^0-9]/g, '');
    callBtn.href = 'tel:' + rawP;
    callBtn.title = 'Gọi trực tiếp cho ' + (appt.nurseName || 'Y tá');
  }

  // Điền ngày hẹn
  const dateEl = $('editApptDate');
  let initialDate = '';
  if (dateEl) {
    const todayStr = (window.ymd ? window.ymd(0) : new Date().toISOString().split('T')[0]);
    dateEl.min = todayStr;
    const matchSelectedDay = (selectedProfDate && appt.scheduleDays && appt.scheduleDays.some(s => s.date === selectedProfDate));
    initialDate = sessionDate || (matchSelectedDay ? selectedProfDate : (appt.dateStr || todayStr));
    dateEl.value = initialDate;
  }

  // Điền khung giờ (khớp chuẩn xác, không sinh duplicate option)
  const timeEl = $('editApptTimeRange');
  let initialSlot = '';
  if (timeEl) {
    Array.from(timeEl.options).forEach(opt => {
      if (opt.getAttribute('data-temp') === 'true') opt.remove();
    });

    const targetSlot = (currentEditingDayIndex && appt.scheduleDays)
      ? (appt.scheduleDays.find(sd => sd.dayIndex === currentEditingDayIndex)?.slot || appt.timeRange)
      : (appt.timeRange || appt.time || '');

    const cleanT = (targetSlot || '').replace(/[^0-9]/g, '').slice(0, 8);
    let matched = Array.from(timeEl.options).find(o => o.value === targetSlot);
    if (!matched && cleanT) {
      matched = Array.from(timeEl.options).find(o => o.value.replace(/[^0-9]/g, '').slice(0, 8) === cleanT);
    }
    if (matched) {
      timeEl.value = matched.value;
      initialSlot = matched.value;
    } else if (targetSlot) {
      const opt = document.createElement('option');
      opt.value = targetSlot;
      opt.textContent = targetSlot;
      opt.setAttribute('data-temp', 'true');
      timeEl.appendChild(opt);
      timeEl.value = targetSlot;
      initialSlot = targetSlot;
    }
  }

  // Điền địa chỉ & ghi chú
  const addrEl = $('editApptAddr');
  if (addrEl) addrEl.value = appt.addr || localStorage.getItem('bbcare_user_addr') || 'Lô 02-B2-05 Hoàng Trung Thông, Q. Liên Chiểu, TP. Đà Nẵng';

  const notesEl = $('editApptNotes');
  if (notesEl) notesEl.value = appt.notes || '';

  currentEditingOriginalDate = initialDate;
  currentEditingOriginalSlot = initialSlot || (timeEl ? timeEl.value : '');
  currentEditingOriginalAddr = addrEl ? addrEl.value : (appt.addr || '');
  currentEditingOriginalNotes = notesEl ? notesEl.value : (appt.notes || '');

  // Tính toán tiền bạc chênh lệch
  onEditApptSlotChanged();

  openModal('editAppointmentModal');
}

window.openEditSingleSessionModal = function(code, sessionDate, dayIndex) {
  openEditAppointmentModal(code, true, sessionDate, dayIndex);
};

window.onEditPackageSlotChanged = function() {
  const appt = findApptByCode(currentEditingPackageCode);
  if (!appt) return;

  const targetSlot = $('editPackageTimeRange')?.value || 'KEEP';
  const shiftDays = Number($('editPackageShiftDays')?.value || 0);

  // Lấy các buổi còn lại chưa hoàn thành
  let remainingDays = [];
  if (appt.scheduleDays && appt.scheduleDays.length > 0) {
    remainingDays = appt.scheduleDays.filter(sd => sd.status !== 'completed');
    if (remainingDays.length === 0) remainingDays = appt.scheduleDays;
  }
  const remainingCount = remainingDays.length || appt.totalDays || 1;

  let totalDiff = 0;
  let oldAvgPrice = 0;
  let newAvgPrice = 0;

  if (targetSlot === 'KEEP') {
    totalDiff = 0;
  } else {
    const newPrice = getSlotBasePrice(targetSlot);
    newAvgPrice = newPrice;
    let sumOld = 0;
    if (remainingDays.length > 0) {
      remainingDays.forEach(sd => {
        const oldP = getSlotBasePrice(sd.slot || appt.timeRange);
        sumOld += oldP;
        totalDiff += (newPrice - oldP);
      });
      oldAvgPrice = Math.round(sumOld / remainingDays.length);
    } else {
      const oldP = getSlotBasePrice(appt.timeRange);
      oldAvgPrice = oldP;
      totalDiff = (newPrice - oldP) * remainingCount;
    }
  }

  const contentBox = $('editPackagePriceDiffContent');
  if (!contentBox) return;

  const submitBtn = $('btnSubmitEditPackage');
  const fmt = n => Number(n).toLocaleString('vi-VN');

  if (targetSlot === 'KEEP' && shiftDays === 0) {
    // 1. Giữ nguyên
    contentBox.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
        <div>
          <span style="font-size:11px; font-weight:800; color:#475569; background:#f1f5f9; padding:3px 8px; border-radius:6px; display:inline-flex; align-items:center; gap:4px; border:1px solid #cbd5e1;">
            <i class="fa-solid fa-lock"></i> ĐANG GIỮ NGUYÊN LỘ TRÌNH GÓI
          </span>
          <div style="font-size:12.5px; color:#334155; margin-top:5px; font-weight:700;">
            Gói gồm ${remainingCount} buổi chưa hoàn thành.
          </div>
          <div style="font-size:11.5px; color:#64748b; margin-top:2px;">
            Vui lòng chọn khung giờ mới hoặc số ngày lùi nếu bạn muốn dời lịch gói.
          </div>
        </div>
        <span style="font-size:18px; font-weight:900; color:#64748b;">0 đ</span>
      </div>
    `;
    if (submitBtn) {
      submitBtn.innerHTML = '<i class="fa-solid fa-floppy-disk"></i> Lưu Thay Đổi Gói';
      submitBtn.style.background = 'linear-gradient(135deg, #64748b, #475569)';
    }
  } else if (totalDiff === 0) {
    // 2. Ngang giá
    contentBox.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
        <div>
          <span style="font-size:11px; font-weight:800; color:#15803d; background:#dcfce7; padding:3px 8px; border-radius:6px; display:inline-flex; align-items:center; gap:4px;">
            <i class="fa-solid fa-circle-check"></i> ĐỔI GÓI MIỄN PHÍ (${remainingCount} BUỔI)
          </span>
          <div style="font-size:12.5px; color:#166534; margin-top:5px; font-weight:700;">
            Không phát sinh phụ phí chênh lệch (${targetSlot !== 'KEEP' ? targetSlot : 'Giữ khung giờ'})
          </div>
          <div style="font-size:11.5px; color:#15803d; margin-top:2px;">
            Áp dụng cho ${remainingCount} buổi còn lại. Điều dưỡng phụ trách sẽ nhận yêu cầu để xác nhận lộ trình mới.
          </div>
        </div>
        <span style="font-size:18px; font-weight:900; color:#16a34a;">0 đ</span>
      </div>
    `;
    if (submitBtn) {
      submitBtn.innerHTML = '<i class="fa-solid fa-check"></i> Xác Nhận Đổi Toàn Bộ Gói (0đ)';
      submitBtn.style.background = 'linear-gradient(135deg, #0284c7, #0369a1)';
    }
  } else if (totalDiff > 0) {
    // 3. Đắt hơn (Khách bù tiền cho các buổi còn lại - CÓ MÃ VIETQR)
    const cleanPkgCode = (currentEditingPackageCode || '').replace(/\s*\(Buổi.*?\)/i, '').replace(/#/g, '').trim();
    const pkgQrUrl = `https://img.vietqr.io/image/MB-0935472678-compact2.png?amount=${totalDiff}&addInfo=BBCARE%20DOI%20GOI%20${encodeURIComponent(cleanPkgCode)}&accountName=BBCARE`;

    contentBox.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:8px;">
        <div>
          <span style="font-size:11px; font-weight:800; color:#b45309; background:#fef3c7; padding:3px 8px; border-radius:6px; display:inline-flex; align-items:center; gap:4px;">
            <i class="fa-solid fa-coins"></i> PHÍ CHÊNH LỆCH TOÀN GÓI (${remainingCount} BUỔI CHƯA TRỰC)
          </span>
          <div style="font-size:12.5px; color:#92400e; margin-top:5px; font-weight:700;">
            Đơn giá: ${fmt(oldAvgPrice)}đ &rarr; ${fmt(newAvgPrice)}đ &bull; Số buổi áp dụng: <strong>${remainingCount} buổi</strong>
          </div>
        </div>
        <span style="font-size:18px; font-weight:900; color:#dc2626;">+${fmt(totalDiff)} đ</span>
      </div>
      <div style="background:#fff; border:1px solid #fde68a; border-radius:8px; padding:10px 12px;">
        <label style="font-size:12px; font-weight:800; color:#78350f; display:block; margin-bottom:6px;">Hình thức thanh toán chênh lệch (+${fmt(totalDiff)}đ):</label>
        <div style="display:flex; gap:16px; font-size:12.5px; color:#92400e; flex-wrap:wrap; margin-bottom:8px;">
          <label style="cursor:pointer; display:flex; align-items:center; gap:6px;">
            <input type="radio" name="editPackagePayMethod" value="VIETQR" checked onchange="toggleEditPackagePayMethod('VIETQR')">
            <strong>Chuyển khoản VietQR</strong>
          </label>
          <label style="cursor:pointer; display:flex; align-items:center; gap:6px;">
            <input type="radio" name="editPackagePayMethod" value="CASH" onchange="toggleEditPackagePayMethod('CASH')">
            <strong>Tiền mặt khi điều dưỡng đến</strong>
          </label>
        </div>

        <!-- KHUNG HIỂN THỊ MÃ VIETQR ĐỔI TOÀN BỘ GÓI -->
        <div id="editPackageQrBox" style="margin-top:8px; padding:12px; background:#f8fafc; border:1.5px dashed #0284c7; border-radius:10px; display:flex; gap:14px; align-items:center; flex-wrap:wrap;">
          <div style="background:#fff; padding:6px; border-radius:8px; border:1px solid #e2e8f0; display:flex; align-items:center; justify-content:center; width:110px; height:110px; flex-shrink:0;">
            <img src="${pkgQrUrl}" alt="Mã VietQR" style="width:100%; height:100%; object-fit:contain;">
          </div>
          <div style="flex:1; min-width:180px; font-size:12px; color:#1e293b;">
            <div style="font-weight:800; color:#0369a1; margin-bottom:4px; font-size:12.5px;"><i class="fa-solid fa-qrcode"></i> Quét mã VietQR chuyển khoản toàn gói:</div>
            <div style="margin-bottom:2px;">Ngân hàng: <strong>MB Bank (Quân Đội)</strong></div>
            <div style="margin-bottom:2px;">Số tài khoản: <strong style="color:#0284c7; font-size:13px; letter-spacing:0.5px;">0935472678</strong></div>
            <div style="margin-bottom:2px;">Chủ tài khoản: <strong>BBCARE</strong></div>
            <div style="margin-bottom:2px;">Tổng chênh lệch (${remainingCount} buổi): <strong style="color:#dc2626; font-size:13px;">+${fmt(totalDiff)}đ</strong></div>
            <div style="font-size:11px; color:#64748b; margin-top:4px;">Nội dung CK: <strong style="color:#0f172a;">BBCARE DOI GOI ${cleanPkgCode}</strong></div>
          </div>
        </div>

        <div id="editPackageCashBox" style="display:none; margin-top:8px; padding:10px 12px; background:#f0fdf4; border:1px solid #86efac; border-radius:8px; font-size:12px; color:#166534;">
          <i class="fa-solid fa-hand-holding-dollar"></i> <strong>Thanh toán trực tiếp:</strong> Quý khách có thể gửi tiền mặt bù <strong>+${fmt(totalDiff)}đ</strong> trực tiếp cho Điều dưỡng khi đến phục vụ.
        </div>
      </div>
    `;
    if (submitBtn) {
      submitBtn.innerHTML = `<i class="fa-solid fa-floppy-disk"></i> Gửi Yêu Cầu Đổi Toàn Bộ Gói (+${fmt(totalDiff)}đ)`;
      submitBtn.style.background = 'linear-gradient(135deg, #d97706, #b45309)';
    }
  } else {
    // 4. Rẻ hơn (Hoàn tiền thừa vào ví)
    const surplus = Math.abs(totalDiff);
    contentBox.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
        <div>
          <span style="font-size:11px; font-weight:800; color:#0369a1; background:#e0f2fe; padding:3px 8px; border-radius:6px; display:inline-flex; align-items:center; gap:4px;">
            <i class="fa-solid fa-wallet"></i> HOÀN TIỀN CHÊNH LỆCH (${remainingCount} BUỔI)
          </span>
          <div style="font-size:12.5px; color:#0c4a6e; margin-top:5px; font-weight:700;">
            Đơn giá: ${fmt(oldAvgPrice)}đ &rarr; ${fmt(newAvgPrice)}đ
          </div>
          <div style="font-size:11.5px; color:#0369a1; margin-top:2px;">
            Hoàn lại ${fmt(surplus)}đ vào Ví số dư BBCare của bạn.
          </div>
        </div>
        <span style="font-size:18px; font-weight:900; color:#0284c7;">-${fmt(surplus)} đ</span>
      </div>
    `;
    if (submitBtn) {
      submitBtn.innerHTML = `<i class="fa-solid fa-floppy-disk"></i> Gửi Yêu Cầu Đổi Gói (Hoàn ${fmt(surplus)}đ)`;
      submitBtn.style.background = 'linear-gradient(135deg, #0284c7, #0369a1)';
    }
  }
};

window.openEditEntirePackageModal = function(code) {
  const appt = findApptByCode(code);
  if (!appt) return;

  const todayStr = (window.ymd ? window.ymd(0) : new Date().toISOString().split('T')[0]);
  let remainingDays = [];
  if (appt.scheduleDays && appt.scheduleDays.length > 0) {
    remainingDays = appt.scheduleDays.filter(sd => sd.status !== 'completed' && !(sd.date && sd.date < todayStr));
  }
  if (remainingDays.length === 0 || appt.status === 'COMPLETED' || appt.status === 'shift_ended') {
    showToast('⚠️ Toàn bộ các buổi trong gói chăm sóc này đã hoàn thành hoặc đã qua ngày, không thể đổi lịch gói!', 'warning');
    return;
  }

  currentEditingPackageCode = appt.code || code;

  const codeEl = $('editPackageCode'); if (codeEl) codeEl.innerText = currentEditingPackageCode;
  
  const countEl = $('editPackageDaysCount'); 
  if (countEl) countEl.innerText = remainingDays.length || appt.totalDays || (appt.scheduleDays ? appt.scheduleDays.length : 1);

  const timeEl = $('editPackageTimeRange');
  if (timeEl) timeEl.value = 'KEEP';
  const shiftEl = $('editPackageShiftDays');
  if (shiftEl) shiftEl.value = '0';
  const reasonEl = $('editPackageReason');
  if (reasonEl) reasonEl.value = '';

  onEditPackageSlotChanged();
  openModal('editPackageModal');
};

window.handleEditPackageSubmit = async function(e) {
  e.preventDefault();
  if (!currentEditingPackageCode) return;
  const appt = findApptByCode(currentEditingPackageCode);
  if (!appt) return;

  const targetSlot = $('editPackageTimeRange')?.value || 'KEEP';
  const shiftDays = Number($('editPackageShiftDays')?.value || 0);
  const reason = $('editPackageReason')?.value.trim() || 'Dời đồng loạt toàn bộ gói theo yêu cầu';

  // Lấy danh sách các buổi chưa hoàn thành
  let remainingDays = [];
  if (appt.scheduleDays && appt.scheduleDays.length > 0) {
    remainingDays = appt.scheduleDays.filter(sd => sd.status !== 'completed');
    if (remainingDays.length === 0) remainingDays = appt.scheduleDays;
  }
  const remainingCount = remainingDays.length || appt.totalDays || 1;

  if (targetSlot === 'KEEP' && shiftDays === 0) {
    showToast('ℹ️ Bạn đang chọn giữ nguyên lịch cũ. Vui lòng chọn khung giờ mới hoặc số ngày lùi nếu muốn dời lịch gói!', 'warning');
    return;
  }

  // Tính chênh lệch
  let totalDiff = 0;
  if (targetSlot !== 'KEEP') {
    const newPrice = getSlotBasePrice(targetSlot);
    if (remainingDays.length > 0) {
      remainingDays.forEach(sd => {
        const oldP = getSlotBasePrice(sd.slot || appt.timeRange);
        totalDiff += (newPrice - oldP);
      });
    } else {
      const oldP = getSlotBasePrice(appt.timeRange);
      totalDiff = (newPrice - oldP) * remainingCount;
    }
  }

  const payMethod = (totalDiff > 0 ? (document.querySelector('input[name="editPackagePayMethod"]:checked')?.value || 'VIETQR') : 'NONE');
  const requiresStaff = (totalDiff > 0);

  const submitBtn = $('btnSubmitEditPackage');
  if (submitBtn) {
    submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Đang gửi yêu cầu...';
    submitBtn.disabled = true;
  }

  const cleanBaseCode = (currentEditingPackageCode || '').replace(/\s*\(Buổi.*?\)/i, '').replace(/#/g, '').trim();

  // Tính toán lộ trình ngày & giờ mới trước mà KHÔNG thay đổi trực tiếp ngày thực tế khi chưa được duyệt
  const uncompletedDays = (appt.scheduleDays || []).filter(sd => sd.status !== 'completed');
  const oldStartDate = uncompletedDays.length > 0 ? (uncompletedDays[0].date || appt.dateStr) : (appt.dateStr || '');
  const oldEndDate = uncompletedDays.length > 0 ? (uncompletedDays[uncompletedDays.length - 1].date || appt.dateStr) : (appt.dateStr || '');
  const oldSlot = appt.timeRange || (uncompletedDays[0] ? uncompletedDays[0].slot : '08:00 - 10:00 (Sáng)');
  const requestedSlot = targetSlot !== 'KEEP' ? targetSlot : oldSlot;

  const proposedScheduleDays = (appt.scheduleDays || []).map(sd => {
    const clone = { ...sd };
    if (clone.status !== 'completed') {
      if (targetSlot !== 'KEEP') clone.slot = targetSlot;
      if (shiftDays !== 0 && clone.date) {
        const d = new Date(clone.date);
        d.setDate(d.getDate() + shiftDays);
        clone.date = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        clone.label = `Buổi ${clone.dayIndex || ''} (${clone.date})`;
      }
    }
    return clone;
  });

  const proposedUncompleted = proposedScheduleDays.filter(sd => sd.status !== 'completed');
  const newStartDate = proposedUncompleted.length > 0 ? proposedUncompleted[0].date : oldStartDate;
  const newEndDate = proposedUncompleted.length > 0 ? proposedUncompleted[proposedUncompleted.length - 1].date : oldEndDate;

  // Kiểm tra trùng lịch cho các ngày trong lộ trình mới
  for (const day of proposedUncompleted) {
    const pkgConflict = checkCustomerRescheduleConflict(currentEditingPackageCode, day.date, day.slot || requestedSlot, day.dayIndex);
    if (pkgConflict) {
      if (submitBtn) {
        submitBtn.innerHTML = '<i class="fa-solid fa-floppy-disk"></i> Lưu Thay Đổi Gói';
        submitBtn.disabled = false;
      }
      showToast(`⚠️ Buổi ${day.dayIndex || ''} (${(typeof dmy === 'function' ? dmy(day.date) : day.date)}) sau khi dời bị trùng khung giờ (${pkgConflict.slot}) với một ca trực khác. Quý khách vui lòng chọn số ngày lùi hoặc khung giờ khác!`, 'warning');
      return;
    }
  }

  // Tạo ChangeShiftRequest dạng PACKAGE_CHANGE để Điều dưỡng phụ trách xác nhận
  const changeShiftObj = {
    type: 'PACKAGE_CHANGE',
    isPackageChange: true,
    oldSlot: oldSlot,
    requestedSlot: requestedSlot,
    oldStartDate: oldStartDate,
    oldEndDate: oldEndDate,
    newStartDate: newStartDate,
    newEndDate: newEndDate,
    shiftDays: shiftDays,
    remainingCount: remainingCount,
    priceDiff: totalDiff,
    payMethod: payMethod,
    requiresStaff: requiresStaff,
    notes: reason,
    proposedScheduleDays: proposedScheduleDays,
    status: 'PENDING_NURSE', // Chờ Điều dưỡng trực tiếp bấm đồng ý
    requestedAt: Date.now()
  };

  appt.changeShiftRequest = changeShiftObj;
  if (appt.scheduleDays && appt.scheduleDays.length > 0) {
    appt.scheduleDays.forEach(sd => {
      if (sd.status !== 'completed') {
        sd.changeShiftRequest = changeShiftObj;
      }
    });
  }

  // Hoàn tiền vào ví nếu đổi sang gói rẻ hơn
  if (totalDiff < 0) {
    const surplus = Math.abs(totalDiff);
    const curWallet = Number(localStorage.getItem('bbcare_wallet_balance') || 0);
    localStorage.setItem('bbcare_wallet_balance', curWallet + surplus);
    showToast(`💰 Đã cộng ${surplus.toLocaleString()}đ tiền thừa vào Ví BBCare của bạn!`, 'info');
  }

  const toSafeJson = obj => JSON.stringify(obj).replace(/[\u007F-\uFFFF]/g, c => '\\u' + ('0000' + c.charCodeAt(0).toString(16)).slice(-4));
  try {
    await fetch('/api/appointments/update-by-code', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        code: cleanBaseCode,
        notes: reason,
        scheduleDaysJson: toSafeJson(appt.scheduleDays || []),
        changeShiftRequestJson: toSafeJson(changeShiftObj)
      })
    });
  } catch(err) {
    console.warn('Lỗi gọi API cập nhật gói:', err);
  }

  try {
    if (typeof saveStoredAppointments === 'function') saveStoredAppointments();
    const rawDb = localStorage.getItem('bbcare_appointments_db');
    if (rawDb) {
      let list = JSON.parse(rawDb);
      const target = list.find(x => x.code === currentEditingPackageCode || (x.code && x.code.replace(/#/g,'') === cleanBaseCode));
      if (target) {
        target.changeShiftRequest = changeShiftObj;
        localStorage.setItem('bbcare_appointments_db', JSON.stringify(list));
      }
    }
    const anRaw = localStorage.getItem('bbcare_appointments_history_an');
    if (anRaw) {
      let anList = JSON.parse(anRaw);
      const anTarget = anList.find(x => x.code === currentEditingPackageCode || (x.code && x.code.replace(/#/g,'') === cleanBaseCode));
      if (anTarget) {
        anTarget.changeShiftRequest = changeShiftObj;
        localStorage.setItem('bbcare_appointments_history_an', JSON.stringify(anList));
      }
    }

    const packageEventPayload = {
      type: 'PACKAGE_CHANGE_REQUEST',
      code: cleanBaseCode,
      isPackageChange: true,
      oldSlot: oldSlot,
      requestedSlot: requestedSlot,
      oldStartDate: oldStartDate,
      oldEndDate: oldEndDate,
      newStartDate: newStartDate,
      newEndDate: newEndDate,
      shiftDays: shiftDays,
      remainingCount: remainingCount,
      priceDiff: totalDiff,
      payMethod: payMethod,
      notes: reason,
      appt: appt,
      changeShiftRequest: changeShiftObj,
      time: Date.now()
    };
    localStorage.setItem('bbcare_shift_change_event', JSON.stringify(packageEventPayload));
    localStorage.setItem('bbcare_appointments_sync_trigger', Date.now());

    // Bắn realtime qua BroadcastChannel đến đúng Điều dưỡng phụ trách
    if (typeof BroadcastChannel !== 'undefined') {
      new BroadcastChannel('bbcare_nurse_sync').postMessage(packageEventPayload);
    }
  } catch(err) {}

  if (submitBtn) {
    submitBtn.innerHTML = '<i class="fa-solid fa-check"></i> Đã Gửi Yêu Cầu';
    submitBtn.disabled = false;
  }

  closeModal('editPackageModal');
  showToast(`✓ Đã gửi yêu cầu đổi toàn bộ gói [${currentEditingPackageCode}]! Điều dưỡng phụ trách sẽ nhận thông báo để xác nhận lộ trình mới.`, 'success');
  if (typeof renderProfilePage === 'function') renderProfilePage(true);
};

async function handleEditAppointmentSubmit(e) {
  e.preventDefault();
  if (!currentEditingApptCode) return;

  const appt = findApptByCode(currentEditingApptCode);
  if (!appt) return;

  const todayStr = (window.ymd ? window.ymd(0) : new Date().toISOString().split('T')[0]);
  const dateVal = $('editApptDate')?.value || '';

  if (!dateVal || dateVal < todayStr) {
    showToast('⚠️ Ngày đổi lịch mới không thể ở trong quá khứ so với hôm nay!', 'warning');
    return;
  }

  const origCheckDate = currentEditingOriginalDate || selectedProfDate || appt.dateStr || appt.appointmentDate;
  if ((origCheckDate && origCheckDate < todayStr) || appt.status === 'COMPLETED' || appt.status === 'shift_ended') {
    showToast('⚠️ Ca trực ban đầu đã kết thúc hoặc đã qua ngày hẹn, không thể thực hiện đổi lịch!', 'warning');
    return;
  }
  const timeVal = $('editApptTimeRange')?.value || '';
  const addrVal = $('editApptAddr')?.value.trim() || '';
  const notesVal = $('editApptNotes')?.value.trim() || '';

  const cleanSlot = s => (s || '').replace(/[^0-9]/g, '').slice(0, 8);
  const origDate = currentEditingOriginalDate || selectedProfDate || appt.dateStr;
  const origSlot = currentEditingOriginalSlot || appt.timeRange || appt.time;
  const isSameDate = (dateVal === origDate);
  const isSameSlot = cleanSlot(timeVal) === cleanSlot(origSlot);
  const isUnchangedTime = (isSameDate && isSameSlot);

  const isAddrChanged = Boolean(addrVal && appt.addr && addrVal.trim() !== appt.addr.trim());
  const isNotesChanged = Boolean(notesVal && notesVal.trim() !== (appt.notes || '').trim());

  // TRƯỜNG HỢP: GIỮ NGUYÊN CA BAN ĐẦU
  if (isUnchangedTime) {
    if (!isAddrChanged && !isNotesChanged) {
      showToast('ℹ️ Bạn đang chọn trùng với ngày và giờ trực ban đầu. Vui lòng chọn ngày hoặc khung giờ mới nếu muốn dời lịch!', 'warning');
      return;
    } else {
      appt.addr = addrVal;
      appt.notes = notesVal;
      if (appt.scheduleDays && appt.scheduleDays.length) {
        appt.scheduleDays.forEach(sd => {
          if (sd.dayIndex === currentEditingDayIndex || sd.date === dateVal) {
            sd.addr = addrVal;
            sd.notes = notesVal;
          }
        });
      }
      if (typeof saveStoredAppointments === 'function') saveStoredAppointments();
      fetch('/api/appointments/update-by-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: currentEditingApptCode, newDate: dateVal, newSlot: timeVal, address: addrVal, notes: notesVal })
      }).catch(console.warn);
      closeModal('editAppointmentModal');
      showToast('✓ Đã cập nhật địa chỉ và lời nhắn dặn dò cho Điều dưỡng thành công!', 'success');
      if (typeof renderProfilePage === 'function') renderProfilePage(true);
      return;
    }
  }

  // TRƯỜNG HỢP: CÓ THAY ĐỔI NGÀY / GIỜ THỰC SỰ
  const rescheduleConflict = checkCustomerRescheduleConflict(currentEditingApptCode, dateVal, timeVal, currentEditingDayIndex);
  if (rescheduleConflict) {
    showToast('⚠️ ' + rescheduleConflict.message, 'warning');
    return;
  }

  const oldDate = currentEditingOriginalDate || origDate || appt.dateStr || appt.appointmentDate;
  const oldSlot = currentEditingOriginalSlot || origSlot || appt.timeRange || appt.time || '07:00 – 09:00';
  const oldPrice = getSlotBasePrice(oldSlot);
  const newPrice = getSlotBasePrice(timeVal);
  const diff = newPrice - oldPrice;

  const payMethod = (diff > 0 ? (document.querySelector('input[name="editPayMethod"]:checked')?.value || 'VIETQR') : 'NONE');
  const requiresStaff = (diff > 0); // Bù tiền bắt buộc Staff quản lý

  const submitBtn = e.target.querySelector('button[type="submit"]');
  if (submitBtn) {
    submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Đang điều phối & cập nhật...';
    submitBtn.disabled = true;
  }

  const cleanBaseCode = currentEditingApptCode.replace(/\s*\(Buổi.*?\)/i, '').trim();

  const changeShiftObj = {
    requestedDate: dateVal,
    requestedSlot: timeVal,
    oldDate: oldDate,
    oldSlot: oldSlot,
    dayIndex: currentEditingDayIndex || null,
    notes: notesVal,
    priceDiff: diff,
    requiresStaff: requiresStaff,
    payMethod: payMethod,
    status: requiresStaff ? 'PENDING_STAFF' : 'PENDING_NURSE',
    requestedAt: Date.now()
  };

  appt.changeShiftRequest = changeShiftObj;
  if (appt.scheduleDays && appt.scheduleDays.length) {
    appt.scheduleDays.forEach(sd => {
      if (!currentEditingDayIndex || sd.dayIndex === currentEditingDayIndex || sd.date === oldDate) {
        sd.changeShiftRequest = changeShiftObj;
      }
    });
  }

  // Cập nhật ngay lập tức vào database & localStorage (KHÔNG DELAY)
  try {
    if (typeof saveStoredAppointments === 'function') saveStoredAppointments();
    const rawDb = localStorage.getItem('bbcare_appointments_db');
    if (rawDb) {
      let list = JSON.parse(rawDb);
      const normCode = s => (s || '').replace(/\s*\(Buổi.*?\)/i, '').replace(/#/g,'').trim().toLowerCase();
      const curTarget = normCode(cleanBaseCode);
      const target = list.find(x => {
        const xc = normCode(x.code || x.id);
        return xc === curTarget || xc.includes(curTarget) || curTarget.includes(xc);
      });
      if (target) {
        target.changeShiftRequest = appt.changeShiftRequest;
        localStorage.setItem('bbcare_appointments_db', JSON.stringify(list));
      }
    }
    const anRaw = localStorage.getItem('bbcare_appointments_history_an');
    if (anRaw) {
      let anList = JSON.parse(anRaw);
      const anTarget = anList.find(x => (x.code && x.code.replace(/#/g,'').trim().toLowerCase() === cleanBaseCode.toLowerCase()));
      if (anTarget) {
        anTarget.changeShiftRequest = appt.changeShiftRequest;
        localStorage.setItem('bbcare_appointments_history_an', JSON.stringify(anList));
      }
    }

    const eventPayload = {
      type: 'SHIFT_CHANGE_REQUEST',
      code: cleanBaseCode,
      requestedDate: dateVal,
      requestedSlot: timeVal,
      oldDate: oldDate,
      oldSlot: oldSlot,
      dayIndex: currentEditingDayIndex || null,
      priceDiff: diff,
      requiresStaff: requiresStaff,
      payMethod: payMethod,
      notes: notesVal,
      appt: appt,
      changeShiftRequest: changeShiftObj,
      time: Date.now()
    };
    localStorage.setItem('bbcare_shift_change_event', JSON.stringify(eventPayload));
    localStorage.setItem('bbcare_appointments_sync_trigger', Date.now());

    // Phát tức thời qua BroadcastChannel đa tab (0ms latency đến thẳng Y tá)
    if (typeof BroadcastChannel !== 'undefined') {
      new BroadcastChannel('bbcare_nurse_sync').postMessage(eventPayload);
    }
  } catch(e) {}

  // Đồng bộ cập nhật xuống SQL Server đề xuất đổi lịch (KHÔNG ghi đè newDate/newSlot chính thức cho đến khi Điều dưỡng duyệt!)
  const toSafeJson = obj => JSON.stringify(obj).replace(/[\u007F-\uFFFF]/g, c => '\\u' + ('0000' + c.charCodeAt(0).toString(16)).slice(-4));
  try {
    await fetch('/api/appointments/update-by-code', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        code: cleanBaseCode,
        address: addrVal,
        notes: notesVal,
        scheduleDaysJson: toSafeJson(appt.scheduleDays || []),
        changeShiftRequestJson: toSafeJson(changeShiftObj)
      })
    });
  } catch(err) {
    console.warn('Lỗi gọi API cập nhật ca:', err);
  }

  // Nếu ca rẻ hơn: Thừa tiền ➔ Tự động cộng vào Ví số dư BBCare của khách
  if (diff < 0) {
    const surplus = Math.abs(diff);
    const curWallet = Number(localStorage.getItem('bbcare_wallet_balance') || 0);
    localStorage.setItem('bbcare_wallet_balance', curWallet + surplus);
    showToast(`💰 Đã cộng ${surplus.toLocaleString()}đ tiền thừa vào Ví BBCare của bạn!`, 'info');
  }

  if (submitBtn) {
    submitBtn.innerHTML = '<i class="fa-solid fa-check"></i> Đã Gửi Yêu Cầu Đổi Giờ';
    submitBtn.disabled = false;
  }

  closeModal('editAppointmentModal');
  showToast('✓ Đã gửi yêu cầu đổi giờ trực! Điều dưỡng phụ trách sẽ nhận được thông báo để xác nhận ngay.', 'success');
  if (typeof renderProfilePage === 'function') renderProfilePage(true);
}

// =========================================================
// QUẢN LÝ ĐÁNH GIÁ & GỬI KHIẾU NẠI KHÁCH HÀNG (CLIENT)
// =========================================================
function setFeedbackRating(stars) {
  stars = Math.max(1, Math.min(5, Number(stars) || 5));
  const hidden = $('custFbRating');
  if (hidden) hidden.value = stars;

  const descMap = {
    1: '1/5 Sao - Rất tệ / Không hài lòng',
    2: '2/5 Sao - Chưa đạt yêu cầu',
    3: '3/5 Sao - Tạm ổn',
    4: '4/5 Sao - Hài lòng',
    5: '5/5 Sao - Rất xuất sắc'
  };

  const textEl = $('custRatingText');
  if (textEl) textEl.innerText = descMap[stars] || `${stars}/5 Sao`;

  const starIcons = document.querySelectorAll('#custStarRatingContainer i');
  starIcons.forEach((icon, idx) => {
    if (idx < stars) {
      icon.style.color = '#f59e0b';
    } else {
      icon.style.color = '#cbd5e1';
    }
  });
}

function openFeedbackModal(refCode, nurseName) {
  // Đóng modal danh sách ca kết thúc hoặc bất kỳ modal nào khác để chỉ hiển thị duy nhất popup đánh giá
  if (typeof closeModal === 'function') {
    closeModal('completedShiftsModal');
    closeModal('cancelAppointmentModal');
  }
  const modal = $('feedbackCustomerModal');
  if (!modal) return;

  const apptCodeInput = $('custFbApptCode');
  if (apptCodeInput) apptCodeInput.value = refCode || '';

  const formattedCode = refCode ? (refCode.startsWith('#') ? refCode : '#' + refCode) : '';
  const targetRefInput = $('custFbTargetRef');
  if (targetRefInput) {
    if (formattedCode && nurseName) {
      targetRefInput.value = `Ca trực ${formattedCode} (ĐD. ${nurseName})`;
    } else if (formattedCode) {
      targetRefInput.value = `Ca trực ${formattedCode}`;
    } else {
      targetRefInput.value = 'Dịch vụ y tế chăm sóc tại nhà';
    }
  }

  // Tùy biến tiêu đề & nút bấm phù hợp với ngữ cảnh đánh giá ca trực hoặc khiếu nại chung
  const titleEl = $('custFbModalTitle');
  const subEl = $('custFbModalSubtitle');
  const iconEl = $('custFbModalIcon');
  const submitBtn = $('custFbSubmitBtn');
  const catSelect = $('custFbCategory');

  if (refCode) {
    if (titleEl) titleEl.innerText = 'Đánh Giá Ca Trực & Phản Hồi';
    if (subEl) subEl.innerText = `Ca trực ${formattedCode} - Đội ngũ điều dưỡng BBCare`;
    if (iconEl) iconEl.innerHTML = '<i class="fa-solid fa-star" style="color:#f59e0b;"></i>';
    if (submitBtn) submitBtn.innerHTML = '<i class="fa-solid fa-star"></i> Gửi Đánh Giá Ca Trực';
    if (catSelect) catSelect.value = 'Khen ngợi điều dưỡng';
  } else {
    if (titleEl) titleEl.innerText = 'Gửi Khiếu Nại & Đánh Giá Dịch Vụ';
    if (subEl) subEl.innerText = 'Ban Giám Sát Chất Lượng BBCare tiếp nhận & xử lý nhanh chóng';
    if (iconEl) iconEl.innerHTML = '<i class="fa-solid fa-comments"></i>';
    if (submitBtn) submitBtn.innerHTML = '<i class="fa-solid fa-paper-plane"></i> Gửi Khiếu Nại Cho Ban Giám Sát';
    if (catSelect) catSelect.value = 'Góp ý dịch vụ';
  }

  const nameInput = $('custFbName');
  if (nameInput) {
    const curName = (typeof currentUser !== 'undefined' && currentUser.name) ? currentUser.name : (localStorage.getItem('bbcare_user_name') || 'Nguyễn Văn An');
    nameInput.value = curName;
  }

  const phoneInput = $('custFbPhone');
  if (phoneInput) {
    const curPhone = (typeof currentUser !== 'undefined' && currentUser.phone) ? currentUser.phone : (localStorage.getItem('bbcare_user_phone') || '0908786168');
    phoneInput.value = curPhone;
  }

  const contentInput = $('custFbContent');
  if (contentInput) contentInput.value = '';

  setFeedbackRating(5);
  openModal('feedbackCustomerModal');
}

function handleCustomerFeedbackSubmit(e) {
  e.preventDefault();
  const category = $('custFbCategory')?.value || 'Góp ý dịch vụ';
  const targetRef = $('custFbTargetRef')?.value.trim() || 'Dịch vụ y tế tại nhà';
  const rating = Number($('custFbRating')?.value) || 5;
  const customerName = $('custFbName')?.value.trim() || 'Khách hàng BBCare';
  const customerPhone = $('custFbPhone')?.value.trim() || '0908786168';
  const content = $('custFbContent')?.value.trim() || '';

  if (!content) {
    const errBox = $('custFbError');
    if (errBox) {
      errBox.style.display = 'block';
      setTimeout(() => { errBox.style.display = 'none'; }, 4000);
    } else {
      alert('Vui lòng nhập nội dung đánh giá hoặc góp ý của bạn!');
    }
    return;
  }

  // Trích xuất mã lịch hẹn
  let aptCode = $('custFbApptCode')?.value.trim() || '';
  if (!aptCode) {
    const match = targetRef.match(/(?:#?APP-\d+|#?BK-[A-Z0-9_-]+)/i);
    aptCode = match ? (match[0].startsWith('#') ? match[0] : '#' + match[0]) : '';
  }

  if (typeof addNewFeedback === 'function') {
    const newFb = addNewFeedback({
      category,
      targetRef,
      rating,
      customerName,
      customerPhone,
      content
    });

    // 1. Đồng bộ rating, review vào lịch hẹn trong bbcare_appointments_db
    try {
      const raw = localStorage.getItem('bbcare_appointments_db');
      if (raw) {
        const list = JSON.parse(raw);
        const cleanApt = aptCode ? aptCode.replace(/#/g, '').trim().toLowerCase() : '';
        const cleanT = targetRef.replace(/#/g, '').trim().toLowerCase();
        const foundApt = list.find(x => {
          if (!x.code) return false;
          const cleanX = x.code.replace(/#/g, '').trim().toLowerCase();
          return (cleanApt && cleanApt === cleanX) || cleanT.includes(cleanX);
        });
        if (foundApt) {
          foundApt.rating = rating;
          foundApt.review = content;
          foundApt.reviewText = content;
          if (category.includes('Khiếu nại') || rating <= 3) {
            foundApt.hasComplaint = true;
            foundApt.complaint = content;
            foundApt.complaintCategory = category;
          }
          localStorage.setItem('bbcare_appointments_db', JSON.stringify(list));
        }
      }
    } catch(err) { console.warn(err); }

    // Đồng bộ trực tiếp vào in-memory array APPOINTMENTS_HISTORY và APPOINTMENTS nếu có
    const cleanApt = aptCode ? aptCode.replace(/#/g, '').trim().toLowerCase() : '';
    const cleanT = targetRef.replace(/#/g, '').trim().toLowerCase();
    if (typeof APPOINTMENTS_HISTORY !== 'undefined' && Array.isArray(APPOINTMENTS_HISTORY)) {
      const foundHist = APPOINTMENTS_HISTORY.find(x => {
        if (!x || !x.code) return false;
        const cleanX = x.code.replace(/#/g, '').trim().toLowerCase();
        return (cleanApt && cleanApt === cleanX) || cleanT.includes(cleanX);
      });
      if (foundHist) {
        foundHist.rating = rating;
        foundHist.review = content;
        foundHist.reviewText = content;
      }
    }
    if (typeof APPOINTMENTS !== 'undefined' && Array.isArray(APPOINTMENTS)) {
      const found = APPOINTMENTS.find(x => x.code && x.code.replace(/#/g, '').trim().toLowerCase() === cleanApt);
      if (found) {
        found.rating = rating;
        found.review = content;
        found.reviewText = content;
      }
    }

    // 2. Gửi đánh giá lên SQL Server qua API rate-by-code
    if (aptCode) {
      fetch('/api/appointments/rate-by-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: aptCode, rating: rating, review: content })
      }).catch(err => console.warn('Lỗi lưu đánh giá SQL:', err));
    }

    // 2.1 Gửi đánh giá vào bảng reviews trong SQL Server
    fetch('/api/reviews', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customerName: customerName,
        patientRole: 'Khách hàng sử dụng dịch vụ',
        serviceName: targetRef,
        nurseName: 'Đội ngũ BBCare',
        rating: rating,
        comment: content,
        verified: true
      })
    }).catch(err => console.warn('Lỗi lưu review SQL:', err));

    // 3. Gửi khiếu nại lên SQL Server nếu là khiếu nại hoặc đánh giá thấp
    if (category.includes('Khiếu nại') || rating <= 3) {
      let complaintType = 'OTHER';
      if (category.includes('giờ') || category.includes('trễ')) complaintType = 'LATE';
      else if (category.includes('vắng')) complaintType = 'NURSE_ABSENT';
      else if (category.includes('thái độ')) complaintType = 'ATTITUDE';
      else if (category.includes('kỹ thuật') || category.includes('chất lượng')) complaintType = 'QUALITY';

      fetch('/api/complaints', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          appointmentCode: aptCode || targetRef,
          customerName: customerName,
          customerPhone: customerPhone,
          complaintType: complaintType,
          content: `[${category}] ${content}`
        })
      }).catch(err => console.warn('Lỗi lưu khiếu nại SQL:', err));
    }

    // Bắn event cập nhật tức thì qua các tab khác
    try {
      localStorage.setItem('bbcare_feedback_updated_event', Date.now().toString());
    } catch(e) {}

    closeModal('feedbackCustomerModal');

    // Hiển thị thông báo thân thiện qua Toast có data-testid="toast-message" để Selenium đọc trực tiếp
    if (aptCode) {
      showToast(`Đã gửi đánh giá ${rating}/5 sao cho ca trực [${aptCode}] thành công!`);
    } else {
      showToast(`Đã gửi phản hồi/khiếu nại mã [#${newFb.id}] thành công!`);
    }

    // Cập nhật lại giao diện ngay lập tức (skipSync = true để không ghi đè đánh giá mới bằng dữ liệu SQL chưa kịp lưu)
    if (typeof saveStoredAppointments === 'function') {
      saveStoredAppointments();
    }
    if (typeof renderProfilePage === 'function') {
      renderProfilePage(true);
    }
    if (typeof renderCustomerFeedbacks === 'function') {
      renderCustomerFeedbacks();
    }
  } else {
    closeModal('feedbackCustomerModal');
    alert('Đã gửi phản hồi thành công!');
  }
}

function renderCustomerFeedbacks() {
  const container = $('accFeedbackListContainer');
  if (!container) return;

  const list = (typeof loadStoredFeedbacks === 'function') ? loadStoredFeedbacks() : (window.FEEDBACKS_DATABASE || []);
  
  if (!list.length) {
    container.innerHTML = `
      <div style="text-align:center;padding:36px 20px;background:#f8fafc;border-radius:14px;border:1px dashed #cbd5e1;">
        <i class="fa-regular fa-comment-dots" style="font-size:36px;color:#94a3b8;margin-bottom:10px;"></i>
        <h4 style="font-size:16px;color:#1e293b;margin-bottom:4px;">Bạn chưa gửi khiếu nại hoặc góp ý nào</h4>
        <p style="font-size:13.5px;color:#64748b;margin:0;">Nếu có bất kỳ điều gì chưa hài lòng về điều dưỡng hay thiết bị, hãy gửi để BBCare hỗ trợ ngay.</p>
      </div>
    `;
    return;
  }

  container.innerHTML = `
    <div class="table-responsive">
      <table class="appointment-table">
        <thead>
          <tr>
            <th>Mã phản hồi</th>
            <th>Dịch vụ liên quan</th>
            <th>Loại yêu cầu</th>
            <th>Nội dung gửi</th>
            <th>Đánh giá</th>
            <th>Trạng thái xử lý</th>
          </tr>
        </thead>
        <tbody>
          ${list.map(f => {
            const isPending = f.status === 'pending';
            return `
              <tr>
                <td><strong>#${f.id}</strong><div style="font-size:11px;color:#64748b;">${f.createdAt || ''}</div></td>
                <td><strong>${escapeHtml(f.targetRef)}</strong></td>
                <td><span class="badge-blue" style="font-size:11.5px;padding:3px 8px;border-radius:6px;">${escapeHtml(f.category || 'Góp ý')}</span></td>
                <td style="max-width:240px;font-size:13px;color:#334155;"><em>"${escapeHtml(f.content)}"</em></td>
                <td><span style="color:#f59e0b;font-weight:700;"><i class="fa-solid fa-star"></i> ${f.rating}/5</span></td>
                <td>
                  ${isPending 
                    ? `<span class="badge-warning" style="background:#fef3c7;color:#b45309;padding:4px 10px;border-radius:20px;font-size:12px;font-weight:700;"><i class="fa-solid fa-clock"></i> Đang chờ xử lý</span>` 
                    : `<span class="badge-success" style="background:#dcfce7;color:#15803d;padding:4px 10px;border-radius:20px;font-size:12px;font-weight:700;"><i class="fa-solid fa-check"></i> Đã giải quyết</span>`
                  }
                </td>
              </tr>
            `;
          }).join('')}
        </tbody>
      </table>
    </div>
  `;
}

function rateAppointment(code) {
  openFeedbackModal(code);
}

// 3. CẬP NHẬT CHỈ SỐ SINH HIỆU
function updateVitalsPrompt() {
  const bp = prompt('Nhập huyết áp đo mới (Ví dụ: 125/82 mmHg):', '120/80 mmHg');
  if (!bp) return;
  const hr = prompt('Nhập nhịp tim (nhịp/phút):', '76 nhịp/phút');
  if (!hr) return;
  const spo2 = prompt('Nhập nồng độ SpO2 (%):', '99%');
  if (!spo2) return;

  const elBP = $('profVitalsBP'); if (elBP) elBP.innerText = bp;
  const elHR = $('profVitalsHR'); if (elHR) elHR.innerText = hr;
  const elSpO2 = $('profVitalsSpO2'); if (elSpO2) elSpO2.innerText = spo2;

  showToast('Đã cập nhật chỉ số sinh hiệu mới của bệnh nhân!');
}

/* =========================================================
   6. CHATBOT AI BBAI 24/7
========================================================= */
window.bbaiChatHistory = window.bbaiChatHistory || [];

function toggleBBAIChat(){
  const box = $('bbaiChatBox');
  if(!box) return;
  box.classList.toggle('open');
  if(box.classList.contains('open')){
    const input = $('bbaiInputText');
    if(input) setTimeout(() => input.focus(), 200);
  }
}

function toggleBBAIExpand(){
  const box = $('bbaiChatBox');
  if(!box) return;
  const isExp = box.classList.toggle('expanded');
  const btn = $('bbaiExpandBtn');
  const icon = $('bbaiExpandIcon');
  if(btn && icon){
    if(isExp){
      icon.className = 'fa-solid fa-compress';
      btn.title = 'Thu nhỏ khung chat';
    } else {
      icon.className = 'fa-solid fa-expand';
      btn.title = 'Phóng to khung chat';
    }
  }
  const msgContainer = $('bbaiChatMessages');
  if(msgContainer) msgContainer.scrollTop = msgContainer.scrollHeight;
  const input = $('bbaiInputText');
  if(input) input.focus();
}
window.toggleBBAIExpand = toggleBBAIExpand;

function formatBBAIMarkdown(rawText){
  if(!rawText) return '';
  let safe = escapeHtml(String(rawText));
  // Bold **text**
  safe = safe.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  // Italic *text*
  safe = safe.replace(/(^|[\s(])\*([^\n*]+?)\*(?=[\s.,!?:;)]|$)/g, '$1<em>$2</em>');
  // Convert bullet lines starting with - or * into styled bullet lines
  const lines = safe.split(/\r?\n/);
  const formattedLines = lines.map(line => {
    const trimmed = line.trim();
    if(/^[-•*]\s+/.test(trimmed)){
      return '<div style="padding-left:10px;margin:3px 0;">• ' + trimmed.replace(/^[-•*]\s+/, '') + '</div>';
    }
    if(/^\d+[.)]\s+/.test(trimmed)){
      return '<div style="margin:4px 0;font-weight:500;">' + trimmed + '</div>';
    }
    return line;
  });
  return formattedLines.join('<br>').replace(/(<br>\s*){3,}/g, '<br><br>');
}

function handleBBAIAction(actionCode){
  if(actionCode === 'GO_STEP_4'){
    if(typeof transitionBBAIToStep4 === 'function'){
      transitionBBAIToStep4(window.bbaiLastCreatedApt);
    }
  } else if(actionCode === 'OPEN_BOOKING'){
    if(typeof openBooking === 'function') openBooking();
    toggleBBAIChat();
  } else if(actionCode === 'OPEN_STORE'){
    if(typeof navigateTo === 'function') navigateTo('storePage');
    toggleBBAIChat();
  } else if(actionCode === 'OPEN_PROFILE'){
    const targetDate = (typeof localStorage !== 'undefined') ? localStorage.getItem('bbcare_latest_booked_date') : null;
    if (targetDate) {
      if (typeof selectedProfDate !== 'undefined') selectedProfDate = targetDate;
      const p = targetDate.split('-');
      if (p.length === 3) {
        if (typeof profCalYear !== 'undefined') profCalYear = parseInt(p[0], 10);
        if (typeof profCalMonth !== 'undefined') profCalMonth = parseInt(p[1], 10) - 1;
      }
    }
    if(typeof navigateTo === 'function') navigateTo('profilePage');
    if(typeof renderProfilePage === 'function') renderProfilePage(true);
    toggleBBAIChat();
  } else if(actionCode === 'OPEN_EMERGENCY'){
    if(typeof openEmergencyModal === 'function') openEmergencyModal();
    toggleBBAIChat();
  }
}

function transitionBBAIToStep4(cleanApt){
  if (!cleanApt && typeof window.bbaiLastCreatedApt !== 'undefined') {
    cleanApt = window.bbaiLastCreatedApt;
  }
  if (!cleanApt && typeof localStorage !== 'undefined') {
    try {
      const rawReq = localStorage.getItem('bbcare_live_nurse_request');
      if (rawReq) cleanApt = JSON.parse(rawReq);
    } catch(_) {}
  }
  if (!cleanApt && typeof APPOINTMENTS_HISTORY !== 'undefined' && APPOINTMENTS_HISTORY.length > 0) {
    cleanApt = APPOINTMENTS_HISTORY[0];
  }
  if (!cleanApt) return;

  try {
    localStorage.setItem('bbcare_logged_in', 'true');
    localStorage.setItem('bbcare_client_logged_in', 'true');
    if (cleanApt.contactPerson && !localStorage.getItem('bbcare_client_name')) {
      localStorage.setItem('bbcare_client_name', cleanApt.contactPerson);
    }
    if (cleanApt.patientPhone && !localStorage.getItem('bbcare_client_phone')) {
      localStorage.setItem('bbcare_client_phone', cleanApt.patientPhone);
    }
  } catch(_) {}

  // 1. Đóng khung chat BBAI
  const box = $('bbaiChatBox');
  if (box && box.classList.contains('open')) {
    box.classList.remove('open');
  }

  // 2. Khởi tạo và thiết lập trạng thái đối tượng B trước khi đổi trang
  if (typeof B !== 'undefined') {
    B.appointmentId = cleanApt.id;
    B.code = cleanApt.code;
    B.patientName = cleanApt.patientName || 'Bệnh nhân';
    B.patientExactAge = String(cleanApt.patientAge || '70');
    B.name = cleanApt.contactPerson || 'Gia đình bệnh nhân';
    B.phone = cleanApt.patientPhone || '0905 123 456';
    B.addr = cleanApt.addr || 'TP. Đà Nẵng';
    B.medicalHistory = cleanApt.notes || 'Đặt ca qua Trợ lý AI BBAI (Chờ duyệt)';

    const isAuto = (!cleanApt.nurseId || cleanApt.nurseId === 'auto' || cleanApt.nurseId === 'none');
    B.nurseSelectMode = isAuto ? 'auto' : 'manual';
    B.nurseId = isAuto ? 'auto' : cleanApt.nurseId;
    if (!isAuto) {
      B.selectedNurseIds = [B.nurseId];
      B.nurseAssignments = {};
      if (cleanApt.dateStr) B.nurseAssignments[cleanApt.dateStr] = B.nurseId;
    }

    B.dateStr = cleanApt.dateStr || (new Date(Date.now() + 86400000).toISOString().slice(0, 10));
    B.pickedDates = [B.dateStr];
    B.shiftChosen = true;
    B.timingMode = 'preset';
    B.timeMode = 'custom';

    const timeStr = String(cleanApt.timeSlot || '').toLowerCase();
    if (timeStr.includes('chiều') || timeStr.includes('13:00')) B.shiftKey = 'CA_5H_2';
    else if (timeStr.includes('tối') || timeStr.includes('18:00')) B.shiftKey = 'CA_NIGHT';
    else if (timeStr.includes('2 tiếng') || timeStr.includes('07:00 – 09:00')) B.shiftKey = 'CA_2H';
    else B.shiftKey = 'CA_5H';

    if (!B.selectedSkillKeys || B.selectedSkillKeys.length === 0) {
      B.selectedSkillKeys = ['TAI_BIEN', 'THEO_DOI_SINH_HIEU'];
    }

    B.officialScheduleConfirmed = false;
    B.step4StartTime = Date.now();
    B.step = 4;
  }

  // 3. Chuyển sang trang serviceDetailPage
  if (typeof navigateTo === 'function') navigateTo('serviceDetailPage');
  if (typeof loadServiceDetail === 'function') loadServiceDetail('dieuduong');

  // 4. Render Step 4 và Stepper wizard
  if (typeof B !== 'undefined') {
    B.step = 4;
    // Gửi tin nhắn mồi ban đầu vào /api/chat nếu cần
    try {
      const isAuto = (!cleanApt.nurseId || cleanApt.nurseId === 'auto' || cleanApt.nurseId === 'none');
      const cleanPhone = String(B.phone || '').replace(/\D/g, '');
      const greetingMsg = 'Chào Điều dưỡng, tôi vừa gửi yêu cầu đặt ca khám cho người bệnh: ' + (B.patientName || 'Bệnh nhân') + ' (vào ngày ' + B.dateStr + ', ' + (cleanApt.timeSlot || 'Ca sáng') + '). Nhờ Điều dưỡng xem xét và xác nhận lịch chính thức giúp gia đình nhé!';
      fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nurseId: isAuto ? 'auto' : B.nurseId,
          nurseName: cleanApt.nurseName || 'ĐD. Nguyễn Thị Ánh Hồng',
          customerPhone: cleanPhone,
          senderType: 'CUSTOMER',
          senderName: B.name || 'Gia đình bệnh nhân',
          messageType: 'TEXT',
          message: greetingMsg
        })
      }).then(() => {
        localStorage.setItem('bbcare_live_chat_event', JSON.stringify({
          nurseId: isAuto ? 'auto' : B.nurseId,
          customerPhone: cleanPhone,
          timestamp: Date.now()
        }));
      }).catch(() => {});
    } catch (_) {}

    if (typeof renderStep === 'function') renderStep();
    if (typeof renderSteps === 'function') renderSteps();
    if (typeof startStep4LiveChat === 'function') startStep4LiveChat();
    if (typeof startStep4NurseScheduleSync === 'function') startStep4NurseScheduleSync(B.phone);
    if (B.nurseSelectMode === 'auto' && typeof startAutoDispatchSchedulePolling === 'function') {
      startAutoDispatchSchedulePolling();
    }
  }

  // 5. Cuộn dứt khoát tới khu vực booking Bước 4
  setTimeout(() => {
    const sec = $('bookingSection') || $('wzPanel');
    if (sec) {
      const topPos = sec.getBoundingClientRect().top + window.pageYOffset - 60;
      window.scrollTo({ top: Math.max(0, topPos), behavior: 'smooth' });
    }
  }, 200);

  if (typeof showToast === 'function') {
    showToast('⏳ BBAI đã chuyển bạn đến Bước 4: Đang chờ Điều dưỡng duyệt ca trực!', 'info');
  }
}
window.transitionBBAIToStep4 = transitionBBAIToStep4;

window.bbaiCarePlansStore = window.bbaiCarePlansStore || [];

function getSafeNonConflictingDates(daysCount, shiftLabel){
  const count = Math.max(1, Math.min(2, Number(daysCount) || 1)); // Giới hạn 1 - 2 ngày để test demo mượt mà, không xung đột
  const result = [];
  for(let offset = 1; offset <= 30 && result.length < count; offset++){
    const dStr = (typeof ymd === 'function') ? ymd(offset) : (() => {
      const d = new Date(); d.setDate(d.getDate() + offset);
      return d.toISOString().slice(0, 10);
    })();
    let conflict = false;
    if(typeof isDateSlotConflicted === 'function'){
      try { conflict = isDateSlotConflicted(dStr, shiftLabel || '07:00 – 12:00', null); } catch(_) {}
    }
    if(!conflict){
      result.push(dStr);
    }
  }
  if(result.length === 0){
    const fallbackDate = (typeof ymd === 'function') ? ymd(1) : new Date(Date.now() + 86400000).toISOString().slice(0, 10);
    result.push(fallbackDate);
  }
  return result;
}

function renderBBAICarePlanCard(carePlan){
  if(!carePlan || typeof carePlan !== 'object') return '';
  const planIdx = window.bbaiCarePlansStore.length;
  window.bbaiCarePlansStore.push(carePlan);

  const daysCount = Math.max(1, Math.min(2, Number(carePlan.daysCount) || 1));
  const pickedDates = (Array.isArray(carePlan.pickedDates) && carePlan.pickedDates.length > 0) ? carePlan.pickedDates : getSafeNonConflictingDates(daysCount, carePlan.shiftLabel);
  const datesDisplay = pickedDates.map(d => typeof dmy === 'function' ? dmy(d).slice(0, 5) : d).join(', ');
  const nurseName = escapeHtml(carePlan.recommendedNurseName || 'ĐD. Nguyễn Thị Ánh Hồng');
  const nurseSpec = escapeHtml(carePlan.recommendedNurseSpec || 'Điều dưỡng Chuyên khoa BBCare');

  return `
    <div style="margin-top:10px;background:linear-gradient(180deg,#f0f9ff 0%,#ffffff 100%);border:1.5px solid #0284c7;border-radius:12px;padding:11px 12px;box-shadow:0 4px 12px rgba(2,132,199,0.12);">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:6px;border-bottom:1px dashed #bae6fd;padding-bottom:6px;">
        <span style="font-size:12px;font-weight:800;color:#0369a1;display:inline-flex;align-items:center;gap:5px;">
          <i class="fa-solid fa-wand-magic-sparkles" style="color:#0284c7;"></i> ${escapeHtml(carePlan.title || 'Lộ trình chăm sóc đề xuất')}
        </span>
        <span style="background:#dcfce7;color:#15803d;font-size:10.5px;font-weight:800;padding:2px 7px;border-radius:999px;white-space:nowrap;">
          Gói ${daysCount} buổi
        </span>
      </div>

      <div style="font-size:11.5px;color:#334155;line-height:1.5;margin-bottom:8px;">
        <div>• <strong>Kỹ thuật:</strong> ${escapeHtml(carePlan.skillNames || 'Chăm sóc điều dưỡng tại nhà')}</div>
        <div>• <strong>Lịch dự kiến:</strong> <strong style="color:#0284c7;">${daysCount} buổi (Ngày ${datesDisplay})</strong> · ${escapeHtml(carePlan.shiftLabel || '07:00 – 12:00')}</div>
        <div>• <strong>Y tá gợi ý:</strong> <strong style="color:#0f172a;">${nurseName}</strong> <span style="color:#64748b;">(${nurseSpec})</span></div>
      </div>

      <div style="font-size:11px;font-weight:700;color:#0369a1;margin-bottom:6px;">
        👇 Chọn 1 trong 2 phương thức để hoàn tất đặt ca:
      </div>

      <div style="display:flex;flex-direction:column;gap:6px;">
        <button type="button" onclick="sendBBAIMessage('Chỉ định ${nurseName}')" style="width:100%;padding:9px 12px;border-radius:8px;border:1.5px solid #0284c7;background:linear-gradient(135deg,#0284c7 0%,#0369a1 100%);color:#ffffff;font-size:12px;font-weight:800;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:6px;box-shadow:0 2px 6px rgba(2,132,199,0.25);">
          <i class="fa-solid fa-user-nurse"></i> Option 1: Chọn ${nurseName} (Chat tiếp để nhập tên &amp; giờ)
        </button>

        <button type="button" onclick="sendBBAIMessage('Để hệ thống tự ghép Y tá')" style="width:100%;padding:9px 12px;border-radius:8px;border:1.5px solid #059669;background:linear-gradient(135deg,#10b981 0%,#059669 100%);color:#ffffff;font-size:12px;font-weight:800;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:6px;box-shadow:0 2px 6px rgba(16,185,129,0.25);">
          <i class="fa-solid fa-bolt"></i> Option 2: Để hệ thống tự ghép Y tá (Chat tiếp để nhập tên &amp; giờ)
        </button>

        <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:2px;">
          <button type="button" onclick="sendBBAIMessage('Đổi Y tá khác')" style="width:100%;padding:6px 8px;border-radius:7px;border:1px dashed #0284c7;background:#f0f9ff;color:#0369a1;font-size:11px;font-weight:700;cursor:pointer;">
            <i class="fa-solid fa-list-check"></i> Đổi Y tá khác
          </button>
          <button type="button" onclick="applyBBAICarePlanBooking(${planIdx}, 'step1')" style="width:100%;padding:6px 8px;border-radius:7px;border:1px dashed #94a3b8;background:#f8fafc;color:#475569;font-size:11px;font-weight:700;cursor:pointer;">
            <i class="fa-regular fa-pen-to-square"></i> Mở form tự điền tay
          </button>
        </div>
      </div>
    </div>
  `;
}

function applyBBAICarePlanBooking(planIdx, mode){
  const plan = (window.bbaiCarePlansStore || [])[planIdx];
  if(!plan) return;

  try {
    localStorage.setItem('bbcare_logged_in', 'true');
    localStorage.setItem('bbcare_client_logged_in', 'true');
  } catch(_) {}

  // Mở trang đặt lịch và reset về trạng thái sạch
  if(typeof resetBooking === 'function'){
    resetBooking();
  }
  if(typeof loadServiceDetail === 'function'){
    loadServiceDetail('dieuduong');
  } else if(typeof navigateTo === 'function'){
    navigateTo('serviceDetailPage');
  }

  const daysCount = Math.max(1, Math.min(2, Number(plan.daysCount) || 1));
  const safeDates = (Array.isArray(plan.pickedDates) && plan.pickedDates.length > 0) ? plan.pickedDates : getSafeNonConflictingDates(daysCount, plan.shiftLabel);

  if(typeof B !== 'undefined'){
    // 1. Điền Bước 1: Kỹ thuật, Họ tên, Tuổi, Tình trạng vận động, Bệnh sử
    B.selectedSkillKeys = Array.isArray(plan.skillKeys) && plan.skillKeys.length > 0 ? [...plan.skillKeys] : ['phuc_hoi'];
    B.patient = plan.patientCondition || 'WHEELCHAIR';
    B.medicalHistory = plan.medicalHistory || 'Đặt theo lộ trình tư vấn của Trợ lý AI BBAI';
    
    // Tự động gán thông tin Người bệnh & Người liên hệ
    if(plan.patientName && plan.patientName.trim()){
      B.patientName = plan.patientName.trim();
    } else {
      const loggedUser = (typeof localStorage !== 'undefined') ? (localStorage.getItem('bbcare_user_name') || '') : '';
      B.patientName = B.name || loggedUser || 'Bà Lê Thị Hoa';
    }
    if(plan.patientExactAge){
      B.patientExactAge = String(plan.patientExactAge).trim();
    } else {
      B.patientExactAge = '72';
    }
    if(plan.contactPerson && plan.contactPerson.trim()){
      B.name = plan.contactPerson.trim();
      try { localStorage.setItem('bbcare_user_name', B.name); } catch(_) {}
    }
    if(plan.contactPhone && plan.contactPhone.trim()){
      B.phone = plan.contactPhone.trim();
      try { localStorage.setItem('bbcare_user_phone', B.phone); } catch(_) {}
    }
    if(!B.patientName || !B.patientName.trim()){
      B.patientName = 'Bà Lê Thị Hoa';
    }

    // 2. Điền Bước 2: Khung giờ & Ngày trực (1 - 2 ngày không trùng lịch)
    B.timingMode = 'preset';
    B.shiftKey = plan.shiftKey || 'CA_5H';
    B.shiftChosen = true;
    B.timeMode = 'custom';
    B.tab2Open = true;
    B.pickedDates = safeDates;
    B.dateStr = safeDates[0];

    const parts = String(B.dateStr).split('-');
    if(parts.length === 3){
      B.calYear = parseInt(parts[0], 10);
      B.calMonth = parseInt(parts[1], 10) - 1;
    }
    if(typeof getWeekOffsetFromToday === 'function'){
      B.weekStripOffset = getWeekOffsetFromToday(B.dateStr);
    }

    // 3. Xử lý theo Option người dùng bấm
    if(mode === 'auto'){
      // Option 2: Để hệ thống tự động ghép Y tá -> Chuyển thẳng Bước 4
      if(typeof setNurseSelectMode === 'function'){
        setNurseSelectMode('auto');
      } else {
        B.nurseSelectMode = 'auto';
        B.nurseId = 'auto';
        B.step = 4;
        if(typeof dispatchAutoBookingRequest === 'function') dispatchAutoBookingRequest();
        if(typeof renderStep === 'function') renderStep();
        if(typeof renderSteps === 'function') renderSteps();
      }
      if(typeof showToast === 'function'){
        showToast('⚡ AI đã điền sẵn lộ trình (' + safeDates.length + ' buổi) và kích hoạt Ghép Y tá tự động!', 'success');
      }
    } else if(mode === 'manual'){
      // Option 1: Tự chọn Y tá AI gợi ý -> điền đầy đủ Bước 1, 2, 3 và chuyển thẳng tới Bước 4 (Trao đổi & Chốt lịch trực tiếp)
      B.step = 4;
      B.nurseSelectMode = 'manual';
      B.aiPreferredNurseId = plan.recommendedNurseId || 'hong';
      B.nurseId = plan.recommendedNurseId || 'hong';
      B.selectedNurseIds = [B.nurseId];
      B.nurseAssignments = {};
      safeDates.forEach(d => { B.nurseAssignments[d] = B.nurseId; });

      if(typeof proceedToStep4WithNurse === 'function'){
        proceedToStep4WithNurse(B.nurseId);
      } else {
        if(typeof renderStep === 'function') renderStep();
        if(typeof renderSteps === 'function') renderSteps();
      }
      if(typeof showToast === 'function'){
        showToast('👩‍⚕️ AI đã chọn ' + (plan.recommendedNurseName || 'Điều dưỡng') + ' và tiến hành chốt lịch!', 'success');
      }
    } else if(mode === 'step3'){
      // Dừng ở Bước 3 nếu khách muốn tự xem danh sách & đổi Y tá khác
      B.step = 3;
      B.nurseSelectMode = 'manual';
      B.aiPreferredNurseId = plan.recommendedNurseId || 'hong';
      B.nurseId = plan.recommendedNurseId || 'hong';
      B.selectedNurseIds = [B.nurseId];
      B.nurseAssignments = {};
      safeDates.forEach(d => { B.nurseAssignments[d] = B.nurseId; });

      if(typeof renderStep === 'function') renderStep();
      if(typeof renderSteps === 'function') renderSteps();
      if(typeof showToast === 'function'){
        showToast('👩‍⚕️ Đã điền sẵn lộ trình và mở danh sách Y tá tại Bước 3!', 'info');
      }
    } else {
      // Xem lại từ Bước 1 (đã điền sẵn)
      B.step = 1;
      if(typeof renderStep === 'function') renderStep();
      if(typeof renderSteps === 'function') renderSteps();
      if(typeof showToast === 'function'){
        showToast('✓ AI đã tự động điền sẵn thông tin lộ trình vào Bước 1 & Bước 2!', 'info');
      }
    }
  }

  // Đóng hộp chat và cuộn tới khung Đặt lịch
  const box = $('bbaiChatBox');
  if(box && box.classList.contains('open')){
    box.classList.remove('open');
  }
  setTimeout(() => {
    if(typeof scrollToEl === 'function') scrollToEl('bookingSection');
  }, 150);
}
window.applyBBAICarePlanBooking = applyBBAICarePlanBooking;

function renderBBAIActionButtons(actions){
  if(!Array.isArray(actions) || actions.length === 0) return '';
  const btns = actions.map(a => {
    const label = escapeHtml(a.label || 'Xem ngay');
    const act = escapeHtml(a.action || '');
    const sendTxt = a.text ? escapeHtml(a.text) : '';
    if (act === 'SEND_CHAT' || sendTxt) {
      return `<button type="button" onclick="sendBBAIMessage('${sendTxt || label}')" style="margin-top:8px;margin-right:6px;padding:6px 14px;border-radius:999px;border:1.5px solid #0284c7;background:linear-gradient(135deg,#e0f2fe,#bae6fd);color:#0369a1;font-size:12px;font-weight:800;cursor:pointer;transition:all 0.2s;box-shadow:0 1px 4px rgba(2,132,199,0.15);">${label}</button>`;
    }
    return `<button type="button" onclick="handleBBAIAction('${act}')" style="margin-top:8px;margin-right:6px;padding:6px 12px;border-radius:999px;border:1px solid #0284c7;background:linear-gradient(135deg,#e0f2fe,#bae6fd);color:#0369a1;font-size:12px;font-weight:700;cursor:pointer;transition:all 0.2s;">${label}</button>`;
  }).join('');
  return `<div style="margin-top:8px;display:flex;flex-wrap:wrap;gap:4px;">${btns}</div>`;
}

async function sendBBAIMessage(userText = null){
  const input = $('bbaiInputText');
  const text = (userText || (input ? input.value : '')).trim();
  if(!text) return;
  if(input) input.value = '';

  const msgContainer = $('bbaiChatMessages');
  if(!msgContainer) return;

  // Render tin nhắn của User
  const userMsgEl = document.createElement('div');
  userMsgEl.className = 'bbai-msg user';
  userMsgEl.innerHTML = `<div class="bbai-bubble">${escapeHtml(text)}</div>`;
  msgContainer.appendChild(userMsgEl);
  msgContainer.scrollTop = msgContainer.scrollHeight;

  // Typing indicator
  const typingEl = document.createElement('div');
  typingEl.className = 'bbai-msg bot typing';
  typingEl.innerHTML = `<div class="bbai-bubble"><span class="dot"></span><span class="dot"></span><span class="dot"></span></div>`;
  msgContainer.appendChild(typingEl);
  msgContainer.scrollTop = msgContainer.scrollHeight;

  try {
    const loggedUserName = (typeof localStorage !== 'undefined' ? (localStorage.getItem('bbcare_user_name') || localStorage.getItem('loggedUserName') || '') : '') || '';
    const loggedUserEmail = (typeof localStorage !== 'undefined' ? (localStorage.getItem('bbcare_user_email') || '') : '') || '';
    const loggedUserPhone = (typeof localStorage !== 'undefined' ? (localStorage.getItem('bbcare_user_phone') || '') : '') || '';
    
    let res = null;
    try {
      res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          history: (window.bbaiChatHistory || []).slice(-6),
          userName: loggedUserName,
          userEmail: loggedUserEmail,
          userPhone: loggedUserPhone
        })
      });
    } catch (netErr) {
      // Tự động thử lại 1 lần sau 800ms nếu mạng chập chờn hoặc máy chủ vừa nạp lại
      await new Promise(r => setTimeout(r, 800));
      res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          history: (window.bbaiChatHistory || []).slice(-6),
          userName: loggedUserName,
          userEmail: loggedUserEmail,
          userPhone: loggedUserPhone
        })
      });
    }

    if(!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();
    typingEl.remove();

    // TỰ ĐỘNG XỬ LÝ LƯU VÀO SỔ LỊCH & BẮN SỰ KIỆN SANG APP ĐIỀU DƯỠNG KHI TẠO ĐƠN CHỜ DUYỆT
    try {
      if(data.createdAppointment){
        const apt = data.createdAppointment;
        const isPending = (data.pendingNurseAcceptance === true) || (String(apt.status || '').toLowerCase() === 'pending');
        const cleanApt = {
          id: apt.id || Date.now(),
          code: apt.code || ('#BK-' + Math.floor(100000 + Math.random() * 900000)),
          isLiveUserBooking: true,
          contactPerson: apt.contactPerson || loggedUserName || 'Gia đình bệnh nhân',
          patientName: apt.patientName || 'Người bệnh',
          patientPhone: apt.patientPhone || apt.phone || loggedUserPhone || '0905 123 456',
          patientAge: apt.patientAge || '70',
          service: apt.serviceName || apt.serviceType || 'Chăm sóc điều dưỡng tại nhà',
          nurseId: (apt.nurse && apt.nurse.id) || apt.nurseId || 'hong',
          nurseName: (apt.nurse && apt.nurse.fullName) || apt.nurseName || 'ĐD. Nguyễn Thị Ánh Hồng',
          nurseTitle: (apt.nurse && apt.nurse.title) || apt.nurseTitle || 'Cử nhân ĐD Hồi sức & Phục hồi Tai biến',
          nursePhone: (apt.nurse && apt.nurse.phone) || apt.nursePhone || '0908 786 168',
          duration: apt.timeSlot || '07:00 – 12:00',
          time: (apt.appointmentDate || apt.dateStr) + ' (' + (apt.timeSlot || '07:00 – 12:00') + ')',
          dateStr: apt.appointmentDate || apt.dateStr,
          timeRange: apt.timeSlot || '07:00 – 12:00',
          timeSlot: apt.timeSlot || '07:00 – 12:00',
          addr: apt.patientAddress || apt.address || 'TP. Đà Nẵng',
          notes: apt.reason || 'Đặt trực tiếp qua Trợ lý AI BBAI (Chờ duyệt)',
          status: isPending ? 'PENDING' : 'CONFIRMED',
          statusText: isPending ? 'Chờ điều dưỡng duyệt' : 'Đã chốt ca · Y tá đã nhận',
          amount: apt.price || apt.amount || 360000,
          totalDays: 1,
          shiftCount: 1,
          scheduleDays: (typeof apt.scheduleDaysJson === 'string' ? JSON.parse(apt.scheduleDaysJson || '[]') : (apt.scheduleDays || []))
        };
        if(typeof APPOINTMENTS_HISTORY !== 'undefined'){
          const exIdx = APPOINTMENTS_HISTORY.findIndex(x => x.code === cleanApt.code);
          if(exIdx >= 0){
            APPOINTMENTS_HISTORY[exIdx] = { ...APPOINTMENTS_HISTORY[exIdx], ...cleanApt };
          } else {
            APPOINTMENTS_HISTORY.unshift(cleanApt);
          }
          if(typeof saveStoredAppointments === 'function') saveStoredAppointments();
        }
        try {
          localStorage.setItem('bbcare_latest_booked_date', cleanApt.dateStr);
          sessionStorage.setItem('bbcare_active_prof_date', cleanApt.dateStr);
          localStorage.setItem('bbcare_latest_booked_patient', cleanApt.patientName);
          localStorage.setItem('bbcare_latest_booked_nurse', cleanApt.nurseName);
        } catch(_) {}

        // BẮN SỰ KIỆN SANG APP ĐIỀU DƯỠNG (NURSE APP) ĐỂ HIỆN POPUP CA TRỰC MỚI VÀ 2 NÚT [NHẬN CA] / [TỪ CHỐI]
        if (isPending) {
          try {
            const reqPayload = {
              id: cleanApt.id,
              code: cleanApt.code,
              isLiveUserBooking: true,
              patientPhone: cleanApt.patientPhone,
              cleanPhone: String(cleanApt.patientPhone || '0905123456').replace(/\D/g, ''),
              contactPerson: cleanApt.contactPerson,
              patientName: cleanApt.patientName,
              patientAge: cleanApt.patientAge,
              patientAddress: cleanApt.addr,
              serviceName: cleanApt.service,
              appointmentDate: cleanApt.dateStr,
              timeSlot: cleanApt.timeSlot,
              reason: cleanApt.notes,
              totalAmount: cleanApt.amount,
              price: cleanApt.amount,
              nurseId: cleanApt.nurseId,
              nurseName: cleanApt.nurseName,
              nurseTitle: cleanApt.nurseTitle,
              nursePhone: cleanApt.nursePhone,
              status: 'pending',
              scheduleDaysJson: typeof apt.scheduleDaysJson === 'string' ? apt.scheduleDaysJson : JSON.stringify(cleanApt.scheduleDays || [])
            };
            localStorage.setItem('bbcare_live_nurse_request', JSON.stringify(reqPayload));
            localStorage.setItem('bbcare_new_booking_timestamp', String(Date.now()));
            localStorage.setItem('bbcare_live_nurse_request_event', String(Date.now()));
            if (typeof BroadcastChannel !== 'undefined') {
              try {
                new BroadcastChannel('bbcare_nurse_sync').postMessage({
                  type: 'NEW_BOOKING_REQUEST',
                  ...reqPayload
                });
              } catch (_) {}
            }
          } catch (e) {
            console.warn('Lỗi đồng bộ sang Nurse App:', e);
          }
        }

        if(typeof showToast === 'function'){
          if (isPending) {
            showToast('⏳ Yêu cầu đặt ca ' + cleanApt.code + ' đã gửi đến Điều dưỡng, đang chờ duyệt nhận ca!', 'info');
          } else {
            showToast('✓ Đã khởi tạo và lưu ca trực ' + cleanApt.code + ' vào Sổ Lịch thành công!', 'success');
          }
        }
        if(typeof renderProfilePage === 'function') renderProfilePage(true);

        if (isPending) {
          window.bbaiLastCreatedApt = cleanApt;
          setTimeout(() => {
            transitionBBAIToStep4(cleanApt);
          }, 600);
        }

        // Đã hoàn tất đặt ca: Xóa sạch bộ nhớ hội thoại để lượt hỏi tiếp theo bắt đầu chu trình tư vấn mới tinh
        window.bbaiChatHistory = [];
      }
    } catch(appErr) {
      console.warn('Lỗi xử lý tạo ca hẹn client-side:', appErr);
    }

    const replyRaw = data.reply || 'Dạ BBAI xin ghi nhận câu hỏi của bạn ạ.';
    window.bbaiChatHistory.push({ role: 'user', text: text });
    window.bbaiChatHistory.push({ role: 'bot', text: replyRaw });
    if(window.bbaiChatHistory.length > 10){
      window.bbaiChatHistory = window.bbaiChatHistory.slice(-10);
    }

    const htmlReply = formatBBAIMarkdown(replyRaw) + renderBBAIActionButtons(data.actions) + (data.carePlan ? renderBBAICarePlanCard(data.carePlan) : '');
    const botMsgEl = document.createElement('div');
    botMsgEl.className = 'bbai-msg bot';
    botMsgEl.innerHTML = `<div class="bbai-bubble">${htmlReply}</div>`;
    msgContainer.appendChild(botMsgEl);
    msgContainer.scrollTop = msgContainer.scrollHeight;
  } catch (err) {
    console.warn('BBAI API fallback:', err);
    typingEl.remove();
    const botMsgEl = document.createElement('div');
    botMsgEl.className = 'bbai-msg bot';
    botMsgEl.innerHTML = `<div class="bbai-bubble">Dạ hiện kết nối máy chủ AI đang bận, quý khách vui lòng thử lại sau giây lát hoặc liên hệ Hotline <strong>0908.786.168</strong> để được hỗ trợ ngay nhé ạ!</div>`;
    msgContainer.appendChild(botMsgEl);
    msgContainer.scrollTop = msgContainer.scrollHeight;
  }
}

function sendBBAIQuickPrompt(promptText){
  sendBBAIMessage(promptText);
}

/* KHỞI TẠO */
document.addEventListener('DOMContentLoaded',function(){
  if (typeof loadStoredAppointments === 'function') loadStoredAppointments();
  loadStoredEquipmentOrders();
  if (typeof renderCustomerNotifications === 'function') renderCustomerNotifications();

  // Lắng nghe thông báo Realtime từ Staff qua BroadcastChannel
  if (typeof BroadcastChannel !== 'undefined') {
    const notifChannel = new BroadcastChannel('bbcare_notification_channel');
    notifChannel.onmessage = function(ev) {
      if (ev.data && ev.data.notification) {
        const notif = ev.data.notification;
        if (typeof renderCustomerNotifications === 'function') renderCustomerNotifications();
        if (typeof showCustomerNotificationPopup === 'function') showCustomerNotificationPopup(notif);
        if (typeof showToast === 'function' && notif.title) {
          showToast('🔔 ' + notif.title, 'success');
        }
        if (typeof renderProfilePage === 'function') renderProfilePage();
        if (typeof renderUserEquipmentList === 'function') renderUserEquipmentList();
      }
    };
  }

  window.addEventListener('storage', function(e) {
    if (e.key === 'bbcare_equipment_orders') {
      loadStoredEquipmentOrders();
      if (typeof renderUserEquipmentList === 'function') renderUserEquipmentList();
    }
    if ((e.key === 'bbcare_customer_notification_event' || e.key === 'bbcare_refund_completed_event') && e.newValue) {
      try {
        const parsed = JSON.parse(e.newValue);
        const notif = parsed.notification || parsed;
        if (notif && notif.title) {
          if (typeof renderCustomerNotifications === 'function') renderCustomerNotifications();
          if (typeof showCustomerNotificationPopup === 'function') showCustomerNotificationPopup(notif);
          if (typeof showToast === 'function') {
            showToast('🔔 ' + notif.title, 'success');
          }
          if (typeof renderProfilePage === 'function') renderProfilePage();
          if (typeof renderUserEquipmentList === 'function') renderUserEquipmentList();
        }
      } catch(err) {}
    }
  });

  document.addEventListener('click', function(e) {
    const wrapper = document.getElementById('notifBellWrapper');
    const dd = document.getElementById('customerNotificationDropdown');
    if (wrapper && dd && !wrapper.contains(e.target)) {
      dd.style.display = 'none';
    }
  });

  renderProducts(); updateSummary(); initBooking(); renderProfilePage();
  const hasClientSession = (typeof localStorage !== 'undefined') && (
    localStorage.getItem('bbcare_client_logged_in') === 'true' &&
    Boolean(localStorage.getItem('bbcare_client_name') || localStorage.getItem('bbcare_user_name'))
  );
  const hasValidAuth = (typeof localStorage !== 'undefined') && (localStorage.getItem('bbcare_logged_in') === 'true');
  if(hasValidAuth){
    const rawRole = (localStorage.getItem('bbcare_role') || '').toLowerCase();
    let rawSavedName = (localStorage.getItem('bbcare_client_name') || localStorage.getItem('bbcare_user_name') || '').trim();
    const rawEmail = (localStorage.getItem('bbcare_client_email') || localStorage.getItem('bbcare_user_email') || '').toLowerCase();

    if (rawSavedName.includes('?')) {
      if (rawSavedName.toLowerCase().includes('nguy') && rawSavedName.toLowerCase().includes('an')) rawSavedName = 'Nguyễn Văn An';
      else if (rawSavedName.toLowerCase().includes('dinh') || rawSavedName.toLowerCase().includes('bao')) rawSavedName = 'Đinh Gia Bảo';
      else rawSavedName = rawSavedName.replace(/\?/g, '');
      localStorage.setItem('bbcare_user_name', rawSavedName);
      localStorage.setItem('bbcare_client_name', rawSavedName);
    }

    const hasNurseTitle = (rawSavedName.startsWith('ĐD.') || rawSavedName.startsWith('DD.') || rawSavedName.startsWith('BS.') 
                       || rawSavedName.toLowerCase().startsWith('đd.') || rawSavedName.toLowerCase().startsWith('dd.'))
                       && (rawRole === 'nurse' || rawRole === 'staff' || rawEmail.includes('@bbcare.vn'));

    if (hasNurseTitle) {
      // Dọn dẹp session rò rỉ từ Tab Y tá
      localStorage.removeItem('bbcare_client_name');
      if (rawEmail.includes('@bbcare.vn')) {
        localStorage.removeItem('bbcare_client_email');
        localStorage.removeItem('bbcare_user_email');
      }
      const restoredCustName = localStorage.getItem('bbcare_customer_persistent_name') || localStorage.getItem('bbcare_customer_real_name') || localStorage.getItem('loggedUserName') || '';
      if (restoredCustName) {
        rawSavedName = restoredCustName;
        localStorage.setItem('bbcare_client_name', restoredCustName);
        localStorage.setItem('bbcare_user_name', restoredCustName);
      }
    }

    const isStaffOrNurse = (rawRole === 'nurse' || rawRole === 'staff' || rawRole === 'admin' 
                        || rawEmail.includes('@bbcare.vn'));

    let savedName = (localStorage.getItem('bbcare_client_name') || localStorage.getItem('bbcare_customer_persistent_name') || (!isStaffOrNurse ? rawSavedName : '') || '').trim();
    if (!savedName && rawEmail) {
      const emailPrefix = rawEmail.split('@')[0];
      savedName = emailPrefix.charAt(0).toUpperCase() + emailPrefix.slice(1);
    }
    if (!savedName) savedName = 'Khách hàng';
    const savedPhone = localStorage.getItem('bbcare_client_phone') || (!isStaffOrNurse ? localStorage.getItem('bbcare_user_phone') : '') || '';
    const savedAddr = localStorage.getItem('bbcare_client_addr') || localStorage.getItem('bbcare_user_addr') || '';

    isLoggedIn = !isStaffOrNurse && hasValidAuth;

    if (isLoggedIn && savedName) {
      if (!currentUser) currentUser = {};
      currentUser.name = savedName;
      currentUser.phone = savedPhone;

      const accLbl = document.getElementById('accountLabel'); if(accLbl) accLbl.innerText = savedName;
      const avatarChar = document.getElementById('accAvatarChar'); if(avatarChar) avatarChar.innerText = savedName.charAt(0).toUpperCase();
      const elDisplayName = document.getElementById('accDisplayName'); if(elDisplayName) elDisplayName.innerText = savedName.toUpperCase();
      const elDisplayPhone = document.getElementById('accDisplayPhone'); if(elDisplayPhone) elDisplayPhone.innerText = savedPhone ? ('SĐT: ' + savedPhone) : 'SĐT: ---';

      const inputName = document.getElementById('accInputName'); if(inputName) inputName.value = savedName;
      const inputPhone = document.getElementById('accInputPhone'); if(inputPhone) inputPhone.value = savedPhone;
      const inputEmail = document.getElementById('accInputEmail'); if(inputEmail) inputEmail.value = rawEmail;
      const inputAddr = document.getElementById('accInputAddr'); if(inputAddr) inputAddr.value = savedAddr;

      if (typeof renderAccountProfilePage === 'function') {
        renderAccountProfilePage();
      }
    } else {
      currentUser = null;
      const accLbl = document.getElementById('accountLabel'); if(accLbl) accLbl.innerText = 'Đăng nhập / Đăng ký';
      if (typeof cart !== 'undefined' && Array.isArray(cart)) {
        cart.length = 0;
        if (typeof updateSummary === 'function') updateSummary();
      }
    }
  } else {
    isLoggedIn = false;
    currentUser = null;
    const accLbl = document.getElementById('accountLabel'); if(accLbl) accLbl.innerText = 'Đăng nhập / Đăng ký';
    if (typeof cart !== 'undefined' && Array.isArray(cart)) {
      cart.length = 0;
      if (typeof updateSummary === 'function') updateSummary();
    }
  }
  const urlParams = new URLSearchParams(window.location.search);
  if(urlParams.get('account') === 'true'){
    if (isLoggedIn) {
      navigateTo('accountPage');
    } else {
      try { window.history.replaceState({}, '', '/'); } catch(e) {}
      navigateTo('homePage');
    }
  } else if(urlParams.get('booking') === 'true' || urlParams.get('openBooking') === 'true'){
    const skillParam = urlParams.get('skill');
    setTimeout(() => {
      if (typeof openBooking === 'function') {
        openBooking(skillParam || null);
      }
    }, 350);
  } else if(urlParams.get('store') === 'true'){
    navigateTo('storePage');
  } else {
    // MẶC ĐỊNH KHI MỚI VÀO TRANG: Luôn hiển thị trang chủ ở trạng thái bình thường
    navigateTo('homePage');
  }


  // Lắng nghe cập nhật thời gian thực từ Điều Dưỡng (Nurse) và Nhân Viên (Staff)
  window.addEventListener('storage', function(e) {
    if (e.key === 'bbcare_appointments_sync_trigger') {
      if (typeof syncAppointmentsFromSql === 'function') syncAppointmentsFromSql();
    }
    if (e.key === 'bbcare_products_db') {
      if (typeof loadStoredProducts === 'function') loadStoredProducts();
      if (typeof renderProducts === 'function') renderProducts();
      if (typeof renderStorePage === 'function') renderStorePage();
    }
    if (e.key === 'bbcare_equipment_orders_db') {
      if (typeof loadStoredEquipmentOrders === 'function') loadStoredEquipmentOrders();
      if (typeof renderProfilePage === 'function') renderProfilePage();
    }
  });

  window.addEventListener('bbcare_products_updated', function() {
    if (typeof renderProducts === 'function') renderProducts();
    if (typeof renderStorePage === 'function') renderStorePage();
  });

  window.addEventListener('storage', function(e) {
    if (e.key === 'bbcare_products_updated_event') {
      if (typeof syncProductsFromSql === 'function') syncProductsFromSql();
    }
    if (e.key === 'bbcare_order_status_updated_event' || e.key === 'bbcare_equipment_orders_v3' || e.key === 'bbcare_equipment_orders_v4') {
      if (typeof syncOrdersFromSql === 'function') syncOrdersFromSql();
    }
  });
});

/* =========================================================
   7. TRANG TIN TỨC & CẨM NANG Y TẾ CHUYÊN KHOA
========================================================= */
let currentNewsCategory = 'all';
let currentNewsKeyword = '';

function renderNewsPage(cat, search) {
  if (cat !== undefined) currentNewsCategory = cat;
  if (search !== undefined) currentNewsKeyword = search;

  const container = $('newsArticlesGrid');
  const featuredBox = $('newsFeaturedContainer');
  if (!container) return;

  const db = (typeof getNewsDatabase === 'function') ? getNewsDatabase() : ((typeof NEWS_DATABASE !== 'undefined') ? NEWS_DATABASE : []);
  const filtered = db.filter(item => {
    const matchCat = (currentNewsCategory === 'all' || item.catSlug === currentNewsCategory);
    const kw = currentNewsKeyword.trim().toLowerCase();
    const matchSearch = (!kw || item.title.toLowerCase().includes(kw) || item.summary.toLowerCase().includes(kw) || item.category.toLowerCase().includes(kw));
    return matchCat && matchSearch;
  });

  if (!filtered.length) {
    if (featuredBox) featuredBox.innerHTML = '';
    container.innerHTML = `
      <div class="news-empty-state">
        <i class="fa-regular fa-newspaper"></i>
        <h3>Không tìm thấy bài viết y tế phù hợp</h3>
        <p>Vui lòng thử tìm kiếm với từ khóa khác hoặc chọn chuyên mục bài viết khác.</p>
        <button type="button" class="btn-news-reset" onclick="filterNewsCategory('all')" style="margin-top:12px">Xem tất cả bài viết</button>
      </div>
    `;
    return;
  }

  // 1. BÀI NỔI BẬT TO Ở ĐẦU (FEATURED POST): Ảnh lớn 16:10 bên trái, nội dung bên phải
  const featuredItem = filtered[0];
  const remainingArticles = (filtered.length > 1) ? filtered.slice(1) : filtered;

  if (featuredBox) {
    featuredBox.innerHTML = `
      <article class="news-featured-card" onclick="openNewsDetail('${featuredItem.id}')">
        <div class="news-featured-thumb-wrap">
          <img src="${featuredItem.img}" alt="${escapeHtml(featuredItem.title)}" class="news-featured-thumb" onerror="this.src='https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&q=80&w=800'">
          <span class="news-card-badge">${escapeHtml(featuredItem.category)}</span>
        </div>
        <div class="news-featured-content">
          <div class="news-card-meta">
            <span><i class="fa-regular fa-calendar"></i> ${escapeHtml(featuredItem.date)}</span>
            <span class="dot-sep">•</span>
            <span><i class="fa-regular fa-clock"></i> ${escapeHtml(featuredItem.readTime)}</span>
            <span class="dot-sep">•</span>
            <span class="news-featured-label"><i class="fa-solid fa-star"></i> Bài viết tiêu điểm</span>
          </div>
          <h2 class="news-featured-title">${escapeHtml(featuredItem.title)}</h2>
          <p class="news-featured-excerpt">${escapeHtml(featuredItem.summary)}</p>
          <div class="news-card-footer">
            <div class="news-author-info">
              <div class="news-author-avatar"><i class="fa-solid fa-user-doctor"></i></div>
              <div>
                <strong>${escapeHtml(featuredItem.author)}</strong>
                <small>${escapeHtml(featuredItem.authorRole || 'Chuyên gia BBCare')}</small>
              </div>
            </div>
            <span class="news-read-more">Đọc tiếp <i class="fa-solid fa-arrow-right"></i></span>
          </div>
        </div>
      </article>
    `;
  }

  // 2. LƯỚI THẺ BÀI VIẾT 3 CỘT (TỶ LỆ ẢNH 16:10, HOVER NHẸ 2-4PX, WCAG AA)
  container.innerHTML = remainingArticles.map(item => `
    <article class="news-article-card" onclick="openNewsDetail('${item.id}')">
      <div class="news-card-thumb-wrap">
        <img src="${item.img}" alt="${escapeHtml(item.title)}" class="news-card-thumb" onerror="this.src='https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&q=80&w=600'">
        <span class="news-card-badge">${escapeHtml(item.category)}</span>
      </div>
      <div class="news-card-body">
        <div class="news-card-meta">
          <span><i class="fa-regular fa-calendar"></i> ${escapeHtml(item.date)}</span>
          <span class="dot-sep">•</span>
          <span><i class="fa-regular fa-clock"></i> ${escapeHtml(item.readTime)}</span>
        </div>
        <h3 class="news-card-title">${escapeHtml(item.title)}</h3>
        <p class="news-card-excerpt">${escapeHtml(item.summary)}</p>
        <div class="news-card-footer">
          <div class="news-author-info">
            <div class="news-author-avatar"><i class="fa-solid fa-user-doctor"></i></div>
            <div>
              <strong>${escapeHtml(item.author)}</strong>
              <small>${escapeHtml(item.authorRole || 'Chuyên gia BBCare')}</small>
            </div>
          </div>
          <span class="news-read-more">Đọc bài <i class="fa-solid fa-arrow-right"></i></span>
        </div>
      </div>
    </article>
  `).join('');
}

function filterNewsCategory(cat, btn) {
  currentNewsCategory = cat;
  if (btn) {
    document.querySelectorAll('.news-pill').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
  } else {
    document.querySelectorAll('.news-pill').forEach(b => {
      if (b.getAttribute('onclick')?.includes(`'${cat}'`)) b.classList.add('active');
      else b.classList.remove('active');
    });
  }
  renderNewsPage();
}

function handleNewsSearch(val) {
  currentNewsKeyword = val;
  renderNewsPage();
}

function openNewsDetail(id) {
  const db = (typeof getNewsDatabase === 'function') ? getNewsDatabase() : ((typeof NEWS_DATABASE !== 'undefined') ? NEWS_DATABASE : []);
  const item = db.find(x => String(x.id) === String(id));
  if (!item) {
    console.warn('Không tìm thấy bài viết:', id);
    return;
  }

  const modal = $('newsDetailModal');
  if (!modal) return;

  const catEl = $('newsModalCat'); if (catEl) catEl.innerText = item.category || 'Cẩm nang điều dưỡng';
  const titleEl = $('newsModalTitle'); if (titleEl) titleEl.innerText = item.title;
  const authorEl = $('newsModalAuthor'); if (authorEl) authorEl.innerText = `${item.author} (${item.authorRole || 'BBCare'})`;
  const dateEl = $('newsModalDate'); if (dateEl) dateEl.innerText = item.date || 'Hôm nay';
  const timeEl = $('newsModalReadTime'); if (timeEl) timeEl.innerText = item.readTime || '5 phút đọc';
  const imgEl = $('newsModalImg'); 
  if (imgEl) {
    imgEl.src = item.img || 'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&q=80&w=1200';
    imgEl.alt = item.title;
  }
  const contentEl = $('newsModalContent'); 
  if (contentEl) {
    if (item.content && (item.content.includes('<p>') || item.content.includes('<h4>') || item.content.includes('<ul>'))) {
      contentEl.innerHTML = item.content;
    } else {
      contentEl.innerHTML = `<p>${(item.content || item.summary || '').replace(/\n\n/g, '</p><p>').replace(/\n/g, '<br>')}</p>`;
    }
  }

  openModal('newsDetailModal');
}

if (typeof window !== 'undefined') {
  window.renderNewsPage = renderNewsPage;
  window.filterNewsCategory = filterNewsCategory;
  window.handleNewsSearch = handleNewsSearch;
  window.openNewsDetail = openNewsDetail;
  window.openModal = openModal;
  window.closeModal = closeModal;
  window.openVitalsPopupForDate = openVitalsPopupForDate;
  window.promptUpdateVitalsCurrentDate = promptUpdateVitalsCurrentDate;
  window.findApptByCode = findApptByCode;
  window.openCancelAppointmentModal = openCancelAppointmentModal;
  window.switchCancelRefundTab = switchCancelRefundTab;
  window.handleCancelQrFileSelected = handleCancelQrFileSelected;
  window.removeCancelQrFile = removeCancelQrFile;
  window.executeCancelAppointment = executeCancelAppointment;
  window.cancelAppointment = cancelAppointment;
  window.openEditAppointmentModal = openEditAppointmentModal;
  window.handleEditAppointmentSubmit = handleEditAppointmentSubmit;
  window.addEquipmentToCart = addEquipmentToCart;
  window.filterStore = filterStore;
  window.switchProfileMainTab = switchProfileMainTab;
  window.switchStoreMainTab = switchStoreMainTab;
  window.filterUserEquipment = filterUserEquipment;
  window.renderUserEquipmentList = renderUserEquipmentList;
  window.requestReturnEquipment = requestReturnEquipment;
  window.openProductReviewModal = openProductReviewModal;
  window.closeProductReviewModal = closeProductReviewModal;
  window.setReviewRatingStar = setReviewRatingStar;
  window.toggleReviewChip = toggleReviewChip;
  window.handleProductReviewSubmit = handleProductReviewSubmit;
  window.getProductRatingInfo = getProductRatingInfo;
  window.getAllProductReviews = getAllProductReviews;
  window.extendRental = extendRental;
  window.buyAgain = buyAgain;
  window.filterHomeProducts = filterHomeProducts;
  window.buyNow = buyNow;
  window.renderProducts = renderProducts;
  window.navigateTo = navigateTo;
  window.goHomeAnchor = goHomeAnchor;
  window.openEmergencyModal = openEmergencyModal;
  window.closeEmergencyModal = closeEmergencyModal;
  window.handleAccountClick = handleAccountClick;
  window.openFeedbackModal = openFeedbackModal;
  window.setFeedbackRating = setFeedbackRating;
  window.handleCustomerFeedbackSubmit = handleCustomerFeedbackSubmit;
  window.renderCustomerFeedbacks = renderCustomerFeedbacks;
  window.handlePayMethodChange = handlePayMethodChange;
  window.updateCartQrCode = updateCartQrCode;
  window.confirmQrPaymentSuccess = confirmQrPaymentSuccess;
  window.openEditSingleSessionModal = openEditSingleSessionModal;
  window.openEditEntirePackageModal = openEditEntirePackageModal;
  window.handleEditPackageSubmit = handleEditPackageSubmit;
  window.onEditApptSlotChanged = onEditApptSlotChanged;
  window.onEditPackageSlotChanged = onEditPackageSlotChanged;
  window.toggleEditApptPayMethod = toggleEditApptPayMethod;
  window.toggleEditPackagePayMethod = toggleEditPackagePayMethod;
  window.appendEditNote = appendEditNote;
  window.openCancelSingleSessionModal = openCancelSingleSessionModal;
  window.openCancelEntirePackageModal = openCancelEntirePackageModal;
  window.onSessionCancelModeChange = onSessionCancelModeChange;
  window.onChangeNurseScopeChange = onChangeNurseScopeChange;
  window.openRequestChangeNurseModal = openRequestChangeNurseModal;
  window.submitRequestChangeNurse = submitRequestChangeNurse;
  window.openCustomerChatWithNurse = openCustomerChatWithNurse;
  window.closeCustomerChatModalWindow = closeCustomerChatModalWindow;
  window.quickSendCustomerMessage = quickSendCustomerMessage;
  window.loadCustomerChatMessages = loadCustomerChatMessages;
  window.sendCustomerChatMessage = sendCustomerChatMessage;
}

// =========================================================================
// KHUNG CHAT TRAO ĐỔI TRỰC TIẾP GIỮA KHÁCH HÀNG & ĐIỀU DƯỠNG TRỰC (0ms SYNC)
// =========================================================================
let activeCustomerChatNurseId = null;
let activeCustomerChatNurseName = null;
let activeCustomerChatNursePhone = null;
let customerChatTimer = null;

function openCustomerChatWithNurse(nurseId, nurseName, nursePhone) {
  activeCustomerChatNurseId = nurseId || 'hong';
  activeCustomerChatNurseName = nurseName || 'Điều dưỡng BBCare';
  activeCustomerChatNursePhone = nursePhone || '0905 678 899';

  let modal = document.getElementById('customerFloatingChatModal');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'customerFloatingChatModal';
    modal.style.cssText = 'position:fixed;bottom:20px;right:20px;width:390px;height:540px;background:#ffffff;border-radius:18px;box-shadow:0 20px 45px rgba(0,0,0,0.28);z-index:999999;display:flex;flex-direction:column;overflow:hidden;border:2px solid #0284c7;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;-webkit-font-smoothing:antialiased;animation:slideUp 0.25s ease;';
    document.body.appendChild(modal);
  }

  modal.innerHTML = `
    <div style="background:linear-gradient(135deg,#0284c7 0%,#0369a1 100%);color:#fff;padding:12px 16px;display:flex;align-items:center;justify-content:space-between;">
      <div style="display:flex;align-items:center;gap:10px;">
        <div style="width:38px;height:38px;background:#fff;color:#0284c7;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:18px;">
          <i class="fa-solid fa-user-nurse"></i>
        </div>
        <div>
          <h5 style="margin:0;font-size:14px;font-weight:800;">${escapeHtml(activeCustomerChatNurseName)}</h5>
          <div style="font-size:11.5px;opacity:0.9;"><i class="fa-solid fa-phone"></i> ${escapeHtml(activeCustomerChatNursePhone)} &bull; <span style="color:#86efac;font-weight:700;">Đang trực</span></div>
        </div>
      </div>
      <div style="display:flex;align-items:center;gap:6px;">
        <button type="button" onclick="closeCustomerChatModalWindow()" style="background:rgba(255,255,255,0.2);border:none;color:#fff;width:28px;height:28px;border-radius:50%;cursor:pointer;">✕</button>
      </div>
    </div>
    <div id="customerChatScrollArea" style="flex:1;padding:14px;overflow-y:auto;background:#f8fafc;display:flex;flex-direction:column;gap:10px;">
      <div id="customerChatMessagesArea" style="display:flex;flex-direction:column;gap:10px;">
        <div style="text-align:center;color:#94a3b8;font-size:12px;padding:20px;"><i class="fa-solid fa-spinner fa-spin"></i> Đang kết nối trao đổi với Điều dưỡng...</div>
      </div>
    </div>
    <div style="display:flex;gap:6px;padding:6px 12px;background:#f1f5f9;border-top:1px solid #e2e8f0;overflow-x:auto;">
      <button type="button" onclick="quickSendCustomerMessage('Chào Điều dưỡng, khi nào bạn đến nhà ạ?')" style="white-space:nowrap;padding:4px 9px;background:#fff;border:1px solid #cbd5e1;border-radius:14px;font-size:11px;color:#334155;cursor:pointer;">Khi nào đến?</button>
      <button type="button" onclick="quickSendCustomerMessage('Bệnh nhân hiện tại đã ăn xong và đo huyết áp xong ạ.')" style="white-space:nowrap;padding:4px 9px;background:#fff;border:1px solid #cbd5e1;border-radius:14px;font-size:11px;color:#334155;cursor:pointer;">Đã sẵn sàng</button>
      <button type="button" onclick="quickSendCustomerMessage('Gia đình cần chuẩn bị thêm vật tư hay khăn ấm gì không bạn?')" style="white-space:nowrap;padding:4px 9px;background:#ecfdf5;border:1px solid #a7f3d0;border-radius:14px;font-size:11px;color:#047857;font-weight:700;cursor:pointer;">Cần chuẩn bị gì?</button>
    </div>
    <div style="padding:10px 12px;background:#fff;border-top:1px solid #e2e8f0;display:flex;gap:8px;align-items:center;">
      <input type="text" id="customerReplyInput" placeholder="Nhập tin nhắn trao đổi với Điều dưỡng..." onkeydown="if(event.key==='Enter') sendCustomerChatMessage()" style="flex:1;padding:9px 12px;border:1.5px solid #cbd5e1;border-radius:10px;font-size:13px;outline:none;">
      <button type="button" onclick="sendCustomerChatMessage()" style="padding:9px 14px;background:#0284c7;color:#fff;border:none;border-radius:10px;font-weight:700;cursor:pointer;"><i class="fa-solid fa-paper-plane"></i></button>
    </div>
  `;

  loadCustomerChatMessages();
  if (customerChatTimer) clearInterval(customerChatTimer);
  customerChatTimer = setInterval(loadCustomerChatMessages, 2000);
}

function closeCustomerChatModalWindow() {
  const modal = document.getElementById('customerFloatingChatModal');
  if (modal) modal.remove();
  if (customerChatTimer) clearInterval(customerChatTimer);
}

function quickSendCustomerMessage(text) {
  const inp = document.getElementById('customerReplyInput');
  if (inp) {
    inp.value = text;
    sendCustomerChatMessage();
  }
}

async function loadCustomerChatMessages() {
  const area = document.getElementById('customerChatMessagesArea');
  if (!area || !activeCustomerChatNurseId) return;

  const curPhone = (typeof localStorage !== 'undefined' ? localStorage.getItem('bbcare_user_phone') : '') || '0905 123 456';
  const cleanPhone = String(curPhone).replace(/\D/g, '');

  try {
    const res = await fetch(`/api/chat?nurseId=${encodeURIComponent(activeCustomerChatNurseId)}&customerPhone=${encodeURIComponent(cleanPhone)}`);
    if (res.ok) {
      const list = await res.json();
      if (!list || list.length === 0) {
        area.innerHTML = '<div style="text-align:center;color:#94a3b8;font-size:12px;padding:20px;">Chưa có tin nhắn nào. Bạn có thể nhắn dặn dò tình trạng sức khỏe bệnh nhân cho Điều dưỡng tại đây!</div>';
        return;
      }

      let msgHtml = '';
      list.forEach(m => {
        const isMe = (m.senderType === 'CUSTOMER');
        const isOfficial = (m.messageType === 'OFFICIAL_SCHEDULE');

        if (isOfficial) {
          msgHtml += `
            <div style="background:#ecfdf5;border:1.5px solid #10b981;border-radius:12px;padding:10px 12px;margin:4px 0;font-size:12.5px;color:#065f46;">
              <div style="font-weight:800;color:#047857;margin-bottom:4px;"><i class="fa-solid fa-calendar-check"></i> ĐIỀU DƯỠNG ĐÃ GỬI LỊCH CHÍNH THỨC</div>
              <div>${escapeHtml(m.message || '')}</div>
            </div>
          `;
        } else {
          msgHtml += `
            <div style="display:flex;justify-content:${isMe ? 'flex-end' : 'flex-start'};">
              <div style="max-width:82%;padding:8px 12px;border-radius:12px;font-size:13px;line-height:1.4;${isMe ? 'background:#0284c7;color:#fff;border-bottom-right-radius:2px;' : 'background:#fff;color:#1e293b;border:1px solid #e2e8f0;border-bottom-left-radius:2px;'}">
                <div style="font-size:10px;opacity:0.8;margin-bottom:2px;font-weight:700;">${escapeHtml(m.senderName || (isMe ? 'Bạn' : 'Điều dưỡng'))} &bull; ${(m.createdAt || '').slice(11, 16)}</div>
                <div>${escapeHtml(m.message || '')}</div>
              </div>
            </div>
          `;
        }
      });

      area.innerHTML = msgHtml;
      const scrollArea = document.getElementById('customerChatScrollArea');
      if (scrollArea) scrollArea.scrollTop = scrollArea.scrollHeight;
    }
  } catch(e) {}
}

async function sendCustomerChatMessage() {
  const inp = document.getElementById('customerReplyInput');
  if (!inp || !inp.value.trim() || !activeCustomerChatNurseId) return;

  const text = inp.value.trim();
  inp.value = '';

  const curName = (typeof localStorage !== 'undefined' ? localStorage.getItem('bbcare_user_name') : '') || 'Người nhà bệnh nhân';
  const curPhone = (typeof localStorage !== 'undefined' ? localStorage.getItem('bbcare_user_phone') : '') || '0905 123 456';
  const cleanPhone = String(curPhone).replace(/\D/g, '');

  try {
    await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        senderType: 'CUSTOMER',
        senderName: curName,
        senderPhone: curPhone,
        nurseId: activeCustomerChatNurseId,
        customerPhone: cleanPhone,
        message: text,
        messageType: 'TEXT'
      })
    });

    try {
      localStorage.setItem('bbcare_live_chat_event', Date.now());
      if (typeof BroadcastChannel !== 'undefined') {
        new BroadcastChannel('bbcare_nurse_sync').postMessage({ type: 'CHAT_MESSAGE', nurseId: activeCustomerChatNurseId, customerPhone: cleanPhone, time: Date.now() });
      }
    } catch(e) {}

    loadCustomerChatMessages();
  } catch(err) {
    console.warn('Lỗi gửi chat:', err);
  }
}

// Tự động lắng nghe thay đổi phân công ca từ Staff Portal & Thông báo Điều dưỡng mới (Pop-up + Chuông)
function playCustomerChime() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    [587.33, 880].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.15);
      gain.gain.setValueAtTime(0.28, now + idx * 0.15);
      gain.gain.exponentialRampToValueAtTime(0.001, now + (idx + 1) * 0.3);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.15);
      osc.stop(now + (idx + 1) * 0.3);
    });
  } catch(e) {}
}
window.playCustomerChime = playCustomerChime;

function showCustomerNurseReassignedPopup(data) {
  if (!data || !data.nurseName) return;
  // Xóa bỏ modal pop-up to phiền phức theo yêu cầu, chỉ hiển thị thông báo toast lịch sự & đồng bộ lịch
  const cleanCode = String(data.code || '').replace(/#/g, '').trim();
  if (typeof showToast === 'function') {
    showToast(`🔔 Ca trực #${cleanCode} đã được điều phối Điều dưỡng: ${data.nurseName}`, 'info');
  }
  try {
    localStorage.removeItem('bbcare_staff_reassigned_nurse_event');
  } catch(e) {}
}
window.showCustomerNurseReassignedPopup = showCustomerNurseReassignedPopup;

if (typeof window !== 'undefined') {
  window.addEventListener('storage', function(e) {
    if (e.key === 'bbcare_staff_reassigned_nurse_event' && e.newValue) {
      try {
        const payload = JSON.parse(e.newValue);
        showCustomerNurseReassignedPopup(payload);
        if (typeof syncAppointmentsFromSql === 'function') {
          syncAppointmentsFromSql().then(() => {
            if (typeof renderProfilePage === 'function') renderProfilePage(true);
          });
        }
      } catch(err) {}
    }
    if (e.key === 'bbcare_refund_completed_event' && e.newValue) {
      try {
        const payload = JSON.parse(e.newValue);
        const notif = payload.notification || payload;
        if (typeof showCustomerNotificationPopup === 'function' && notif) {
          showCustomerNotificationPopup(notif);
        }
        if (typeof showToast === 'function') {
          showToast(`💰 Kế toán đã hoàn tất chuyển khoản hoàn tiền cho ca ${payload.code || ''}!`, 'success');
        }
        if (typeof playCustomerChime === 'function') playCustomerChime();
        if (typeof renderCustomerNotifications === 'function') renderCustomerNotifications();
        if (typeof syncAppointmentsFromSql === 'function') {
          syncAppointmentsFromSql().then(() => {
            if (typeof renderProfilePage === 'function') renderProfilePage(true);
          });
        }
      } catch(err) {}
    }
    if (e.key === 'bbcare_appointments_sync_trigger' || e.key === 'bbcare_shift_change_response') {
      if (e.key === 'bbcare_shift_change_response' && e.newValue) {
        try {
          const resp = JSON.parse(e.newValue);
          if (resp && resp.status === 'ACCEPTED') {
            const cleanCode = (resp.code || '').replace(/#/g, '').trim().toLowerCase();
            if (typeof APPOINTMENTS_HISTORY !== 'undefined') {
              const match = APPOINTMENTS_HISTORY.find(a => (a.code || '').replace(/#/g, '').trim().toLowerCase() === cleanCode);
              if (match) {
                delete match.changeShiftRequest;
                match.changeShiftRequestJson = null;
                if (match.scheduleDays) match.scheduleDays.forEach(d => delete d.changeShiftRequest);
              }
            }
            if (resp.newDate) {
              selectedProfDate = resp.newDate;
              try { sessionStorage.setItem('bbcare_active_prof_date', resp.newDate); } catch(_) {}
            }
          }
        } catch(_) {}
      }
      if (typeof syncAppointmentsFromSql === 'function') {
        syncAppointmentsFromSql(true).then(() => {
          if (typeof renderProfilePage === 'function') renderProfilePage(true);
        });
      }
    }
  });

  if (typeof BroadcastChannel !== 'undefined') {
    const custSyncChan = new BroadcastChannel('bbcare_nurse_sync');
    custSyncChan.onmessage = function(ev) {
      if (!ev.data) return;
      if (ev.data.type === 'STAFF_REASSIGNED_NURSE') {
        showCustomerNurseReassignedPopup(ev.data);
        if (typeof syncAppointmentsFromSql === 'function') {
          syncAppointmentsFromSql(true).then(() => {
            if (typeof renderProfilePage === 'function') renderProfilePage(true);
          });
        }
      } else if (ev.data.type === 'REFUND_COMPLETED') {
        const notif = ev.data.notification;
        if (typeof showCustomerNotificationPopup === 'function' && notif) {
          showCustomerNotificationPopup(notif);
        }
        if (typeof showToast === 'function') {
          showToast(`💰 Kế toán đã hoàn tất chuyển khoản hoàn tiền cho ca ${ev.data.code || ''}!`, 'success');
        }
        if (typeof playCustomerChime === 'function') playCustomerChime();
        if (typeof renderCustomerNotifications === 'function') renderCustomerNotifications();
        if (typeof syncAppointmentsFromSql === 'function') {
          syncAppointmentsFromSql(true).then(() => {
            if (typeof renderProfilePage === 'function') renderProfilePage(true);
          });
        }
      } else if (ev.data.type === 'SHIFT_CHANGE_RESPONSE') {
        const isOk = (ev.data.status === 'ACCEPTED');
        if (isOk) {
          const cleanCode = (ev.data.code || '').replace(/#/g, '').trim().toLowerCase();
          if (typeof APPOINTMENTS_HISTORY !== 'undefined') {
            const match = APPOINTMENTS_HISTORY.find(a => (a.code || '').replace(/#/g, '').trim().toLowerCase() === cleanCode);
            if (match) {
              delete match.changeShiftRequest;
              match.changeShiftRequestJson = null;
              if (match.scheduleDays) match.scheduleDays.forEach(d => delete d.changeShiftRequest);
            }
          }
          if (ev.data.newDate) {
            selectedProfDate = ev.data.newDate;
            try { sessionStorage.setItem('bbcare_active_prof_date', ev.data.newDate); } catch(_) {}
          }
        }
        if (typeof syncAppointmentsFromSql === 'function') {
          syncAppointmentsFromSql(true).then(() => {
            if (typeof renderProfilePage === 'function') renderProfilePage(true);
          });
        }
        if (typeof showToast === 'function') {
          showToast(isOk ? '🎉 Điều dưỡng đã xác nhận đồng ý đổi lịch ca trực của bạn!' : '⚠️ Điều dưỡng bận vào thời gian này nên đã từ chối yêu cầu đổi lịch.', isOk ? 'success' : 'warning');
        }
      }
    };
  }
}
