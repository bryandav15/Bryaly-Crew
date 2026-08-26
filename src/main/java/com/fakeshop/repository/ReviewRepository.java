package com.fakeshop.repository;

import com.fakeshop.entity.Review;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ReviewRepository extends JpaRepository<Review, Long> {
    List<Review> findByProductIdOrderByCreatedAtDesc(Long productId);
    List<Review> findByOrderId(Long orderId);
    Optional<Review> findByOrderIdAndProductIdAndUserId(Long orderId, Long productId, Long userId);
    boolean existsByOrderIdAndProductIdAndUserId(Long orderId, Long productId, Long userId);
}
