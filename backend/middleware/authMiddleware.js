
const jwt = require("jsonwebtoken");
const User = require("../models/User");

// Verify JWT token and check current account status
const verifyToken = async (req, res, next) => {
    const authHeader = req.headers.authorization;

    // 1. Check Authorization header
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return res.status(401).json({
            success: false,
            message: "Access denied. Please login."
        });
    }

    const token = authHeader.slice(7).trim();

    if (!token) {
        return res.status(401).json({
            success: false,
            message: "Authentication token is missing."
        });
    }

    // 2. Check JWT configuration
    if (!process.env.JWT_SECRET) {
        return res.status(500).json({
            success: false,
            message: "Authentication configuration error."
        });
    }

    try {
        // 3. Verify JWT
        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        if (!decoded.id || !decoded.role) {
            return res.status(401).json({
                success: false,
                message: "Invalid authentication token."
            });
        }

        // 4. Find current user in database
        const user = await User.findById(decoded.id)
            .select("_id role isActive");

        if (!user) {
            return res.status(401).json({
                success: false,
                message: "Account not found. Please login again."
            });
        }

        // 5. Check account activation
        if (user.isActive === false) {
            return res.status(403).json({
                success: false,
                message: "Your account is inactive. Please contact support."
            });
        }

        // 6. Use current database role
        req.user = {
            id: user._id.toString(),
            role: user.role
        };

        next();

    } catch (error) {
        if (error.name === "TokenExpiredError") {
            return res.status(401).json({
                success: false,
                message: "Your session has expired. Please login again."
            });
        }

        if (
            error.name === "JsonWebTokenError" ||
            error.name === "CastError"
        ) {
            return res.status(401).json({
                success: false,
                message: "Invalid authentication token."
            });
        }

        console.error("Authentication middleware error:", error.message);

        return res.status(500).json({
            success: false,
            message: "An internal server error occurred."
        });
    }
};

// Role-based authorization
const authorizeRoles = (...allowedRoles) => {
    return (req, res, next) => {
        if (!req.user || !allowedRoles.includes(req.user.role)) {
            return res.status(403).json({
                success: false,
                message: "Access forbidden. You don't have permission."
            });
        }

        next();
    };
};

module.exports = {
    verifyToken,
    authorizeRoles
};
