/**
 * BBCare Core UI Helpers - Siêu nhẹ, độc lập 100%, không chứa logic nghiệp vụ
 */
function openModal(id) {
    const modal = document.getElementById(id);
    if (modal) {
        modal.classList.add('active');
        document.body.style.overflow = 'hidden';
    }
}
window.openModal = openModal;

function closeModal(id) {
    const modal = document.getElementById(id);
    if (modal) {
        modal.classList.remove('active');
        document.body.style.overflow = '';
    }
}
window.closeModal = closeModal;

function toggleSidebar() {
    const sidebar = document.querySelector('.portal-sidebar');
    if (sidebar) sidebar.classList.toggle('active');
}
window.toggleSidebar = toggleSidebar;

function switchTab(tabId, el) {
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
}
window.switchTab = switchTab;

function showToast(message, type = 'success') {
    let container = document.getElementById('toastContainer');
    if (!container) {
        container = document.createElement('div');
        container.id = 'toastContainer';
        container.className = 'toast-container';
        document.body.appendChild(container);
    }

    const toast = document.createElement('div');
    toast.className = 'toast-item ' + type;
    let icon = 'circle-check';
    if (type === 'danger' || type === 'error') icon = 'circle-exclamation';
    else if (type === 'warning') icon = 'triangle-exclamation';
    else if (type === 'info') icon = 'circle-info';

    toast.innerHTML = '<i class="fa-solid fa-' + icon + '"></i><div class="toast-message">' + message + '</div>';
    container.appendChild(toast);
    setTimeout(() => {
        toast.style.animation = 'toastSlideOut 0.3s forwards';
        setTimeout(() => toast.remove(), 300);
    }, 4000);
}
window.showToast = showToast;

function logoutPortal() {
    if (confirm('Bạn có chắc chắn muốn đăng xuất khỏi hệ thống?')) {
        try {
            localStorage.removeItem('bbcare_role');
            localStorage.removeItem('bbcare_user_role');
            localStorage.removeItem('bbcare_logged_in');
            localStorage.removeItem('bbcare_user_name');
            localStorage.removeItem('bbcare_user_email');
            localStorage.removeItem('bbcare_user_phone');
            localStorage.removeItem('bbcare_user_addr');
            localStorage.removeItem('bbcare_nurse_id');
        } catch(e) {}
        window.location.href = '/login';
    }
}
window.logoutPortal = logoutPortal;
