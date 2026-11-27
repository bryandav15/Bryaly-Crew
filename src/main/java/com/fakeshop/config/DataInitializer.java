package com.fakeshop.config;

import com.fakeshop.entity.*;
import com.fakeshop.repository.*;
import com.fakeshop.service.AuthService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

/**
 * Inicializador de datos base al arrancar Spring Boot.
 * Aqui se crean:
 * - Unicamente 1 cuenta de Administrador
 * - 3 cuentas distintas de Clientes con sus direcciones y tarjetas de ejemplo
 * - Productos base y comentarios iniciales visibles para todos los usuarios
 */
@Component
public class DataInitializer implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DataInitializer.class);

    private final UserRepository userRepository;
    private final AddressRepository addressRepository;
    private final PaymentMethodRepository paymentMethodRepository;
    private final ProductRepository productRepository;
    private final OrderRepository orderRepository;
    private final ReviewRepository reviewRepository;

    public DataInitializer(UserRepository userRepository,
                           AddressRepository addressRepository,
                           PaymentMethodRepository paymentMethodRepository,
                           ProductRepository productRepository,
                           OrderRepository orderRepository,
                           ReviewRepository reviewRepository) {
        this.userRepository = userRepository;
        this.addressRepository = addressRepository;
        this.paymentMethodRepository = paymentMethodRepository;
        this.productRepository = productRepository;
        this.orderRepository = orderRepository;
        this.reviewRepository = reviewRepository;
    }

    @Override
    public void run(String... args) {
        log.info("Inicializando usuarios y catalogo base...");

        // =====================================================================
        // 1. UNICO ADMINISTRADOR DEL SISTEMA
        // Aqui puedes modificar el correo o la contrasena del unico administrador
        // =====================================================================
        List<User> existingAdmins = userRepository.findByRole("ROLE_ADMIN");
        // Si existian otros administradores de pruebas anteriores, los limpiamos para dejar solo 1
        for (User existing : existingAdmins) {
            if (!"admin@tienda.com".equalsIgnoreCase(existing.getEmail())) {
                userRepository.delete(existing);
            }
        }

        User admin = userRepository.findByEmail("admin@tienda.com").orElseGet(User::new);
        admin.setEmail("admin@tienda.com");
        admin.setPassword(AuthService.hashPassword("admin123"));
        admin.setFullName("Administrador General");
        admin.setPhone("5510002000");
        admin.setRole("ROLE_ADMIN");
        admin = userRepository.save(admin);
        log.info("Administrador unico listo: {}", admin.getEmail());

        // =====================================================================
        // 2. TRES USUARIOS CLIENTES DISTINTOS
        // Aqui puedes modificar los datos o contrasenas de los 3 clientes base
        // =====================================================================
        User client1 = ensureClient(
                "cliente1@tienda.com",
                "cliente123",
                "Sofia Rodriguez Morales",
                "5541982345",
                "Av. Paseo de las Palmas",
                "405",
                "Lomas de Chapultepec",
                "Ciudad de Mexico",
                "CDMX",
                "11000",
                "SOFIA RODRIGUEZ",
                "4242",
                "Visa"
        );

        User client2 = ensureClient(
                "cliente2@tienda.com",
                "cliente123",
                "Carlos Mendoza Lopez",
                "5523456789",
                "Av. Insurgentes Sur",
                "1602",
                "Credito Constructor",
                "Ciudad de Mexico",
                "CDMX",
                "03940",
                "CARLOS MENDOZA",
                "8812",
                "Mastercard"
        );

        User client3 = ensureClient(
                "cliente3@tienda.com",
                "cliente123",
                "Valeria Torres Ramirez",
                "5587654321",
                "Calle Madero",
                "118",
                "Centro",
                "Guadalajara",
                "Jalisco",
                "44100",
                "VALERIA TORRES",
                "5100",
                "Mastercard"
        );

        // =====================================================================
        // 3. PRODUCTOS INICIALES (CON IMAGEN PLACEHOLDER EDITABLE POR EL ADMIN)
        // =====================================================================
        if (productRepository.count() == 0) {
            List<Product> products = List.of(
                createProduct("Sudadera Oversize Basica", "Sudadera de algodon 100% con capucha y bolsillo delantero.", new BigDecimal("899.00"), 30, "Sudaderas", "XS,S,M,L,XL", "Negro,Beige,Gris", "/img/placeholder.svg"),
                createProduct("Chaqueta Bomber Clasica", "Chaqueta ligera resistente al viento con cierre metalico.", new BigDecimal("1499.00"), 20, "Chaquetas", "S,M,L,XL", "Verde,Negro,Azul Marino", "/img/placeholder.svg"),
                createProduct("Camiseta Algodon 240g", "Camiseta de corte regular y tela gruesa de alta duracion.", new BigDecimal("449.00"), 45, "Camisetas", "XS,S,M,L,XL", "Blanco,Negro,Oliva", "/img/placeholder.svg"),
                createProduct("Pantalon Mezclilla Recto", "Pantalon de mezclilla corte recto con bolsillos reforzados.", new BigDecimal("1199.00"), 25, "Pantalones", "28,30,32,34,36", "Azul,Negro", "/img/placeholder.svg"),
                createProduct("Tenis Urbanos Blancos", "Calzado comodo con suela de goma antiderrapante.", new BigDecimal("1699.00"), 18, "Calzado", "25,26,27,28,29", "Blanco,Negro", "/img/placeholder.svg"),
                createProduct("Gorra Lona Lavada", "Gorra de 6 paneles con hebilla metalica ajustable.", new BigDecimal("349.00"), 40, "Accesorios", "Unica", "Terracota,Verde,Negro", "/img/placeholder.svg")
            );
            productRepository.saveAll(products);
            log.info("Catalogo inicializado con {} productos", products.size());
        }

        // =====================================================================
        // 4. COMENTARIOS INICIALES DE LOS 3 CLIENTES EN UN PRODUCTO
        // =====================================================================
        if (reviewRepository.count() == 0 && productRepository.count() > 0) {
            Product firstProduct = productRepository.findAll().get(0);
            seedReview(firstProduct, client1, 5, "Muy buena tela y la talla corresponde perfectamente.");
            seedReview(firstProduct, client2, 4, "Comoda para uso diario y llego en buen estado.");
            seedReview(firstProduct, client3, 5, "Excelente calidad en las costuras, la recomiendo.");

            firstProduct.setRatingAverage(4.7);
            firstProduct.setReviewCount(3);
            productRepository.save(firstProduct);
        }

        log.info("Datos iniciales cargados.");
    }

    private User ensureClient(String email, String rawPassword, String fullName, String phone,
                              String street, String streetNumber, String colony, String city, String state, String cp,
                              String cardHolder, String last4, String brand) {
        User client = userRepository.findByEmail(email).orElseGet(() -> {
            User u = new User();
            u.setEmail(email);
            u.setPassword(AuthService.hashPassword(rawPassword));
            u.setFullName(fullName);
            u.setPhone(phone);
            u.setRole("ROLE_CLIENT");
            return userRepository.save(u);
        });

        if (addressRepository.countByUserId(client.getId()) == 0) {
            Address addr = new Address();
            addr.setUserId(client.getId());
            addr.setAlias("Casa");
            addr.setRecipientName(fullName);
            addr.setStreet(street);
            addr.setStreetNumber(streetNumber);
            addr.setColony(colony);
            addr.setCity(city);
            addr.setState(state);
            addr.setPostalCode(cp);
            addr.setCountry("Mexico");
            addr.setPhone(phone);
            addr.setIsDefault(true);
            addressRepository.save(addr);
        }

        if (paymentMethodRepository.findByUserIdOrderByIdAsc(client.getId()).isEmpty()) {
            PaymentMethod pm = new PaymentMethod();
            pm.setUserId(client.getId());
            pm.setCardHolder(cardHolder);
            pm.setLast4Digits(last4);
            pm.setBrand(brand);
            pm.setExpMonth("12");
            pm.setExpYear("2028");
            paymentMethodRepository.save(pm);
        }

        return client;
    }

    private void seedReview(Product product, User user, int rating, String comment) {
        Review r = new Review();
        r.setOrderId(0L);
        r.setProductId(product.getId());
        r.setUserId(user.getId());
        r.setUserName(user.getFullName());
        r.setRating(rating);
        r.setComment(comment);
        r.setCreatedAt(LocalDateTime.now().minusHours(2));
        reviewRepository.save(r);
    }

    private Product createProduct(String name, String desc, BigDecimal price, int stock,
                                  String category, String sizes, String colors, String img) {
        Product p = new Product();
        p.setName(name);
        p.setDescription(desc);
        p.setPrice(price);
        p.setStock(stock);
        p.setCategory(category);
        p.setSizes(sizes);
        p.setColors(colors);
        p.setImageUrl(img);
        p.setRatingAverage(0.0);
        p.setReviewCount(0);
        p.setActive(true);
        p.setCreatedAt(LocalDateTime.now());
        return p;
    }
}
