package lunchmenu.security;

import java.time.Clock;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.access.intercept.AuthorizationFilter;
import org.springframework.security.web.header.writers.ReferrerPolicyHeaderWriter.ReferrerPolicy;

/** Protects the site. There are no accounts: anyone who can reach the app can read the menu. */
@Configuration
class SecurityConfig {

    /** The browser may only load files from our own site, and no other site may frame ours. */
    private static final String CONTENT_POLICY = String.join("; ",
            "default-src 'none'",
            "script-src 'self'",
            "style-src 'self'",
            "img-src 'self'",
            "connect-src 'self'",
            "form-action 'self'",
            "base-uri 'none'",
            "frame-ancestors 'none'");

    @Bean
    SecurityFilterChain readOnlySite(
            HttpSecurity http, @Value("${rate-limit.requests-per-minute}") int requestsPerMinute, Clock clock)
            throws Exception {
        return http
                // The app only shows menus, so it refuses every request that tries to change something.
                .authorizeHttpRequests(requests -> requests
                        .requestMatchers(HttpMethod.GET).permitAll()
                        .requestMatchers(HttpMethod.HEAD).permitAll()
                        .anyRequest().denyAll())
                .headers(headers -> headers
                        .contentSecurityPolicy(policy -> policy.policyDirectives(CONTENT_POLICY))
                        .referrerPolicy(referrer -> referrer.policy(ReferrerPolicy.NO_REFERRER)))
                .addFilterAfter(new RateLimitFilter(new RateLimiter(requestsPerMinute, clock)), AuthorizationFilter.class)
                // No accounts means no cookies, so there is no sign-out page and nothing for another
                // site to misuse. That is why CSRF tokens are not needed.
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .logout(logout -> logout.disable())
                .csrf(csrf -> csrf.disable())
                .build();
    }
}
