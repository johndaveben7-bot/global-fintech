"use strict";
document.addEventListener("DOMContentLoaded", () => {
    const API = "https://global-fintech-qfk6.onrender.com/api/users";
    const token = sessionStorage.getItem("authToken");
    const messageBox = document.getElementById("settings-message");
    const profileForm = document.getElementById("profile-form");
    const passwordForm = document.getElementById("password-form");
    const notificationsForm = document.getElementById("notifications-form");
    let messageTimer;
    function showMessage(message, type = "success") {
        messageBox.textContent = message;
        messageBox.className = `show ${type}`;
        clearTimeout(messageTimer);
        messageTimer = setTimeout(() => {
            messageBox.className = "";
        }, 4500);
    }
    async function apiRequest(endpoint, options = {}) {
        if (!token) {
            throw new Error("Your session has expired. Please sign in again.");
        }
        const response = await fetch(`${API}${endpoint}`, {
            ...options,
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}`,
                ...(options.headers || {})
            }
        });
        let data;
        try {
            data = await response.json();
        } catch {
            throw new Error("The server returned an invalid response.");
        }
        if (!response.ok || !data.success) {
            if (response.status === 401 || response.status === 403) {
                throw new Error(
                    data.message || "Your session is no longer valid. Please sign in again."
                );
            }
            throw new Error(data.message || "Something went wrong.");
        }
        return data;
    }
    // ======================================
    // LOAD SETTINGS
    // ======================================
    async function loadSettings() {
        try {
            const data = await apiRequest("/settings");
            const user = data.user;
            document.getElementById("firstName").value = user.firstName || "";
            document.getElementById("lastName").value = user.lastName || "";
            document.getElementById("email").value = user.email || "";
            document.getElementById("emailNotifications").checked =
                Boolean(user.emailNotifications);
            document.getElementById("transactionNotifications").checked =
                Boolean(user.transactionNotifications);
            document.getElementById("securityNotifications").checked =
                Boolean(user.securityNotifications);
            document.getElementById("account-id").textContent =
                user.id || "Unavailable";
            document.getElementById("account-role").textContent =
                user.role || "Unavailable";
            document.getElementById("account-status").textContent =
                user.isActive ? "Active" : "Inactive";
            document.getElementById("account-created").textContent =
                user.createdAt
                    ? new Date(user.createdAt).toLocaleDateString()
                    : "Unavailable";
        } catch (error) {
            showMessage(error.message, "error");
        }
    }
    // ======================================
    // UPDATE PROFILE
    // ======================================
    profileForm.addEventListener("submit", async event => {
        event.preventDefault();
        const button = document.getElementById("profile-button");
        const payload = {
            firstName: document.getElementById("firstName").value.trim(),
            lastName: document.getElementById("lastName").value.trim(),
            email: document.getElementById("email").value.trim()
        };
        button.disabled = true;
        button.textContent = "Saving...";
        try {
            const data = await apiRequest("/settings/profile", {
                method: "PATCH",
                body: JSON.stringify(payload)
            });
            const currentUser = JSON.parse(
                sessionStorage.getItem("currentUser") || "{}"
            );
            sessionStorage.setItem(
                "currentUser",
                JSON.stringify({
                    ...currentUser,
                    ...data.user
                })
            );
            showMessage(data.message || "Profile updated successfully.");
            await loadSettings();
        } catch (error) {
            showMessage(error.message, "error");
        } finally {
            button.disabled = false;
            button.textContent = "Save Profile";
        }
    });
    // ======================================
    // CHANGE PASSWORD
    // ======================================
    passwordForm.addEventListener("submit", async event => {
        event.preventDefault();
        const currentPassword =
            document.getElementById("currentPassword").value;
        const newPassword =
            document.getElementById("newPassword").value;
        const confirmPassword =
            document.getElementById("confirmPassword").value;
        if (newPassword !== confirmPassword) {
            showMessage("Your new passwords do not match.", "error");
            return;
        }
        if (newPassword.length < 8 || newPassword.length > 72) {
            showMessage(
                "Your new password must be between 8 and 72 characters.",
                "error"
            );
            return;
        }
        const button = document.getElementById("password-button");
        button.disabled = true;
        button.textContent = "Updating...";
        try {
            const data = await apiRequest("/settings/password", {
                method: "PATCH",
                body: JSON.stringify({
                    currentPassword,
                    newPassword
                })
            });
            passwordForm.reset();
            showMessage(data.message || "Password updated successfully.");
        } catch (error) {
            showMessage(error.message, "error");
        } finally {
            button.disabled = false;
            button.textContent = "Update Password";
        }
    });
    // ======================================
    // SAVE NOTIFICATION PREFERENCES
    // ======================================
    notificationsForm.addEventListener("submit", async event => {
        event.preventDefault();
        const button = document.getElementById("notifications-button");
        const payload = {
            emailNotifications:
                document.getElementById("emailNotifications").checked,
            transactionNotifications:
                document.getElementById("transactionNotifications").checked,
            securityNotifications:
                document.getElementById("securityNotifications").checked
        };
        button.disabled = true;
        button.textContent = "Saving...";
        try {
            const data = await apiRequest("/settings/notifications", {
                method: "PATCH",
                body: JSON.stringify(payload)
            });
            showMessage(
                data.message || "Notification preferences saved successfully."
            );
        } catch (error) {
            showMessage(error.message, "error");
        } finally {
            button.disabled = false;
            button.textContent = "Save Preferences";
        }
    });
    // ======================================
    // INITIALIZE SETTINGS
    // ======================================
    loadSettings();
    console.log("GLOBAL FINTECH settings initialized.");
});