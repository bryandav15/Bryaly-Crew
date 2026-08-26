/**
 * Cart & Checkout Module
 * Handles cart drawer, item calculations, address selection (3 saved addresses) and checkout.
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

    init() {
        this.bindEvents();
        if (Auth.isLoggedIn()) {
            this.refreshCart();
        }
    },

    bindEvents() {
        const cartToggleBtn = document.getElementById('cart-toggle-btn');
        const cartCloseBtn = document.getElementById('cart-close-btn');
        const cartOverlay = document.getElementById('cart-overlay');
        const checkoutBtn = document.getElementById('btn-proceed-checkout');

        if (cartToggleBtn) {
            cartToggleBtn.addEventListener('click', () => this.openCartDrawer());
        }

        if (cartCloseBtn) {
            cartCloseBtn.addEventListener('click', () => this.closeCartDrawer());
        }

        if (cartOverlay) {
            cartOverlay.addEventListener('click', () => this.closeCartDrawer());
        }

        if (checkoutBtn) {
            checkoutBtn.addEventListener('click', () => this.openCheckoutModal());
        }

        // Checkout submit button
        const confirmOrderBtn = document.getElementById('btn-confirm-order');
        if (confirmOrderBtn) {
            confirmOrderBtn.addEventListener('click', () => this.submitCheckout());
        }
    },

    openCartDrawer() {
        if (!Auth.isLoggedIn()) {
            App.openAuthModal('login');
            App.showToast('Inicia sesión para ver tu carrito de compras', 'info');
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
        if (!Auth.isLoggedIn()) {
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
            b.style.display = count > 0 ? 'inline-flex' : 'none';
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
                <div class="empty-cart-state">
                    <div class="empty-icon-box">0</div>
                    <h4>Tu carrito está vacío</h4>
                    <p>Explora nuestras prendas y encuentra tu estilo.</p>
                    <button class="btn btn-outline btn-sm" onclick="Cart.closeCartDrawer(); App.navigateTo('catalog');">Ver catálogo</button>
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
                <div class="cart-item" id="cart-item-${item.id}">
                    <img src="${App.escapeHtml(item.productImageUrl || '')}" alt="${App.escapeHtml(item.productName)}" class="cart-item-img">
                    <div class="cart-item-details">
                        <div class="cart-item-title">${App.escapeHtml(item.productName)}</div>
                        <div class="cart-item-variants">
                            <span class="badge badge-sm badge-pill">Talla: ${App.escapeHtml(item.selectedSize || 'M')}</span>
                            <span class="badge badge-sm badge-pill">${App.escapeHtml(item.selectedColor || 'Estándar')}</span>
                        </div>
                        <div class="cart-item-price">$${parseFloat(item.unitPrice).toFixed(2)} MXN</div>
                        
                        <div class="cart-item-controls">
                            <div class="qty-stepper">
                                <button type="button" class="btn-qty-minus" onclick="Cart.updateQuantity(${item.id}, ${item.quantity - 1})" title="Disminuir">-</button>
                                <span class="qty-num">${item.quantity}</span>
                                <button type="button" class="btn-qty-plus" onclick="Cart.updateQuantity(${item.id}, ${item.quantity + 1})" title="Aumentar" ${item.quantity >= item.availableStock ? 'disabled' : ''}>+</button>
                            </div>
                            <button class="btn-remove-item" onclick="Cart.removeItem(${item.id})" title="Eliminar del carrito" id="btn-del-cart-${item.id}">
                                Quitar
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
            App.showToast('Prenda eliminada del carrito', 'info');
        } catch (e) {
            App.showToast(e.message || 'Error al remover prenda', 'error');
        }
    },

    async openCheckoutModal() {
        if (!Auth.isLoggedIn()) {
            this.closeCartDrawer();
            App.openAuthModal('login');
            return;
        }

        if (this.cartData.items.length === 0) {
            App.showToast('El carrito está vacío', 'warning');
            return;
        }

        this.closeCartDrawer();

        // Load 3 addresses for user
        try {
            const res = await API.getAddresses(Auth.getUser().id);
            this.userAddresses = res.data || [];
            this.renderAddressSelector();
        } catch (e) {
            console.error('Error cargando direcciones:', e);
        }

        // Render Checkout Summary
        const summaryEl = document.getElementById('checkout-order-summary');
        if (summaryEl) {
            summaryEl.innerHTML = `
                <div class="checkout-summary-box">
                    <div class="checkout-summary-row"><span>Prendas (${this.cartData.totalItems}):</span> <span>$${parseFloat(this.cartData.subtotal).toFixed(2)} MXN</span></div>
                    <div class="checkout-summary-row"><span>Costo de Envío:</span> <span>${this.cartData.shippingFee == 0 ? 'GRATIS' : '$' + parseFloat(this.cartData.shippingFee).toFixed(2) + ' MXN'}</span></div>
                    <div class="checkout-summary-row total"><span>Total a Pagar:</span> <span class="highlight">$${parseFloat(this.cartData.total).toFixed(2)} MXN</span></div>
                </div>
            `;
        }

        App.openModal('checkout-modal');
    },

    renderAddressSelector() {
        const container = document.getElementById('checkout-addresses-list');
        if (!container) return;

        if (this.userAddresses.length === 0) {
            container.innerHTML = `
                <div class="alert alert-warning">
                    No tienes direcciones registradas. Ingresa una nueva abajo:
                </div>
            `;
            return;
        }

        let html = '';
        this.userAddresses.forEach((addr, idx) => {
            const isChecked = addr.isDefault || idx === 0;
            html += `
                <label class="address-card-radio ${isChecked ? 'selected' : ''}" id="addr-card-${addr.id}">
                    <input type="radio" name="checkout-address" value="${addr.id}" ${isChecked ? 'checked' : ''} onchange="Cart.onAddressRadioChange(this)">
                    <div class="address-content">
                        <div class="address-alias-badge">${App.escapeHtml(addr.alias)} ${addr.isDefault ? '<span class="badge badge-sm badge-info">Predeterminada</span>' : ''}</div>
                        <div class="address-recipient"><strong>${App.escapeHtml(addr.recipientName)}</strong></div>
                        <div class="address-street">${App.escapeHtml(addr.street)}${addr.colony ? ', Col. ' + App.escapeHtml(addr.colony) : ''}</div>
                        <div class="address-city">${App.escapeHtml(addr.city)}, ${App.escapeHtml(addr.state)} C.P. ${App.escapeHtml(addr.postalCode)}</div>
                        <div class="address-phone">Tel: ${App.escapeHtml(addr.phone || 'No especificado')}</div>
                    </div>
                </label>
            `;
        });

        container.innerHTML = html;
    },

    onAddressRadioChange(radio) {
        document.querySelectorAll('.address-card-radio').forEach(c => c.classList.remove('selected'));
        radio.closest('.address-card-radio')?.classList.add('selected');
    },

    async submitCheckout() {
        if (!Auth.isLoggedIn()) return;

        const selectedAddrRadio = document.querySelector('input[name="checkout-address"]:checked');
        const customAddrInput = document.getElementById('checkout-custom-address');
        const cardHolderInput = document.getElementById('checkout-cardholder');
        const cardNumberInput = document.getElementById('checkout-cardnumber');
        const cardExpInput = document.getElementById('checkout-cardexp');
        const cardCvvInput = document.getElementById('checkout-cardcvv');
        const confirmBtn = document.getElementById('btn-confirm-order');

        let addressId = selectedAddrRadio ? parseInt(selectedAddrRadio.value, 10) : null;
        let customAddress = customAddrInput ? customAddrInput.value.trim() : '';

        if (!addressId && !customAddress) {
            App.showToast('Por favor selecciona una de tus direcciones de envío', 'warning');
            return;
        }

        const cardHolder = cardHolderInput?.value.trim() || 'TITULAR DE TARJETA';
        const cardNumber = cardNumberInput?.value.trim() || '4242 4242 4242 4242';

        if (confirmBtn) {
            confirmBtn.disabled = true;
            confirmBtn.innerHTML = '<span class="spinner-sm"></span> Procesando pedido...';
        }

        try {
            const res = await API.checkout(Auth.getUser().id, {
                addressId,
                customAddress: customAddress || null,
                cardHolder,
                cardNumber,
                expDate: cardExpInput?.value || '12/28',
                cvv: cardCvvInput?.value || '123'
            });

            const order = res.data;
            App.closeModal('checkout-modal');
            await this.refreshCart();

            App.showToast('Compra confirmada con éxito. Guía: ' + order.trackingNumber, 'success');
            
            // Navigate directly to Tracking view with the new order!
            Tracking.selectedTrackingNumber = order.trackingNumber;
            App.navigateTo('tracking', { track: order.trackingNumber });
        } catch (e) {
            App.showToast(e.message || 'Error al procesar el pedido', 'error');
        } finally {
            if (confirmBtn) {
                confirmBtn.disabled = false;
                confirmBtn.innerHTML = 'Confirmar y Pagar';
            }
        }
    }
};
