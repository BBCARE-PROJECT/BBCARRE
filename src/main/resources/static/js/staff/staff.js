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
                    if (!cleanNote) cleanNote = 'Thiết bị y tế BBCare';

                    let cleanCode = String(o.orderCode || ('ORD-' + o.id)).trim();
                    cleanCode = cleanCode.replace(/^[#\s]+/, '');

                    return {
                        orderId: cleanCode,
                        rawId: o.id,
                        type: o.orderType || 'RENT',
                        typeLabel: isRent ? 'Thuê thiết bị' : 'Mua mới',
                        customerName: cleanCustName,
                        phone: o.customerPhone || (o.user ? o.user.phone : '0908 786 168'),
                        address: cleanAddr,
                        title: cleanNote,
                        quantity: 1,
                        totalPrice: o.totalAmount || 0,
                        deposit: o.depositAmount ? (Number(o.depositAmount).toLocaleString('vi-VN') + 'đ') : '0đ',
                        status: statusStr,
                        startDate: o.startDate || '14/10/2026',
                        endDate: endDateStr,
                        rentDays: o.rentDays || 7,
                        earlyReturn: (o.earlyReturn === true || o.status === 'WAITING_RETURN'),
                        returnReason: o.returnReason || '',
                        returnStatus: (o.earlyReturn === true || o.status === 'WAITING_RETURN') ? 'WAITING_STAFF' : (o.status === 'COMPLETED' ? 'RETURNED' : 'NOT_RETURNED'),
                        expiryDate: isRent ? ('Hạn: ' + endDateStr) : 'Mua đứt vĩnh viễn'
                    };
                });
                saveStoredEquipmentOrders(mapped);
                renderStaffEquipmentOrdersTable(mapped);
                renderStaffEquipmentReturnTable();
                return;
            }
        }
        renderStaffEquipmentOrdersTable();
        renderStaffEquipmentReturnTable();
    } catch(err) {
        console.warn('Lỗi kết nối API đơn hàng /api/orders, hiển thị cache fallback:', err);
        renderStaffEquipmentOrdersTable();
        renderStaffEquipmentReturnTable();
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
        const raw = localStorage.getItem('bbcare_inventory_db_v3');
        if (raw) {
            const list = JSON.parse(raw);
            if (Array.isArray(list) && list.length >= 10) {
                return list;
            }
        }
    } catch(e) {}
    return DEFAULT_STAFF_INVENTORY;
}

function saveStoredInventory(list) {
    try {
        localStorage.setItem('bbcare_inventory_db_v3', JSON.stringify(list));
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

    if (actionType === 'buy') {
        if (rentBox) rentBox.style.display = 'none';
        if (depositBox) depositBox.style.display = 'none';
        if (buyBox) buyBox.style.display = 'block';
    } else if (actionType === 'rent') {
        if (rentBox) rentBox.style.display = 'block';
        if (depositBox) depositBox.style.display = 'block';
        if (buyBox) buyBox.style.display = 'none';
    } else { // dual
        if (rentBox) rentBox.style.display = 'block';
        if (depositBox) depositBox.style.display = 'block';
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
        description: desc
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
    }
];

function getStoredEquipmentOrders() {
    try {
        const raw = localStorage.getItem('bbcare_equipment_orders_v4') || localStorage.getItem('bbcare_equipment_orders_v3');
        if (raw) {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed) && parsed.length > 0) {
                return parsed;
            }
        }
    } catch(e) {}
    return DEFAULT_STAFF_ORDERS;
}

function saveStoredEquipmentOrders(list) {
    try {
        const toSave = Array.isArray(list) ? list : [];
        localStorage.setItem('bbcare_equipment_orders_v4', JSON.stringify(toSave));
        localStorage.setItem('bbcare_equipment_orders_v3', JSON.stringify(toSave));
    } catch(e) {}
}

// Bộ lọc và tìm kiếm đơn hàng thiết bị
let staffEquipmentFilterStatus = 'all';
let staffEquipmentSearchTerm = '';
let staffReturnSearchTerm = '';

function filterStaffEquipmentTab(status, btn) {
    staffEquipmentFilterStatus = status;
    document.querySelectorAll('.staff-pill-btn').forEach(b => b.classList.remove('active'));
    if (btn) btn.classList.add('active');
    renderStaffEquipmentOrdersTable();
}
window.filterStaffEquipmentTab = filterStaffEquipmentTab;

function handleStaffEquipmentSearch(val) {
    staffEquipmentSearchTerm = (val || '').toLowerCase().trim();
    renderStaffEquipmentOrdersTable();
}
window.handleStaffEquipmentSearch = handleStaffEquipmentSearch;

function handleStaffReturnSearch(val) {
    staffReturnSearchTerm = (val || '').toLowerCase().trim();
    renderStaffEquipmentReturnTable();
}
window.handleStaffReturnSearch = handleStaffReturnSearch;

function escapeSingleQuote(str) {
    return String(str || '').replace(/'/g, "\\'");
}

function renderStaffEquipmentOrdersTable(customList) {
    const tbody = document.getElementById('staffEquipmentOrdersTableBody');
    if (!tbody) return;

    let list = (customList && Array.isArray(customList)) ? customList : getStoredEquipmentOrders();

    // Áp dụng bộ lọc trạng thái (nếu có)
    if (staffEquipmentFilterStatus !== 'all') {
        list = list.filter(order => {
            const st = (order.status || '').toUpperCase();
            if (staffEquipmentFilterStatus === 'PENDING') {
                return st === 'PENDING' || st === 'PENDING_APPROVAL';
            }
            if (staffEquipmentFilterStatus === 'DELIVERING') {
                return st === 'DELIVERING';
            }
            if (staffEquipmentFilterStatus === 'ACTIVE_RENT') {
                return st === 'ACTIVE_RENT' || st === 'ACTIVE_RENTING';
            }
            if (staffEquipmentFilterStatus === 'WAITING_RETURN') {
                return st === 'WAITING_RETURN' || order.earlyReturn === true;
            }
            if (staffEquipmentFilterStatus === 'RETURNED') {
                return st === 'RETURNED' || st === 'COMPLETED' || st === 'DELIVERED';
            }
            return st === staffEquipmentFilterStatus;
        });
    }

    // Áp dụng tìm kiếm từ khóa
    if (staffEquipmentSearchTerm) {
        list = list.filter(order => {
            const text = `${order.orderId} ${order.customerName} ${order.phone} ${order.title} ${order.address}`.toLowerCase();
            return text.includes(staffEquipmentSearchTerm);
        });
    }

    if (list.length === 0) {
        tbody.innerHTML = '<tr><td colspan="9" style="text-align:center;padding:28px;color:#64748b;font-weight:600;"><i class="fa-solid fa-inbox" style="font-size:24px;display:block;margin-bottom:6px;color:#94a3b8;"></i>Không có đơn hàng thiết bị nào phù hợp tiêu chí lọc.</td></tr>';
        return;
    }

    tbody.innerHTML = list.map(order => {
        const isRent = (order.type === 'RENT');
        const custName = order.customerName || order.name || 'Khách hàng';
        const phone = order.phone || '';
        const addr = order.address || order.addr || 'Đà Nẵng';
        const typeText = order.typeLabel || (isRent ? 'Thuê thiết bị' : 'Mua mới');
        const qty = order.quantity || 1;
        const total = typeof order.totalPrice === 'number' 
            ? order.totalPrice.toLocaleString('vi-VN') + 'đ' 
            : (order.totalPrice || '1.400.000đ');
        const depositVal = order.deposit || (isRent ? '2.000.000đ' : '0đ');
        const expiry = (isRent && order.endDate)
            ? `<div style="font-weight:700;color:#0f172a;"><i class="fa-regular fa-calendar-check" style="color:#0284c7;"></i> Hạn: ${order.endDate}</div><small style="color:#64748b;font-weight:600;">(Gói thuê ${order.rentDays || 7} ngày)</small>`
            : (isRent ? '<div style="font-weight:700;color:#0f172a;">Theo hợp đồng</div>' : '<span style="color:#64748b;font-size:12.5px;">Mua đứt vĩnh viễn</span>');

        let statusBadge = '';
        let actionBtn = '';
        const rawStatus = (order.status || '').toUpperCase();

        if (rawStatus === 'PENDING_APPROVAL' || rawStatus === 'PENDING') {
            statusBadge = '<span class="badge-status badge-pending" style="display:inline-flex;align-items:center;gap:4px;"><i class="fa-solid fa-clock"></i> Chờ duyệt xuất kho</span>';
            actionBtn = `<button type="button" class="btn-action-sm btn-primary-sm" onclick="approveEquipmentOrder('${order.orderId}')" style="white-space:nowrap;padding:5px 12px;font-weight:700;"><i class="fa-solid fa-box-open"></i> Duyệt & Xuất kho</button>`;
        } else if (rawStatus === 'DELIVERING') {
            statusBadge = '<span class="badge-status badge-ongoing" style="background:#e0f2fe;color:#0369a1;display:inline-flex;align-items:center;gap:4px;"><i class="fa-solid fa-truck-fast"></i> Đang giao hàng</span>';
            actionBtn = `<button type="button" class="btn-action-sm btn-outline-sm" onclick="confirmDeliveredEquipment('${order.orderId}')" style="white-space:nowrap;padding:5px 12px;font-weight:700;"><i class="fa-solid fa-truck-ramp-box"></i> Xác nhận đã giao</button>`;
        } else if (rawStatus === 'WAITING_RETURN' || order.earlyReturn === true) {
            statusBadge = '<span class="badge-status" style="background:#fef3c7;color:#b45309;font-weight:800;display:inline-flex;align-items:center;gap:4px;"><i class="fa-solid fa-triangle-exclamation"></i> Khách báo thu hồi</span>';
            actionBtn = `<button type="button" class="btn-action-sm btn-outline-sm" onclick="switchTab('tab-equipment-return'); if(typeof renderStaffEquipmentReturnTable==='function') renderStaffEquipmentReturnTable();" style="white-space:nowrap;padding:5px 12px;font-weight:700;color:#ea580c;border-color:#ea580c;background:#fff;" title="Chuyển sang trang Quản lý Thu hồi & Hoàn cọc"><i class="fa-solid fa-arrow-right"></i> Sang Tab Hoàn cọc</button>`;
        } else if (rawStatus === 'ACTIVE_RENT' || rawStatus === 'ACTIVE_RENTING') {
            statusBadge = '<span class="badge-status badge-confirmed" style="display:inline-flex;align-items:center;gap:4px;"><i class="fa-solid fa-heart-pulse"></i> Đang thuê</span>';
            actionBtn = '<span style="font-size:12.5px;color:#0284c7;font-weight:700;display:inline-flex;align-items:center;gap:4px;"><i class="fa-solid fa-circle-check"></i> Đang cho thuê</span>';
        } else if (rawStatus === 'RETURNED' || rawStatus === 'COMPLETED') {
            statusBadge = '<span class="badge-status badge-completed" style="display:inline-flex;align-items:center;gap:4px;"><i class="fa-solid fa-circle-check"></i> Đã hoàn tất</span>';
            actionBtn = '<span style="font-size:12.5px;color:#16a34a;font-weight:700;display:inline-flex;align-items:center;gap:4px;"><i class="fa-solid fa-check-double"></i> Đã hoàn cọc</span>';
        } else {
            statusBadge = '<span class="badge-status badge-completed" style="display:inline-flex;align-items:center;gap:4px;"><i class="fa-solid fa-circle-check"></i> Đã hoàn tất</span>';
            actionBtn = '<span style="font-size:12.5px;color:#16a34a;font-weight:700;"><i class="fa-solid fa-check-double"></i> Đã giao xong</span>';
        }

        return `
            <tr id="rental-row-${order.orderId}">
                <td><strong style="color:#0284c7; white-space:nowrap; letter-spacing: 0.3px;">#${String(order.orderId || '').replace(/^[#\s]+/, '')}</strong></td>
                <td>
                    <strong style="color:#0f172a;">${custName}</strong>
                    <div style="font-size: 12px; color: var(--text-muted); white-space:nowrap; margin-top: 2px;"><i class="fa-solid fa-phone"></i> ${phone}</div>
                </td>
                <td>
                    <strong style="color:#0f172a; line-height: 1.35; display:block;">${String(order.title || 'Thiết bị y tế BBCare').replace(/\[.*?\]/gs, '').trim()}</strong>
                    <div style="font-size: 11.5px; color: #16a34a; font-weight: 700;"><i class="fa-solid fa-check"></i> SL: ${qty}</div>
                </td>
                <td>
                    <span class="badge-status ${isRent ? 'badge-confirmed' : 'badge-completed'}">
                        <i class="fa-solid ${isRent ? 'fa-clock-rotate-left' : 'fa-bag-shopping'}"></i> ${typeText}
                    </span>
                </td>
                <td>
                    <strong style="color: #10b981;">${total}</strong>
                    ${depositVal && depositVal !== '0đ' && depositVal !== '0' ? `<div style="font-size: 11.5px; color: #0284c7; font-weight:700;">Cọc: ${depositVal}</div>` : ''}
                </td>
                <td>
                    <div style="font-size: 12.5px; color: #334155; line-height: 1.4;">${addr}</div>
                </td>
                <td>${expiry}</td>
                <td style="text-align: center;">${statusBadge}</td>
                <td style="text-align: right; padding-right: 14px;">${actionBtn}</td>
            </tr>
        `;
    }).join('');
}

function findEquipmentOrder(orderId, list) {
    if (!orderId || !Array.isArray(list)) return null;
    const cleanId = String(orderId).replace('#', '').replace('ORD-', '').replace('HD-RENT-', '').trim().toLowerCase();
    return list.find(x => {
        const xId = String(x.orderId || '').replace('#', '').replace('ORD-', '').replace('HD-RENT-', '').trim().toLowerCase();
        const xCode = String(x.orderCode || '').replace('#', '').replace('ORD-', '').replace('HD-RENT-', '').trim().toLowerCase();
        const rawId = String(x.rawId || x.dbId || '').trim().toLowerCase();
        return xId === cleanId || xCode === cleanId || rawId === cleanId || String(x.orderId || '') === String(orderId);
    });
}

async function approveEquipmentOrder(orderId) {
    const list = getStoredEquipmentOrders();
    const order = findEquipmentOrder(orderId, list);
    if (!order) {
        console.warn('Không tìm thấy đơn hàng để duyệt:', orderId);
        return;
    }

    order.status = 'DELIVERING';
    order.statusText = 'Đang giao hàng tận nhà';
    saveStoredEquipmentOrders(list);

    renderStaffEquipmentOrdersTable(list);

    const targetId = order.rawId || order.dbId || order.orderId;
    try {
        await fetch('/api/orders/' + encodeURIComponent(targetId) + '/status', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status: 'DELIVERING' })
        });
        console.log('✓ Đã cập nhật trạng thái đơn hàng sang DELIVERING trên SQL Server');
    } catch(err) {
        console.warn('Lỗi gọi API cập nhật trạng thái đơn hàng:', err);
    }

    if (typeof showToast === 'function') {
        showToast(`✓ Đã duyệt đơn #${order.orderId} và xuất kho thành công! Tài xế đang giao đến cho ${order.customerName || 'khách hàng'}.`, 'success');
    }

    setTimeout(() => {
        if (typeof syncStaffEquipmentOrdersFromBackend === 'function') syncStaffEquipmentOrdersFromBackend();
    }, 600);
}
window.approveEquipmentOrder = approveEquipmentOrder;

async function confirmDeliveredEquipment(orderId) {
    const list = getStoredEquipmentOrders();
    const order = findEquipmentOrder(orderId, list);
    if (!order) return;

    const newStatus = (order.type === 'RENT') ? 'ACTIVE_RENT' : 'DELIVERED';
    const newDbStatus = (order.type === 'RENT') ? 'ACTIVE_RENTING' : 'COMPLETED';
    order.status = newStatus;
    order.statusText = (order.type === 'RENT') ? 'Đang thuê sử dụng' : 'Đã giao hàng hoàn tất';
    saveStoredEquipmentOrders(list);

    renderStaffEquipmentOrdersTable(list);
    renderStaffEquipmentReturnTable();
    loadStaffComplaints();

    const targetId = order.rawId || order.dbId || order.orderId;
    try {
        await fetch('/api/orders/' + encodeURIComponent(targetId) + '/status', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status: newDbStatus })
        });
        console.log('✓ Đã cập nhật trạng thái đơn hàng sang', newDbStatus, 'trên SQL Server');
    } catch(err) {
        console.warn('Lỗi gọi API cập nhật trạng thái đơn hàng:', err);
    }

    if (typeof showToast === 'function') {
        showToast(`✓ Xác nhận khách hàng ${order.customerName || 'Nguyễn Văn An'} đã nhận thiết bị #${order.orderId}!`, 'success');
    }

    setTimeout(() => {
        if (typeof syncStaffEquipmentOrdersFromBackend === 'function') syncStaffEquipmentOrdersFromBackend();
    }, 600);
}
window.confirmDeliveredEquipment = confirmDeliveredEquipment;


/* ==========================================================================
   3. QUẢN LÝ THU HỒI & HOÀN CỌC THIẾT BỊ (EQUIPMENT RETURN & REFUND)
   ========================================================================== */

function renderStaffEquipmentReturnTable() {
    const tbody = document.getElementById('staffEquipmentReturnTableBody');
    if (!tbody) return;

    const list = getStoredEquipmentOrders();
    let rentals = list.filter(x => x.type === 'RENT' && (x.status === 'ACTIVE_RENT' || x.status === 'WAITING_RETURN' || x.status === 'DELIVERING' || x.returnStatus === 'WAITING_STAFF' || x.status === 'RETURNED'));

    if (staffReturnSearchTerm) {
        rentals = rentals.filter(order => {
            const text = `${order.orderId} ${order.customerName} ${order.phone} ${order.title}`.toLowerCase();
            return text.includes(staffReturnSearchTerm);
        });
    }

    if (rentals.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;padding:28px;color:#64748b;font-weight:600;"><i class="fa-solid fa-inbox" style="font-size:24px;display:block;margin-bottom:6px;color:#94a3b8;"></i>Không có thiết bị thuê nào cần thu hồi hoặc hoàn cọc.</td></tr>';
        return;
    }

    tbody.innerHTML = rentals.map(order => {
        const isReturned = (order.status === 'RETURNED');
        const custName = order.customerName || order.name || 'Khách hàng';
        const phone = order.phone || '';
        const depositVal = order.deposit || '2.000.000đ';
        const expiry = order.endDate 
            ? `<div><strong style="color:#0f172a;">Hạn: ${order.endDate}</strong></div><small style="color:#64748b;font-weight:600;">(Thuê từ ${order.startDate || '11/10/2026'})</small>`
            : `<div><strong>${order.expiryDate || 'Theo hợp đồng'}</strong></div>`;

        const isEarly = (order.earlyReturn === true || order.status === 'WAITING_RETURN' || order.returnStatus === 'WAITING_STAFF');

        return `
            <tr id="return-row-${order.orderId}">
                <td><strong style="color:#0284c7; white-space:nowrap; letter-spacing: 0.3px;">#${String(order.orderId || '').replace(/^[#\s]+/, '')}</strong></td>
                <td>
                    <strong style="color:#0f172a;">${custName}</strong>
                    <div style="font-size: 12px; color: var(--text-muted); white-space:nowrap; margin-top: 2px;"><i class="fa-solid fa-phone"></i> ${phone}</div>
                </td>
                <td><strong style="color:#0f172a; line-height: 1.35; display:block;">${String(order.title || 'Thiết bị y tế BBCare').replace(/\[.*?\]/gs, '').trim()}</strong></td>
                <td>
                    ${expiry}
                    <div style="margin-top:2px;"><small style="color: #0284c7; font-weight: 700;"><i class="fa-solid fa-info-circle"></i> ${isReturned ? 'Hợp đồng đã kết thúc' : 'Đang thuê'}</small></div>
                </td>
                <td><strong style="color: #10b981;">${depositVal}</strong></td>
                <td>
                    ${isReturned ? `
                        <span class="badge-status badge-completed"><i class="fa-solid fa-check"></i> Đã hoàn cọc xong</span>
                    ` : (isEarly ? `
                        <span class="badge-status" style="background:#fef3c7;color:#b45309;font-weight:800;border:1px solid #fde68a;">
                            <i class="fa-solid fa-triangle-exclamation"></i> Khách yêu cầu thu hồi sớm
                        </span>
                        <div style="font-size: 11.5px; color: #d97706; font-weight: 700; margin-top: 3px;">
                            ${order.returnReason || `Trả trước ngày ${order.endDate || ''}`}
                        </div>
                    ` : `
                        <span class="badge-status badge-active" style="background: #e0f2fe; color: #0369a1; font-weight: 700;">
                            <i class="fa-solid fa-clock"></i> Đang trong hạn thuê
                        </span>
                        <div style="font-size: 11.5px; color: var(--text-muted); margin-top: 3px;">Sẵn sàng nghiệm thu thiết bị</div>
                    `)}
                </td>
                <td style="text-align: right;">
                    ${isReturned ? `
                        <span style="font-size: 12.5px; color: #16a34a; font-weight: 700;"><i class="fa-solid fa-circle-check"></i> Hoàn tất</span>
                    ` : `
                        <button type="button" class="btn-action-sm btn-primary-sm btn-process-return" onclick="openReturnModal('${order.orderId}')" style="white-space:nowrap;font-weight:800;padding:5px 12px;">
                            <i class="fa-solid fa-clipboard-check"></i> Nghiệm thu & Hoàn cọc
                        </button>
                    `}
                </td>
            </tr>
        `;
    }).join('');
}
window.renderStaffEquipmentReturnTable = renderStaffEquipmentReturnTable;

function openReturnModal(rentalId, customerName, equipName, depositAmount) {
    console.log('openReturnModal called for:', rentalId);
    const list = getStoredEquipmentOrders();
    const order = findEquipmentOrder(rentalId, list);

    const actualId = order ? order.orderId : (rentalId || '');
    const actualCust = order ? (order.customerName || order.name) : (customerName || 'Khách hàng');
    const actualEquip = order ? (order.title || order.equipName) : (equipName || 'Thiết bị y tế');
    const actualDeposit = order ? (order.deposit || '2.000.000đ') : (depositAmount || '2.000.000đ');

    const idEl = document.getElementById('returnModalId'); if (idEl) idEl.value = actualId;
    const cEl = document.getElementById('returnModalCustomer'); if (cEl) cEl.innerText = actualCust;
    const eEl = document.getElementById('returnModalEquip'); if (eEl) eEl.innerText = actualEquip;
    const dEl = document.getElementById('returnModalDeposit'); if (dEl) dEl.innerText = actualDeposit;

    // Tự động điền số tiền hoàn cọc bằng đúng tiền cọc ban đầu
    const rEl = document.getElementById('returnRefundAmt');
    if (rEl) {
        const cleanVal = String(actualDeposit).replace(/[^0-9]/g, '');
        rEl.value = (cleanVal && cleanVal !== '0') ? Number(cleanVal).toLocaleString('vi-VN') + 'đ' : '2.000.000đ';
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
    const refundAmtStr = document.getElementById('returnRefundAmt')?.value || '2000000';
    const numRefund = Number(String(refundAmtStr).replace(/[^0-9]/g, '')) || 0;
    const condition = document.getElementById('returnCondition')?.value || 'Nguyên vẹn hoạt động tốt';

    // 1. Cập nhật local storage ngay lập tức
    const list = getStoredEquipmentOrders();
    const order = findEquipmentOrder(rentalId, list);
    if (order) {
        order.status = 'RETURNED';
        order.statusText = 'Đã hoàn trả thiết bị & hoàn cọc';
        order.returnStatus = 'RETURNED';
        order.earlyReturn = false;
        saveStoredEquipmentOrders(list);

        const invList = getStoredInventory();
        const matchedInv = invList.find(x => order.title.includes(x.name) || x.name.includes(order.title.slice(0, 10)));
        if (matchedInv) {
            matchedInv.stock = (matchedInv.stock || 0) + (order.quantity || 1);
            saveStoredInventory(invList);
        }
    }

    renderStaffEquipmentOrdersTable(list);
    renderStaffEquipmentReturnTable();

    // 2. Gửi API lưu vào SQL Server
    const targetId = (order && (order.rawId || order.dbId)) ? (order.rawId || order.dbId) : rentalId;
    try {
        await fetch('/api/orders/refund-return', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                orderId: String(targetId),
                refundAmount: numRefund,
                note: `Nghiệm thu thiết bị #${rentalId} (${condition}), hoàn cọc ${numRefund.toLocaleString('vi-VN')}đ.`
            })
        });
        console.log('✓ Đã gọi API /api/orders/refund-return thành công');
    } catch(err) {
        console.warn('Lỗi gọi API hoàn cọc SQL Server:', err);
    }

    if (typeof closeModal === 'function') {
        closeModal('equipmentReturnModal');
    } else {
        const modal = document.getElementById('equipmentReturnModal');
        if (modal) modal.classList.remove('active');
    }

    if (typeof showToast === 'function') {
        showToast(`✓ Đã nghiệm thu thiết bị #${rentalId}, hoàn cọc ${numRefund.toLocaleString('vi-VN')}đ vào SQL Server và nhập lại kho!`, 'success');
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

    // renderStaffInventoryTable and renderStaffEquipmentOrdersTable are rendered via backend sync
    renderStaffEquipmentReturnTable();

    window.addEventListener('storage', function(e) {
        if (e.key === 'bbcare_equipment_orders_v4' || e.key === 'bbcare_equipment_orders_v3' || e.key === 'bbcare_equipment_orders' || e.key === 'bbcare_order_status_updated_event' || e.key === 'bbcare_new_order_event') {
            syncStaffEquipmentOrdersFromBackend();
        }
        if (e.key === 'bbcare_inventory_db_v3' || e.key === 'bbcare_inventory_db_v2' || e.key === 'bbcare_inventory_db' || e.key === 'bbcare_products_updated_event') {
            syncStaffInventoryFromBackend();
        }
        if (e.key === 'bbcare_appointments_db' || e.key === 'bbcare_feedbacks_db' || e.key === 'bbcare_feedback_updated_event' || e.key === 'bbcare_appointment_cancelled_event') {
            if (typeof syncStaffAppointmentsFromBackend === 'function') syncStaffAppointmentsFromBackend();
            if (typeof renderAppointmentsTable === 'function') renderAppointmentsTable();
            if (typeof renderStaffFeedbacks === 'function') renderStaffFeedbacks();
            if (typeof loadStaffComplaints === 'function') loadStaffComplaints();
        }
    });

    setInterval(function() {
        syncStaffInventoryFromBackend();
        syncStaffEquipmentOrdersFromBackend();
        if (typeof syncStaffAppointmentsFromBackend === 'function') {
            syncStaffAppointmentsFromBackend().then(() => {
                if (typeof renderAppointmentsTable === 'function') renderAppointmentsTable();
            });
        }
    }, 3500);
    console.log('[BBCare Staff] Cổng Nhân Viên Vận Hành: Đồng bộ tự động 3.5s với Khách Hàng & Y Tá.');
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

async function loadStaffPatientSchedulesBoard() {
    try {
        const res = await fetch('/api/appointments');
        if (res.ok) {
            const data = await res.json() || [];
            const seenCodes = new Set();
            staffPatientBoardRawAppts = data.filter(a => {
                const st = String(a.status || '').toLowerCase();
                if (st.includes('cancel') || st.includes('huy')) return false;
                const key = a.code || String(a.id);
                if (seenCodes.has(key)) return false;
                seenCodes.add(key);
                return true;
            });
        }
    } catch (e) {
        console.warn('Lỗi tải danh sách ca bệnh nhân:', e);
    }
    const listView = document.getElementById('staffPatientListView');
    const detailView = document.getElementById('staffPatientDetailView');
    if (selectedPatientApptId) {
        if (listView) listView.style.display = 'none';
        if (detailView) detailView.style.display = 'block';
        renderStaffPatientScheduleDetail(selectedPatientApptId);
    } else {
        if (listView) listView.style.display = 'block';
        if (detailView) detailView.style.display = 'none';
    }
    renderStaffPatientBoardList();
}
window.loadStaffPatientSchedulesBoard = loadStaffPatientSchedulesBoard;

function backToStaffPatientList() {
    selectedPatientApptId = null;
    selectedTimelineDayFilter = 'all';
    const listView = document.getElementById('staffPatientListView');
    const detailView = document.getElementById('staffPatientDetailView');
    if (listView) listView.style.display = 'block';
    if (detailView) detailView.style.display = 'none';
    renderStaffPatientBoardList();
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
}
window.setStaffPatientBoardFilter = setStaffPatientBoardFilter;

function parseApptDaysList(appt) {
    let days = [];
    if (appt.scheduleDaysJson) {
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
    if (!appt.nurse) return true;
    const days = parseApptDaysList(appt);
    return days.some(d => !d.nurseId || d.nurseId === 'auto' || d.nurseId === 'none');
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

    if (list.length === 0) {
        container.innerHTML = '<div style="text-align:center; padding: 40px 10px; color: #64748b; font-size: 13.5px; grid-column: 1 / -1;">Không có hồ sơ đặt ca phù hợp</div>';
        return;
    }

    container.innerHTML = list.map(a => {
        const days = parseApptDaysList(a);
        const needAssign = hasUnassignedDayInAppt(a);
        const badgeHtml = needAssign
            ? `<span style="background:#fef3c7; color:#b45309; border:1px solid #fde68a; padding:3px 10px; border-radius:99px; font-size:11.5px; font-weight:700;"><i class="fa-solid fa-bolt"></i> Cần gán Y tá</span>`
            : `<span style="background:#dcfce7; color:#15803d; border:1px solid #bbf7d0; padding:3px 10px; border-radius:99px; font-size:11.5px; font-weight:700;"><i class="fa-solid fa-check"></i> Đã đủ Y tá</span>`;

        return `
        <div onclick="selectStaffPatientAppointment(${a.id})"
             onmouseenter="this.style.borderColor='#0284c7'; this.style.transform='translateY(-3px)'; this.style.boxShadow='0 8px 20px rgba(2,132,199,0.12)';"
             onmouseleave="this.style.borderColor='#e2e8f0'; this.style.transform='none'; this.style.boxShadow='0 3px 10px rgba(15,23,42,0.04)';"
             style="cursor:pointer; padding:18px 20px; border-radius:14px; border:1.5px solid #e2e8f0; background:#fff; box-shadow:0 3px 10px rgba(15,23,42,0.04); transition:all 0.2s; display:flex; flex-direction:column; justify-content:space-between;">
            <div>
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
                    <span style="font-size:12.5px; font-weight:800; color:#0284c7; background:#e0f2fe; padding:2px 10px; border-radius:99px;">${a.code || ('#BK-' + a.id)}</span>
                    ${badgeHtml}
                </div>
                <div style="font-size:16px; font-weight:800; color:#0f172a; margin-bottom:6px;">${a.patientName || 'Bệnh nhân'}</div>
                <div style="font-size:13px; color:#475569; display:flex; flex-direction:column; gap:4px; margin-bottom:12px;">
                    <span><i class="fa-solid fa-phone" style="color:#0284c7; width:16px;"></i> ${a.patientPhone || 'Chưa có SĐT'}</span>
                    <span><i class="fa-solid fa-location-dot" style="color:#ef4444; width:16px;"></i> ${a.patientAddress || a.address || 'Đà Nẵng'}</span>
                    <span><i class="fa-solid fa-notes-medical" style="color:#059669; width:16px;"></i> ${a.serviceName || a.serviceType || 'Chăm sóc y tế tại nhà'}</span>
                </div>
            </div>
            <div style="padding-top:12px; border-top:1px solid #f1f5f9; display:flex; justify-content:space-between; align-items:center;">
                <span style="font-size:12.5px; font-weight:700; color:#64748b;"><i class="fa-solid fa-calendar-days"></i> Gói ${days.length} buổi</span>
                <span style="font-size:12.5px; font-weight:700; color:#0284c7; display:inline-flex; align-items:center; gap:5px;">Xem Lộ Trình & Phân Công <i class="fa-solid fa-arrow-right"></i></span>
            </div>
        </div>`;
    }).join('');
}
window.renderStaffPatientBoardList = renderStaffPatientBoardList;

function selectStaffPatientAppointment(apptId) {
    selectedPatientApptId = apptId;
    selectedTimelineDayFilter = 'all';
    const listView = document.getElementById('staffPatientListView');
    const detailView = document.getElementById('staffPatientDetailView');
    if (listView) listView.style.display = 'none';
    if (detailView) detailView.style.display = 'block';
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

    const appt = staffPatientBoardRawAppts.find(a => String(a.id) === String(apptId));
    if (!appt) {
        card.innerHTML = `<div style="padding: 40px; text-align:center; color:#94a3b8;">Không tìm thấy ca hẹn</div>`;
        return;
    }

    const days = parseApptDaysList(appt);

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
        const nId = d.nurseId || (appt.nurse ? appt.nurse.id : 'auto');
        const isUnassigned = !nId || nId === 'auto' || nId === 'none';
        const dObj = formatTimelineDate(d.date);
        const dotColor = isUnassigned ? '#f59e0b' : '#10b981';

        return `
        <button type="button" onclick="filterStaffTimelineDate('${d.date}')"
                style="padding:6px 14px; border-radius:8px; border:1px solid ${isAct ? '#0284c7' : '#e2e8f0'}; background:${isAct ? '#0284c7' : '#fff'}; color:${isAct ? '#fff' : '#334155'}; font-size:12.5px; font-weight:700; cursor:pointer; display:inline-flex; align-items:center; gap:6px; transition:all 0.15s; white-space:nowrap;">
            <span style="width:7px; height:7px; border-radius:50%; background:${isAct ? '#fff' : dotColor}; display:inline-block;"></span>
            <span>Buổi ${i + 1} (${dObj.dow} ${dObj.day}/${dObj.month})</span>
        </button>`;
    }).join('');

    const timelineItemsHtml = displayDays.map((d, idx) => {
        const actualIdx = days.findIndex(x => x.date === d.date && x.slot === d.slot);
        const realIdx = actualIdx >= 0 ? actualIdx : idx;
        const nId = d.nurseId || (appt.nurse ? appt.nurse.id : 'auto');
        const isUnassigned = !nId || nId === 'auto' || nId === 'none';
        let nurseDisplay = d.nurseName || (appt.nurse ? appt.nurse.fullName : '');
        if (!isUnassigned && typeof STAFF_NURSES_LIST !== 'undefined') {
            const foundN = STAFF_NURSES_LIST.find(x => x.key === nId || x.id === nId);
            if (foundN) nurseDisplay = foundN.name;
        }

        const dateObj = formatTimelineDate(d.date);

        const nurseStatusHtml = isUnassigned
            ? `<div style="display:inline-flex; align-items:center; gap:6px; padding:6px 14px; border-radius:99px; background:#fef3c7; border:1px solid #fde68a; color:#b45309; font-size:12.5px; font-weight:700;">
                <i class="fa-solid fa-triangle-exclamation"></i> Chưa phân công
               </div>`
            : `<div style="display:inline-flex; align-items:center; gap:8px; padding:6px 16px; border-radius:99px; background:#f0fdf4; border:1px solid #bbf7d0; color:#15803d; font-size:12.5px; font-weight:700;">
                <i class="fa-solid fa-circle-check" style="color:#16a34a;"></i> ${nurseDisplay}
               </div>`;

        return `
        <div style="position:relative; z-index:1; display:flex; align-items:stretch; gap:18px;">
            <!-- CỘT BÊN TRÁI: KHỐI LỊCH MINI (DATE BADGE) -->
            <div style="width:72px; min-width:72px; background:#fff; border:1.5px solid #bae6fd; border-radius:12px; text-align:center; overflow:hidden; box-shadow:0 3px 10px rgba(2,132,199,0.08); display:flex; flex-direction:column; justify-content:space-between;">
                <div style="background:#0284c7; color:#fff; font-size:11.5px; font-weight:800; padding:4px 0; letter-spacing:0.5px;">${dateObj.dow}</div>
                <div style="padding:6px 0 6px 0; flex:1; display:flex; flex-direction:column; justify-content:center;">
                    <div style="font-size:22px; font-weight:900; color:#0f172a; line-height:1;">${dateObj.day}</div>
                    <div style="font-size:11.5px; font-weight:700; color:#64748b; margin-top:3px;">Th.${dateObj.month}</div>
                </div>
            </div>

            <!-- CỘT BÊN PHẢI: CARD CHI TIẾT BUỔI TRỰC -->
            <div style="flex:1; background:#fff; border:1px solid #e2e8f0; border-radius:14px; padding:16px 20px; box-shadow:0 2px 8px rgba(15,23,42,0.03); display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:14px;">
                <div>
                    <div style="display:flex; align-items:center; gap:8px; margin-bottom:5px;">
                        <span style="font-size:11.5px; font-weight:800; color:#0284c7; background:#e0f2fe; padding:2px 8px; border-radius:6px;">Buổi ${realIdx + 1}</span>
                        <span style="font-size:14px; font-weight:800; color:#0f172a;"><i class="fa-regular fa-clock" style="color:#0284c7;"></i> ${d.slot || appt.timeSlot || '07:00 – 12:00'}</span>
                    </div>
                    <div style="font-size:12.5px; color:#64748b;">${appt.serviceName || appt.serviceType || 'Chăm sóc điều dưỡng tại nhà'}</div>
                </div>

                <div style="display:flex; align-items:center; gap:12px;">
                    ${nurseStatusHtml}
                    <button type="button" onclick="openSmartDayAssignModal(${appt.id}, ${realIdx}, '${d.date}', '${(d.slot || appt.timeSlot || '').replace(/'/g, '')}')"
                            style="padding:8px 16px; border-radius:8px; border:1px solid ${isUnassigned ? '#0284c7' : '#cbd5e1'}; background:${isUnassigned ? '#0284c7' : '#fff'}; color:${isUnassigned ? '#fff' : '#334155'}; font-size:12.5px; font-weight:700; cursor:pointer; display:inline-flex; align-items:center; gap:6px; transition:all 0.15s;">
                        ${isUnassigned ? '<i class="fa-solid fa-plus"></i> Phân công' : '<i class="fa-solid fa-arrows-rotate"></i> Đổi Y tá'}
                    </button>
                </div>
            </div>
        </div>`;
    }).join('');

    const pickerVal = isFiltered ? selectedTimelineDayFilter : (days[0] ? days[0].date : '');

    card.innerHTML = `
        <div style="padding: 20px 24px; border-bottom: 1px solid #f1f5f9; display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:14px; background:#fff;">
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
            </div>
            <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:12px; padding:10px 18px; text-align:right;">
                <div style="font-size:11.5px; color:#64748b; font-weight:600;">Tổng gói đặt lịch</div>
                <div style="font-size:15px; font-weight:900; color:#0284c7;">${days.length} buổi chăm sóc</div>
            </div>
        </div>

        <div style="padding: 22px 24px; background:#fff;">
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
    const appt = staffPatientBoardRawAppts.find(a => String(a.id) === String(apptId));
    if (!appt) return;

    let oldModal = document.getElementById('smartDayNurseAssignModal');
    if (oldModal) oldModal.remove();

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
            <div id="smartDayNurseSuggestionsList" style="padding:16px 20px; max-height:420px; overflow-y:auto; display:flex; flex-direction:column; gap:10px;">
                <div style="text-align:center; padding:24px; color:#64748b;"><i class="fa-solid fa-spinner fa-spin"></i> Đang tải danh sách Điều dưỡng phù hợp...</div>
            </div>
        </div>
    `;
    document.body.appendChild(modal);

    const districtParam = appt.patientAddress || appt.address || '';
    try {
        const res = await fetch(`/api/nurses/suggest-for-day?date=${encodeURIComponent(dateStr)}&slot=${encodeURIComponent(slotStr)}&district=${encodeURIComponent(districtParam)}`);
        const listEl = document.getElementById('smartDayNurseSuggestionsList');
        if (!listEl) return;

        if (!res.ok) {
            listEl.innerHTML = `
                <div style="text-align:center; padding:24px 10px; color:#b91c1c;">
                    <div style="font-size:14px; font-weight:800; margin-bottom:6px;">⚠️ Không thể tải danh sách từ máy chủ</div>
                    <div style="font-size:12px; color:#64748b; margin-bottom:14px;">Vui lòng thử lại hoặc kiểm tra kết nối mạng.</div>
                    <button type="button" onclick="openSmartDayAssignModal(${apptId}, ${dayIdx}, '${dateStr}', '${slotStr}')" style="background:#0284c7; color:#fff; border:none; padding:8px 18px; border-radius:8px; font-size:12.5px; font-weight:700; cursor:pointer;">
                        <i class="fa-solid fa-rotate-right"></i> Thử lại
                    </button>
                </div>
            `;
            return;
        }

        const nurses = await res.json() || [];
        if (nurses.length === 0) {
            listEl.innerHTML = `<div style="text-align:center; padding:30px 10px; color:#64748b; font-size:13px;">Không tìm thấy Điều dưỡng nào trong hệ thống.</div>`;
            return;
        }

        listEl.innerHTML = nurses.map(n => {
            const avail = n.available;
            const statusTag = avail
                ? `<span style="background:#dcfce7; color:#15803d; font-size:11px; font-weight:700; padding:2px 8px; border-radius:99px;">🟢 Đang rảnh</span>`
                : `<span style="background:#fee2e2; color:#b91c1c; font-size:11px; font-weight:700; padding:2px 8px; border-radius:99px;">🔴 ${n.busyReason || 'Đang bận'}</span>`;

            return `<div style="display:flex; align-items:center; justify-content:space-between; gap:10px; padding:10px 14px; border-radius:12px; border:1px solid ${avail ? '#bbf7d0' : '#e2e8f0'}; background:${avail ? '#f0fdf4' : '#f8fafc'};">
                <div style="display:flex; align-items:center; gap:10px;">
                    <img src="${n.avatar}" style="width:40px; height:40px; border-radius:50%; object-fit:cover; border:2px solid #fff; box-shadow:0 2px 5px rgba(0,0,0,0.08);">
                    <div>
                        <div style="font-size:13.5px; font-weight:800; color:#0f172a;">${n.fullName} <span style="color:#f59e0b; font-size:12px;">★ ${Number(n.ratingAvg || 5).toFixed(1)}</span></div>
                        <div style="font-size:11.5px; color:#64748b; margin:2px 0;">${n.district || 'Đà Nẵng'} • ${n.specialty || ''}</div>
                        ${statusTag}
                    </div>
                </div>
                <button type="button" onclick="confirmSmartDayAssignNurse(${apptId}, ${dayIdx}, '${n.id}', '${n.fullName.replace(/'/g, '')}')"
                        style="padding:7px 14px; border-radius:8px; border:none; background:${avail ? '#0284c7' : '#94a3b8'}; color:#fff; font-size:12px; font-weight:700; cursor:pointer; white-space:nowrap;">
                    Chọn gán
                </button>
            </div>`;
        }).join('');
    } catch (e) {
        console.error('Lỗi tải danh sách gợi ý điều dưỡng:', e);
        const listEl = document.getElementById('smartDayNurseSuggestionsList');
        if (listEl) {
            listEl.innerHTML = `
                <div style="text-align:center; padding:24px 10px; color:#b91c1c;">
                    <div style="font-size:14px; font-weight:800; margin-bottom:6px;">⚠️ Lỗi kết nối đến máy chủ</div>
                    <div style="font-size:12px; color:#64748b; margin-bottom:14px;">Không thể tải dữ liệu điều dưỡng. Vui lòng bấm thử lại.</div>
                    <button type="button" onclick="openSmartDayAssignModal(${apptId}, ${dayIdx}, '${dateStr}', '${slotStr}')" style="background:#0284c7; color:#fff; border:none; padding:8px 18px; border-radius:8px; font-size:12.5px; font-weight:700; cursor:pointer;">
                        <i class="fa-solid fa-rotate-right"></i> Thử lại
                    </button>
                </div>
            `;
        }
    }
}
window.openSmartDayAssignModal = openSmartDayAssignModal;

async function confirmSmartDayAssignNurse(apptId, dayIdx, nurseId, nurseName) {
    const appt = staffPatientBoardRawAppts.find(a => String(a.id) === String(apptId));
    if (!appt) return;
    const days = parseApptDaysList(appt);
    if (days[dayIdx]) {
        days[dayIdx].nurseId = nurseId;
        days[dayIdx].nurseName = nurseName;
        days[dayIdx].status = 'confirmed';
    }
    const updatedJson = JSON.stringify(days);
    try {
        const res = await fetch(`/api/appointments/${apptId}/assign-day-nurse`, {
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
            if (typeof showToast === 'function') showToast(`Đã gán ${nurseName} cho buổi ${dayIdx + 1}!`, 'success');
            await loadStaffPatientSchedulesBoard();
            if (typeof syncStaffAppointmentsFromBackend === 'function') syncStaffAppointmentsFromBackend();
        }
    } catch (e) {
        console.error('Lỗi gán y tá:', e);
    }
}
window.confirmSmartDayAssignNurse = confirmSmartDayAssignNurse;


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
