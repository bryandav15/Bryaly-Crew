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
        log.info("Inicializando datos base para Fake Shop...");

        // 1. Seed Admin User (Natalia - nat / nat)
        User admin = userRepository.findByEmail("nat@fakeshop.com").orElseGet(() -> {
            User u = new User();
            u.setEmail("nat@fakeshop.com");
            u.setPassword(AuthService.hashPassword("nat"));
            u.setFullName("Natalia Gómez (Administradora)");
            u.setPhone("5510002000");
            u.setRole("ROLE_ADMIN");
            return userRepository.save(u);
        });

        // Also ensure username 'nat' maps to Natalia if searched directly
        if (!userRepository.existsByEmail("nat")) {
            User uNat = new User();
            uNat.setEmail("nat");
            uNat.setPassword(AuthService.hashPassword("nat"));
            uNat.setFullName("Natalia Gómez (Administradora)");
            uNat.setPhone("5510002000");
            uNat.setRole("ROLE_ADMIN");
            userRepository.save(uNat);
        }

        // 2. Seed Demo Client User
        User client = userRepository.findByEmail("cliente@fakeshop.com").orElseGet(() -> {
            User u = new User();
            u.setEmail("cliente@fakeshop.com");
            u.setPassword(AuthService.hashPassword("cliente123"));
            u.setFullName("Sofía Rodríguez Morales");
            u.setPhone("5541982345");
            u.setRole("ROLE_CLIENT");
            return userRepository.save(u);
        });

        // 3. Seed 3 Shipping Addresses for Client
        if (addressRepository.countByUserId(client.getId()) == 0) {
            Address addr1 = new Address();
            addr1.setUserId(client.getId());
            addr1.setAlias("Casa Principal");
            addr1.setRecipientName("Sofía Rodríguez");
            addr1.setStreet("Av. Paseo de las Palmas 405, Int 302");
            addr1.setColony("Lomas de Chapultepec");
            addr1.setCity("Ciudad de México");
            addr1.setState("CDMX");
            addr1.setPostalCode("11000");
            addr1.setCountry("México");
            addr1.setPhone("5541982345");
            addr1.setIsDefault(true);
            addressRepository.save(addr1);

            Address addr2 = new Address();
            addr2.setUserId(client.getId());
            addr2.setAlias("Oficina Corporativa");
            addr2.setRecipientName("Sofía Rodríguez (Recepción)");
            addr2.setStreet("Av. Insurgentes Sur 1602, Piso 14");
            addr2.setColony("Crédito Constructor");
            addr2.setCity("Ciudad de México");
            addr2.setState("CDMX");
            addr2.setPostalCode("03940");
            addr2.setCountry("México");
            addr2.setPhone("5555123400");
            addr2.setIsDefault(false);
            addressRepository.save(addr2);

            Address addr3 = new Address();
            addr3.setUserId(client.getId());
            addr3.setAlias("Casa de Campo");
            addr3.setRecipientName("Familia Rodríguez");
            addr3.setStreet("Calzada de los Ángeles 45");
            addr3.setColony("Centro Histórico");
            addr3.setCity("Valle de Bravo");
            addr3.setState("Estado de México");
            addr3.setPostalCode("51200");
            addr3.setCountry("México");
            addr3.setPhone("7261234567");
            addr3.setIsDefault(false);
            addressRepository.save(addr3);
        }

        // 4. Seed Saved Payment Methods for Client
        if (paymentMethodRepository.findByUserIdOrderByIdAsc(client.getId()).isEmpty()) {
            PaymentMethod pm1 = new PaymentMethod();
            pm1.setUserId(client.getId());
            pm1.setCardHolder("SOFIA RODRIGUEZ");
            pm1.setLast4Digits("4242");
            pm1.setBrand("Visa");
            pm1.setExpMonth("12");
            pm1.setExpYear("2028");
            paymentMethodRepository.save(pm1);

            PaymentMethod pm2 = new PaymentMethod();
            pm2.setUserId(client.getId());
            pm2.setCardHolder("SOFIA RODRIGUEZ");
            pm2.setLast4Digits("8812");
            pm2.setBrand("Mastercard");
            pm2.setExpMonth("08");
            pm2.setExpYear("2027");
            paymentMethodRepository.save(pm2);
        }

        // 5. Seed Clothing Products
        if (productRepository.count() == 0) {
            List<Product> products = List.of(
                createProduct("Sudadera Oversize Minimalist", "Sudadera de algodón orgánico 100% perchado con capucha doble y bolsillo canguro. Corte relajado de tendencia urbana.", new BigDecimal("899.00"), 45, "Sudaderas", "XS,S,M,L,XL", "Negro Lavado,Beige Arena,Gris Jaspe", "https://images.unsplash.com/photo-1556905055-8f358a7a47b2?auto=format&fit=crop&w=800&q=80", 4.8, 12),
                createProduct("Chaqueta Bomber Aviator Premium", "Chaqueta acolchada impermeable con forro térmico y cremalleras metálicas YKK reforzadas. Estilo atemporal y corte ergonómico.", new BigDecimal("1599.00"), 28, "Chaquetas", "S,M,L,XL", "Verde Militar,Negro Mate,Azul Marino", "https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=800&q=80", 4.9, 18),
                createProduct("Camiseta Heavyweight Graphic Tee", "Camiseta de alto gramaje (240 GSM) con cuello reforzado de canalé y serigrafía de alta densidad en el pecho.", new BigDecimal("449.00"), 60, "Camisetas", "XS,S,M,L,XL,XXL", "Blanco Puro,Negro Ónix,Oliva", "https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=800&q=80", 4.7, 24),
                createProduct("Jeans Carpenter Relaxed Fit", "Pantalón de mezclilla 100% rígida 14oz con bolsillos utilitarios laterales y costuras triples de máxima durabilidad.", new BigDecimal("1199.00"), 35, "Pantalones", "28,30,32,34,36", "Azul Deslavado,Crudo,Negro", "https://images.unsplash.com/photo-1542272604-780c96856592?auto=format&fit=crop&w=800&q=80", 4.6, 9),
                createProduct("Sneakers Urban Runner Retro 90s", "Tenis deportivos con suela de espuma EVA amortiguada, paneles de gamuza genuina y malla transpirable de alto rendimiento.", new BigDecimal("1899.00"), 20, "Calzado", "25,26,27,28,29", "Blanco/Gris,Negro/Neón,Beige/Miel", "https://images.unsplash.com/photo-1552346154-21d32810aba3?auto=format&fit=crop&w=800&q=80", 5.0, 31),
                createProduct("Gorra Canvas Vintage Washed", "Gorra no estructurada de 6 paneles en lona deslavada con hebilla metálica ajustable y visera curvada.", new BigDecimal("349.00"), 50, "Accesorios", "Única", "Terracota,Verde Musgo,Negro Carbón", "https://images.unsplash.com/photo-1588850561407-ed78c282e89b?auto=format&fit=crop&w=800&q=80", 4.5, 8),
                createProduct("Camisa Cuadros Flannel Oversized", "Camisa leñadora de franela cepillada suave al tacto con botones de concha y bolsillos frontales gemelos.", new BigDecimal("799.00"), 30, "Camisetas", "S,M,L,XL", "Rojo/Negro,Azul/Gris,Verde/Pino", "https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?auto=format&fit=crop&w=800&q=80", 4.8, 14),
                createProduct("Hoodie Fleece Tech Performance", "Sudadera técnica con tejido transpirable termo-regulador, detalles reflectivos y pasamontañas integrado.", new BigDecimal("1299.00"), 22, "Sudaderas", "S,M,L,XL", "Gris Oscuro,Negro,Azul Cobalto", "https://images.unsplash.com/photo-1509967419530-da38b4704bc6?auto=format&fit=crop&w=800&q=80", 4.9, 19),
                createProduct("Pantalón Cargo Táctico Multi-Pocket", "Pantalón con 8 bolsillos reforzados, cintas de ajuste en tobillo y tejido ripstop anti-desgarros.", new BigDecimal("1099.00"), 40, "Pantalones", "28,30,32,34,36", "Negro Noche,Verde Caqui,Camuflaje", "https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?auto=format&fit=crop&w=800&q=80", 4.7, 16),
                createProduct("Abrigo Trench Clásico Resistente al Agua", "Abrigo gabardina de doble botonadura con cinturón ajustable y forro interior satinado.", new BigDecimal("2499.00"), 15, "Chaquetas", "S,M,L,XL", "Beige Camel,Negro Ébano", "https://images.unsplash.com/photo-1539533018447-63fcce2678e3?auto=format&fit=crop&w=800&q=80", 5.0, 11),
                createProduct("Mochila Urban Roll-Top Impermeable", "Mochila ergonómica de 25L con compartimento acolchado para laptop de 16'', cierre impermeable y hebilla magnética.", new BigDecimal("999.00"), 25, "Accesorios", "Única", "Negro Asfalto,Gris Grafito", "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=800&q=80", 4.8, 15),
                createProduct("Botines Chelsea Cuero Nobuk", "Botines artesanales con elásticos laterales reforzados, suela de caucho crepé y plantilla memory foam.", new BigDecimal("2199.00"), 18, "Calzado", "25,26,27,28,29", "Café Tabaco,Negro Mate,Arena", "https://images.unsplash.com/photo-1638247025967-b4e38f787b76?auto=format&fit=crop&w=800&q=80", 4.9, 21)
            );
            productRepository.saveAll(products);
            log.info("Catálogo de ropa inicializado con {} productos", products.size());
        }

        // 6. Seed Sample Completed Order with Review
        if (orderRepository.count() == 0) {
            Product p1 = productRepository.findAll().get(0);
            Order deliveredOrder = new Order();
            deliveredOrder.setTrackingNumber("FS-TRACK-DEMO-ENTREGADO");
            deliveredOrder.setUserId(client.getId());
            deliveredOrder.setCustomerName(client.getFullName());
            deliveredOrder.setCustomerEmail(client.getEmail());
            deliveredOrder.setStatus("ENTREGADO");
            deliveredOrder.setSubtotal(p1.getPrice());
            deliveredOrder.setShippingFee(BigDecimal.ZERO);
            deliveredOrder.setTotal(p1.getPrice());
            deliveredOrder.setShippingAddressText("Casa Principal - Sofía Rodríguez, Av. Paseo de las Palmas 405, CDMX");
            deliveredOrder.setPaymentSummary("Visa terminada en **** 4242");
            deliveredOrder.setCarrier("FakeExpress Logistics");
            deliveredOrder.setCreatedAt(LocalDateTime.now().minusDays(3));
            deliveredOrder.setShippedAt(LocalDateTime.now().minusDays(2));
            deliveredOrder.setDeliveredAt(LocalDateTime.now().minusDays(1));

            OrderItem item = new OrderItem();
            item.setOrder(deliveredOrder);
            item.setProductId(p1.getId());
            item.setProductName(p1.getName());
            item.setProductImageUrl(p1.getImageUrl());
            item.setSize("M");
            item.setColor("Negro Lavado");
            item.setQuantity(1);
            item.setUnitPrice(p1.getPrice());
            item.setSubtotal(p1.getPrice());
            deliveredOrder.addItem(item);

            Order savedOrder = orderRepository.save(deliveredOrder);

            // Sample Review
            Review review = new Review();
            review.setOrderId(savedOrder.getId());
            review.setProductId(p1.getId());
            review.setUserId(client.getId());
            review.setUserName(client.getFullName());
            review.setRating(5);
            review.setComment("¡Increíble calidad del tejido! La sudadera queda perfecta y el envío fue súper rápido.");
            review.setCreatedAt(LocalDateTime.now().minusHours(12));
            reviewRepository.save(review);
        }

        log.info("Datos iniciales cargados correctamente.");
    }

    private Product createProduct(String name, String desc, BigDecimal price, int stock, String category, String sizes, String colors, String img, double rating, int reviews) {
        Product p = new Product();
        p.setName(name);
        p.setDescription(desc);
        p.setPrice(price);
        p.setStock(stock);
        p.setCategory(category);
        p.setSizes(sizes);
        p.setColors(colors);
        p.setImageUrl(img);
        p.setRatingAverage(rating);
        p.setReviewCount(reviews);
        p.setActive(true);
        p.setCreatedAt(LocalDateTime.now());
        return p;
    }
}
