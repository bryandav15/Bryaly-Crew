package com.fakeshop.dto;

/**
 * DTO que recibe los datos completos del formulario de compra (Checkout).
 * Permite usar una direccion/tarjeta guardada o capturar una nueva validada.
 */
public class CheckoutRequestDTO {

    private Long addressId;
    private String customAddress;

    // Campos estructurados para validar direccion nueva en el checkout
    private String customRecipientName;
    private String customStreet;
    private String customStreetNumber;
    private String customColony;
    private String customCity;
    private String customState;
    private String customPostalCode;
    private String customPhone;
    private Boolean saveAddress = false;

    // Campos de pago
    private Long paymentMethodId;
    private String cardHolder;
    private String cardNumber;
    private String expDate;
    private String cvv;
    private Boolean saveCard = false;

    public CheckoutRequestDTO() {
    }

    public Long getAddressId() { return addressId; }
    public void setAddressId(Long addressId) { this.addressId = addressId; }

    public String getCustomAddress() { return customAddress; }
    public void setCustomAddress(String customAddress) { this.customAddress = customAddress; }

    public String getCustomRecipientName() { return customRecipientName; }
    public void setCustomRecipientName(String customRecipientName) { this.customRecipientName = customRecipientName; }

    public String getCustomStreet() { return customStreet; }
    public void setCustomStreet(String customStreet) { this.customStreet = customStreet; }

    public String getCustomStreetNumber() { return customStreetNumber; }
    public void setCustomStreetNumber(String customStreetNumber) { this.customStreetNumber = customStreetNumber; }

    public String getCustomColony() { return customColony; }
    public void setCustomColony(String customColony) { this.customColony = customColony; }

    public String getCustomCity() { return customCity; }
    public void setCustomCity(String customCity) { this.customCity = customCity; }

    public String getCustomState() { return customState; }
    public void setCustomState(String customState) { this.customState = customState; }

    public String getCustomPostalCode() { return customPostalCode; }
    public void setCustomPostalCode(String customPostalCode) { this.customPostalCode = customPostalCode; }

    public String getCustomPhone() { return customPhone; }
    public void setCustomPhone(String customPhone) { this.customPhone = customPhone; }

    public Boolean getSaveAddress() { return saveAddress; }
    public void setSaveAddress(Boolean saveAddress) { this.saveAddress = saveAddress; }

    public Long getPaymentMethodId() { return paymentMethodId; }
    public void setPaymentMethodId(Long paymentMethodId) { this.paymentMethodId = paymentMethodId; }

    public String getCardHolder() { return cardHolder; }
    public void setCardHolder(String cardHolder) { this.cardHolder = cardHolder; }

    public String getCardNumber() { return cardNumber; }
    public void setCardNumber(String cardNumber) { this.cardNumber = cardNumber; }

    public String getExpDate() { return expDate; }
    public void setExpDate(String expDate) { this.expDate = expDate; }

    public String getCvv() { return cvv; }
    public void setCvv(String cvv) { this.cvv = cvv; }

    public Boolean getSaveCard() { return saveCard; }
    public void setSaveCard(Boolean saveCard) { this.saveCard = saveCard; }
}
