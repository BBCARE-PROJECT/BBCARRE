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
  const curPhone = localStorage.getItem('bbcare_user_phone') || '0908786168';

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
        nurseId: 'hong',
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
  } catch(e) {}
}

function loadStoredEquipmentOrders() {
  try {
    localStorage.removeItem('bbcare_equipment_orders_db');
    localStorage.removeItem('bbcare_equipment_orders');
    localStorage.removeItem('bbcare_equipment_orders_v3');
    const raw = localStorage.getItem('bbcare_equipment_orders_v4');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        USER_EQUIPMENT_ORDERS = parsed;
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

function navigateTo(pageId){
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

  document.querySelectorAll('.page-section').forEach(p=>p.classList.remove('page-active'));
  const target = $(pageId);
  if(target){
    target.classList.add('page-active');
    window.scrollTo({top:0, behavior:'smooth'});
  }
  if(pageId==='cartPage') renderCartPage();
  if(pageId==='storePage') renderStorePage(currentStoreCategory, currentStoreKeyword);
  if(pageId==='profilePage') renderProfilePage();
  if(pageId==='newsPage') renderNewsPage();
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

    return `
      <div class="product-card" data-testid="product-card-${p.id}">
        <div class="product-img-box">
          <img src="${p.img}" alt="${escapeHtml(p.title)}" class="product-img" onerror="this.src='https://images.unsplash.com/photo-1516549655169-df83a0774514?auto=format&fit=crop&q=80&w=600'">
          <span class="product-tag"><i class="fa-solid ${catIcon}"></i> ${escapeHtml(p.tag)}</span>
        </div>
        <h4 class="product-title" data-testid="product-title-${p.id}" title="${escapeHtml(p.full || p.title)}">${escapeHtml(p.full || p.title)}</h4>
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

    if (p.hasDualAction) {
      return `
        <div class="product-card store-card-item" data-testid="store-card-${p.id}">
          <div class="product-img-box">
            <img src="${p.img}" alt="${escapeHtml(p.title)}" class="product-img" onerror="this.src='https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?auto=format&fit=crop&q=80&w=400'">
            <span class="store-device-cat-badge" data-testid="store-cat-badge-${p.id}"><i class="fa-solid fa-shield-heart"></i> ${escapeHtml(p.tag)}</span>
          </div>
          <h4 class="store-device-title" data-testid="store-title-${p.id}">${escapeHtml(p.full)}</h4>
          <p class="store-device-desc">${escapeHtml(p.desc || '')}</p>

          <!-- HIỂN THỊ TỔNG KHO THỜI GIAN THỰC -->
          <div class="store-stock-info" data-testid="store-stock-${p.id}" style="font-size:12px; font-weight:750; color:${stock > 0 ? '#0284c7' : '#ef4444'}; margin:6px 0 8px; display:flex; align-items:center; justify-content:space-between; background:${stock > 0 ? '#f0f9ff' : '#fef2f2'}; padding:4px 10px; border-radius:6px; border:1px solid ${stock > 0 ? '#bae6fd' : '#fecaca'};">
            <span style="display:inline-flex;align-items:center;gap:5px;"><i class="fa-solid fa-warehouse"></i> Trong kho:</span>
            <strong>${stock > 0 ? (stock + ' sản phẩm') : 'Tạm hết hàng'}</strong>
          </div>

          <div class="shop-prices-duo">
            <div class="price-duo-row rent">
              <span class="price-label"><i class="fa-regular fa-clock"></i> Giá thuê:</span>
              <span class="price-val" data-testid="store-rent-price-${p.id}">${escapeHtml(p.rentText)}</span>
            </div>
            <div class="price-duo-row buy">
              <span class="price-label"><i class="fa-solid fa-bag-shopping"></i> Giá mua:</span>
              <span class="price-val" data-testid="store-buy-price-${p.id}">${escapeHtml(p.buyText)}</span>
            </div>
          </div>
          <div class="store-dual-action-btns">
            <button type="button" class="btn-shop-rent" data-testid="store-btn-rent-${p.id}" ${stock <= 0 ? 'disabled style="opacity:0.5;cursor:not-allowed;"' : ''} onclick="addEquipmentToCart('${p.id}', 'rent')">
              <i class="fa-solid fa-calendar-days"></i> ${stock > 0 ? 'Thuê Thiết Bị' : 'Hết Hàng'}
            </button>
            <button type="button" class="btn-shop-buy" data-testid="store-btn-buy-${p.id}" ${stock <= 0 ? 'disabled style="opacity:0.5;cursor:not-allowed;"' : ''} onclick="addEquipmentToCart('${p.id}', 'buy')">
              <i class="fa-solid fa-cart-plus"></i> ${stock > 0 ? 'Mua Mới' : 'Hết Hàng'}
            </button>
          </div>
        </div>
      `;
    } else {
      return `
        <div class="product-card store-card-item" data-testid="store-card-${p.id}">
          <div class="product-img-box">
            <img src="${p.img}" alt="${escapeHtml(p.title)}" class="product-img" onerror="this.src='https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?auto=format&fit=crop&q=80&w=400'">
            <span class="store-device-cat-badge" data-testid="store-cat-badge-${p.id}">${escapeHtml(p.tag)}</span>
          </div>
          <h4 class="store-device-title" data-testid="store-title-${p.id}">${escapeHtml(p.full)}</h4>
          <p class="store-device-desc">${escapeHtml(p.desc || '')}</p>

          <!-- HIỂN THỊ TỔNG KHO THỜI GIAN THỰC -->
          <div class="store-stock-info" data-testid="store-stock-${p.id}" style="font-size:12px; font-weight:750; color:${stock > 0 ? '#0284c7' : '#ef4444'}; margin:6px 0 8px; display:flex; align-items:center; justify-content:space-between; background:${stock > 0 ? '#f0f9ff' : '#fef2f2'}; padding:4px 10px; border-radius:6px; border:1px solid ${stock > 0 ? '#bae6fd' : '#fecaca'};">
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
            <button type="button" class="btn-shop-buy" data-testid="store-btn-buy-${p.id}" ${stock <= 0 ? 'disabled style="opacity:0.5;cursor:not-allowed;"' : ''} onclick="addEquipmentToCart('${p.id}', 'buy')">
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

function addEquipmentToCart(productId, actionType) {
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

  const ex = cart.find(x => x.productId === productId && x.type === typeTag);
  const currentInCart = ex ? ex.qty : 0;

  // KIỂM TRA TỒN KHO: Nếu số lượng tăng vượt quá tồn kho thì báo lỗi ngay
  if (currentInCart + 1 > stock) {
    alert(`Vượt quá số lượng tồn kho! (Trong kho chỉ còn: ${stock} sản phẩm)`);
    if (typeof showToast === 'function') {
      showToast(`⚠️ Vượt quá số lượng tồn kho! (Còn lại: ${stock} sản phẩm)`, 'warning');
    }
    return;
  }

  if (ex) {
    ex.qty++;
  } else {
    cart.push({
      id: Date.now(),
      productId: p.id,
      title: title,
      price: price,
      qty: 1,
      img: p.img,
      type: typeTag,
      typeLabel: isRent ? 'Thuê Thiết Bị' : 'Mua Mới'
    });
  }

  updateSummary();
  showToast(`Đã thêm [${isRent ? 'Thuê' : 'Mua'}] ${p.title} vào giỏ hàng!`);
}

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

              <div class="cart-qty-control">
                <button type="button" class="cart-qty-btn" data-testid="cart-btn-dec-${idx}" onclick="changeCartQty(${idx}, -1)" title="Giảm số lượng">-</button>
                <span class="cart-qty-num" data-testid="cart-item-qty-${idx}">${it.qty}</span>
                <button type="button" class="cart-qty-btn" data-testid="cart-btn-inc-${idx}" onclick="changeCartQty(${idx}, 1)" title="Tăng số lượng">+</button>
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

  // RESET PHƯƠNG THỨC THANH TOÁN VỀ COD
  const codRadio = $('checkoutPayCOD');
  if (codRadio) codRadio.checked = true;
  const qrBox = $('checkoutModalQrBox');
  if (qrBox) qrBox.style.display = 'none';

  openModal('checkoutOrderModal');
}
window.openCheckoutOrderModal = openCheckoutOrderModal;
window.openCheckoutModal = openCheckoutOrderModal;
window.checkoutCartPage = openCheckoutOrderModal;

function handleCheckoutModalPayChange(method) {
  const qrBox = $('checkoutModalQrBox');
  if (!qrBox) return;

  if (method === 'BANK') {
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

    const qrImg = $('checkoutModalQrImage');
    if (qrImg) qrImg.src = qrUrl;
    const amountEl = $('checkoutModalQrAmountText');
    if (amountEl) amountEl.innerText = fmt(amountStr) + ' VNĐ';
    const contentEl = $('checkoutModalQrContentText');
    if (contentEl) contentEl.innerText = content;

    qrBox.style.display = 'block';
  } else {
    qrBox.style.display = 'none';
  }
}
window.handleCheckoutModalPayChange = handleCheckoutModalPayChange;

async function submitCheckoutOrderFromModal() {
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

    const orderPayload = {
      orderCode: orderCode,
      customerName: custName,
      customerPhone: custPhone,
      address: custAddr,
      orderType: isRent ? 'RENT' : 'BUY',
      totalAmount: orderTotal,
      depositAmount: isRent ? 3000000.0 : 0.0,
      note: cleanTitle + extraNote + ` [${paymentNote}]`,
      productId: item.productId || item.id || null,
      quantity: item.qty || 1,
      rentDays: isRent ? rDays : null,
      startDate: todayStr,
      endDate: isRent ? endStr : null
    };

    // Tạo sẵn đối tượng đơn hàng trong danh sách nội bộ để hiển thị ngay lập tức
    const localOrderItem = {
      orderId: orderCode,
      type: isRent ? 'RENT' : 'BUY',
      itemType: isRent ? 'device' : 'vattu',
      title: cleanTitle,
      img: item.img || 'https://images.unsplash.com/photo-1584017911766-d451b3d0e843?auto=format&fit=crop&q=80&w=400',
      startDate: todayStr,
      endDate: isRent ? endStr : todayStr,
      orderDate: todayStr,
      durationDays: rDays || 7,
      dailyRate: isRent ? Math.round((orderTotal || 200000) / (rDays || 7)) : 0,
      unitPrice: item.price || 0,
      quantity: item.qty || 1,
      totalPrice: orderTotal,
      deposit: isRent ? 3000000.0 : 0.0,
      status: 'PENDING',
      statusText: 'Chờ duyệt xuất kho',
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
    const rawInv = localStorage.getItem('bbcare_inventory_db');
    if (rawInv) {
      const invList = JSON.parse(rawInv);
      if (Array.isArray(invList)) {
        cart.forEach(item => {
          const itemTitle = (item.title || '').toLowerCase();
          const found = invList.find(x => x && x.name && (x.name.toLowerCase().includes(itemTitle) || itemTitle.includes(x.name.toLowerCase())));
          if (found && found.stock > 0) {
            found.stock = Math.max(0, found.stock - (item.qty || 1));
          }
        });
        localStorage.setItem('bbcare_inventory_db', JSON.stringify(invList));
      }
    }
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

function handleAccountClick(){ if(isLoggedIn) navigateTo('accountPage'); else window.location.href = '/login'; }
function handleConsultSubmit(e){ e.preventDefault(); alert('BBCare sẽ gọi tư vấn trong 5 phút!'); closeModal('bookingModal'); }

function logoutAccount(){
  isLoggedIn = false;
  localStorage.removeItem('bbcare_logged_in');
  localStorage.removeItem('bbcare_user_name');
  localStorage.removeItem('bbcare_user_email');
  localStorage.removeItem('bbcare_user_phone');
  localStorage.removeItem('bbcare_user_addr');
  localStorage.removeItem('bbcare_client_name');
  localStorage.removeItem('bbcare_role');
  const lbl = $('accountLabel'); if (lbl) lbl.innerText = 'Đăng nhập / Đăng ký';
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
  const name = $('accInputName')?.value.trim() || 'Nguyễn Văn An';
  const phone = $('accInputPhone')?.value.trim() || '0908786168';
  const email = $('accInputEmail')?.value.trim() || '';
  const addr = $('accInputAddr')?.value.trim() || '';

  localStorage.setItem('bbcare_logged_in', 'true');
  localStorage.setItem('bbcare_user_name', name);
  localStorage.setItem('bbcare_user_phone', phone);
  if(email) localStorage.setItem('bbcare_user_email', email);
  if(addr) localStorage.setItem('bbcare_user_addr', addr);

  currentUser.name = name;
  currentUser.phone = phone;

  const lbl = $('accountLabel'); if(lbl) lbl.innerText = name;
  const avatarChar = $('accAvatarChar'); if(avatarChar) avatarChar.innerText = name.charAt(0).toUpperCase();
  const accDisplayName = $('accDisplayName'); if(accDisplayName) accDisplayName.innerText = name.toUpperCase();
  const accDisplayPhone = $('accDisplayPhone'); if(accDisplayPhone) accDisplayPhone.innerText = 'SĐT: ' + phone;

  if(typeof B !== 'undefined') {
    B.name = name;
    B.phone = phone;
    if(addr) B.addr = addr;
    if(typeof renderStep === 'function') renderStep();
  }

  alert('🎉 Đã cập nhật thông tin tài khoản thành công! Địa chỉ và SĐT này sẽ được tự động điền sẵn khi bạn đặt ca y tế.');
}

/* =========================================================
   5. HỒ SƠ SỨC KHỎE CHI TIẾT & CUỐN LỊCH TƯƠNG TÁC
========================================================= */
let profCalYear = new Date().getFullYear();
let profCalMonth = new Date().getMonth();
let selectedProfDate = (typeof ymd === 'function' ? ymd(0) : new Date().toISOString().slice(0, 10));
function safeDmy(s) {
  if (!s) return '';
  if (typeof dmy === 'function') return dmy(s);
  return String(s).split('-').reverse().join('/');
}
window.safeDmy = safeDmy;

function changeProfCalMonth(delta) {
  profCalMonth += delta;
  if (profCalMonth < 0) { profCalMonth = 11; profCalYear--; }
  else if (profCalMonth > 11) { profCalMonth = 0; profCalYear++; }
  const pad = n => String(n).padStart(2, '0');
  const monthPrefix = `${profCalYear}-${pad(profCalMonth + 1)}`;
  let found = null;
  const userAppts = typeof getUserAppointments === 'function' ? getUserAppointments() : (window.APPOINTMENTS_HISTORY || []);
  userAppts.forEach(a => {
    if (!found && a.dateStr && a.dateStr.startsWith(monthPrefix)) found = a.dateStr;
    if (!found && a.scheduleDays) {
      const sd = a.scheduleDays.find(s => s.date && s.date.startsWith(monthPrefix));
      if (sd) found = sd.date;
    }
  });
  selectedProfDate = found || `${profCalYear}-${pad(profCalMonth + 1)}-01`;
  renderProfilePage(true);
}

function gotoTodayProfCal() {
  const now = new Date();
  profCalYear = now.getFullYear();
  profCalMonth = now.getMonth();
  selectedProfDate = (typeof ymd === 'function' ? ymd(0) : now.toISOString().slice(0, 10));
  renderProfilePage(true);
}

function selectProfDate(dateStr) {
  selectedProfDate = dateStr;
  renderProfilePage(true);
}


function isCancelledStatus(s, code, id) {
  if (!s || s === 'CANCELLED' || s === 'cancelled' || s === 'DA_HUY' || s === 'da_huy') return true;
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
            <span style="background:#ecfdf5;color:#047857;border:1px solid #6ee7b7;font-weight:800;font-size:11.5px;padding:3px 10px;border-radius:20px;display:inline-flex;align-items:center;gap:4px;">
              <i class="fa-solid fa-circle-check" style="color:#10b981;"></i> ĐÃ KẾT THÚC
            </span>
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

  // Tự động nhảy sang ngày có ca vừa đặt nếu có (chỉ khởi tạo khi chưa có ngày được chọn bởi người dùng)
  if (!selectedProfDate) {
    const latestDate = (typeof localStorage !== 'undefined') ? localStorage.getItem('bbcare_latest_booked_date') : null;
    const targetDate = (latestDate && userAppts.some(x => x.dateStr === latestDate || (x.scheduleDays && x.scheduleDays.some(s => s.date === latestDate))))
      ? latestDate
      : ((userAppts.length > 0 && userAppts[0].dateStr) ? userAppts[0].dateStr : null);

    if (targetDate) {
      selectedProfDate = targetDate;
      const parts = targetDate.split('-');
      if (parts.length === 3) {
        profCalYear = parseInt(parts[0], 10);
        profCalMonth = parseInt(parts[1], 10) - 1;
      }
    }
  }

  const pad = n => String(n).padStart(2, '0');
  const safeDmy = s => (typeof dmy === 'function' ? dmy(s) : (s ? s.split('-').reverse().join('/') : ''));
  const safeYmd = off => (typeof ymd === 'function' ? ymd(off) : '2026-10-10');



  // Luôn đảm bảo ngày đang chọn selectedProfDate nằm đúng trong tháng profCalMonth đang xem
  if (selectedProfDate) {
    const selP = selectedProfDate.split('-');
    if (selP.length === 3) {
      const sY = parseInt(selP[0]);
      const sM = parseInt(selP[1]) - 1;
      if (sY !== profCalYear || sM !== profCalMonth) {
        // Nếu lệch tháng, chọn ngày đầu tiên có ca trong tháng này hoặc mùng 1
        const monthPrefix = `${profCalYear}-${pad(profCalMonth + 1)}`;
        let foundDateInMonth = null;
        userAppts.forEach(a => {
          if (!foundDateInMonth && a.dateStr && a.dateStr.startsWith(monthPrefix)) foundDateInMonth = a.dateStr;
          if (!foundDateInMonth && a.scheduleDays) {
            const sd = a.scheduleDays.find(s => s.date && s.date.startsWith(monthPrefix));
            if (sd) foundDateInMonth = sd.date;
          }
        });
        selectedProfDate = foundDateInMonth || `${profCalYear}-${pad(profCalMonth + 1)}-01`;
      }
    }
  }

  const dim = new Date(profCalYear, profCalMonth + 1, 0).getDate();
  const offset = (new Date(profCalYear, profCalMonth, 1).getDay() + 6) % 7; // T2 = 0

  let cancelledList = [];
  try {
    cancelledList = JSON.parse(localStorage.getItem('bbcare_cancelled_appt_codes') || '[]');
  } catch(_) {}
  // Bỏ chặn APP-101 và APP-102 vì đây là ca trực mẫu chính thức của Nguyễn Văn An
  cancelledList = cancelledList.filter(c => c !== 'app-101' && c !== 'app-102' && c !== '101' && c !== '102');

  const isCancelledStatus = (s, code, id) => {
    if (!s || s === 'CANCELLED' || s === 'cancelled' || s === 'DA_HUY' || s === 'da_huy') return true;
    const c = (code || '').replace(/#/g, '').trim().toLowerCase();
    const cNoPrefix = c.replace(/^bk-/, '');
    const i = String(id || '').toLowerCase();
    if (c && (cancelledList.includes(c) || cancelledList.includes(cNoPrefix))) return true;
    if (i && cancelledList.includes(i)) return true;
    return false;
  };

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
    
    // Tìm các ca có trong ngày này (BỎ QUA CA ĐÃ HỦY ĐỂ BIẾN MẤT KHỎI LỊCH)
    const apptsInDay = [];
    userAppts.forEach(appt => {
      if (isCancelledStatus(appt.status, appt.code, appt.id)) return;
      if (appt.scheduleDays && appt.scheduleDays.length) {
        appt.scheduleDays.forEach(sd => {
          if (isCancelledStatus(sd.status)) return;
          if (normDate(sd.date) === curDateStr) apptsInDay.push({ appt, day: sd });
        });
      } else if (normDate(appt.dateStr) === curDateStr) {
        apptsInDay.push({ appt, day: { status: appt.status, vitals: null } });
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
        // Quy tắc: Mới qua <= 1 ngày (hôm nay hoặc hôm qua) -> Vẫn hiện dấu xanh trên ô lịch
        // Quá từ ngày thứ 2 trở đi -> Tự động mất dấu xanh trên ô lịch để lịch gọn gàng
        if (diffDays <= 1) {
          cellColorClass = 'cal-has-done';
          pillBadge = '<span class="pcal-pill green">✓ Đã kết thúc</span>';
        } else {
          cellColorClass = 'cal-has-past';
          pillBadge = '<span class="pcal-dot-past" title="Ca trực đã kết thúc"></span>';
        }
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

  // 2. LỌC CHI TIẾT CÁC CA TRONG NGÀY ĐANG CHỌN (selectedProfDate - BỎ QUA CA ĐÃ HỦY)
  // Dùng isCancelledStatus cấp hàm
  const selectedDayAppts = [];
  const cleanSelectedDate = normDate(selectedProfDate);
  userAppts.forEach(appt => {
    if (isCancelledStatus(appt.status, appt.code, appt.id)) return;
    if (appt.scheduleDays && appt.scheduleDays.length) {
      appt.scheduleDays.forEach(sd => {
        if (isCancelledStatus(sd.status)) return;
        if (normDate(sd.date) === cleanSelectedDate) selectedDayAppts.push({ appt, day: sd });
      });
    } else if (normDate(appt.dateStr) === cleanSelectedDate) {
      selectedDayAppts.push({ appt, day: { status: appt.status, label: appt.time, vitals: appt.vitals || null, dayIndex: 1 } });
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
      const isCancelled = appt.status === 'CANCELLED' || appt.status === 'cancelled';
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
        statusBadge = '<span class="pcs-badge-status" style="background:#f1f5f9;color:#334155;border:1px solid #cbd5e1;font-weight:800;padding:3px 9px;border-radius:12px;"><i class="fa-solid fa-circle-check" style="color:#0284c7;"></i> ĐÃ XONG</span>';
      } else if (isPending) {
        statusBadge = '<span class="pcs-badge-status" style="background:#fef3c7;color:#b45309;border:1px solid #fde68a;font-weight:800;padding:3px 9px;border-radius:12px;"><i class="fa-solid fa-hourglass-half"></i> CHỜ TIẾP NHẬN</span>';
      } else if (apptDateStr === todayStr) {
        statusBadge = '<span class="pcs-badge-status" style="background:#ecfdf5;color:#047857;border:1px solid #6ee7b7;font-weight:800;padding:3px 9px;border-radius:12px;"><i class="fa-solid fa-spinner fa-spin" style="color:#10b981;"></i> ĐANG TRỰC</span>';
      } else {
        statusBadge = '<span class="pcs-badge-status booked" style="padding:3px 9px;border-radius:12px;"><i class="fa-regular fa-clock"></i> SẮP TRỰC</span>';
      }

            // Ca đã đặt lịch thành công thì luôn hiển thị Điều dưỡng phụ trách rõ ràng, KHÔNG để 'Chờ điều phối'
      let nurseName = day.nurseName || appt.nurseName;
      if (!nurseName || typeof nurseName !== 'string' || nurseName.includes('?') || nurseName.includes('H?ng') || nurseName.includes('Chờ') || nurseName.includes('Chá»') || nurseName.includes('phân công') || nurseName.includes('phÃ¢n') || nurseName.includes('auto') || nurseName.includes('none') || nurseName.includes('âš') || nurseName.includes('Ánh H')) {
        nurseName = 'ĐD. Nguyễn Thị Ánh Hồng';
      } else if (typeof fixVietnameseEncoding === 'function') {
        nurseName = fixVietnameseEncoding(nurseName);
      }
      let nurseTitle = day.nurseTitle || appt.nurseTitle;
      if (!nurseTitle || typeof nurseTitle !== 'string' || nurseTitle.includes('kết nối') || nurseTitle.includes('káº¿t') || nurseTitle.includes('auto') || nurseTitle.includes('none') || nurseTitle.includes('âš') || nurseTitle.includes('?')) {
        nurseTitle = (day.nurseTitle && !day.nurseTitle.includes('?')) ? day.nurseTitle : 'Cử nhân Điều dưỡng ĐH Y Dược Đà Nẵng';
      } else if (typeof fixVietnameseEncoding === 'function') {
        nurseTitle = fixVietnameseEncoding(nurseTitle);
      }
      let nursePhone = day.nursePhone || appt.nursePhone;
      if (!nursePhone || typeof nursePhone !== 'string' || nursePhone.includes('Hotline') || nursePhone.includes('1900') || nursePhone.includes('auto') || nursePhone.includes('none') || nursePhone.length < 8) {
        nursePhone = '0908 786 168';
      }
      const rawSlot = day.slot || appt.timeRange || appt.time || appt.timeSlot || appt.duration;
      const nurseTime = resolveExactShiftDisplay(rawSlot, appt, day);
      const sessionLabel = (day.dayIndex && appt.totalDays && appt.totalDays > 1) ? ` <span style="font-size:12px;background:#e0f2fe;color:#0369a1;padding:2px 8px;border-radius:12px;font-weight:800;margin-left:6px">Buổi ${day.dayIndex}/${appt.totalDays}</span>` : '';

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
            </div>
            <div data-testid="appt-status-${cleanCodeId}">${statusBadge}</div>
          </div>

          <!-- 2. MỤC Y TÁ GỌN GÀNG, BỎ CHỮ THỪA, BỎ KHUNG GIỜ LẶP LẠI -->
          <div class="pcs-nurse-highlight-box">
            <div class="nurse-highlight-avatar">
              <i class="fa-solid fa-user-nurse"></i>
            </div>
            <div class="nurse-highlight-details">
              <div class="nurse-highlight-badge"><i class="fa-solid fa-user-nurse"></i> Điều dưỡng phụ trách</div>
              <h3 class="nurse-highlight-name">${escapeHtml(typeof fixVietnameseEncoding === "function" ? fixVietnameseEncoding(nurseName) : nurseName)}</h3>
              <div class="nurse-highlight-sub">${escapeHtml(typeof fixVietnameseEncoding === "function" ? fixVietnameseEncoding(nurseTitle) : nurseTitle)}</div>
              <div class="nurse-highlight-contact">
                <span class="nurse-phone-badge-text"><i class="fa-solid fa-phone" style="font-size:11px;"></i> SĐT: <strong>${escapeHtml(nursePhone)}</strong></span>
              </div>
            </div>
          </div>

          <!-- 3. NÚT THAO TÁC GỌN GÀNG & ĐÁNH GIÁ CA TRỰC -->
          <div class="pcs-actions-row">
            ${isCancelled ? `
              <span style="font-size:12px;color:#dc2626;font-weight:700;display:inline-flex;align-items:center;gap:5px;">
                <i class="fa-solid fa-ban"></i> Đã hủy ca trực
              </span>
              <button type="button" class="btn-rate-shift" data-testid="btn-rate-shift-${cleanCodeId}" data-code="${appt.code || ''}" data-nurse="${escapeHtml(nurseName || '')}" onclick="openFeedbackModal(this.getAttribute('data-code'), this.getAttribute('data-nurse'))">
                <i class="fa-solid fa-star"></i> Đánh giá
              </button>
            ` : isShiftEnded ? `
              ${(appt.rating && appt.rating > 0) ? `
                <div class="pcs-rated-box" data-testid="appt-rated-box-${cleanCodeId}">
                  <div class="pcs-rated-info">
                    <div class="pcs-stars-group">
                      ${renderStarIcons(appt.rating)}
                    </div>
                    <span class="pcs-rating-score-badge" data-testid="appt-rating-score-${cleanCodeId}">${appt.rating}/5★</span>
                    <span class="pcs-rated-quote" data-testid="appt-review-text-${cleanCodeId}" title="${escapeHtml(appt.review || appt.reviewText || 'Rất hài lòng')}">
                      "${escapeHtml(appt.review || appt.reviewText || 'Rất hài lòng')}"
                    </span>
                  </div>
                  <button type="button" class="btn-review-edit" data-testid="btn-edit-review-${cleanCodeId}" onclick="openFeedbackModal('${appt.code || ''}', '${escapeHtml(nurseName || '')}')">
                    <i class="fa-solid fa-pen-to-square"></i> Đổi đánh giá
                  </button>
                </div>
              ` : `
                <div class="pcs-unrated-box">
                  <span class="pcs-ended-tag">
                    <i class="fa-solid fa-circle-check"></i> Ca trực đã hoàn thành
                  </span>
                  <button type="button" class="btn-rate-shift" data-testid="btn-rate-shift-${cleanCodeId}" data-code="${appt.code || ''}" data-nurse="${escapeHtml(nurseName || '')}" onclick="openFeedbackModal(this.getAttribute('data-code'), this.getAttribute('data-nurse'))">
                    <i class="fa-solid fa-star"></i> Đánh giá ca trực này
                  </button>
                </div>
              `}
            ` : `
              <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
                <span style="font-size:12px;color:#0284c7;font-weight:700;"><i class="fa-regular fa-calendar-check"></i> Ca trực sắp tới</span>
              </div>
              <button type="button" class="btn-action-appt btn-cancel-appt" data-testid="btn-open-cancel-${cleanCodeId}" style="padding:6px 14px;font-size:12px;font-weight:700;" onclick="openCancelAppointmentModal('${appt.code}')">
                <i class="fa-solid fa-ban"></i> Hủy ca
              </button>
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
            <button type="button" class="pcal-today-btn" style="display:none!important;" onclick="gotoTodayProfCal()"><i class="fa-solid fa-clock-rotate-left"></i> Hôm nay</button>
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
            <i class="fa-solid fa-hand-pointer" style="color:#0284c7"></i> Bấm vào bất kỳ ngày nào trên cuốn lịch để xem y tá nào làm gì!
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

function renderUserEquipmentList() {
  const grids = [$('userEquipmentListGrid'), $('storeEquipmentListGrid')].filter(Boolean);
  if (!grids.length || typeof USER_EQUIPMENT_ORDERS === 'undefined') return;

  const allCount = USER_EQUIPMENT_ORDERS.length;
  const activeRentCount = USER_EQUIPMENT_ORDERS.filter(x => x.type === 'RENT' && x.status === 'ACTIVE_RENT').length;
  const returnedCount = USER_EQUIPMENT_ORDERS.filter(x => x.type === 'RENT' && x.status === 'RETURNED').length;
  const tpcnCount = USER_EQUIPMENT_ORDERS.filter(x => x.itemType === 'tpcn').length;
  const buyCount = USER_EQUIPMENT_ORDERS.filter(x => x.type === 'BUY').length;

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
    list = list.filter(x => x.type === 'RENT' && x.status === 'ACTIVE_RENT');
  } else if (currentEquipFilter === 'returned') {
    list = list.filter(x => x.type === 'RENT' && x.status === 'RETURNED');
  } else if (currentEquipFilter === 'tpcn') {
    list = list.filter(x => x.itemType === 'tpcn');
  } else if (currentEquipFilter === 'purchased') {
    list = list.filter(x => x.type === 'BUY');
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
    if (item.type === 'RENT') {
      const isReturned = (item.status === 'RETURNED');
      const isWaitingStaff = (item.returnStatus === 'WAITING_STAFF');

      return `
        <div class="equip-card ${isReturned ? 'returned' : 'renting'}">
          <div class="equip-card-top">
            <img src="${item.img}" alt="${escapeHtml(item.title)}" class="equip-thumb-img" onerror="this.src='https://images.unsplash.com/photo-1584017911766-d451b3d0e843?auto=format&fit=crop&q=80&w=400'">
            <div class="equip-info-head">
              <span class="equip-order-code">${item.orderId} · THUÊ THIẾT BỊ</span>
              <h4 class="equip-card-title">${escapeHtml(item.title)}</h4>
              ${item.serialNumber ? `<div class="equip-serial-tag"><i class="fa-solid fa-barcode"></i> Mã máy: <strong>${item.serialNumber}</strong></div>` : ''}
            </div>
          </div>

          <div class="equip-meta-rows">
            <div class="equip-meta-row">
              <span>Thời gian thuê:</span>
              <strong>${item.startDate} – ${item.endDate} (${item.durationDays} ngày)</strong>
            </div>
            <div class="equip-meta-row">
              <span>Đơn giá thuê:</span>
              <strong>${fmt(item.dailyRate)} VNĐ / ngày</strong>
            </div>
            <div class="equip-meta-row">
              <span>Trạng thái:</span>
              <span class="equip-status-badge ${isReturned ? 'returned' : (isWaitingStaff ? 'waiting' : 'renting')}" style="${isWaitingStaff ? 'background:#fef3c7;color:#b45309;border:1px solid #fde68a;font-weight:800;' : ''}">
                ${isReturned ? '<i class="fa-solid fa-check"></i> ĐÃ HOÀN TRẢ & NHẬN CỌC' : (isWaitingStaff ? '<i class="fa-solid fa-triangle-exclamation"></i> YÊU CẦU THU HỒI SỚM' : '<i class="fa-solid fa-house-chimney-medical"></i> ĐANG THUÊ TẠI NHÀ')}
              </span>
            </div>
          </div>

          <!-- KHỐI QUẢN LÝ CỦA STAFF BBCARE (XÁC NHẬN ĐÃ TRẢ HÀNG CHƯA) -->
          <div class="equip-staff-control-box">
            <div class="equip-staff-title">
              <i class="fa-solid fa-user-doctor"></i> QUẢN LÝ BỞI STAFF BBCARE
            </div>
            <div class="equip-staff-name">
              Nhân viên phụ trách: <strong>${escapeHtml(item.assignedStaff || 'KTV BBCare')}</strong> (SĐT: ${item.staffPhone || '1900.1234'})
            </div>

            ${isReturned ? `
              <div style="font-size:12px;color:#166534;font-weight:700;line-height:1.4">
                <i class="fa-solid fa-circle-check" style="color:#16a34a"></i> ${escapeHtml(item.staffCheckNote || 'Đã kiểm tra kỹ thuật đạt chuẩn và thu hồi về kho.')}
                <div style="color:#64748b;font-size:11px;margin-top:2px">Thời gian trả: ${item.returnedDate || 'Đã xác nhận'}</div>
              </div>
            ` : `
              <div style="margin-bottom:8px;font-size:12px;color:#475569">
                ${isWaitingStaff ? '⚠️ Bạn đã báo thu hồi trước thời hạn hợp đồng. Staff sẽ liên hệ đến nghiệm thu và hoàn trả tiền cọc trong hôm nay.' : '📌 Thiết bị đang trong hạn thuê. Bấm nút Thu Hồi bên dưới nếu cần trả sớm trước hạn.'}
              </div>
              <button type="button" class="btn-staff-confirm-return" onclick="staffConfirmReturn('${item.orderId}')" title="Nhân viên Staff BBCare bấm xác nhận khi đã kiểm tra máy đạt chuẩn">
                <i class="fa-solid fa-clipboard-check"></i> Staff Xác Nhận Đã Nhận Lại Thiết Bị
              </button>
            `}
          </div>

          <!-- NÚT THAO TÁC CỦA KHÁCH HÀNG -->
          ${!isReturned ? `
            <div class="equip-client-actions">
              ${isWaitingStaff ? `
                <button type="button" class="btn-equip-req-return" style="background:#fef3c7;border-color:#fde68a;color:#b45309;font-weight:700;" disabled>
                  <i class="fa-solid fa-hourglass-half"></i> Đã Gửi Báo Thu Hồi Sớm
                </button>
              ` : `
                <button type="button" class="btn-equip-req-return" onclick="requestReturnEquipment('${item.orderId}')" title="Báo thu hồi thiết bị trước khi hết hạn hợp đồng">
                  <i class="fa-solid fa-rotate-left"></i> Yêu Cầu Thu Hồi Sớm
                </button>
              `}
              <button type="button" class="btn-equip-extend" onclick="extendRental('${item.orderId}')">
                <i class="fa-solid fa-calendar-plus"></i> Gia Hạn Thuê
              </button>
            </div>
          ` : ''}
        </div>
      `;
    } else {
      // ĐƠN HÀNG ĐÃ MUA (TPCN HOẶC VẬT TƯ/THUỐC)
      const isTpcn = (item.itemType === 'tpcn');
      return `
        <div class="equip-card purchased">
          <div class="equip-card-top">
            <img src="${item.img}" alt="${escapeHtml(item.title)}" class="equip-thumb-img" onerror="this.src='https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?auto=format&fit=crop&q=80&w=400'">
            <div class="equip-info-head">
              <span class="equip-order-code" style="background:${isTpcn ? '#dcfce7' : '#f1f5f9'};color:${isTpcn ? '#15803d' : '#334155'}">
                ${item.orderId} · ${isTpcn ? 'THỰC PHẨM CHỨC NĂNG' : 'THUỐC & DỤNG CỤ'}
              </span>
              <h4 class="equip-card-title">${escapeHtml(item.title)}</h4>
              <div class="equip-serial-tag"><i class="fa-solid fa-tag"></i> Phân loại: <strong>${escapeHtml(item.categoryName || 'Sản phẩm mua')}</strong></div>
            </div>
          </div>

          <div class="equip-meta-rows">
            <div class="equip-meta-row">
              <span>Ngày mua / Đặt hàng:</span>
              <strong>${item.orderDate || '01/10/2026'}</strong>
            </div>
            <div class="equip-meta-row">
              <span>Số lượng & Đơn giá:</span>
              <strong>${item.quantity || 1} x ${fmt(item.unitPrice || item.totalPrice)} VNĐ</strong>
            </div>
            <div class="equip-meta-row">
              <span>Tổng thanh toán:</span>
              <strong style="color:var(--danger-red)">${fmt(item.totalPrice)} VNĐ</strong>
            </div>
            <div class="equip-meta-row">
              <span>Tình trạng đơn:</span>
              <span class="equip-status-badge delivered">
                <i class="fa-solid fa-circle-check" style="color:#16a34a"></i> ĐÃ GIAO HÀNG TẬN NHÀ
              </span>
            </div>
          </div>

          ${item.usageNote ? `
            <div style="background:#f8fafc;border:1px dashed #cbd5e1;padding:8px 12px;border-radius:10px;font-size:12px;color:#475569;margin-bottom:12px">
              <i class="fa-solid fa-circle-info" style="color:#0284c7"></i> Hướng dẫn dùng: <strong>${escapeHtml(item.usageNote)}</strong>
            </div>
          ` : ''}

          <div class="equip-client-actions">
            <button type="button" class="btn-equip-req-return" onclick="buyAgain('${item.title}', ${item.unitPrice || item.totalPrice}, '${item.img}')" style="width:100%">
              <i class="fa-solid fa-cart-plus"></i> Đặt Mua Lại Sản Phẩm Này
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

function requestReturnEquipment(orderId) {
  const item = USER_EQUIPMENT_ORDERS.find(x => x.orderId === orderId);
  if (!item) return;

  item.returnStatus = 'WAITING_STAFF';
  item.earlyReturn = true;

  // Gửi API báo thu hồi sớm về SQL Server
  try {
    fetch('/api/orders/early-return', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        orderCode: orderId,
        reason: item.endDate ? `Khách yêu cầu trả sớm trước hạn (${item.endDate})` : 'Khách yêu cầu thu hồi sớm trước hạn'
      })
    }).then(r => r.json()).then(res => {
      console.log('>> Đã gửi yêu cầu thu hồi sớm lên SQL Server:', res);
      localStorage.setItem('bbcare_order_status_updated_event', String(Date.now()));
    }).catch(err => console.warn('Lỗi gửi API thu hồi sớm:', err));
  } catch(e) {}

  if (typeof saveStoredEquipmentOrders === 'function') saveStoredEquipmentOrders();
  renderUserEquipmentList();
  showToast(`Đã gửi yêu cầu thu hồi sớm [${item.title}]! Nhân viên điều phối BBCare sẽ liên hệ bạn để thu hồi & hoàn cọc.`);
}

function staffConfirmReturn(orderId) {
  const item = USER_EQUIPMENT_ORDERS.find(x => x.orderId === orderId);
  if (!item) return;

  const staffName = prompt('Nhập tên Staff BBCare xác nhận kiểm tra và nhận lại thiết bị:', 'ĐĐ. Trần Thị Mai (KTV Kho BBCare)');
  if (!staffName) return;

  const now = new Date();
  const returnTimeStr = `${String(now.getDate()).padStart(2,'0')}/${String(now.getMonth()+1).padStart(2,'0')}/${now.getFullYear()} ${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}`;

  item.status = 'RETURNED';
  item.statusText = 'Đã hoàn trả thiết bị';
  item.returnStatus = 'RETURNED';
  item.returnedDate = returnTimeStr;
  item.assignedStaff = staffName;
  item.staffCheckNote = `Đã kiểm tra kỹ thuật: Thiết bị nguyên vẹn, linh kiện hoạt động tốt, đã vệ sinh vô khuẩn và nhập kho bởi ${staffName}.`;

  renderUserEquipmentList();
  showToast(`Staff [${staffName}] đã xác nhận thu hồi thiết bị [${orderId}] thành công!`);
}

function extendRental(orderId) {
  const item = USER_EQUIPMENT_ORDERS.find(x => x.orderId === orderId);
  if (!item) return;

  const days = prompt(`Gia hạn thuê thêm cho [${item.title}]\nNhập số ngày muốn thuê thêm:`, '7');
  if (!days || isNaN(days) || Number(days) <= 0) return;

  item.durationDays += Number(days);
  item.totalPrice += item.dailyRate * Number(days);
  if (typeof saveStoredEquipmentOrders === 'function') saveStoredEquipmentOrders();
  renderUserEquipmentList();
  showToast(`Đã gia hạn thuê thêm ${days} ngày cho thiết bị [${item.title}]!`);
}

function buyAgain(title, price, img) {
  addToCart(title, price, img);
  navigateTo('cartPage');
}

function bookForSpecificDate(dateStr) {
  if (typeof B !== 'undefined') {
    B.dateStr = dateStr;
    B.step = 1;
    if (typeof renderStep === 'function') renderStep();
  }
  openBooking();
}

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

function openCancelAppointmentModal(code) {
  const appt = findApptByCode(code);
  if (!appt) {
    console.warn('Không tìm thấy ca hẹn:', code);
    alert('Không tìm thấy ca hẹn để hủy: ' + code);
    return;
  }

  currentCancellingApptCode = appt.code || code;
  const cCode = $('cancelModalCode'); if (cCode) cCode.innerText = currentCancellingApptCode;
  const cServ = $('cancelModalService'); if (cServ) cServ.innerText = appt.service || 'Chăm sóc y tế tại nhà';
  const cNurse = $('cancelModalNurse'); if (cNurse) cNurse.innerText = `${appt.nurseName || 'Điều dưỡng BBCare'} (${appt.nursePhone || 'Hotline'})`;
  const cTime = $('cancelModalTime'); if (cTime) cTime.innerText = `${safeDmy(appt.dateStr || selectedProfDate)} | ${appt.timeRange || appt.duration || 'Ca trực'}`;

  // Kiểm tra hình thức thanh toán & Tính 70% hoàn tiền
  const isPrepaid = (
    appt.paymentMethod === 'VIETQR' || 
    appt.paymentMethod === 'BANK_TRANSFER' || 
    appt.paymentStatus === 'PAID' || 
    (appt.paymentMethodName && appt.paymentMethodName.includes('trọn gói')) ||
    (appt.price && appt.price > 0 && appt.paymentMethod !== 'COD')
  );

  const policyCard = $('cancelRefundPolicyCard');
  const detailsCard = $('cancelRefundDetailsCard');
  const codCard = $('cancelCodNoticeCard');
  const paymentBadge = $('cancelModalPaymentBadge');
  const btnConfirm = $('btnConfirmCancelAppt');

  if (isPrepaid) {
    const rawTotal = Number(appt.price || appt.amount || 500000);
    const refundAmount = Math.round(rawTotal * 0.7);
    const feeAmount = rawTotal - refundAmount;

    if (policyCard) policyCard.style.display = 'block';
    if (detailsCard) detailsCard.style.display = 'block';
    if (codCard) codCard.style.display = 'none';

    const elTotal = $('cancelModalTotalPaid'); if (elTotal) elTotal.innerText = rawTotal.toLocaleString() + 'đ';
    const elFee = $('cancelModalFee'); if (elFee) elFee.innerText = '- ' + feeAmount.toLocaleString() + 'đ';
    const elRef = $('cancelModalRefundAmount'); if (elRef) elRef.innerText = refundAmount.toLocaleString() + 'đ';

    if (paymentBadge) {
      paymentBadge.className = 'bb-pill-badge paid';
      paymentBadge.innerHTML = '<i class="fa-solid fa-check"></i> Đã thanh toán (VietQR)';
    }

    if (btnConfirm) {
      btnConfirm.innerHTML = `<i class="fa-solid fa-trash-can"></i> Xác Nhận Hủy & Nhận Hoàn ${refundAmount.toLocaleString()}đ`;
    }
  } else {
    // COD: Không phát sinh tiền hoàn
    if (policyCard) policyCard.style.display = 'none';
    if (detailsCard) detailsCard.style.display = 'none';
    if (codCard) codCard.style.display = 'flex';

    if (paymentBadge) {
      paymentBadge.className = 'bb-pill-badge cod';
      paymentBadge.innerHTML = '<i class="fa-regular fa-money-bill-1"></i> Thanh toán sau ca (COD)';
    }

    if (btnConfirm) {
      btnConfirm.innerHTML = '<i class="fa-solid fa-trash-can"></i> Xác Nhận Hủy Ca (Miễn Phí)';
    }
  }

  // Khởi tạo lại trường nhập liệu nhận tiền
  const bankAccNum = $('cancelAccountNumber'); if (bankAccNum) bankAccNum.value = '';
  const bankAccHolder = $('cancelAccountHolder'); 
  if (bankAccHolder) {
    bankAccHolder.value = (appt.patientName || '').toUpperCase();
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

  const isPrepaid = (
    appt.paymentMethod === 'VIETQR' || 
    appt.paymentMethod === 'BANK_TRANSFER' || 
    appt.paymentStatus === 'PAID' || 
    (appt.paymentMethodName && appt.paymentMethodName.includes('trọn gói')) ||
    (appt.price && appt.price > 0 && appt.paymentMethod !== 'COD')
  );

  const rawTotal = Number(appt.price || appt.amount || 500000);
  const refundAmount = isPrepaid ? Math.round(rawTotal * 0.7) : 0;

  let refundBankName = null;
  let refundAccountNumber = null;
  let refundAccountHolder = null;
  let refundQrImage = null;

  if (isPrepaid) {
    if (activeCancelRefundTab === 'bank') {
      const bankSelect = $('cancelBankSelect');
      const numInput = $('cancelAccountNumber');
      const holderInput = $('cancelAccountHolder');

      const rawNum = numInput ? numInput.value.trim() : '';
      const rawHolder = holderInput ? holderInput.value.trim().toUpperCase() : '';

      if (rawNum && rawHolder) {
        refundBankName = bankSelect ? bankSelect.options[bankSelect.selectedIndex].text : 'MB Bank';
        refundAccountNumber = rawNum;
        refundAccountHolder = rawHolder;
      } else {
        refundBankName = 'Chờ khách cung cấp';
        refundAccountNumber = 'Liên hệ SĐT: ' + (appt.patientPhone || appt.phone || 'Khách hàng');
        refundAccountHolder = (appt.patientName || appt.patient || 'Khách hàng').toUpperCase();
      }
    } else {
      if (!currentCancelQrBase64) {
        alert('Vui lòng tải lên ảnh Mã VietQR cá nhân để BBCare quét và chuyển khoản hoàn tiền!');
        return;
      }
      refundQrImage = currentCancelQrBase64;
    }
  }

  const reasonSelect = $('cancelReasonSelect');
  const baseReason = reasonSelect ? (reasonSelect.options[reasonSelect.selectedIndex]?.text || reasonSelect.value) : 'Gia đình có kế hoạch thay đổi đột xuất';
  const detailNote = $('cancelReasonDetail') ? $('cancelReasonDetail').value.trim() : '';
  const finalReasonText = detailNote ? `${baseReason} (${detailNote})` : baseReason;

  appt.status = 'CANCELLED';
  appt.statusText = 'Đã hủy ca';
  appt.cancelReason = finalReasonText;
  if (isPrepaid) {
    appt.refundAmount = refundAmount;
    appt.refundBankName = refundBankName;
    appt.refundAccountNumber = refundAccountNumber;
    appt.refundAccountHolder = refundAccountHolder;
    appt.refundQrImage = refundQrImage;
    appt.refundStatus = 'PENDING';
  }

  // 1. BIẾN MẤT HOÀN TOÀN KHỎI APPOINTMENTS_HISTORY HIỂN THỊ TRÊN LỊCH
  const cleanTargetCode = currentCancellingApptCode.replace(/#/g, '').trim().toLowerCase();
  
  // Lưu vào danh sách mã ca đã hủy (Blacklist) để vĩnh viễn không bao giờ nạp lại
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
  APPOINTMENTS_HISTORY = APPOINTMENTS_HISTORY.filter(x => {
    const c = (x.code || '').replace(/#/g, '').trim().toLowerCase();
    const id = String(x.id || '').toLowerCase();
    return c !== cleanTargetCode && id !== cleanTargetCode && !cleanTargetCode.includes(c) && !c.includes(cleanTargetCode);
  });
  if (typeof window !== 'undefined') window.APPOINTMENTS_HISTORY = APPOINTMENTS_HISTORY;

  if (appt.scheduleDays && appt.scheduleDays.length) {
    appt.scheduleDays.forEach(d => {
      d.status = 'CANCELLED';
    });
  }

  // 2. BIẾN MẤT HOÀN TOÀN KHỎI localStorage bbcare_appointments_db CỦA KHÁCH HÀNG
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
  } catch(e) {}

  // 3. Xóa latest_booked_date nếu là ngày của ca bị hủy
  try {
    const latestDate = localStorage.getItem('bbcare_latest_booked_date');
    if (latestDate && (appt.dateStr === latestDate || (appt.scheduleDays && appt.scheduleDays.some(s => s.date === latestDate)))) {
      localStorage.removeItem('bbcare_latest_booked_date');
    }
  } catch(e) {}

  // 2. Gửi lệnh hủy kèm thông tin hoàn tiền 70% xuống CSDL SQL Server
  fetch('/api/appointments/cancel-by-code', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      code: currentCancellingApptCode,
      reason: finalReasonText,
      refundAmount: refundAmount,
      refundBankName: refundBankName,
      refundAccountNumber: refundAccountNumber,
      refundAccountHolder: refundAccountHolder,
      refundQrImage: refundQrImage
    })
  }).then(r => r.json()).then(res => {
    console.log('>> Đã hủy ca trên SQL Server:', res);
  }).catch(err => console.warn('Lỗi gọi API hủy ca:', err));

  // 3. Bắn event thông báo cập nhật ngay lập tức sang tab Staff & Nurse
  try {
    localStorage.setItem('bbcare_appointment_cancelled_event', JSON.stringify({
      code: currentCancellingApptCode,
      reason: finalReasonText,
      refundAmount: refundAmount,
      refundBankName: refundBankName,
      refundAccountNumber: refundAccountNumber,
      refundAccountHolder: refundAccountHolder,
      refundQrImage: refundQrImage,
      refundStatus: isPrepaid ? 'PENDING' : null,
      time: Date.now()
    }));
  } catch(e) {}

  closeModal('cancelApptModal');
  renderProfilePage();
  if (isPrepaid) {
    showToast(`Đã hủy ca [${currentCancellingApptCode}]. Hệ thống đã ghi nhận hoàn tiền 70% (${refundAmount.toLocaleString()}đ)!`);
  } else {
    showToast(`Đã hủy ca đặt [${currentCancellingApptCode}] thành công! Lịch điều dưỡng đã được cập nhật.`);
  }
}

function cancelAppointment(code) {
  openCancelAppointmentModal(code);
}

// =========================================================
// 2. TÍNH NĂNG CHỈNH SỬA CA ĐẶT QUA POPUP
// =========================================================
let currentEditingApptCode = null;

function openEditAppointmentModal(code) {
  const appt = findApptByCode(code);
  if (!appt) {
    console.warn('Không tìm thấy ca hẹn để chỉnh sửa:', code);
    alert('Không tìm thấy ca hẹn để chỉnh sửa: ' + code);
    return;
  }

  currentEditingApptCode = appt.code || code;
  const codeEl = $('editApptCode'); if (codeEl) codeEl.innerText = currentEditingApptCode;
  const servEl = $('editApptService'); if (servEl) servEl.innerText = appt.service || 'Chăm sóc y tế tại nhà';
  const nurseEl = $('editApptNurse'); if (nurseEl) nurseEl.innerText = `${appt.nurseName || 'ĐĐ. Nguyễn Thị Ánh Hồng'} (SĐT: ${appt.nursePhone || '0905 678 899'})`;
  
  // Điền ngày hẹn
  const dateEl = $('editApptDate');
  if (dateEl) {
    const todayStr = (window.ymd ? window.ymd(new Date()) : new Date().toISOString().split('T')[0]);
    dateEl.min = todayStr;
    const matchSelectedDay = (selectedProfDate && appt.scheduleDays && appt.scheduleDays.some(s => s.date === selectedProfDate));
    dateEl.value = matchSelectedDay ? selectedProfDate : (appt.dateStr || todayStr);
  }

  // Điền khung giờ
  const timeEl = $('editApptTimeRange');
  if (timeEl && appt.timeRange) {
    const optFound = Array.from(timeEl.options).some(o => o.value === appt.timeRange);
    if (optFound) timeEl.value = appt.timeRange;
  }

  // Điền địa chỉ & ghi chú
  const addrEl = $('editApptAddr');
  if (addrEl) addrEl.value = appt.addr || localStorage.getItem('bbcare_user_addr') || 'Lô 02-B2-05 Hoàng Trung Thông, Q. Liên Chiểu, TP. Đà Nẵng';

  const notesEl = $('editApptNotes');
  if (notesEl) notesEl.value = appt.notes || '';

  openModal('editAppointmentModal');
}

function handleEditAppointmentSubmit(e) {
  e.preventDefault();
  if (!currentEditingApptCode) return;

  const appt = findApptByCode(currentEditingApptCode);
  if (!appt) return;

  const dateVal = $('editApptDate')?.value || '';
  const timeVal = $('editApptTimeRange')?.value || '';
  const addrVal = $('editApptAddr')?.value.trim() || '';
  const notesVal = $('editApptNotes')?.value.trim() || '';

  const oldDate = selectedProfDate;

  const submitBtn = e.target.querySelector('button[type="submit"]');
  if (submitBtn) {
    submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Hệ thống đang kiểm tra & điều phối y tá...';
    submitBtn.disabled = true;
  }

  // Đồng bộ cập nhật xuống SQL Server
  fetch('/api/appointments/update-by-code', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      code: currentEditingApptCode,
      newDate: dateVal,
      newSlot: timeVal,
      address: addrVal,
      notes: notesVal
    })
  }).catch(err => console.warn('Lỗi gọi API cập nhật ca:', err));

  setTimeout(() => {
    appt.dateStr = dateVal;
    appt.timeRange = timeVal;
    appt.time = `${dateVal ? dateVal.split('-').reverse().join('/') : ''} (${timeVal})`;
    appt.addr = addrVal;
    appt.notes = notesVal;

    // Đồng bộ lại lịch trong scheduleDays (nếu có gói nhiều ngày)
    if (appt.scheduleDays && appt.scheduleDays.length) {
      const targetDay = appt.scheduleDays.find(sd => sd.date === oldDate) || appt.scheduleDays[0];
      if (targetDay) {
        targetDay.date = dateVal;
        targetDay.label = `Ngày ${targetDay.dayIndex} - ${dateVal.split('-').reverse().slice(0, 2).join('/')} (${timeVal})`;
        targetDay.slot = timeVal;
      }
    }

    try {
      if (typeof saveStoredAppointments === 'function') saveStoredAppointments();
    } catch(e) {}

    // Tự động chuyển cuốn lịch sang ngày mới vừa chỉnh sửa
    if (dateVal) {
      selectedProfDate = dateVal;
      const parts = dateVal.split('-').map(Number);
      if (parts.length >= 2) {
        profCalYear = parts[0];
        profCalMonth = parts[1] - 1;
      }
    }

    if (submitBtn) {
      submitBtn.innerHTML = '<i class="fa-solid fa-check"></i> Lưu & Cập Nhật Lịch Hẹn';
      submitBtn.disabled = false;
    }

    closeModal('editAppointmentModal');
    renderProfilePage();
    showToast(`Đã điều chỉnh lịch ca [${currentEditingApptCode}] sang ngày ${safeDmy(dateVal)} thành công!`);
  }, 400);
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
function toggleBBAIChat(){
  const box = $('bbaiChatBox');
  if(!box) return;
  box.classList.toggle('open');
  if(box.classList.contains('open')){
    const input = $('bbaiInputText');
    if(input) setTimeout(() => input.focus(), 200);
  }
}

function sendBBAIMessage(userText = null){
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

  // Xử lý phản hồi AI sau 600ms
  setTimeout(() => {
    typingEl.remove();
    let reply = '';
    const lower = text.toLowerCase();

    if(lower.includes('y tá') || lower.includes('đặt ca') || lower.includes('điều dưỡng') || lower.includes('chăm sóc')){
      reply = `Dạ, BBCare cung cấp dịch vụ Điều dưỡng & Y tá chăm sóc tại nhà (thay băng, tiêm truyền, cho ăn ống Sonde, vật lý trị liệu, trực đêm 24/24).<br><br>👉 Bạn có thể <a href="javascript:void(0)" onclick="openBooking();toggleBBAIChat();" style="color:#0284c7;font-weight:800;text-decoration:underline">BẤM VÀO ĐÂY ĐỂ ĐẶT CA Y TÁ</a> ngay ạ!`;
    } else if(lower.includes('cấp cứu') || lower.includes('xe cứu thương') || lower.includes('khẩn cấp')){
      reply = `🚨 <strong>TRƯỜNG HỢP CẤP CỨU KHẨN CẤP:</strong><br>Xe cứu thương BBCare túc trực 24/7 tại Đà Nẵng, có mặt sau 10-15 phút có đầy đủ oxy và máy thở.<br><br>📞 Gọi ngay Hotline: <a href="tel:0908786168" style="color:#ef4444;font-size:16px;font-weight:900">0908.786.168</a> hoặc <a href="javascript:void(0)" onclick="openEmergencyModal();toggleBBAIChat();" style="color:#0284c7;font-weight:800">Đặt xe cấp cứu tại đây</a>!`;
    } else if(lower.includes('oxy') || lower.includes('bình oxy') || lower.includes('máy thở')){
      reply = `💨 <strong>Dịch vụ Oxy Y Tế Tận Nhà:</strong><br>• Bình Oxy 10L: 200.000đ/ngày (kèm đồng hồ & dây thở)<br>• Bình Oxy 40L: 450.000đ/ngày<br>• Máy tạo oxy y tế 5L: 350.000đ/ngày<br>• Bình oxy mini cầm tay: 160.000đ.<br>👉 Xem tại <a href="javascript:void(0)" onclick="navigateTo('storePage');filterStore('oxy');toggleBBAIChat();" style="color:#0284c7;font-weight:800">Mục Thuê Bình Oxy Cửa Hàng</a>.`;
    } else if(lower.includes('giá') || lower.includes('chi phí') || lower.includes('bao nhiêu tiền')){
      reply = `💰 <strong>Bảng giá tham khảo:</strong><br>• Ca trực 2 giờ: từ 160.000đ - 220.000đ<br>• Ca trực ngày (8h): 380.000đ<br>• Ca trực 24/24: 850.000đ/ngày<br>• Đặt theo tuần giảm 8%, theo tháng giảm 15%!`;
    } else if(lower.includes('mua') || lower.includes('thuốc') || lower.includes('huyết áp') || lower.includes('thiết bị')){
      reply = `🩺 Cửa hàng y tế BBCare có sẵn: Máy đo huyết áp Omron, que đo đường huyết, máy xông khí dung, băng y tế Urgo, bao cao su & gel bôi trơn y tế.<br><br>👉 <a href="javascript:void(0)" onclick="navigateTo('storePage');toggleBBAIChat();" style="color:#0284c7;font-weight:800">Bấm để mở Cửa Hàng Y Tế</a> nhé!`;
    } else {
      reply = `Dạ chào bạn! BBAI là trợ lý trí tuệ nhân tạo của BBCare. Tôi có thể hỗ trợ bạn:<br>1. 🩺 <a href="javascript:void(0)" onclick="openBooking();toggleBBAIChat();" style="color:#0284c7;font-weight:800">Đặt ca y tá chăm sóc tại nhà</a><br>2. 🚑 <a href="javascript:void(0)" onclick="openEmergencyModal();toggleBBAIChat();" style="color:#0284c7;font-weight:800">Gọi xe cấp cứu khẩn cấp 24/7</a><br>3. 💨 <a href="javascript:void(0)" onclick="navigateTo('storePage');filterStore('oxy');toggleBBAIChat();" style="color:#0284c7;font-weight:800">Thuê bình oxy tận nhà</a><br>4. 💊 <a href="javascript:void(0)" onclick="navigateTo('storePage');toggleBBAIChat();" style="color:#0284c7;font-weight:800">Mua TPCN & Thiết bị y tế</a>.<br>Bạn cần BBAI hỗ trợ cụ thể thông tin nào ạ?`;
    }

    const botMsgEl = document.createElement('div');
    botMsgEl.className = 'bbai-msg bot';
    botMsgEl.innerHTML = `<div class="bbai-bubble">${reply}</div>`;
    msgContainer.appendChild(botMsgEl);
    msgContainer.scrollTop = msgContainer.scrollHeight;
  }, 500);
}

function sendBBAIQuickPrompt(promptText){
  sendBBAIMessage(promptText);
}

/* KHỞI TẠO */
document.addEventListener('DOMContentLoaded',function(){
  if (typeof loadStoredAppointments === 'function') loadStoredAppointments();
  loadStoredEquipmentOrders();
  window.addEventListener('storage', function(e) {
    if (e.key === 'bbcare_equipment_orders') {
      loadStoredEquipmentOrders();
      if (typeof renderUserEquipmentList === 'function') renderUserEquipmentList();
    }
  });
  renderProducts(); updateSummary(); initBooking(); renderProfilePage();
  if(localStorage.getItem('bbcare_logged_in') === 'true' || localStorage.getItem('bbcare_user_name')){
    const rawRole = (localStorage.getItem('bbcare_role') || '').toLowerCase();
    let rawSavedName = (localStorage.getItem('bbcare_user_name') || '').trim();
    const rawEmail = (localStorage.getItem('bbcare_user_email') || '').toLowerCase();

    // Tự động sửa lỗi hiển thị ký tự '?' nếu từ phiên bản cũ
    if (rawSavedName.includes('?')) {
      if (rawSavedName.toLowerCase().includes('nguy') && rawSavedName.toLowerCase().includes('an')) rawSavedName = 'Nguyễn Văn An';
      else if (rawSavedName.toLowerCase().includes('dinh') || rawSavedName.toLowerCase().includes('bao')) rawSavedName = 'Đinh Gia Bảo';
      else rawSavedName = rawSavedName.replace(/\?/g, '');
      localStorage.setItem('bbcare_user_name', rawSavedName);
    }

    const hasNurseTitle = rawSavedName.startsWith('ĐD.') || rawSavedName.startsWith('DD.') || rawSavedName.startsWith('BS.') 
                       || rawSavedName.toLowerCase().startsWith('đd.') || rawSavedName.toLowerCase().startsWith('dd.')
                       || rawSavedName.toLowerCase().includes('điều dưỡng') || rawSavedName.includes('Ánh Hồng');
    const isStaffOrNurse = rawRole === 'nurse' || rawRole === 'staff' || rawRole === 'admin' 
                        || hasNurseTitle
                        || rawEmail.includes('@bbcare.vn');

    const savedName = (!isStaffOrNurse && rawSavedName) ? rawSavedName : (localStorage.getItem('bbcare_client_name') || 'Nguyễn Văn An');
    const savedPhone = (!isStaffOrNurse && localStorage.getItem('bbcare_user_phone')) ? localStorage.getItem('bbcare_user_phone') : '0908 786 168';
    const savedAddr = localStorage.getItem('bbcare_user_addr') || 'Lô 02-B2-05 Hoàng Trung Thông, Q. Liên Chiểu, Đà Nẵng';

    isLoggedIn = !isStaffOrNurse && (localStorage.getItem('bbcare_logged_in') === 'true');

    if (isLoggedIn) {
      if (!currentUser) currentUser = {};
      currentUser.name = savedName;
      currentUser.phone = savedPhone;

      const accLbl = $('accountLabel'); if(accLbl) accLbl.innerText = savedName;
      const avatarChar = $('accAvatarChar'); if(avatarChar) avatarChar.innerText = savedName.charAt(0).toUpperCase();
      const accDisplayName = $('accDisplayName'); if(accDisplayName) accDisplayName.innerText = savedName.toUpperCase();
      const accDisplayPhone = $('accDisplayPhone'); if(accDisplayPhone) accDisplayPhone.innerText = 'S\u0110T: ' + savedPhone;

      const inputName = $('accInputName'); if(inputName) inputName.value = savedName;
      const inputPhone = $('accInputPhone'); if(inputPhone) inputPhone.value = savedPhone;
      const inputEmail = $('accInputEmail'); if(inputEmail) inputEmail.value = localStorage.getItem('bbcare_user_email') || 'khachhang@gmail.com';
      const inputAddr = $('accInputAddr'); if(inputAddr) inputAddr.value = savedAddr;
    } else {
      currentUser = null;
      const accLbl = $('accountLabel'); if(accLbl) accLbl.innerText = 'T\u00c0I KHO\u1ea2N';
      if (typeof cart !== 'undefined' && Array.isArray(cart)) {
        cart.length = 0;
        if (typeof updateSummary === 'function') updateSummary();
      }
    }
  } else {
    isLoggedIn = false;
    currentUser = null;
    const accLbl = $('accountLabel'); if(accLbl) accLbl.innerText = 'T\u00c0I KHO\u1ea2N';
    if (typeof cart !== 'undefined' && Array.isArray(cart)) {
      cart.length = 0;
      if (typeof updateSummary === 'function') updateSummary();
    }
  }
  const urlParams = new URLSearchParams(window.location.search);
  if(urlParams.get('account') === 'true'){
    navigateTo('accountPage');
  }

  // Lắng nghe cập nhật thời gian thực từ Điều Dưỡng (Nurse) và Nhân Viên (Staff)
  window.addEventListener('storage', function(e) {
    if (e.key === 'bbcare_appointments_db') {
      if (typeof loadStoredAppointments === 'function') loadStoredAppointments();
      if (typeof renderProfilePage === 'function') renderProfilePage();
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

  const db = (typeof NEWS_DATABASE !== 'undefined') ? NEWS_DATABASE : [];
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
  const db = (typeof NEWS_DATABASE !== 'undefined') ? NEWS_DATABASE : [];
  const item = db.find(x => x.id === id);
  if (!item) return;

  const modal = $('newsDetailModal');
  if (!modal) return;

  const catEl = $('newsModalCat'); if (catEl) catEl.innerText = item.category;
  const titleEl = $('newsModalTitle'); if (titleEl) titleEl.innerText = item.title;
  const authorEl = $('newsModalAuthor'); if (authorEl) authorEl.innerText = `${item.author} (${item.authorRole || 'BBCare'})`;
  const dateEl = $('newsModalDate'); if (dateEl) dateEl.innerText = item.date;
  const timeEl = $('newsModalReadTime'); if (timeEl) timeEl.innerText = item.readTime;
  const imgEl = $('newsModalImg'); if (imgEl) imgEl.src = item.img;
  const contentEl = $('newsModalContent'); if (contentEl) contentEl.innerHTML = item.content;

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
  window.staffConfirmReturn = staffConfirmReturn;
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
}
