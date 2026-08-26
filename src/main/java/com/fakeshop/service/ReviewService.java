package com.fakeshop.service;

import com.fakeshop.dto.ReviewCreateDTO;
import com.fakeshop.dto.ReviewResponseDTO;
import com.fakeshop.entity.Order;
import com.fakeshop.entity.OrderItem;
import com.fakeshop.entity.Product;
import com.fakeshop.entity.Review;
import com.fakeshop.entity.User;
import com.fakeshop.exception.BadRequestException;
import com.fakeshop.exception.ResourceNotFoundException;
import com.fakeshop.repository.OrderRepository;
import com.fakeshop.repository.ProductRepository;
import com.fakeshop.repository.ReviewRepository;
import com.fakeshop.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class ReviewService {

    private final ReviewRepository reviewRepository;
    private final OrderRepository orderRepository;
    private final ProductRepository productRepository;
    private final UserRepository userRepository;

    public ReviewService(ReviewRepository reviewRepository,
                         OrderRepository orderRepository,
                         ProductRepository productRepository,
                         UserRepository userRepository) {
        this.reviewRepository = reviewRepository;
        this.orderRepository = orderRepository;
        this.productRepository = productRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public ReviewResponseDTO createReview(Long userId, ReviewCreateDTO dto) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Usuario no encontrado"));

        Order order = orderRepository.findById(dto.getOrderId())
                .orElseThrow(() -> new ResourceNotFoundException("Orden no encontrada"));

        if (!order.getUserId().equals(userId)) {
            throw new BadRequestException("No puedes calificar una orden que no te pertenece");
        }

        if (!"ENTREGADO".equalsIgnoreCase(order.getStatus())) {
            throw new BadRequestException("Solo puedes calificar productos de órdenes que ya hayan sido ENTREGADAS");
        }

        Product product = productRepository.findById(dto.getProductId())
                .orElseThrow(() -> new ResourceNotFoundException("Producto no encontrado"));

        boolean productInOrder = order.getItems().stream()
                .anyMatch(item -> item.getProductId().equals(dto.getProductId()));
        if (!productInOrder) {
            throw new BadRequestException("El producto seleccionado no pertenece a esta orden");
        }

        if (reviewRepository.existsByOrderIdAndProductIdAndUserId(dto.getOrderId(), dto.getProductId(), userId)) {
            throw new BadRequestException("Ya has enviado una reseña para este producto en este pedido");
        }

        Review review = new Review();
        review.setOrderId(dto.getOrderId());
        review.setProductId(dto.getProductId());
        review.setUserId(userId);
        review.setUserName(user.getFullName());
        review.setRating(dto.getRating());
        review.setComment(dto.getComment().trim());

        Review savedReview = reviewRepository.save(review);

        // Recalculate product rating and count
        List<Review> productReviews = reviewRepository.findByProductIdOrderByCreatedAtDesc(dto.getProductId());
        double avg = productReviews.stream().mapToInt(Review::getRating).average().orElse(0.0);
        product.setRatingAverage(Math.round(avg * 10.0) / 10.0);
        product.setReviewCount(productReviews.size());
        productRepository.save(product);

        return toReviewResponseDTO(savedReview);
    }

    public List<ReviewResponseDTO> getProductReviews(Long productId) {
        return reviewRepository.findByProductIdOrderByCreatedAtDesc(productId)
                .stream().map(this::toReviewResponseDTO).toList();
    }

    public List<ReviewResponseDTO> getOrderReviews(Long orderId) {
        return reviewRepository.findByOrderId(orderId)
                .stream().map(this::toReviewResponseDTO).toList();
    }

    private ReviewResponseDTO toReviewResponseDTO(Review review) {
        ReviewResponseDTO dto = new ReviewResponseDTO();
        dto.setId(review.getId());
        dto.setOrderId(review.getOrderId());
        dto.setProductId(review.getProductId());
        dto.setUserId(review.getUserId());
        dto.setUserName(review.getUserName());
        dto.setRating(review.getRating());
        dto.setComment(review.getComment());
        dto.setCreatedAt(review.getCreatedAt());
        return dto;
    }
}
