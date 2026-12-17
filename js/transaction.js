/* =========================================
   DESTINATION 7: TRANSACTIONS
========================================= */

document.addEventListener("DOMContentLoaded", function () {

    const tableBody = document.getElementById("transactions-table-body");

    // Run only on the transactions page.
    if (!tableBody) return;

    const searchInput = document.getElementById("transaction-search");
    const typeFilter = document.getElementById("transaction-type-filter");
    const statusFilter = document.getElementById("transaction-status-filter");
    const resetButton = document.getElementById("transaction-reset");
    const emptyMessage = document.getElementById("transaction-empty");
    const resultsCount = document.getElementById("transaction-results-count");

    const detailsPanel = document.getElementById("transaction-details");
    const detailsContent = document.getElementById("transaction-details-content");
    const closeButton = document.getElementById("transaction-close");
    const toast = document.getElementById("transaction-toast");

    const rows = Array.from(tableBody.querySelectorAll("tr"));

    document.getElementById("transactions-year").textContent =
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

    // Calculate the summary using all sample records.
    function updateSummary() {
        const completed = rows.filter(
            row => row.dataset.status === "completed"
        ).length;

        const pending = rows.filter(
            row => row.dataset.status === "pending"
        ).length;

        document.getElementById("transaction-total").textContent =
            rows.length;

        document.getElementById("transaction-completed").textContent =
            completed;

        document.getElementById("transaction-pending").textContent =
            pending;
    }

    // Search and filter transactions.
    function filterTransactions() {
        const searchTerm = searchInput.value.trim().toLowerCase();
        const selectedType = typeFilter.value;
        const selectedStatus = statusFilter.value;

        let visibleCount = 0;

        rows.forEach(function (row) {
            const searchableText = (
                row.dataset.search + " " +
                row.dataset.name + " " +
                row.dataset.reference
            ).toLowerCase();

            const matchesSearch = searchableText.includes(searchTerm);

            const matchesType =
                selectedType === "all" ||
                row.dataset.type === selectedType;

            const matchesStatus =
                selectedStatus === "all" ||
                row.dataset.status === selectedStatus;

            const shouldShow =
                matchesSearch && matchesType && matchesStatus;

            row.hidden = !shouldShow;

            if (shouldShow) {
                visibleCount++;
            }
        });

        emptyMessage.hidden = visibleCount !== 0;

        resultsCount.textContent =
            `Showing ${visibleCount} of ${rows.length} demo records`;
    }

    searchInput.addEventListener("input", filterTransactions);
    typeFilter.addEventListener("change", filterTransactions);
    statusFilter.addEventListener("change", filterTransactions);

    // Reset search and filters.
    resetButton.addEventListener("click", function () {
        searchInput.value = "";
        typeFilter.value = "all";
        statusFilter.value = "all";

        filterTransactions();

        detailsPanel.hidden = true;

        showToast("Transaction filters have been reset.");
    });

    // Show details for the selected sample record.
    tableBody.addEventListener("click", function (event) {

        const viewButton = event.target.closest(".transaction-view-btn");

        if (!viewButton) return;

        const row = viewButton.closest("tr");

        const details = [
            ["Transaction", row.dataset.name],
            ["Reference", row.dataset.reference],
            ["Date", row.dataset.date],
            ["Amount", row.dataset.amount],
            ["Type", row.dataset.type],
            ["Status", row.dataset.status],
            ["Description", row.dataset.description]
        ];

        detailsContent.innerHTML = details.map(function (item) {
            return `
                <div class="transaction-detail-item">
                    <span>${escapeHTML(item[0])}</span>
                    <strong>${escapeHTML(item[1])}</strong>
                </div>
            `;
        }).join("");

        detailsPanel.hidden = false;

        detailsPanel.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });
    });

    closeButton.addEventListener("click", function () {
        detailsPanel.hidden = true;
    });

    updateSummary();
    filterTransactions();

});