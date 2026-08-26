package com.fakeshop.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public class PaymentMethodDTO {

    private Long id;
    private Long userId;

    @NotBlank(message = "El titular de la tarjeta es requerido")
    private String cardHolder;

    @NotBlank(message = "El número de tarjeta es requerido")
    @Size(min = 15, max = 19, message = "El número de tarjeta debe tener entre 15 y 19 dígitos")
    private String cardNumber;

    @NotBlank(message = "El mes de expiración es requerido")
    private String expMonth;

    @NotBlank(message = "El año de expiración es requerido")
    private String expYear;

    private String brand;
    private String last4Digits;

    public PaymentMethodDTO() {
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Long getUserId() {
        return userId;
    }

    public void setUserId(Long userId) {
        this.userId = userId;
    }

    public String getCardHolder() {
        return cardHolder;
    }

    public void setCardHolder(String cardHolder) {
        this.cardHolder = cardHolder;
    }

    public String getCardNumber() {
        return cardNumber;
    }

    public void setCardNumber(String cardNumber) {
        this.cardNumber = cardNumber;
    }

    public String getExpMonth() {
        return expMonth;
    }

    public void setExpMonth(String expMonth) {
        this.expMonth = expMonth;
    }

    public String getExpYear() {
        return expYear;
    }

    public void setExpYear(String expYear) {
        this.expYear = expYear;
    }

    public String getBrand() {
        return brand;
    }

    public void setBrand(String brand) {
        this.brand = brand;
    }

    public String getLast4Digits() {
        return last4Digits;
    }

    public void setLast4Digits(String last4Digits) {
        this.last4Digits = last4Digits;
    }
}
