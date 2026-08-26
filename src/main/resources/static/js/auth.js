/**
 * Auth Module
 * Handles session storage, login, registration, and role checks.
 */
const Auth = {
    currentUser: null,

    init() {
        const saved = localStorage.getItem('fakeshop_user');
        if (saved) {
            try {
                this.currentUser = JSON.parse(saved);
            } catch (e) {
                this.currentUser = null;
                localStorage.removeItem('fakeshop_user');
            }
        }
        this.updateNavAuthUI();
    },

    isLoggedIn() {
        return !!this.currentUser && !!this.currentUser.id;
    },

    isAdmin() {
        return this.isLoggedIn() && this.currentUser.role === 'ROLE_ADMIN';
    },

    getUser() {
        return this.currentUser;
    },

    async login(email, password) {
        const res = await API.login(email, password);
        this.currentUser = res.data;
        localStorage.setItem('fakeshop_user', JSON.stringify(this.currentUser));
        this.updateNavAuthUI();
        return this.currentUser;
    },

    async register(userData) {
        const res = await API.register(userData);
        this.currentUser = res.data;
        localStorage.setItem('fakeshop_user', JSON.stringify(this.currentUser));
        this.updateNavAuthUI();
        return this.currentUser;
    },

    logout() {
        this.currentUser = null;
        localStorage.removeItem('fakeshop_user');
        this.updateNavAuthUI();
        App.showToast('Sesión cerrada correctamente', 'info');
        App.navigateTo('catalog');
    },

    updateNavAuthUI() {
        const guestElements = document.querySelectorAll('.auth-guest-only');
        const userElements = document.querySelectorAll('.auth-user-only');
        const adminElements = document.querySelectorAll('.auth-admin-only');
        const userNameSpan = document.getElementById('nav-user-name');
        const userRoleBadge = document.getElementById('nav-user-role');

        if (this.isLoggedIn()) {
            guestElements.forEach(el => el.classList.add('d-none'));
            userElements.forEach(el => el.classList.remove('d-none'));

            if (userNameSpan) {
                userNameSpan.textContent = this.currentUser.fullName || this.currentUser.email;
            }
            const userInitial = document.getElementById('nav-user-initial');
            if (userInitial) {
                const name = this.currentUser.fullName || this.currentUser.email || 'U';
                userInitial.textContent = name.charAt(0).toUpperCase();
            }
            if (userRoleBadge) {
                userRoleBadge.textContent = this.isAdmin() ? 'ADMIN' : 'CLIENTE';
                userRoleBadge.className = 'badge ' + (this.isAdmin() ? 'badge-admin' : 'badge-client');
            }

            if (this.isAdmin()) {
                adminElements.forEach(el => el.classList.remove('d-none'));
            } else {
                adminElements.forEach(el => el.classList.add('d-none'));
            }
        } else {
            guestElements.forEach(el => el.classList.remove('d-none'));
            userElements.forEach(el => el.classList.add('d-none'));
            adminElements.forEach(el => el.classList.add('d-none'));
        }
    }
};
