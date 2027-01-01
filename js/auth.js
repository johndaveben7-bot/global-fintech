document.addEventListener("DOMContentLoaded", () => {

    const API_URL = "https://global-fintech-qfk6.onrender.com/api/users";

    // Update copyright year
    document.querySelectorAll(".current-year").forEach(element => {
        element.textContent = new Date().getFullYear();
    });

    // Password visibility controls
    document.querySelectorAll(".toggle-password").forEach(button => {
        button.addEventListener("click", () => {
            const input = document.getElementById(button.dataset.target);

            if (!input) return;
            const showing = input.type === "text";

            input.type = showing ? "password" : "text";
            button.textContent = showing ? "Show" : "Hide";

            button.setAttribute(
                "aria-label",
                showing ? "Show password" : "Hide password"
            );
        });
    });

    // Display messages
    const showMessage = (element, message, type) => {
        if (!element) return;

        element.textContent = message;
        element.className = `form-message ${type}`;
    };

    // LOGIN
    const loginForm = document.getElementById("login-form");

    if (loginForm) {
        loginForm.addEventListener("submit", async event => {
            event.preventDefault();

            if (!loginForm.reportValidity()) return;

            const email = document.getElementById("login-email").value.trim();
            const password = document.getElementById("login-password").value;

            const message = document.getElementById("login-message");

            try {
                const response = await fetch(`${API_URL}/login`, {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        email,
                        password
                    })
                });

                const data = await response.json();

                if (!response.ok) {
                    showMessage(
                        message,
                        data.message || "Login failed.",
                        "error"
                    );
                    return;
                }

                // Store authentication token
                sessionStorage.setItem("authToken", data.token);

                // Store user information
                sessionStorage.setItem(
                    "currentUser",
                    JSON.stringify(data.user)
                );

                showMessage(
                    message,
                    "Login successful! Redirecting...",
                    "success"
                );

                window.location.href = "dashboard.html";

            } catch (error) {
                console.error("Login error:", error);

                showMessage(
                    message,
                    "Unable to connect to the server. Please try again.",
                    "error"
                );
            }
        });
    }

    // REGISTRATION
    const registerForm = document.getElementById("register-form");

    if (registerForm) {
        registerForm.addEventListener("submit", async event => {
            event.preventDefault();

            if (!registerForm.reportValidity()) return;

            const firstName = document.getElementById("first-name").value.trim();
            const lastName = document.getElementById("last-name").value.trim();
            const email = document.getElementById("register-email").value.trim();
            const password = document.getElementById("register-password").value;
            const confirmation = document.getElementById("confirm-password").value;

            const message = document.getElementById("register-message");

            if (password !== confirmation) {
                showMessage(
                    message,
                    "Your passwords do not match.",
                    "error"
                );
                return;
            }

            try {
                const response = await fetch(`${API_URL}/register`, {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        firstName,
                        lastName,
                        email,
                        password
                    })
                });

                const data = await response.json();

                if (!response.ok) {
                    showMessage(
                        message,
                        data.message || "Registration failed.",
                        "error"
                    );
                    return;
                }

                showMessage(
                    message,
                    "Account created successfully! You can now log in.",
                    "success"
                );

                registerForm.reset();

            } catch (error) {
                console.error("Registration error:", error);

                showMessage(
                    message,
                    "Unable to connect to the server. Please try again.",
                    "error"
                );
            }
        });
    }

    // Placeholder links
    document.querySelectorAll("[data-demo-link]").forEach(link => {
        link.addEventListener("click", event => {
            event.preventDefault();

            alert("Password recovery is not yet connected.");
        });
    });

});