package com.fakeshop.service;

import com.fakeshop.dto.AddToCartDTO;
import com.fakeshop.dto.CartItemResponseDTO;
import com.fakeshop.dto.CartResponseDTO;
import com.fakeshop.entity.CartItem;
import com.fakeshop.entity.Product;
import com.fakeshop.exception.BadRequestException;
import com.fakeshop.exception.ResourceNotFoundException;
import com.fakeshop.repository.CartItemRepository;
import com.fakeshop.repository.ProductRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

@Service
public class CartService {

    private final CartItemRepository cartItemRepository;
    private final ProductRepository productRepository;

    public CartService(CartItemRepository cartItemRepository, ProductRepository productRepository) {
        this.cartItemRepository = cartItemRepository;
        this.productRepository = productRepository;
    }

    public CartResponseDTO getCart(Long userId) {
        List<CartItem> items = cartItemRepository.findByUserIdOrderByCreatedAtAsc(userId);
        return buildCartResponse(items);
    }

    @Transactional
    public CartResponseDTO addToCart(Long userId, AddToCartDTO dto) {
        Product product = productRepository.findById(dto.getProductId())
                .orElseThrow(() -> new ResourceNotFoundException("Producto no encontrado"));

        if (!Boolean.TRUE.equals(product.getActive())) {
            throw new BadRequestException("El producto ya no está disponible");
        }

        if (product.getStock() <= 0) {
            throw new BadRequestException("El producto se encuentra agotado");
        }

        String size = dto.getSize() != null ? dto.getSize().trim() : "M";
        String color = dto.getColor() != null ? dto.getColor().trim() : "Default";

        Optional<CartItem> existingItemOpt = cartItemRepository
                .findByUserIdAndProductIdAndSelectedSizeAndSelectedColor(userId, product.getId(), size, color);

        if (existingItemOpt.isPresent()) {
            CartItem item = existingItemOpt.get();
            int newQuantity = item.getQuantity() + dto.getQuantity();
            if (newQuantity > product.getStock()) {
                throw new BadRequestException("Stock insuficiente. Disponible: " + product.getStock());
            }
            item.setQuantity(newQuantity);
            item.setUnitPrice(product.getPrice());
            cartItemRepository.save(item);
        } else {
            if (dto.getQuantity() > product.getStock()) {
                throw new BadRequestException("Stock insuficiente. Disponible: " + product.getStock());
            }
            CartItem newItem = new CartItem();
            newItem.setUserId(userId);
            newItem.setProduct(product);
            newItem.setQuantity(dto.getQuantity());
            newItem.setSelectedSize(size);
            newItem.setSelectedColor(color);
            newItem.setUnitPrice(product.getPrice());
            cartItemRepository.save(newItem);
        }

        return getCart(userId);
    }

    @Transactional
    public CartResponseDTO updateItemQuantity(Long userId, Long cartItemId, int quantity) {
        if (quantity <= 0) {
            return removeItem(userId, cartItemId);
        }

        CartItem item = cartItemRepository.findByIdAndUserId(cartItemId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Artículo de carrito no encontrado"));

        if (quantity > item.getProduct().getStock()) {
            throw new BadRequestException("Stock insuficiente. Disponible: " + item.getProduct().getStock());
        }

        item.setQuantity(quantity);
        item.setUnitPrice(item.getProduct().getPrice());
        cartItemRepository.save(item);

        return getCart(userId);
    }

    @Transactional
    public CartResponseDTO removeItem(Long userId, Long cartItemId) {
        CartItem item = cartItemRepository.findByIdAndUserId(cartItemId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Artículo de carrito no encontrado"));
        cartItemRepository.delete(item);
        return getCart(userId);
    }

    @Transactional
    public void clearCart(Long userId) {
        cartItemRepository.deleteByUserId(userId);
    }

    private CartResponseDTO buildCartResponse(List<CartItem> items) {
        CartResponseDTO response = new CartResponseDTO();
        List<CartItemResponseDTO> dtoList = new ArrayList<>();
        BigDecimal subtotal = BigDecimal.ZERO;
        int totalItems = 0;

        for (CartItem item : items) {
            CartItemResponseDTO itemDTO = new CartItemResponseDTO();
            itemDTO.setId(item.getId());
            itemDTO.setProductId(item.getProduct().getId());
            itemDTO.setProductName(item.getProduct().getName());
            itemDTO.setProductImageUrl(item.getProduct().getImageUrl());
            itemDTO.setCategory(item.getProduct().getCategory());
            itemDTO.setSelectedSize(item.getSelectedSize());
            itemDTO.setSelectedColor(item.getSelectedColor());
            itemDTO.setQuantity(item.getQuantity());
            itemDTO.setUnitPrice(item.getUnitPrice());
            BigDecimal itemSubtotal = item.getUnitPrice().multiply(BigDecimal.valueOf(item.getQuantity()));
            itemDTO.setSubtotal(itemSubtotal);
            itemDTO.setAvailableStock(item.getProduct().getStock());

            subtotal = subtotal.add(itemSubtotal);
            totalItems += item.getQuantity();
            dtoList.add(itemDTO);
        }

        BigDecimal shippingFee = (totalItems > 0 && subtotal.compareTo(new BigDecimal("999.00")) < 0)
                ? new BigDecimal("99.00")
                : BigDecimal.ZERO; // Free shipping over $999

        response.setItems(dtoList);
        response.setSubtotal(subtotal);
        response.setShippingFee(shippingFee);
        response.setTotal(subtotal.add(shippingFee));
        response.setTotalItems(totalItems);

        return response;
    }
}
