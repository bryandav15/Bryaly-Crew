package com.fakeshop.controller;

import com.fakeshop.dto.ApiResponse;
import com.fakeshop.dto.UserUpdateDTO;
import com.fakeshop.entity.User;
import com.fakeshop.exception.BadRequestException;
import com.fakeshop.exception.ResourceNotFoundException;
import com.fakeshop.service.UserService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/users")
@CrossOrigin(origins = "*")
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<User>> getProfile(@PathVariable Long id) {
        try {
            if (id == null || id <= 0) {
                return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(ApiResponse.error("ID de usuario inválido"));
            }
            User user = userService.getProfile(id);
            // Hide password in response
            user.setPassword(null);
            return ResponseEntity.ok(ApiResponse.ok("Perfil obtenido con éxito", user));
        } catch (ResourceNotFoundException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(ApiResponse.error(e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(ApiResponse.error("Error al obtener perfil: " + e.getMessage()));
        }
    }

    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<User>> updateProfile(@PathVariable Long id, @RequestBody UserUpdateDTO dto) {
        try {
            if (id == null || id <= 0) {
                return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(ApiResponse.error("ID de usuario inválido"));
            }
            User updated = userService.updateProfile(id, dto);
            updated.setPassword(null);
            return ResponseEntity.ok(ApiResponse.ok("Perfil actualizado correctamente", updated));
        } catch (ResourceNotFoundException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(ApiResponse.error(e.getMessage()));
        } catch (BadRequestException e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(ApiResponse.error(e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(ApiResponse.error("Error al actualizar perfil: " + e.getMessage()));
        }
    }
}
