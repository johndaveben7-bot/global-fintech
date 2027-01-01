const express = require("express");
const router = express.Router();

const authenticateUser = require("../middleware/authMiddleware");

const {
    submitVerification,
    getVerificationStatus
} = require("../controllers/verificationController");

router.post("/", authenticateUser, submitVerification);
router.get("/", authenticateUser, getVerificationStatus);

module.exports = router;