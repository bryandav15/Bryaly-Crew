package com.fakeshop.controller;

import com.fakeshop.dto.ApiResponse;
import com.fakeshop.dto.CheckoutRequestDTO;
import com.fakeshop.dto.OrderResponseDTO;
import com.fakeshop.dto.OrderStatusUpdateDTO;
import com.fakeshop.dto.PageResponseDTO;
import com.fakeshop.entity.User;
import com.fakeshop.exception.BadRequestException;
import com.fakeshop.exception.ResourceNotFoundException;
import com.fakeshop.exception.UnauthorizedException;
import com.fakeshop.service.AuthService;
import com.fakeshop.service.OrderService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.BindingResult;
import org.springframework.web.bind.annotation.*;

/**
 * Controlador REST para compras, historial de pedidos y seguimiento de entregas.
 *
 * REGLAS DE PRIVACIDAD:
 *   - Un cliente solo puede ver SUS PROPIOS pedidos.
 *   - El administrador puede ver todos los pedidos de todos los clientes.
 *   - Cualquier intento de acceder a pedidos ajenos devuelve 403 Forbidden.
 */
@RestController
@RequestMapping("/api/orders")
@CrossOrigin(origins = "*")
public class OrderController {

    private final OrderService orderService;
    private final AuthService authService;

    public OrderController(OrderService orderService, AuthService authService) {
        this.orderService = orderService;
        this.authService = authService;
    }

    // -------------------------------------------------------------------------
    // POST /api/orders/user/{userId}/checkout
    // Solo el propio usuario puede hacer checkout en su cuenta.
    // -------------------------------------------------------------------------
    @PostMapping("/user/{userId}/checkout")
    public ResponseEntity<ApiResponse<OrderResponseDTO>> checkout(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @PathVariable Long userId,
            @Valid @RequestBody CheckoutRequestDTO dto,
            BindingResult bindingResult) {
        try {
            // Verifica que el token pertenezca exactamente a ese userId (o sea admin)
            authService.requireAuthenticatedUser(authHeader, userId);
            if (userId == null || userId <= 0) {
                return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(ApiResponse.error("ID de usuario invalido"));
            }
            if (bindingResult.hasErrors()) {
                String errorMsg = bindingResult.getAllErrors().get(0).getDefaultMessage();
                return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(ApiResponse.error(errorMsg));
            }
            OrderResponseDTO order = orderService.checkout(userId, dto);
            return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.ok("Compra registrada correctamente", order));
        } catch (UnauthorizedException e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(ApiResponse.error(e.getMessage()));
        } catch (ResourceNotFoundException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(ApiResponse.error(e.getMessage()));
        } catch (BadRequestException e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(ApiResponse.error(e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(ApiResponse.error("Error al procesar el pedido: " + e.getMessage()));
        }
    }

    // -------------------------------------------------------------------------
    // GET /api/orders/track/{trackingNumber}
    // PROTEGIDO: el cliente solo puede ver su propio pedido;
    //            el admin puede ver cualquiera.
    // -------------------------------------------------------------------------
    @GetMapping("/track/{trackingNumber}")
    public ResponseEntity<ApiResponse<OrderResponseDTO>> trackOrder(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @PathVariable String trackingNumber) {
        try {
            if (trackingNumber == null || trackingNumber.isBlank()) {
                return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(ApiResponse.error("Numero de guia no proporcionado"));
            }

            // Requiere sesion iniciada (cliente o admin)
            User caller = authService.requireAuthenticatedUser(authHeader, null);

            OrderResponseDTO order = orderService.getOrderByTrackingNumber(trackingNumber);

            // Si es cliente, solo puede ver sus propios pedidos
            if (!"ROLE_ADMIN".equals(caller.getRole()) && !caller.getId().equals(order.getUserId())) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN)
                        .body(ApiResponse.error("No tienes permiso para ver este pedido"));
            }

            return ResponseEntity.ok(ApiResponse.ok("Informacion de seguimiento localizada", order));
        } catch (UnauthorizedException e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(ApiResponse.error(e.getMessage()));
        } catch (ResourceNotFoundException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(ApiResponse.error(e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(ApiResponse.error("Error al consultar pedido: " + e.getMessage()));
        }
    }

    // -------------------------------------------------------------------------
    // GET /api/orders/{id}
    // PROTEGIDO: el cliente solo puede ver su propio pedido;
    //            el admin puede ver cualquiera.
    // -------------------------------------------------------------------------
    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<OrderResponseDTO>> getOrderById(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @PathVariable Long id) {
        try {
            if (id == null || id <= 0) {
                return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(ApiResponse.error("ID de pedido invalido"));
            }

            // Requiere sesion iniciada
            User caller = authService.requireAuthenticatedUser(authHeader, null);

            OrderResponseDTO order = orderService.getOrderById(id);

            // Si es cliente, solo puede ver sus propios pedidos
            if (!"ROLE_ADMIN".equals(caller.getRole()) && !caller.getId().equals(order.getUserId())) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN)
                        .body(ApiResponse.error("No tienes permiso para ver este pedido"));
            }

            return ResponseEntity.ok(ApiResponse.ok("Pedido encontrado", order));
        } catch (UnauthorizedException e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(ApiResponse.error(e.getMessage()));
        } catch (ResourceNotFoundException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(ApiResponse.error(e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(ApiResponse.error("Error al buscar pedido: " + e.getMessage()));
        }
    }

    // -------------------------------------------------------------------------
    // GET /api/orders/user/{userId}
    // PROTEGIDO: el cliente solo puede pedir su propio userId;
    //            el admin puede consultar cualquier userId.
    // -------------------------------------------------------------------------
    @GetMapping("/user/{userId}")
    public ResponseEntity<ApiResponse<PageResponseDTO<OrderResponseDTO>>> getUserOrders(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @PathVariable Long userId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        try {
            if (userId == null || userId <= 0) {
                return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(ApiResponse.error("ID de usuario invalido"));
            }

            // Verifica que el token pertenezca a ese userId (o sea admin)
            // requireAuthenticatedUser(header, expectedId) ya aplica la regla:
            //   - admin puede pasar cualquier userId
            //   - cliente solo puede pasar su propio id
            authService.requireAuthenticatedUser(authHeader, userId);

            PageResponseDTO<OrderResponseDTO> orders = orderService.getUserOrders(userId, page, size);
            return ResponseEntity.ok(ApiResponse.ok("Historial de compras obtenido", orders));
        } catch (UnauthorizedException e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(ApiResponse.error(e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(ApiResponse.error("Error al consultar compras del usuario: " + e.getMessage()));
        }
    }

    // -------------------------------------------------------------------------
    // GET /api/orders/admin
    // SOLO el administrador puede ver todos los pedidos de todos los clientes.
    // -------------------------------------------------------------------------
    @GetMapping("/admin")
    public ResponseEntity<ApiResponse<PageResponseDTO<OrderResponseDTO>>> getAllOrders(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "15") int size) {
        try {
            authService.requireAdmin(authHeader);
            PageResponseDTO<OrderResponseDTO> orders = orderService.getAllOrders(page, size);
            return ResponseEntity.ok(ApiResponse.ok("Listado de pedidos obtenido", orders));
        } catch (UnauthorizedException e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(ApiResponse.error(e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(ApiResponse.error("Error al consultar pedidos: " + e.getMessage()));
        }
    }

    // -------------------------------------------------------------------------
    // PATCH /api/orders/{id}/status
    // Solo el administrador puede cambiar el estado de un pedido manualmente.
    // -------------------------------------------------------------------------
    @PatchMapping("/{id}/status")
    public ResponseEntity<ApiResponse<OrderResponseDTO>> updateOrderStatus(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @PathVariable Long id,
            @Valid @RequestBody OrderStatusUpdateDTO dto,
            BindingResult bindingResult) {
        try {
            authService.requireAdmin(authHeader);
            if (id == null || id <= 0) {
                return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(ApiResponse.error("ID de pedido invalido"));
            }
            if (bindingResult.hasErrors()) {
                String errorMsg = bindingResult.getAllErrors().get(0).getDefaultMessage();
                return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(ApiResponse.error(errorMsg));
            }
            OrderResponseDTO updated = orderService.updateOrderStatus(id, dto.getStatus());
            return ResponseEntity.ok(ApiResponse.ok("Estado del pedido actualizado a " + dto.getStatus(), updated));
        } catch (UnauthorizedException e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(ApiResponse.error(e.getMessage()));
        } catch (ResourceNotFoundException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(ApiResponse.error(e.getMessage()));
        } catch (BadRequestException e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(ApiResponse.error(e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(ApiResponse.error("Error al actualizar estado del pedido: " + e.getMessage()));
        }
    }

    // -------------------------------------------------------------------------
    // POST /api/orders/{id}/advance-simulation
    // Solo para pruebas internas — avanza el estado de un pedido manualmente.
    // En produccion real este endpoint deberia eliminarse o protegerse con admin.
    // -------------------------------------------------------------------------
    @PostMapping("/{id}/advance-simulation")
    public ResponseEntity<ApiResponse<OrderResponseDTO>> advanceSimulation(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @PathVariable Long id) {
        try {
            // Proteger para que solo el admin pueda forzar avance manual
            authService.requireAdmin(authHeader);
            if (id == null || id <= 0) {
                return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(ApiResponse.error("ID de pedido invalido"));
            }
            OrderResponseDTO updated = orderService.advanceStatus(id);
            return ResponseEntity.ok(ApiResponse.ok("Estado actualizado a: " + updated.getStatus(), updated));
        } catch (UnauthorizedException e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(ApiResponse.error(e.getMessage()));
        } catch (ResourceNotFoundException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(ApiResponse.error(e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(ApiResponse.error("Error al avanzar estado: " + e.getMessage()));
        }
    }
}
