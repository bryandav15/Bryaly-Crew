/**
 * Modulo de carrito de compras y checkout (pago).
 * Aqui se valida:
 * - Direccion de entrega (calle, numero, codigo postal de 5 digitos y telefono de 10 digitos)
 * - Tarjeta de pago (15-16 digitos, fecha de expiracion mayor al mes actual y CVV de 3 digitos)
 * Al confirmar la compra, se descuenta el stock y se guarda la orden en MySQL.
 */
const Cart = {
    cartData: {
        items: [],
        subtotal: 0,
        shippingFee: 0,
        total: 0,
        totalItems: 0
    },
    userAddresses: [],
    userCards: [],

    init() {
        this.bindEvents();
        if (Auth.isLoggedIn() && !Auth.isAdmin()) {
            this.refreshCart();
        }
    },

    bindEvents() {
        document.getElementById('cart-toggle-btn')?.addEventListener('click', () => this.openCartDrawer());
        document.getElementById('cart-close-btn')?.addEventListener('click', () => this.closeCartDrawer());
        document.getElementById('cart-overlay')?.addEventListener('click', () => this.closeCartDrawer());
        document.getElementById('btn-proceed-checkout')?.addEventListener('click', () => this.openCheckoutModal());
        document.getElementById('btn-confirm-order')?.addEventListener('click', () => this.submitCheckout());
    },

    openCartDrawer() {
        if (!Auth.isLoggedIn()) {
            App.openAuthModal('login');
            App.showToast('Inicia sesion para ver tu carrito', 'info');
            return;
        }
        this.refreshCart();
        document.getElementById('cart-drawer')?.classList.add('open');
        document.getElementById('cart-overlay')?.classList.add('open');
    },

    closeCartDrawer() {
        document.getElementById('cart-drawer')?.classList.remove('open');
        document.getElementById('cart-overlay')?.classList.remove('open');
    },

    async refreshCart() {
        if (!Auth.isLoggedIn() || Auth.isAdmin()) {
            this.updateBadge(0);
            return;
        }

        try {
            const res = await API.getCart(Auth.getUser().id);
            this.cartData = res.data || { items: [], subtotal: 0, shippingFee: 0, total: 0, totalItems: 0 };
            this.renderCart();
            this.updateBadge(this.cartData.totalItems);
        } catch (e) {
            console.error('Error actualizando carrito:', e);
        }
    },

    updateBadge(count) {
        const badges = document.querySelectorAll('.cart-count-badge');
        badges.forEach(b => {
            b.textContent = count;
            b.style.display = count > 0 ? 'inline-block' : 'none';
        });
    },

    renderCart() {
        const container = document.getElementById('cart-items-container');
        const subtotalEl = document.getElementById('cart-subtotal');
        const shippingEl = document.getElementById('cart-shipping');
        const totalEl = document.getElementById('cart-total');
        const checkoutBtn = document.getElementById('btn-proceed-checkout');

        if (!container) return;

        if (!this.cartData.items || this.cartData.items.length === 0) {
            container.innerHTML = `
                <div class="text-center py-5">
                    <span class="material-icons-outlined fs-1 text-muted mb-2">shopping_bag</span>
                    <h6 class="fw-bold">Tu carrito esta vacio</h6>
                    <p class="small text-muted">Agrega prendas desde el catalogo para continuar.</p>
                </div>
            `;
            if (subtotalEl) subtotalEl.textContent = '$0.00 MXN';
            if (shippingEl) shippingEl.textContent = '$0.00 MXN';
            if (totalEl) totalEl.textContent = '$0.00 MXN';
            if (checkoutBtn) checkoutBtn.disabled = true;
            return;
        }

        if (checkoutBtn) checkoutBtn.disabled = false;
        if (subtotalEl) subtotalEl.textContent = `$${parseFloat(this.cartData.subtotal).toFixed(2)} MXN`;
        if (shippingEl) {
            const ship = parseFloat(this.cartData.shippingFee);
            shippingEl.textContent = ship === 0 ? 'GRATIS' : `$${ship.toFixed(2)} MXN`;
        }
        if (totalEl) totalEl.textContent = `$${parseFloat(this.cartData.total).toFixed(2)} MXN`;

        let html = '';
        this.cartData.items.forEach(item => {
            html += `
                <div class="d-flex gap-3 pb-3 mb-3 border-bottom" id="cart-item-${item.id}">
                    <img src="${App.escapeHtml(item.productImageUrl || '/img/placeholder.svg')}" onerror="this.src='/img/placeholder.svg'" alt="${App.escapeHtml(item.productName)}" class="cart-item-img">
                    <div class="flex-grow-1">
                        <div class="fw-semibold small">${App.escapeHtml(item.productName)}</div>
                        <div class="d-flex gap-1 my-1">
                            <span class="badge bg-light text-dark border">Talla: ${App.escapeHtml(item.selectedSize || 'M')}</span>
                            <span class="badge bg-light text-dark border">${App.escapeHtml(item.selectedColor || 'Estandar')}</span>
                        </div>
                        <div class="fw-bold small mb-2">$${parseFloat(item.unitPrice).toFixed(2)} MXN</div>

                        <div class="d-flex align-items-center justify-content-between">
                            <div class="btn-group btn-group-sm" role="group">
                                <button type="button" class="btn btn-outline-secondary" onclick="Cart.updateQuantity(${item.id}, ${item.quantity - 1})">
                                    <span class="material-icons-outlined fs-6">remove</span>
                                </button>
                                <span class="btn btn-outline-secondary disabled text-dark fw-bold">${item.quantity}</span>
                                <button type="button" class="btn btn-outline-secondary" onclick="Cart.updateQuantity(${item.id}, ${item.quantity + 1})" ${item.quantity >= item.availableStock ? 'disabled' : ''}>
                                    <span class="material-icons-outlined fs-6">add</span>
                                </button>
                            </div>
                            <button type="button" class="btn btn-sm btn-link text-danger text-decoration-none p-0" onclick="Cart.removeItem(${item.id})">
                                <span class="material-icons-outlined fs-5">delete_outline</span>
                            </button>
                        </div>
                    </div>
                </div>
            `;
        });

        container.innerHTML = html;
    },

    async updateQuantity(itemId, newQty) {
        if (!Auth.isLoggedIn()) return;
        try {
            const res = await API.updateCartItem(Auth.getUser().id, itemId, newQty);
            this.cartData = res.data;
            this.renderCart();
            this.updateBadge(this.cartData.totalItems);
        } catch (e) {
            App.showToast(e.message || 'Error al actualizar cantidad', 'error');
        }
    },

    async removeItem(itemId) {
        if (!Auth.isLoggedIn()) return;
        try {
            const res = await API.removeCartItem(Auth.getUser().id, itemId);
            this.cartData = res.data;
            this.renderCart();
            this.updateBadge(this.cartData.totalItems);
            App.showToast('Producto eliminado del carrito', 'info');
        } catch (e) {
            App.showToast(e.message || 'Error al quitar producto', 'error');
        }
    },

    async openCheckoutModal() {
        if (!Auth.isLoggedIn()) {
            this.closeCartDrawer();
            App.openAuthModal('login');
            return;
        }
        if (this.cartData.items.length === 0) {
            App.showToast('Tu carrito esta vacio', 'warning');
            return;
        }

        this.closeCartDrawer();

        // Cargar direcciones y tarjetas guardadas del cliente
        try {
            const [addrRes, cardRes] = await Promise.all([
                API.getAddresses(Auth.getUser().id),
                API.getPaymentMethods(Auth.getUser().id)
            ]);
            this.userAddresses = addrRes.data || [];
            this.userCards = cardRes.data || [];
            this.renderAddressSelector();
            this.renderCardSelector();
        } catch (e) {
            console.error('Error cargando datos de checkout:', e);
        }

        const cvvInput = document.getElementById('checkout-cardcvv');
        if (cvvInput) cvvInput.value = '';

        const summaryEl = document.getElementById('checkout-order-summary');
        if (summaryEl) {
            summaryEl.innerHTML = `
                <div class="border rounded p-3 bg-light">
                    <div class="d-flex justify-content-between small mb-1">
                        <span>Prendas (${this.cartData.totalItems}):</span>
                        <span>$${parseFloat(this.cartData.subtotal).toFixed(2)} MXN</span>
                    </div>
                    <div class="d-flex justify-content-between small mb-2">
                        <span>Envio:</span>
                        <span>${this.cartData.shippingFee == 0 ? 'GRATIS' : '$' + parseFloat(this.cartData.shippingFee).toFixed(2) + ' MXN'}</span>
                    </div>
                    <div class="d-flex justify-content-between fw-bold border-top pt-2">
                        <span>Total a Pagar:</span>
                        <span class="text-dark">$${parseFloat(this.cartData.total).toFixed(2)} MXN</span>
                    </div>
                </div>
            `;
        }

        App.openModal('checkout-modal');
    },

    renderAddressSelector() {
        const container = document.getElementById('checkout-addresses-list');
        const newRadio = document.getElementById('checkout-addr-new-radio');
        const newFields = document.getElementById('checkout-new-address-fields');
        if (!container) return;

        if (this.userAddresses.length === 0) {
            container.innerHTML = '<div class="alert alert-warning small mb-2">No tienes direcciones guardadas. Captura tu direccion de entrega abajo.</div>';
            if (newRadio) newRadio.checked = true;
            newFields?.classList.remove('d-none');
            return;
        }

        let html = '';
        this.userAddresses.forEach((addr, idx) => {
            const isChecked = addr.isDefault || idx === 0;
            const numTxt = addr.streetNumber ? ` #${addr.streetNumber}` : '';
            html += `
                <label class="selectable-card-radio ${isChecked ? 'selected' : ''}">
                    <input class="form-check-input mt-1" type="radio" name="checkout-address" value="${addr.id}" ${isChecked ? 'checked' : ''} onchange="Cart.onAddressRadioChange(this)">
                    <div class="small">
                        <div class="fw-bold text-dark">${App.escapeHtml(addr.alias)} ${addr.isDefault ? '<span class="badge bg-dark ms-1">Predeterminada</span>' : ''}</div>
                        <div>${App.escapeHtml(addr.recipientName)}</div>
                        <div class="text-muted">${App.escapeHtml(addr.street)}${App.escapeHtml(numTxt)}${addr.colony ? ', Col. ' + App.escapeHtml(addr.colony) : ''}</div>
                        <div class="text-muted">${App.escapeHtml(addr.city)}, ${App.escapeHtml(addr.state)} C.P. ${App.escapeHtml(addr.postalCode)} | Tel: ${App.escapeHtml(addr.phone || 'N/A')}</div>
                    </div>
                </label>
            `;
        });

        container.innerHTML = html;
        if (newRadio) newRadio.checked = false;
        newFields?.classList.add('d-none');
    },

    onAddressRadioChange(radio) {
        document.querySelectorAll('#checkout-addresses-list .selectable-card-radio').forEach(c => c.classList.remove('selected'));
        radio.closest('.selectable-card-radio')?.classList.add('selected');

        const newFields = document.getElementById('checkout-new-address-fields');
        if (radio.value === 'new') {
            newFields?.classList.remove('d-none');
        } else {
            newFields?.classList.add('d-none');
        }
    },

    renderCardSelector() {
        const container = document.getElementById('checkout-cards-list');
        const newRadio = document.getElementById('checkout-card-new-radio');
        const newFields = document.getElementById('checkout-new-card-fields');
        if (!container) return;

        if (this.userCards.length === 0) {
            container.innerHTML = '<div class="alert alert-warning small mb-2">No tienes tarjetas guardadas. Ingresa una nueva tarjeta abajo.</div>';
            if (newRadio) newRadio.checked = true;
            newFields?.classList.remove('d-none');
            return;
        }

        let html = '';
        this.userCards.forEach((pm, idx) => {
            const isChecked = idx === 0;
            html += `
                <label class="selectable-card-radio ${isChecked ? 'selected' : ''}">
                    <input class="form-check-input mt-1" type="radio" name="checkout-card" value="${pm.id}" ${isChecked ? 'checked' : ''} onchange="Cart.onCardRadioChange(this)">
                    <div class="small">
                        <div class="fw-bold text-dark">${App.escapeHtml(pm.brand)} terminada en **** ${App.escapeHtml(pm.last4Digits)}</div>
                        <div class="text-muted">Titular: ${App.escapeHtml(pm.cardHolder)} | Expira: ${App.escapeHtml(pm.expMonth)}/${App.escapeHtml(pm.expYear)}</div>
                    </div>
                </label>
            `;
        });

        container.innerHTML = html;
        if (newRadio) newRadio.checked = false;
        newFields?.classList.add('d-none');
    },

    onCardRadioChange(radio) {
        document.querySelectorAll('#checkout-cards-list .selectable-card-radio').forEach(c => c.classList.remove('selected'));
        radio.closest('.selectable-card-radio')?.classList.add('selected');

        const newFields = document.getElementById('checkout-new-card-fields');
        if (radio.value === 'new') {
            newFields?.classList.remove('d-none');
        } else {
            newFields?.classList.add('d-none');
        }
    },

    // Valida que MM/AA sea mayor al mes y anio actual
    validateCardExpiration(expStr) {
        const parts = (expStr || '').trim().split('/');
        if (parts.length !== 2) return false;
        const month = parseInt(parts[0], 10);
        const yearRaw = parts[1].trim();
        if (isNaN(month) || month < 1 || month > 12 || !/^\d{2,4}$/.test(yearRaw)) return false;

        const year = yearRaw.length === 2 ? 2000 + parseInt(yearRaw, 10) : parseInt(yearRaw, 10);
        const now = new Date();
        const curYear = now.getFullYear();
        const curMonth = now.getMonth() + 1;

        return year > curYear || (year === curYear && month > curMonth);
    },

    async submitCheckout() {
        if (!Auth.isLoggedIn()) return;

        const selectedAddr = document.querySelector('input[name="checkout-address"]:checked');
        const selectedCard = document.querySelector('input[name="checkout-card"]:checked');
        const cvv = document.getElementById('checkout-cardcvv')?.value.trim() || '';
        const confirmBtn = document.getElementById('btn-confirm-order');

        const payload = { cvv };

        // 1. Validacion de direccion de entrega
        if (selectedAddr && selectedAddr.value !== 'new') {
            payload.addressId = parseInt(selectedAddr.value, 10);
        } else {
            const recipient = document.getElementById('checkout-addr-recipient')?.value.trim() || '';
            const phone = (document.getElementById('checkout-addr-phone')?.value || '').replace(/[\s-]+/g, '');
            const street = document.getElementById('checkout-addr-street')?.value.trim() || '';
            const streetNumber = document.getElementById('checkout-addr-number')?.value.trim() || '';
            const colony = document.getElementById('checkout-addr-colony')?.value.trim() || '';
            const city = document.getElementById('checkout-addr-city')?.value.trim() || '';
            const state = document.getElementById('checkout-addr-state')?.value.trim() || '';
            const cp = document.getElementById('checkout-addr-cp')?.value.trim() || '';
            const saveAddress = document.getElementById('checkout-save-address')?.checked || false;

            if (!recipient || street.length < 2 || !streetNumber || !city || !state) {
                App.showToast('Completa calle, numero, ciudad, estado y destinatario', 'warning');
                return;
            }
            if (!/^\d{5}$/.test(cp)) {
                App.showToast('El codigo postal debe tener exactamente 5 digitos numericos', 'warning');
                return;
            }
            if (!/^\d{10}$/.test(phone)) {
                App.showToast('El numero de contacto debe tener exactamente 10 digitos numericos', 'warning');
                return;
            }

            payload.customRecipientName = recipient;
            payload.customPhone = phone;
            payload.customStreet = street;
            payload.customStreetNumber = streetNumber;
            payload.customColony = colony;
            payload.customCity = city;
            payload.customState = state;
            payload.customPostalCode = cp;
            payload.saveAddress = saveAddress;
        }

        // 2. Validacion de CVV de 3 digitos
        if (!/^\d{3}$/.test(cvv)) {
            App.showToast('El CVV debe tener exactamente 3 digitos numericos', 'warning');
            return;
        }

        // 3. Validacion de tarjeta guardada o tarjeta nueva
        if (selectedCard && selectedCard.value !== 'new') {
            payload.paymentMethodId = parseInt(selectedCard.value, 10);
        } else {
            const cardHolder = document.getElementById('checkout-cardholder')?.value.trim() || '';
            const cardNumber = (document.getElementById('checkout-cardnumber')?.value || '').replace(/[\s-]+/g, '');
            const expDate = document.getElementById('checkout-cardexp')?.value.trim() || '';
            const saveCard = document.getElementById('checkout-save-card')?.checked || false;

            if (cardHolder.length < 3) {
                App.showToast('Ingresa el nombre del titular de la tarjeta', 'warning');
                return;
            }
            if (!/^\d{15,16}$/.test(cardNumber) || /^0+$/.test(cardNumber)) {
                App.showToast('El numero de tarjeta debe tener entre 15 y 16 digitos numericos', 'warning');
                return;
            }
            if (!this.validateCardExpiration(expDate)) {
                App.showToast('La fecha de expiracion (MM/AA) debe ser mayor al mes actual', 'warning');
                return;
            }

            payload.cardHolder = cardHolder;
            payload.cardNumber = cardNumber;
            payload.expDate = expDate;
            payload.saveCard = saveCard;
        }

        if (confirmBtn) {
            confirmBtn.disabled = true;
            confirmBtn.textContent = 'Procesando compra...';
        }

        try {
            const res = await API.checkout(Auth.getUser().id, payload);
            const order = res.data;

            App.closeModal('checkout-modal');
            await this.refreshCart();
            // Refrescar catalogo para ver reflejada la reduccion de stock
            Products.loadCatalog();

            App.showToast(`Compra guardada. Guia: ${order.trackingNumber}`, 'success');

            Tracking.selectedTrackingNumber = order.trackingNumber;
            App.navigateTo('tracking', { track: order.trackingNumber });
        } catch (e) {
            App.showToast(e.message || 'Error al confirmar compra', 'error');
        } finally {
            if (confirmBtn) {
                confirmBtn.disabled = false;
                confirmBtn.textContent = 'Confirmar Compra';
            }
        }
    }
};

