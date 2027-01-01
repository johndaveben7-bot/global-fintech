const API_URL = "https://global-fintech-qfk6.onrender.com/api";

const verificationForm = document.getElementById("verification-form");
const verificationStatus = document.getElementById("verification-status");
const verificationNote = document.getElementById("verification-note");
const verificationMessage = document.getElementById("verification-message");
const verificationSubmit = document.getElementById("verification-submit");

const authToken = sessionStorage.getItem("authToken");

async function verificationRequest(endpoint, options = {}) {
    const response = await fetch(`${API_URL}${endpoint}`, {
        ...options,
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${authToken}`,
            ...options.headers
        }
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || "Something went wrong.");
    }

    return data;
}

async function loadVerificationStatus() {
    if (!authToken) {
        verificationStatus.textContent = "Please log in to view your verification status.";
        verificationForm.style.display = "none";
        return;
    }

    try {
        const data = await verificationRequest("/verification");

        const records = data.verifications || data.data || [];
        const latest = Array.isArray(records) ? records[0] : null;

        if (!latest) {
            verificationStatus.textContent = "Not submitted";
            verificationNote.textContent = "You have not submitted verification details yet.";
            return;
        }

        verificationStatus.textContent = `Status: ${latest.status.replace("_", " ")}`;
        verificationNote.textContent = latest.reviewNote || "Your verification status will appear here.";
    } catch (error) {
        verificationStatus.textContent = error.message;
    }
}

verificationForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (!authToken) {
        verificationMessage.textContent = "Please log in first.";
        return;
    }

    const documentType = document.getElementById("document-type").value;

    if (!documentType) {
        verificationMessage.textContent = "Please select a document type.";
        return;
    }

    verificationSubmit.disabled = true;
    verificationSubmit.textContent = "Submitting...";

    try {
        const data = await verificationRequest("/verification", {
            method: "POST",
            body: JSON.stringify({ documentType })
        });

        verificationMessage.textContent = data.message || "Verification details submitted successfully.";
        verificationForm.reset();
        await loadVerificationStatus();
    } catch (error) {
        verificationMessage.textContent = error.message;
    } finally {
        verificationSubmit.disabled = false;
        verificationSubmit.textContent = "Submit Verification";
    }
});

loadVerificationStatus();