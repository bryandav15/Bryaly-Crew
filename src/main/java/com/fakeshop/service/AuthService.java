package com.fakeshop.service;

import com.fakeshop.dto.AuthResponseDTO;
import com.fakeshop.dto.LoginRequest;
import com.fakeshop.dto.RegisterRequest;
import com.fakeshop.entity.User;
import com.fakeshop.exception.BadRequestException;
import com.fakeshop.exception.UnauthorizedException;
import com.fakeshop.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.Base64;

/**
 * Servicio de autenticacion y validacion de permisos por rol.
 * Aqui se valida el inicio de sesion, registro de clientes y verificacion de administrador.
 */
@Service
public class AuthService {

    // Aqui puedes cambiar la clave secreta usada para firmar los tokens de sesion
    private static final String TOKEN_SECRET = "TIENDA_ROPA_CLAVE_INTERNA_2026";

    private final UserRepository userRepository;

    public AuthService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    /**
     * Inicia sesion validando correo y contrasena contra la base de datos.
     */
    public AuthResponseDTO login(LoginRequest request) {
        String loginId = request.getEmail().trim().toLowerCase();
        User user = userRepository.findByEmail(loginId)
                .orElseThrow(() -> new UnauthorizedException("Correo o contraseña incorrectos"));

        String hashedInputPassword = hashPassword(request.getPassword());
        if (!user.getPassword().equals(hashedInputPassword) && !user.getPassword().equals(request.getPassword())) {
            throw new UnauthorizedException("Correo o contraseña incorrectos");
        }

        String token = generateToken(user);
        return new AuthResponseDTO(
                user.getId(),
                user.getEmail(),
                user.getFullName(),
                user.getRole(),
                user.getPhone(),
                token
        );
    }

    /**
     * Registra un nuevo cliente desde la web. Siempre asigna el rol ROLE_CLIENT.
     */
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
        user.setPhone(request.getPhone() != null ? request.getPhone().trim() : null);
        // El registro publico siempre crea un cliente, nunca un administrador
        user.setRole("ROLE_CLIENT");

        User savedUser = userRepository.save(user);
        String token = generateToken(savedUser);

        return new AuthResponseDTO(
                savedUser.getId(),
                savedUser.getEmail(),
                savedUser.getFullName(),
                savedUser.getRole(),
                savedUser.getPhone(),
                token
        );
    }

    /**
     * Verifica que el token recibido corresponda a un usuario valido y con rol ROLE_ADMIN.
     * Si un cliente intenta agregar o editar productos, este metodo bloquea la peticion.
     */
    public User requireAdmin(String authHeader) {
        User user = extractUserFromHeader(authHeader);
        if (!"ROLE_ADMIN".equals(user.getRole())) {
            throw new UnauthorizedException("Acceso denegado: solo el administrador puede realizar esta acción");
        }
        return user;
    }

    /**
     * Verifica que el token pertenezca al usuario indicado (o al administrador).
     */
    public User requireAuthenticatedUser(String authHeader, Long expectedUserId) {
        User user = extractUserFromHeader(authHeader);
        if (expectedUserId != null && !user.getId().equals(expectedUserId) && !"ROLE_ADMIN".equals(user.getRole())) {
            throw new UnauthorizedException("No tienes permiso para operar sobre otra cuenta");
        }
        return user;
    }

    private User extractUserFromHeader(String authHeader) {
        if (authHeader == null || authHeader.isBlank()) {
            throw new UnauthorizedException("Debes iniciar sesión para realizar esta acción");
        }
        String token = authHeader.startsWith("Bearer ") ? authHeader.substring(7).trim() : authHeader.trim();
        // Formato del token: TK_<userId>_<firma>
        String[] parts = token.split("_");
        if (parts.length != 3 || !"TK".equals(parts[0])) {
            throw new UnauthorizedException("Sesión inválida, vuelve a iniciar sesión");
        }

        Long userId;
        try {
            userId = Long.parseLong(parts[1]);
        } catch (NumberFormatException e) {
            throw new UnauthorizedException("Sesión inválida, vuelve a iniciar sesión");
        }

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new UnauthorizedException("Usuario de sesión no encontrado"));

        String expectedSignature = signUser(user);
        if (!expectedSignature.equals(parts[2])) {
            throw new UnauthorizedException("Token de sesión inválido o expirado");
        }
        return user;
    }

    private String generateToken(User user) {
        return "TK_" + user.getId() + "_" + signUser(user);
    }

    private String signUser(User user) {
        String raw = user.getId() + ":" + user.getEmail() + ":" + user.getRole() + ":" + TOKEN_SECRET;
        return hashPassword(raw).replaceAll("[^a-zA-Z0-9]", "");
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
