/**
 * Modulo del Panel de Administracion (exclusivo para ROLE_ADMIN).
 * Aqui el administrador puede:
 * - Dar de alta nuevos productos y subir sus propias imagenes
 * - Editar cualquier producto o cambiar su imagen
 * - Dar de baja productos y ver/actualizar pedidos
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
        document.getElementById('btn-admin-add-product')?.addEventListener('click', () => this.openProductModal());
        document.getElementById('btn-admin-save-product')?.addEventListener('click', () => this.saveProduct());

        // Subida inmediata al elegir una imagen desde el equipo del usuario
        const fileInput = document.getElementById('prod-input-file');
        if (fileInput) {
            fileInput.addEventListener('change', async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                try {
                    App.showToast('Subiendo imagen...', 'info');
                    const res = await API.uploadProductImage(file);
                    const url = res.data.imageUrl;
                    document.getElementById('prod-input-img').value = url;
                    document.getElementById('prod-img-preview').src = url;
                    App.showToast('Imagen subida correctamente', 'success');
                } catch (err) {
                    App.showToast(err.message || 'Error al subir la imagen', 'error');
                }
            });
        }

        // Si el administrador escribe o modifica la ruta manualmente, actualizamos la vista previa
        const imgUrlInput = document.getElementById('prod-input-img');
        if (imgUrlInput) {
            imgUrlInput.addEventListener('input', (e) => {
                const preview = document.getElementById('prod-img-preview');
                if (preview) {
                    preview.src = e.target.value.trim() || '/img/placeholder.svg';
                }
            });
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

        tableBody.innerHTML = '<tr><td colspan="7" class="text-center py-4">Cargando inventario...</td></tr>';

        try {
            const res = await API.getAdminProducts({ page: this.currentPage, size: this.pageSize });
            const products = res.data.content || [];
            this.totalPages = res.data.totalPages || 1;

            if (products.length === 0) {
                tableBody.innerHTML = '<tr><td colspan="7" class="text-center py-4 text-muted">No hay productos registrados.</td></tr>';
                return;
            }

            let html = '';
            products.forEach(p => {
                const isAct = Boolean(p.active);
                html += `
                    <tr id="admin-prod-row-${p.id}">
                        <td class="fw-bold">#${p.id}</td>
                        <td>
                            <div class="d-flex align-items-center gap-2">
                                <img src="${App.escapeHtml(p.imageUrl || '/img/placeholder.svg')}" onerror="this.src='/img/placeholder.svg'" alt="${App.escapeHtml(p.name)}" class="rounded border" style="width: 44px; height: 44px; object-fit: cover;">
                                <div>
                                    <div class="fw-semibold small">${App.escapeHtml(p.name)}</div>
                                    <small class="text-muted">${App.escapeHtml(p.sizes || '')}</small>
                                </div>
                            </div>
                        </td>
                        <td><span class="badge bg-light text-dark border">${App.escapeHtml(p.category)}</span></td>
                        <td class="fw-bold">$${parseFloat(p.price).toFixed(2)}</td>
                        <td>
                            <span class="badge ${p.stock > 5 ? 'bg-success' : (p.stock > 0 ? 'bg-warning text-dark' : 'bg-danger')}">
                                ${p.stock} pzas
                            </span>
                        </td>
                        <td>
                            <span class="badge ${isAct ? 'bg-success' : 'bg-secondary'}">
                                ${isAct ? 'Activo' : 'Inactivo'}
                            </span>
                        </td>
                        <td class="text-end">
                            <button class="btn btn-sm btn-outline-dark me-1" onclick="Admin.openProductModal(${p.id})">Editar</button>
                            <button class="btn btn-sm btn-outline-danger" onclick="Admin.deleteProduct(${p.id}, '${App.escapeHtml(p.name)}')">Baja</button>
                        </td>
                    </tr>
                `;
            });

            tableBody.innerHTML = html;
        } catch (e) {
            tableBody.innerHTML = `<tr><td colspan="7" class="text-center text-danger py-4">Error: ${App.escapeHtml(e.message)}</td></tr>`;
        }
    },

    async openProductModal(productId = null) {
        this.editingProductId = productId;
        const titleEl = document.getElementById('admin-product-modal-title');
        const form = document.getElementById('admin-product-form');
        const preview = document.getElementById('prod-img-preview');
        if (form) form.reset();

        if (productId) {
            if (titleEl) titleEl.textContent = `Editar Producto #${productId}`;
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
                if (preview) preview.src = p.imageUrl || '/img/placeholder.svg';
            } catch (e) {
                App.showToast('Error al cargar producto', 'error');
                return;
            }
        } else {
            if (titleEl) titleEl.textContent = 'Agregar Nuevo Producto';
            document.getElementById('prod-input-sizes').value = 'XS,S,M,L,XL';
            document.getElementById('prod-input-colors').value = 'Negro,Blanco,Gris';
            document.getElementById('prod-input-active').checked = true;
            if (preview) preview.src = '/img/placeholder.svg';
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
            App.showToast('Completa nombre, categoria, precio y stock validos', 'warning');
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
            imageUrl: imageUrl || '/img/placeholder.svg',
            active
        };

        try {
            if (this.editingProductId) {
                await API.updateProductDynamic(this.editingProductId, payload);
                App.showToast('Producto actualizado correctamente', 'success');
            } else {
                await API.createProduct(payload);
                App.showToast('Producto agregado correctamente', 'success');
            }

            App.closeModal('admin-product-modal');
            this.loadAdminProducts();
            Products.loadCatalog();
            Products.loadCategories();
        } catch (e) {
            App.showToast(e.message || 'Error al guardar producto', 'error');
        }
    },

    async deleteProduct(productId, name) {
        if (!confirm(`Dar de baja el producto "${name}"?`)) return;

        try {
            await API.deleteProduct(productId);
            App.showToast('Producto dado de baja', 'info');
            this.loadAdminProducts();
            Products.loadCatalog();
        } catch (e) {
            App.showToast(e.message || 'Error al dar de baja el producto', 'error');
        }
    },

    async loadAdminOrders() {
        const tbody = document.getElementById('admin-orders-tbody');
        if (!tbody) return;

        tbody.innerHTML = '<tr><td colspan="7" class="text-center py-4">Cargando pedidos...</td></tr>';

        try {
            const res = await API.getAllOrders(0, 20);
            const orders = res.data.content || [];

            if (orders.length === 0) {
                tbody.innerHTML = '<tr><td colspan="7" class="text-center py-4 text-muted">No hay compras registradas.</td></tr>';
                return;
            }

            let html = '';
            orders.forEach(ord => {
                const status = Tracking.normalizeStatus(ord.status);
                html += `
                    <tr>
                        <td class="fw-bold font-monospace small">${App.escapeHtml(ord.trackingNumber)}</td>
                        <td class="small">${App.escapeHtml(ord.customerName)}<br><span class="text-muted">${App.escapeHtml(ord.customerEmail)}</span></td>
                        <td class="small">${App.formatDate(ord.createdAt)}</td>
                        <td class="small">${ord.items.length} articulo(s)</td>
                        <td class="fw-bold small">$${parseFloat(ord.total).toFixed(2)} MXN</td>
                        <td>
                            <select class="form-select form-select-sm" onchange="Admin.changeOrderStatus(${ord.id}, this.value)">
                                <option value="PEDIDO" ${status === 'PEDIDO' ? 'selected' : ''}>PEDIDO</option>
                                <option value="EN_TRANSITO" ${status === 'EN_TRANSITO' ? 'selected' : ''}>EN_TRANSITO</option>
                                <option value="ENTREGADO" ${status === 'ENTREGADO' ? 'selected' : ''}>ENTREGADO</option>
                            </select>
                        </td>
                        <td>
                            <button class="btn btn-sm btn-outline-secondary" onclick="Tracking.loadTracking('${ord.trackingNumber}'); App.navigateTo('tracking');">
                                Ver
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
            App.showToast(`Estado actualizado a ${newStatus}`, 'success');
        } catch (e) {
            App.showToast(e.message || 'Error al actualizar estado', 'error');
            this.loadAdminOrders();
        }
    }
};

