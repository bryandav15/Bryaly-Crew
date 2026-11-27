/**
 * Modulo de perfil de usuario.
 * Aqui cada cliente puede:
 * - Actualizar sus datos personales
 * - Agregar o eliminar hasta 3 direcciones de entrega (validando calle, numero, CP y telefono)
 * - Agregar o eliminar tarjetas de pago (validando numero, expiracion > mes actual y CVV de 3 digitos)
 */
const Profile = {
    addresses: [],
    cards: [],

    init() {
        this.bindEvents();
    },

    bindEvents() {
        document.getElementById('btn-save-profile')?.addEventListener('click', () => this.saveProfile());
        document.getElementById('btn-add-new-address')?.addEventListener('click', () => this.openAddressModal());
        document.getElementById('btn-save-address-modal')?.addEventListener('click', () => this.saveAddressModal());

        document.getElementById('btn-add-new-card')?.addEventListener('click', () => this.openCardModal());
        document.getElementById('btn-save-card-modal')?.addEventListener('click', () => this.saveCardModal());
    },

    async loadProfileData() {
        if (!Auth.isLoggedIn()) return;

        const user = Auth.getUser();
        try {
            const res = await API.getProfile(user.id);
            const data = res.data;

            const nameInput = document.getElementById('profile-input-name');
            const emailInput = document.getElementById('profile-input-email');
            const phoneInput = document.getElementById('profile-input-phone');

            if (nameInput) nameInput.value = data.fullName || '';
            if (emailInput) emailInput.value = data.email || '';
            if (phoneInput) phoneInput.value = data.phone || '';

            await Promise.all([this.loadAddresses(), this.loadCards()]);
        } catch (e) {
            App.showToast('Error al cargar el perfil', 'error');
        }
    },

    async saveProfile() {
        if (!Auth.isLoggedIn()) return;

        const fullName = document.getElementById('profile-input-name')?.value.trim();
        const phone = (document.getElementById('profile-input-phone')?.value || '').replace(/[\s-]+/g, '');
        const password = document.getElementById('profile-input-pass')?.value.trim();

        if (!fullName) {
            App.showToast('El nombre completo es obligatorio', 'warning');
            return;
        }
        if (phone && !/^\d{10}$/.test(phone)) {
            App.showToast('El telefono debe tener 10 digitos numericos', 'warning');
            return;
        }

        const payload = { fullName, phone };
        if (password) payload.password = password;

        try {
            const res = await API.updateProfile(Auth.getUser().id, payload);
            Auth.currentUser.fullName = res.data.fullName;
            Auth.currentUser.phone = res.data.phone;
            localStorage.setItem('Bryaly Crew_user', JSON.stringify(Auth.currentUser));
            Auth.updateNavAuthUI();
            App.showToast('Datos actualizados correctamente', 'success');
        } catch (e) {
            App.showToast(e.message || 'Error al actualizar datos', 'error');
        }
    },

    async loadAddresses() {
        if (!Auth.isLoggedIn()) return;

        const container = document.getElementById('profile-addresses-grid');
        const countBadge = document.getElementById('address-count-badge');
        const addBtn = document.getElementById('btn-add-new-address');
        if (!container) return;

        container.innerHTML = '<p class="text-muted small mb-0">Cargando direcciones...</p>';

        try {
            const res = await API.getAddresses(Auth.getUser().id);
            this.addresses = res.data || [];

            if (countBadge) countBadge.textContent = `${this.addresses.length} de 3`;
            if (addBtn) addBtn.style.display = this.addresses.length >= 3 ? 'none' : 'inline-flex';

            if (this.addresses.length === 0) {
                container.innerHTML = '<p class="text-muted small mb-0">No tienes direcciones guardadas.</p>';
                return;
            }

            let html = '';
            this.addresses.forEach(addr => {
                const numTxt = addr.streetNumber ? ` #${addr.streetNumber}` : '';
                html += `
                    <div class="border rounded p-3 mb-2 bg-light">
                        <div class="d-flex justify-content-between align-items-center mb-1">
                            <div class="small">
                                <strong>${App.escapeHtml(addr.alias)}</strong>
                                ${addr.isDefault ? '<span class="badge bg-dark ms-1">Predeterminada</span>' : ''}
                            </div>
                            <button class="btn btn-sm btn-outline-danger py-0 px-2" onclick="Profile.deleteAddress(${addr.id})">Eliminar</button>
                        </div>
                        <div class="small text-muted">
                            <div><strong>Recibe:</strong> ${App.escapeHtml(addr.recipientName)}</div>
                            <div>${App.escapeHtml(addr.street)}${App.escapeHtml(numTxt)}${addr.colony ? ', Col. ' + App.escapeHtml(addr.colony) : ''}</div>
                            <div>${App.escapeHtml(addr.city)}, ${App.escapeHtml(addr.state)} C.P. ${App.escapeHtml(addr.postalCode)}</div>
                            <div>Tel: ${App.escapeHtml(addr.phone || 'N/A')}</div>
                        </div>
                    </div>
                `;
            });

            container.innerHTML = html;
        } catch (e) {
            container.innerHTML = '<p class="text-danger small mb-0">Error al cargar direcciones.</p>';
        }
    },

    openAddressModal() {
        if (this.addresses.length >= 3) {
            App.showToast('Solo puedes registrar hasta 3 direcciones', 'warning');
            return;
        }
        document.getElementById('address-form-modal')?.reset();
        document.getElementById('addr-input-country').value = 'Mexico';
        App.openModal('address-modal');
    },

    async saveAddressModal() {
        if (!Auth.isLoggedIn()) return;

        const alias = document.getElementById('addr-input-alias')?.value.trim();
        const recipientName = document.getElementById('addr-input-recipient')?.value.trim();
        const street = document.getElementById('addr-input-street')?.value.trim();
        const streetNumber = document.getElementById('addr-input-number')?.value.trim();
        const colony = document.getElementById('addr-input-colony')?.value.trim();
        const city = document.getElementById('addr-input-city')?.value.trim();
        const state = document.getElementById('addr-input-state')?.value.trim();
        const postalCode = document.getElementById('addr-input-cp')?.value.trim();
        const country = document.getElementById('addr-input-country')?.value.trim();
        const phone = (document.getElementById('addr-input-phone')?.value || '').replace(/[\s-]+/g, '');
        const isDefault = document.getElementById('addr-input-default')?.checked;

        if (!alias || !recipientName || !street || !streetNumber || !city || !state || !country) {
            App.showToast('Completa alias, destinatario, calle, numero, ciudad y estado', 'warning');
            return;
        }
        if (!/^\d{5}$/.test(postalCode)) {
            App.showToast('El codigo postal debe tener exactamente 5 digitos numericos', 'warning');
            return;
        }
        if (!/^\d{10}$/.test(phone)) {
            App.showToast('El numero de contacto debe tener exactamente 10 digitos numericos', 'warning');
            return;
        }

        try {
            await API.createAddress(Auth.getUser().id, {
                alias,
                recipientName,
                street,
                streetNumber,
                colony,
                city,
                state,
                postalCode,
                country,
                phone,
                isDefault
            });
            App.closeModal('address-modal');
            App.showToast('Direccion guardada correctamente', 'success');
            await this.loadAddresses();
        } catch (e) {
            App.showToast(e.message || 'Error al guardar direccion', 'error');
        }
    },

    async deleteAddress(addressId) {
        if (!confirm('Eliminar esta direccion?')) return;
        try {
            await API.deleteAddress(Auth.getUser().id, addressId);
            App.showToast('Direccion eliminada', 'info');
            await this.loadAddresses();
        } catch (e) {
            App.showToast(e.message || 'Error al eliminar direccion', 'error');
        }
    },

    // =========================================================================
    // ADMINISTRACION DE TARJETAS DE PAGO DEL USUARIO
    // =========================================================================
    async loadCards() {
        if (!Auth.isLoggedIn()) return;
        const container = document.getElementById('profile-cards-grid');
        if (!container) return;

        container.innerHTML = '<p class="text-muted small mb-0">Cargando tarjetas...</p>';
        try {
            const res = await API.getPaymentMethods(Auth.getUser().id);
            this.cards = res.data || [];

            if (this.cards.length === 0) {
                container.innerHTML = '<p class="text-muted small mb-0">No tienes tarjetas guardadas.</p>';
                return;
            }

            let html = '';
            this.cards.forEach(pm => {
                html += `
                    <div class="border rounded p-3 mb-2 bg-light d-flex justify-content-between align-items-center">
                        <div class="small">
                            <div class="fw-bold">${App.escapeHtml(pm.brand)} **** ${App.escapeHtml(pm.last4Digits)}</div>
                            <div class="text-muted">Titular: ${App.escapeHtml(pm.cardHolder)} | Expira: ${App.escapeHtml(pm.expMonth)}/${App.escapeHtml(pm.expYear)}</div>
                        </div>
                        <button class="btn btn-sm btn-outline-danger py-0 px-2" onclick="Profile.deleteCard(${pm.id})">Eliminar</button>
                    </div>
                `;
            });
            container.innerHTML = html;
        } catch (e) {
            container.innerHTML = '<p class="text-danger small mb-0">Error al cargar tarjetas.</p>';
        }
    },

    openCardModal() {
        document.getElementById('card-form-modal')?.reset();
        App.openModal('card-modal');
    },

    async saveCardModal() {
        if (!Auth.isLoggedIn()) return;

        const cardHolder = document.getElementById('card-input-holder')?.value.trim();
        const cardNumber = (document.getElementById('card-input-number')?.value || '').replace(/[\s-]+/g, '');
        const expMonth = document.getElementById('card-input-month')?.value.trim();
        const expYear = document.getElementById('card-input-year')?.value.trim();
        const cvv = document.getElementById('card-input-cvv')?.value.trim();

        if (!cardHolder || cardHolder.length < 3) {
            App.showToast('Ingresa el nombre del titular de la tarjeta', 'warning');
            return;
        }
        if (!/^\d{15,16}$/.test(cardNumber) || /^0+$/.test(cardNumber)) {
            App.showToast('El numero de tarjeta debe tener entre 15 y 16 digitos numericos', 'warning');
            return;
        }
        if (!/^(0[1-9]|1[0-2])$/.test(expMonth)) {
            App.showToast('El mes debe estar entre 01 y 12', 'warning');
            return;
        }
        if (!/^\d{2,4}$/.test(expYear)) {
            App.showToast('Ingresa un anio valido (ej. 2028)', 'warning');
            return;
        }
        if (!Cart.validateCardExpiration(`${expMonth}/${expYear}`)) {
            App.showToast('La fecha de expiracion debe ser mayor al mes actual', 'warning');
            return;
        }
        if (!/^\d{3}$/.test(cvv)) {
            App.showToast('El CVV debe tener exactamente 3 digitos numericos', 'warning');
            return;
        }

        try {
            await API.createPaymentMethod(Auth.getUser().id, {
                cardHolder,
                cardNumber,
                expMonth,
                expYear,
                cvv
            });
            App.closeModal('card-modal');
            App.showToast('Tarjeta agregada correctamente', 'success');
            await this.loadCards();
        } catch (e) {
            App.showToast(e.message || 'Error al guardar tarjeta', 'error');
        }
    },

    async deleteCard(cardId) {
        if (!confirm('Eliminar esta tarjeta?')) return;
        try {
            await API.deletePaymentMethod(Auth.getUser().id, cardId);
            App.showToast('Tarjeta eliminada', 'info');
            await this.loadCards();
        } catch (e) {
            App.showToast(e.message || 'Error al eliminar tarjeta', 'error');
        }
    }
};

