/**
 * Controlador principal de la aplicacion.
 * Aqui se inicializan todos los modulos, se manejan las vistas (Catalogo, Mis Compras, Perfil, Admin)
 * y se sincronizan los parametros de la URL.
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
        // Enlaces de navegacion entre vistas
        document.querySelectorAll('[data-navigate]').forEach(el => {
            el.addEventListener('click', (e) => {
                e.preventDefault();
                const view = el.dataset.navigate;
                this.navigateTo(view);
            });
        });

        // Formulario de inicio de sesion
        const loginForm = document.getElementById('login-form');
        if (loginForm) {
            loginForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                const email = document.getElementById('login-email')?.value.trim();
                const password = document.getElementById('login-password')?.value;
                const submitBtn = document.getElementById('btn-submit-login');

                if (!email || !password) {
                    this.showToast('Ingresa tu correo y contrasena', 'warning');
                    return;
                }

                if (submitBtn) submitBtn.disabled = true;
                try {
                    const user = await Auth.login(email, password);
                    this.closeModal('auth-modal');
                    this.showToast(`Bienvenido, ${user.fullName}`, 'success');
                    // Limpiar cualquier pedido de sesion anterior al iniciar sesion
                    Tracking.reset();
                    Cart.refreshCart();
                    Products.loadCatalog();
                } catch (err) {
                    this.showToast(err.message || 'Credenciales incorrectas', 'error');
                } finally {
                    if (submitBtn) submitBtn.disabled = false;
                }
            });
        }

        // Formulario de registro de nuevo cliente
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
                    this.showToast('Completa los campos obligatorios', 'warning');
                    return;
                }

                if (phone && !/^\d{10}$/.test(phone)) {
                    this.showToast('El telefono debe tener 10 digitos numericos', 'warning');
                    return;
                }

                if (submitBtn) submitBtn.disabled = true;
                try {
                    await Auth.register({ fullName, email, password, phone });
                    this.closeModal('auth-modal');
                    this.showToast('Cuenta de cliente creada correctamente', 'success');
                    // Limpiar cualquier pedido de sesion anterior al registrar cuenta nueva
                    Tracking.reset();
                    Cart.refreshCart();
                    Products.loadCatalog();
                } catch (err) {
                    this.showToast(err.message || 'Error al registrar cuenta', 'error');
                } finally {
                    if (submitBtn) submitBtn.disabled = false;
                }
            });
        }

        // Cerrar modales con la tecla Escape
        window.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                document.querySelectorAll('.modal.active').forEach(m => m.classList.remove('active'));
                document.body.style.overflow = '';
            }
        });
    },

    parseUrlAndNavigate() {
        const params = new URLSearchParams(window.location.search);
        const view = params.get('view') || 'catalog';
        const page = parseInt(params.get('page') || '0', 10);
        const query = params.get('q') || '';
        const cat = params.get('cat') || 'all';
        const track = params.get('track') || '';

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
            Tracking.stopAll();
            Products.loadCatalog();
        } else if (view === 'tracking') {
            Tracking.loadUserRecentOrders();
            // Solo cargar un pedido especifico si el usuario esta autenticado
            // Si no hay sesion, el ?track= de la URL se ignora para evitar mostrar pedidos ajenos
            if (track && Auth.isLoggedIn()) {
                Tracking.loadTracking(track);
            } else if (track && !Auth.isLoggedIn()) {
                // Limpiar el parametro de la URL para no contaminar la siguiente sesion
                this.updateUrlParams({ track: null });
            }
        } else if (view === 'admin') {
            Tracking.stopAll();
            if (Auth.isAdmin()) {
                Admin.loadAdminProducts();
            } else {
                this.showToast('Acceso exclusivo para el administrador', 'error');
                this.navigateTo('catalog');
            }
        } else if (view === 'profile') {
            Tracking.stopAll();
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

    // Muestra alertas visuales en la esquina inferior derecha usando iconos de Material Design
    showToast(message, type = 'info') {
        const container = document.getElementById('toast-container');
        if (!container) return;

        const iconMap = {
            success: 'check_circle',
            error: 'error',
            warning: 'warning',
            info: 'info'
        };
        const colorMap = {
            success: 'text-success',
            error: 'text-danger',
            warning: 'text-warning',
            info: 'text-dark'
        };

        const toast = document.createElement('div');
        toast.className = `toast-box toast-${type}`;
        toast.innerHTML = `
            <span class="material-icons-outlined ${colorMap[type] || 'text-dark'}">${iconMap[type] || 'info'}</span>
            <span class="flex-grow-1">${this.escapeHtml(message)}</span>
            <button type="button" class="btn-close btn-sm" onclick="this.parentElement.remove()" aria-label="Cerrar"></button>
        `;

        container.appendChild(toast);
        // Aqui se cambia el tiempo (en milisegundos) que dura visible cada aviso
        setTimeout(() => {
            toast.remove();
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

document.addEventListener('DOMContentLoaded', () => {
    App.init();
});


