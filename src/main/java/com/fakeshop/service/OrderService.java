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

        List<CartItem> cartItems = cartItemRepository.findByUserIdOrderByCreatedAtAsc(userId);
        if (cartItems.isEmpty()) {
            throw new BadRequestException("El carrito de compras está vacío");
        }

        // Determine Shipping Address
        String shippingAddressText = "";
        if (dto.getAddressId() != null) {
            Address address = addressRepository.findByIdAndUserId(dto.getAddressId(), userId)
                    .orElseThrow(() -> new BadRequestException("La dirección de envío seleccionada no existe"));
            shippingAddressText = address.getFormattedAddress();
        } else if (dto.getCustomAddress() != null && !dto.getCustomAddress().isBlank()) {
            shippingAddressText = dto.getCustomAddress().trim();
        } else {
            throw new BadRequestException("Debe seleccionar una dirección de envío");
        }

        // Determine Payment Summary
        String paymentSummary = "Tarjeta de Crédito / Débito";
        if (dto.getPaymentMethodId() != null) {
            PaymentMethod pm = paymentMethodRepository.findByIdAndUserId(dto.getPaymentMethodId(), userId)
                    .orElseThrow(() -> new BadRequestException("Método de pago no válido"));
            paymentSummary = pm.getBrand() + " terminada en **** " + pm.getLast4Digits();
        } else if (dto.getCardNumber() != null && !dto.getCardNumber().isBlank()) {
            String cleanNumber = dto.getCardNumber().replaceAll("\\s+", "");
            String last4 = cleanNumber.length() >= 4 ? cleanNumber.substring(cleanNumber.length() - 4) : "1234";
            paymentSummary = "Tarjeta Visa/Mastercard **** " + last4;
        }

        // Calculate totals and verify stock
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

        BigDecimal shippingFee = subtotal.compareTo(new BigDecimal("999.00")) >= 0 ? BigDecimal.ZERO : new BigDecimal("99.00");
        BigDecimal total = subtotal.add(shippingFee);

        // Generate Tracking Number (e.g. FS-TRACK-2026-89412)
        String randomSuffix = String.format("%05d", new Random().nextInt(100000));
        String datePrefix = LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyyMMdd"));
        String trackingNumber = "FS-TRACK-" + datePrefix + "-" + randomSuffix;

        Order order = new Order();
        order.setTrackingNumber(trackingNumber);
        order.setUserId(userId);
        order.setCustomerName(user.getFullName());
        order.setCustomerEmail(user.getEmail());
        order.setStatus("EN_ESPERA");
        order.setSubtotal(subtotal);
        order.setShippingFee(shippingFee);
        order.setTotal(total);
        order.setShippingAddressText(shippingAddressText);
        order.setPaymentSummary(paymentSummary);
        order.setCarrier("FakeExpress Logistics");
        order.setCreatedAt(LocalDateTime.now());

        // Deduct stock and create OrderItems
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

        // Empty user cart
        cartItemRepository.deleteByUserId(userId);

        return toOrderResponseDTO(savedOrder);
    }

    public OrderResponseDTO getOrderByTrackingNumber(String trackingNumber) {
        Order order = orderRepository.findByTrackingNumber(trackingNumber.trim())
                .orElseThrow(() -> new ResourceNotFoundException("No se encontró ningún paquete con el número de guía: " + trackingNumber));
        return toOrderResponseDTO(order);
    }

    public OrderResponseDTO getOrderById(Long orderId) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Orden no encontrada con ID: " + orderId));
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
                .orElseThrow(() -> new ResourceNotFoundException("Orden no encontrada con ID: " + orderId));

        String statusUpper = newStatus.trim().toUpperCase();
        if (!statusUpper.equals("EN_ESPERA") && !statusUpper.equals("ENVIADO") && !statusUpper.equals("ENTREGADO")) {
            throw new BadRequestException("Estado inválido. Debe ser: EN_ESPERA, ENVIADO o ENTREGADO");
        }

        order.setStatus(statusUpper);
        if (statusUpper.equals("ENVIADO") && order.getShippedAt() == null) {
            order.setShippedAt(LocalDateTime.now());
        } else if (statusUpper.equals("ENTREGADO")) {
            if (order.getShippedAt() == null) {
                order.setShippedAt(LocalDateTime.now().minusMinutes(5));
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
                .orElseThrow(() -> new ResourceNotFoundException("Orden no encontrada con ID: " + orderId));

        if ("EN_ESPERA".equals(order.getStatus())) {
            order.setStatus("ENVIADO");
            order.setShippedAt(LocalDateTime.now());
        } else if ("ENVIADO".equals(order.getStatus())) {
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
