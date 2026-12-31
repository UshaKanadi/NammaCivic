const express = require("express");
const router = express.Router();

const User = require("../models/User");

const {
    verifyToken,
    authorizeRoles
} = require("../middleware/authMiddleware");

// Get logged-in citizen's profile
router.get(
    "/me",
    verifyToken,
    authorizeRoles("citizen"),
    async (req, res) => {
        try {
            const user = await User.findById(req.user.id)
                .select("-password");

            if (!user) {
                return res.status(404).json({
                    success: false,
                    message: "Citizen account not found."
                });
            }

            if (!user.isActive) {
                return res.status(403).json({
                    success: false,
                    message: "Your account is inactive."
                });
            }

            return res.status(200).json({
                success: true,
                message: "Citizen profile retrieved successfully.",
                data: {
                    user: {
                        id: user._id,
                        fullName: user.fullName,
                        email: user.email,
                        mobile: user.mobile,
                        address: user.address,
                        locality: user.locality,
                        preferredLanguage: user.preferredLanguage,
                        role: user.role,
                        isEmailVerified: user.isEmailVerified,
                        isMobileVerified: user.isMobileVerified
                    }
                }
            });

        } catch (error) {
            console.error("Profile retrieval error:", error.message);

            return res.status(500).json({
                success: false,
                message: "An internal server error occurred."
            });
        }
    }
);

module.exports = router;