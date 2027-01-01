const API_URL = "https://global-fintech-qfk6.onrender.com/api";
const token = sessionStorage.getItem("authToken");

const notificationList = document.getElementById("notification-list");
const notificationMessage = document.getElementById("notification-message");
const markAllButton = document.getElementById("mark-all-read");

async function notificationRequest(endpoint, options = {}) {
    const response = await fetch(`${API_URL}${endpoint}`, {
        ...options,
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
            ...options.headers
        }
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || "Request failed.");
    }

    return data;
}

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}

async function loadNotifications() {
    if (!token) {
        notificationList.textContent = "Please log in to view notifications.";
        return;
    }

    try {
        const data = await notificationRequest("/notifications");
        const notifications = data.notifications || [];

        if (!notifications.length) {
            notificationList.textContent = "You have no notifications yet.";
            return;
        }

        notificationList.innerHTML = notifications.map(notification => `
            <article class="dashboard-card notification-item">
                <h3>${escapeHTML(notification.title)}</h3>
                <p>${escapeHTML(notification.message)}</p>
                <small>
                    ${escapeHTML(notification.type)} |
                    ${new Date(notification.createdAt).toLocaleString()}
                </small>
                <p>
                    <strong>${notification.isRead ? "Read" : "Unread"}</strong>
                </p>
                ${notification.isRead ? "" : `
                    <button type="button"
                        class="mark-read-button"
                        data-id="${escapeHTML(notification.id)}">
                        Mark as Read
                    </button>
                `}
            </article>
        `).join("");

    } catch (error) {
        notificationList.textContent = error.message;
    }
}

notificationList.addEventListener("click", async event => {
    const button = event.target.closest(".mark-read-button");

    if (!button) return;

    try {
        await notificationRequest(
            `/notifications/${encodeURIComponent(button.dataset.id)}/read`,
            { method: "PATCH" }
        );

        notificationMessage.textContent = "Notification marked as read.";
        await loadNotifications();
    } catch (error) {
        notificationMessage.textContent = error.message;
    }
});

markAllButton.addEventListener("click", async () => {
    try {
        await notificationRequest("/notifications/read-all", {
            method: "PATCH"
        });

        notificationMessage.textContent = "All notifications marked as read.";
        await loadNotifications();
    } catch (error) {
        notificationMessage.textContent = error.message;
    }
});

loadNotifications();