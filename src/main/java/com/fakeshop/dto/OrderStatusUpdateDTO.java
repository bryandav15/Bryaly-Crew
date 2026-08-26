package com.fakeshop.dto;

import jakarta.validation.constraints.NotBlank;

public class OrderStatusUpdateDTO {

    @NotBlank(message = "El nuevo estado es requerido (EN_ESPERA, ENVIADO, ENTREGADO)")
    private String status;

    public OrderStatusUpdateDTO() {
    }

    public OrderStatusUpdateDTO(String status) {
        this.status = status;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }
}
