console.log("TRANSACTIONS JS LOADED");
document.addEventListener("DOMContentLoaded", async () => {
    const API_URL = "https://global-fintech-qfk6.onrender.com/api";
    const token = sessionStorage.getItem("authToken");

    const tbody = document.getElementById("transactions-table-body");
    const totalElement = document.getElementById("transaction-total");
    const completedElement = document.getElementById("transaction-completed");
    const pendingElement = document.getElementById("transaction-pending");
    const searchInput = document.getElementById("transaction-search");
    const typeFilter = document.getElementById("transaction-type-filter");
    const statusFilter = document.getElementById("transaction-status-filter");
    const emptyMessage = document.getElementById("transaction-empty");
    const resultsCount = document.getElementById("transaction-results-count");
    const detailsPanel = document.getElementById("transaction-details");
    const detailsContent = document.getElementById("transaction-details-content");
    const closeButton = document.getElementById("transaction-close");
    const resetButton = document.getElementById("transaction-reset");

    document.getElementById("transactions-year").textContent =
        new Date().getFullYear();

    if (!token) {
        window.location.href = "login.html";
        return;
    }

    let transactions = [];

    const typeNames = {
        DEPOSIT: "Deposit",
        WITHDRAWAL: "Withdrawal",
        TRANSFER: "Transfer",
        INTERNATIONAL_PAYMENT: "International Payment"
    };

    function getCurrency(transaction) {
        return transaction.currency ||
            transaction.account?.currency ||
            "USD";
    }

    function formatAmount(currency, amount) {
        try {
            return new Intl.NumberFormat("en-US", {
                style: "currency",
                currency,
                minimumFractionDigits: 2
            }).format(Number(amount));
        } catch {
            return `${currency} ${Number(amount).toFixed(2)}`;
        }
    }

    function getFilterType(type) {
        if (type === "INTERNATIONAL_PAYMENT") return "payment";
        return type.toLowerCase();
    }

    function formatDate(date) {
        return new Date(date).toLocaleDateString("en-GB", {
            day: "2-digit",
            month: "short",
            year: "numeric"
        });
    }

    function createCell(text) {
        const cell = document.createElement("td");
        cell.textContent = text;
        return cell;
    }

    function showDetails(transaction) {
        detailsContent.replaceChildren();

        const fields = [
            ["Transaction", transaction.description || typeNames[transaction.type]],
            ["Reference", transaction.reference || "Not available"],
            ["Type", typeNames[transaction.type] || transaction.type],
            ["Amount", formatAmount(getCurrency(transaction), transaction.amount)],
            ["Status", transaction.status],
            ["Date", formatDate(transaction.createdAt)],
            ["Recipient", transaction.recipient || "Not specified"]
        ];

        fields.forEach(([label, value]) => {
            const item = document.createElement("div");
            const heading = document.createElement("strong");
            const content = document.createElement("p");

            heading.textContent = label;
            content.textContent = value;

            item.append(heading, content);
            detailsContent.appendChild(item);
        });

        detailsPanel.hidden = false;
        detailsPanel.scrollIntoView({ behavior: "smooth" });
    }

    function renderTransactions() {
        tbody.replaceChildren();

        const searchTerm = searchInput.value.trim().toLowerCase();
        const selectedType = typeFilter.value;
        const selectedStatus = statusFilter.value;

        const filtered = transactions.filter(transaction => {
            const searchable = [
                transaction.description,
                transaction.reference,
                transaction.recipient,
                transaction.type,
                transaction.status
            ].join(" ").toLowerCase();

            const matchesSearch = searchable.includes(searchTerm);

            const matchesType =
                selectedType === "all" ||
                getFilterType(transaction.type) === selectedType;

            const matchesStatus =
                selectedStatus === "all" ||
                transaction.status.toLowerCase() === selectedStatus;

            return matchesSearch && matchesType && matchesStatus;
        });

        filtered.forEach(transaction => {
            const row = document.createElement("tr");
            const type = typeNames[transaction.type] || transaction.type;
            const status = transaction.status.toLowerCase();
            const currency = getCurrency(transaction);
            const amount = Number(transaction.amount);

            const nameCell = document.createElement("td");
            const name = document.createElement("strong");
            const subtitle = document.createElement("small");

            name.textContent = transaction.description || type;
            subtitle.textContent = type;

            nameCell.append(name, subtitle);

            const referenceCell = createCell(transaction.reference || "—");
            const dateCell = createCell(formatDate(transaction.createdAt));

            const amountCell = createCell(
                formatAmount(currency, amount)
            );

            amountCell.className =
                transaction.type === "DEPOSIT"
                    ? "amount-positive"
                    : "amount-negative";

            const statusCell = document.createElement("td");
            const badge = document.createElement("span");

            badge.className = `transaction-status ${status}`;
            badge.textContent = transaction.status;

            statusCell.appendChild(badge);

            const detailsCell = document.createElement("td");
            const viewButton = document.createElement("button");

            viewButton.type = "button";
            viewButton.className = "transaction-view-btn";
            viewButton.textContent = "View";
            viewButton.addEventListener("click", () => {
                showDetails(transaction);
            });

            detailsCell.appendChild(viewButton);

            row.append(
                nameCell,
                referenceCell,
                dateCell,
                amountCell,
                statusCell,
                detailsCell
            );

            tbody.appendChild(row);
        });

        emptyMessage.hidden = filtered.length !== 0;

        resultsCount.textContent =
            `Showing ${filtered.length} of ${transactions.length} transactions`;
    }

    try {
        const response = await fetch(`${API_URL}/transactions`, {
            headers: {
                Authorization: `Bearer ${token}`
            }
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || "Unable to load transactions.");
        }

        transactions = data.transactions || [];

        totalElement.textContent = transactions.length;

        completedElement.textContent = transactions.filter(
            item => item.status === "COMPLETED"
        ).length;

        pendingElement.textContent = transactions.filter(
            item => item.status === "PENDING"
        ).length;

        renderTransactions();

    } catch (error) {
        console.error("Transaction loading error:", error);

        tbody.replaceChildren();

        const row = document.createElement("tr");
        const cell = createCell(error.message);
        cell.colSpan = 6;

        row.appendChild(cell);
        tbody.appendChild(row);

        resultsCount.textContent = "Unable to load transactions";
    }

    searchInput.addEventListener("input", renderTransactions);
    typeFilter.addEventListener("change", renderTransactions);
    statusFilter.addEventListener("change", renderTransactions);

    resetButton.addEventListener("click", () => {
        searchInput.value = "";
        typeFilter.value = "all";
        statusFilter.value = "all";
        renderTransactions();
    });

    closeButton.addEventListener("click", () => {
        detailsPanel.hidden = true;
    });
});