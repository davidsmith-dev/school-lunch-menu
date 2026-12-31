package lunchmenu.security;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.LocalDate;
import java.util.List;
import java.util.stream.IntStream;
import lunchmenu.menu.MenuSource;
import lunchmenu.menu.MenuWeek;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Primary;
import org.springframework.http.HttpMethod;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.assertj.MockMvcTester;

/** Checks the protections around the real (not demo) app. */
@SpringBootTest(properties = "rate-limit.requests-per-minute=5")
@AutoConfigureMockMvc
@ActiveProfiles("offline")
class SecurityConfigTest {

    @TestConfiguration
    static class EmptyMenus {
        @Bean
        @Primary
        MenuSource emptyMenus() {
            return sunday -> new MenuWeek(sunday, List.of());
        }
    }

    @Autowired
    private MockMvcTester mvc;

    @ParameterizedTest
    @ValueSource(strings = {"/", "/app.js", "/style.css", "/api/status", "/api/menu"})
    void everythingOpensWithoutSigningInOrCookies(String path) {
        var result = mvc.get().uri(path).exchange();

        assertThat(result).hasStatusOk();
        assertThat(result.getResponse().getHeaders("Set-Cookie")).isEmpty();
        assertThat(result.getRequest().getSession(false)).isNull();
    }

    @ParameterizedTest
    @ValueSource(strings = {"/login", "/login.html", "/logout", "/oauth2/authorization/google"})
    void thereIsNoSignInPage(String path) {
        assertThat(mvc.get().uri(path)).hasStatus(404);
    }

    @ParameterizedTest
    @ValueSource(strings = {"POST", "PUT", "PATCH", "DELETE"})
    void refusesRequestsThatTryToChangeSomething(String method) {
        assertThat(mvc.method(HttpMethod.valueOf(method)).uri("/api/menu")).hasStatus(403);
    }

    @Test
    void sendsProtectiveHeaders() {
        assertThat(mvc.get().uri("/")).headers()
                .hasValue("X-Content-Type-Options", "nosniff")
                .hasValue("X-Frame-Options", "DENY")
                .hasValue("Referrer-Policy", "no-referrer")
                .hasHeaderSatisfying("Content-Security-Policy", policy -> assertThat(policy.get(0))
                        .contains("default-src 'none'", "script-src 'self'").doesNotContain("unsafe"));
    }

    @Test
    void oneBusyAddressIsSlowedDownWithoutAffectingOthers() {
        List<Integer> statuses = IntStream.range(0, 12)
                .mapToObj(i -> mvc.get().uri("/api/menu").remoteAddress("192.0.2.1").exchange()
                        .getResponse().getStatus())
                .toList();

        // The count restarts on the minute, so allow for that happening partway through.
        assertThat(statuses).startsWith(200, 200, 200, 200, 200).contains(429);
        assertThat(mvc.get().uri("/api/menu").remoteAddress("192.0.2.2")).hasStatusOk();
    }

    @Test
    void usesTheRealDateRange() {
        LocalDate farAway = LocalDate.now().plusYears(1);
        assertThat(mvc.get().uri("/api/menu?date=" + farAway).remoteAddress("192.0.2.3")).hasStatus(400);
    }
}
