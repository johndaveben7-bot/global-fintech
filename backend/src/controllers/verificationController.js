const prisma = require("../config/prisma");

// Submit verification request
const submitVerification = async (req, res) => {
    try {
        const { documentType } = req.body;
        const userId = req.user.userId;

        if (!documentType || !documentType.trim()) {
            return res.status(400).json({
                success: false,
                message: "Please select a document type."
            });
        }

        const existing = await prisma.verification.findFirst({
            where: {
                userId,
                status: "PENDING"
            }
        });

        if (existing) {
            return res.status(409).json({
                success: false,
                message: "You already have a pending verification request."
            });
        }

        const verification = await prisma.verification.create({
            data: {
                userId,
                documentType: documentType.trim(),
                status: "PENDING",
                submittedAt: new Date()
            }
        });

        return res.status(201).json({
            success: true,
            message: "Verification request submitted successfully.",
            verification
        });

    } catch (error) {
        console.error("Verification submission error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to submit verification request."
        });
    }
};

// Get verification status
const getVerificationStatus = async (req, res) => {
    try {
        const verification = await prisma.verification.findMany({
            where: {
                userId: req.user.userId
            },
            orderBy: {
                createdAt: "desc"
            }
        });

        return res.status(200).json({
            success: true,
            verification
        });

    } catch (error) {
        console.error("Verification status error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve verification status."
        });
    }
};

module.exports = {
    submitVerification,
    getVerificationStatus
};