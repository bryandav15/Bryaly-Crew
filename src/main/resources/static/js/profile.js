/**
 * Profile & Addresses Management Module
 * Autonomous user management: edit personal data, manage 3 shipping addresses and payment methods.
 */
const Profile = {
    addresses: [],

    init() {
        this.bindEvents();
    },

    bindEvents() {
        const updateProfileBtn = document.getElementById('btn-save-profile');
        if (updateProfileBtn) {
            updateProfileBtn.addEventListener('click', () => this.saveProfile());
        }

        const addAddressBtn = document.getElementById('btn-add-new-address');
        if (addAddressBtn) {
            addAddressBtn.addEventListener('click', () => this.openAddressModal());
        }

        const saveAddressBtn = document.getElementById('btn-save-address-modal');
        if (saveAddressBtn) {
            saveAddressBtn.addEventListener('click', () => this.saveAddressModal());
        }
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

            await this.loadAddresses();
        } catch (e) {
            App.showToast('Error cargando perfil', 'error');
        }
    },

    async saveProfile() {
        if (!Auth.isLoggedIn()) return;

        const fullName = document.getElementById('profile-input-name')?.value.trim();
        const phone = document.getElementById('profile-input-phone')?.value.trim();
        const password = document.getElementById('profile-input-pass')?.value.trim();

        if (!fullName) {
            App.showToast('El nombre completo es requerido', 'warning');
            return;
        }

        const payload = { fullName, phone };
        if (password) {
            payload.password = password;
        }

        try {
            const res = await API.updateProfile(Auth.getUser().id, payload);
            Auth.currentUser.fullName = res.data.fullName;
            Auth.currentUser.phone = res.data.phone;
            localStorage.setItem('fakeshop_user', JSON.stringify(Auth.currentUser));
            Auth.updateNavAuthUI();
            App.showToast('Perfil actualizado correctamente', 'success');
        } catch (e) {
            App.showToast(e.message || 'Error al actualizar perfil', 'error');
        }
    },

    async loadAddresses() {
        if (!Auth.isLoggedIn()) return;

        const container = document.getElementById('profile-addresses-grid');
        const countBadge = document.getElementById('address-count-badge');
        const addBtn = document.getElementById('btn-add-new-address');
        if (!container) return;

        container.innerHTML = '<div class="loading-spinner"><div class="spinner"></div><p>Cargando direcciones...</p></div>';

        try {
            const res = await API.getAddresses(Auth.getUser().id);
            this.addresses = res.data || [];

            if (countBadge) {
                countBadge.textContent = `${this.addresses.length} de 3 registradas`;
            }

            if (addBtn) {
                addBtn.style.display = this.addresses.length >= 3 ? 'none' : 'inline-flex';
            }

            if (this.addresses.length === 0) {
                container.innerHTML = `
                    <div class="empty-state">
                        <p>No tienes direcciones guardadas. Agrega una para agilizar tus compras.</p>
                    </div>
                `;
                return;
            }

            let html = '';
            this.addresses.forEach(addr => {
                html += `
                    <div class="address-manage-card" id="addr-manage-${addr.id}">
                        <div class="address-manage-header">
                            <div class="address-manage-alias">
                                <strong>${App.escapeHtml(addr.alias)}</strong>
                                ${addr.isDefault ? '<span class="badge badge-success badge-sm">Predeterminada</span>' : ''}
                            </div>
                            <button class="btn btn-sm btn-outline text-danger" onclick="Profile.deleteAddress(${addr.id})" title="Eliminar">Eliminar</button>
                        </div>
                        <div class="address-manage-body">
                            <p><strong>Destinatario:</strong> ${App.escapeHtml(addr.recipientName)}</p>
                            <p>${App.escapeHtml(addr.street)}${addr.colony ? ', Col. ' + App.escapeHtml(addr.colony) : ''}</p>
                            <p>${App.escapeHtml(addr.city)}, ${App.escapeHtml(addr.state)} C.P. ${App.escapeHtml(addr.postalCode)}</p>
                            <p>${App.escapeHtml(addr.country)} · Tel: ${App.escapeHtml(addr.phone || 'N/A')}</p>
                        </div>
                    </div>
                `;
            });

            container.innerHTML = html;
        } catch (e) {
            container.innerHTML = '<p class="text-danger">Error al cargar direcciones.</p>';
        }
    },

    openAddressModal() {
        if (this.addresses.length >= 3) {
            App.showToast('Has alcanzado el límite máximo de 3 direcciones', 'warning');
            return;
        }
        document.getElementById('address-form-modal')?.reset();
        App.openModal('address-modal');
    },

    async saveAddressModal() {
        if (!Auth.isLoggedIn()) return;

        const alias = document.getElementById('addr-input-alias')?.value.trim();
        const recipientName = document.getElementById('addr-input-recipient')?.value.trim();
        const street = document.getElementById('addr-input-street')?.value.trim();
        const colony = document.getElementById('addr-input-colony')?.value.trim();
        const city = document.getElementById('addr-input-city')?.value.trim();
        const state = document.getElementById('addr-input-state')?.value.trim();
        const postalCode = document.getElementById('addr-input-cp')?.value.trim();
        const country = document.getElementById('addr-input-country')?.value.trim();
        const phone = document.getElementById('addr-input-phone')?.value.trim();
        const isDefault = document.getElementById('addr-input-default')?.checked;

        if (!alias || !recipientName || !street || !city || !state || !postalCode || !country) {
            App.showToast('Por favor completa todos los campos requeridos', 'warning');
            return;
        }

        const payload = {
            alias,
            recipientName,
            street,
            colony,
            city,
            state,
            postalCode,
            country,
            phone,
            isDefault
        };

        try {
            await API.createAddress(Auth.getUser().id, payload);
            App.closeModal('address-modal');
            App.showToast('Dirección de envío agregada con éxito', 'success');
            await this.loadAddresses();
        } catch (e) {
            App.showToast(e.message || 'Error al guardar dirección', 'error');
        }
    },

    async deleteAddress(addressId) {
        if (!confirm('¿Deseas eliminar esta dirección de envío?')) return;
        try {
            await API.deleteAddress(Auth.getUser().id, addressId);
            App.showToast('Dirección eliminada', 'info');
            await this.loadAddresses();
        } catch (e) {
            App.showToast(e.message || 'Error al eliminar dirección', 'error');
        }
    }
};
