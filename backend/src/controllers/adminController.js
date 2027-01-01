const prisma = require("../config/prisma");

// Record administrative activity
const logAdminAction = async (actorId, action, details, req) => {
    try {
        await prisma.auditLog.create({
            data: {
                actorId,
                action,
                details,
                ipAddress: req.ip || null
            }
        });
    } catch (error) {
        console.error("Audit log error:", error);
    }
};

// Dashboard statistics
const getAdminStats = async (req, res) => {
    try {
        const [
            totalCustomers,
            totalTransactions,
            pendingTransactions,
            pendingVerifications,
            openTickets,
            activeAccounts
        ] = await Promise.all([
            prisma.user.count({ where: { role: "CUSTOMER" } }),
            prisma.transaction.count(),
            prisma.transaction.count({
                where: { status: { in: ["PENDING", "PROCESSING"] } }
            }),
            prisma.verification.count({ where: { status: "PENDING" } }),
            prisma.supportTicket.count({
                where: { status: { in: ["OPEN", "IN_PROGRESS"] } }
            }),
            prisma.account.count({ where: { status: "ACTIVE" } })
        ]);

        res.json({
            success: true,
            stats: {
                totalCustomers,
                totalTransactions,
                pendingTransactions,
                pendingVerifications,
                openTickets,
                activeAccounts
            }
        });
    } catch (error) {
        console.error("Admin statistics error:", error);
        res.status(500).json({
            success: false,
            message: "Unable to load admin statistics."
        });
    }
};

// Customer management
const getAdminCustomers = async (req, res) => {
    try {
        const customers = await prisma.user.findMany({
            where: { role: "CUSTOMER" },
            select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true,
                isActive: true,
                createdAt: true,
                accounts: {
                    select: {
                        id: true,
                        currency: true,
                        balance: true,
                        status: true,
                        accountReference: true
                    }
                }
            },
            orderBy: { createdAt: "desc" }
        });

        res.json({ success: true, customers });
    } catch (error) {
        console.error("Customer management error:", error);
        res.status(500).json({
            success: false,
            message: "Unable to load customers."
        });
    }
};

// Activate or deactivate a customer
const updateCustomerStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { isActive } = req.body;

        if (typeof isActive !== "boolean") {
            return res.status(400).json({
                success: false,
                message: "A valid account status is required."
            });
        }

        const customer = await prisma.user.findUnique({
            where: { id },
            select: { id: true, role: true }
        });

        if (!customer || customer.role !== "CUSTOMER") {
            return res.status(404).json({
                success: false,
                message: "Customer not found."
            });
        }

        await prisma.user.update({
            where: { id },
            data: { isActive }
        });

        await logAdminAction(
            req.user.userId,
            isActive ? "CUSTOMER_ACTIVATED" : "CUSTOMER_DEACTIVATED",
            `Customer account ${id} status changed.`,
            req
        );

        res.json({
            success: true,
            message: `Customer account ${isActive ? "activated" : "deactivated"}.`
        });
    } catch (error) {
        console.error("Customer status error:", error);
        res.status(500).json({
            success: false,
            message: "Unable to update customer status."
        });
    }
};

// Transaction monitoring
const getAdminTransactions = async (req, res) => {
    try {
        const transactions = await prisma.transaction.findMany({
            include: {
                user: {
                    select: {
                        firstName: true,
                        lastName: true,
                        email: true
                    }
                },
                account: {
                    select: {
                        currency: true,
                        accountReference: true
                    }
                }
            },
            orderBy: { createdAt: "desc" },
            take: 200
        });

        res.json({ success: true, transactions });
    } catch (error) {
        console.error("Transaction monitoring error:", error);
        res.status(500).json({
            success: false,
            message: "Unable to load transactions."
        });
    }
};

// Review a customer funding request
const reviewFundingRequest = async (req, res) => {
    try {
        const { id } = req.params;
        const { decision } = req.body;

        if (!["APPROVE", "REJECT"].includes(decision)) {
            return res.status(400).json({
                success: false,
                message: "Choose APPROVE or REJECT."
            });
        }

        const result = await prisma.$transaction(async tx => {
            const request = await tx.transaction.findFirst({
                where: {
                    id,
                    type: "DEPOSIT",
                    status: "PENDING"
                },
                include: {
                    account: {
                        select: {
                            id: true,
                            status: true,
                            currency: true
                        }
                    }
                }
            });

            if (!request) {
                throw new Error("FUNDING_REQUEST_NOT_FOUND");
            }

            if (decision === "APPROVE" && request.account.status !== "ACTIVE") {
                throw new Error("FUNDING_ACCOUNT_INACTIVE");
            }

            const newStatus = decision === "APPROVE" ? "COMPLETED" : "FAILED";

            const updatedCount = await tx.transaction.updateMany({
                where: {
                    id,
                    type: "DEPOSIT",
                    status: "PENDING"
                },
                data: {
                    status: newStatus,
                    trackingNote: decision === "APPROVE"
                        ? "Funding request approved. Simulated balance credited."
                        : "Funding request rejected by administrator."
                }
            });

            if (updatedCount.count !== 1) {
                throw new Error("FUNDING_REQUEST_ALREADY_REVIEWED");
            }

            if (decision === "APPROVE") {
                await tx.account.update({
                    where: { id: request.accountId },
                    data: {
                        balance: { increment: request.amount }
                    }
                });
            }

            return tx.transaction.findUnique({
                where: { id },
                include: {
                    account: {
                        select: {
                            currency: true,
                            accountReference: true
                        }
                    }
                }
            });
        });

        await logAdminAction(
            req.user.userId,
            decision === "APPROVE"
                ? "FUNDING_REQUEST_APPROVED"
                : "FUNDING_REQUEST_REJECTED",
            `Funding request ${id} was ${decision.toLowerCase()}d.`,
            req
        );

        return res.json({
            success: true,
            message: decision === "APPROVE"
                ? "Funding request approved. Simulated account balance updated."
                : "Funding request rejected.",
            transaction: result
        });

    } catch (error) {
        if (error.message === "FUNDING_REQUEST_NOT_FOUND") {
            return res.status(404).json({
                success: false,
                message: "Pending funding request not found."
            });
        }

        if (error.message === "FUNDING_ACCOUNT_INACTIVE") {
            return res.status(400).json({
                success: false,
                message: "The selected account is not active."
            });
        }

        if (error.message === "FUNDING_REQUEST_ALREADY_REVIEWED") {
            return res.status(409).json({
                success: false,
                message: "This funding request has already been reviewed."
            });
        }

        console.error("Funding review error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to review funding request."
        });
    }
};

// Verification review
const getAdminVerifications = async (req, res) => {
    try {
        const verifications = await prisma.verification.findMany({
            include: {
                user: {
                    select: {
                        firstName: true,
                        lastName: true,
                        email: true
                    }
                }
            },
            orderBy: { createdAt: "desc" }
        });

        res.json({ success: true, verifications });
    } catch (error) {
        console.error("Verification review error:", error);
        res.status(500).json({
            success: false,
            message: "Unable to load verification requests."
        });
    }
};

const reviewVerification = async (req, res) => {
    try {
        const { id } = req.params;
        const { status, reviewNote } = req.body;

        if (!["APPROVED", "REJECTED"].includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Choose APPROVED or REJECTED."
            });
        }

        const verification = await prisma.verification.findUnique({
            where: { id }
        });

        if (!verification) {
            return res.status(404).json({
                success: false,
                message: "Verification request not found."
            });
        }

        if (verification.status !== "PENDING") {
            return res.status(400).json({
                success: false,
                message: "This request has already been reviewed."
            });
        }

        const updated = await prisma.verification.update({
            where: { id },
            data: {
                status,
                reviewNote: typeof reviewNote === "string"
                    ? reviewNote.trim().slice(0, 1000)
                    : null,
                reviewerId: req.user.userId,
                reviewedAt: new Date()
            }
        });

        await logAdminAction(
            req.user.userId,
            "VERIFICATION_REVIEWED",
            `Verification ${id} reviewed: ${status}.`,
            req
        );

        res.json({
            success: true,
            message: "Verification review saved.",
            verification: updated
        });
    } catch (error) {
        console.error("Verification review error:", error);
        res.status(500).json({
            success: false,
            message: "Unable to review verification."
        });
    }
};

// Support ticket management
const getAdminTickets = async (req, res) => {
    try {
        const tickets = await prisma.supportTicket.findMany({
            include: {
                user: {
                    select: {
                        firstName: true,
                        lastName: true,
                        email: true
                    }
                },
                assignedTo: {
                    select: {
                        firstName: true,
                        lastName: true
                    }
                }
            },
            orderBy: { createdAt: "desc" }
        });

        res.json({ success: true, tickets });
    } catch (error) {
        console.error("Admin support error:", error);
        res.status(500).json({
            success: false,
            message: "Unable to load support tickets."
        });
    }
};

const updateAdminTicket = async (req, res) => {
    try {
        const { id } = req.params;
        const { status, priority, response } = req.body;

        const allowedStatuses = [
            "OPEN", "IN_PROGRESS", "RESOLVED", "CLOSED"
        ];
        const allowedPriorities = ["LOW", "MEDIUM", "HIGH"];

        const data = {};

        if (status !== undefined) {
            if (!allowedStatuses.includes(status)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid ticket status."
                });
            }
            data.status = status;
        }

        if (priority !== undefined) {
            if (!allowedPriorities.includes(priority)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid ticket priority."
                });
            }
            data.priority = priority;
        }

        if (response !== undefined) {
            if (typeof response !== "string" || response.trim().length < 2) {
                return res.status(400).json({
                    success: false,
                    message: "Enter a valid support response."
                });
            }
            data.response = response.trim().slice(0, 5000);
        }

        if (Object.keys(data).length === 0) {
            return res.status(400).json({
                success: false,
                message: "No valid ticket updates supplied."
            });
        }

        const ticket = await prisma.supportTicket.update({
            where: { id },
            data
        });

        await logAdminAction(
            req.user.userId,
            "SUPPORT_TICKET_UPDATED",
            `Support ticket ${id} was updated.`,
            req
        );

        res.json({
            success: true,
            message: "Support ticket updated.",
            ticket
        });
    } catch (error) {
        console.error("Support ticket update error:", error);

        res.status(error.code === "P2025" ? 404 : 500).json({
            success: false,
            message: error.code === "P2025"
                ? "Support ticket not found."
                : "Unable to update support ticket."
        });
    }
};

// Audit history
const getAdminAuditLogs = async (req, res) => {
    try {
        const logs = await prisma.auditLog.findMany({
            include: {
                actor: {
                    select: {
                        firstName: true,
                        lastName: true,
                        email: true
                    }
                }
            },
            orderBy: { createdAt: "desc" },
            take: 200
        });

        res.json({ success: true, logs });
    } catch (error) {
        console.error("Audit history error:", error);
        res.status(500).json({
            success: false,
            message: "Unable to load audit history."
        });
    }
};

module.exports = {
    getAdminStats,
    getAdminCustomers,
    updateCustomerStatus,
    getAdminTransactions,
    reviewFundingRequest,
    getAdminVerifications,
    reviewVerification,
    getAdminTickets,
    updateAdminTicket,
    getAdminAuditLogs
};