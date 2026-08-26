package com.fakeshop.dto;

import jakarta.validation.constraints.NotBlank;

public class AddressDTO {

    private Long id;
    private Long userId;

    @NotBlank(message = "El alias de la dirección es requerido (ej: Casa, Trabajo, Otra)")
    private String alias;

    @NotBlank(message = "El nombre del destinatario es requerido")
    private String recipientName;

    @NotBlank(message = "La calle y número son requeridos")
    private String street;

    private String colony;

    @NotBlank(message = "La ciudad es requerida")
    private String city;

    @NotBlank(message = "El estado es requerido")
    private String state;

    @NotBlank(message = "El código postal es requerido")
    private String postalCode;

    @NotBlank(message = "El país es requerido")
    private String country;

    private String phone;
    private Boolean isDefault = false;

    public AddressDTO() {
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

    public String getAlias() {
        return alias;
    }

    public void setAlias(String alias) {
        this.alias = alias;
    }

    public String getRecipientName() {
        return recipientName;
    }

    public void setRecipientName(String recipientName) {
        this.recipientName = recipientName;
    }

    public String getStreet() {
        return street;
    }

    public void setStreet(String street) {
        this.street = street;
    }

    public String getColony() {
        return colony;
    }

    public void setColony(String colony) {
        this.colony = colony;
    }

    public String getCity() {
        return city;
    }

    public void setCity(String city) {
        this.city = city;
    }

    public String getState() {
        return state;
    }

    public void setState(String state) {
        this.state = state;
    }

    public String getPostalCode() {
        return postalCode;
    }

    public void setPostalCode(String postalCode) {
        this.postalCode = postalCode;
    }

    public String getCountry() {
        return country;
    }

    public void setCountry(String country) {
        this.country = country;
    }

    public String getPhone() {
        return phone;
    }

    public void setPhone(String phone) {
        this.phone = phone;
    }

    public Boolean getIsDefault() {
        return isDefault;
    }

    public void setIsDefault(Boolean isDefault) {
        this.isDefault = isDefault;
    }
}
