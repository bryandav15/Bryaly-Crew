package com.fakeshop.service;

import com.fakeshop.dto.AddressDTO;
import com.fakeshop.entity.Address;
import com.fakeshop.exception.BadRequestException;
import com.fakeshop.exception.ResourceNotFoundException;
import com.fakeshop.repository.AddressRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/**
 * Servicio para administrar las direcciones de entrega de cada cliente (maximo 3).
 * Valida calle, numero exterior/interior, codigo postal de 5 digitos y telefono de contacto de 10 digitos.
 */
@Service
public class AddressService {

    private final AddressRepository addressRepository;

    public AddressService(AddressRepository addressRepository) {
        this.addressRepository = addressRepository;
    }

    public List<Address> getUserAddresses(Long userId) {
        return addressRepository.findByUserIdOrderByIdAsc(userId);
    }

    public Address getAddressById(Long addressId, Long userId) {
        return addressRepository.findByIdAndUserId(addressId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Dirección no encontrada"));
    }

    @Transactional
    public Address createAddress(Long userId, AddressDTO dto) {
        long count = addressRepository.countByUserId(userId);
        // Aqui se puede modificar el maximo de direcciones guardadas por usuario
        if (count >= 3) {
            throw new BadRequestException("Solo se permite un máximo de 3 direcciones de envío registradas");
        }

        validateAddressFields(dto);

        Address address = new Address();
        address.setUserId(userId);
        address.setAlias(dto.getAlias().trim());
        address.setRecipientName(dto.getRecipientName().trim());
        address.setStreet(dto.getStreet().trim());
        address.setStreetNumber(dto.getStreetNumber().trim());
        address.setColony(dto.getColony() != null ? dto.getColony().trim() : null);
        address.setCity(dto.getCity().trim());
        address.setState(dto.getState().trim());
        address.setPostalCode(dto.getPostalCode().trim());
        address.setCountry(dto.getCountry().trim());
        address.setPhone(dto.getPhone().replaceAll("[\\s-]+", ""));
        address.setIsDefault(count == 0 || Boolean.TRUE.equals(dto.getIsDefault()));

        if (Boolean.TRUE.equals(dto.getIsDefault())) {
            unsetOtherDefaults(userId);
        }

        return addressRepository.save(address);
    }

    @Transactional
    public Address updateAddress(Long userId, Long addressId, AddressDTO dto) {
        Address address = addressRepository.findByIdAndUserId(addressId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Dirección no encontrada"));

        if (dto.getAlias() != null && !dto.getAlias().isBlank()) address.setAlias(dto.getAlias().trim());
        if (dto.getRecipientName() != null && !dto.getRecipientName().isBlank()) address.setRecipientName(dto.getRecipientName().trim());
        if (dto.getStreet() != null && !dto.getStreet().isBlank()) address.setStreet(dto.getStreet().trim());
        if (dto.getStreetNumber() != null && !dto.getStreetNumber().isBlank()) address.setStreetNumber(dto.getStreetNumber().trim());
        if (dto.getColony() != null) address.setColony(dto.getColony().trim());
        if (dto.getCity() != null && !dto.getCity().isBlank()) address.setCity(dto.getCity().trim());
        if (dto.getState() != null && !dto.getState().isBlank()) address.setState(dto.getState().trim());
        if (dto.getPostalCode() != null) {
            if (!dto.getPostalCode().trim().matches("^\\d{5}$")) {
                throw new BadRequestException("El código postal debe tener 5 dígitos numéricos");
            }
            address.setPostalCode(dto.getPostalCode().trim());
        }
        if (dto.getCountry() != null && !dto.getCountry().isBlank()) address.setCountry(dto.getCountry().trim());
        if (dto.getPhone() != null) {
            String cleanPhone = dto.getPhone().replaceAll("[\\s-]+", "");
            if (!cleanPhone.matches("^\\d{10}$")) {
                throw new BadRequestException("El número de contacto debe tener 10 dígitos numéricos");
            }
            address.setPhone(cleanPhone);
        }

        if (Boolean.TRUE.equals(dto.getIsDefault())) {
            unsetOtherDefaults(userId);
            address.setIsDefault(true);
        }

        return addressRepository.save(address);
    }

    @Transactional
    public void deleteAddress(Long userId, Long addressId) {
        Address address = addressRepository.findByIdAndUserId(addressId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Dirección no encontrada"));
        addressRepository.delete(address);
    }

    public static void validateAddressFields(AddressDTO dto) {
        if (dto.getStreet() == null || dto.getStreet().trim().length() < 2) {
            throw new BadRequestException("La calle es obligatoria");
        }
        if (dto.getStreetNumber() == null || dto.getStreetNumber().trim().isEmpty()) {
            throw new BadRequestException("El número exterior/interior es obligatorio");
        }
        if (dto.getPostalCode() == null || !dto.getPostalCode().trim().matches("^\\d{5}$")) {
            throw new BadRequestException("El código postal debe tener exactamente 5 dígitos numéricos");
        }
        String cleanPhone = dto.getPhone() != null ? dto.getPhone().replaceAll("[\\s-]+", "") : "";
        if (!cleanPhone.matches("^\\d{10}$")) {
            throw new BadRequestException("El número de contacto debe tener exactamente 10 dígitos numéricos");
        }
    }

    private void unsetOtherDefaults(Long userId) {
        List<Address> addresses = addressRepository.findByUserIdOrderByIdAsc(userId);
        for (Address a : addresses) {
            if (Boolean.TRUE.equals(a.getIsDefault())) {
                a.setIsDefault(false);
                addressRepository.save(a);
            }
        }
    }
}
