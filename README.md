# Bryaly Crew

Plataforma de e-commerce construida con **Spring Boot 3**, **MySQL** y **Bootstrap 5** con iconos de Material Design.

## Tecnologías

| Capa | Tecnología |
|------|-----------|
| Backend | Spring Boot 3.2.5 · Spring Data JPA · Spring Validation |
| Base de datos | MySQL 8 |
| Frontend | Bootstrap 5.3.3 · Material Icons Outlined · Vanilla JS |
| Build | Apache Maven 3.9 · JDK 17 |

## Requisitos previos

- Java 17+
- MySQL 8 corriendo en `localhost:3306`
- Maven (incluido en `/apache-maven-3.9.6/`)

## Configuración de base de datos

En `src/main/resources/application.properties`:

```properties
spring.datasource.url=jdbc:mysql://localhost:3306/bryalycrew_db?useSSL=false&serverTimezone=UTC&createDatabaseIfNotExist=true
spring.datasource.username=root
spring.datasource.password=root
```

Cambia `username` y `password` si tu MySQL tiene credenciales distintas. La base de datos `bryalycrew_db` se crea automáticamente.

## Arrancar el servidor

```powershell
cd d:\PROYECTO
$env:JAVA_HOME = 'C:\Program Files\Java\jdk-17'
.\apache-maven-3.9.6\bin\mvn.cmd spring-boot:run
```

Luego abre: **http://localhost:8080**

## Credenciales de acceso

| Rol | Email | Contraseña |
|-----|-------|-----------|
| Administrador | `admin@tienda.com` | `admin123` |
| Cliente 1 | `ana@cliente.com` | `cliente123` |
| Cliente 2 | `carlos@cliente.com` | `cliente123` |
| Cliente 3 | `sofia@cliente.com` | `cliente123` |

## Funcionalidades principales

- **Catálogo** con filtros por categoría y búsqueda
- **Carrito de compras** con validación de stock
- **Checkout** con dirección de entrega y tarjeta de pago validadas
- **Simulación de estados** de pedido automática cada 2 minutos: `PEDIDO → EN_TRANSITO → ENTREGADO`
- **Contador independiente por pedido** visible en "Mis Compras"
- **Privacidad de pedidos**: cada cliente solo ve sus propios pedidos; el admin ve todos
- **Comentarios/reseñas** en productos visibles para todos los usuarios
- **Panel de administración**: CRUD de productos con carga de imágenes desde disco
- **Registro de nuevos clientes** con datos en blanco (sin direcciones ni tarjetas predeterminadas)

## Validaciones

| Campo | Regla |
|-------|-------|
| Número de tarjeta | 15–16 dígitos numéricos |
| Fecha de expiración | Mayor al mes actual (MM/YY) |
| CVV | Exactamente 3 dígitos |
| Código postal | Exactamente 5 dígitos numéricos |
| Teléfono | Exactamente 10 dígitos numéricos |

## Estructura del proyecto

```
src/main/
├── java/com/fakeshop/
│   ├── config/          # DataInitializer, WebConfig
│   ├── controller/      # REST controllers
│   ├── dto/             # DTOs de peticion y respuesta
│   ├── entity/          # Entidades JPA
│   ├── exception/       # Excepciones personalizadas
│   ├── repository/      # Spring Data repositories
│   └── service/         # Logica de negocio
└── resources/
    ├── static/
    │   ├── css/style.css
    │   ├── js/          # app.js, auth.js, cart.js, etc.
    │   └── index.html
    └── application.properties
```

## Simulación de estados de pedido

Configurable en `application.properties`:

```properties
# Intervalo de revisión del scheduler (ms)
bryalycrew.scheduler.interval-ms=10000
# Segundos por cada transición de estado
bryalycrew.scheduler.transition-seconds=120
```

---

© 2026 Bryaly Crew
