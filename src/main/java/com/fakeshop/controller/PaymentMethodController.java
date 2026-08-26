package com.fakeshop.controller;

import com.fakeshop.dto.ApiResponse;
import com.fakeshop.dto.PaymentMethodDTO;
import com.fakeshop.entity.PaymentMethod;
import com.fakeshop.exception.BadRequestException;
import com.fakeshop.exception.ResourceNotFoundException;
import com.fakeshop.service.PaymentMethodService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.BindingResult;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/users/{userId}/payments")
@CrossOrigin(origins = "*")
public class PaymentMethodController {

    private final PaymentMethodService paymentMethodService;

    public PaymentMethodController(PaymentMethodService paymentMethodService) {
        this.paymentMethodService = paymentMethodService;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<PaymentMethod>>> getUserPaymentMethods(@PathVariable Long userId) {
        try {
            if (userId == null || userId <= 0) {
                return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(ApiResponse.error("ID de usuario inválido"));
            }
            List<PaymentMethod> list = paymentMethodService.getUserPaymentMethods(userId);
            return ResponseEntity.ok(ApiResponse.ok("Métodos de pago obtenidos", list));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(ApiResponse.error("Error al obtener métodos de pago: " + e.getMessage()));
        }
    }

    @PostMapping
    public ResponseEntity<ApiResponse<PaymentMethod>> createPaymentMethod(
            @PathVariable Long userId,
            @Valid @RequestBody PaymentMethodDTO dto,
            BindingResult bindingResult) {
        try {
            if (userId == null || userId <= 0) {
                return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(ApiResponse.error("ID de usuario inválido"));
            }
            if (bindingResult.hasErrors()) {
                String errorMsg = bindingResult.getAllErrors().get(0).getDefaultMessage();
                return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(ApiResponse.error(errorMsg));
            }
            PaymentMethod created = paymentMethodService.createPaymentMethod(userId, dto);
            return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.ok("Método de pago guardado", created));
        } catch (BadRequestException e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(ApiResponse.error(e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(ApiResponse.error("Error al registrar método de pago: " + e.getMessage()));
        }
    }

    @DeleteMapping("/{paymentId}")
    public ResponseEntity<ApiResponse<Void>> deletePaymentMethod(
            @PathVariable Long userId,
            @PathVariable Long paymentId) {
        try {
            if (userId == null || userId <= 0 || paymentId == null || paymentId <= 0) {
                return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(ApiResponse.error("Parámetros inválidos"));
            }
            paymentMethodService.deletePaymentMethod(userId, paymentId);
            return ResponseEntity.ok(ApiResponse.ok("Método de pago eliminado", null));
        } catch (ResourceNotFoundException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(ApiResponse.error(e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(ApiResponse.error("Error al eliminar método de pago: " + e.getMessage()));
        }
    }
}
