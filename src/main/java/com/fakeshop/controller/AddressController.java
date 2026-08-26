package com.fakeshop.controller;

import com.fakeshop.dto.AddressDTO;
import com.fakeshop.dto.ApiResponse;
import com.fakeshop.entity.Address;
import com.fakeshop.exception.BadRequestException;
import com.fakeshop.exception.ResourceNotFoundException;
import com.fakeshop.service.AddressService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.BindingResult;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/users/{userId}/addresses")
@CrossOrigin(origins = "*")
public class AddressController {

    private final AddressService addressService;

    public AddressController(AddressService addressService) {
        this.addressService = addressService;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<Address>>> getUserAddresses(@PathVariable Long userId) {
        try {
            if (userId == null || userId <= 0) {
                return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(ApiResponse.error("ID de usuario inválido"));
            }
            List<Address> list = addressService.getUserAddresses(userId);
            return ResponseEntity.ok(ApiResponse.ok("Direcciones obtenidas exitosamente", list));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(ApiResponse.error("Error al obtener direcciones: " + e.getMessage()));
        }
    }

    @PostMapping
    public ResponseEntity<ApiResponse<Address>> createAddress(
            @PathVariable Long userId,
            @Valid @RequestBody AddressDTO dto,
            BindingResult bindingResult) {
        try {
            if (userId == null || userId <= 0) {
                return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(ApiResponse.error("ID de usuario inválido"));
            }
            if (bindingResult.hasErrors()) {
                String errorMsg = bindingResult.getAllErrors().get(0).getDefaultMessage();
                return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(ApiResponse.error(errorMsg));
            }
            Address created = addressService.createAddress(userId, dto);
            return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.ok("Dirección agregada exitosamente", created));
        } catch (BadRequestException e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(ApiResponse.error(e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(ApiResponse.error("Error al crear dirección: " + e.getMessage()));
        }
    }

    @PutMapping("/{addressId}")
    public ResponseEntity<ApiResponse<Address>> updateAddress(
            @PathVariable Long userId,
            @PathVariable Long addressId,
            @RequestBody AddressDTO dto) {
        try {
            if (userId == null || userId <= 0 || addressId == null || addressId <= 0) {
                return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(ApiResponse.error("Parámetros de URL inválidos"));
            }
            Address updated = addressService.updateAddress(userId, addressId, dto);
            return ResponseEntity.ok(ApiResponse.ok("Dirección actualizada exitosamente", updated));
        } catch (ResourceNotFoundException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(ApiResponse.error(e.getMessage()));
        } catch (BadRequestException e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(ApiResponse.error(e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(ApiResponse.error("Error al actualizar dirección: " + e.getMessage()));
        }
    }

    @DeleteMapping("/{addressId}")
    public ResponseEntity<ApiResponse<Void>> deleteAddress(
            @PathVariable Long userId,
            @PathVariable Long addressId) {
        try {
            if (userId == null || userId <= 0 || addressId == null || addressId <= 0) {
                return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(ApiResponse.error("Parámetros de URL inválidos"));
            }
            addressService.deleteAddress(userId, addressId);
            return ResponseEntity.ok(ApiResponse.ok("Dirección eliminada correctamente", null));
        } catch (ResourceNotFoundException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(ApiResponse.error(e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(ApiResponse.error("Error al eliminar dirección: " + e.getMessage()));
        }
    }
}
