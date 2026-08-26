package com.fakeshop.service;

import com.fakeshop.dto.AddressDTO;
import com.fakeshop.entity.Address;
import com.fakeshop.exception.BadRequestException;
import com.fakeshop.exception.ResourceNotFoundException;
import com.fakeshop.repository.AddressRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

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
        if (count >= 3) {
            throw new BadRequestException("Solo se permite un máximo de 3 direcciones de envío registradas");
        }

        Address address = new Address();
        address.setUserId(userId);
        address.setAlias(dto.getAlias());
        address.setRecipientName(dto.getRecipientName());
        address.setStreet(dto.getStreet());
        address.setColony(dto.getColony());
        address.setCity(dto.getCity());
        address.setState(dto.getState());
        address.setPostalCode(dto.getPostalCode());
        address.setCountry(dto.getCountry());
        address.setPhone(dto.getPhone());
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

        // Dynamic update
        if (dto.getAlias() != null) address.setAlias(dto.getAlias());
        if (dto.getRecipientName() != null) address.setRecipientName(dto.getRecipientName());
        if (dto.getStreet() != null) address.setStreet(dto.getStreet());
        if (dto.getColony() != null) address.setColony(dto.getColony());
        if (dto.getCity() != null) address.setCity(dto.getCity());
        if (dto.getState() != null) address.setState(dto.getState());
        if (dto.getPostalCode() != null) address.setPostalCode(dto.getPostalCode());
        if (dto.getCountry() != null) address.setCountry(dto.getCountry());
        if (dto.getPhone() != null) address.setPhone(dto.getPhone());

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
