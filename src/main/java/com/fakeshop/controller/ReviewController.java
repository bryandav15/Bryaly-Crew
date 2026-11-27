package com.fakeshop.controller;

import com.fakeshop.dto.ApiResponse;
import com.fakeshop.dto.ReviewCreateDTO;
import com.fakeshop.dto.ReviewResponseDTO;
import com.fakeshop.exception.BadRequestException;
import com.fakeshop.exception.ResourceNotFoundException;
import com.fakeshop.exception.UnauthorizedException;
import com.fakeshop.service.AuthService;
import com.fakeshop.service.ReviewService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.BindingResult;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * Controlador REST para comentarios y calificaciones de productos.
 * Cualquier cliente con sesion iniciada puede comentar, y todos los usuarios pueden ver los comentarios.
 */
@RestController
@RequestMapping("/api")
@CrossOrigin(origins = "*")
public class ReviewController {

    private final ReviewService reviewService;
    private final AuthService authService;

    public ReviewController(ReviewService reviewService, AuthService authService) {
        this.reviewService = reviewService;
        this.authService = authService;
    }

    @PostMapping("/users/{userId}/reviews")
    public ResponseEntity<ApiResponse<ReviewResponseDTO>> createReview(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @PathVariable Long userId,
            @Valid @RequestBody ReviewCreateDTO dto,
            BindingResult bindingResult) {
        try {
            authService.requireAuthenticatedUser(authHeader, userId);
            if (userId == null || userId <= 0) {
                return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(ApiResponse.error("ID de usuario inválido"));
            }
            if (bindingResult.hasErrors()) {
                String errorMsg = bindingResult.getAllErrors().get(0).getDefaultMessage();
                return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(ApiResponse.error(errorMsg));
            }
            ReviewResponseDTO created = reviewService.createReview(userId, dto);
            return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.ok("Comentario publicado correctamente", created));
        } catch (UnauthorizedException e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(ApiResponse.error(e.getMessage()));
        } catch (ResourceNotFoundException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(ApiResponse.error(e.getMessage()));
        } catch (BadRequestException e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(ApiResponse.error(e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(ApiResponse.error("Error al publicar comentario: " + e.getMessage()));
        }
    }

    @GetMapping("/products/{productId}/reviews")
    public ResponseEntity<ApiResponse<List<ReviewResponseDTO>>> getProductReviews(@PathVariable Long productId) {
        try {
            if (productId == null || productId <= 0) {
                return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(ApiResponse.error("ID de producto inválido"));
            }
            List<ReviewResponseDTO> reviews = reviewService.getProductReviews(productId);
            return ResponseEntity.ok(ApiResponse.ok("Comentarios obtenidos", reviews));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(ApiResponse.error("Error al consultar comentarios: " + e.getMessage()));
        }
    }

    @GetMapping("/orders/{orderId}/reviews")
    public ResponseEntity<ApiResponse<List<ReviewResponseDTO>>> getOrderReviews(@PathVariable Long orderId) {
        try {
            if (orderId == null || orderId <= 0) {
                return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(ApiResponse.error("ID de pedido inválido"));
            }
            List<ReviewResponseDTO> reviews = reviewService.getOrderReviews(orderId);
            return ResponseEntity.ok(ApiResponse.ok("Comentarios del pedido obtenidos", reviews));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(ApiResponse.error("Error al consultar comentarios: " + e.getMessage()));
        }
    }
}
