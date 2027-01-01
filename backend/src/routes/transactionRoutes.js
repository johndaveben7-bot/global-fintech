"use strict";

const express = require("express");
const router = express.Router();

const authenticateUser = require("../middleware/authMiddleware");

const {
    getTransactions,
    createFundingRequest,
    internalTransfer,
    createWithdrawal,
    createInternationalPayment
} = require("../controllers/transactionController");

// Transaction history
router.get("/", authenticateUser, getTransactions);

// Simulated funding request
router.post("/funding", authenticateUser, createFundingRequest);

// Internal simulated transfer
router.post("/internal", authenticateUser, internalTransfer);

// Simulated withdrawal
router.post("/withdrawal", authenticateUser, createWithdrawal);

// International payment request
router.post("/international", authenticateUser, createInternationalPayment);

module.exports = router;