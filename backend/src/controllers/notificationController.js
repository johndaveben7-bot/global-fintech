const prisma = require("../config/prisma");

async function getNotifications(req, res) {
    try {
        const notifications = await prisma.notification.findMany({
            where: { userId: req.user.userId },
            orderBy: { createdAt: "desc" }
        });

        res.json({
            success: true,
            notifications
        });
    } catch (error) {
        console.error("Get notifications error:", error);
        res.status(500).json({
            success: false,
            message: "Unable to load notifications."
        });
    }
}

async function markNotificationRead(req, res) {
    try {
        const result = await prisma.notification.updateMany({
            where: {
                id: req.params.id,
                userId: req.user.userId
            },
            data: { isRead: true }
        });

        if (result.count === 0) {
            return res.status(404).json({
                success: false,
                message: "Notification not found."
            });
        }

        res.json({
            success: true,
            message: "Notification marked as read."
        });
    } catch (error) {
        console.error("Mark notification error:", error);
        res.status(500).json({
            success: false,
            message: "Unable to update notification."
        });
    }
}

async function markAllNotificationsRead(req, res) {
    try {
        await prisma.notification.updateMany({
            where: {
                userId: req.user.userId,
                isRead: false
            },
            data: { isRead: true }
        });

        res.json({
            success: true,
            message: "All notifications marked as read."
        });
    } catch (error) {
        console.error("Mark all notifications error:", error);
        res.status(500).json({
            success: false,
            message: "Unable to update notifications."
        });
    }
}

module.exports = {
    getNotifications,
    markNotificationRead,
    markAllNotificationsRead
};