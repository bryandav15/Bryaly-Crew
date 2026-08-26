/**
 * Reviews & Ratings Module
 * Handles product feedback and ratings (1-5 stars) once orders reach ENTREGADO.
 */
const Reviews = {
    currentOrderId: null,
    currentProductId: null,
    currentRating: 5,

    init() {
        this.bindEvents();
    },

    bindEvents() {
        const stars = document.querySelectorAll('#review-star-picker .star-btn');
        stars.forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                const rating = parseInt(btn.dataset.rating, 10);
                this.setRating(rating);
            });
            btn.addEventListener('mouseover', () => {
                const rating = parseInt(btn.dataset.rating, 10);
                this.highlightStars(rating);
            });
        });

        const starPicker = document.getElementById('review-star-picker');
        if (starPicker) {
            starPicker.addEventListener('mouseleave', () => {
                this.highlightStars(this.currentRating);
            });
        }

        const submitBtn = document.getElementById('btn-submit-review');
        if (submitBtn) {
            submitBtn.addEventListener('click', () => this.submitReview());
        }
    },

    setRating(rating) {
        this.currentRating = rating;
        this.highlightStars(rating);
        const ratingText = document.getElementById('review-rating-label');
        if (ratingText) {
            const labels = ['', 'Muy deficiente', 'Deficiente', 'Aceptable', 'Bueno', 'Excelente'];
            ratingText.textContent = `${rating} de 5 estrellas - ${labels[rating] || ''}`;
        }
    },

    highlightStars(rating) {
        const stars = document.querySelectorAll('#review-star-picker .star-btn');
        stars.forEach(s => {
            const val = parseInt(s.dataset.rating, 10);
            if (val <= rating) {
                s.classList.add('active');
                s.textContent = '★';
            } else {
                s.classList.remove('active');
                s.textContent = '☆';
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

    async submitReview() {
        if (!Auth.isLoggedIn() || !this.currentOrderId || !this.currentProductId) return;

        const commentInput = document.getElementById('review-comment-input');
        const comment = commentInput?.value.trim();

        if (!comment) {
            App.showToast('Por favor escribe tu opinión sobre la prenda', 'warning');
            return;
        }

        try {
            await API.createReview(Auth.getUser().id, {
                orderId: this.currentOrderId,
                productId: this.currentProductId,
                rating: this.currentRating,
                comment: comment
            });

            App.closeModal('review-modal');
            App.showToast('Reseña y calificación registradas con éxito', 'success');

            // Refresh tracking card if on tracking view
            if (Tracking.selectedTrackingNumber) {
                Tracking.loadTracking(Tracking.selectedTrackingNumber);
            }
            // Refresh product detail if open
            if (Products.selectedProduct && Products.selectedProduct.id === this.currentProductId) {
                this.loadProductReviews(this.currentProductId);
            }
        } catch (e) {
            App.showToast(e.message || 'Error al enviar reseña', 'error');
        }
    },

    async loadProductReviews(productId) {
        const container = document.getElementById('modal-reviews-list');
        if (!container) return;

        container.innerHTML = '<p class="text-muted"><small>Cargando opiniones de compradores...</small></p>';

        try {
            const res = await API.getProductReviews(productId);
            const reviews = res.data || [];

            if (reviews.length === 0) {
                container.innerHTML = '<p class="text-muted"><small>Aún no hay opiniones para esta prenda. Sé el primero en calificarla cuando recibas tu pedido.</small></p>';
                return;
            }

            let html = '';
            reviews.forEach(r => {
                const stars = '★'.repeat(r.rating) + '☆'.repeat(5 - r.rating);
                html += `
                    <div class="review-card">
                        <div class="review-header">
                            <div class="review-author">
                                <strong>${App.escapeHtml(r.userName || 'Cliente')}</strong>
                                <span class="badge badge-sm badge-success">Comprador Verificado</span>
                            </div>
                            <span class="review-date">${App.formatDate(r.createdAt)}</span>
                        </div>
                        <div class="review-rating-stars">${stars} (${r.rating}/5)</div>
                        <p class="review-comment-text">${App.escapeHtml(r.comment)}</p>
                    </div>
                `;
            });

            container.innerHTML = html;
        } catch (e) {
            container.innerHTML = '<p class="text-muted"><small>No se pudieron cargar las opiniones.</small></p>';
        }
    }
};
