package com.fakeshop;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class FakeShopApplication {

    public static void main(String[] args) {
        SpringApplication.run(FakeShopApplication.class, args);
    }
}
