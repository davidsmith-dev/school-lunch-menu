package lunchmenu;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;
import org.springframework.boot.security.autoconfigure.UserDetailsServiceAutoConfiguration;

/**
 * Starts the web server and lets Spring find the other classes in this package.
 *
 * <p>Spring Security normally creates a default user and password. This app has no accounts, so that
 * part is left out.
 */
@SpringBootApplication(exclude = UserDetailsServiceAutoConfiguration.class)
@ConfigurationPropertiesScan
public class LunchMenuApplication {

    public static void main(String[] args) {
        SpringApplication.run(LunchMenuApplication.class, args);
    }
}
