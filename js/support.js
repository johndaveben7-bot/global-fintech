/* =========================================
   DESTINATION 8: CUSTOMER SUPPORT
========================================= */

document.addEventListener("DOMContentLoaded", function () {

    const form = document.getElementById("support-form");

    if (!form) return;

    const result = document.getElementById("support-ticket-result");
    const ticketDetails = document.getElementById("support-ticket-details");
    const newRequestButton = document.getElementById("support-new-request");
    const toast = document.getElementById("support-toast");

    document.getElementById("support-year").textContent =
        new Date().getFullYear();

    function escapeHTML(value) {
        return String(value).replace(/[&<>"']/g, function (character) {
            return {
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#039;"
            }[character];
        });
    }

    function showToast(message) {
        toast.textContent = message;
        toast.classList.add("show");

        setTimeout(function () {
            toast.classList.remove("show");
        }, 3000);
    }

    form.addEventListener("submit", function (event) {
        event.preventDefault();

        if (!form.reportValidity()) return;

        const name = document.getElementById("support-name").value.trim();
        const email = document.getElementById("support-email").value.trim();
        const category = document.getElementById("support-category").value;
        const subject = document.getElementById("support-subject").value.trim();
        const message = document.getElementById("support-message").value.trim();

        if (!name || !email || !category || !subject || !message) {
            showToast("Please complete all required fields.");
            return;
        }

        const reference = "GF-SUPPORT-DEMO-" +
            Date.now().toString().slice(-8);

        const details = [
            ["Ticket reference", reference],
            ["Name", name],
            ["Email", email],
            ["Category", category],
            ["Subject", subject],
            ["Message", message],
            ["Status", "Local preview — not submitted"]
        ];

        ticketDetails.innerHTML = details.map(function (item) {
            return `
                <div class="support-ticket-detail">
                    <span>${escapeHTML(item[0])}</span>
                    <strong>${escapeHTML(item[1])}</strong>
                </div>
            `;
        }).join("");

        result.hidden = false;

        showToast("Support request preview created.");

        result.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });
    });

    newRequestButton.addEventListener("click", function () {
        form.reset();
        result.hidden = true;

        form.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });

        showToast("You can prepare another request.");
    });

});