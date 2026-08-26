package com.fakeshop.service;

import com.fakeshop.entity.Order;
import com.fakeshop.repository.OrderRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
@ConditionalOnProperty(name = "fakeshop.scheduler.enabled", havingValue = "true", matchIfMissing = true)
public class OrderSchedulerService {

    private static final Logger log = LoggerFactory.getLogger(OrderSchedulerService.class);

    private final OrderRepository orderRepository;

    public OrderSchedulerService(OrderRepository orderRepository) {
        this.orderRepository = orderRepository;
    }

    /**
     * Periodic cron/timer task to simulate package progression:
     * EN_ESPERA -> ENVIADO -> ENTREGADO
     */
    @Scheduled(fixedDelayString = "${fakeshop.scheduler.interval-ms:25000}")
    @Transactional
    public void simulateOrderProgression() {
        List<Order> activeOrders = orderRepository.findByStatusIn(List.of("EN_ESPERA", "ENVIADO"));

        if (activeOrders.isEmpty()) {
            return;
        }

        log.info("[SIMULATION CRON] Evaluando {} órdenes en tránsito...", activeOrders.size());

        for (Order order : activeOrders) {
            if ("EN_ESPERA".equalsIgnoreCase(order.getStatus())) {
                order.setStatus("ENVIADO");
                order.setShippedAt(LocalDateTime.now());
                orderRepository.save(order);
                log.info("[CRON] Orden {} ({}) cambió de EN_ESPERA -> ENVIADO", order.getId(), order.getTrackingNumber());
            } else if ("ENVIADO".equalsIgnoreCase(order.getStatus())) {
                order.setStatus("ENTREGADO");
                order.setDeliveredAt(LocalDateTime.now());
                orderRepository.save(order);
                log.info("[CRON] Orden {} ({}) cambió de ENVIADO -> ENTREGADO", order.getId(), order.getTrackingNumber());
            }
        }
    }
}
