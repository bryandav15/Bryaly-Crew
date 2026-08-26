/**
 * Products & Catalog Module
 * Handles catalog display, search, pagination, category filtering and product details.
 */
const Products = {
    currentCategory: 'all',
    currentQuery: '',
    currentPage: 0,
    pageSize: 12,
    totalPages: 1,
    totalElements: 0,
    selectedProduct: null,

    async init() {
        await this.loadCategories();
        this.bindEvents();
    },

    bindEvents() {
        const searchInput = document.getElementById('search-input');
        const searchBtn = document.getElementById('search-btn');
        const clearSearchBtn = document.getElementById('clear-search-btn');

        if (searchBtn) {
            searchBtn.addEventListener('click', (e) => {
                e.preventDefault();
                this.handleSearch();
            });
        }

        if (searchInput) {
            searchInput.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    this.handleSearch();
                }
            });
            searchInput.addEventListener('input', (e) => {
                if (clearSearchBtn) {
                    clearSearchBtn.style.display = e.target.value.trim() ? 'inline-flex' : 'none';
                }
            });
        }

        if (clearSearchBtn) {
            clearSearchBtn.addEventListener('click', () => {
                if (searchInput) searchInput.value = '';
                clearSearchBtn.style.display = 'none';
                this.currentQuery = '';
                this.currentPage = 0;
                App.updateUrlParams({ q: null, page: 0 });
                this.loadCatalog();
            });
        }

        const sortSelect = document.getElementById('sort-select');
        if (sortSelect) {
            sortSelect.addEventListener('change', () => {
                this.currentPage = 0;
                this.loadCatalog();
            });
        }
    },

    handleSearch() {
        const searchInput = document.getElementById('search-input');
        const query = searchInput ? searchInput.value.trim() : '';
        this.currentQuery = query;
        this.currentPage = 0;
        App.updateUrlParams({ q: query || null, page: 0 });
        this.loadCatalog();
    },

    async loadCategories() {
        try {
            const res = await API.getCategories();
            const categories = res.data || [];
            const container = document.getElementById('category-pills');
            if (!container) return;

            container.innerHTML = `
                <button class="cat-pill ${this.currentCategory === 'all' ? 'active' : ''}" data-cat="all" id="cat-pill-all">
                    Todas las prendas
                </button>
            `;

            categories.forEach(cat => {
                const btn = document.createElement('button');
                btn.className = `cat-pill ${this.currentCategory.toLowerCase() === cat.toLowerCase() ? 'active' : ''}`;
                btn.dataset.cat = cat;
                btn.id = `cat-pill-${cat.toLowerCase().replace(/[^a-z0-9]/g, '-')}`;
                btn.textContent = cat;
                container.appendChild(btn);
            });

            container.querySelectorAll('.cat-pill').forEach(btn => {
                btn.addEventListener('click', () => {
                    container.querySelectorAll('.cat-pill').forEach(b => b.classList.remove('active'));
                    btn.classList.add('active');
                    this.currentCategory = btn.dataset.cat;
                    this.currentPage = 0;
                    App.updateUrlParams({ cat: this.currentCategory === 'all' ? null : this.currentCategory, page: 0 });
                    this.loadCatalog();
                });
            });
        } catch (e) {
            console.error('Error cargando categorías:', e);
        }
    },

    async loadCatalog() {
        const grid = document.getElementById('products-grid');
        const countInfo = document.getElementById('products-count-info');
        if (!grid) return;

        grid.innerHTML = '<div class="loading-spinner"><div class="spinner"></div><p>Cargando colección de ropa...</p></div>';

        const sortSelect = document.getElementById('sort-select');
        let sortBy = 'id';
        let sortDir = 'DESC';
        if (sortSelect) {
            const val = sortSelect.value;
            if (val === 'price_asc') { sortBy = 'price'; sortDir = 'ASC'; }
            else if (val === 'price_desc') { sortBy = 'price'; sortDir = 'DESC'; }
            else if (val === 'rating') { sortBy = 'ratingAverage'; sortDir = 'DESC'; }
            else if (val === 'name') { sortBy = 'name'; sortDir = 'ASC'; }
        }

        try {
            const res = await API.getProducts({
                category: this.currentCategory,
                q: this.currentQuery,
                page: this.currentPage,
                size: this.pageSize,
                sortBy,
                sortDir
            });

            const data = res.data;
            const products = data.content || [];
            this.totalPages = data.totalPages || 1;
            this.totalElements = data.totalElements || 0;

            if (countInfo) {
                if (this.currentQuery) {
                    countInfo.innerHTML = `Mostrando <strong>${products.length}</strong> de <strong>${this.totalElements}</strong> resultados para "<em>${App.escapeHtml(this.currentQuery)}</em>"`;
                } else {
                    countInfo.innerHTML = `Mostrando <strong>${products.length}</strong> de <strong>${this.totalElements}</strong> prendas`;
                }
            }

            if (products.length === 0) {
                grid.innerHTML = `
                    <div class="empty-state">
                        <div class="empty-icon-box">CAT</div>
                        <h3>No encontramos prendas que coincidan</h3>
                        <p>Intenta con otros términos o elimina los filtros de búsqueda.</p>
                        <button class="btn btn-outline" id="btn-reset-filters" onclick="Products.resetFilters()">Ver todo el catálogo</button>
                    </div>
                `;
                this.renderPagination();
                return;
            }

            grid.innerHTML = '';
            products.forEach(product => {
                grid.appendChild(this.createProductCard(product));
            });

            this.renderPagination();
        } catch (e) {
            grid.innerHTML = `
                <div class="error-state">
                    <p>Ocurrió un error al cargar el catálogo de prendas.</p>
                    <button class="btn btn-primary" onclick="Products.loadCatalog()">Reintentar</button>
                </div>
            `;
            App.showToast(e.message || 'Error al consultar catálogo', 'error');
        }
    },

    createProductCard(p) {
        const card = document.createElement('div');
        card.className = 'product-card';
        card.dataset.id = p.id;
        card.id = `product-card-${p.id}`;

        const sizes = p.sizes ? p.sizes.split(',').map(s => s.trim()) : ['Única'];
        const firstSize = sizes[0] || 'M';
        const colors = p.colors ? p.colors.split(',').map(c => c.trim()) : [];
        const firstColor = colors[0] || 'Estándar';

        const ratingStars = '★'.repeat(Math.round(p.ratingAverage || 0)) + '☆'.repeat(5 - Math.round(p.ratingAverage || 0));

        card.innerHTML = `
            <div class="product-image-wrap" onclick="Products.showProductDetail(${p.id})">
                <img src="${App.escapeHtml(p.imageUrl || 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=800&q=80')}" alt="${App.escapeHtml(p.name)}" loading="lazy" class="product-img">
                <span class="product-cat-badge">${App.escapeHtml(p.category)}</span>
                ${p.stock <= 5 && p.stock > 0 ? '<span class="product-stock-badge low">¡Últimas ' + p.stock + ' piezas!</span>' : ''}
                ${p.stock === 0 ? '<span class="product-stock-badge out">Agotado</span>' : ''}
            </div>
            <div class="product-info">
                <div class="product-rating" title="${p.ratingAverage} de 5 estrellas (${p.reviewCount} reseñas)">
                    <span class="stars">${ratingStars}</span>
                    <span class="rating-num">${(p.ratingAverage || 0).toFixed(1)} (${p.reviewCount || 0})</span>
                </div>
                <h3 class="product-title" onclick="Products.showProductDetail(${p.id})">${App.escapeHtml(p.name)}</h3>
                <p class="product-desc">${App.escapeHtml(p.description || '')}</p>
                
                <div class="product-meta-row">
                    <div class="product-price">$${parseFloat(p.price).toFixed(2)} <span class="currency">MXN</span></div>
                    <div class="product-sizes-preview">${sizes.slice(0, 4).join(' · ')}</div>
                </div>

                <div class="product-card-actions">
                    <button class="btn btn-sm btn-outline btn-detail" onclick="Products.showProductDetail(${p.id})" id="btn-view-${p.id}" title="Ver detalles y opiniones">
                        Detalles
                    </button>
                    <button class="btn btn-sm btn-primary btn-add-cart" id="btn-add-${p.id}" ${p.stock === 0 ? 'disabled' : ''} onclick="Products.quickAddToCart(${p.id}, '${App.escapeHtml(firstSize)}', '${App.escapeHtml(firstColor)}')">
                        ${p.stock === 0 ? 'Agotado' : 'Agregar'}
                    </button>
                </div>
            </div>
        `;
        return card;
    },

    async quickAddToCart(productId, size, color) {
        if (!Auth.isLoggedIn()) {
            App.openAuthModal('login');
            App.showToast('Inicia sesión para agregar prendas a tu carrito', 'info');
            return;
        }

        try {
            await API.addToCart(Auth.getUser().id, {
                productId,
                quantity: 1,
                size,
                color
            });
            App.showToast('Prenda agregada al carrito', 'success');
            Cart.refreshCart();
        } catch (e) {
            App.showToast(e.message || 'Error al agregar al carrito', 'error');
        }
    },

    async showProductDetail(productId) {
        try {
            const res = await API.getProduct(productId);
            const p = res.data;
            this.selectedProduct = p;

            const modal = document.getElementById('product-detail-modal');
            if (!modal) return;

            const sizes = p.sizes ? p.sizes.split(',').map(s => s.trim()) : ['M'];
            const colors = p.colors ? p.colors.split(',').map(c => c.trim()) : ['Estándar'];

            document.getElementById('modal-product-img').src = p.imageUrl || '';
            document.getElementById('modal-product-img').alt = p.name;
            document.getElementById('modal-product-cat').textContent = p.category;
            document.getElementById('modal-product-name').textContent = p.name;
            document.getElementById('modal-product-price').textContent = `$${parseFloat(p.price).toFixed(2)} MXN`;
            document.getElementById('modal-product-desc').textContent = p.description || 'Sin descripción adicional.';
            document.getElementById('modal-product-stock').textContent = p.stock > 0 ? `${p.stock} disponibles en almacén` : 'Agotado';
            document.getElementById('modal-product-stock').className = p.stock > 0 ? 'badge badge-success' : 'badge badge-danger';

            // Size Selector
            const sizeContainer = document.getElementById('modal-sizes-container');
            sizeContainer.innerHTML = '';
            sizes.forEach((s, idx) => {
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = `option-chip size-chip ${idx === 0 ? 'selected' : ''}`;
                btn.textContent = s;
                btn.dataset.size = s;
                btn.id = `chip-size-${s.toLowerCase()}`;
                btn.onclick = () => {
                    sizeContainer.querySelectorAll('.size-chip').forEach(c => c.classList.remove('selected'));
                    btn.classList.add('selected');
                };
                sizeContainer.appendChild(btn);
            });

            // Color Selector
            const colorContainer = document.getElementById('modal-colors-container');
            colorContainer.innerHTML = '';
            colors.forEach((c, idx) => {
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = `option-chip color-chip ${idx === 0 ? 'selected' : ''}`;
                btn.textContent = c;
                btn.dataset.color = c;
                btn.id = `chip-color-${c.toLowerCase().replace(/[^a-z0-9]/g, '-')}`;
                btn.onclick = () => {
                    colorContainer.querySelectorAll('.color-chip').forEach(chip => chip.classList.remove('selected'));
                    btn.classList.add('selected');
                };
                colorContainer.appendChild(btn);
            });

            // Quantity input
            const qtyInput = document.getElementById('modal-qty-input');
            if (qtyInput) {
                qtyInput.value = 1;
                qtyInput.max = p.stock;
            }

            // Add to Cart Button in Modal
            const addBtn = document.getElementById('modal-btn-add-cart');
            if (addBtn) {
                addBtn.disabled = p.stock <= 0;
                addBtn.onclick = () => this.addModalProductToCart();
            }

            // Load reviews for product
            await Reviews.loadProductReviews(p.id);

            App.openModal('product-detail-modal');
        } catch (e) {
            App.showToast(e.message || 'Error al obtener detalles del producto', 'error');
        }
    },

    async addModalProductToCart() {
        if (!this.selectedProduct) return;
        if (!Auth.isLoggedIn()) {
            App.closeModal('product-detail-modal');
            App.openAuthModal('login');
            App.showToast('Inicia sesión para continuar tu compra', 'info');
            return;
        }

        const sizeSelected = document.querySelector('#modal-sizes-container .size-chip.selected')?.dataset.size || 'M';
        const colorSelected = document.querySelector('#modal-colors-container .color-chip.selected')?.dataset.color || 'Estándar';
        const qty = parseInt(document.getElementById('modal-qty-input')?.value || '1', 10);

        try {
            await API.addToCart(Auth.getUser().id, {
                productId: this.selectedProduct.id,
                quantity: qty,
                size: sizeSelected,
                color: colorSelected
            });
            App.closeModal('product-detail-modal');
            App.showToast(`${qty}x ${this.selectedProduct.name} agregada al carrito`, 'success');
            Cart.refreshCart();
            Cart.openCartDrawer();
        } catch (e) {
            App.showToast(e.message || 'Error al agregar prenda', 'error');
        }
    },

    renderPagination() {
        const container = document.getElementById('catalog-pagination');
        if (!container) return;

        if (this.totalPages <= 1) {
            container.innerHTML = '';
            return;
        }

        let html = `
            <div class="pagination-controls" role="navigation" aria-label="Paginación de productos">
                <button class="btn btn-sm btn-outline pagination-btn" id="btn-page-prev" ${this.currentPage === 0 ? 'disabled' : ''} onclick="Products.goToPage(${this.currentPage - 1})">
                    &laquo; Anterior
                </button>
        `;

        for (let i = 0; i < this.totalPages; i++) {
            // Show first, last, and window around current page
            if (i === 0 || i === this.totalPages - 1 || (i >= this.currentPage - 2 && i <= this.currentPage + 2)) {
                html += `
                    <button class="btn btn-sm ${i === this.currentPage ? 'btn-primary' : 'btn-outline'} pagination-page-btn" id="btn-page-${i}" onclick="Products.goToPage(${i})">
                        ${i + 1}
                    </button>
                `;
            } else if (i === this.currentPage - 3 || i === this.currentPage + 3) {
                html += `<span class="pagination-ellipsis">...</span>`;
            }
        }

        html += `
                <button class="btn btn-sm btn-outline pagination-btn" id="btn-page-next" ${this.currentPage >= this.totalPages - 1 ? 'disabled' : ''} onclick="Products.goToPage(${this.currentPage + 1})">
                    Siguiente &raquo;
                </button>
            </div>
        `;

        container.innerHTML = html;
    },

    goToPage(pageNumber) {
        if (pageNumber < 0 || pageNumber >= this.totalPages) return;
        this.currentPage = pageNumber;
        App.updateUrlParams({ page: pageNumber });
        this.loadCatalog();
        window.scrollTo({ top: 300, behavior: 'smooth' });
    },

    resetFilters() {
        this.currentCategory = 'all';
        this.currentQuery = '';
        this.currentPage = 0;
        const searchInput = document.getElementById('search-input');
        if (searchInput) searchInput.value = '';
        const clearSearchBtn = document.getElementById('clear-search-btn');
        if (clearSearchBtn) clearSearchBtn.style.display = 'none';

        document.querySelectorAll('#category-pills .cat-pill').forEach(b => {
            b.classList.toggle('active', b.dataset.cat === 'all');
        });

        App.updateUrlParams({ cat: null, q: null, page: 0 });
        this.loadCatalog();
    }
};
