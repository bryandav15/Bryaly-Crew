/**
 * Modulo de comentarios y calificaciones de productos.
 * Permite que todos los usuarios vean los comentarios y que cualquiera de los clientes
 * publique comentarios directamente en un producto o desde un pedido entregado.
 */
const Reviews = {
    currentOrderId: null,
    currentProductId: null,
    currentRating: 5,
    detailRating: 5,

    init() {
        this.bindEvents();
    },

    bindEvents() {
        // Estrellas del modal de calificacion por pedido entregado
        document.querySelectorAll('#review-star-picker .star-icon-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                this.setRating(parseInt(btn.dataset.rating, 10));
            });
        });

        document.getElementById('btn-submit-review')?.addEventListener('click', () => this.submitReview());

        // Estrellas del formulario directo dentro del detalle de producto
        document.querySelectorAll('#detail-star-picker .star-icon-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                this.setDetailRating(parseInt(btn.dataset.rating, 10));
            });
        });

        document.getElementById('btn-submit-detail-comment')?.addEventListener('click', () => this.submitDirectProductComment());
    },

    setRating(rating) {
        this.currentRating = rating;
        this.highlightPicker('#review-star-picker', rating);
        const ratingText = document.getElementById('review-rating-label');
        if (ratingText) ratingText.textContent = `${rating} de 5`;
    },

    setDetailRating(rating) {
        this.detailRating = rating;
        this.highlightPicker('#detail-star-picker', rating);
        const ratingText = document.getElementById('detail-rating-label');
        if (ratingText) ratingText.textContent = `${rating} de 5`;
    },

    highlightPicker(selector, rating) {
        document.querySelectorAll(`${selector} .star-icon-btn`).forEach(btn => {
            const val = parseInt(btn.dataset.rating, 10);
            const icon = btn.querySelector('.material-icons-outlined');
            if (val <= rating) {
                btn.classList.add('active');
                if (icon) icon.textContent = 'star';
            } else {
                btn.classList.remove('active');
                if (icon) icon.textContent = 'star_border';
            }
        });
    },

    openReviewModal(orderId, productId, productName) {
        if (!Auth.isLoggedIn()) {
            App.openAuthModal('login');
            return;
        }

        this.currentOrderId = orderId;
        this.currentProductId = productId;
        this.setRating(5);

        const titleEl = document.getElementById('review-modal-product-name');
        const commentInput = document.getElementById('review-comment-input');
        if (titleEl) titleEl.textContent = productName;
        if (commentInput) commentInput.value = '';

        App.openModal('review-modal');
    },

    // Publicar comentario directo desde la ficha del producto
    async submitDirectProductComment() {
        if (!Auth.isLoggedIn()) {
            App.openAuthModal('login');
            return;
        }
        if (!Products.selectedProduct) return;

        const input = document.getElementById('detail-comment-input');
        const comment = input?.value.trim();
        if (!comment) {
            App.showToast('Escribe un comentario antes de publicar', 'warning');
            return;
        }

        try {
            await API.createReview(Auth.getUser().id, {
                orderId: 0,
                productId: Products.selectedProduct.id,
                rating: this.detailRating,
                comment
            });

            if (input) input.value = '';
            this.setDetailRating(5);
            App.showToast('Comentario publicado', 'success');
            await this.loadProductReviews(Products.selectedProduct.id);
            Products.loadCatalog();
        } catch (e) {
            App.showToast(e.message || 'Error al publicar comentario', 'error');
        }
    },

    // Publicar comentario desde un pedido entregado
    async submitReview() {
        if (!Auth.isLoggedIn() || !this.currentOrderId || !this.currentProductId) return;

        const commentInput = document.getElementById('review-comment-input');
        const comment = commentInput?.value.trim();
        if (!comment) {
            App.showToast('Escribe tu comentario antes de publicar', 'warning');
            return;
        }

        try {
            await API.createReview(Auth.getUser().id, {
                orderId: this.currentOrderId,
                productId: this.currentProductId,
                rating: this.currentRating,
                comment
            });

            App.closeModal('review-modal');
            App.showToast('Comentario publicado correctamente', 'success');

            if (Tracking.selectedTrackingNumber) {
                Tracking.loadTracking(Tracking.selectedTrackingNumber);
            }
            if (Products.selectedProduct && Products.selectedProduct.id === this.currentProductId) {
                this.loadProductReviews(this.currentProductId);
            }
        } catch (e) {
            App.showToast(e.message || 'Error al enviar comentario', 'error');
        }
    },

    // Carga y muestra los comentarios de un producto para todos los usuarios
    async loadProductReviews(productId) {
        const container = document.getElementById('modal-reviews-list');
        if (!container) return;

        container.innerHTML = '<p class="text-muted small">Cargando comentarios...</p>';

        try {
            const res = await API.getProductReviews(productId);
            const reviews = res.data || [];

            if (reviews.length === 0) {
                container.innerHTML = '<p class="text-muted small">Aun no hay comentarios para este producto.</p>';
                return;
            }

            let html = '';
            reviews.forEach(r => {
                html += `
                    <div class="card border mb-2 bg-white">
                        <div class="card-body py-2 px-3">
                            <div class="d-flex justify-content-between align-items-center mb-1">
                                <div class="small">
                                    <strong>${App.escapeHtml(r.userName || 'Cliente')}</strong>
                                    ${r.orderId && r.orderId > 0 ? '<span class="badge bg-success ms-1">Compra verificada</span>' : ''}
                                </div>
                                <small class="text-muted">${App.formatDate(r.createdAt)}</small>
                            </div>
                            <div class="mb-1">${Products.renderStarsHtml(r.rating)} <small class="text-muted">(${r.rating}/5)</small></div>
                            <p class="small mb-0 text-dark">${App.escapeHtml(r.comment)}</p>
                        </div>
                    </div>
                `;
            });

            container.innerHTML = html;
        } catch (e) {
            container.innerHTML = '<p class="text-muted small">No se pudieron cargar los comentarios.</p>';
        }
    }
};

