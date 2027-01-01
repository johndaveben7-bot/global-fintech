require("dotenv").config();

const express = require("express");
const cors = require("cors");
const helmet = require("helmet");

const userRoutes = require("./routes/userRoutes");
const transactionRoutes = require("./routes/transactionRoutes");
const supportRoutes = require("./routes/supportRoutes");
const verificationRoutes = require("./routes/verificationRoutes");
const notificationRoutes = require("./routes/notificationRoutes");
const adminRoutes = require("./routes/adminRoutes");

const authenticateUser = require("./middleware/authMiddleware");

const app = express();

const PORT = process.env.PORT || 5000;

// Security middleware
app.use(helmet());

// Allowed frontend origins
const allowedOrigins = [
    "http://127.0.0.1:5500",
    "http://localhost:5500",
    process.env.FRONTEND_URL
].filter(Boolean);

app.use(cors({
    origin: allowedOrigins
}));

// Request parsing
app.use(express.json({ limit: "10kb" }));

// Welcome route
app.get("/", (req, res) => {
    res.json({
        success: true,
        message: "Welcome to Global Fintech API"
    });
});

// Health check route
app.get("/api/health", (req, res) => {
    res.status(200).json({
        success: true,
        message: "Global Fintech server is running",
        status: "healthy"
    });
});

// Protected authentication test route
app.get("/api/protected", authenticateUser, (req, res) => {
    res.status(200).json({
        success: true,
        message: "You have accessed a protected route successfully.",
        userId: req.user.userId
    });
});

// User routes
app.use("/api/users", userRoutes);

// Transaction routes
app.use("/api/transactions", transactionRoutes);

// Customer support routes
app.use("/api/support", supportRoutes);

// Verification routes
app.use("/api/verification", verificationRoutes);

// Notification routes
app.use("/api/notifications", notificationRoutes);

app.use("/api/admin", adminRoutes);

// Handle unknown routes
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: "API route not found"
    });
});

// Global error handling middleware
app.use((err, req, res, next) => {
    console.error("Server error:", err.message);

    if (res.headersSent) {
        return next(err);
    }

    res.status(err.status || 500).json({
        success: false,
        message: "An unexpected server error occurred."
    });
});

// Start server
app.listen(PORT, () => {
    console.log("--------------------------------");
    console.log("GLOBAL FINTECH BACKEND");
    console.log("--------------------------------");
    console.log(`Server running at http://localhost:${PORT}`);
    console.log(`Health check: http://localhost:${PORT}/api/health`);
    console.log(`User registration: http://localhost:${PORT}/api/users/register`);
    console.log(`Customer support: http://localhost:${PORT}/api/support`);
    console.log(`Verification: http://localhost:${PORT}/api/verification`);
    console.log(`Notifications: http://localhost:${PORT}/api/notifications`);
    console.log("--------------------------------");
});