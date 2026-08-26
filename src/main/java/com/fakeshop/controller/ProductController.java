package com.fakeshop.controller;

import com.fakeshop.dto.ApiResponse;
import com.fakeshop.dto.PageResponseDTO;
import com.fakeshop.dto.ProductDTO;
import com.fakeshop.dto.ProductUpdateDTO;
import com.fakeshop.entity.Product;
import com.fakeshop.exception.BadRequestException;
import com.fakeshop.exception.ResourceNotFoundException;
import com.fakeshop.service.ProductService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.BindingResult;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/products")
@CrossOrigin(origins = "*")
public class ProductController {

    private final ProductService productService;

    public ProductController(ProductService productService) {
        this.productService = productService;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<PageResponseDTO<Product>>> getCatalog(
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String q,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "12") int size,
            @RequestParam(defaultValue = "id") String sortBy,
            @RequestParam(defaultValue = "DESC") String sortDir) {
        try {
            if (page < 0 || size <= 0) {
                return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                        .body(ApiResponse.error("Parámetros de paginación inválidos (page >= 0, size > 0)"));
            }
            PageResponseDTO<Product> result = productService.getCatalog(category, q, page, size, sortBy, sortDir);
            return ResponseEntity.ok(ApiResponse.ok("Catálogo de productos obtenido", result));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(ApiResponse.error("Error al consultar catálogo: " + e.getMessage()));
        }
    }

    @GetMapping("/admin")
    public ResponseEntity<ApiResponse<PageResponseDTO<Product>>> getAdminCatalog(
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String q,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "15") int size) {
        try {
            if (page < 0 || size <= 0) {
                return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                        .body(ApiResponse.error("Parámetros de paginación inválidos"));
            }
            PageResponseDTO<Product> result = productService.getAdminCatalog(category, q, page, size);
            return ResponseEntity.ok(ApiResponse.ok("Inventario de productos obtenido", result));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(ApiResponse.error("Error al consultar inventario: " + e.getMessage()));
        }
    }

    @GetMapping("/categories")
    public ResponseEntity<ApiResponse<List<String>>> getCategories() {
        try {
            List<String> categories = productService.getCategories();
            return ResponseEntity.ok(ApiResponse.ok("Categorías obtenidas", categories));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(ApiResponse.error("Error al obtener categorías: " + e.getMessage()));
        }
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<Product>> getProductById(@PathVariable Long id) {
        try {
            if (id == null || id <= 0) {
                return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(ApiResponse.error("ID de producto inválido"));
            }
            Product product = productService.getProductById(id);
            return ResponseEntity.ok(ApiResponse.ok("Detalle de producto obtenido", product));
        } catch (ResourceNotFoundException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(ApiResponse.error(e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(ApiResponse.error("Error al obtener producto: " + e.getMessage()));
        }
    }

    @PostMapping
    public ResponseEntity<ApiResponse<Product>> createProduct(@Valid @RequestBody ProductDTO dto, BindingResult bindingResult) {
        try {
            if (bindingResult.hasErrors()) {
                String errorMsg = bindingResult.getAllErrors().get(0).getDefaultMessage();
                return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(ApiResponse.error(errorMsg));
            }
            Product created = productService.createProduct(dto);
            return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.ok("Producto dado de alta exitosamente", created));
        } catch (BadRequestException e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(ApiResponse.error(e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(ApiResponse.error("Error al crear producto: " + e.getMessage()));
        }
    }

    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<Product>> updateProductDynamic(
            @PathVariable Long id,
            @RequestBody ProductUpdateDTO dto) {
        try {
            if (id == null || id <= 0) {
                return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(ApiResponse.error("ID de producto inválido"));
            }
            Product updated = productService.updateProductDynamic(id, dto);
            return ResponseEntity.ok(ApiResponse.ok("Producto modificado exitosamente", updated));
        } catch (ResourceNotFoundException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(ApiResponse.error(e.getMessage()));
        } catch (BadRequestException e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(ApiResponse.error(e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(ApiResponse.error("Error al modificar producto: " + e.getMessage()));
        }
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteProduct(@PathVariable Long id) {
        try {
            if (id == null || id <= 0) {
                return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(ApiResponse.error("ID de producto inválido"));
            }
            productService.deleteProduct(id);
            return ResponseEntity.ok(ApiResponse.ok("Producto dado de baja exitosamente", null));
        } catch (ResourceNotFoundException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(ApiResponse.error(e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(ApiResponse.error("Error al dar de baja producto: " + e.getMessage()));
        }
    }
}
