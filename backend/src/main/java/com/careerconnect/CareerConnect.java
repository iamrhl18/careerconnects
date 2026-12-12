package com.careerconnect;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication(scanBasePackages = {
    "com.careerconnect.auth",
    "com.careerconnect.config",
    "com.careerconnect.controller",
    "com.careerconnect.entity",
    "com.careerconnect.repository",
    "com.careerconnect.service"
})
public class CareerConnect {
    public static void main(String[] args) {
        SpringApplication.run(CareerConnect.class, args);
    }
}
