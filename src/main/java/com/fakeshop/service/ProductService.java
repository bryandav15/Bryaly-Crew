package com.fakeshop.service;

import com.fakeshop.dto.PageResponseDTO;
import com.fakeshop.dto.ProductDTO;
import com.fakeshop.dto.ProductUpdateDTO;
import com.fakeshop.entity.Product;
import com.fakeshop.exception.BadRequestException;
import com.fakeshop.exception.ResourceNotFoundException;
import com.fakeshop.repository.ProductRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.List;
import java.util.UUID;

/**
 * Servicio del catalogo de productos y carga de imagenes locales.
 */
@Service
public class ProductService {

    private final ProductRepository productRepository;

    @Value("${bryalycrew.upload.dir:uploads}")
    private String uploadDir;

    public ProductService(ProductRepository productRepository) {
        this.productRepository = productRepository;
    }

    public PageResponseDTO<Product> getCatalog(String category, String query, int page, int size, String sortBy, String sortDir) {
        Sort sort = Sort.by(Sort.Direction.fromString(sortDir != null ? sortDir : "DESC"), sortBy != null ? sortBy : "id");
        Pageable pageable = PageRequest.of(Math.max(0, page), Math.max(1, size), sort);

        String catParam = (category != null && !category.isBlank() && !category.equalsIgnoreCase("all")) ? category.trim() : null;
        String queryParam = (query != null && !query.isBlank()) ? query.trim() : null;

        Page<Product> pageResult = productRepository.searchCatalog(catParam, queryParam, pageable);

        return new PageResponseDTO<>(
                pageResult.getContent(),
                pageResult.getNumber(),
                pageResult.getSize(),
                pageResult.getTotalElements(),
                pageResult.getTotalPages(),
                pageResult.isFirst(),
                pageResult.isLast()
        );
    }

    public PageResponseDTO<Product> getAdminCatalog(String category, String query, int page, int size) {
        Pageable pageable = PageRequest.of(Math.max(0, page), Math.max(1, size), Sort.by(Sort.Direction.DESC, "id"));

        String catParam = (category != null && !category.isBlank() && !category.equalsIgnoreCase("all")) ? category.trim() : null;
        String queryParam = (query != null && !query.isBlank()) ? query.trim() : null;

        Page<Product> pageResult = productRepository.searchAdminCatalog(catParam, queryParam, pageable);

        return new PageResponseDTO<>(
                pageResult.getContent(),
                pageResult.getNumber(),
                pageResult.getSize(),
                pageResult.getTotalElements(),
                pageResult.getTotalPages(),
                pageResult.isFirst(),
                pageResult.isLast()
        );
    }

    public Product getProductById(Long id) {
        return productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Producto no encontrado con ID: " + id));
    }

    /**
     * Guarda una imagen subida desde la computadora del administrador en la carpeta uploads/products.
     */
    public String saveUploadedImage(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new BadRequestException("Debes seleccionar un archivo de imagen vÃ¡lido");
        }

        String contentType = file.getContentType();
        if (contentType == null || !contentType.startsWith("image/")) {
            throw new BadRequestException("Solo se permiten archivos de imagen (JPG, PNG, WEBP, GIF)");
        }

        String originalName = file.getOriginalFilename();
        String extension = ".jpg";
        if (originalName != null && originalName.contains(".")) {
            extension = originalName.substring(originalName.lastIndexOf(".")).toLowerCase();
        }

        try {
            Path targetDir = Paths.get(uploadDir, "products").toAbsolutePath().normalize();
            Files.createDirectories(targetDir);

            String fileName = UUID.randomUUID() + extension;
            Path targetFile = targetDir.resolve(fileName);
            Files.copy(file.getInputStream(), targetFile, StandardCopyOption.REPLACE_EXISTING);

            return "/uploads/products/" + fileName;
        } catch (IOException e) {
            throw new BadRequestException("No se pudo guardar la imagen en el servidor: " + e.getMessage());
        }
    }

    @Transactional
    public Product createProduct(ProductDTO dto) {
        Product product = new Product();
        product.setName(dto.getName().trim());
        product.setDescription(dto.getDescription());
        product.setPrice(dto.getPrice());
        product.setStock(dto.getStock());
        product.setCategory(dto.getCategory().trim());
        product.setSizes(dto.getSizes() != null && !dto.getSizes().isBlank() ? dto.getSizes().trim() : "XS,S,M,L,XL");
        product.setColors(dto.getColors() != null && !dto.getColors().isBlank() ? dto.getColors().trim() : "Negro,Blanco,Gris");
        // Si no se sube imagen, se asigna la imagen local por defecto
        product.setImageUrl(dto.getImageUrl() != null && !dto.getImageUrl().isBlank() ? dto.getImageUrl().trim() : "/img/placeholder.svg");
        product.setActive(dto.getActive() != null ? dto.getActive() : true);
        product.setRatingAverage(0.0);
        product.setReviewCount(0);

        return productRepository.save(product);
    }

    @Transactional
    public Product updateProductDynamic(Long id, ProductUpdateDTO dto) {
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Producto no encontrado con ID: " + id));

        // Actualizacion dinamica: solo modifica los campos enviados
        if (dto.getName() != null && !dto.getName().isBlank()) {
            product.setName(dto.getName().trim());
        }
        if (dto.getDescription() != null) {
            product.setDescription(dto.getDescription());
        }
        if (dto.getPrice() != null) {
            product.setPrice(dto.getPrice());
        }
        if (dto.getStock() != null) {
            product.setStock(dto.getStock());
        }
        if (dto.getCategory() != null && !dto.getCategory().isBlank()) {
            product.setCategory(dto.getCategory().trim());
        }
        if (dto.getSizes() != null) {
            product.setSizes(dto.getSizes());
        }
        if (dto.getColors() != null) {
            product.setColors(dto.getColors());
        }
        if (dto.getImageUrl() != null && !dto.getImageUrl().isBlank()) {
            product.setImageUrl(dto.getImageUrl().trim());
        }
        if (dto.getActive() != null) {
            product.setActive(dto.getActive());
        }

        return productRepository.save(product);
    }

    @Transactional
    public void deleteProduct(Long id) {
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Producto no encontrado con ID: " + id));
        product.setActive(false);
        productRepository.save(product);
    }

    @Transactional
    public void hardDeleteProduct(Long id) {
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Producto no encontrado con ID: " + id));
        productRepository.delete(product);
    }

    public List<String> getCategories() {
        return productRepository.findDistinctCategories();
    }
}

