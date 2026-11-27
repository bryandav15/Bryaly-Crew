/**
 * Cliente central de peticiones HTTP hacia el backend Spring Boot.
 * Aqui se envian automaticamente los encabezados de sesion (Authorization)
 * y se centralizan todas las rutas /api de la tienda.
 */
const API = {
    // Aqui se puede cambiar la ruta base si el backend corre en otro prefijo
    baseUrl: '/api',

    // Obtiene el token del usuario conectado desde localStorage para validar permisos en el backend
    getAuthHeaders() {
        try {
            const saved = localStorage.getItem('Bryaly Crew_user');
            if (saved) {
                const user = JSON.parse(saved);
                if (user && user.token) {
                    return { 'Authorization': `Bearer ${user.token}` };
                }
            }
        } catch (e) {
            // Si hay error leyendo localStorage, se envia sin token
        }
        return {};
    },

    async request(endpoint, options = {}) {
        const config = {
            headers: {
                'Content-Type': 'application/json',
                ...this.getAuthHeaders(),
                ...(options.headers || {})
            },
            ...options
        };

        try {
            const response = await fetch(`${this.baseUrl}${endpoint}`, config);
            const data = await response.json();

            if (!response.ok || data.success === false) {
                const error = new Error(data.message || `Error HTTP ${response.status}`);
                error.status = response.status;
                error.data = data.data;
                throw error;
            }

            return data;
        } catch (err) {
            console.error(`[Error API] ${endpoint}:`, err);
            throw err;
        }
    },

    // Aqui se sube una imagen desde el equipo del administrador usando FormData
    async uploadProductImage(file) {
        const formData = new FormData();
        formData.append('file', file);

        const response = await fetch(`${this.baseUrl}/products/upload-image`, {
            method: 'POST',
            headers: {
                ...this.getAuthHeaders()
            },
            body: formData
        });
        const data = await response.json();
        if (!response.ok || data.success === false) {
            throw new Error(data.message || 'No se pudo subir la imagen');
        }
        return data;
    },

    // Autenticacion
    login(email, password) {
        return this.request('/auth/login', {
            method: 'POST',
            body: JSON.stringify({ email, password })
        });
    },

    register(userData) {
        return this.request('/auth/register', {
            method: 'POST',
            body: JSON.stringify(userData)
        });
    },

    // Perfil de usuario
    getProfile(userId) {
        return this.request(`/users/${userId}`);
    },

    updateProfile(userId, updateData) {
        return this.request(`/users/${userId}`, {
            method: 'PUT',
            body: JSON.stringify(updateData)
        });
    },

    // Direcciones de entrega (maximo 3 por cliente)
    getAddresses(userId) {
        return this.request(`/users/${userId}/addresses`);
    },

    createAddress(userId, addressData) {
        return this.request(`/users/${userId}/addresses`, {
            method: 'POST',
            body: JSON.stringify(addressData)
        });
    },

    updateAddress(userId, addressId, addressData) {
        return this.request(`/users/${userId}/addresses/${addressId}`, {
            method: 'PUT',
            body: JSON.stringify(addressData)
        });
    },

    deleteAddress(userId, addressId) {
        return this.request(`/users/${userId}/addresses/${addressId}`, {
            method: 'DELETE'
        });
    },

    // Tarjetas de pago
    getPaymentMethods(userId) {
        return this.request(`/users/${userId}/payments`);
    },

    createPaymentMethod(userId, paymentData) {
        return this.request(`/users/${userId}/payments`, {
            method: 'POST',
            body: JSON.stringify(paymentData)
        });
    },

    deletePaymentMethod(userId, paymentId) {
        return this.request(`/users/${userId}/payments/${paymentId}`, {
            method: 'DELETE'
        });
    },

    // Productos y catalogo
    getProducts({ category = '', q = '', page = 0, size = 12, sortBy = 'id', sortDir = 'DESC' } = {}) {
        const params = new URLSearchParams();
        if (category && category !== 'all') params.append('category', category);
        if (q) params.append('q', q);
        params.append('page', page);
        params.append('size', size);
        params.append('sortBy', sortBy);
        params.append('sortDir', sortDir);
        return this.request(`/products?${params.toString()}`);
    },

    getAdminProducts({ category = '', q = '', page = 0, size = 15 } = {}) {
        const params = new URLSearchParams();
        if (category && category !== 'all') params.append('category', category);
        if (q) params.append('q', q);
        params.append('page', page);
        params.append('size', size);
        return this.request(`/products/admin?${params.toString()}`);
    },

    getProduct(id) {
        return this.request(`/products/${id}`);
    },

    getCategories() {
        return this.request('/products/categories');
    },

    createProduct(productData) {
        return this.request('/products', {
            method: 'POST',
            body: JSON.stringify(productData)
        });
    },

    updateProductDynamic(id, updateData) {
        return this.request(`/products/${id}`, {
            method: 'PUT',
            body: JSON.stringify(updateData)
        });
    },

    deleteProduct(id) {
        return this.request(`/products/${id}`, {
            method: 'DELETE'
        });
    },

    // Carrito de compras
    getCart(userId) {
        return this.request(`/users/${userId}/cart`);
    },

    addToCart(userId, itemData) {
        return this.request(`/users/${userId}/cart/items`, {
            method: 'POST',
            body: JSON.stringify(itemData)
        });
    },

    updateCartItem(userId, itemId, quantity) {
        return this.request(`/users/${userId}/cart/items/${itemId}`, {
            method: 'PUT',
            body: JSON.stringify({ quantity })
        });
    },

    removeCartItem(userId, itemId) {
        return this.request(`/users/${userId}/cart/items/${itemId}`, {
            method: 'DELETE'
        });
    },

    clearCart(userId) {
        return this.request(`/users/${userId}/cart`, {
            method: 'DELETE'
        });
    },

    // Compras y seguimiento
    checkout(userId, checkoutData) {
        return this.request(`/orders/user/${userId}/checkout`, {
            method: 'POST',
            body: JSON.stringify(checkoutData)
        });
    },

    trackOrder(trackingNumber) {
        return this.request(`/orders/track/${encodeURIComponent(trackingNumber)}`);
    },

    getOrder(id) {
        return this.request(`/orders/${id}`);
    },

    getUserOrders(userId, page = 0, size = 10) {
        return this.request(`/orders/user/${userId}?page=${page}&size=${size}`);
    },

    getAllOrders(page = 0, size = 15) {
        return this.request(`/orders/admin?page=${page}&size=${size}`);
    },

    updateOrderStatus(orderId, status) {
        return this.request(`/orders/${orderId}/status`, {
            method: 'PATCH',
            body: JSON.stringify({ status })
        });
    },

    advanceOrderSimulation(orderId) {
        return this.request(`/orders/${orderId}/advance-simulation`, {
            method: 'POST'
        });
    },

    // Comentarios y calificaciones
    createReview(userId, reviewData) {
        return this.request(`/users/${userId}/reviews`, {
            method: 'POST',
            body: JSON.stringify(reviewData)
        });
    },

    getProductReviews(productId) {
        return this.request(`/products/${productId}/reviews`);
    },

    getOrderReviews(orderId) {
        return this.request(`/orders/${orderId}/reviews`);
    }
};

