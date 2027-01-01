"use strict";

document.addEventListener("DOMContentLoaded", () => {

    const toast = document.getElementById("dashboard-toast");

    let toastTimer;

    function showToast(message) {
        if (!toast) return;

        toast.textContent = message;
        toast.classList.add("show");

        clearTimeout(toastTimer);

        toastTimer = setTimeout(() => {
            toast.classList.remove("show");
        }, 3500);
    }

    // Dashboard navigation
    document.querySelectorAll("[data-dashboard-route]")
        .forEach(button => {
            button.addEventListener("click", () => {
                const destination = button.dataset.dashboardRoute;

                if (destination) {
                    window.location.href = destination;
                }
            });
        });

    // Add Money
    document.getElementById("add-money-action")
        ?.addEventListener("click", event => {
            event.preventDefault();
            window.location.href = "wallets.html";
        });

    // Notifications
    document.getElementById("notifications-action")
        ?.addEventListener("click", event => {
            event.preventDefault();
            window.location.href = "notifications.html";
        });

    // Settings
    document.getElementById("settings-action")
        ?.addEventListener("click", event => {
            event.preventDefault();
            window.location.href = "settings.html";
        });

    console.log("Dashboard quick actions initialized.");

});