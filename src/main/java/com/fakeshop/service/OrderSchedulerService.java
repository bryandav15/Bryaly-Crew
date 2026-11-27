package com.fakeshop.service;

import com.fakeshop.entity.Order;
import com.fakeshop.repository.OrderRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.List;

/**
 * Tarea automatica que simula el avance de cada compra:
 * - Pasan 2 minutos (120 seg) desde que se compro -> cambia de PEDIDO a EN_TRANSITO
 * - Pasan 2 minutos mas (120 seg) en transito -> cambia de EN_TRANSITO a ENTREGADO
 */
@Service
@ConditionalOnProperty(name = "bryalycrew.scheduler.enabled", havingValue = "true", matchIfMissing = true)
public class OrderSchedulerService {

    private static final Logger log = LoggerFactory.getLogger(OrderSchedulerService.class);

    private final OrderRepository orderRepository;

    // Aqui se toma el tiempo en segundos desde application.properties (por defecto 120 seg = 2 minutos)
    @Value("${bryalycrew.scheduler.transition-seconds:120}")
    private long transitionSeconds;

    public OrderSchedulerService(OrderRepository orderRepository) {
        this.orderRepository = orderRepository;
    }

    @Scheduled(fixedDelayString = "${bryalycrew.scheduler.interval-ms:10000}")
    @Transactional
    public void simulateOrderProgression() {
        List<Order> activeOrders = orderRepository.findByStatusIn(
                List.of("PEDIDO", "EN_TRANSITO", "EN_ESPERA", "ENVIADO")
        );

        if (activeOrders.isEmpty()) {
            return;
        }

        LocalDateTime now = LocalDateTime.now();

        for (Order order : activeOrders) {
            String status = order.getStatus();

            // Paso 1: Si esta en PEDIDO y ya pasaron >= 2 minutos desde createdAt -> pasa a EN_TRANSITO
            if ("PEDIDO".equalsIgnoreCase(status) || "EN_ESPERA".equalsIgnoreCase(status)) {
                long secondsElapsed = Duration.between(order.getCreatedAt(), now).getSeconds();
                if (secondsElapsed >= transitionSeconds) {
                    order.setStatus("EN_TRANSITO");
                    order.setShippedAt(now);
                    orderRepository.save(order);
                    log.info("Pedido {} paso a EN_TRANSITO tras {} segundos", order.getTrackingNumber(), secondsElapsed);
                }
            }
            // Paso 2: Si esta en EN_TRANSITO y ya pasaron >= 2 minutos desde shippedAt -> pasa a ENTREGADO
            else if ("EN_TRANSITO".equalsIgnoreCase(status) || "ENVIADO".equalsIgnoreCase(status)) {
                LocalDateTime baseTime = order.getShippedAt() != null ? order.getShippedAt() : order.getCreatedAt();
                long secondsInTransit = Duration.between(baseTime, now).getSeconds();
                if (secondsInTransit >= transitionSeconds) {
                    order.setStatus("ENTREGADO");
                    order.setDeliveredAt(now);
                    orderRepository.save(order);
                    log.info("Pedido {} paso a ENTREGADO tras {} segundos en transito", order.getTrackingNumber(), secondsInTransit);
                }
            }
        }
    }
}

