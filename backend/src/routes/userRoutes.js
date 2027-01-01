const express = require("express");
const router = express.Router();

const {
    registerUser,
    loginUser,
    getSettings,
    updateProfile,
    changePassword,
    updateNotificationPreferences,
    getUserAccounts
} = require("../controllers/userController");

const authenticateUser = require("../middleware/authMiddleware");

// Public routes
router.post("/register", registerUser);
router.post("/login", loginUser);

// Authenticated account routes
router.get("/accounts", authenticateUser, getUserAccounts);

// Settings routes
router.get("/settings", authenticateUser, getSettings);

router.patch(
    "/settings/profile",
    authenticateUser,
    updateProfile
);

router.patch(
    "/settings/password",
    authenticateUser,
    changePassword
);

router.patch(
    "/settings/notifications",
    authenticateUser,
    updateNotificationPreferences
);

module.exports = router;