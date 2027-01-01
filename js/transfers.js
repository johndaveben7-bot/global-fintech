document.addEventListener("DOMContentLoaded", async () => {
    const API_URL = "https://global-fintech-qfk6.onrender.com/api";
    const token = sessionStorage.getItem("authToken");

    const form = document.getElementById("internal-transfer-form");
    const sourceSelect = document.getElementById("source-account");
    const balanceInput = document.getElementById("available-balance");
    const amountInput = document.getElementById("transfer-amount");
    const recipientInput = document.getElementById("recipient-reference");
    const preview = document.getElementById("transfer-preview");
    const previewDetails = document.getElementById("transfer-preview-details");
    const confirmButton = document.getElementById("confirm-transfer");
    const toast = document.getElementById("transfer-toast");

    if (!token) {
        window.location.href = "login.html";
        return;
    }

    if (
        !form || !sourceSelect || !balanceInput || !amountInput ||
        !recipientInput || !preview || !previewDetails ||
        !confirmButton || !toast
    ) {
        console.error("Transfer page is missing required HTML elements.");
        return;
    }

    let accounts = [];
    let pendingTransfer = null;

    document.getElementById("transfer-year").textContent =
        new Date().getFullYear();

    function showToast(message, type = "success") {
        toast.textContent = message;
        toast.dataset.type = type;
        toast.classList.add("active");

        setTimeout(() => toast.classList.remove("active"), 4000);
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

    function getSelectedAccount() {
        return accounts.find(account => account.id === sourceSelect.value);
    }

    function updateSelectedBalance() {
        const account = getSelectedAccount();

        if (!account) {
            balanceInput.value = "—";
            amountInput.removeAttribute("max");
            return;
        }

        balanceInput.value = formatMoney(account.currency, account.balance);
        amountInput.max = Number(account.balance);
    }

    async function loadAccounts() {
        const response = await fetch(`${API_URL}/users/accounts`, {
            headers: { Authorization: `Bearer ${token}` }
        });

        const data = await response.json();

        if (response.status === 401) {
            sessionStorage.removeItem("authToken");
            sessionStorage.removeItem("currentUser");
            window.location.href = "login.html";
            throw new Error("Session expired. Please sign in again.");
        }

        if (!response.ok || !data.success) {
            throw new Error(data.message || "Unable to load accounts.");
        }

        accounts = data.accounts || [];
        sourceSelect.replaceChildren();

        const placeholder = createElement(
            "option", "", "Choose a source account"
        );
        placeholder.value = "";
        sourceSelect.appendChild(placeholder);

        accounts.forEach(account => {
            const option = createElement(
                "option",
                "",
                `${account.currency} Account — ${formatMoney(
                    account.currency, account.balance
                )}`
            );

            option.value = account.id;
            option.disabled = account.status !== "ACTIVE";

            if (option.disabled) {
                option.textContent += " (Unavailable)";
            }

            sourceSelect.appendChild(option);
        });

        document.getElementById("account-count").textContent =
            accounts.length;

        document.getElementById("currency-count").textContent =
            new Set(accounts.map(account => account.currency)).size;

        const activeCount = accounts.filter(
            account => account.status === "ACTIVE"
        ).length;

        document.getElementById("transfer-status").textContent =
            activeCount > 0 ? "Ready" : "Unavailable";

        document.getElementById("transfer-status-note").textContent =
            `${activeCount} active account(s) available`;

        updateSelectedBalance();
    }

    function showTransferPreview(transfer) {
        previewDetails.replaceChildren();

        const details = [
            ["Source currency", transfer.currency],
            ["Source account", transfer.accountReference],
            ["Recipient reference", transfer.recipientReference],
            ["Transfer amount", formatMoney(
                transfer.currency, transfer.amount
            )]
        ];

        details.forEach(([label, value]) => {
            const item = createElement("div", "wallet-detail-item");
            item.append(
                createElement("strong", "", label),
                createElement("p", "", value)
            );
            previewDetails.appendChild(item);
        });

        preview.hidden = false;
        preview.scrollIntoView({ behavior: "smooth", block: "start" });
    }

    form.addEventListener("submit", event => {
        event.preventDefault();

        const account = getSelectedAccount();
        const rawAmount = amountInput.value.trim();
        const amount = Number(rawAmount);
        const recipientReference = recipientInput.value.trim();

        if (!account || account.status !== "ACTIVE") {
            showToast("Please select an active source account.", "error");
            return;
        }

        if (
            !/^\d+(\.\d{1,2})?$/.test(rawAmount) ||
            !Number.isFinite(amount) ||
            amount <= 0
        ) {
            showToast("Enter a valid transfer amount.", "error");
            return;
        }

        if (amount > Number(account.balance)) {
            showToast("Insufficient account balance.", "error");
            return;
        }

        if (!recipientReference) {
            showToast("Enter the recipient account reference.", "error");
            return;
        }

        if (
            recipientReference.toLowerCase() ===
            account.accountReference.toLowerCase()
        ) {
            showToast("You cannot transfer to the same account.", "error");
            return;
        }

        pendingTransfer = {
            sourceAccountId: account.id,
            accountReference: account.accountReference,
            recipientAccountReference: recipientReference,
            currency: account.currency,
            amount: rawAmount
        };

        showTransferPreview({
            accountReference: pendingTransfer.accountReference,
            recipientReference: pendingTransfer.recipientAccountReference,
            currency: pendingTransfer.currency,
            amount: pendingTransfer.amount
        });
    });

    document.getElementById("edit-transfer").addEventListener("click", () => {
        pendingTransfer = null;
        preview.hidden = true;
        form.scrollIntoView({ behavior: "smooth", block: "start" });
    });

    confirmButton.addEventListener("click", async () => {
        if (!pendingTransfer || confirmButton.disabled) {
            showToast("Please review your transfer details first.", "error");
            return;
        }

        confirmButton.disabled = true;
        confirmButton.textContent = "Processing...";

        try {
            const response = await fetch(`${API_URL}/transactions/internal`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({
                    sourceAccountId: pendingTransfer.sourceAccountId,
                    recipientAccountReference:
                        pendingTransfer.recipientAccountReference,
                    amount: String(pendingTransfer.amount)
                })
            });

            const data = await response.json();

            if (response.status === 401) {
                sessionStorage.removeItem("authToken");
                sessionStorage.removeItem("currentUser");
                window.location.href = "login.html";
                return;
            }

            if (!response.ok || !data.success) {
                throw new Error(
                    data.message || "Transfer could not be processed."
                );
            }

            showToast(
                data.message || "Transfer completed successfully."
            );

            pendingTransfer = null;
            form.reset();
            preview.hidden = true;

            await loadAccounts();

            document.getElementById("transfer-status").textContent =
                "Completed";

            document.getElementById("transfer-status-note").textContent =
                "Account balances refreshed";

        } catch (error) {
            console.error("Transfer error:", error);
            showToast(error.message, "error");
        } finally {
            confirmButton.disabled = false;
            confirmButton.textContent = "Confirm Transfer";
        }
    });

    sourceSelect.addEventListener("change", updateSelectedBalance);

    document.getElementById("sign-out").addEventListener("click", () => {
        sessionStorage.removeItem("authToken");
        sessionStorage.removeItem("currentUser");
    });

    try {
        await loadAccounts();
        console.log("Transfer page connected to backend.");
    } catch (error) {
        console.error("Account loading error:", error);
        showToast(error.message, "error");
        document.getElementById("transfer-status").textContent =
            "Unavailable";
    }
});