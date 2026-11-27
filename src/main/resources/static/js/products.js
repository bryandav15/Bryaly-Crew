/**
 * Modulo del catalogo de productos.
 * Aqui se cargan las prendas, categorias, buscador, detalle de producto y comentarios.
 */
const Products = {
    currentCategory: 'all',
    currentQuery: '',
    currentPage: 0,
    pageSize: 12, // Aqui puedes modificar cuantos productos se muestran por pagina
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
                    Todas
                </button>
            `;

            categories.forEach(cat => {
                const btn = document.createElement('button');
                btn.className = `cat-pill ${this.currentCategory.toLowerCase() === cat.toLowerCase() ? 'active' : ''}`;
                btn.dataset.cat = cat;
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
            console.error('Error cargando categorias:', e);
        }
    },

    async loadCatalog() {
        const grid = document.getElementById('products-grid');
        const countInfo = document.getElementById('products-count-info');
        if (!grid) return;

        grid.innerHTML = '<div class="col-12 text-center py-5"><div class="spinner-border text-dark" role="status"></div><p class="text-muted mt-2">Cargando productos...</p></div>';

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
                    countInfo.innerHTML = `Mostrando <strong>${products.length}</strong> de <strong>${this.totalElements}</strong> resultados para "${App.escapeHtml(this.currentQuery)}"`;
                } else {
                    countInfo.innerHTML = `Mostrando <strong>${products.length}</strong> de <strong>${this.totalElements}</strong> productos`;
                }
            }

            if (products.length === 0) {
                grid.innerHTML = `
                    <div class="col-12">
                        <div class="card border text-center p-5 bg-white">
                            <span class="material-icons-outlined fs-1 text-muted mb-2">search_off</span>
                            <h3 class="h5 fw-bold">No se encontraron productos</h3>
                            <p class="text-muted">Intenta con otro termino o limpia los filtros.</p>
                            <div>
                                <button class="btn btn-outline-dark btn-sm" onclick="Products.resetFilters()">Ver todos</button>
                            </div>
                        </div>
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
                <div class="col-12 text-center py-5">
                    <p class="text-danger">Error al cargar el catalogo.</p>
                    <button class="btn btn-dark btn-sm" onclick="Products.loadCatalog()">Reintentar</button>
                </div>
            `;
        }
    },

    // Genera las estrellas con iconos de Material Design (sin emoticonos)
    renderStarsHtml(rating) {
        const rounded = Math.round(rating || 0);
        let html = '<span class="stars-material">';
        for (let i = 1; i <= 5; i++) {
            html += `<span class="material-icons-outlined">${i <= rounded ? 'star' : 'star_border'}</span>`;
        }
        html += '</span>';
        return html;
    },

    // Construye la tarjeta Bootstrap de cada producto
    createProductCard(p) {
        const col = document.createElement('div');
        col.className = 'col';
        col.id = `product-card-${p.id}`;

        const sizes = p.sizes ? p.sizes.split(',').map(s => s.trim()) : ['Unica'];
        const firstSize = sizes[0] || 'M';
        const colors = p.colors ? p.colors.split(',').map(c => c.trim()) : [];
        const firstColor = colors[0] || 'Estandar';
        const imgUrl = p.imageUrl || '/img/placeholder.svg';

        const stockBadge = p.stock === 0
            ? '<span class="badge bg-danger position-absolute bottom-0 end-0 m-2">Agotado</span>'
            : (p.stock <= 5
                ? `<span class="badge bg-warning text-dark position-absolute bottom-0 end-0 m-2">Quedan ${p.stock}</span>`
                : `<span class="badge bg-success position-absolute bottom-0 end-0 m-2">Stock: ${p.stock}</span>`);

        // Si el usuario conectado es administrador, no mostramos boton de comprar
        const addButtonHtml = Auth.isAdmin()
            ? ''
            : `<button class="btn btn-sm btn-dark flex-grow-1" id="btn-add-${p.id}" ${p.stock === 0 ? 'disabled' : ''} onclick="Products.quickAddToCart(${p.id}, '${App.escapeHtml(firstSize)}', '${App.escapeHtml(firstColor)}')">
                   ${p.stock === 0 ? 'Agotado' : 'Agregar'}
               </button>`;

        col.innerHTML = `
            <div class="card h-100 product-card">
                <div class="product-image-wrap" onclick="Products.showProductDetail(${p.id})">
                    <img src="${App.escapeHtml(imgUrl)}" onerror="this.src='/img/placeholder.svg'" alt="${App.escapeHtml(p.name)}" loading="lazy" class="product-img">
                    <span class="badge bg-white text-dark border position-absolute top-0 start-0 m-2">${App.escapeHtml(p.category)}</span>
                    ${stockBadge}
                </div>
                <div class="card-body d-flex flex-column">
                    <div class="d-flex align-items-center gap-1 mb-1">
                        ${this.renderStarsHtml(p.ratingAverage)}
                        <span class="small text-muted">(${p.reviewCount || 0})</span>
                    </div>
                    <h3 class="h6 fw-bold mb-1 text-dark" style="cursor:pointer;" onclick="Products.showProductDetail(${p.id})">${App.escapeHtml(p.name)}</h3>
                    <p class="small text-muted mb-2 text-truncate">${App.escapeHtml(p.description || '')}</p>

                    <div class="mt-auto">
                        <div class="d-flex justify-content-between align-items-baseline mb-2">
                            <span class="fs-5 fw-bold text-dark">$${parseFloat(p.price).toFixed(2)} <small class="fs-6 fw-normal text-muted">MXN</small></span>
                            <small class="text-muted">${sizes.slice(0, 3).join(', ')}</small>
                        </div>
                        <div class="d-flex gap-2">
                            <button class="btn btn-sm btn-outline-secondary" onclick="Products.showProductDetail(${p.id})">
                                Ver / Comentar
                            </button>
                            ${addButtonHtml}
                        </div>
                    </div>
                </div>
            </div>
        `;
        return col;
    },

    async quickAddToCart(productId, size, color) {
        if (!Auth.isLoggedIn()) {
            App.openAuthModal('login');
            App.showToast('Inicia sesion con una cuenta de cliente para comprar', 'info');
            return;
        }
        if (Auth.isAdmin()) {
            App.showToast('El administrador no realiza compras; usa una cuenta de cliente', 'warning');
            return;
        }

        try {
            await API.addToCart(Auth.getUser().id, {
                productId,
                quantity: 1,
                size,
                color
            });
            App.showToast('Producto agregado al carrito', 'success');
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

            const sizes = p.sizes ? p.sizes.split(',').map(s => s.trim()) : ['M'];
            const colors = p.colors ? p.colors.split(',').map(c => c.trim()) : ['Estandar'];

            const imgEl = document.getElementById('modal-product-img');
            imgEl.src = p.imageUrl || '/img/placeholder.svg';
            imgEl.onerror = () => { imgEl.src = '/img/placeholder.svg'; };

            document.getElementById('modal-product-cat').textContent = p.category;
            document.getElementById('modal-product-name').textContent = p.name;
            document.getElementById('modal-product-price').textContent = `$${parseFloat(p.price).toFixed(2)} MXN`;
            document.getElementById('modal-product-desc').textContent = p.description || 'Sin descripcion adicional.';

            const stockEl = document.getElementById('modal-product-stock');
            stockEl.textContent = p.stock > 0 ? `${p.stock} disponibles` : 'Agotado';
            stockEl.className = p.stock > 0 ? 'badge bg-success' : 'badge bg-danger';

            // Selector de tallas
            const sizeContainer = document.getElementById('modal-sizes-container');
            sizeContainer.innerHTML = '';
            sizes.forEach((s, idx) => {
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = `option-chip size-chip ${idx === 0 ? 'selected' : ''}`;
                btn.textContent = s;
                btn.dataset.size = s;
                btn.onclick = () => {
                    sizeContainer.querySelectorAll('.size-chip').forEach(c => c.classList.remove('selected'));
                    btn.classList.add('selected');
                };
                sizeContainer.appendChild(btn);
            });

            // Selector de colores
            const colorContainer = document.getElementById('modal-colors-container');
            colorContainer.innerHTML = '';
            colors.forEach((c, idx) => {
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = `option-chip color-chip ${idx === 0 ? 'selected' : ''}`;
                btn.textContent = c;
                btn.dataset.color = c;
                btn.onclick = () => {
                    colorContainer.querySelectorAll('.color-chip').forEach(chip => chip.classList.remove('selected'));
                    btn.classList.add('selected');
                };
                colorContainer.appendChild(btn);
            });

            const qtyInput = document.getElementById('modal-qty-input');
            if (qtyInput) {
                qtyInput.value = 1;
                qtyInput.max = p.stock;
            }

            const addBtn = document.getElementById('modal-btn-add-cart');
            if (addBtn) {
                addBtn.disabled = p.stock <= 0;
                addBtn.onclick = () => this.addModalProductToCart();
            }

            // Mostrar formulario de comentario si hay sesion iniciada
            const commentWrap = document.getElementById('detail-comment-form-wrap');
            const loginHint = document.getElementById('detail-comment-login-hint');
            if (Auth.isLoggedIn()) {
                commentWrap?.classList.remove('d-none');
                loginHint?.classList.add('d-none');
                Reviews.setDetailRating(5);
                const input = document.getElementById('detail-comment-input');
                if (input) input.value = '';
            } else {
                commentWrap?.classList.add('d-none');
                loginHint?.classList.remove('d-none');
            }

            await Reviews.loadProductReviews(p.id);
            App.openModal('product-detail-modal');
        } catch (e) {
            App.showToast(e.message || 'Error al cargar producto', 'error');
        }
    },

    async addModalProductToCart() {
        if (!this.selectedProduct) return;
        if (!Auth.isLoggedIn()) {
            App.closeModal('product-detail-modal');
            App.openAuthModal('login');
            App.showToast('Inicia sesion para continuar tu compra', 'info');
            return;
        }
        if (Auth.isAdmin()) {
            App.showToast('Usa una cuenta de cliente para comprar', 'warning');
            return;
        }

        const sizeSelected = document.querySelector('#modal-sizes-container .size-chip.selected')?.dataset.size || 'M';
        const colorSelected = document.querySelector('#modal-colors-container .color-chip.selected')?.dataset.color || 'Estandar';
        const qty = parseInt(document.getElementById('modal-qty-input')?.value || '1', 10);

        try {
            await API.addToCart(Auth.getUser().id, {
                productId: this.selectedProduct.id,
                quantity: qty,
                size: sizeSelected,
                color: colorSelected
            });
            App.closeModal('product-detail-modal');
            App.showToast('Agregado al carrito', 'success');
            Cart.refreshCart();
            Cart.openCartDrawer();
        } catch (e) {
            App.showToast(e.message || 'Error al agregar al carrito', 'error');
        }
    },

    renderPagination() {
        const container = document.getElementById('catalog-pagination');
        if (!container) return;

        if (this.totalPages <= 1) {
            container.innerHTML = '';
            return;
        }

        let html = `<ul class="pagination pagination-sm mb-0">
            <li class="page-item ${this.currentPage === 0 ? 'disabled' : ''}">
                <button class="page-link" onclick="Products.goToPage(${this.currentPage - 1})">Anterior</button>
            </li>`;

        for (let i = 0; i < this.totalPages; i++) {
            html += `<li class="page-item ${i === this.currentPage ? 'active' : ''}">
                <button class="page-link" onclick="Products.goToPage(${i})">${i + 1}</button>
            </li>`;
        }

        html += `<li class="page-item ${this.currentPage >= this.totalPages - 1 ? 'disabled' : ''}">
                <button class="page-link" onclick="Products.goToPage(${this.currentPage + 1})">Siguiente</button>
            </li>
        </ul>`;

        container.innerHTML = html;
    },

    goToPage(pageNumber) {
        if (pageNumber < 0 || pageNumber >= this.totalPages) return;
        this.currentPage = pageNumber;
        App.updateUrlParams({ page: pageNumber });
        this.loadCatalog();
        window.scrollTo({ top: 0, behavior: 'smooth' });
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

