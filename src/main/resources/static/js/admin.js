/**
 * Admin Panel Module
 * Manages product CRUD (Alta, Baja, Modificación Dinámica) and Order Status Overrides.
 */
const Admin = {
    currentPage: 0,
    pageSize: 15,
    totalPages: 1,
    editingProductId: null,

    init() {
        this.bindEvents();
    },

    bindEvents() {
        const createBtn = document.getElementById('btn-admin-add-product');
        if (createBtn) {
            createBtn.addEventListener('click', () => this.openProductModal());
        }

        const saveProductBtn = document.getElementById('btn-admin-save-product');
        if (saveProductBtn) {
            saveProductBtn.addEventListener('click', () => this.saveProduct());
        }

        const tabProducts = document.getElementById('admin-tab-products-btn');
        const tabOrders = document.getElementById('admin-tab-orders-btn');

        if (tabProducts && tabOrders) {
            tabProducts.addEventListener('click', () => {
                tabProducts.classList.add('active');
                tabOrders.classList.remove('active');
                document.getElementById('admin-products-view')?.classList.remove('d-none');
                document.getElementById('admin-orders-view')?.classList.add('d-none');
                this.loadAdminProducts();
            });

            tabOrders.addEventListener('click', () => {
                tabOrders.classList.add('active');
                tabProducts.classList.remove('active');
                document.getElementById('admin-products-view')?.classList.add('d-none');
                document.getElementById('admin-orders-view')?.classList.remove('d-none');
                this.loadAdminOrders();
            });
        }
    },

    async loadAdminProducts() {
        const tableBody = document.getElementById('admin-products-tbody');
        if (!tableBody) return;

        tableBody.innerHTML = '<tr><td colspan="7" class="text-center py-4"><div class="spinner-sm"></div> Cargando inventario...</td></tr>';

        try {
            const res = await API.getAdminProducts({ page: this.currentPage, size: this.pageSize });
            const data = res.data;
            const products = data.content || [];
            this.totalPages = data.totalPages || 1;

            if (products.length === 0) {
                tableBody.innerHTML = '<tr><td colspan="7" class="text-center py-4">No hay prendas registradas en el inventario.</td></tr>';
                return;
            }

            let html = '';
            products.forEach(p => {
                const isAct = Boolean(p.active);
                html += `
                    <tr id="admin-prod-row-${p.id}">
                        <td><strong>#${p.id}</strong></td>
                        <td>
                            <div class="admin-prod-thumb-row">
                                <img src="${App.escapeHtml(p.imageUrl || '')}" alt="${App.escapeHtml(p.name)}" class="admin-table-img">
                                <div>
                                    <div class="admin-table-title">${App.escapeHtml(p.name)}</div>
                                    <small class="text-muted">${App.escapeHtml(p.sizes || 'Tallas varias')}</small>
                                </div>
                            </div>
                        </td>
                        <td><span class="badge badge-pill">${App.escapeHtml(p.category)}</span></td>
                        <td><strong>$${parseFloat(p.price).toFixed(2)}</strong></td>
                        <td>
                            <span class="badge ${p.stock > 5 ? 'badge-success' : (p.stock > 0 ? 'badge-warning' : 'badge-danger')}">
                                ${p.stock} pzas
                            </span>
                        </td>
                        <td>
                            <span class="badge ${isAct ? 'badge-success' : 'badge-outline'}">
                                ${isAct ? 'Activo' : 'Inactivo'}
                            </span>
                        </td>
                        <td class="text-right">
                            <button class="btn btn-sm btn-outline" onclick="Admin.openProductModal(${p.id})" id="btn-edit-${p.id}" title="Modificar Dinámicamente">
                                Editar
                            </button>
                            <button class="btn btn-sm btn-danger" onclick="Admin.deleteProduct(${p.id}, '${App.escapeHtml(p.name)}')" id="btn-del-${p.id}" title="Dar de Baja">
                                Baja
                            </button>
                        </td>
                    </tr>
                `;
            });

            tableBody.innerHTML = html;
        } catch (e) {
            tableBody.innerHTML = `<tr><td colspan="7" class="text-center text-danger py-4">Error al cargar productos: ${App.escapeHtml(e.message)}</td></tr>`;
        }
    },

    async openProductModal(productId = null) {
        this.editingProductId = productId;
        const titleEl = document.getElementById('admin-product-modal-title');
        const form = document.getElementById('admin-product-form');
        if (form) form.reset();

        if (productId) {
            if (titleEl) titleEl.textContent = `Modificar Prenda #${productId} (Actualización Dinámica)`;
            try {
                const res = await API.getProduct(productId);
                const p = res.data;
                document.getElementById('prod-input-name').value = p.name || '';
                document.getElementById('prod-input-desc').value = p.description || '';
                document.getElementById('prod-input-price').value = p.price || '';
                document.getElementById('prod-input-stock').value = p.stock || 0;
                document.getElementById('prod-input-cat').value = p.category || 'Camisetas';
                document.getElementById('prod-input-sizes').value = p.sizes || 'XS,S,M,L,XL';
                document.getElementById('prod-input-colors').value = p.colors || 'Negro,Blanco';
                document.getElementById('prod-input-img').value = p.imageUrl || '';
                document.getElementById('prod-input-active').checked = p.active !== false;
            } catch (e) {
                App.showToast('Error cargando datos del producto', 'error');
                return;
            }
        } else {
            if (titleEl) titleEl.textContent = 'Dar de Alta Nueva Prenda de Ropa';
            document.getElementById('prod-input-sizes').value = 'XS,S,M,L,XL';
            document.getElementById('prod-input-colors').value = 'Negro,Blanco,Gris';
            document.getElementById('prod-input-active').checked = true;
        }

        App.openModal('admin-product-modal');
    },

    async saveProduct() {
        const name = document.getElementById('prod-input-name')?.value.trim();
        const desc = document.getElementById('prod-input-desc')?.value.trim();
        const price = parseFloat(document.getElementById('prod-input-price')?.value || '0');
        const stock = parseInt(document.getElementById('prod-input-stock')?.value || '0', 10);
        const category = document.getElementById('prod-input-cat')?.value.trim();
        const sizes = document.getElementById('prod-input-sizes')?.value.trim();
        const colors = document.getElementById('prod-input-colors')?.value.trim();
        const imageUrl = document.getElementById('prod-input-img')?.value.trim();
        const active = document.getElementById('prod-input-active')?.checked;

        if (!name || isNaN(price) || price <= 0 || isNaN(stock) || stock < 0 || !category) {
            App.showToast('Por favor completa los campos obligatorios requeridos', 'warning');
            return;
        }

        const payload = {
            name,
            description: desc,
            price,
            stock,
            category,
            sizes,
            colors,
            imageUrl: imageUrl || 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=800&q=80',
            active
        };

        try {
            if (this.editingProductId) {
                // Dynamic partial update
                await API.updateProductDynamic(this.editingProductId, payload);
                App.showToast('Prenda modificada exitosamente', 'success');
            } else {
                // Alta
                await API.createProduct(payload);
                App.showToast('Nueva prenda dada de alta con éxito', 'success');
            }

            App.closeModal('admin-product-modal');
            this.loadAdminProducts();
            Products.loadCatalog();
        } catch (e) {
            App.showToast(e.message || 'Error al guardar prenda', 'error');
        }
    },

    async deleteProduct(productId, name) {
        if (!confirm(`¿Estás seguro de dar de baja la prenda "${name}"?`)) return;

        try {
            await API.deleteProduct(productId);
            App.showToast('Prenda dada de baja exitosamente', 'info');
            this.loadAdminProducts();
            Products.loadCatalog();
        } catch (e) {
            App.showToast(e.message || 'Error al dar de baja el producto', 'error');
        }
    },

    async loadAdminOrders() {
        const tbody = document.getElementById('admin-orders-tbody');
        if (!tbody) return;

        tbody.innerHTML = '<tr><td colspan="7" class="text-center py-4"><div class="spinner-sm"></div> Cargando pedidos globales...</td></tr>';

        try {
            const res = await API.getAllOrders(0, 20);
            const orders = res.data.content || [];

            if (orders.length === 0) {
                tbody.innerHTML = '<tr><td colspan="7" class="text-center py-4">No hay órdenes registradas aún.</td></tr>';
                return;
            }

            let html = '';
            orders.forEach(ord => {
                html += `
                    <tr>
                        <td><strong>${App.escapeHtml(ord.trackingNumber)}</strong></td>
                        <td>${App.escapeHtml(ord.customerName)}<br><small class="text-muted">${App.escapeHtml(ord.customerEmail)}</small></td>
                        <td><small>${App.formatDate(ord.createdAt)}</small></td>
                        <td>${ord.items.length} prenda(s)</td>
                        <td><strong>$${parseFloat(ord.total).toFixed(2)} MXN</strong></td>
                        <td>
                            <select class="form-select form-select-sm status-select" onchange="Admin.changeOrderStatus(${ord.id}, this.value)">
                                <option value="EN_ESPERA" ${ord.status === 'EN_ESPERA' ? 'selected' : ''}>EN_ESPERA</option>
                                <option value="ENVIADO" ${ord.status === 'ENVIADO' ? 'selected' : ''}>ENVIADO</option>
                                <option value="ENTREGADO" ${ord.status === 'ENTREGADO' ? 'selected' : ''}>ENTREGADO</option>
                            </select>
                        </td>
                        <td>
                            <button class="btn btn-sm btn-outline" onclick="Tracking.loadTracking('${ord.trackingNumber}'); App.navigateTo('tracking');">
                                Ver Rastreo
                            </button>
                        </td>
                    </tr>
                `;
            });

            tbody.innerHTML = html;
        } catch (e) {
            tbody.innerHTML = `<tr><td colspan="7" class="text-center text-danger py-4">Error: ${App.escapeHtml(e.message)}</td></tr>`;
        }
    },

    async changeOrderStatus(orderId, newStatus) {
        try {
            await API.updateOrderStatus(orderId, newStatus);
            App.showToast(`Estado de la orden #${orderId} actualizado a: ${newStatus}`, 'success');
        } catch (e) {
            App.showToast(e.message || 'Error al actualizar estado', 'error');
            this.loadAdminOrders();
        }
    }
};
