package com.fakeshop.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import java.nio.file.Path;
import java.nio.file.Paths;

/**
 * Configuracion Web para servir las imagenes cargadas por el administrador.
 * Aqui se mapea la ruta /uploads/** hacia la carpeta fisica en disco.
 */
@Configuration
public class WebConfig implements WebMvcConfigurer {

    @Value("${bryalycrew.upload.dir:uploads}")
    private String uploadDir;

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        // Aqui se obtiene la ruta absoluta de la carpeta de imagenes subidas
        Path uploadPath = Paths.get(uploadDir).toAbsolutePath().normalize();
        String location = uploadPath.toUri().toString();

        // Permite acceder desde el navegador a /uploads/products/imagen.jpg
        registry.addResourceHandler("/uploads/**")
                .addResourceLocations(location);
    }
}


