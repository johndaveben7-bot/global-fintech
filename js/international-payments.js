document.addEventListener("DOMContentLoaded", async () => {

    const API_URL = "https://global-fintech-qfk6.onrender.com/api";
    const token = sessionStorage.getItem("authToken");

    const form = document.getElementById("international-payment-form");
    const accountSelect = document.getElementById("payment-account");
    const balanceInput = document.getElementById("payment-balance");
    const amountInput = document.getElementById("payment-amount");
    const recipientInput = document.getElementById("payment-recipient");
    const countrySelect = document.getElementById("payment-country");

    const review = document.getElementById("payment-review");
    const reviewDetails = document.getElementById("payment-review-details");
    const confirmButton = document.getElementById("payment-confirm");

    let accounts = [];
    let pendingPayment = null;

    document.getElementById("payment-year").textContent =
        new Date().getFullYear();

    if (!token) {
        window.location.href = "login.html";
        return;
    }

    function showToast(message, type = "success") {
        const toast = document.getElementById("payment-toast");

        toast.textContent = message;
        toast.dataset.type = type;
        toast.classList.add("active");

        setTimeout(() => {
            toast.classList.remove("active");
        }, 4000);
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
        return accounts.find(
            account => account.id === accountSelect.value
        );
    }

    function updateBalance() {
        const account = getSelectedAccount();

        if (!account) {
            balanceInput.value = "—";
            return;
        }

        balanceInput.value = formatMoney(
            account.currency,
            account.balance
        );

        amountInput.max = Number(account.balance);
    }

    async function loadAccounts() {
        const response = await fetch(`${API_URL}/users/accounts`, {
            headers: {
                Authorization: `Bearer ${token}`
            }
        });

        const data = await response.json();

        if (response.status === 401) {
            sessionStorage.removeItem("authToken");
            sessionStorage.removeItem("currentUser");
            window.location.href = "login.html";
            return;
        }

        if (!response.ok || !data.success) {
            throw new Error(data.message || "Unable to load accounts.");
        }

        accounts = data.accounts || [];
        accountSelect.replaceChildren();

        const placeholder = createElement(
            "option",
            "",
            "Choose an account"
        );

        placeholder.value = "";
        accountSelect.appendChild(placeholder);

        accounts.forEach(account => {
            const option = createElement(
                "option",
                "",
                `${account.currency} Account — ${formatMoney(
                    account.currency,
                    account.balance
                )}`
            );

            option.value = account.id;

            if (account.status !== "ACTIVE") {
                option.disabled = true;
                option.textContent += " (Unavailable)";
            }

            accountSelect.appendChild(option);
        });

        updateBalance();
    }

    function showReview(payment) {
        reviewDetails.replaceChildren();

        const details = [
            ["Source currency", payment.currency],
            ["Recipient", payment.recipient],
            ["Destination country", payment.recipientCountry],
            ["Payment amount", formatMoney(
                payment.currency,
                payment.amount
            )]
        ];

        details.forEach(([label, value]) => {
            const item = createElement("div", "wallet-detail-item");

            item.append(
                createElement("strong", "", label),
                createElement("p", "", value)
            );

            reviewDetails.appendChild(item);
        });

        review.hidden = false;

        review.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });
    }

    form.addEventListener("submit", event => {
        event.preventDefault();

        const account = getSelectedAccount();
        const rawAmount = amountInput.value.trim();
        const amount = Number(rawAmount);
        const recipient = recipientInput.value.trim();
        const recipientCountry = countrySelect.value;

        if (!account) {
            showToast("Please select an account.", "error");
            return;
        }

        if (account.status !== "ACTIVE") {
            showToast("This account is not active.", "error");
            return;
        }

        if (
            !/^\d+(\.\d{1,2})?$/.test(rawAmount) ||
            !Number.isFinite(amount) ||
            amount <= 0
        ) {
            showToast("Enter a valid payment amount.", "error");
            return;
        }

        if (!recipient) {
            showToast("Enter the recipient's name.", "error");
            return;
        }

        if (!recipientCountry) {
            showToast("Select the destination country.", "error");
            return;
        }

        pendingPayment = {
            accountId: account.id,
            currency: account.currency,
            amount: rawAmount,
            recipient,
            recipientCountry
        };

        showReview(pendingPayment);
    });

    document.getElementById("payment-edit")
        .addEventListener("click", () => {
            pendingPayment = null;
            review.hidden = true;

            form.scrollIntoView({
                behavior: "smooth",
                block: "start"
            });
        });

    confirmButton.addEventListener("click", async () => {
        if (!pendingPayment) {
            showToast("Review your payment details first.", "error");
            return;
        }

        confirmButton.disabled = true;
        confirmButton.textContent = "Submitting...";

        try {
            const response = await fetch(
                `${API_URL}/transactions/international`,
                {
                    method: "POST",

                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`
                    },

                    body: JSON.stringify({
                        accountId: pendingPayment.accountId,
                        amount: String(pendingPayment.amount),
                        recipient: pendingPayment.recipient,
                        recipientCountry: pendingPayment.recipientCountry
                    })
                }
            );

            const data = await response.json();

            if (response.status === 401) {
                sessionStorage.removeItem("authToken");
                sessionStorage.removeItem("currentUser");
                window.location.href = "login.html";
                return;
            }

            if (!response.ok || !data.success) {
                throw new Error(
                    data.message || "Unable to submit payment request."
                );
            }

            showToast(
                data.message || "International payment request created.",
                "success"
            );

            document.getElementById("payment-year").textContent =
                new Date().getFullYear();

            pendingPayment = null;
            form.reset();
            review.hidden = true;

            await loadAccounts();

            console.log("International payment request created:", data);

        } catch (error) {
            console.error("International payment error:", error);
            showToast(error.message, "error");

        } finally {
            confirmButton.disabled = false;
            confirmButton.textContent = "Submit Payment Request";
        }
    });

    accountSelect.addEventListener("change", updateBalance);

    document.getElementById("sign-out")
        .addEventListener("click", () => {
            sessionStorage.removeItem("authToken");
            sessionStorage.removeItem("currentUser");
        });

    try {
        await loadAccounts();

        console.log(
            "International payments page connected to backend successfully."
        );

    } catch (error) {
        console.error("Account loading error:", error);
        showToast(error.message, "error");

        accountSelect.replaceChildren(
            createElement("option", "", "Unable to load accounts")
        );
    }

});