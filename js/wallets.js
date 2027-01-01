"use strict";

document.addEventListener("DOMContentLoaded", async () => {
    const API_URL = "https://global-fintech-qfk6.onrender.com/api";
    const token = sessionStorage.getItem("authToken");

    const get = id => document.getElementById(id);

    const grid = get("wallet-management-grid");
    const search = get("wallet-search");
    const filter = get("wallet-filter");
    const emptyState = get("wallet-empty-state");

    const fundingModal = get("funding-request-modal");
    const fundingForm = get("funding-request-form");
    const fundingAccount = get("funding-account");
    const fundingAmount = get("funding-amount");
    const fundingMessage = get("funding-request-message");
    const fundingSubmit = get("submit-funding-request");

    const detailsModal = get("wallet-details-modal");

    const currencyNames = {
        USD: "US Dollar",
        EUR: "Euro",
        GBP: "British Pound",
        NGN: "Nigerian Naira"
    };

    let accounts = [];
    let balancesVisible = true;

    if (get("footer-year")) {
        get("footer-year").textContent = new Date().getFullYear();
    }

    if (!token) {
        window.location.href = "login.html";
        return;
    }

    if (!grid || !fundingModal || !fundingForm || !fundingAccount) {
        console.error("Wallet page is missing required HTML elements.");
        return;
    }

    function formatMoney(currency, amount) {
        return new Intl.NumberFormat("en-US", {
            style: "currency",
            currency,
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        }).format(Number(amount));
    }

    function createElement(tag, className, text) {
        const element = document.createElement(tag);

        if (className) element.className = className;
        if (text !== undefined) element.textContent = text;

        return element;
    }

    function openModal(modal) {
        if (!modal) return;

        modal.classList.add("active");
        modal.style.display = "flex";
        modal.setAttribute("aria-hidden", "false");
    }

    function closeModal(modal) {
        if (!modal) return;

        modal.classList.remove("active");
        modal.style.display = "none";
        modal.setAttribute("aria-hidden", "true");
    }

    function renderAccounts() {
        grid.replaceChildren();

        const term = search.value.trim().toLowerCase();
        const selectedCurrency = filter.value;

        const filtered = accounts.filter(account => {
            const searchable = [
                account.currency,
                currencyNames[account.currency],
                account.accountReference,
                account.status
            ].join(" ").toLowerCase();

            return searchable.includes(term) &&
                (selectedCurrency === "all" ||
                    account.currency === selectedCurrency);
        });

        filtered.forEach(account => {
            const currency = account.currency;
            const card = createElement("article", "managed-wallet");
            const top = createElement("div", "managed-wallet-top");

            const symbols = {
                USD: "$",
                EUR: "€",
                GBP: "£",
                NGN: "₦"
            };

            const icon = createElement(
                "span",
                `currency-icon ${currency.toLowerCase()}`,
                symbols[currency] || currency
            );

            top.append(icon, createElement("span", "wallet-code", currency));

            const name = createElement(
                "h3",
                "",
                currencyNames[currency] || currency
            );

            const description = createElement(
                "p",
                "",
                `${currency} currency account`
            );

            const balance = createElement(
                "strong",
                "managed-balance",
                balancesVisible
                    ? formatMoney(currency, account.balance)
                    : "••••••••"
            );

            const footer = createElement("div", "managed-wallet-footer");

            const reference = createElement(
                "span",
                "",
                account.accountReference
            );

            const detailsButton = createElement("button", "", "Details →");
            detailsButton.type = "button";

            detailsButton.addEventListener("click", () => {
                showAccountDetails(account);
            });

            footer.append(reference, detailsButton);
            card.append(top, name, description, balance, footer);
            grid.appendChild(card);
        });

        emptyState.hidden = filtered.length !== 0;
    }

    function showAccountDetails(account) {
        const content = get("wallet-details-content");

        content.replaceChildren();

        const details = [
            ["Currency", account.currency],
            ["Account name", currencyNames[account.currency] || account.currency],
            ["Account reference", account.accountReference],
            ["Account status", account.status],
            ["Available balance", formatMoney(account.currency, account.balance)]
        ];

        details.forEach(([label, value]) => {
            const item = createElement("div", "wallet-detail-item");

            item.append(
                createElement("strong", "", label),
                createElement("p", "", value)
            );

            content.appendChild(item);
        });

        openModal(detailsModal);
    }

    function populateFundingAccounts() {
        fundingAccount.replaceChildren();

        const placeholder = createElement(
            "option",
            "",
            "Select an account"
        );

        placeholder.value = "";
        fundingAccount.appendChild(placeholder);

        accounts
            .filter(account => account.status === "ACTIVE")
            .forEach(account => {
                const option = createElement(
                    "option",
                    "",
                    `${account.currency} — ${account.accountReference}`
                );

                option.value = account.id;
                fundingAccount.appendChild(option);
            });
    }

    function openFundingModal() {
        fundingMessage.textContent = "";
        fundingMessage.style.color = "";

        populateFundingAccounts();
        openModal(fundingModal);
    }

    // Funding modal controls
    get("open-funding-request").addEventListener(
        "click",
        openFundingModal
    );

    get("close-funding-request").addEventListener("click", () => {
        closeModal(fundingModal);
    });

    get("close-wallet-details").addEventListener("click", () => {
        closeModal(detailsModal);
    });

    fundingModal.addEventListener("click", event => {
        if (event.target === fundingModal) {
            closeModal(fundingModal);
        }
    });

    detailsModal.addEventListener("click", event => {
        if (event.target === detailsModal) {
            closeModal(detailsModal);
        }
    });

    document.addEventListener("keydown", event => {
        if (event.key === "Escape") {
            closeModal(fundingModal);
            closeModal(detailsModal);
        }
    });

    // Balance visibility
    get("wallet-visibility").addEventListener("click", () => {
        balancesVisible = !balancesVisible;

        get("wallet-visibility").textContent =
            balancesVisible ? "Hide balances" : "Show balances";

        renderAccounts();
    });

    search.addEventListener("input", renderAccounts);
    filter.addEventListener("change", renderAccounts);

    // Sign out
    get("sign-out").addEventListener("click", () => {
        sessionStorage.removeItem("authToken");
        sessionStorage.removeItem("currentUser");
    });

    // Submit funding request
    fundingForm.addEventListener("submit", async event => {
        event.preventDefault();

        const accountId = fundingAccount.value;
        const amount = fundingAmount.value.trim();

        if (!accountId || !amount ||
            !/^\d{1,16}(\.\d{1,2})?$/.test(amount) ||
            Number(amount) <= 0) {

            fundingMessage.textContent =
                "Enter a valid account and amount.";
            fundingMessage.style.color = "#b42318";
            return;
        }

        const selectedAccount = accounts.find(account =>
            account.id === accountId &&
            account.status === "ACTIVE"
        );

        if (!selectedAccount) {
            fundingMessage.textContent =
                "Please select an active account.";
            fundingMessage.style.color = "#b42318";
            return;
        }

        fundingSubmit.disabled = true;
        fundingSubmit.textContent = "Submitting...";

        try {
            const response = await fetch(
                `${API_URL}/transactions/funding`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`
                    },
                    body: JSON.stringify({
                        accountId,
                        amount
                    })
                }
            );

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(
                    data.message || "Unable to submit funding request."
                );
            }

            fundingMessage.textContent =
                "Funding request submitted successfully. It is pending review; your balance has not changed.";

            fundingMessage.style.color = "#18794e";
            fundingForm.reset();

        } catch (error) {
            console.error("Funding request error:", error);

            fundingMessage.textContent = error.message;
            fundingMessage.style.color = "#b42318";

        } finally {
            fundingSubmit.disabled = false;
            fundingSubmit.textContent = "Submit funding request";
        }
    });

    // Load accounts
    try {
        const response = await fetch(`${API_URL}/users/accounts`, {
            headers: {
                Authorization: `Bearer ${token}`
            }
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || "Unable to load accounts.");
        }

        accounts = data.accounts || [];

        get("wallet-count").textContent = accounts.length;

        get("currency-count").textContent =
            new Set(accounts.map(account => account.currency)).size;

        const activeCount = accounts.filter(
            account => account.status === "ACTIVE"
        ).length;

        get("account-status").textContent =
            activeCount === accounts.length && accounts.length > 0
                ? "Active"
                : "Review";

        const primaryAccount = accounts.find(
            account => account.currency === "USD"
        );

        if (primaryAccount) {
            get("primary-wallet-balance").textContent =
                formatMoney("USD", primaryAccount.balance);

            get("primary-wallet-reference").textContent =
                `Account reference: ${primaryAccount.accountReference}`;
        } else {
            get("primary-wallet-balance").textContent = "Unavailable";
        }

        populateFundingAccounts();
        renderAccounts();

        console.log("Wallet page initialized successfully.");

    } catch (error) {
        console.error("Wallet loading error:", error);

        grid.replaceChildren(createElement("p", "", error.message));

        get("wallet-count").textContent = "—";
        get("currency-count").textContent = "—";
        get("account-status").textContent = "Unavailable";
        get("primary-wallet-balance").textContent = "Unable to load";
    }
});