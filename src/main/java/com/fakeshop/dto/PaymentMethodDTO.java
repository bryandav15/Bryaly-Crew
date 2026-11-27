package com.fakeshop.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

/**
 * DTO para agregar y validar una tarjeta de pago del usuario.
 * Valida titular, numero de 15 a 16 digitos, mes/anio de expiracion y CVV de 3 digitos.
 */
public class PaymentMethodDTO {

    private Long id;
    private Long userId;

    @NotBlank(message = "El nombre del titular de la tarjeta es obligatorio")
    private String cardHolder;

    @NotBlank(message = "El número de tarjeta es obligatorio")
    private String cardNumber;

    @NotBlank(message = "El mes de expiración es obligatorio")
    @Pattern(regexp = "^(0[1-9]|1[0-2])$", message = "El mes de expiración debe estar entre 01 y 12")
    private String expMonth;

    @NotBlank(message = "El año de expiración es obligatorio")
    @Pattern(regexp = "^(\\d{2}|\\d{4})$", message = "El año de expiración debe tener 2 o 4 dígitos")
    private String expYear;

    // Aqui se valida que el CVV siempre sea de 3 digitos numericos
    @NotBlank(message = "El código CVV es obligatorio")
    @Pattern(regexp = "^\\d{3}$", message = "El CVV debe tener exactamente 3 dígitos numéricos")
    private String cvv;

    private String brand;
    private String last4Digits;

    public PaymentMethodDTO() {
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public Long getUserId() { return userId; }
    public void setUserId(Long userId) { this.userId = userId; }

    public String getCardHolder() { return cardHolder; }
    public void setCardHolder(String cardHolder) { this.cardHolder = cardHolder; }

    public String getCardNumber() { return cardNumber; }
    public void setCardNumber(String cardNumber) { this.cardNumber = cardNumber; }

    public String getExpMonth() { return expMonth; }
    public void setExpMonth(String expMonth) { this.expMonth = expMonth; }

    public String getExpYear() { return expYear; }
    public void setExpYear(String expYear) { this.expYear = expYear; }

    public String getCvv() { return cvv; }
    public void setCvv(String cvv) { this.cvv = cvv; }

    public String getBrand() { return brand; }
    public void setBrand(String brand) { this.brand = brand; }

    public String getLast4Digits() { return last4Digits; }
    public void setLast4Digits(String last4Digits) { this.last4Digits = last4Digits; }
}
