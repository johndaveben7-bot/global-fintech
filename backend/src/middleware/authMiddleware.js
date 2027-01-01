const jwt = require("jsonwebtoken");
const prisma = require("../config/prisma");

const authenticateUser = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            return res.status(401).json({
                success: false,
                message: "Authentication required."
            });
        }

        const token = authHeader.slice(7).trim();

        if (!token || !process.env.JWT_SECRET) {
            return res.status(401).json({
                success: false,
                message: "Invalid authentication credentials."
            });
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        if (!decoded || typeof decoded.userId !== "string") {
            return res.status(401).json({
                success: false,
                message: "Invalid authentication token."
            });
        }

        const user = await prisma.user.findUnique({
            where: { id: decoded.userId },
            select: {
                id: true,
                role: true,
                isActive: true
            }
        });

        if (!user || !user.isActive) {
            return res.status(403).json({
                success: false,
                message: "Your account is unavailable."
            });
        }

        req.user = {
            userId: user.id,
            role: user.role
        };

        next();

    } catch (error) {
        if (
            error.name === "JsonWebTokenError" ||
            error.name === "TokenExpiredError"
        ) {
            return res.status(401).json({
                success: false,
                message: "Invalid or expired authentication token."
            });
        }

        console.error("Authentication error:", error);

        return res.status(500).json({
            success: false,
            message: "Authentication service error."
        });
    }
};

const authorizeRoles = (...allowedRoles) => {
    return (req, res, next) => {
        if (!req.user || !allowedRoles.includes(req.user.role)) {
            return res.status(403).json({
                success: false,
                message: "You do not have permission to access this resource."
            });
        }

        next();
    };
};

module.exports = authenticateUser;
module.exports.authorizeRoles = authorizeRoles;