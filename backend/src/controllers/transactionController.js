"use strict";

const { Prisma } = require("@prisma/client");
const prisma = require("../config/prisma");

// ======================================
// VALIDATE AMOUNT
// ======================================

const parseAmount = (amount) => {
    if (
        typeof amount !== "string" ||
        !/^\d{1,16}(\.\d{1,2})?$/.test(amount)
    ) {
        return null;
    }

    const value = new Prisma.Decimal(amount);

    if (!value.isFinite() || !value.gt(0)) {
        return null;
    }

    return value;
};


// ======================================
// GET CUSTOMER TRANSACTION HISTORY
// ======================================

const getTransactions = async (req, res) => {
    try {
        const transactions = await prisma.transaction.findMany({
            where: {
                userId: req.user.userId
            },
            include: {
                account: {
                    select: {
                        currency: true
                    }
                }
            },
            orderBy: {
                createdAt: "desc"
            }
        });

        return res.status(200).json({
            success: true,
            transactions
        });

    } catch (error) {
        console.error("Transaction history error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve transactions."
        });
    }
};


// ======================================
// CREATE FUNDING REQUEST
// ======================================

const createFundingRequest = async (req, res) => {
    try {
        const { accountId, amount } = req.body;
        const fundingAmount = parseAmount(amount);

        if (
            typeof accountId !== "string" ||
            !accountId.trim() ||
            !fundingAmount
        ) {
            return res.status(400).json({
                success: false,
                message: "Select an account and enter a valid amount."
            });
        }

        const account = await prisma.account.findFirst({
            where: {
                id: accountId,
                userId: req.user.userId,
                status: "ACTIVE"
            }
        });

        if (!account) {
            return res.status(404).json({
                success: false,
                message: "Active account not found."
            });
        }

        const request = await prisma.transaction.create({
            data: {
                userId: req.user.userId,
                accountId: account.id,
                type: "DEPOSIT",
                status: "PENDING",
                amount: fundingAmount,
                currency: account.currency,
                description: "Customer funding request",
                trackingNote:
                    "Pending administrative review. No balance has been credited."
            }
        });

        return res.status(201).json({
            success: true,
            message: "Funding request submitted and pending review.",
            transaction: request
        });

    } catch (error) {
        console.error("Funding request error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to submit funding request."
        });
    }
};


// ======================================
// INTERNAL TRANSFER
// ======================================

const internalTransfer = async (req, res) => {
    try {
        const {
            sourceAccountId,
            recipientAccountReference,
            amount
        } = req.body;

        const transferAmount = parseAmount(amount);

        if (
            typeof sourceAccountId !== "string" ||
            !sourceAccountId.trim() ||
            typeof recipientAccountReference !== "string" ||
            !recipientAccountReference.trim() ||
            recipientAccountReference.length > 100 ||
            !transferAmount
        ) {
            return res.status(400).json({
                success: false,
                message: "Provide valid transfer details and amount."
            });
        }

        const result = await prisma.$transaction(async (tx) => {

            const sender = await tx.user.findUnique({
                where: {
                    id: req.user.userId
                },
                select: {
                    firstName: true,
                    lastName: true
                }
            });

            const source = await tx.account.findFirst({
                where: {
                    id: sourceAccountId,
                    userId: req.user.userId,
                    status: "ACTIVE"
                }
            });

            const recipient = await tx.account.findUnique({
                where: {
                    accountReference: recipientAccountReference.trim()
                },
                include: {
                    user: {
                        select: {
                            id: true,
                            firstName: true,
                            lastName: true,
                            isActive: true
                        }
                    }
                }
            });

            if (
                !sender ||
                !source ||
                !recipient ||
                recipient.status !== "ACTIVE" ||
                !recipient.user.isActive
            ) {
                throw new Error("INVALID_ACCOUNT");
            }

            if (source.id === recipient.id) {
                throw new Error("SAME_ACCOUNT");
            }

            if (source.currency !== recipient.currency) {
                throw new Error("CURRENCY_MISMATCH");
            }

            // Debit sender only if sufficient balance remains.
            const debit = await tx.account.updateMany({
                where: {
                    id: source.id,
                    userId: req.user.userId,
                    status: "ACTIVE",
                    balance: {
                        gte: transferAmount
                    }
                },
                data: {
                    balance: {
                        decrement: transferAmount
                    }
                }
            });

            if (debit.count !== 1) {
                throw new Error("INSUFFICIENT_BALANCE");
            }

            // Credit recipient only while their account is active.
            const credit = await tx.account.updateMany({
                where: {
                    id: recipient.id,
                    status: "ACTIVE"
                },
                data: {
                    balance: {
                        increment: transferAmount
                    }
                }
            });

            if (credit.count !== 1) {
                throw new Error("RECIPIENT_UNAVAILABLE");
            }

            const senderTransaction = await tx.transaction.create({
                data: {
                    userId: req.user.userId,
                    accountId: source.id,
                    type: "TRANSFER",
                    status: "COMPLETED",
                    amount: transferAmount,
                    currency: source.currency,
                    recipient:
                        `${recipient.user.firstName} ${recipient.user.lastName}`,
                    description: "Simulated internal transfer",
                    trackingNote:
                        "Simulated transfer. No real money was moved."
                }
            });

            await tx.transaction.create({
                data: {
                    userId: recipient.userId,
                    accountId: recipient.id,
                    type: "DEPOSIT",
                    status: "COMPLETED",
                    amount: transferAmount,
                    currency: recipient.currency,
                    description:
                        `Simulated transfer received from ${sender.firstName} ${sender.lastName}`,
                    trackingNote:
                        "Simulated internal transfer received."
                }
            });

            return senderTransaction;
        });

        return res.status(201).json({
            success: true,
            message: "Simulated transfer completed. No real money was moved.",
            transaction: result
        });

    } catch (error) {

        const errors = {
            INVALID_ACCOUNT: [
                404,
                "Source or recipient account is unavailable."
            ],
            SAME_ACCOUNT: [
                400,
                "You cannot transfer to the same account."
            ],
            CURRENCY_MISMATCH: [
                400,
                "Both accounts must use the same currency."
            ],
            INSUFFICIENT_BALANCE: [
                400,
                "Insufficient simulated balance."
            ],
            RECIPIENT_UNAVAILABLE: [
                400,
                "Recipient account is no longer available."
            ]
        };

        if (errors[error.message]) {
            return res.status(errors[error.message][0]).json({
                success: false,
                message: errors[error.message][1]
            });
        }

        console.error("Internal transfer error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to complete transfer."
        });
    }
};


// ======================================
// SIMULATED WITHDRAWAL
// ======================================

const createWithdrawal = async (req, res) => {
    try {
        const { accountId, amount } = req.body;
        const withdrawalAmount = parseAmount(amount);

        if (
            typeof accountId !== "string" ||
            !accountId.trim() ||
            !withdrawalAmount
        ) {
            return res.status(400).json({
                success: false,
                message: "Select an account and enter a valid withdrawal amount."
            });
        }

        const transaction = await prisma.$transaction(async (tx) => {

            // Only debit an account owned by this user,
            // which is active and has sufficient balance.
            const debit = await tx.account.updateMany({
                where: {
                    id: accountId,
                    userId: req.user.userId,
                    status: "ACTIVE",
                    balance: {
                        gte: withdrawalAmount
                    }
                },
                data: {
                    balance: {
                        decrement: withdrawalAmount
                    }
                }
            });

            if (debit.count !== 1) {
                const account = await tx.account.findFirst({
                    where: {
                        id: accountId,
                        userId: req.user.userId
                    },
                    select: {
                        status: true,
                        balance: true
                    }
                });

                if (!account || account.status !== "ACTIVE") {
                    throw new Error("INVALID_ACCOUNT");
                }

                throw new Error("INSUFFICIENT_BALANCE");
            }

            const account = await tx.account.findFirst({
                where: {
                    id: accountId,
                    userId: req.user.userId
                },
                select: {
                    currency: true
                }
            });

            if (!account) {
                throw new Error("INVALID_ACCOUNT");
            }

            return tx.transaction.create({
                data: {
                    userId: req.user.userId,
                    accountId,
                    type: "WITHDRAWAL",
                    status: "COMPLETED",
                    amount: withdrawalAmount,
                    currency: account.currency,
                    description: "Simulated account withdrawal",
                    trackingNote:
                        "Simulated withdrawal. No real cash was dispensed."
                }
            });
        });

        return res.status(201).json({
            success: true,
            message: "Simulated withdrawal completed. No real cash was dispensed.",
            transaction
        });

    } catch (error) {

        if (error.message === "INVALID_ACCOUNT") {
            return res.status(404).json({
                success: false,
                message: "Active account not found."
            });
        }

        if (error.message === "INSUFFICIENT_BALANCE") {
            return res.status(400).json({
                success: false,
                message: "Insufficient simulated balance."
            });
        }

        console.error("Withdrawal error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to complete withdrawal."
        });
    }
};


// ======================================
// INTERNATIONAL PAYMENT REQUEST
// ======================================

const createInternationalPayment = async (req, res) => {
    try {
        const {
            accountId,
            amount,
            recipient,
            recipientCountry
        } = req.body;

        const paymentAmount = parseAmount(amount);

        if (
            typeof accountId !== "string" ||
            !accountId.trim() ||
            !paymentAmount ||
            typeof recipient !== "string" ||
            !recipient.trim() ||
            recipient.length > 100 ||
            typeof recipientCountry !== "string" ||
            !recipientCountry.trim() ||
            recipientCountry.length > 100
        ) {
            return res.status(400).json({
                success: false,
                message: "Please provide valid international payment details."
            });
        }

        const account = await prisma.account.findFirst({
            where: {
                id: accountId,
                userId: req.user.userId,
                status: "ACTIVE"
            }
        });

        if (!account) {
            return res.status(404).json({
                success: false,
                message: "Account not found or unavailable."
            });
        }

        const payment = await prisma.transaction.create({
            data: {
                userId: req.user.userId,
                accountId: account.id,
                type: "INTERNATIONAL_PAYMENT",
                status: "PENDING",
                amount: paymentAmount,
                currency: account.currency,
                recipient: recipient.trim(),
                recipientCountry: recipientCountry.trim(),
                trackingNote:
                    "Simulated request only. No real payment has been processed."
            }
        });

        return res.status(201).json({
            success: true,
            message: "International payment request created.",
            payment
        });

    } catch (error) {
        console.error("International payment error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to create payment request."
        });
    }
};


// ======================================
// EXPORT CONTROLLERS
// ======================================

module.exports = {
    getTransactions,
    createFundingRequest,
    internalTransfer,
    createWithdrawal,
    createInternationalPayment
};