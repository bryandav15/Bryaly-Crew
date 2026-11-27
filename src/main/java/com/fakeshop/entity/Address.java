package com.fakeshop.entity;

import jakarta.persistence.*;

/**
 * Entidad que representa una direccion de entrega en la tabla "addresses".
 * Incluye calle, numero exterior/interior, codigo postal y telefono de contacto.
 */
@Entity
@Table(name = "addresses")
public class Address {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long userId;

    @Column(nullable = false, length = 60)
    private String alias; // Casa, Trabajo, Otra

    @Column(nullable = false, length = 150)
    private String recipientName;

    @Column(nullable = false, length = 200)
    private String street; // Nombre de la calle

    // Aqui se guarda el numero exterior o interior por separado para validarlo correctamente
    @Column(length = 50)
    private String streetNumber;

    @Column(length = 100)
    private String colony;

    @Column(nullable = false, length = 100)
    private String city;

    @Column(nullable = false, length = 100)
    private String state;

    @Column(nullable = false, length = 20)
    private String postalCode;

    @Column(nullable = false, length = 100)
    private String country;

    @Column(length = 30)
    private String phone;

    @Column(nullable = false)
    private Boolean isDefault = false;

    public Address() {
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

    /**
     * Construye el texto completo de la direccion para guardarlo en el pedido.
     */
    public String getFormattedAddress() {
        StringBuilder sb = new StringBuilder();
        sb.append(alias).append(" - ").append(recipientName).append(", ");
        sb.append(street);
        if (streetNumber != null && !streetNumber.isBlank()) {
            sb.append(" #").append(streetNumber);
        }
        if (colony != null && !colony.isBlank()) {
            sb.append(", Col. ").append(colony);
        }
        sb.append(", ").append(city).append(", ").append(state).append(" C.P. ").append(postalCode);
        sb.append(", ").append(country);
        if (phone != null && !phone.isBlank()) {
            sb.append(" (Tel: ").append(phone).append(")");
        }
        return sb.toString();
    }
}
