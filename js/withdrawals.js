document.addEventListener("DOMContentLoaded", () => {
    const API_URL = "https://global-fintech-qfk6.onrender.com/api";

    const token = sessionStorage.getItem("authToken");

    const form = document.getElementById("withdrawal-form");
    const walletSelect = document.getElementById("withdraw-wallet");
    const amountInput = document.getElementById("withdraw-amount");

    const reviewSection = document.getElementById("withdrawal-review");
    const reviewDetails = document.getElementById("withdrawal-review-details");

    const editButton = document.getElementById("withdrawal-edit");
    const confirmButton = document.getElementById("withdrawal-confirm");

    const toast = document.getElementById("withdrawal-toast");

    let accounts = [];
    let pendingWithdrawal = null;

    function showMessage(message, type = "info") {
        toast.textContent = message;
        toast.className = `withdrawal-message ${type}`;
    }

    function formatMoney(amount, currency) {
        const value = Number(amount || 0);

        try {
            return new Intl.NumberFormat("en-US", {
                style: "currency",
                currency: currency || "USD"
            }).format(value);
        } catch {
            return `${currency || ""} ${value.toFixed(2)}`;
        }
    }

    function getAccountId(account) {
        return account.id || account.accountId;
    }

    function getAccountCurrency(account) {
        return account.currency || account.currencyCode || "USD";
    }

    function getAccountBalance(account) {
        return account.balance ?? account.availableBalance ?? 0;
    }

    async function loadAccounts() {
        if (!token) {
            showMessage("Please sign in to continue.", "error");
            walletSelect.innerHTML =
                '<option value="">Sign in required</option>';
            return;
        }

        walletSelect.innerHTML =
            '<option value="">Loading accounts...</option>';

        try {
            const response = await fetch(`${API_URL}/users/accounts`, {
                method: "GET",
                headers: {
                    Authorization: `Bearer ${token}`,
                    "Content-Type": "application/json"
                }
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message || "Unable to load accounts.");
            }

            accounts = Array.isArray(result)
                ? result
                : result.accounts ||
                  result.data?.accounts ||
                  result.data ||
                  [];

            if (!Array.isArray(accounts) || accounts.length === 0) {
                walletSelect.innerHTML =
                    '<option value="">No accounts available</option>';
                showMessage("No accounts were found.", "error");
                return;
            }

            walletSelect.innerHTML =
                '<option value="">Choose an account</option>';

            accounts.forEach(account => {
                const id = getAccountId(account);

                if (!id) return;

                const currency = getAccountCurrency(account);
                const balance = getAccountBalance(account);

                const option = document.createElement("option");
                option.value = id;
                option.textContent =
                    `${currency} Account — ${formatMoney(balance, currency)}`;

                walletSelect.appendChild(option);
            });

            showMessage("Your accounts are ready.", "success");

        } catch (error) {
            console.error("Account loading error:", error);
            walletSelect.innerHTML =
                '<option value="">Unable to load accounts</option>';
            showMessage(error.message, "error");
        }
    }

    form.addEventListener("submit", event => {
        event.preventDefault();

        const accountId = walletSelect.value;
        const amount = amountInput.value.trim();

        if (!accountId) {
            showMessage("Please select an account.", "error");
            return;
        }

        if (!/^\d{1,16}(\.\d{1,2})?$/.test(amount) ||
            Number(amount) <= 0) {
            showMessage("Enter a valid withdrawal amount.", "error");
            return;
        }

        const account = accounts.find(
            item => String(getAccountId(item)) === String(accountId)
        );

        if (!account) {
            showMessage("Selected account could not be found.", "error");
            return;
        }

        if (Number(amount) > Number(getAccountBalance(account))) {
            showMessage("Insufficient account balance.", "error");
            return;
        }

        pendingWithdrawal = {
            accountId,
            amount
        };

        const currency = getAccountCurrency(account);

        reviewDetails.innerHTML = `
            <p><strong>Account:</strong> ${currency}</p>
            <p><strong>Available balance:</strong>
                ${formatMoney(getAccountBalance(account), currency)}</p>
            <p><strong>Withdrawal amount:</strong>
                ${formatMoney(amount, currency)}</p>
            <p><strong>Remaining balance:</strong>
                ${formatMoney(
                    Number(getAccountBalance(account)) - Number(amount),
                    currency
                )}</p>
        `;

        reviewSection.hidden = false;
        form.hidden = true;
        showMessage("Please review your withdrawal details.");
    });

    editButton.addEventListener("click", () => {
        pendingWithdrawal = null;
        reviewSection.hidden = true;
        form.hidden = false;
        showMessage("You can edit your withdrawal.");
    });

    confirmButton.addEventListener("click", async () => {
        if (!pendingWithdrawal || confirmButton.disabled) return;

        confirmButton.disabled = true;
        confirmButton.textContent = "Processing...";

        try {
            const response = await fetch(
                `${API_URL}/transactions/withdrawal`,
                {
                    method: "POST",
                    headers: {
                        Authorization: `Bearer ${token}`,
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify(pendingWithdrawal)
                }
            );

            const result = await response.json();

            if (!response.ok) {
                throw new Error(
                    result.message || "Withdrawal could not be completed."
                );
            }

            showMessage(
                result.message || "Simulated withdrawal completed successfully.",
                "success"
            );

            pendingWithdrawal = null;
            reviewSection.hidden = true;
            form.hidden = false;
            form.reset();

            await loadAccounts();

        } catch (error) {
            console.error("Withdrawal error:", error);
            showMessage(error.message, "error");

        } finally {
            confirmButton.disabled = false;
            confirmButton.textContent = "Confirm Withdrawal";
        }
    });

    const signOut = document.getElementById("sign-out");

    if (signOut) {
        signOut.addEventListener("click", () => {
            localStorage.removeItem("authToken");
            localStorage.removeItem("currentUser");
        });
    }

    loadAccounts();
});