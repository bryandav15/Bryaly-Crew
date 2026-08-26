package com.fakeshop.service;

import com.fakeshop.dto.AuthResponseDTO;
import com.fakeshop.dto.LoginRequest;
import com.fakeshop.dto.RegisterRequest;
import com.fakeshop.entity.Address;
import com.fakeshop.entity.User;
import com.fakeshop.exception.BadRequestException;
import com.fakeshop.exception.UnauthorizedException;
import com.fakeshop.repository.AddressRepository;
import com.fakeshop.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.Base64;
import java.util.UUID;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final AddressRepository addressRepository;

    public AuthService(UserRepository userRepository, AddressRepository addressRepository) {
        this.userRepository = userRepository;
        this.addressRepository = addressRepository;
    }

    public AuthResponseDTO login(LoginRequest request) {
        String loginId = request.getEmail().trim().toLowerCase();
        User user = userRepository.findByEmail(loginId)
                .or(() -> {
                    if (loginId.equals("nat")) {
                        return userRepository.findByEmail("nat@fakeshop.com");
                    }
                    return java.util.Optional.empty();
                })
                .orElseThrow(() -> new UnauthorizedException("Credenciales inválidas"));

        String hashedInputPassword = hashPassword(request.getPassword());
        if (!user.getPassword().equals(hashedInputPassword) && !user.getPassword().equals(request.getPassword())) {
            throw new UnauthorizedException("Credenciales inválidas");
        }

        String fakeToken = "FS_TOKEN_" + UUID.randomUUID().toString().replace("-", "") + "_" + user.getId();
        return new AuthResponseDTO(
                user.getId(),
                user.getEmail(),
                user.getFullName(),
                user.getRole(),
                user.getPhone(),
                fakeToken
        );
    }

    @Transactional
    public AuthResponseDTO register(RegisterRequest request) {
        String email = request.getEmail().trim().toLowerCase();
        if (userRepository.existsByEmail(email)) {
            throw new BadRequestException("El correo electrónico ya está registrado");
        }

        User user = new User();
        user.setEmail(email);
        user.setFullName(request.getFullName().trim());
        user.setPassword(hashPassword(request.getPassword()));
        user.setPhone(request.getPhone());
        user.setRole("ROLE_CLIENT"); // Registration via website is always CLIENT

        User savedUser = userRepository.save(user);

        // Create initial default addresses for user convenience
        Address home = new Address();
        home.setUserId(savedUser.getId());
        home.setAlias("Casa");
        home.setRecipientName(savedUser.getFullName());
        home.setStreet("Av. Insurgentes Sur 1602");
        home.setColony("Crédito Constructor");
        home.setCity("Ciudad de México");
        home.setState("CDMX");
        home.setPostalCode("03940");
        home.setCountry("México");
        home.setPhone(savedUser.getPhone() != null ? savedUser.getPhone() : "5512345678");
        home.setIsDefault(true);
        addressRepository.save(home);

        Address work = new Address();
        work.setUserId(savedUser.getId());
        work.setAlias("Trabajo / Oficina");
        work.setRecipientName(savedUser.getFullName());
        work.setStreet("Paseo de la Reforma 222, Piso 8");
        work.setColony("Juárez");
        work.setCity("Ciudad de México");
        work.setState("CDMX");
        work.setPostalCode("06600");
        work.setCountry("México");
        work.setPhone("5598765432");
        work.setIsDefault(false);
        addressRepository.save(work);

        Address other = new Address();
        other.setUserId(savedUser.getId());
        other.setAlias("Casa de Playa / Otra");
        other.setRecipientName(savedUser.getFullName());
        other.setStreet("Costera Miguel Alemán 123");
        other.setColony("Magallanes");
        other.setCity("Acapulco");
        other.setState("Guerrero");
        other.setPostalCode("39670");
        other.setCountry("México");
        other.setPhone("7441234567");
        other.setIsDefault(false);
        addressRepository.save(other);

        String fakeToken = "FS_TOKEN_" + UUID.randomUUID().toString().replace("-", "") + "_" + savedUser.getId();
        return new AuthResponseDTO(
                savedUser.getId(),
                savedUser.getEmail(),
                savedUser.getFullName(),
                savedUser.getRole(),
                savedUser.getPhone(),
                fakeToken
        );
    }

    public static String hashPassword(String password) {
        if (password == null) return "";
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hash = digest.digest(password.getBytes(StandardCharsets.UTF_8));
            return Base64.getEncoder().encodeToString(hash);
        } catch (NoSuchAlgorithmException e) {
            return password;
        }
    }
}
