package com.fakeshop.service;

import com.fakeshop.dto.PaymentMethodDTO;
import com.fakeshop.entity.PaymentMethod;
import com.fakeshop.exception.BadRequestException;
import com.fakeshop.exception.ResourceNotFoundException;
import com.fakeshop.repository.PaymentMethodRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.YearMonth;
import java.util.List;

/**
 * Servicio de tarjetas de pago.
 * Aqui se validan el numero de tarjeta, la fecha de expiracion (mayor al mes actual) y el CVV de 3 digitos.
 */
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
        // 1. Validar titular
        if (dto.getCardHolder() == null || dto.getCardHolder().trim().length() < 3) {
            throw new BadRequestException("El nombre del titular de la tarjeta es inválido");
        }

        // 2. Validar numero de tarjeta (solo digitos, entre 15 y 16 digitos, no todos ceros)
        String cleanNumber = dto.getCardNumber() != null ? dto.getCardNumber().replaceAll("[\\s-]+", "") : "";
        if (!cleanNumber.matches("^\\d{15,16}$") || cleanNumber.matches("^0+$")) {
            throw new BadRequestException("El número de tarjeta debe contener entre 15 y 16 dígitos numéricos válidos");
        }

        // 3. Validar mes y anio de expiracion (debe ser mayor al mes/fecha actual)
        String normalizedYear = validateAndNormalizeExpiration(dto.getExpMonth(), dto.getExpYear());

        // 4. Validar CVV de exactamente 3 digitos numericos
        String cleanCvv = dto.getCvv() != null ? dto.getCvv().trim() : "";
        if (!cleanCvv.matches("^\\d{3}$")) {
            throw new BadRequestException("El CVV debe tener exactamente 3 dígitos numéricos");
        }

        String last4 = cleanNumber.substring(cleanNumber.length() - 4);

        String brand = "Visa";
        if (cleanNumber.startsWith("5")) brand = "Mastercard";
        else if (cleanNumber.startsWith("3")) brand = "AMEX";

        PaymentMethod pm = new PaymentMethod();
        pm.setUserId(userId);
        pm.setCardHolder(dto.getCardHolder().trim().toUpperCase());
        pm.setLast4Digits(last4);
        pm.setBrand(brand);
        pm.setExpMonth(dto.getExpMonth().trim());
        pm.setExpYear(normalizedYear);

        return paymentMethodRepository.save(pm);
    }

    /**
     * Valida que la fecha de expiracion sea estrictamente mayor al mes actual.
     * Retorna el anio en formato de 4 digitos (ej: "28" -> "2028").
     */
    public static String validateAndNormalizeExpiration(String expMonthStr, String expYearStr) {
        if (expMonthStr == null || !expMonthStr.trim().matches("^(0[1-9]|1[0-2])$")) {
            throw new BadRequestException("El mes de expiración debe ser válido (01 al 12)");
        }
        if (expYearStr == null || !expYearStr.trim().matches("^(\\d{2}|\\d{4})$")) {
            throw new BadRequestException("El año de expiración es inválido");
        }

        int month = Integer.parseInt(expMonthStr.trim());
        String yearTrim = expYearStr.trim();
        int year = yearTrim.length() == 2 ? 2000 + Integer.parseInt(yearTrim) : Integer.parseInt(yearTrim);

        YearMonth cardExp = YearMonth.of(year, month);
        YearMonth currentMonth = YearMonth.now();

        // Aqui se valida que la tarjeta no este vencida ni en el mes actual vencido
        if (!cardExp.isAfter(currentMonth)) {
            throw new BadRequestException("La fecha de expiración debe ser mayor al mes actual (" +
                    String.format("%02d/%d", currentMonth.getMonthValue(), currentMonth.getYear()) + ")");
        }

        return String.valueOf(year);
    }

    @Transactional
    public void deletePaymentMethod(Long userId, Long methodId) {
        PaymentMethod pm = paymentMethodRepository.findByIdAndUserId(methodId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Tarjeta no encontrada"));
        paymentMethodRepository.delete(pm);
    }
}
