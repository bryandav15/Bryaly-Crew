package com.fakeshop.service;

import com.fakeshop.dto.PaymentMethodDTO;
import com.fakeshop.entity.PaymentMethod;
import com.fakeshop.exception.ResourceNotFoundException;
import com.fakeshop.repository.PaymentMethodRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class PaymentMethodService {

    private final PaymentMethodRepository paymentMethodRepository;

    public PaymentMethodService(PaymentMethodRepository paymentMethodRepository) {
        this.paymentMethodRepository = paymentMethodRepository;
    }

    public List<PaymentMethod> getUserPaymentMethods(Long userId) {
        return paymentMethodRepository.findByUserIdOrderByIdAsc(userId);
    }

    @Transactional
    public PaymentMethod createPaymentMethod(Long userId, PaymentMethodDTO dto) {
        String cleanNumber = dto.getCardNumber().replaceAll("\\s+", "");
        String last4 = cleanNumber.length() >= 4 ? cleanNumber.substring(cleanNumber.length() - 4) : "0000";

        String brand = "Visa";
        if (cleanNumber.startsWith("5")) brand = "Mastercard";
        else if (cleanNumber.startsWith("3")) brand = "AMEX";

        PaymentMethod pm = new PaymentMethod();
        pm.setUserId(userId);
        pm.setCardHolder(dto.getCardHolder());
        pm.setLast4Digits(last4);
        pm.setBrand(brand);
        pm.setExpMonth(dto.getExpMonth());
        pm.setExpYear(dto.getExpYear());

        return paymentMethodRepository.save(pm);
    }

    @Transactional
    public void deletePaymentMethod(Long userId, Long methodId) {
        PaymentMethod pm = paymentMethodRepository.findByIdAndUserId(methodId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Método de pago no encontrado"));
        paymentMethodRepository.delete(pm);
    }
}
