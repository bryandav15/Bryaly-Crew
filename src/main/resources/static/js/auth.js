/**
 * Modulo de sesion y roles (Cliente o Administrador).
 * Aqui se guarda el usuario conectado en localStorage y se ocultan/muestran botones segun su rol.
 */
const Auth = {
    currentUser: null,

    init() {
        const saved = localStorage.getItem('Bryaly Crew_user');
        if (saved) {
            try {
                this.currentUser = JSON.parse(saved);
            } catch (e) {
                this.currentUser = null;
                localStorage.removeItem('Bryaly Crew_user');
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
        localStorage.setItem('Bryaly Crew_user', JSON.stringify(this.currentUser));
        this.updateNavAuthUI();
        return this.currentUser;
    },

    async register(userData) {
        const res = await API.register(userData);
        this.currentUser = res.data;
        localStorage.setItem('Bryaly Crew_user', JSON.stringify(this.currentUser));
        this.updateNavAuthUI();
        return this.currentUser;
    },

    logout() {
        this.currentUser = null;
        localStorage.removeItem('Bryaly Crew_user');
        this.updateNavAuthUI();
        // Limpiar el estado de pedidos al cerrar sesion para que no queden visibles en la siguiente sesion
        Tracking.reset();
        Cart.updateBadge(0);
        App.showToast('Sesion cerrada correctamente', 'info');
        App.navigateTo('catalog');
    },

    // Esta funcion muestra u oculta los botones del menu segun si es invitado, cliente o administrador
    updateNavAuthUI() {
        const guestElements = document.querySelectorAll('.auth-guest-only');
        const userElements = document.querySelectorAll('.auth-user-only');
        const adminElements = document.querySelectorAll('.auth-admin-only');
        const clientOrGuestElements = document.querySelectorAll('.auth-client-or-guest');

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
                userRoleBadge.className = 'badge mt-1 ' + (this.isAdmin() ? 'bg-warning text-dark' : 'bg-secondary');
            }

            if (this.isAdmin()) {
                adminElements.forEach(el => el.classList.remove('d-none'));
                // El administrador no usa el carrito de compras
                clientOrGuestElements.forEach(el => el.classList.add('d-none'));
            } else {
                adminElements.forEach(el => el.classList.add('d-none'));
                clientOrGuestElements.forEach(el => el.classList.remove('d-none'));
            }
        } else {
            guestElements.forEach(el => el.classList.remove('d-none'));
            userElements.forEach(el => el.classList.add('d-none'));
            adminElements.forEach(el => el.classList.add('d-none'));
            clientOrGuestElements.forEach(el => el.classList.remove('d-none'));
        }
    }
};


