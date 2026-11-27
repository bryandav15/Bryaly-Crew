/**
 * Modulo de compras del usuario y seguimiento en tiempo real.
 * Simula el flujo automatico de 2 minutos por etapa:
 *   - Compra realizada   -> PEDIDO
 *   - Despues de 2 min  -> EN_TRANSITO
 *   - Despues de 2 min  -> ENTREGADO
 *
 * El administrador ve TODOS los pedidos de todos los clientes,
 * cada uno con su propio contador independiente.
 * El cliente solo ve sus propios pedidos.
 */
const Tracking = {
    selectedTrackingNumber: null,
    currentOrder: null,
    pollingInterval: null,         // Polling del detalle del pedido seleccionado
    listRefreshInterval: null,     // Refresco periodico de la lista de pedidos
    countdownInterval: null,       // Temporizador del contador de la tarjeta de detalle
    listCountdownIntervals: [],    // Contadores individuales por tarjeta en la lista

    // -----------------------------------------------------------------------
    // Tiempo en segundos de cada transicion automatica.
    // Debe coincidir con 'Bryaly Crew.scheduler.transition-seconds' en application.properties (120 seg)
    // -----------------------------------------------------------------------
    transitionSeconds: 120,

    init() {
        this.bindEvents();
    },

    bindEvents() {
        const searchBtn = document.getElementById('btn-search-tracking');
        const input    = document.getElementById('tracking-search-input');

        if (searchBtn) {
            searchBtn.addEventListener('click', () => {
                const query = input?.value.trim();
                if (query) {
                    this.loadTracking(query);
                } else {
                    App.showToast('Ingresa un numero de guia para buscar', 'warning');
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
    },

    // -----------------------------------------------------------------------
    // Convierte estados legacy a los 3 estados canonicos del sistema
    // -----------------------------------------------------------------------
    normalizeStatus(status) {
        if (status === 'EN_ESPERA') return 'PEDIDO';
        if (status === 'ENVIADO')   return 'EN_TRANSITO';
        return status || 'PEDIDO';
    },

    // -----------------------------------------------------------------------
    // Carga el detalle de un pedido por su numero de guia
    // -----------------------------------------------------------------------
    async loadTracking(trackingNumber) {
        this.stopDetailPolling();
        this.selectedTrackingNumber = trackingNumber;
        App.updateUrlParams({ track: trackingNumber });

        const container = document.getElementById('tracking-result-card');
        const input     = document.getElementById('tracking-search-input');
        if (input) input.value = trackingNumber;
        if (!container) return;

        container.innerHTML = '<div class="card-body text-center py-5"><div class="spinner-border text-dark"></div><p class="text-muted mt-2 mb-0">Consultando pedido...</p></div>';

        try {
            const res = await API.trackOrder(trackingNumber);
            this.currentOrder = res.data;
            this.renderTrackingCard();

            if (this.normalizeStatus(this.currentOrder.status) !== 'ENTREGADO') {
                this.startDetailPolling(trackingNumber);
            }
        } catch (e) {
            container.innerHTML = `
                <div class="card-body text-center py-5">
                    <span class="material-icons-outlined fs-1 text-muted mb-2">search_off</span>
                    <h3 class="h5 fw-bold">Guia no encontrada</h3>
                    <p class="text-muted mb-0">${App.escapeHtml(e.message || 'Verifica el numero de guia ingresado.')}</p>
                </div>
            `;
        }
    },

    // -----------------------------------------------------------------------
    // Polling del detalle de un pedido especifico (cada 5s mientras no es ENTREGADO)
    // -----------------------------------------------------------------------
    startDetailPolling(trackingNumber) {
        this.stopDetailPolling();
        this.pollingInterval = setInterval(async () => {
            try {
                const res     = await API.trackOrder(trackingNumber);
                const updated = res.data;
                if (updated.status !== this.currentOrder.status) {
                    const normalized = this.normalizeStatus(updated.status);
                    App.showToast(`Pedido ${updated.trackingNumber}: ${this.getStatusLabel(normalized)}`, 'info');
                    this.currentOrder = updated;
                    this.renderTrackingCard();
                    this.loadUserRecentOrders();         // Actualizar la lista lateral
                    if (normalized === 'ENTREGADO') {
                        this.stopDetailPolling();
                    }
                }
            } catch (e) {
                // Ignorar errores puntuales de red
            }
        }, 5000);

        this.startDetailCountdown();
    },

    // -----------------------------------------------------------------------
    // Contador regresivo dentro de la tarjeta de detalle del pedido seleccionado
    // -----------------------------------------------------------------------
    startDetailCountdown() {
        if (this.countdownInterval) clearInterval(this.countdownInterval);
        this.countdownInterval = setInterval(() => {
            const el = document.getElementById('tracking-countdown-text');
            if (!el || !this.currentOrder) return;

            const status = this.normalizeStatus(this.currentOrder.status);
            if (status === 'ENTREGADO') {
                el.textContent = 'Entrega completada.';
                return;
            }

            // La base del tiempo depende del estado actual
            const baseDateStr = status === 'PEDIDO'
                ? this.currentOrder.createdAt
                : (this.currentOrder.shippedAt || this.currentOrder.createdAt);
            if (!baseDateStr) return;

            const remaining = this.calcRemainingSeconds(baseDateStr);
            const nextLabel = status === 'PEDIDO' ? 'En Transito' : 'Entregado';

            el.textContent = remaining > 0
                ? `Siguiente cambio a ${nextLabel} en ${this.formatSeconds(remaining)}`
                : `Actualizando estado a ${nextLabel}...`;
        }, 1000);
    },

    // -----------------------------------------------------------------------
    // Detiene el polling y los contadores del detalle (no afecta la lista)
    // -----------------------------------------------------------------------
    stopDetailPolling() {
        if (this.pollingInterval) {
            clearInterval(this.pollingInterval);
            this.pollingInterval = null;
        }
        if (this.countdownInterval) {
            clearInterval(this.countdownInterval);
            this.countdownInterval = null;
        }
    },

    // -----------------------------------------------------------------------
    // Detiene todos los contadores de las tarjetas de la lista
    // -----------------------------------------------------------------------
    stopListCountdowns() {
        this.listCountdownIntervals.forEach(id => clearInterval(id));
        this.listCountdownIntervals = [];
        if (this.listRefreshInterval) {
            clearInterval(this.listRefreshInterval);
            this.listRefreshInterval = null;
        }
    },

    // -----------------------------------------------------------------------
    // Detiene absolutamente todo (al salir de la vista, por ejemplo)
    // -----------------------------------------------------------------------
    stopAll() {
        this.stopDetailPolling();
        this.stopListCountdowns();
    },

    // -----------------------------------------------------------------------
    // Limpia COMPLETAMENTE el estado de tracking al cambiar de usuario
    // (login, registro o logout). Resetea variables internas, borra el DOM
    // de la tarjeta de detalle, la lista de pedidos y el parametro ?track
    // de la URL para que el nuevo usuario empiece desde cero.
    // -----------------------------------------------------------------------
    reset() {
        // Detener todos los intervalos activos
        this.stopAll();

        // Borrar estado interno del modulo
        this.selectedTrackingNumber = null;
        this.currentOrder = null;

        // Limpiar la barra de busqueda de guia
        const searchInput = document.getElementById('tracking-search-input');
        if (searchInput) searchInput.value = '';

        // Resetear la tarjeta de detalle al estado inicial (sin pedido seleccionado)
        const resultCard = document.getElementById('tracking-result-card');
        if (resultCard) {
            resultCard.innerHTML = `
                <div class="card-body text-center py-5">
                    <span class="material-icons-outlined text-muted fs-1 mb-2">local_shipping</span>
                    <h3 class="h5 fw-bold">Selecciona una compra o busca una guia</h3>
                    <p class="text-muted mb-0">Aqui podras ver en tiempo real cuando pasa de Pedido a En Transito y a Entregado.</p>
                </div>
            `;
        }

        // Limpiar la lista de pedidos
        const ordersList = document.getElementById('user-orders-list');
        if (ordersList) ordersList.innerHTML = '';

        // Eliminar el parametro ?track de la URL para que no cargue un pedido ajeno
        const params = new URLSearchParams(window.location.search);
        if (params.has('track')) {
            params.delete('track');
            const newUrl = window.location.pathname + (params.toString() ? '?' + params.toString() : '');
            window.history.replaceState({}, '', newUrl);
        }
    },

    // -----------------------------------------------------------------------
    // Calcula los segundos restantes para la siguiente transicion de un pedido
    // basandose en la fecha de inicio de su estado actual
    // -----------------------------------------------------------------------
    calcRemainingSeconds(baseDateStr) {
        if (!baseDateStr) return 0;
        const baseTime  = new Date(baseDateStr.replace(' ', 'T')).getTime();
        const targetTime = baseTime + (this.transitionSeconds * 1000);
        return Math.max(0, Math.ceil((targetTime - Date.now()) / 1000));
    },

    // -----------------------------------------------------------------------
    // Convierte segundos a formato mm:ss
    // -----------------------------------------------------------------------
    formatSeconds(sec) {
        const m = String(Math.floor(sec / 60)).padStart(2, '0');
        const s = String(sec % 60).padStart(2, '0');
        return `${m}:${s}`;
    },

    getStatusLabel(status) {
        if (status === 'EN_TRANSITO') return 'En Transito';
        if (status === 'ENTREGADO')   return 'Entregado';
        return 'Pedido';
    },

    // -----------------------------------------------------------------------
    // Renderiza la tarjeta de detalle del pedido seleccionado
    // -----------------------------------------------------------------------
    renderTrackingCard() {
        const container = document.getElementById('tracking-result-card');
        if (!container || !this.currentOrder) return;

        const order  = this.currentOrder;
        const status = this.normalizeStatus(order.status);

        const step1Class = status === 'PEDIDO' ? 'active' : 'completed';
        const step2Class = status === 'ENTREGADO' ? 'completed' : (status === 'EN_TRANSITO' ? 'active' : '');
        const step3Class = status === 'ENTREGADO' ? 'completed' : '';

        let statusBadgeText  = 'Pedido';
        let statusBadgeClass = 'bg-warning text-dark';
        if (status === 'EN_TRANSITO') { statusBadgeText = 'En Transito'; statusBadgeClass = 'bg-secondary'; }
        if (status === 'ENTREGADO')   { statusBadgeText = 'Entregado';   statusBadgeClass = 'bg-success'; }

        // Si es admin y el pedido tiene datos del cliente, mostrar quien hizo el pedido
        // El backend retorna los campos: customerName y customerEmail
        const clientInfo = (Auth.isAdmin() && order.customerName)
            ? `<div class="alert alert-light border small mb-3 d-flex align-items-center gap-2">
                   <span class="material-icons-outlined fs-6 text-muted">person</span>
                   <span>Cliente: <strong>${App.escapeHtml(order.customerName)}</strong>
                   ${order.customerEmail ? ` (${App.escapeHtml(order.customerEmail)})` : ''}</span>
               </div>`
            : '';

        let itemsHtml = '';
        order.items.forEach(item => {
            itemsHtml += `
                <div class="d-flex align-items-center justify-content-between gap-3 p-2 border rounded mb-2 bg-light">
                    <img src="${App.escapeHtml(item.productImageUrl || '/img/placeholder.svg')}"
                         onerror="this.src='/img/placeholder.svg'"
                         alt="${App.escapeHtml(item.productName)}"
                         class="rounded border" style="width: 52px; height: 52px; object-fit: cover;">
                    <div class="flex-grow-1 small">
                        <div class="fw-bold">${App.escapeHtml(item.productName)}</div>
                        <div class="text-muted">Talla: ${App.escapeHtml(item.size || 'M')} | Cantidad: ${item.quantity} | $${parseFloat(item.unitPrice).toFixed(2)} MXN</div>
                    </div>
                    ${(status === 'ENTREGADO' && !Auth.isAdmin()) ? `
                        <button class="btn btn-sm btn-outline-dark"
                                onclick="Reviews.openReviewModal(${order.id}, ${item.productId}, '${App.escapeHtml(item.productName)}')">
                            Comentar
                        </button>
                    ` : ''}
                </div>
            `;
        });

        container.innerHTML = `
            <div class="card-body">
                ${clientInfo}
                <div class="d-flex flex-wrap justify-content-between align-items-center border-bottom pb-3 mb-3 gap-2">
                    <div>
                        <small class="text-muted d-block">Numero de Guia</small>
                        <h3 class="h5 fw-bold mb-0 font-monospace">${App.escapeHtml(order.trackingNumber)}</h3>
                    </div>
                    <span class="badge ${statusBadgeClass} fs-6">${statusBadgeText}</span>
                </div>

                <!-- Barra de 3 pasos con iconos de Material Design -->
                <div class="tracking-stepper mb-3">
                    <div class="stepper-track">
                        <div class="stepper-fill ${status === 'EN_TRANSITO' ? 'half' : (status === 'ENTREGADO' ? 'full' : 'start')}"></div>
                    </div>
                    <div class="stepper-step ${step1Class}">
                        <div class="step-circle"><span class="material-icons-outlined">inventory_2</span></div>
                        <div class="small">
                            <strong class="d-block">1. Pedido</strong>
                            <span class="text-muted">${App.formatDate(order.createdAt)}</span>
                        </div>
                    </div>
                    <div class="stepper-step ${step2Class}">
                        <div class="step-circle"><span class="material-icons-outlined">local_shipping</span></div>
                        <div class="small">
                            <strong class="d-block">2. En Transito</strong>
                            <span class="text-muted">${order.shippedAt ? App.formatDate(order.shippedAt) : 'Pendiente (2 min)'}</span>
                        </div>
                    </div>
                    <div class="stepper-step ${step3Class}">
                        <div class="step-circle"><span class="material-icons-outlined">check_circle</span></div>
                        <div class="small">
                            <strong class="d-block">3. Entregado</strong>
                            <span class="text-muted">${order.deliveredAt ? App.formatDate(order.deliveredAt) : 'Pendiente (2 min)'}</span>
                        </div>
                    </div>
                </div>

                <!-- Contador regresivo hasta el siguiente estado -->
                <div class="alert alert-light border d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
                    <div class="small">
                        <span class="material-icons-outlined fs-6 text-dark me-1">schedule</span>
                        <span id="tracking-countdown-text">${status === 'ENTREGADO' ? 'Entrega completada.' : 'Calculando tiempo restante...'}</span>
                    </div>
                    <span class="badge bg-light text-dark border">Actualizacion automatica cada 2 min</span>
                </div>

                <div class="row g-3 mb-4">
                    <div class="col-md-6">
                        <div class="border rounded p-3 h-100 bg-light small">
                            <div class="fw-bold mb-1">Direccion de Entrega</div>
                            <div class="text-muted">${App.escapeHtml(order.shippingAddressText || 'No especificada')}</div>
                        </div>
                    </div>
                    <div class="col-md-6">
                        <div class="border rounded p-3 h-100 bg-light small">
                            <div class="fw-bold mb-1">Pago y Total</div>
                            <div class="text-muted">${App.escapeHtml(order.paymentSummary || 'Tarjeta')}</div>
                            <div class="fw-bold mt-1">Total Pagado: $${parseFloat(order.total).toFixed(2)} MXN</div>
                        </div>
                    </div>
                </div>

                <h4 class="h6 fw-bold mb-2">Articulos comprados (${order.items.length})</h4>
                ${itemsHtml}
            </div>
        `;

        if (status !== 'ENTREGADO') {
            this.startDetailCountdown();
        }
    },

    // -----------------------------------------------------------------------
    // Carga la lista de pedidos:
    //   - Administrador: TODOS los pedidos de todos los clientes
    //   - Cliente:       Solo sus propias compras
    // Cada tarjeta de la lista muestra su propio contador independiente.
    // -----------------------------------------------------------------------
    async loadUserRecentOrders() {
        const container = document.getElementById('user-orders-list');
        if (!container) return;

        // Cancelar contadores anteriores de la lista antes de re-renderizar
        this.stopListCountdowns();

        if (!Auth.isLoggedIn()) {
            container.innerHTML = '<p class="text-muted small">Inicia sesion para consultar tus compras.</p>';
            return;
        }

        // Ajustar titulos y subtitulos segun el rol
        const titleEl    = document.getElementById('tracking-view-title');
        const subtitleEl = document.getElementById('tracking-view-subtitle');
        const listTitle  = document.getElementById('orders-list-title');

        if (Auth.isAdmin()) {
            if (titleEl)    titleEl.textContent    = 'Pedidos de Clientes';
            if (subtitleEl) subtitleEl.textContent  = 'Como administrador ves todos los pedidos realizados por los clientes. Cada pedido avanza automaticamente cada 2 minutos.';
            if (listTitle)  listTitle.textContent   = 'Todos los Pedidos';
        } else {
            if (titleEl)    titleEl.textContent    = 'Mis Compras y Seguimiento';
            if (subtitleEl) subtitleEl.textContent  = 'Consulta tus pedidos realizados o busca por numero de guia. Cada compra avanza de Pedido a En Transito en 2 minutos, y a Entregado en 2 minutos mas.';
            if (listTitle)  listTitle.textContent   = 'Historial de Compras';
        }

        try {
            // Si es admin, carga todos los pedidos; si es cliente, solo los suyos
            const res = Auth.isAdmin()
                ? await API.getAllOrders(0, 50)
                : await API.getUserOrders(Auth.getUser().id, 0, 20);

            const orders = res.data.content || [];

            if (orders.length === 0) {
                container.innerHTML = Auth.isAdmin()
                    ? '<div class="card border p-4 text-center text-muted small bg-white">Aun no hay pedidos registrados.</div>'
                    : '<div class="card border p-4 text-center text-muted small bg-white">Aun no tienes compras registradas.</div>';
                return;
            }

            let html = '';
            orders.forEach(ord => {
                const status     = this.normalizeStatus(ord.status);
                const badgeClass = status === 'ENTREGADO'
                    ? 'bg-success'
                    : (status === 'EN_TRANSITO' ? 'bg-secondary' : 'bg-warning text-dark');

                // ID unico para el contador de esta tarjeta en la lista
                const countdownId = `list-countdown-${ord.trackingNumber}`;

                // Informacion del cliente (solo para admin)
                // El backend retorna los campos: customerName y customerEmail
                const clientLine = (Auth.isAdmin() && ord.customerName)
                    ? `<span class="text-muted d-block small"><span class="material-icons-outlined fs-6 align-middle">person</span> ${App.escapeHtml(ord.customerName)}</span>`
                    : '';

                // Texto inicial del contador; se actualiza cada segundo via startListCountdowns()
                const countdownText = status !== 'ENTREGADO' ? 'Calculando...' : '';

                html += `
                    <div class="card border shadow-sm mb-2" style="cursor: pointer;" onclick="Tracking.loadTracking('${ord.trackingNumber}')">
                        <div class="card-body py-2 px-3">
                            <div class="d-flex justify-content-between align-items-start gap-2">
                                <div class="small flex-grow-1">
                                    <strong class="font-monospace d-block">${App.escapeHtml(ord.trackingNumber)}</strong>
                                    ${clientLine}
                                    <span class="text-muted">${App.formatDate(ord.createdAt)} | ${ord.items.length} art. | $${parseFloat(ord.total).toFixed(2)} MXN</span>
                                    ${status !== 'ENTREGADO' ? `<span class="text-muted d-block" id="${countdownId}" style="font-size: 0.75rem;">${countdownText}</span>` : ''}
                                </div>
                                <span class="badge ${badgeClass} flex-shrink-0">${this.getStatusLabel(status)}</span>
                            </div>
                        </div>
                    </div>
                `;
            });

            container.innerHTML = html;

            // Iniciar contadores individuales por tarjeta en la lista
            this.startListCountdowns(orders);

            // Refrescar la lista cada 10s si hay pedidos activos
            const hasActive = orders.some(o => this.normalizeStatus(o.status) !== 'ENTREGADO');
            if (hasActive && App.currentView === 'tracking') {
                this.listRefreshInterval = setInterval(() => {
                    if (App.currentView === 'tracking') {
                        this.loadUserRecentOrders();
                    } else {
                        this.stopListCountdowns();
                    }
                }, 10000);
            }

        } catch (e) {
            console.error('Error cargando historial de pedidos:', e);
        }
    },

    // -----------------------------------------------------------------------
    // Inicia un contador regresivo independiente para cada tarjeta de la lista
    // que tenga un pedido aun activo (no ENTREGADO).
    // Cada pedido tiene su propio temporizador basado en su fecha de creacion
    // o de envio, independientemente de cualquier otro pedido.
    // -----------------------------------------------------------------------
    startListCountdowns(orders) {
        orders.forEach(ord => {
            const status = this.normalizeStatus(ord.status);
            if (status === 'ENTREGADO') return;

            const el = document.getElementById(`list-countdown-${ord.trackingNumber}`);
            if (!el) return;

            // Fecha base segun el estado actual del pedido
            const baseDateStr = status === 'PEDIDO'
                ? ord.createdAt
                : (ord.shippedAt || ord.createdAt);

            const nextLabel = status === 'PEDIDO' ? 'En Transito' : 'Entregado';

            const intervalId = setInterval(() => {
                const target = document.getElementById(`list-countdown-${ord.trackingNumber}`);
                if (!target) {
                    clearInterval(intervalId);
                    return;
                }
                const remaining = this.calcRemainingSeconds(baseDateStr);
                target.textContent = remaining > 0
                    ? `Cambia a ${nextLabel} en ${this.formatSeconds(remaining)}`
                    : `Actualizando a ${nextLabel}...`;
            }, 1000);

            // Registrar el intervalo para poder cancelarlo despues
            this.listCountdownIntervals.push(intervalId);
        });
    }
};

