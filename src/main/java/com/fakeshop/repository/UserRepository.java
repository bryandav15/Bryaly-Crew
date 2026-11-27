package com.fakeshop.repository;

import com.fakeshop.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByEmail(String email);
    boolean existsByEmail(String email);
    // Aqui se buscan usuarios por rol (ej: verificar que solo exista 1 ROLE_ADMIN)
    List<User> findByRole(String role);
}
