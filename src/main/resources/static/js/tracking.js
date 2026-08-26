/**
 * Tracking & Shipping Simulation Module
 * Visualizes 3 states (EN_ESPERA -> ENVIADO -> ENTREGADO) with interactive stepper,
 * live polling for background cron progression, and unlocking review section when ENTREGADO.
 */
const Tracking = {
    selectedTrackingNumber: null,
    currentOrder: null,
    pollingInterval: null,

    init() {
        this.bindEvents();
    },

    bindEvents() {
        const searchBtn = document.getElementById('btn-search-tracking');
        const input = document.getElementById('tracking-search-input');
        const advanceBtn = document.getElementById('btn-advance-simulation');

        if (searchBtn) {
            searchBtn.addEventListener('click', () => {
                const query = input?.value.trim();
                if (query) {
                    this.loadTracking(query);
                } else {
                    App.showToast('Ingresa un número de guía para rastrear', 'warning');
                }
            });
        }

        if (input) {
            input.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    const query = input.value.trim();
                    if (query) this.loadTracking(query);
                }
            });
        }

        if (advanceBtn) {
            advanceBtn.addEventListener('click', () => this.advanceSimulation());
        }
    },

    async loadTracking(trackingNumber) {
        this.stopPolling();
        this.selectedTrackingNumber = trackingNumber;
        App.updateUrlParams({ track: trackingNumber });

        const container = document.getElementById('tracking-result-card');
        const input = document.getElementById('tracking-search-input');
        if (input) input.value = trackingNumber;
        if (!container) return;

        container.innerHTML = '<div class="loading-spinner"><div class="spinner"></div><p>Buscando paquete en el sistema de logística...</p></div>';

        try {
            const res = await API.trackOrder(trackingNumber);
            this.currentOrder = res.data;
            this.renderTrackingCard();

            // If order is still in transit, poll for cron updates every 8s
            if (this.currentOrder.status !== 'ENTREGADO') {
                this.startPolling(trackingNumber);
            }
        } catch (e) {
            container.innerHTML = `
                <div class="empty-state">
                    <div class="empty-icon-box">TRK</div>
                    <h3>Número de guía no encontrado</h3>
                    <p>${App.escapeHtml(e.message || 'Verifica que el código de rastreo esté escrito correctamente.')}</p>
                    <p class="text-muted"><small>Ejemplo de prueba: <code>FS-TRACK-DEMO-ENTREGADO</code></small></p>
                </div>
            `;
        }
    },

    startPolling(trackingNumber) {
        this.stopPolling();
        this.pollingInterval = setInterval(async () => {
            try {
                const res = await API.trackOrder(trackingNumber);
                const updated = res.data;
                if (updated.status !== this.currentOrder.status) {
                    App.showToast(`Actualización de envío: Estado cambiado a ${updated.status}`, 'info');
                    this.currentOrder = updated;
                    this.renderTrackingCard();
                    if (updated.status === 'ENTREGADO') {
                        this.stopPolling();
                    }
                }
            } catch (e) {
                // Ignore silent polling error
            }
        }, 8000);
    },

    stopPolling() {
        if (this.pollingInterval) {
            clearInterval(this.pollingInterval);
            this.pollingInterval = null;
        }
    },

    async advanceSimulation() {
        if (!this.currentOrder) return;
        try {
            const res = await API.advanceOrderSimulation(this.currentOrder.id);
            this.currentOrder = res.data;
            this.renderTrackingCard();
            App.showToast(`Estado avanzado a: ${this.currentOrder.status}`, 'success');
        } catch (e) {
            App.showToast(e.message || 'Error al avanzar simulación', 'error');
        }
    },

    renderTrackingCard() {
        const container = document.getElementById('tracking-result-card');
        if (!container || !this.currentOrder) return;

        const order = this.currentOrder;
        const status = order.status; // EN_ESPERA, ENVIADO, ENTREGADO

        let step1Class = 'completed';
        let step2Class = status === 'ENVIADO' || status === 'ENTREGADO' ? 'completed' : (status === 'EN_ESPERA' ? 'active' : '');
        let step3Class = status === 'ENTREGADO' ? 'completed' : (status === 'ENVIADO' ? 'active' : '');

        let statusBadgeText = 'En Espera';
        let statusBadgeClass = 'badge-warning';
        if (status === 'ENVIADO') {
            statusBadgeText = 'Enviado / En Camino';
            statusBadgeClass = 'badge-info';
        } else if (status === 'ENTREGADO') {
            statusBadgeText = 'Entregado con Éxito';
            statusBadgeClass = 'badge-success';
        }

        let itemsHtml = '';
        order.items.forEach(item => {
            itemsHtml += `
                <div class="tracking-item-row">
                    <img src="${App.escapeHtml(item.productImageUrl || '')}" alt="${App.escapeHtml(item.productName)}" class="tracking-item-img">
                    <div class="tracking-item-info">
                        <strong>${App.escapeHtml(item.productName)}</strong>
                        <div class="text-muted">Talla: ${App.escapeHtml(item.size || 'M')} · Cantidad: ${item.quantity} · $${parseFloat(item.unitPrice).toFixed(2)} MXN</div>
                    </div>
                    ${status === 'ENTREGADO' ? `
                        <button class="btn btn-sm btn-primary" onclick="Reviews.openReviewModal(${order.id}, ${item.productId}, '${App.escapeHtml(item.productName)}')">
                            Calificar y Reseñar
                        </button>
                    ` : `
                        <span class="badge badge-outline" title="La calificación se desbloquea al entregarse el paquete">Calificación disponible al entregar</span>
                    `}
                </div>
            `;
        });

        container.innerHTML = `
            <div class="tracking-header">
                <div>
                    <span class="text-muted">Número de Guía:</span>
                    <h3 class="tracking-number-code">${App.escapeHtml(order.trackingNumber)}</h3>
                </div>
                <div class="tracking-status-badge">
                    <span class="badge ${statusBadgeClass}">${statusBadgeText}</span>
                </div>
            </div>

            <!-- Stepper Progress -->
            <div class="tracking-stepper">
                <div class="stepper-track">
                    <div class="stepper-fill ${status === 'ENVIADO' ? 'half' : (status === 'ENTREGADO' ? 'full' : 'start')}"></div>
                </div>
                
                <div class="stepper-step ${step1Class}">
                    <div class="step-circle">1</div>
                    <div class="step-label">
                        <strong>1. En Espera</strong>
                        <span>Almacén / Preparación</span>
                        <small class="step-time">${App.formatDate(order.createdAt)}</small>
                    </div>
                </div>

                <div class="stepper-step ${step2Class}">
                    <div class="step-circle">2</div>
                    <div class="step-label">
                        <strong>2. Enviado</strong>
                        <span>En ruta con ${App.escapeHtml(order.carrier || 'FakeExpress')}</span>
                        <small class="step-time">${order.shippedAt ? App.formatDate(order.shippedAt) : 'Pendiente'}</small>
                    </div>
                </div>

                <div class="stepper-step ${step3Class}">
                    <div class="step-circle">3</div>
                    <div class="step-label">
                        <strong>3. Entregado</strong>
                        <span>Recibido por destinatario</span>
                        <small class="step-time">${order.deliveredAt ? App.formatDate(order.deliveredAt) : 'Pendiente'}</small>
                    </div>
                </div>
            </div>

            <!-- Simulation Controls Info -->
            <div class="simulation-banner">
                <div class="sim-info">
                    <strong>Simulación de Cron Activa:</strong>
                    <span>El sistema avanza automáticamente el paquete cada 25 segundos en segundo plano.</span>
                </div>
                ${status !== 'ENTREGADO' ? `
                    <button class="btn btn-sm btn-outline" id="btn-advance-simulation" onclick="Tracking.advanceSimulation()">
                        Acelerar Simulación al Siguiente Estado
                    </button>
                ` : `
                    <span class="badge badge-success">Ciclo de Entrega Completado</span>
                `}
            </div>

            <!-- Order Details Grid -->
            <div class="tracking-details-grid">
                <div class="tracking-info-card">
                    <h4>Dirección de Entrega</h4>
                    <p>${App.escapeHtml(order.shippingAddressText || 'No especificada')}</p>
                </div>
                <div class="tracking-info-card">
                    <h4>Pago & Resumen</h4>
                    <p>${App.escapeHtml(order.paymentSummary || 'Tarjeta Bancaria')}</p>
                    <p><strong>Total Pagado:</strong> $${parseFloat(order.total).toFixed(2)} MXN</p>
                </div>
            </div>

            <!-- Items & Review Actions -->
            <div class="tracking-items-section">
                <h4>Prendas en este envío (${order.items.length})</h4>
                ${status === 'ENTREGADO' ? `
                    <div class="alert alert-success">
                        Tu paquete fue entregado. Ahora puedes calificar tus prendas y dejar tus comentarios.
                    </div>
                ` : `
                    <div class="alert alert-info">
                        Una vez que el estatus cambie a <strong>ENTREGADO</strong>, se habilitará la sección de calificación y comentarios.
                    </div>
                `}
                <div class="tracking-items-list">
                    ${itemsHtml}
                </div>
            </div>
        `;
    },

    async loadUserRecentOrders() {
        const container = document.getElementById('user-orders-list');
        if (!container) return;

        if (!Auth.isLoggedIn()) {
            container.innerHTML = '<p class="text-muted">Inicia sesión para ver tu historial de pedidos.</p>';
            return;
        }

        try {
            const res = await API.getUserOrders(Auth.getUser().id, 0, 10);
            const orders = res.data.content || [];

            if (orders.length === 0) {
                container.innerHTML = '<p class="text-muted">Aún no has realizado ninguna compra.</p>';
                return;
            }

            let html = '';
            orders.forEach(ord => {
                let badgeClass = ord.status === 'ENTREGADO' ? 'badge-success' : (ord.status === 'ENVIADO' ? 'badge-info' : 'badge-warning');
                html += `
                    <div class="recent-order-pill" onclick="Tracking.loadTracking('${ord.trackingNumber}')">
                        <div class="order-pill-info">
                            <strong>${App.escapeHtml(ord.trackingNumber)}</strong>
                            <small class="text-muted">${App.formatDate(ord.createdAt)} · ${ord.items.length} prenda(s) · $${parseFloat(ord.total).toFixed(2)} MXN</small>
                        </div>
                        <span class="badge ${badgeClass}">${ord.status}</span>
                    </div>
                `;
            });

            container.innerHTML = html;
        } catch (e) {
            console.error('Error cargando historial de pedidos:', e);
        }
    }
};
