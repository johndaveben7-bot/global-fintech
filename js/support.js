/* =========================================
   GLOBAL FINTECH - CUSTOMER SUPPORT
========================================= */

document.addEventListener("DOMContentLoaded", () => {

    const API_URL = "https://global-fintech-qfk6.onrender.com/api";

    const form = document.getElementById("support-form");
    const categoryInput = document.getElementById("support-category");
    const subjectInput = document.getElementById("support-subject");
    const messageInput = document.getElementById("support-message");
    const submitButton = document.getElementById("support-submit-btn");
    const ticketList = document.getElementById("support-ticket-list");
    const toast = document.getElementById("support-toast");
    const year = document.getElementById("support-year");

    if (!form) return;

    if (year) {
        year.textContent = new Date().getFullYear();
    }

    const token = sessionStorage.getItem("authToken");

    function showToast(message) {
        toast.textContent = message;
        toast.classList.add("show");

        setTimeout(() => {
            toast.classList.remove("show");
        }, 3500);
    }

    function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, character => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        })[character]);
    }

    function formatDate(date) {
        return new Date(date).toLocaleString();
    }

    function statusLabel(status) {
        return String(status || "OPEN").replaceAll("_", " ");
    }

    async function apiRequest(endpoint, options = {}) {

        if (!token) {
            throw new Error("Your session has expired. Please sign in again.");
        }

        const response = await fetch(`${API_URL}${endpoint}`, {
            ...options,
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}`,
                ...options.headers
            }
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Something went wrong.");
        }

        return data;
    }

    // Load customer support requests
    async function loadSupportTickets() {

        ticketList.innerHTML = "<p>Loading your support requests...</p>";

        try {
            const data = await apiRequest("/support");

            const tickets = data.tickets || [];

            if (tickets.length === 0) {
                ticketList.innerHTML = `
                    <p>You have not submitted any support requests yet.</p>
                `;
                return;
            }

            ticketList.innerHTML = tickets.map(ticket => `
                <article class="support-contact-card">
                    <h3>${escapeHTML(ticket.subject)}</h3>

                    <p>
                        ${escapeHTML(ticket.message)}
                    </p>

                    <p>
                        <strong>Status:</strong>
                        ${escapeHTML(statusLabel(ticket.status))}
                    </p>

                    <p>
                        <strong>Submitted:</strong>
                        ${escapeHTML(formatDate(ticket.createdAt))}
                    </p>

                    ${ticket.response ? `
                        <p>
                            <strong>Support response:</strong>
                            ${escapeHTML(ticket.response)}
                        </p>
                    ` : ""}
                </article>
            `).join("");

        } catch (error) {
            ticketList.innerHTML = `
                <p>${escapeHTML(error.message)}</p>
            `;
        }
    }

    // Submit a new support request
    form.addEventListener("submit", async event => {

        event.preventDefault();

        if (!form.reportValidity()) return;

        const category = categoryInput.value;
        const subject = subjectInput.value.trim();
        const message = messageInput.value.trim();

        if (!category || subject.length < 3 || message.length < 10) {
            showToast("Please complete the form with valid details.");
            return;
        }

        submitButton.disabled = true;
        submitButton.textContent = "Submitting...";

        try {

            const data = await apiRequest("/support", {
                method: "POST",
                body: JSON.stringify({
                    subject: `[${category}] ${subject}`,
                    message
                })
            });

            showToast(data.message || "Support request submitted successfully.");

            form.reset();

            await loadSupportTickets();

            ticketList.scrollIntoView({
                behavior: "smooth",
                block: "start"
            });

        } catch (error) {

            showToast(error.message);

        } finally {

            submitButton.disabled = false;
            submitButton.textContent = "Submit request";

        }
    });

    // Initial setup
    loadSupportTickets();

});