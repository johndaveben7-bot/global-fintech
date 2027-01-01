document.addEventListener("DOMContentLoaded", () => {

    // =====================================
    // AUTHENTICATION AND USER INFORMATION
    // =====================================

    const dashboardLayout = document.querySelector(".dashboard-layout");

    if (dashboardLayout) {
        let currentUser = null;

        try {
            currentUser = JSON.parse(
                sessionStorage.getItem("currentUser") || "null"
            );
        } catch (error) {
            currentUser = null;
        }

        const authToken = sessionStorage.getItem("authToken");

        // Protect the customer dashboard
        if (!authToken || !currentUser) {
            window.location.replace("login.html");
            return;
        }

        // Display registered user's first name
        const firstNameElement = document.getElementById(
            "dashboard-first-name"
        );

        if (firstNameElement) {
            firstNameElement.textContent =
                currentUser.firstName || "Customer";
        }

        // Display registered user's full name
        const fullNameElement = document.getElementById(
            "dashboard-full-name"
        );

        const fullName = [
            currentUser.firstName,
            currentUser.lastName
        ].filter(Boolean).join(" ");

        if (fullNameElement) {
            fullNameElement.textContent = fullName || "Customer";
        }

        // Generate avatar initials
        const avatarElement = document.getElementById("dashboard-avatar");

        if (avatarElement) {
            const initials = [
                currentUser.firstName,
                currentUser.lastName
            ]
                .filter(Boolean)
                .map(name => name.charAt(0).toUpperCase())
                .join("");

            avatarElement.textContent = initials || "U";
        }

        // Sign out and clear session
        document.querySelectorAll(".logout-link").forEach(link => {
            link.addEventListener("click", event => {
                event.preventDefault();

                sessionStorage.removeItem("authToken");
                sessionStorage.removeItem("currentUser");

                window.location.replace("login.html");
            });
        });
    }

    // =====================================
    // DASHBOARD DATE AND YEAR
    // =====================================

    const sidebar = document.getElementById("sidebar");
    const menuToggle = document.getElementById("menu-toggle");
    const overlay = document.getElementById("sidebar-overlay");
    const toast = document.getElementById("dashboard-toast");

    const dateElement = document.getElementById("current-date");
    const yearElement = document.getElementById("footer-year");

    if (dateElement) {
        dateElement.textContent = new Intl.DateTimeFormat("en", {
            weekday: "long",
            day: "numeric",
            month: "long",
            year: "numeric"
        }).format(new Date());
    }

    if (yearElement) {
        yearElement.textContent = new Date().getFullYear();
    }

    // =====================================
    // MOBILE SIDEBAR
    // =====================================

    const closeSidebar = () => {
        sidebar?.classList.remove("open");
        overlay?.classList.remove("show");
        menuToggle?.setAttribute("aria-expanded", "false");
    };

    menuToggle?.addEventListener("click", () => {
        const isOpen = sidebar?.classList.toggle("open") || false;

        overlay?.classList.toggle("show", isOpen);
        menuToggle.setAttribute("aria-expanded", String(isOpen));
    });

    overlay?.addEventListener("click", closeSidebar);

    document.querySelectorAll(".sidebar-nav a").forEach(link => {
        link.addEventListener("click", closeSidebar);
    });

    // =====================================
    // TOAST NOTIFICATIONS
    // =====================================

    let toastTimeout;

    const showToast = message => {
        if (!toast) return;

        toast.textContent = message;
        toast.classList.add("show");

        clearTimeout(toastTimeout);

        toastTimeout = setTimeout(() => {
            toast.classList.remove("show");
        }, 3500);
    };

    // action buttons
    document.querySelectorAll("[data-action]").forEach(button => {
        button.addEventListener("click", event => {
            event.preventDefault();

            const action = button.dataset.Action;

            showToast(
                `${action}: This feature requires backend integration and authorization before it can be used.`
            );
        });
    });

    // =====================================
    // MAIN DEMONSTRATION BALANCE
    // =====================================

    const balanceButton = document.getElementById("toggle-balance");
    const balanceElement = document.getElementById("total-balance");

    let balanceVisible = true;

    balanceButton?.addEventListener("click", () => {
        if (!balanceElement) return;

        balanceVisible = !balanceVisible;

        if (balanceVisible) {
            balanceElement.textContent =
                "$" + Number(balanceElement.dataset.balance).toLocaleString(
                    "en-US",
                    {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2
                    }
                );

            balanceButton.textContent = "Hide balance";

        } else {
            balanceElement.textContent = "••••••••";
            balanceButton.textContent = "Show balance";
        }
    });

    // =====================================
    // TRANSACTION SEARCH AND FILTERING
    // =====================================

    const searchInput = document.getElementById("transaction-search");
    const filterSelect = document.getElementById("transaction-filter");

    const transactionRows = [
        ...document.querySelectorAll("#transaction-list tr")
    ];

    const emptyMessage = document.getElementById("empty-transactions");

    const filterTransactions = () => {
        if (!searchInput || !filterSelect) return;

        const searchTerm = searchInput.value.trim().toLowerCase();
        const selectedType = filterSelect.value;

        let visibleCount = 0;

        transactionRows.forEach(row => {
            const matchesSearch = row.textContent
                .toLowerCase()
                .includes(searchTerm);

            const matchesType =
                selectedType === "all" ||
                row.dataset.type === selectedType;

            const visible = matchesSearch && matchesType;

            row.hidden = !visible;

            if (visible) visibleCount++;
        });

        if (emptyMessage) {
            emptyMessage.hidden = visibleCount !== 0;
        }
    };

    searchInput?.addEventListener("input", filterTransactions);
    filterSelect?.addEventListener("change", filterTransactions);

    console.log("Global Fintech dashboard initialized.");
});


/* =====================================
   DESTINATION 4 - WALLET MANAGEMENT
===================================== */

document.addEventListener("DOMContentLoaded", () => {

    const walletGrid = document.getElementById("wallet-management-grid");

    if (!walletGrid) return;

    const walletSearch = document.getElementById("wallet-search");
    const walletFilter = document.getElementById("wallet-filter");
    const walletCount = document.getElementById("wallet-count");
    const emptyState = document.getElementById("wallet-empty-state");

    const addModal = document.getElementById("wallet-modal");
    const detailsModal = document.getElementById("wallet-details-modal");

    const addForm = document.getElementById("add-wallet-form");
    const currencySelect = document.getElementById("new-wallet-currency");
    const formMessage = document.getElementById("wallet-form-message");

    const toast = document.getElementById("dashboard-toast");

    const currencyData = {
        USD: {
            name: "US Dollar",
            description: "United States Dollar",
            symbol: "$",
            iconClass: "usd"
        },
        EUR: {
            name: "Euro",
            description: "European Union Euro",
            symbol: "€",
            iconClass: "eur"
        },
        GBP: {
            name: "British Pound",
            description: "United Kingdom Pound",
            symbol: "£",
            iconClass: "gbp"
        },
        NGN: {
            name: "Nigerian Naira",
            description: "Nigeria Naira",
            symbol: "₦",
            iconClass: "ngn"
        },
        CAD: {
            name: "Canadian Dollar",
            description: "Canada Dollar",
            symbol: "C$",
            iconClass: "cad"
        },
        AUD: {
            name: "Australian Dollar",
            description: "Australia Dollar",
            symbol: "A$",
            iconClass: "aud"
        }
    };

    let balancesVisible = true;
    let nextWalletNumber = 5;
    let toastTimer;

    const showWalletToast = message => {
        if (!toast) return;

        toast.textContent = message;
        toast.classList.add("show");

        clearTimeout(toastTimer);

        toastTimer = setTimeout(() => {
            toast.classList.remove("show");
        }, 3500);
    };

    const formatBalance = (currency, amount) => {
        const details = currencyData[currency];

        return details.symbol + Number(amount).toLocaleString("en-US", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        });
    };

    const getWalletCards = () => [
        ...walletGrid.querySelectorAll(".managed-wallet")
    ];

    const updateWalletCount = () => {
        if (walletCount) {
            walletCount.textContent = getWalletCards().length;
        }
    };

    const filterWallets = () => {
        if (!walletSearch || !walletFilter || !emptyState) return;

        const searchTerm = walletSearch.value.trim().toLowerCase();
        const selectedCurrency = walletFilter.value;

        let visibleCount = 0;

        getWalletCards().forEach(card => {
            const currency = card.dataset.currency;

            const matchesSearch = card.textContent
                .toLowerCase()
                .includes(searchTerm);

            const matchesCurrency =
                selectedCurrency === "all" ||
                selectedCurrency === currency;

            const visible = matchesSearch && matchesCurrency;

            card.hidden = !visible;

            if (visible) visibleCount++;
        });

        emptyState.hidden = visibleCount !== 0;
    };

    walletSearch?.addEventListener("input", filterWallets);
    walletFilter?.addEventListener("change", filterWallets);

    // Hide and reveal wallet balances
    const visibilityButton = document.getElementById("wallet-visibility");
    const primaryBalance = document.getElementById("primary-wallet-balance");

    const updateBalanceVisibility = () => {
        getWalletCards().forEach(card => {
            const balanceElement = card.querySelector(".managed-balance");
            const currency = card.dataset.currency;
            const amount = Number(card.dataset.balance);

            if (balanceElement) {
                balanceElement.textContent = balancesVisible
                    ? formatBalance(currency, amount)
                    : "••••••••";
            }
        });

        if (primaryBalance) {
            primaryBalance.textContent = balancesVisible
                ? "$8,250.00"
                : "••••••••";
        }

        if (visibilityButton) {
            visibilityButton.textContent = balancesVisible
                ? "Hide balances"
                : "Show balances";
        }
    };

    visibilityButton?.addEventListener("click", () => {
        balancesVisible = !balancesVisible;
        updateBalanceVisibility();
    });

    // Modal controls
    const openModal = modal => {
        if (!modal) return;

        modal.classList.add("open");
        modal.setAttribute("aria-hidden", "false");

        const firstInput = modal.querySelector("select");

        firstInput?.focus();
    };

    const closeModal = modal => {
        if (!modal) return;

        modal.classList.remove("open");
        modal.setAttribute("aria-hidden", "true");
    };

    document.getElementById("open-wallet-modal")
        ?.addEventListener("click", () => {
            if (formMessage) formMessage.textContent = "";

            addForm?.reset();
            openModal(addModal);
        });

    document.getElementById("close-wallet-modal")
        ?.addEventListener("click", () => closeModal(addModal));

    document.getElementById("close-wallet-details")
        ?.addEventListener("click", () => closeModal(detailsModal));

    [addModal, detailsModal].forEach(modal => {
        modal?.addEventListener("click", event => {
            if (event.target === modal) {
                closeModal(modal);
            }
        });
    });

    document.addEventListener("keydown", event => {
        if (event.key === "Escape") {
            closeModal(addModal);
            closeModal(detailsModal);
        }
    });

    // Add a demonstration wallet
    addForm?.addEventListener("submit", event => {
        event.preventDefault();

        const currency = currencySelect?.value;
        const details = currencyData[currency];

        if (!details) {
            if (formMessage) {
                formMessage.textContent = "Please select a valid currency.";
            }
            return;
        }

        const alreadyExists = getWalletCards().some(
            card => card.dataset.currency === currency
        );

        if (alreadyExists) {
            if (formMessage) {
                formMessage.textContent =
                    "This currency wallet already exists.";
            }
            return;
        }

        const walletReference =
            `GF-${currency}-${String(nextWalletNumber).padStart(3, "0")}`;

        const card = document.createElement("article");

        card.className = "managed-wallet";
        card.dataset.currency = currency;
        card.dataset.balance = "0";

        const balanceText = balancesVisible
            ? formatBalance(currency, 0)
            : "••••••••";

        card.innerHTML = `
            <div class="managed-wallet-top">
                <span class="currency-icon ${details.iconClass}">
                    ${details.symbol}
                </span>
                <span class="wallet-code">${currency}</span>
            </div>

            <h3>${details.name}</h3>
            <p>${details.description}</p>

            <strong class="managed-balance">${balanceText}</strong>

            <div class="managed-wallet-footer">
                <span>${walletReference}</span>
                <button data-wallet-details="${currency}">
                    Details →
                </button>
            </div>
        `;

        walletGrid.appendChild(card);

        nextWalletNumber++;

        updateWalletCount();
        filterWallets();
        closeModal(addModal);

        showWalletToast(
            `${currency} demonstration wallet created successfully.`
        );

        addForm.reset();
    });

    // Display wallet details
    walletGrid.addEventListener("click", event => {
        const button = event.target.closest("[data-wallet-details]");

        if (!button) return;

        const currency = button.dataset.walletDetails;
        const details = currencyData[currency];

        const card = button.closest(".managed-wallet");

        if (!details || !card) return;

        const amount = Number(card.dataset.balance);

        const reference = card.querySelector(
            ".managed-wallet-footer span"
        ).textContent;

        const displayedBalance = balancesVisible
            ? formatBalance(currency, amount)
            : "••••••••";

        document.getElementById("wallet-details-title").textContent =
            `${details.name} Wallet`;

        document.getElementById("wallet-details-content").innerHTML = `
            <div class="wallet-detail-list">
                <div class="wallet-detail-row">
                    <span>Currency</span>
                    <strong>${currency}</strong>
                </div>

                <div class="wallet-detail-row">
                    <span>Wallet name</span>
                    <strong>${details.name}</strong>
                </div>

                <div class="wallet-detail-row">
                    <span>Reference</span>
                    <strong>${reference}</strong>
                </div>

                <div class="wallet-detail-row">
                    <span>Illustrative balance</span>
                    <strong>${displayedBalance}</strong>
                </div>

                <div class="wallet-detail-row">
                    <span>Account status</span>
                    <strong>Demonstration only</strong>
                </div>
            </div>
        `;

        openModal(detailsModal);
    });

    // Other placeholder actions
    document.querySelectorAll("[data-wallet-notice]").forEach(button => {
        button.addEventListener("click", event => {
            event.preventDefault();

            showWalletToast(
                `${button.dataset.walletNotice} will be available when the relevant feature is integrated.`
            );
        });
    });

    updateWalletCount();

    console.log("Global Fintech wallet management initialized.");
});


/* =========================================
   DESTINATION 5: INTERNATIONAL TRANSFERS
========================================= */

document.addEventListener("DOMContentLoaded", function () {

    const transferForm = document.getElementById(
        "international-transfer-form"
    );

    const previewSection = document.getElementById("transfer-preview");
    const previewDetails = document.getElementById("transfer-preview-details");
    const editButton = document.getElementById("edit-transfer");
    const confirmButton = document.getElementById("confirm-transfer");
    const toast = document.getElementById("transfer-toast");
    const yearElement = document.getElementById("transfer-year");

    if (!transferForm) return;

    if (yearElement) {
        yearElement.textContent = new Date().getFullYear();
    }

    let currentTransfer = null;

    const walletBalances = {
        USD: 12450,
        EUR: 4200,
        GBP: 3800,
        NGN: 2500000
    };

    function showTransferToast(message) {
        if (!toast) return;

        toast.textContent = message;
        toast.classList.add("show");

        setTimeout(function () {
            toast.classList.remove("show");
        }, 3500);
    }

    function escapeTransferHTML(value) {
        return String(value).replace(/[&<>"']/g, function (character) {
            const entities = {
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#039;"
            };

            return entities[character];
        });
    }

    function formatTransferAmount(amount, currency) {
        try {
            return new Intl.NumberFormat("en", {
                style: "currency",
                currency: currency
            }).format(amount);
        } catch (error) {
            return `${currency} ${amount.toFixed(2)}`;
        }
    }

    function getTransferFormData() {
        return {
            sourceCurrency: document.getElementById("source-wallet").value,
            amount: Number(document.getElementById("transfer-amount").value),
            destinationCurrency: document.getElementById("destination-currency").value,
            recipientName: document.getElementById("recipient-name").value.trim(),
            recipientEmail: document.getElementById("recipient-email").value.trim(),
            country: document.getElementById("recipient-country").value,
            bank: document.getElementById("recipient-bank").value.trim(),
            account: document.getElementById("recipient-account").value.trim(),
            swift: document.getElementById("recipient-swift").value.trim(),
            purpose: document.getElementById("transfer-purpose").value,
            reference: document.getElementById("transfer-reference").value.trim()
        };
    }

    function displayTransferPreview(data) {
        const previewItems = [
            ["Recipient", data.recipientName],
            ["Recipient email", data.recipientEmail],
            ["Destination country", data.country],
            ["Recipient bank", data.bank],
            ["Account number / IBAN", data.account],
            ["SWIFT / BIC", data.swift || "Not provided"],
            ["Sending wallet", data.sourceCurrency],
            ["Transfer amount", formatTransferAmount(data.amount, data.sourceCurrency)],
            ["Recipient currency", data.destinationCurrency],
            ["Transfer purpose", data.purpose],
            ["Reference", data.reference || "No reference added"]
        ];

        previewDetails.innerHTML = previewItems.map(function (item) {
            return `
                <div class="transfer-preview-item">
                    <span>${escapeTransferHTML(item[0])}</span>
                    <strong>${escapeTransferHTML(item[1])}</strong>
                </div>
            `;
        }).join("");

        previewSection.hidden = false;

        previewSection.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });
    }

    transferForm.addEventListener("submit", function (event) {
        event.preventDefault();

        if (!transferForm.reportValidity()) return;

        const data = getTransferFormData();

        if (!Number.isFinite(data.amount) || data.amount <= 0) {
            showTransferToast("Please enter a valid transfer amount.");
            return;
        }

        if (data.sourceCurrency === data.destinationCurrency) {
            showTransferToast(
                "Your sending and recipient currencies are the same. Please review your selection."
            );
            return;
        }

        if (data.amount > walletBalances[data.sourceCurrency]) {
            showTransferToast(
                "The amount is above the illustrative wallet balance."
            );
            return;
        }

        currentTransfer = data;

        displayTransferPreview(data);

        showTransferToast("Transfer details are ready for review.");
    });

    editButton?.addEventListener("click", function () {
        previewSection.hidden = true;

        transferForm.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });
    });

    confirmButton?.addEventListener("click", function () {

        if (!currentTransfer) {
            showTransferToast("Please review your transfer details first.");
            return;
        }

        const Reference =
            "GF-" + Date.now().toString().slice(-8);

        const completedAt = new Date().toLocaleString();

        previewDetails.insertAdjacentHTML(
            "beforeend",
            `
                <div class="transfer-preview-item">
                    <span>Reference</span>
                    <strong>${escapeTransferHTML(Reference)}</strong>
                </div>

                <div class="transfer-preview-item">
                    <span>Preview created</span>
                    <strong>${escapeTransferHTML(completedAt)}</strong>
                </div>
            `
        );

        confirmButton.disabled = true;
        confirmButton.textContent = "preview created";

        confirmButton.style.opacity = "0.65";
        confirmButton.style.cursor = "not-allowed";
    });

});


/* =========================================
   DESTINATION 6: WITHDRAWALS
========================================= */

document.addEventListener("DOMContentLoaded", function () {

    const form = document.getElementById("withdrawal-form");

    if (!form) return;

    const review = document.getElementById("withdrawal-review");
    const reviewDetails = document.getElementById("withdrawal-review-details");
    const editButton = document.getElementById("withdrawal-edit");
    const confirmButton = document.getElementById("withdrawal-confirm");
    const toast = document.getElementById("withdrawal-toast");

    const yearElement = document.getElementById("withdrawal-year");

    if (yearElement) {
        yearElement.textContent = new Date().getFullYear();
    }

    const Balances = {
        USD: 12450,
        EUR: 4200,
        GBP: 3800,
        NGN: 2500000
    };

    let currentRequest = null;

    function notify(message) {
        if (!toast) return;

        toast.textContent = message;
        toast.classList.add("show");

        setTimeout(function () {
            toast.classList.remove("show");
        }, 3500);
    }

    function safeText(value) {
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

    function getDetails() {
        return {
            currency: document.getElementById("withdraw-wallet").value,
            amount: Number(document.getElementById("withdraw-amount").value),
            method: document.getElementById("withdraw-method").value,
            country: document.getElementById("withdraw-country").value,
            accountName: document.getElementById("withdraw-account-name").value.trim(),
            bank: document.getElementById("withdraw-bank").value.trim(),
            account: document.getElementById("withdraw-account").value.trim()
        };
    }

    function showReview(data) {
        const details = [
            ["Wallet", data.currency],
            ["Amount", `${data.currency} ${data.amount.toLocaleString()}`],
            ["Withdrawal method", data.method],
            ["Destination country", data.country],
            ["Account holder", data.accountName],
            ["Bank / Provider", data.bank],
            ["Account / Wallet ID", data.account]
        ];

        reviewDetails.innerHTML = details.map(function (item) {
            return `
                <div class="withdrawal-review-item">
                    <span>${safeText(item[0])}</span>
                    <strong>${safeText(item[1])}</strong>
                </div>
            `;
        }).join("");

        review.hidden = false;

        review.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });
    }

    form.addEventListener("submit", function (event) {
        event.preventDefault();

        if (!form.reportValidity()) return;

        const data = getDetails();

        if (!Number.isFinite(data.amount) || data.amount <= 0) {
            notify("Enter a valid withdrawal amount.");
            return;
        }

        if (data.amount >Balances[data.currency]) {
            notify("Amount exceeds the illustrative wallet balance.");
            return;
        }

        currentRequest = data;

        showReview(data);

        notify("Withdrawal details ready for review.");
    });

    editButton?.addEventListener("click", function () {
        review.hidden = true;

        form.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });
    });

    confirmButton?.addEventListener("click", function () {

        if (!currentRequest) {
            notify("Please review your withdrawal details first.");
            return;
        }

        const reference = "GF-WD-" +
            Date.now().toString().slice(-8);

        reviewDetails.insertAdjacentHTML("beforeend", `
            <div class="withdrawal-review-item">
                <strong>${safeText(reference)}</strong>
            </div>

            <div class="withdrawal-review-item">
                <span>Status</span>
                <strong>Preview created — not processed</strong>
            </div>
        `);

        confirmButton.disabled = true;
        confirmButton.textContent = "Preview created";
        confirmButton.style.opacity = "0.65";
    });

});


/* =========================================
   DESTINATION 9: ADMIN DASHBOARD
========================================= */

document.addEventListener("DOMContentLoaded", function () {

    const adminDashboard = document.getElementById("admin-dashboard");

    if (!adminDashboard) return;

    // Current year
    const yearElement = document.getElementById("admin-current-year");

    if (yearElement) {
        yearElement.textContent = new Date().getFullYear();
    }

    // CUSTOMER SEARCH AND FILTER
    const customerSearch = document.getElementById("admin-customer-search");
    const customerStatus = document.getElementById("admin-customer-status");
    const customerRows = document.querySelectorAll("#admin-customer-list tr");
    const customerEmpty = document.getElementById("admin-customer-empty");

    function filterAdminCustomers() {
        if (!customerSearch || !customerStatus || !customerEmpty) return;

        const searchValue = customerSearch.value.trim().toLowerCase();
        const statusValue = customerStatus.value;

        let visibleCustomers = 0;

        customerRows.forEach(function (row) {
            const rowText = row.textContent.toLowerCase();
            const rowStatus = row.dataset.status;

            const matchesSearch = rowText.includes(searchValue);

            const matchesStatus =
                statusValue === "all" || rowStatus === statusValue;

            const shouldDisplay = matchesSearch && matchesStatus;

            row.hidden = !shouldDisplay;

            if (shouldDisplay) {
                visibleCustomers++;
            }
        });

        customerEmpty.hidden = visibleCustomers !== 0;
    }

    if (customerSearch && customerStatus) {
        customerSearch.addEventListener("input", filterAdminCustomers);
        customerStatus.addEventListener("change", filterAdminCustomers);
    }

    // CUSTOMER REVIEW DETAILS
    const customerDetail = document.getElementById("admin-customer-detail");
    const customerDetailText = document.getElementById("admin-customer-detail-text");
    const closeCustomerButton = document.getElementById("admin-close-customer");

    document.querySelectorAll("[data-customer]").forEach(function (button) {

        button.addEventListener("click", function () {

            if (!customerDetail || !customerDetailText) return;

            const name = button.dataset.customer;
            const email = button.dataset.email;
            const country = button.dataset.country;
            const status = button.dataset.status;

            customerDetailText.textContent =
                "Name: " + name +
                " | Email: " + email +
                " | Country: " + country +
                " | Status: " + status +
                ". This is a sample customer record.";

            customerDetail.hidden = false;

            customerDetail.scrollIntoView({
                behavior: "smooth",
                block: "nearest"
            });
        });

    });

    closeCustomerButton?.addEventListener("click", function () {
        if (customerDetail) customerDetail.hidden = true;
    });

    // SUPPORT REQUEST REVIEW
    const ticketDetail = document.getElementById("admin-ticket-detail");
    const ticketDetailText = document.getElementById("admin-ticket-detail-text");
    const closeTicketButton = document.getElementById("admin-close-ticket");

    document.querySelectorAll("[data-ticket]").forEach(function (button) {

        button.addEventListener("click", function () {

            if (!ticketDetail || !ticketDetailText) return;

            const ticketNumber = button.dataset.ticket;
            const subject = button.dataset.subject;
            const customer = button.dataset.customer;

            ticketDetailText.textContent =
                "Ticket: " + ticketNumber +
                " | Customer: " + customer +
                " | Subject: " + subject +
                ". This is a sample support request. No real support ticket is connected.";

            ticketDetail.hidden = false;

            ticketDetail.scrollIntoView({
                behavior: "smooth",
                block: "nearest"
            });
        });

    });

    closeTicketButton?.addEventListener("click", function () {
        if (ticketDetail) ticketDetail.hidden = true;
    });

    // PROPOSED BALANCE ADJUSTMENT REVIEW
    const adjustmentForm = document.getElementById("admin-adjustment-form");
    const adjustmentResult = document.getElementById("admin-adjustment-result");
    const adjustmentResultText = document.getElementById("admin-adjustment-result-text");

    if (adjustmentForm) {

        adjustmentForm.addEventListener("submit", function (event) {

            event.preventDefault();

            const customer = document.getElementById("adjustment-customer").value;
            const type = document.getElementById("adjustment-type").value;
            const currency = document.getElementById("adjustment-currency").value;
            const amount = Number(document.getElementById("adjustment-amount").value);
            const reason = document.getElementById("adjustment-reason").value.trim();

            if (
                !customer ||
                !type ||
                !currency ||
                !Number.isFinite(amount) ||
                amount <= 0 ||
                reason.length < 5
            ) {
                alert("Please complete all fields with valid information.");
                return;
            }

            const reference =
                "GF-REVIEW-" + Date.now().toString().slice(-8);

            const formattedAmount = amount.toLocaleString("en-US", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2
            });

            if (adjustmentResultText && adjustmentResult) {
                adjustmentResultText.textContent =
                    "Review reference: " + reference +
                    " | Customer: " + customer +
                    " | Request: " + type +
                    " | Amount: " + currency + " " + formattedAmount +
                    " | Reason: " + reason;

                adjustmentResult.hidden = false;

                adjustmentResult.scrollIntoView({
                    behavior: "smooth",
                    block: "nearest"
                });
            }

        });

    }

});

/* =========================================
   GLOBAL FINTECH - LIVE CUSTOMER DASHBOARD
========================================= */

document.addEventListener("DOMContentLoaded", async () => {

    const layout = document.querySelector(".dashboard-layout");
    if (!layout) return;

    const API_URL = "https://global-fintech-qfk6.onrender.com/api";
    const token = sessionStorage.getItem("authToken");

    if (!token) return;

    const headers = {
        Authorization: `Bearer ${token}`
    };

    const symbols = {
        USD: "$",
        GBP: "£",
        EUR: "€",
        NGN: "₦"
    };

    const formatMoney = (currency, amount) => {
        return new Intl.NumberFormat("en-US", {
            style: "currency",
            currency,
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        }).format(Number(amount));
    };

    const balanceElement = document.getElementById("total-balance");
    const walletCards = document.querySelectorAll(".wallet-card");
    const transactionList = document.getElementById("transaction-list");
    const emptyMessage = document.getElementById("empty-transactions");

    let transactions = [];

    try {

        // LOAD REAL CUSTOMER ACCOUNTS
        const accountResponse = await fetch(
            `${API_URL}/users/accounts`,
            { headers }
        );

        const accountData = await accountResponse.json();

        if (!accountResponse.ok || !accountData.success) {
            throw new Error(accountData.message || "Unable to load accounts.");
        }

        const accounts = accountData.accounts;

        // Update wallet balances
        accounts.forEach(account => {

            const card = [...walletCards].find(
                item => item.querySelector(".wallet-type")?.textContent.trim()
                    === account.currency
            );

            if (!card) return;

            const heading = card.querySelector("h3");
            const reference = card.querySelector(".wallet-account");

            if (heading) {
                heading.textContent = formatMoney(
                    account.currency,
                    account.balance
                );
            }

            if (reference) {
                reference.textContent =
                    `${account.status} · Ref: ${account.accountReference.slice(0, 10)}…`;
            }
        });

        // Display USD wallet balance only.
        // Different currencies must not be added together.
        const usdAccount = accounts.find(
            account => account.currency === "USD"
        );

       if (usdAccount && balanceElement) {
          const usdBalance = Number(usdAccount.balance);

          balanceElement.dataset.balance = usdBalance;
          balanceElement.textContent = formatMoney("USD", usdBalance);

          const caption = document.querySelector(".balance-caption");

          if (caption) {
              caption.textContent = "Your USD account balance";
          }
        }

        // LOAD REAL CUSTOMER TRANSACTIONS
        const transactionResponse = await fetch(
            `${API_URL}/transactions`,
            { headers }
        );

        const transactionData = await transactionResponse.json();

        if (!transactionResponse.ok || !transactionData.success) {
            throw new Error(
                transactionData.message || "Unable to load transactions."
            );
        }

        transactions = transactionData.transactions || [];

        // Remove the old hardcoded sample transactions
        transactionList.replaceChildren();

        if (transactions.length === 0) {
            emptyMessage.hidden = false;
            emptyMessage.textContent = "No transactions yet.";
        } else {

            transactions.forEach(transaction => {

                const currency = transaction.currency || "USD";
                const amount = Number(transaction.amount);

                const isIncome = transaction.type === "DEPOSIT";

                const description =
                    transaction.description ||
                    transaction.type.replaceAll("_", " ");

                const row = document.createElement("tr");

                row.dataset.type = isIncome ? "income" : "expense";

                const descriptionCell = document.createElement("td");
                const nameContainer = document.createElement("div");
                nameContainer.className = "transaction-name";

                const icon = document.createElement("span");
                icon.className = isIncome
                    ? "transaction-icon income-icon"
                    : "transaction-icon expense-icon";
                icon.textContent = isIncome ? "↓" : "↑";

                const details = document.createElement("span");

                const title = document.createElement("strong");
                title.textContent = description;

                const subtitle = document.createElement("small");
                subtitle.textContent =
                    transaction.recipient
                        ? `Recipient: ${transaction.recipient}`
                        : transaction.reference;

                details.append(title, subtitle);
                nameContainer.append(icon, details);
                descriptionCell.appendChild(nameContainer);

                const dateCell = document.createElement("td");
                dateCell.textContent = new Date(
                    transaction.createdAt
                ).toLocaleDateString("en-GB");

                const typeCell = document.createElement("td");
                typeCell.textContent =
                    transaction.type.replaceAll("_", " ");

                const amountCell = document.createElement("td");
                amountCell.className = isIncome
                    ? "amount-positive"
                    : "amount-negative";

                amountCell.textContent =
                    `${isIncome ? "+" : "-"}${formatMoney(currency, amount)}`;

                const statusCell = document.createElement("td");
                const statusBadge = document.createElement("span");

                statusBadge.className =
                    `status-badge ${transaction.status.toLowerCase()}`;

                statusBadge.textContent = transaction.status;

                statusCell.appendChild(statusBadge);

                row.append(
                    descriptionCell,
                    dateCell,
                    typeCell,
                    amountCell,
                    statusCell
                );

                transactionList.appendChild(row);
            });

            emptyMessage.hidden = true;
        }

        // Search and filter the newly loaded transactions
        const search = document.getElementById("transaction-search");
        const filter = document.getElementById("transaction-filter");

        const applyFilters = () => {

            const term = search.value.trim().toLowerCase();
            const selectedType = filter.value;

            let visible = 0;

            transactionList.querySelectorAll("tr").forEach(row => {

                const matchesSearch =
                    row.textContent.toLowerCase().includes(term);

                const matchesType =
                    selectedType === "all" ||
                    row.dataset.type === selectedType;

                row.hidden = !(matchesSearch && matchesType);

                if (!row.hidden) visible++;
            });

            emptyMessage.hidden = visible !== 0;
        };

        search?.addEventListener("input", applyFilters);
        filter?.addEventListener("change", applyFilters);

        console.log("Live customer dashboard connected successfully.");

    } catch (error) {

        console.error("Dashboard API error:", error);

        const caption = document.querySelector(".balance-caption");

        if (caption) {
            caption.textContent =
                "Unable to refresh account data. Please try again.";
        }
    }

});