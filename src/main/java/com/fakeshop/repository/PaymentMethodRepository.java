package com.fakeshop.repository;

import com.fakeshop.entity.PaymentMethod;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface PaymentMethodRepository extends JpaRepository<PaymentMethod, Long> {
    List<PaymentMethod> findByUserIdOrderByIdAsc(Long userId);
    Optional<PaymentMethod> findByIdAndUserId(Long id, Long userId);
}
