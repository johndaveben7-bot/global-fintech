const prisma = require("../config/prisma");

// Create a customer support ticket
const createSupportTicket = async (req, res) => {
    try {
        const { subject, message } = req.body;
        const userId = req.user.userId;

        if (!subject || !message) {
            return res.status(400).json({
                success: false,
                message: "Subject and message are required."
            });
        }

        if (subject.trim().length < 3 || message.trim().length < 10) {
            return res.status(400).json({
                success: false,
                message: "Please provide a valid subject and a message of at least 10 characters."
            });
        }

        const ticket = await prisma.supportTicket.create({
            data: {
                userId,
                subject: subject.trim(),
                message: message.trim()
            }
        });

        return res.status(201).json({
            success: true,
            message: "Your support request has been submitted successfully.",
            ticket
        });

    } catch (error) {
        console.error("Create support ticket error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to submit your support request."
        });
    }
};

// Get the logged-in customer's support tickets
const getSupportTickets = async (req, res) => {
    try {
        const tickets = await prisma.supportTicket.findMany({
            where: {
                userId: req.user.userId
            },
            orderBy: {
                createdAt: "desc"
            }
        });

        return res.status(200).json({
            success: true,
            tickets
        });

    } catch (error) {
        console.error("Get support tickets error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve support tickets."
        });
    }
};

module.exports = {
    createSupportTicket,
    getSupportTickets
};