const express = require("express");
const router = express.Router();

const authenticateUser = require("../middleware/authMiddleware");

const {
    createSupportTicket,
    getSupportTickets
} = require("../controllers/supportController");

router.post("/", authenticateUser, createSupportTicket);
router.get("/", authenticateUser, getSupportTickets);

module.exports = router;