const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const prisma = require("../config/prisma");

// ======================================
// USER REGISTRATION
// ======================================

const registerUser = async (req, res) => {
    try {
        const { firstName, lastName, email, password } = req.body;

        if (
            typeof firstName !== "string" ||
            typeof lastName !== "string" ||
            typeof email !== "string" ||
            typeof password !== "string"
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid registration details."
            });
        }

        if (
            !firstName.trim() ||
            !lastName.trim() ||
            !email.trim() ||
            !password
        ) {
            return res.status(400).json({
                success: false,
                message: "All fields are required."
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
            return res.status(400).json({
                success: false,
                message: "Please provide a valid email address."
            });
        }

        if (
            firstName.trim().length > 50 ||
            lastName.trim().length > 50
        ) {
            return res.status(400).json({
                success: false,
                message: "Names must not exceed 50 characters."
            });
        }

        if (password.length < 8 || password.length > 72) {
            return res.status(400).json({
                success: false,
                message: "Password must be between 8 and 72 characters."
            });
        }

        const existingUser = await prisma.user.findUnique({
            where: { email: normalizedEmail }
        });

        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: "An account with this email already exists."
            });
        }

        const hashedPassword = await bcrypt.hash(password, 12);

        const newUser = await prisma.user.create({
            data: {
                firstName: firstName.trim(),
                lastName: lastName.trim(),
                email: normalizedEmail,
                password: hashedPassword,
                accounts: {
                    create: [
                        { currency: "USD" },
                        { currency: "GBP" },
                        { currency: "EUR" },
                        { currency: "NGN" }
                    ]
                }
            },
            select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true,
                role: true,
                createdAt: true,
                accounts: {
                    select: {
                        id: true,
                        currency: true,
                        balance: true,
                        status: true
                    }
                }
            }
        });

        return res.status(201).json({
            success: true,
            message: "Account created successfully.",
            user: newUser
        });

    } catch (error) {
        console.error("Registration error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to create account. Please try again."
        });
    }
};


// ======================================
// USER LOGIN
// ======================================

const loginUser = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (
            typeof email !== "string" ||
            typeof password !== "string" ||
            !email.trim() ||
            !password ||
            password.length > 72
        ) {
            return res.status(400).json({
                success: false,
                message: "Please provide valid email and password."
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const user = await prisma.user.findUnique({
            where: { email: normalizedEmail }
        });

        if (!user) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password."
            });
        }

        const passwordMatches = await bcrypt.compare(
            password,
            user.password
        );

        if (!passwordMatches) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password."
            });
        }

        if (!user.isActive) {
            return res.status(403).json({
                success: false,
                message: "This account is currently inactive."
            });
        }

        if (!process.env.JWT_SECRET) {
            return res.status(500).json({
                success: false,
                message: "Authentication service is not configured."
            });
        }

        const token = jwt.sign(
            {
                userId: user.id,
                role: user.role
            },
            process.env.JWT_SECRET,
            { expiresIn: "1h" }
        );

        return res.status(200).json({
            success: true,
            message: "Login successful.",
            token,
            user: {
                id: user.id,
                firstName: user.firstName,
                lastName: user.lastName,
                email: user.email,
                role: user.role
            }
        });

    } catch (error) {
        console.error("Login error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to log in. Please try again."
        });
    }
};


// ======================================
// GET ACCOUNT SETTINGS
// ======================================

const getSettings = async (req, res) => {
    try {
        const user = await prisma.user.findUnique({
            where: { id: req.user.userId },
            select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true,
                role: true,
                isActive: true,
                createdAt: true,
                emailNotifications: true,
                transactionNotifications: true,
                securityNotifications: true
            }
        });

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "Account not found."
            });
        }

        return res.status(200).json({
            success: true,
            user
        });

    } catch (error) {
        console.error("Get settings error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to load account settings."
        });
    }
};


// ======================================
// UPDATE PROFILE
// ======================================

const updateProfile = async (req, res) => {
    try {
        const { firstName, lastName, email } = req.body;

        if (
            typeof firstName !== "string" ||
            typeof lastName !== "string" ||
            typeof email !== "string"
        ) {
            return res.status(400).json({
                success: false,
                message: "Please provide valid profile details."
            });
        }

        const cleanFirstName = firstName.trim();
        const cleanLastName = lastName.trim();
        const cleanEmail = email.trim().toLowerCase();

        if (!cleanFirstName || !cleanLastName || !cleanEmail) {
            return res.status(400).json({
                success: false,
                message: "All profile fields are required."
            });
        }

        if (
            cleanFirstName.length > 50 ||
            cleanLastName.length > 50 ||
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)
        ) {
            return res.status(400).json({
                success: false,
                message: "Please check your profile details."
            });
        }

        const existingUser = await prisma.user.findUnique({
            where: { email: cleanEmail }
        });

        if (existingUser && existingUser.id !== req.user.userId) {
            return res.status(409).json({
                success: false,
                message: "That email address is already in use."
            });
        }

        const updatedUser = await prisma.user.update({
            where: { id: req.user.userId },
            data: {
                firstName: cleanFirstName,
                lastName: cleanLastName,
                email: cleanEmail
            },
            select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true,
                role: true
            }
        });

        await prisma.auditLog.create({
            data: {
                actorId: req.user.userId,
                action: "PROFILE_UPDATED",
                details: "User updated their account profile."
            }
        });

        return res.status(200).json({
            success: true,
            message: "Profile updated successfully.",
            user: updatedUser
        });

    } catch (error) {
        console.error("Profile update error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to update profile."
        });
    }
};


// ======================================
// CHANGE PASSWORD
// ======================================

const changePassword = async (req, res) => {
    try {
        const { currentPassword, newPassword } = req.body;

        if (
            typeof currentPassword !== "string" ||
            typeof newPassword !== "string" ||
            !currentPassword ||
            !newPassword
        ) {
            return res.status(400).json({
                success: false,
                message: "Please provide both passwords."
            });
        }

        if (
            newPassword.length < 8 ||
            newPassword.length > 72
        ) {
            return res.status(400).json({
                success: false,
                message: "New password must be between 8 and 72 characters."
            });
        }

        if (currentPassword === newPassword) {
            return res.status(400).json({
                success: false,
                message: "Your new password must be different."
            });
        }

        const user = await prisma.user.findUnique({
            where: { id: req.user.userId },
            select: {
                id: true,
                password: true
            }
        });

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "Account not found."
            });
        }

        const passwordMatches = await bcrypt.compare(
            currentPassword,
            user.password
        );

        if (!passwordMatches) {
            return res.status(400).json({
                success: false,
                message: "Your current password is incorrect."
            });
        }

        const hashedPassword = await bcrypt.hash(newPassword, 12);

        await prisma.user.update({
            where: { id: req.user.userId },
            data: { password: hashedPassword }
        });

        await prisma.auditLog.create({
            data: {
                actorId: req.user.userId,
                action: "PASSWORD_CHANGED",
                details: "User changed their account password."
            }
        });

        return res.status(200).json({
            success: true,
            message: "Password changed successfully. Please sign in again."
        });

    } catch (error) {
        console.error("Password change error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to change password."
        });
    }
};


// ======================================
// UPDATE NOTIFICATION PREFERENCES
// ======================================

const updateNotificationPreferences = async (req, res) => {
    try {
        const {
            emailNotifications,
            transactionNotifications,
            securityNotifications
        } = req.body;

        if (
            typeof emailNotifications !== "boolean" ||
            typeof transactionNotifications !== "boolean" ||
            typeof securityNotifications !== "boolean"
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid notification preferences."
            });
        }

        const updatedUser = await prisma.user.update({
            where: { id: req.user.userId },
            data: {
                emailNotifications,
                transactionNotifications,
                securityNotifications
            },
            select: {
                emailNotifications: true,
                transactionNotifications: true,
                securityNotifications: true
            }
        });

        return res.status(200).json({
            success: true,
            message: "Notification preferences saved.",
            preferences: updatedUser
        });

    } catch (error) {
        console.error("Notification preferences error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to save notification preferences."
        });
    }
};


// ======================================
// GET CUSTOMER ACCOUNTS
// ======================================

const getUserAccounts = async (req, res) => {
    try {
        const accounts = await prisma.account.findMany({
            where: {
                userId: req.user.userId
            },
            select: {
                id: true,
                currency: true,
                balance: true,
                status: true,
                accountReference: true
            }
        });

        return res.status(200).json({
            success: true,
            accounts
        });

    } catch (error) {
        console.error("Account retrieval error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve accounts."
        });
    }
};


// ======================================
// EXPORT CONTROLLERS
// ======================================

module.exports = {
    registerUser,
    loginUser,
    getSettings,
    updateProfile,
    changePassword,
    updateNotificationPreferences,
    getUserAccounts
};