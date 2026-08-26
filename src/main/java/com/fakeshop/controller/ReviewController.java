package com.fakeshop.controller;

import com.fakeshop.dto.ApiResponse;
import com.fakeshop.dto.ReviewCreateDTO;
import com.fakeshop.dto.ReviewResponseDTO;
import com.fakeshop.exception.BadRequestException;
import com.fakeshop.exception.ResourceNotFoundException;
import com.fakeshop.service.ReviewService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.BindingResult;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
@CrossOrigin(origins = "*")
public class ReviewController {

    private final ReviewService reviewService;

    public ReviewController(ReviewService reviewService) {
        this.reviewService = reviewService;
    }

    @PostMapping("/users/{userId}/reviews")
    public ResponseEntity<ApiResponse<ReviewResponseDTO>> createReview(
            @PathVariable Long userId,
            @Valid @RequestBody ReviewCreateDTO dto,
            BindingResult bindingResult) {
        try {
            if (userId == null || userId <= 0) {
                return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(ApiResponse.error("ID de usuario inválido"));
            }
            if (bindingResult.hasErrors()) {
                String errorMsg = bindingResult.getAllErrors().get(0).getDefaultMessage();
                return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(ApiResponse.error(errorMsg));
            }
            ReviewResponseDTO created = reviewService.createReview(userId, dto);
            return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.ok("¡Gracias por tu reseña y calificación!", created));
        } catch (ResourceNotFoundException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(ApiResponse.error(e.getMessage()));
        } catch (BadRequestException e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(ApiResponse.error(e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(ApiResponse.error("Error al registrar reseña: " + e.getMessage()));
        }
    }

    @GetMapping("/products/{productId}/reviews")
    public ResponseEntity<ApiResponse<List<ReviewResponseDTO>>> getProductReviews(@PathVariable Long productId) {
        try {
            if (productId == null || productId <= 0) {
                return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(ApiResponse.error("ID de producto inválido"));
            }
            List<ReviewResponseDTO> reviews = reviewService.getProductReviews(productId);
            return ResponseEntity.ok(ApiResponse.ok("Reseñas del producto obtenidas", reviews));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(ApiResponse.error("Error al consultar reseñas: " + e.getMessage()));
        }
    }

    @GetMapping("/orders/{orderId}/reviews")
    public ResponseEntity<ApiResponse<List<ReviewResponseDTO>>> getOrderReviews(@PathVariable Long orderId) {
        try {
            if (orderId == null || orderId <= 0) {
                return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(ApiResponse.error("ID de orden inválido"));
            }
            List<ReviewResponseDTO> reviews = reviewService.getOrderReviews(orderId);
            return ResponseEntity.ok(ApiResponse.ok("Reseñas de la orden obtenidas", reviews));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(ApiResponse.error("Error al consultar reseñas de la orden: " + e.getMessage()));
        }
    }
}
