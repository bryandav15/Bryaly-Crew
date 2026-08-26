package com.fakeshop.controller;

import com.fakeshop.dto.AddToCartDTO;
import com.fakeshop.dto.ApiResponse;
import com.fakeshop.dto.CartResponseDTO;
import com.fakeshop.dto.UpdateCartItemDTO;
import com.fakeshop.exception.BadRequestException;
import com.fakeshop.exception.ResourceNotFoundException;
import com.fakeshop.service.CartService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.BindingResult;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/users/{userId}/cart")
@CrossOrigin(origins = "*")
public class CartController {

    private final CartService cartService;

    public CartController(CartService cartService) {
        this.cartService = cartService;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<CartResponseDTO>> getCart(@PathVariable Long userId) {
        try {
            if (userId == null || userId <= 0) {
                return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(ApiResponse.error("ID de usuario inválido"));
            }
            CartResponseDTO cart = cartService.getCart(userId);
            return ResponseEntity.ok(ApiResponse.ok("Carrito de compras obtenido", cart));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(ApiResponse.error("Error al obtener carrito: " + e.getMessage()));
        }
    }

    @PostMapping("/items")
    public ResponseEntity<ApiResponse<CartResponseDTO>> addToCart(
            @PathVariable Long userId,
            @Valid @RequestBody AddToCartDTO dto,
            BindingResult bindingResult) {
        try {
            if (userId == null || userId <= 0) {
                return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(ApiResponse.error("ID de usuario inválido"));
            }
            if (bindingResult.hasErrors()) {
                String errorMsg = bindingResult.getAllErrors().get(0).getDefaultMessage();
                return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(ApiResponse.error(errorMsg));
            }
            CartResponseDTO updatedCart = cartService.addToCart(userId, dto);
            return ResponseEntity.ok(ApiResponse.ok("Producto agregado al carrito con éxito", updatedCart));
        } catch (ResourceNotFoundException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(ApiResponse.error(e.getMessage()));
        } catch (BadRequestException e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(ApiResponse.error(e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(ApiResponse.error("Error al agregar al carrito: " + e.getMessage()));
        }
    }

    @PutMapping("/items/{itemId}")
    public ResponseEntity<ApiResponse<CartResponseDTO>> updateQuantity(
            @PathVariable Long userId,
            @PathVariable Long itemId,
            @Valid @RequestBody UpdateCartItemDTO dto,
            BindingResult bindingResult) {
        try {
            if (userId == null || userId <= 0 || itemId == null || itemId <= 0) {
                return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(ApiResponse.error("Parámetros de URL inválidos"));
            }
            if (bindingResult.hasErrors()) {
                String errorMsg = bindingResult.getAllErrors().get(0).getDefaultMessage();
                return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(ApiResponse.error(errorMsg));
            }
            CartResponseDTO updatedCart = cartService.updateItemQuantity(userId, itemId, dto.getQuantity());
            return ResponseEntity.ok(ApiResponse.ok("Cantidad actualizada", updatedCart));
        } catch (ResourceNotFoundException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(ApiResponse.error(e.getMessage()));
        } catch (BadRequestException e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(ApiResponse.error(e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(ApiResponse.error("Error al actualizar cantidad: " + e.getMessage()));
        }
    }

    @DeleteMapping("/items/{itemId}")
    public ResponseEntity<ApiResponse<CartResponseDTO>> removeItem(
            @PathVariable Long userId,
            @PathVariable Long itemId) {
        try {
            if (userId == null || userId <= 0 || itemId == null || itemId <= 0) {
                return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(ApiResponse.error("Parámetros de URL inválidos"));
            }
            CartResponseDTO updatedCart = cartService.removeItem(userId, itemId);
            return ResponseEntity.ok(ApiResponse.ok("Producto retirado del carrito", updatedCart));
        } catch (ResourceNotFoundException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(ApiResponse.error(e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(ApiResponse.error("Error al eliminar del carrito: " + e.getMessage()));
        }
    }

    @DeleteMapping
    public ResponseEntity<ApiResponse<Void>> clearCart(@PathVariable Long userId) {
        try {
            if (userId == null || userId <= 0) {
                return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(ApiResponse.error("ID de usuario inválido"));
            }
            cartService.clearCart(userId);
            return ResponseEntity.ok(ApiResponse.ok("Carrito vaciado", null));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(ApiResponse.error("Error al vaciar carrito: " + e.getMessage()));
        }
    }
}
