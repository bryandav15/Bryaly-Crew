# FAKE-SHOP: E-Commerce de Ropa Urbana & Streetwear

Plataforma completa de comercio electrónico para ropa urbana y streetwear construida con **Spring Boot 3 (Java 17)**, persistencia en **MySQL**, arquitectura estricta en 3 capas, simulación de estados de paquete mediante tareas programadas (`@Scheduled`), sistema de 3 direcciones de envío, reseñas dinámicas y frontend responsivo con sincronización en tiempo real con los parámetros de la URL.

---

## 1. Arquitectura del Sistema (3 Capas)

El proyecto sigue una separación estricta de responsabilidades:

1. **Capa 1: Controladores REST (`com.fakeshop.controller`)**
   - Validación exhaustiva de parámetros de entrada con retornos `HTTP 400 Bad Request`.
   - Formato estandarizado de respuesta JSON en 3 propiedades:
     ```json
     {
       "success": true,
       "message": "Operación exitosa",
       "data": { ... }
     }
     ```
   - Bloques `try-catch` individuales en cada método para capturar excepciones del servicio y formatear los códigos HTTP (`400`, `401`, `404`, `500`).
   - Soporte de **actualización dinámica**: solo los campos no nulos recibidos en el payload son modificados en la base de datos.

2. **Capa 2: Servicios de Negocio (`com.fakeshop.service`)**
   - Implementación de reglas de negocio, cálculo de subtotales, control de inventario y transiciones de pedidos.
   - **Sin bloques try-catch**: cualquier error lanza excepciones de negocio (`BadRequestException`, `ResourceNotFoundException`, `UnauthorizedException`) que se propagan limpiamente hacia el controlador.

3. **Capa 3: Repositorios JPA (`com.fakeshop.repository`)**
   - Interfaces `JpaRepository` directas conectadas a MySQL (`fakeshop_db`), sin try-catch.

---

## 2. Características y Módulos Principales

### Gestión de Usuarios & Roles
- **Registro Web**: Todo usuario nuevo que se registra desde la página web recibe automáticamente el rol `ROLE_CLIENT`.
- **Administrador**: Configurado e inicializado desde la base de datos con rol `ROLE_ADMIN`.
- **Credenciales Iniciales de Prueba**:
  - **Administradora**: Usuario `nat` (o `nat@fakeshop.com`) / Contraseña `nat`
  - **Cliente Demo**: Correo `cliente@fakeshop.com` / Contraseña `cliente123`
- **Manejo de hasta 3 Direcciones de Envío**: Cada cliente puede guardar y seleccionar hasta 3 direcciones con alias (*Casa*, *Trabajo*, *Otra*).

### Catálogo de Prendas y CRUD de Administrador
- Prendas categorizadas en: *Sudaderas*, *Camisetas*, *Chaquetas*, *Pantalones*, *Calzado*, *Accesorios*.
- Paginación server-side optimizada (`page`, `size`) para escalabilidad a grandes volúmenes de datos.
- Panel de Administración para **Alta**, **Baja** y **Modificación Dinámica** de productos con subida de imágenes y stock.

### Carrito y Checkout
- Drawer lateral de carrito con cálculo en vivo de subtotal, envío gratis en compras mayores a $999 MXN y total.
- Selector interactivo de las 3 direcciones de envío del cliente.
- Procesamiento de pago simulado.

### Simulación de Envío con Cron (`@Scheduled`) y Rastreo
- **3 Estados de Orden**:
  1. `EN_ESPERA` (Preparación en almacén)
  2. `ENVIADO` (En camino con FakeExpress Logistics)
  3. `ENTREGADO` (Paquete recibido por el cliente)
- Tarea programada en segundo plano (`OrderSchedulerService`) que avanza periódicamente las órdenes activas.
- Botón de aceleración rápida en la vista de rastreo para demostraciones en tiempo real.

### Calificaciones y Reseñas Bloqueadas hasta la Entrega
- El sistema valida que el paquete esté en estado `ENTREGADO` para desbloquear el formulario de 1 a 5 estrellas y comentarios.
- Si se intenta enviar una reseña antes de la entrega, el backend rechaza la solicitud con `HTTP 400`.

### Frontend Responsivo y Sincronización de URL (URL Sync)
- **Breakpoints Responsivos**:
  - `xs (< 576px)`: Teléfonos móviles.
  - `sm (< 768px)`: Teléfonos grandes y tablets pequeñas.
  - `md (< 992px)`: Tablets (iPad) y laptops pequeñas.
  - `lg (< 1200px)`: Laptops y monitores estándar.
  - `xl (>= 1200px)`: Pantallas de escritorio grandes.
- **Sincronización Bidireccional de URL**:
  - Búsqueda: `?q=sudaderas`
  - Botón para limpiar búsqueda (elimina `q` de la URL)
  - Paginación: `?page=2`
  - Categoría: `?cat=Chaquetas`
  - Rastreo directo: `?track=FS-TRACK-DEMO-ENTREGADO`

---

## 3. Requisitos y Configuración Local

### Requisitos Previos:
- **Java 17** o superior
- **MySQL 8.0** en ejecución (puerto 3306)
- **Maven 3.8+**

### Configuración de Base de Datos (`application.properties`):
```properties
spring.datasource.url=jdbc:mysql://localhost:3306/fakeshop_db?useSSL=false&serverTimezone=UTC&allowPublicKeyRetrieval=true&createDatabaseIfNotExist=true
spring.datasource.username=root
spring.datasource.password=root
spring.jpa.hibernate.ddl-auto=update
```

### Ejecutar el Proyecto:
```bash
# Compilar y ejecutar con Maven
mvn spring-boot:run
```

La aplicación estará disponible en: **`http://localhost:8080`**

---

## 4. Estructura del Código

```
src/
├── main/
│   ├── java/com/fakeshop/
│   │   ├── FakeShopApplication.java
│   │   ├── config/
│   │   │   └── DataInitializer.java
│   │   ├── controller/
│   │   │   ├── AuthController.java
│   │   │   ├── ProductController.java
│   │   │   ├── CartController.java
│   │   │   ├── OrderController.java
│   │   │   ├── ReviewController.java
│   │   │   ├── AddressController.java
│   │   │   ├── UserController.java
│   │   │   └── PaymentMethodController.java
│   │   ├── dto/
│   │   ├── entity/
│   │   ├── exception/
│   │   ├── repository/
│   │   └── service/
│   └── resources/
│       ├── application.properties
│       └── static/
│           ├── index.html
│           ├── css/
│           │   └── style.css
│           └── js/
│               ├── api.js
│               ├── app.js
│               ├── auth.js
│               ├── products.js
│               ├── cart.js
│               ├── tracking.js
│               ├── reviews.js
│               ├── admin.js
│               └── profile.js
```

---

## Licencia & Créditos
Proyecto desarrollado para demostración y portafolio de ingeniería de software.
© 2026 FakeShop Apparel Inc.
