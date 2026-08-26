/**
 * Main Application Orchestrator & Router
 * Implements URL Parameter Synchronization (?page=3, ?q=ropa, ?cat=sudaderas, ?view=tracking)
 * and history state navigation (popstate).
 */
const App = {
    currentView: 'catalog',

    async init() {
        Auth.init();
        Cart.init();
        Products.init();
        Tracking.init();
        Reviews.init();
        Admin.init();
        Profile.init();

        this.bindGlobalEvents();
        this.parseUrlAndNavigate();

        window.addEventListener('popstate', () => {
            this.parseUrlAndNavigate(false);
        });
    },

    bindGlobalEvents() {
        // Navigation links
        document.querySelectorAll('[data-navigate]').forEach(el => {
            el.addEventListener('click', (e) => {
                e.preventDefault();
                const view = el.dataset.navigate;
                this.navigateTo(view);
            });
        });

        // Auth Form Submissions
        const loginForm = document.getElementById('login-form');
        if (loginForm) {
            loginForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                const email = document.getElementById('login-email')?.value.trim();
                const password = document.getElementById('login-password')?.value;
                const submitBtn = document.getElementById('btn-submit-login');

                if (!email || !password) {
                    this.showToast('Ingresa tu usuario/correo y contraseña', 'warning');
                    return;
                }

                if (submitBtn) submitBtn.disabled = true;
                try {
                    await Auth.login(email, password);
                    this.closeModal('auth-modal');
                    this.showToast('Bienvenido(a) a FakeShop', 'success');
                    Cart.refreshCart();
                } catch (err) {
                    this.showToast(err.message || 'Credenciales inválidas', 'error');
                } finally {
                    if (submitBtn) submitBtn.disabled = false;
                }
            });
        }

        const registerForm = document.getElementById('register-form');
        if (registerForm) {
            registerForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                const fullName = document.getElementById('reg-name')?.value.trim();
                const email = document.getElementById('reg-email')?.value.trim();
                const password = document.getElementById('reg-password')?.value;
                const phone = document.getElementById('reg-phone')?.value.trim();
                const submitBtn = document.getElementById('btn-submit-register');

                if (!fullName || !email || !password) {
                    this.showToast('Completa todos los campos obligatorios', 'warning');
                    return;
                }

                if (submitBtn) submitBtn.disabled = true;
                try {
                    await Auth.register({ fullName, email, password, phone });
                    this.closeModal('auth-modal');
                    this.showToast('Cuenta creada exitosamente. Bienvenido(a)', 'success');
                    Cart.refreshCart();
                } catch (err) {
                    this.showToast(err.message || 'Error al registrarte', 'error');
                } finally {
                    if (submitBtn) submitBtn.disabled = false;
                }
            });
        }

        // Quick demo login buttons
        document.querySelectorAll('.btn-demo-login').forEach(btn => {
            btn.addEventListener('click', () => {
                const type = btn.dataset.demoType;
                if (type === 'admin') {
                    document.getElementById('login-email').value = 'nat';
                    document.getElementById('login-password').value = 'nat';
                } else if (type === 'client') {
                    document.getElementById('login-email').value = 'cliente@fakeshop.com';
                    document.getElementById('login-password').value = 'cliente123';
                }
            });
        });

        // Close modal on escape key
        window.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                document.querySelectorAll('.modal.active').forEach(m => m.classList.remove('active'));
            }
        });
    },

    parseUrlAndNavigate(pushState = true) {
        const params = new URLSearchParams(window.location.search);
        const view = params.get('view') || 'catalog';
        const page = parseInt(params.get('page') || '0', 10);
        const query = params.get('q') || '';
        const cat = params.get('cat') || 'all';
        const track = params.get('track') || '';

        // Sync inputs
        const searchInput = document.getElementById('search-input');
        if (searchInput) {
            searchInput.value = query;
            const clearBtn = document.getElementById('clear-search-btn');
            if (clearBtn) clearBtn.style.display = query ? 'inline-flex' : 'none';
        }

        Products.currentPage = isNaN(page) ? 0 : page;
        Products.currentQuery = query;
        Products.currentCategory = cat;

        this.switchView(view);

        if (view === 'catalog') {
            Products.loadCatalog();
        } else if (view === 'tracking') {
            if (track) {
                Tracking.loadTracking(track);
            } else {
                Tracking.loadUserRecentOrders();
            }
        } else if (view === 'admin') {
            if (Auth.isAdmin()) {
                Admin.loadAdminProducts();
            } else {
                this.showToast('Acceso restringido para administradores', 'error');
                this.navigateTo('catalog');
            }
        } else if (view === 'profile') {
            if (Auth.isLoggedIn()) {
                Profile.loadProfileData();
            } else {
                this.openAuthModal('login');
                this.navigateTo('catalog');
            }
        }
    },

    navigateTo(view, additionalParams = {}) {
        this.currentView = view;
        const params = new URLSearchParams(window.location.search);

        if (view === 'catalog') {
            params.delete('view');
        } else {
            params.set('view', view);
        }

        Object.keys(additionalParams).forEach(k => {
            if (additionalParams[k] === null || additionalParams[k] === undefined || additionalParams[k] === '') {
                params.delete(k);
            } else {
                params.set(k, additionalParams[k]);
            }
        });

        const newUrl = `${window.location.pathname}${params.toString() ? '?' + params.toString() : ''}`;
        window.history.pushState({}, '', newUrl);

        this.parseUrlAndNavigate(false);
    },

    updateUrlParams(paramUpdates) {
        const params = new URLSearchParams(window.location.search);
        Object.keys(paramUpdates).forEach(k => {
            if (paramUpdates[k] === null || paramUpdates[k] === undefined || paramUpdates[k] === '') {
                params.delete(k);
            } else {
                params.set(k, paramUpdates[k]);
            }
        });

        const newUrl = `${window.location.pathname}${params.toString() ? '?' + params.toString() : ''}`;
        window.history.pushState({}, '', newUrl);
    },

    switchView(viewName) {
        this.currentView = viewName;
        document.querySelectorAll('.app-view').forEach(v => v.classList.add('d-none'));
        
        const targetView = document.getElementById(`view-${viewName}`);
        if (targetView) {
            targetView.classList.remove('d-none');
        } else {
            document.getElementById('view-catalog')?.classList.remove('d-none');
        }

        // Update nav active links
        document.querySelectorAll('[data-navigate]').forEach(link => {
            link.classList.toggle('active', link.dataset.navigate === viewName);
        });

        window.scrollTo({ top: 0, behavior: 'smooth' });
    },

    openModal(modalId) {
        document.getElementById(modalId)?.classList.add('active');
        document.body.style.overflow = 'hidden';
    },

    closeModal(modalId) {
        document.getElementById(modalId)?.classList.remove('active');
        document.body.style.overflow = '';
    },

    openAuthModal(tab = 'login') {
        const loginTabBtn = document.getElementById('auth-tab-login-btn');
        const regTabBtn = document.getElementById('auth-tab-reg-btn');
        const loginForm = document.getElementById('login-form');
        const regForm = document.getElementById('register-form');

        if (tab === 'login') {
            loginTabBtn?.classList.add('active');
            regTabBtn?.classList.remove('active');
            loginForm?.classList.remove('d-none');
            regForm?.classList.add('d-none');
        } else {
            regTabBtn?.classList.add('active');
            loginTabBtn?.classList.remove('active');
            regForm?.classList.remove('d-none');
            loginForm?.classList.add('d-none');
        }

        this.openModal('auth-modal');
    },

    showToast(message, type = 'info') {
        const container = document.getElementById('toast-container');
        if (!container) return;

        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;
        
        let indicator = '●';

        toast.innerHTML = `
            <span class="toast-bullet">${indicator}</span>
            <span class="toast-text">${this.escapeHtml(message)}</span>
            <button class="toast-close" onclick="this.parentElement.remove()">&times;</button>
        `;

        container.appendChild(toast);
        setTimeout(() => {
            toast.classList.add('fade-out');
            setTimeout(() => toast.remove(), 400);
        }, 4000);
    },

    escapeHtml(str) {
        if (!str) return '';
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    },

    formatDate(dateStr) {
        if (!dateStr) return '';
        try {
            const date = new Date(dateStr);
            return date.toLocaleString('es-MX', {
                year: 'numeric',
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
            });
        } catch (e) {
            return dateStr;
        }
    }
};

// Initialize on DOM load
document.addEventListener('DOMContentLoaded', () => {
    App.init();
});
