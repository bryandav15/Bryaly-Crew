package com.fakeshop.service;

import com.fakeshop.dto.PageResponseDTO;
import com.fakeshop.dto.ProductDTO;
import com.fakeshop.dto.ProductUpdateDTO;
import com.fakeshop.entity.Product;
import com.fakeshop.exception.ResourceNotFoundException;
import com.fakeshop.repository.ProductRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class ProductService {

    private final ProductRepository productRepository;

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

    @Transactional
    public Product createProduct(ProductDTO dto) {
        Product product = new Product();
        product.setName(dto.getName().trim());
        product.setDescription(dto.getDescription());
        product.setPrice(dto.getPrice());
        product.setStock(dto.getStock());
        product.setCategory(dto.getCategory().trim());
        product.setSizes(dto.getSizes() != null ? dto.getSizes().trim() : "XS,S,M,L,XL");
        product.setColors(dto.getColors() != null ? dto.getColors().trim() : "Negro,Blanco,Gris");
        product.setImageUrl(dto.getImageUrl() != null && !dto.getImageUrl().isBlank() ? dto.getImageUrl() : "https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=800&q=80");
        product.setActive(dto.getActive() != null ? dto.getActive() : true);
        product.setRatingAverage(0.0);
        product.setReviewCount(0);

        return productRepository.save(product);
    }

    @Transactional
    public Product updateProductDynamic(Long id, ProductUpdateDTO dto) {
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Producto no encontrado con ID: " + id));

        // Dynamic update - only update fields that were provided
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
            product.setImageUrl(dto.getImageUrl());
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
        // Soft delete / deactivation or full removal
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
