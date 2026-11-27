package com.fakeshop.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

/**
 * DTO para recibir y validar direcciones de entrega.
 * Aqui se valida que tenga calle, numero, codigo postal de 5 digitos y telefono de 10 digitos.
 */
public class AddressDTO {

    private Long id;
    private Long userId;

    @NotBlank(message = "El alias de la dirección es obligatorio (ej: Casa, Trabajo)")
    private String alias;

    @NotBlank(message = "El nombre del destinatario es obligatorio")
    private String recipientName;

    @NotBlank(message = "La calle es obligatoria")
    private String street;

    @NotBlank(message = "El número exterior/interior es obligatorio")
    private String streetNumber;

    private String colony;

    @NotBlank(message = "La ciudad es obligatoria")
    private String city;

    @NotBlank(message = "El estado es obligatorio")
    private String state;

    // Aqui se valida que el codigo postal sea numerico de 5 digitos (puedes cambiar {5} si usas otro formato)
    @NotBlank(message = "El código postal es obligatorio")
    @Pattern(regexp = "^\\d{5}$", message = "El código postal debe tener exactamente 5 dígitos numéricos")
    private String postalCode;

    @NotBlank(message = "El país es obligatorio")
    private String country;

    // Aqui se valida que el numero de contacto sea obligatorio y tenga 10 digitos
    @NotBlank(message = "El número de contacto es obligatorio")
    @Pattern(regexp = "^\\d{10}$", message = "El número de contacto debe tener exactamente 10 dígitos numéricos")
    private String phone;

    private Boolean isDefault = false;

    public AddressDTO() {
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public Long getUserId() { return userId; }
    public void setUserId(Long userId) { this.userId = userId; }

    public String getAlias() { return alias; }
    public void setAlias(String alias) { this.alias = alias; }

    public String getRecipientName() { return recipientName; }
    public void setRecipientName(String recipientName) { this.recipientName = recipientName; }

    public String getStreet() { return street; }
    public void setStreet(String street) { this.street = street; }

    public String getStreetNumber() { return streetNumber; }
    public void setStreetNumber(String streetNumber) { this.streetNumber = streetNumber; }

    public String getColony() { return colony; }
    public void setColony(String colony) { this.colony = colony; }

    public String getCity() { return city; }
    public void setCity(String city) { this.city = city; }

    public String getState() { return state; }
    public void setState(String state) { this.state = state; }

    public String getPostalCode() { return postalCode; }
    public void setPostalCode(String postalCode) { this.postalCode = postalCode; }

    public String getCountry() { return country; }
    public void setCountry(String country) { this.country = country; }

    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }

    public Boolean getIsDefault() { return isDefault; }
    public void setIsDefault(Boolean isDefault) { this.isDefault = isDefault; }
}
