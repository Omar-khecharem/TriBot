package com.tribot.system.controller;

import com.tribot.system.dto.ComponentHealth;
import com.tribot.system.dto.HealthStatus;
import com.tribot.system.dto.SystemHealthResponse;
import com.tribot.system.service.SystemHealthService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.test.web.servlet.MockMvc;

import java.time.Instant;
import java.util.List;
import java.util.Map;

import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(SystemController.class)
@AutoConfigureMockMvc(addFilters = false)
class SystemControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private SystemHealthService systemHealthService;

    @Test
    void getSystemHealthReturnsComponentStatuses() throws Exception {
        Instant checkedAt = Instant.parse("2026-01-01T10:00:00Z");
        when(systemHealthService.check()).thenReturn(new SystemHealthResponse(
                HealthStatus.UP,
                checkedAt,
                List.of(new ComponentHealth(
                        "api",
                        "Spring Boot API",
                        HealthStatus.UP,
                        checkedAt,
                        null,
                        null,
                        Map.of("service", "tribot-backend")
                ))
        ));

        mockMvc.perform(get("/api/system/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("UP"))
                .andExpect(jsonPath("$.components[0].id").value("api"))
                .andExpect(jsonPath("$.components[0].status").value("UP"));
    }
}
