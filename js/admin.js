"use strict";

const API_URL = "https://global-fintech-qfk6.onrender.com/api";
const token = sessionStorage.getItem("authToken");

const messageBox = document.getElementById("admin-message");
const customersBody = document.getElementById("admin-customer-list");
const transactionsBody = document.getElementById("admin-transaction-list");
const verificationsBody = document.getElementById("admin-verification-list");
const ticketsContainer = document.getElementById("admin-ticket-list");
const auditBody = document.getElementById("admin-audit-list");

let customers = [];

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

function showMessage(message, error = false) {
    messageBox.textContent = message;
    messageBox.style.color = error ? "#b42318" : "#18794e";
}

function formatDate(value) {
    if (!value) return "—";

    const date = new Date(value);

    return Number.isNaN(date.getTime())
        ? "—"
        : date.toLocaleDateString();
}

function statusClass(status) {
    if (["ACTIVE", "COMPLETED", "APPROVED", "RESOLVED"].includes(status)) {
        return "active";
    }

    if (["PENDING", "PROCESSING", "IN_PROGRESS"].includes(status)) {
        return "pending";
    }

    return "review";
}

function statusBadge(status) {
    return `<span class="admin-status ${statusClass(status)}">
        ${escapeHTML(String(status || "UNKNOWN").replaceAll("_", " "))}
    </span>`;
}

async function apiRequest(endpoint, options = {}) {
    if (!token) {
        throw new Error("Please log in before accessing the admin dashboard.");
    }

    const response = await fetch(`${API_URL}${endpoint}`, {
        ...options,
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
            ...(options.headers || {})
        }
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(data.message || "Request failed.");
    }

    return data;
}

// Dashboard statistics
async function loadStatistics() {
    const data = await apiRequest("/admin/stats");
    const stats = data.stats;

    document.getElementById("admin-total-customers").textContent =
        stats.totalCustomers;

    document.getElementById("admin-total-transactions").textContent =
        stats.totalTransactions;

    document.getElementById("admin-pending-requests").textContent =
        stats.pendingTransactions;

    document.getElementById("admin-open-tickets").textContent =
        stats.openTickets;
}

// Customer management
async function loadCustomers() {
    const data = await apiRequest("/admin/customers");

    customers = data.customers || [];

    renderCustomers();
    populateAdjustmentCustomers();
}

function renderCustomers() {
    const search = document.getElementById("admin-customer-search")
        .value.toLowerCase();

    const filter = document.getElementById("admin-customer-status").value;

    const filtered = customers.filter(customer => {
        const name = `${customer.firstName} ${customer.lastName}`.toLowerCase();

        const matchesSearch =
            name.includes(search) ||
            customer.email.toLowerCase().includes(search);

        const matchesStatus =
            filter === "all" ||
            (filter === "active" && customer.isActive) ||
            (filter === "inactive" && !customer.isActive);

        return matchesSearch && matchesStatus;
    });

    customersBody.innerHTML = filtered.map(customer => `
        <tr>
            <td>
                <strong>${escapeHTML(customer.firstName)}
                ${escapeHTML(customer.lastName)}</strong>
            </td>
            <td>${escapeHTML(customer.email)}</td>
            <td>${formatDate(customer.createdAt)}</td>
            <td>${statusBadge(customer.isActive ? "ACTIVE" : "INACTIVE")}</td>
            <td>
                <button
                    type="button"
                    class="admin-table-btn"
                    data-customer-id="${escapeHTML(customer.id)}"
                    data-next-status="${!customer.isActive}"
                >
                    ${customer.isActive ? "Deactivate" : "Activate"}
                </button>
            </td>
        </tr>
    `).join("");

    document.getElementById("admin-customer-empty").hidden =
        filtered.length > 0;
}

function populateAdjustmentCustomers() {
    const select = document.getElementById("adjustment-customer");

    select.innerHTML = `
        <option value="">Select customer</option>
        ${customers.map(customer => `
            <option value="${escapeHTML(customer.id)}">
                ${escapeHTML(customer.firstName)}
                ${escapeHTML(customer.lastName)}
                (${escapeHTML(customer.email)})
            </option>
        `).join("")}
    `;
}

customersBody.addEventListener("click", async event => {
    const button = event.target.closest("[data-customer-id]");

    if (!button) return;

    const id = button.dataset.customerId;
    const isActive = button.dataset.nextStatus === "true";

    if (!confirm(
        `Are you sure you want to ${isActive ? "activate" : "deactivate"} this customer?`
    )) return;

    try {
        await apiRequest(`/admin/customers/${encodeURIComponent(id)}/status`, {
            method: "PATCH",
            body: JSON.stringify({ isActive })
        });

        showMessage("Customer account status updated.");
        await loadCustomers();

    } catch (error) {
        showMessage(error.message, true);
    }
});

document.getElementById("admin-customer-search")
    .addEventListener("input", renderCustomers);

document.getElementById("admin-customer-status")
    .addEventListener("change", renderCustomers);

// Transaction monitoring and funding review
async function loadTransactions() {
    const data = await apiRequest("/admin/transactions");
    const transactions = data.transactions || [];

    transactionsBody.innerHTML = transactions.map(transaction => {
        const customerName = transaction.user
            ? `${transaction.user.firstName} ${transaction.user.lastName}`
            : "Unknown customer";

        const isFundingRequest =
            transaction.type === "DEPOSIT" &&
            transaction.status === "PENDING";

        return `
            <tr>
                <td>${escapeHTML(transaction.reference)}</td>

                <td>${escapeHTML(customerName)}</td>

                <td>${escapeHTML(transaction.type)}</td>

                <td>
                    ${escapeHTML(transaction.currency)}
                    ${escapeHTML(transaction.amount)}
                </td>

                <td>
                    ${statusBadge(transaction.status)}

                    ${isFundingRequest ? `
                        <div class="admin-funding-actions">
                            <button
                                type="button"
                                class="admin-table-btn"
                                data-funding-id="${escapeHTML(transaction.id)}"
                                data-funding-decision="APPROVE"
                            >Approve</button>

                            <button
                                type="button"
                                class="admin-table-btn"
                                data-funding-id="${escapeHTML(transaction.id)}"
                                data-funding-decision="REJECT"
                            >Reject</button>
                        </div>
                    ` : ""}
                </td>
            </tr>
        `;
    }).join("");

    if (!transactions.length) {
        transactionsBody.innerHTML =
            '<tr><td colspan="5">No transactions found.</td></tr>';
    }
}

transactionsBody.addEventListener("click", async event => {
    const button = event.target.closest("[data-funding-id]");

    if (!button) return;

    const id = button.dataset.fundingId;
    const decision = button.dataset.fundingDecision;

    const confirmed = confirm(
        decision === "APPROVE"
            ? "Approve this funding request and update the simulated account balance?"
            : "Reject this funding request?"
    );

    if (!confirmed) return;

    button.disabled = true;

    try {
        const data = await apiRequest(
            `/admin/transactions/${encodeURIComponent(id)}/review`,
            {
                method: "PATCH",
                body: JSON.stringify({ decision })
            }
        );

        showMessage(data.message || "Funding request reviewed.");

        await Promise.all([
            loadTransactions(),
            loadStatistics(),
            loadAuditLogs()
        ]);

    } catch (error) {
        showMessage(error.message, true);
        button.disabled = false;
    }
});

// Verification management
async function loadVerifications() {
    const data = await apiRequest("/admin/verifications");
    const verifications = data.verifications || [];

    verificationsBody.innerHTML = verifications.map(item => `
        <tr>
            <td>
                ${escapeHTML(item.user.firstName)}
                ${escapeHTML(item.user.lastName)}
            </td>

            <td>${escapeHTML(item.documentType || "Not specified")}</td>
            <td>${formatDate(item.submittedAt)}</td>
            <td>${statusBadge(item.status)}</td>

            <td>
                ${item.status === "PENDING" ? `
                    <button
                        type="button"
                        class="admin-table-btn"
                        data-verification-id="${escapeHTML(item.id)}"
                        data-review-status="APPROVED"
                    >Approve</button>

                    <button
                        type="button"
                        class="admin-table-btn"
                        data-verification-id="${escapeHTML(item.id)}"
                        data-review-status="REJECTED"
                    >Reject</button>
                ` : "Reviewed"}
            </td>
        </tr>
    `).join("");

    if (!verifications.length) {
        verificationsBody.innerHTML =
            '<tr><td colspan="5">No verification requests found.</td></tr>';
    }
}

verificationsBody.addEventListener("click", async event => {
    const button = event.target.closest("[data-verification-id]");

    if (!button) return;

    const id = button.dataset.verificationId;
    const status = button.dataset.reviewStatus;

    const reviewNote = prompt("Enter an optional review note:");

    if (reviewNote === null) return;

    try {
        await apiRequest(
            `/admin/verifications/${encodeURIComponent(id)}/review`,
            {
                method: "PATCH",
                body: JSON.stringify({ status, reviewNote })
            }
        );

        showMessage("Verification review saved.");

        await loadVerifications();
        await loadStatistics();

    } catch (error) {
        showMessage(error.message, true);
    }
});

// Support ticket management
async function loadTickets() {
    const data = await apiRequest("/admin/tickets");
    const tickets = data.tickets || [];

    ticketsContainer.innerHTML = tickets.map(ticket => `
        <article class="admin-ticket">
            <div>
                <strong>${escapeHTML(ticket.subject)}</strong>

                <p>
                    ${escapeHTML(ticket.user.firstName)}
                    ${escapeHTML(ticket.user.lastName)}
                    · ${escapeHTML(ticket.user.email)}
                </p>

                <p>${escapeHTML(ticket.message)}</p>

                <small>
                    Priority: ${escapeHTML(ticket.priority)}
                    · ${formatDate(ticket.createdAt)}
                </small>
            </div>

            <div>
                ${statusBadge(ticket.status)}

                <select data-ticket-status="${escapeHTML(ticket.id)}">
                    <option value="">Change status</option>
                    <option value="OPEN">Open</option>
                    <option value="IN_PROGRESS">In progress</option>
                    <option value="RESOLVED">Resolved</option>
                    <option value="CLOSED">Closed</option>
                </select>

                <button
                    type="button"
                    class="admin-table-btn"
                    data-ticket-response="${escapeHTML(ticket.id)}"
                >Respond</button>
            </div>
        </article>
    `).join("");

    if (!tickets.length) {
        ticketsContainer.textContent = "No support tickets found.";
    }
}

ticketsContainer.addEventListener("change", async event => {
    const select = event.target.closest("[data-ticket-status]");

    if (!select || !select.value) return;

    const id = select.dataset.ticketStatus;

    try {
        await apiRequest(`/admin/tickets/${encodeURIComponent(id)}`, {
            method: "PATCH",
            body: JSON.stringify({ status: select.value })
        });

        showMessage("Support ticket status updated.");

        await loadTickets();
        await loadStatistics();

    } catch (error) {
        showMessage(error.message, true);
    }
});

ticketsContainer.addEventListener("click", async event => {
    const button = event.target.closest("[data-ticket-response]");

    if (!button) return;

    const id = button.dataset.ticketResponse;
    const response = prompt("Enter your support response:");

    if (response === null || !response.trim()) return;

    try {
        await apiRequest(`/admin/tickets/${encodeURIComponent(id)}`, {
            method: "PATCH",
            body: JSON.stringify({ response: response.trim() })
        });

        showMessage("Support response saved.");
        await loadTickets();

    } catch (error) {
        showMessage(error.message, true);
    }
});

// Administrative audit logs
async function loadAuditLogs() {
    const data = await apiRequest("/admin/audit-logs");
    const logs = data.logs || [];

    auditBody.innerHTML = logs.map(log => `
        <tr>
            <td>
                ${escapeHTML(log.actor
                    ? `${log.actor.firstName} ${log.actor.lastName}`
                    : "System")}
            </td>

            <td>${escapeHTML(log.action)}</td>
            <td>${escapeHTML(log.details || "—")}</td>
            <td>${formatDate(log.createdAt)}</td>
        </tr>
    `).join("");

    if (!logs.length) {
        auditBody.innerHTML =
            '<tr><td colspan="4">No administrative activity recorded.</td></tr>';
    }
}

// Local adjustment preview only
document.getElementById("admin-adjustment-form")
    .addEventListener("submit", event => {
        event.preventDefault();

        const customerSelect =
            document.getElementById("adjustment-customer");

        const customerName =
            customerSelect.options[customerSelect.selectedIndex].text;

        const type = document.getElementById("adjustment-type").value;
        const currency = document.getElementById("adjustment-currency").value;
        const amount = Number(document.getElementById("adjustment-amount").value);
        const reason = document.getElementById("adjustment-reason").value.trim();

        if (!Number.isFinite(amount) || amount <= 0) {
            showMessage("Enter a valid amount.", true);
            return;
        }

        document.getElementById("admin-adjustment-result-text").textContent =
            `${type} for ${customerName}: ${currency} ${amount.toFixed(2)}. Reason: ${reason}`;

        document.getElementById("admin-adjustment-result").hidden = false;

        showMessage("Review preview generated. No account balance was changed.");
    });

// Load all dashboard sections
async function initializeAdminDashboard() {
    document.getElementById("admin-current-year").textContent =
        new Date().getFullYear();

    if (!token) {
        showMessage("Please log in with an authorised administrator account.", true);
        return;
    }

    try {
        await Promise.all([
            loadStatistics(),
            loadCustomers(),
            loadTransactions(),
            loadVerifications(),
            loadTickets(),
            loadAuditLogs()
        ]);

        showMessage("Admin dashboard loaded successfully.");

    } catch (error) {
        showMessage(error.message, true);
        console.error("Admin dashboard error:", error);
    }
}

initializeAdminDashboard();

// ======================================
// AUTOMATIC ADMIN DASHBOARD REFRESH
// ======================================

setInterval(async () => {
    if (document.hidden || !token) return;

    try {
        await Promise.all([
            loadTransactions(),
            loadStatistics()
        ]);
    } catch (error) {
        console.error("Admin auto-refresh error:", error);
    }
}, 15000);