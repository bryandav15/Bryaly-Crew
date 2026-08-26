package com.fakeshop.repository;

import com.fakeshop.entity.CartItem;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface CartItemRepository extends JpaRepository<CartItem, Long> {
    List<CartItem> findByUserIdOrderByCreatedAtAsc(Long userId);
    Optional<CartItem> findByUserIdAndProductIdAndSelectedSizeAndSelectedColor(Long userId, Long productId, String selectedSize, String selectedColor);
    Optional<CartItem> findByIdAndUserId(Long id, Long userId);
    void deleteByUserId(Long userId);
}
