package com.fakeshop.service;

import com.fakeshop.dto.*;
import com.fakeshop.entity.*;
import com.fakeshop.exception.BadRequestException;
import com.fakeshop.exception.ResourceNotFoundException;
import com.fakeshop.repository.*;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.Random;

/**
 * Servicio principal de pedidos (compras).
 * Aqui se validan direccion y tarjeta, se reduce el stock de cada producto y se guarda la compra en MySQL.
 */
@Service
public class OrderService {

    private final OrderRepository orderRepository;
    private final CartItemRepository cartItemRepository;
    private final ProductRepository productRepository;
    private final AddressRepository addressRepository;
    private final PaymentMethodRepository paymentMethodRepository;
    private final UserRepository userRepository;

    public OrderService(OrderRepository orderRepository,
                        CartItemRepository cartItemRepository,
                        ProductRepository productRepository,
                        AddressRepository addressRepository,
                        PaymentMethodRepository paymentMethodRepository,
                        UserRepository userRepository) {
        this.orderRepository = orderRepository;
        this.cartItemRepository = cartItemRepository;
        this.productRepository = productRepository;
        this.addressRepository = addressRepository;
        this.paymentMethodRepository = paymentMethodRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public OrderResponseDTO checkout(Long userId, CheckoutRequestDTO dto) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Usuario no encontrado"));

        if ("ROLE_ADMIN".equals(user.getRole())) {
            throw new BadRequestException("La cuenta de administrador solo gestiona productos y pedidos; usa una cuenta de cliente para comprar");
        }

        List<CartItem> cartItems = cartItemRepository.findByUserIdOrderByCreatedAtAsc(userId);
        if (cartItems.isEmpty()) {
            throw new BadRequestException("El carrito de compras está vacío");
        }

        // 1. Validar y obtener direccion de entrega
        String shippingAddressText = resolveAndValidateAddress(userId, user, dto);

        // 2. Validar y obtener metodo de pago (tarjeta)
        String paymentSummary = resolveAndValidatePayment(userId, dto);

        // 3. Verificar stock disponible y calcular subtotal
        BigDecimal subtotal = BigDecimal.ZERO;
        for (CartItem item : cartItems) {
            Product product = item.getProduct();
            if (!Boolean.TRUE.equals(product.getActive())) {
                throw new BadRequestException("El producto '" + product.getName() + "' ya no está activo");
            }
            if (product.getStock() < item.getQuantity()) {
                throw new BadRequestException("Stock insuficiente para '" + product.getName() + "'. Disponible: " + product.getStock());
            }
            subtotal = subtotal.add(item.getUnitPrice().multiply(BigDecimal.valueOf(item.getQuantity())));
        }

        // Aqui puedes modificar el monto minimo para envio gratis (999.00) y el costo de envio (99.00)
        BigDecimal shippingFee = subtotal.compareTo(new BigDecimal("999.00")) >= 0 ? BigDecimal.ZERO : new BigDecimal("99.00");
        BigDecimal total = subtotal.add(shippingFee);

        // Generar numero de guia unico
        String randomSuffix = String.format("%05d", new Random().nextInt(100000));
        String datePrefix = LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyyMMdd"));
        String trackingNumber = "PED-" + datePrefix + "-" + randomSuffix;

        Order order = new Order();
        order.setTrackingNumber(trackingNumber);
        order.setUserId(userId);
        order.setCustomerName(user.getFullName());
        order.setCustomerEmail(user.getEmail());
        // Estado inicial de toda compra nueva: PEDIDO
        order.setStatus("PEDIDO");
        order.setSubtotal(subtotal);
        order.setShippingFee(shippingFee);
        order.setTotal(total);
        order.setShippingAddressText(shippingAddressText);
        order.setPaymentSummary(paymentSummary);
        order.setCarrier("Paqueteria Nacional");
        order.setCreatedAt(LocalDateTime.now());

        // 4. Descontar stock de cada producto comprado y guardar los renglones de la orden
        for (CartItem ci : cartItems) {
            Product product = ci.getProduct();
            product.setStock(product.getStock() - ci.getQuantity());
            productRepository.save(product);

            OrderItem orderItem = new OrderItem();
            orderItem.setOrder(order);
            orderItem.setProductId(product.getId());
            orderItem.setProductName(product.getName());
            orderItem.setProductImageUrl(product.getImageUrl());
            orderItem.setSize(ci.getSelectedSize());
            orderItem.setColor(ci.getSelectedColor());
            orderItem.setQuantity(ci.getQuantity());
            orderItem.setUnitPrice(ci.getUnitPrice());
            orderItem.setSubtotal(ci.getUnitPrice().multiply(BigDecimal.valueOf(ci.getQuantity())));

            order.addItem(orderItem);
        }

        Order savedOrder = orderRepository.save(order);

        // Vaciar carrito del usuario tras confirmar la compra
        cartItemRepository.deleteByUserId(userId);

        return toOrderResponseDTO(savedOrder);
    }

    private String resolveAndValidateAddress(Long userId, User user, CheckoutRequestDTO dto) {
        if (dto.getAddressId() != null) {
            Address address = addressRepository.findByIdAndUserId(dto.getAddressId(), userId)
                    .orElseThrow(() -> new BadRequestException("La dirección de envío seleccionada no existe"));
            return address.getFormattedAddress();
        }

        // Si el cliente captura una direccion nueva en el checkout, validamos calle, numero, CP y telefono
        if (dto.getCustomStreet() != null && !dto.getCustomStreet().isBlank()) {
            String street = dto.getCustomStreet().trim();
            String streetNum = dto.getCustomStreetNumber() != null ? dto.getCustomStreetNumber().trim() : "";
            String colony = dto.getCustomColony() != null ? dto.getCustomColony().trim() : "";
            String city = dto.getCustomCity() != null ? dto.getCustomCity().trim() : "";
            String state = dto.getCustomState() != null ? dto.getCustomState().trim() : "";
            String cp = dto.getCustomPostalCode() != null ? dto.getCustomPostalCode().trim() : "";
            String phone = dto.getCustomPhone() != null ? dto.getCustomPhone().replaceAll("[\\s-]+", "") : "";
            String recipient = (dto.getCustomRecipientName() != null && !dto.getCustomRecipientName().isBlank())
                    ? dto.getCustomRecipientName().trim() : user.getFullName();

            if (street.length() < 2) {
                throw new BadRequestException("La calle de entrega es obligatoria");
            }
            if (streetNum.isEmpty()) {
                throw new BadRequestException("El número exterior/interior es obligatorio");
            }
            if (city.isEmpty() || state.isEmpty()) {
                throw new BadRequestException("La ciudad y el estado son obligatorios");
            }
            if (!cp.matches("^\\d{5}$")) {
                throw new BadRequestException("El código postal debe tener exactamente 5 dígitos numéricos");
            }
            if (!phone.matches("^\\d{10}$")) {
                throw new BadRequestException("El número de contacto debe tener exactamente 10 dígitos numéricos");
            }

            if (Boolean.TRUE.equals(dto.getSaveAddress()) && addressRepository.countByUserId(userId) < 3) {
                Address newAddr = new Address();
                newAddr.setUserId(userId);
                newAddr.setAlias("Entrega");
                newAddr.setRecipientName(recipient);
                newAddr.setStreet(street);
                newAddr.setStreetNumber(streetNum);
                newAddr.setColony(colony);
                newAddr.setCity(city);
                newAddr.setState(state);
                newAddr.setPostalCode(cp);
                newAddr.setCountry("Mexico");
                newAddr.setPhone(phone);
                newAddr.setIsDefault(addressRepository.countByUserId(userId) == 0);
                addressRepository.save(newAddr);
            }

            return recipient + ", " + street + " #" + streetNum +
                    (colony.isEmpty() ? "" : ", Col. " + colony) +
                    ", " + city + ", " + state + " C.P. " + cp + " (Tel: " + phone + ")";
        }

        throw new BadRequestException("Debes seleccionar o capturar una dirección de entrega válida");
    }

    private String resolveAndValidatePayment(Long userId, CheckoutRequestDTO dto) {
        String cleanCvv = dto.getCvv() != null ? dto.getCvv().trim() : "";
        if (!cleanCvv.matches("^\\d{3}$")) {
            throw new BadRequestException("Debes ingresar un CVV válido de 3 dígitos numéricos");
        }

        if (dto.getPaymentMethodId() != null) {
            PaymentMethod pm = paymentMethodRepository.findByIdAndUserId(dto.getPaymentMethodId(), userId)
                    .orElseThrow(() -> new BadRequestException("Tarjeta seleccionada no válida"));
            // Re-verificar que la tarjeta guardada no haya expirado
            PaymentMethodService.validateAndNormalizeExpiration(pm.getExpMonth(), pm.getExpYear());
            return pm.getBrand() + " terminada en **** " + pm.getLast4Digits();
        }

        // Validacion de tarjeta nueva ingresada en el checkout
        String cardHolder = dto.getCardHolder() != null ? dto.getCardHolder().trim() : "";
        if (cardHolder.length() < 3) {
            throw new BadRequestException("El nombre del titular de la tarjeta es obligatorio");
        }

        String cleanNumber = dto.getCardNumber() != null ? dto.getCardNumber().replaceAll("[\\s-]+", "") : "";
        if (!cleanNumber.matches("^\\d{15,16}$") || cleanNumber.matches("^0+$")) {
            throw new BadRequestException("El número de tarjeta debe tener entre 15 y 16 dígitos numéricos válidos");
        }

        String expDate = dto.getExpDate() != null ? dto.getExpDate().trim() : "";
        String[] expParts = expDate.split("/");
        if (expParts.length != 2) {
            throw new BadRequestException("La fecha de expiración debe tener formato MM/AA");
        }
        String expMonth = expParts[0].trim();
        String expYear = PaymentMethodService.validateAndNormalizeExpiration(expMonth, expParts[1].trim());

        String last4 = cleanNumber.substring(cleanNumber.length() - 4);
        String brand = "Visa";
        if (cleanNumber.startsWith("5")) brand = "Mastercard";
        else if (cleanNumber.startsWith("3")) brand = "AMEX";

        if (Boolean.TRUE.equals(dto.getSaveCard())) {
            PaymentMethod pm = new PaymentMethod();
            pm.setUserId(userId);
            pm.setCardHolder(cardHolder.toUpperCase());
            pm.setLast4Digits(last4);
            pm.setBrand(brand);
            pm.setExpMonth(expMonth);
            pm.setExpYear(expYear);
            paymentMethodRepository.save(pm);
        }

        return brand + " terminada en **** " + last4;
    }

    public OrderResponseDTO getOrderByTrackingNumber(String trackingNumber) {
        Order order = orderRepository.findByTrackingNumber(trackingNumber.trim())
                .orElseThrow(() -> new ResourceNotFoundException("No se encontró ningún pedido con la guía: " + trackingNumber));
        return toOrderResponseDTO(order);
    }

    public OrderResponseDTO getOrderById(Long orderId) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Pedido no encontrado con ID: " + orderId));
        return toOrderResponseDTO(order);
    }

    public PageResponseDTO<OrderResponseDTO> getUserOrders(Long userId, int page, int size) {
        Pageable pageable = PageRequest.of(Math.max(0, page), Math.max(1, size), Sort.by(Sort.Direction.DESC, "createdAt"));
        Page<Order> orderPage = orderRepository.findByUserIdOrderByCreatedAtDesc(userId, pageable);

        List<OrderResponseDTO> dtoList = orderPage.getContent().stream().map(this::toOrderResponseDTO).toList();
        return new PageResponseDTO<>(dtoList, orderPage.getNumber(), orderPage.getSize(), orderPage.getTotalElements(), orderPage.getTotalPages(), orderPage.isFirst(), orderPage.isLast());
    }

    public PageResponseDTO<OrderResponseDTO> getAllOrders(int page, int size) {
        Pageable pageable = PageRequest.of(Math.max(0, page), Math.max(1, size), Sort.by(Sort.Direction.DESC, "createdAt"));
        Page<Order> orderPage = orderRepository.findAllByOrderByCreatedAtDesc(pageable);

        List<OrderResponseDTO> dtoList = orderPage.getContent().stream().map(this::toOrderResponseDTO).toList();
        return new PageResponseDTO<>(dtoList, orderPage.getNumber(), orderPage.getSize(), orderPage.getTotalElements(), orderPage.getTotalPages(), orderPage.isFirst(), orderPage.isLast());
    }

    @Transactional
    public OrderResponseDTO updateOrderStatus(Long orderId, String newStatus) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Pedido no encontrado con ID: " + orderId));

        String statusUpper = newStatus.trim().toUpperCase();
        if (!statusUpper.equals("PEDIDO") && !statusUpper.equals("EN_TRANSITO") && !statusUpper.equals("ENTREGADO")) {
            throw new BadRequestException("Estado inválido. Debe ser: PEDIDO, EN_TRANSITO o ENTREGADO");
        }

        order.setStatus(statusUpper);
        if (statusUpper.equals("EN_TRANSITO") && order.getShippedAt() == null) {
            order.setShippedAt(LocalDateTime.now());
        } else if (statusUpper.equals("ENTREGADO")) {
            if (order.getShippedAt() == null) {
                order.setShippedAt(LocalDateTime.now().minusMinutes(2));
            }
            if (order.getDeliveredAt() == null) {
                order.setDeliveredAt(LocalDateTime.now());
            }
        }

        Order saved = orderRepository.save(order);
        return toOrderResponseDTO(saved);
    }

    @Transactional
    public OrderResponseDTO advanceStatus(Long orderId) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Pedido no encontrado con ID: " + orderId));

        if ("PEDIDO".equals(order.getStatus()) || "EN_ESPERA".equals(order.getStatus())) {
            order.setStatus("EN_TRANSITO");
            order.setShippedAt(LocalDateTime.now());
        } else if ("EN_TRANSITO".equals(order.getStatus()) || "ENVIADO".equals(order.getStatus())) {
            order.setStatus("ENTREGADO");
            order.setDeliveredAt(LocalDateTime.now());
        }

        Order saved = orderRepository.save(order);
        return toOrderResponseDTO(saved);
    }

    public OrderResponseDTO toOrderResponseDTO(Order order) {
        OrderResponseDTO dto = new OrderResponseDTO();
        dto.setId(order.getId());
        dto.setTrackingNumber(order.getTrackingNumber());
        dto.setUserId(order.getUserId());
        dto.setCustomerName(order.getCustomerName());
        dto.setCustomerEmail(order.getCustomerEmail());
        dto.setStatus(order.getStatus());
        dto.setSubtotal(order.getSubtotal());
        dto.setShippingFee(order.getShippingFee());
        dto.setTotal(order.getTotal());
        dto.setShippingAddressText(order.getShippingAddressText());
        dto.setPaymentSummary(order.getPaymentSummary());
        dto.setCarrier(order.getCarrier());
        dto.setCreatedAt(order.getCreatedAt());
        dto.setShippedAt(order.getShippedAt());
        dto.setDeliveredAt(order.getDeliveredAt());

        List<OrderItemResponseDTO> itemDTOs = new ArrayList<>();
        if (order.getItems() != null) {
            for (OrderItem oi : order.getItems()) {
                OrderItemResponseDTO oiDTO = new OrderItemResponseDTO();
                oiDTO.setId(oi.getId());
                oiDTO.setProductId(oi.getProductId());
                oiDTO.setProductName(oi.getProductName());
                oiDTO.setProductImageUrl(oi.getProductImageUrl());
                oiDTO.setSize(oi.getSize());
                oiDTO.setColor(oi.getColor());
                oiDTO.setQuantity(oi.getQuantity());
                oiDTO.setUnitPrice(oi.getUnitPrice());
                oiDTO.setSubtotal(oi.getSubtotal());
                itemDTOs.add(oiDTO);
            }
        }
        dto.setItems(itemDTOs);
        return dto;
    }
}
