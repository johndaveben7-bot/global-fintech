const express = require("express");
const router = express.Router();

const authenticateUser = require("../middleware/authMiddleware");
const { authorizeRoles } = require("../middleware/authMiddleware");

const {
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
} = require("../controllers/adminController");

// All admin routes require an authenticated ADMIN
router.use(authenticateUser);
router.use(authorizeRoles("ADMIN"));

router.get("/stats", getAdminStats);

router.get("/customers", getAdminCustomers);
router.patch("/customers/:id/status", updateCustomerStatus);

router.get("/transactions", getAdminTransactions);
router.patch("/transactions/:id/review", reviewFundingRequest);

router.get("/verifications", getAdminVerifications);
router.patch("/verifications/:id/review", reviewVerification);

router.get("/tickets", getAdminTickets);
router.patch("/tickets/:id", updateAdminTicket);

router.get("/audit-logs", getAdminAuditLogs);

module.exports = router;