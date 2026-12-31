const express = require("express");
const jwt = require("jsonwebtoken");

const router = express.Router();
const mongoose = require("mongoose");

// Test authentication route
// router.get("/", (req, res) => {
//     res.status(200).json({
//         success: true,
//         message: "NammaCivic Authentication API is working!!!"
//     });
// });
// Authentication API health check
// GET /api/auth
router.get("/", (req, res) => {
    return res.status(200).json({
        success: true,
        message: "NammaCivic Authentication API is working!"
    });
});

const User = require("../models/User");
// const { comparePassword } = require("../utils/passwordUtils");

const {
    hashPassword,
    comparePassword
} = require("../utils/passwordUtils");

const {
    verifyToken,
    authorizeRoles
} = require("../middleware/authMiddleware");

// --------------------------------------------------
// Authentication API health check
// GET /api/auth
// --------------------------------------------------

router.get("/", (req, res) => {
    return res.status(200).json({
        success: true,
        message: "NammaCivic Authentication API is working!"
    });
});

// --------------------------------------------------
// Common login function for Admin and Officer
// --------------------------------------------------

const staffLogin = async (req, res, requiredRole) => {
    try {
        const { email, password } = req.body || {};

        // 1. Validate input
        if (
            typeof email !== "string" ||
            !email.trim() ||
            typeof password !== "string" ||
            !password
        ) {
            return res.status(400).json({
                success: false,
                message: "Email and password are required."
            });
        }

        const loginEmail = email.trim().toLowerCase();

        // 2. Find user with the requested role
        const user = await User.findOne({
            email: loginEmail,
            role: requiredRole
        });

        if (!user) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password."
            });
        }

        // 3. Verify password
        const passwordMatch = await comparePassword(
            password,
            user.password
        );

        if (!passwordMatch) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password."
            });
        }

        // 4. Check account activation
        if (user.isActive === false) {
            return res.status(403).json({
                success: false,
                message: "Your account is inactive. Please contact support."
            });
        }

        // 5. Check JWT configuration
        if (!process.env.JWT_SECRET) {
            console.error("JWT_SECRET is not configured.");

            return res.status(500).json({
                success: false,
                message: "Authentication configuration error."
            });
        }

        // 6. Generate JWT
        const token = jwt.sign(
            {
                id: user._id.toString(),
                role: user.role
            },
            process.env.JWT_SECRET,
            {
                expiresIn: "24h"
            }
        );

        // 7. Return account details without password
        return res.status(200).json({
            success: true,
            message: `${
                requiredRole === "super_admin"
                    ? "Super Admin"
                    : requiredRole === "admin"
                        ? "Admin"
                        : "Officer"
            } login successful!`,
            data: {
                user: {
                    id: user._id,
                    fullName: user.fullName,
                    email: user.email,
                    mobile: user.mobile,
                    role: user.role,
                    locality: user.locality
                },
                token
            }
        });

    } catch (error) {
        console.error(
            `${requiredRole} login error:`,
            error.message
        );

        return res.status(500).json({
            success: false,
            message: "An internal server error occurred."
        });
    }
};


// Super Admin Login API
router.post("/super-admin/login", (req, res) => {
    return staffLogin(req, res, "super_admin");
});

// Admin Login API
router.post("/admin/login", (req, res) => {
    return staffLogin(req, res, "admin");
});

// Officer Login API
router.post("/officer/login", (req, res) => {
    return staffLogin(req, res, "officer");
});


 // Create Admin Account (Super Admin only)
router.post(
    "/admin/create",
    verifyToken,
    authorizeRoles("super_admin"),
    async (req, res) => {
        try {
            const {
                fullName,
                email,
                mobile,
                password,
                address,
                locality,
                preferredLanguage
            } = req.body || {};

            // 1. Validate required fields
            if (
                typeof fullName !== "string" ||
                !fullName.trim() ||
                typeof email !== "string" ||
                !email.trim() ||
                typeof mobile !== "string" ||
                !mobile.trim() ||
                typeof password !== "string" ||
                !password ||
                typeof address !== "string" ||
                !address.trim() ||
                typeof locality !== "string" ||
                !locality.trim() ||
                typeof preferredLanguage !== "string" ||
                !preferredLanguage.trim()
            ) {
                return res.status(400).json({
                    success: false,
                    message: "All fields are required and must have valid values."
                });
            }
            // 2. Normalize and validate email
            const normalizedEmail = email.trim().toLowerCase();
            const normalizedMobile = mobile.trim();

            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            const mobileRegex = /^[6-9]\d{9}$/;

            if (!emailRegex.test(normalizedEmail)) {
                return res.status(400).json({
                    success: false,
                    message: "Please enter a valid email address."
                });
            }

            if (!mobileRegex.test(normalizedMobile)) {
                return res.status(400).json({
                    success: false,
                    message: "Please enter a valid 10-digit Indian mobile number."
                });
            }

            // 3. Validate password strength
            if (
                typeof password !== "string" ||
                password.length < 8 ||
                !/[A-Z]/.test(password) ||
                !/[a-z]/.test(password) ||
                !/[0-9]/.test(password) ||
                !/[^A-Za-z0-9]/.test(password)
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Password must contain at least 8 characters, uppercase, lowercase, number and special character."
                });
            }

            // 4. Validate preferred language
            if (!["English", "Kannada"].includes(preferredLanguage)) {
                return res.status(400).json({
                    success: false,
                    message: "Preferred language must be English or Kannada."
                });
            }

            // 5. Check for duplicate email or mobile
            const existingUser = await User.findOne({
                $or: [
                    { email: normalizedEmail },
                    { mobile: normalizedMobile }
                ]
            });

            if (existingUser) {
                return res.status(409).json({
                    success: false,
                    message: "An account with this email or mobile number already exists."
                });
            }

            // 6. Hash initial password
            const hashedPassword = await hashPassword(password);

            // 7. Create Admin account
            const admin = await User.create({
                fullName: fullName.trim(),
                email: normalizedEmail,
                mobile: normalizedMobile,
                password: hashedPassword,
                role: "admin",
                address: address.trim(),
                locality: locality.trim(),
                preferredLanguage,
                isEmailVerified: false,
                isMobileVerified: false,
                isActive: true
            });

            // 8. Send safe response (never return password)
            return res.status(201).json({
                success: true,
                message: "Admin account created successfully!",
                data: {
                    id: admin._id,
                    fullName: admin.fullName,
                    email: admin.email,
                    mobile: admin.mobile,
                    role: admin.role,
                    locality: admin.locality,
                    isActive: admin.isActive
                }
            });

        } catch (error) {
            // Handle duplicate key errors, including simultaneous requests
            if (error.code === 11000) {
                return res.status(409).json({
                    success: false,
                    message: "Email or mobile number is already registered."
                });
            }

            console.error("Admin creation error:", error.message);

            return res.status(500).json({
                success: false,
                message: "An internal server error occurred."
            });
        }
    }
);


// Create Officer Account (Admin only)

// Create Officer Account (Admin only)
router.post(
    "/officer/create",
    verifyToken,
    authorizeRoles("admin"),
    async (req, res) => {
        try {
            const {
                fullName,
                email,
                mobile,
                password,
                address,
                locality,
                preferredLanguage
            } = req.body || {};

            // 1. Validate required fields and data types
            if (
                typeof fullName !== "string" ||
                !fullName.trim() ||
                typeof email !== "string" ||
                !email.trim() ||
                typeof mobile !== "string" ||
                !mobile.trim() ||
                typeof password !== "string" ||
                !password ||
                typeof address !== "string" ||
                !address.trim() ||
                typeof locality !== "string" ||
                !locality.trim() ||
                typeof preferredLanguage !== "string" ||
                !preferredLanguage.trim()
            ) {
                return res.status(400).json({
                    success: false,
                    message: "All fields are required and must have valid values."
                });
            }

            // 2. Normalize email and mobile
            const normalizedEmail = email.trim().toLowerCase();
            const normalizedMobile = mobile.trim();

            // 3. Validate email
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

            if (!emailRegex.test(normalizedEmail)) {
                return res.status(400).json({
                    success: false,
                    message: "Please enter a valid email address."
                });
            }

            // 4. Validate Indian mobile number
            const mobileRegex = /^[6-9]\d{9}$/;

            if (!mobileRegex.test(normalizedMobile)) {
                return res.status(400).json({
                    success: false,
                    message: "Please enter a valid 10-digit Indian mobile number."
                });
            }

            // 5. Validate password strength
            if (
                password.length < 8 ||
                !/[A-Z]/.test(password) ||
                !/[a-z]/.test(password) ||
                !/[0-9]/.test(password) ||
                !/[^A-Za-z0-9]/.test(password)
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Password must contain at least 8 characters, uppercase, lowercase, number and special character."
                });
            }

            // 6. Validate preferred language
            if (!["English", "Kannada"].includes(preferredLanguage)) {
                return res.status(400).json({
                    success: false,
                    message: "Preferred language must be English or Kannada."
                });
            }

            // 7. Check duplicate email or mobile
            const existingUser = await User.findOne({
                $or: [
                    { email: normalizedEmail },
                    { mobile: normalizedMobile }
                ]
            });

            if (existingUser) {
                return res.status(409).json({
                    success: false,
                    message: "An account with this email or mobile number already exists."
                });
            }

            // 8. Hash initial password
            const hashedPassword = await hashPassword(password);

            // 9. Create Officer account
            const officer = await User.create({
                fullName: fullName.trim(),
                email: normalizedEmail,
                mobile: normalizedMobile,
                password: hashedPassword,
                role: "officer",
                address: address.trim(),
                locality: locality.trim(),
                preferredLanguage,
                isEmailVerified: false,
                isMobileVerified: false,
                isActive: true
            });

            // 10. Return safe response
            return res.status(201).json({
                success: true,
                message: "Officer account created successfully!",
                data: {
                    id: officer._id,
                    fullName: officer.fullName,
                    email: officer.email,
                    mobile: officer.mobile,
                    role: officer.role,
                    locality: officer.locality,
                    isActive: officer.isActive
                }
            });

        } catch (error) {
            // Handle duplicate database records
            if (error.code === 11000) {
                return res.status(409).json({
                    success: false,
                    message: "Email or mobile number is already registered."
                });
            }

            console.error("Officer creation error:", error.message);

            return res.status(500).json({
                success: false,
                message: "An internal server error occurred."
            });
        }
    }
);
 // Get logged-in staff profile
router.get(
    "/me",
    verifyToken,
    authorizeRoles("super_admin", "admin", "officer"),
    async (req, res) => {
        try {
            const user = await User.findById(req.user.id)
                .select(
                    "fullName email mobile role address locality preferredLanguage isActive createdAt"
                );

            if (!user) {
                return res.status(404).json({
                    success: false,
                    message: "Staff account not found."
                });
            }

            return res.status(200).json({
                success: true,
                message: "Staff profile retrieved successfully.",
                data: {
                    user
                }
            });

        } catch (error) {
            console.error("Staff profile error:", error.message);

            return res.status(500).json({
                success: false,
                message: "An internal server error occurred."
            });
        }
    }
);


 // Change logged-in staff password
router.put(
    "/change-password",
    verifyToken,
    authorizeRoles("super_admin", "admin", "officer"),
    async (req, res) => {
        try {
            const {
                currentPassword,
                newPassword,
                confirmPassword
            } = req.body || {};

            // 1. Validate input
            if (
                typeof currentPassword !== "string" ||
                !currentPassword ||
                typeof newPassword !== "string" ||
                !newPassword ||
                typeof confirmPassword !== "string" ||
                !confirmPassword
            ) {
                return res.status(400).json({
                    success: false,
                    message: "All password fields are required."
                });
            }

            // 2. Check new password confirmation
            if (newPassword !== confirmPassword) {
                return res.status(400).json({
                    success: false,
                    message: "New password and confirmation do not match."
                });
            }

            // 3. Validate new password strength
            if (
                newPassword.length < 8 ||
                !/[A-Z]/.test(newPassword) ||
                !/[a-z]/.test(newPassword) ||
                !/[0-9]/.test(newPassword) ||
                !/[^A-Za-z0-9]/.test(newPassword)
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Password must contain at least 8 characters, uppercase, lowercase, number and special character."
                });
            }

            // 4. Find logged-in staff account
            const user = await User.findById(req.user.id);

            if (!user) {
                return res.status(404).json({
                    success: false,
                    message: "Staff account not found."
                });
            }

            // 5. Verify current password
            const passwordMatch = await comparePassword(
                currentPassword,
                user.password
            );

            if (!passwordMatch) {
                return res.status(401).json({
                    success: false,
                    message: "Current password is incorrect."
                });
            }

            // 6. Prevent reusing the current password
            if (currentPassword === newPassword) {
                return res.status(400).json({
                    success: false,
                    message: "New password must be different from the current password."
                });
            }

            // 7. Hash and save new password
            user.password = await hashPassword(newPassword);

            await user.save();

            // 8. Return success response
            return res.status(200).json({
                success: true,
                message: "Password changed successfully. Please login again."
            });

        } catch (error) {
            console.error("Staff password change error:", error.message);

            return res.status(500).json({
                success: false,
                message: "An internal server error occurred."
            });
        }
    }
);


 // Activate or deactivate a staff account
router.patch(
    "/staff/:userId/status",
    verifyToken,
    authorizeRoles("super_admin", "admin"),
    async (req, res) => {
        try {
            const { userId } = req.params;
            const { isActive } = req.body || {};

            // 1. Validate account ID
            if (!mongoose.Types.ObjectId.isValid(userId)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid staff account ID."
                });
            }

            // 2. Validate status
            if (typeof isActive !== "boolean") {
                return res.status(400).json({
                    success: false,
                    message: "isActive must be true or false."
                });
            }

            // 3. Prevent changing own account status
            if (userId === req.user.id) {
                return res.status(403).json({
                    success: false,
                    message: "You cannot change your own account status."
                });
            }

            // 4. Find target account
            const targetUser = await User.findById(userId);

            if (!targetUser) {
                return res.status(404).json({
                    success: false,
                    message: "Staff account not found."
                });
            }

            // 5. Prevent modifying Super Admin accounts
            if (targetUser.role === "super_admin") {
                return res.status(403).json({
                    success: false,
                    message: "Super Admin accounts cannot be modified through this API."
                });
            }

            // 6. Admin can manage Officers only
            if (
                req.user.role === "admin" &&
                targetUser.role !== "officer"
            ) {
                return res.status(403).json({
                    success: false,
                    message: "Admins can manage Officer accounts only."
                });
            }

            // 7. Super Admin can manage Admins and Officers
            if (
                req.user.role === "super_admin" &&
                !["admin", "officer"].includes(targetUser.role)
            ) {
                return res.status(403).json({
                    success: false,
                    message: "You cannot modify this account."
                });
            }

            // 8. Update account status
            targetUser.isActive = isActive;
            await targetUser.save();

            return res.status(200).json({
                success: true,
                message: isActive
                    ? "Staff account activated successfully."
                    : "Staff account deactivated successfully.",
                data: {
                    id: targetUser._id,
                    fullName: targetUser.fullName,
                    role: targetUser.role,
                    isActive: targetUser.isActive
                }
            });

        } catch (error) {
            console.error("Staff status update error:", error.message);

            return res.status(500).json({
                success: false,
                message: "An internal server error occurred."
            });
        }
    }
);


 // List staff accounts
router.get(
    "/staff",
    verifyToken,
    authorizeRoles("super_admin", "admin"),
    async (req, res) => {
        try {
            const {
                role,
                locality,
                isActive,
                page = 1,
                limit = 10
            } = req.query;

            // 1. Validate pagination
            const pageNumber = Number(page);
            const limitNumber = Number(limit);

            if (
                !Number.isInteger(pageNumber) ||
                !Number.isInteger(limitNumber) ||
                pageNumber < 1 ||
                limitNumber < 1 ||
                limitNumber > 100
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid page or limit. Limit must be between 1 and 100."
                });
            }

            // 2. Build role filter
            const allowedRoles =
                req.user.role === "super_admin"
                    ? ["admin", "officer"]
                    : ["officer"];

            if (role && !allowedRoles.includes(role)) {
                return res.status(403).json({
                    success: false,
                    message: "You are not allowed to view this role."
                });
            }

            const filter = {
                role: role ? role : { $in: allowedRoles }
            };

            // 3. Locality filter
            if (locality) {
                if (typeof locality !== "string" || !locality.trim()) {
                    return res.status(400).json({
                        success: false,
                        message: "Invalid locality filter."
                    });
                }

                filter.locality = locality.trim();
            }

            // 4. Account status filter
            if (isActive !== undefined) {
                if (!["true", "false"].includes(isActive)) {
                    return res.status(400).json({
                        success: false,
                        message: "isActive must be true or false."
                    });
                }

                filter.isActive = isActive === "true";
            }

            // 5. Calculate pagination
            const skip = (pageNumber - 1) * limitNumber;

            // 6. Retrieve staff accounts
            const [staff, total] = await Promise.all([
                User.find(filter)
                    .select(
                        "fullName email mobile role locality isActive createdAt"
                    )
                    .sort({ createdAt: -1 })
                    .skip(skip)
                    .limit(limitNumber),

                User.countDocuments(filter)
            ]);

            return res.status(200).json({
                success: true,
                message: "Staff accounts retrieved successfully.",
                data: {
                    staff,
                    pagination: {
                        total,
                        page: pageNumber,
                        limit: limitNumber,
                        totalPages: Math.ceil(total / limitNumber)
                    }
                }
            });

        } catch (error) {
            console.error("Staff listing error:", error.message);

            return res.status(500).json({
                success: false,
                message: "An internal server error occurred."
            });
        }
    }
);


 // Get individual staff account details
router.get(
    "/staff/:userId",
    verifyToken,
    authorizeRoles("super_admin", "admin"),
    async (req, res) => {
        try {
            const { userId } = req.params;

            // 1. Validate account ID
            if (!mongoose.Types.ObjectId.isValid(userId)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid staff account ID."
                });
            }

            // 2. Find staff account
            const staff = await User.findById(userId).select(
                "fullName email mobile role address locality preferredLanguage isActive createdAt updatedAt"
            );

            if (!staff) {
                return res.status(404).json({
                    success: false,
                    message: "Staff account not found."
                });
            }

            // 3. Prevent Admin from viewing non-Officer accounts
            if (
                req.user.role === "admin" &&
                staff.role !== "officer"
            ) {
                return res.status(403).json({
                    success: false,
                    message: "Admins can view Officer accounts only."
                });
            }

            // 4. Prevent viewing Super Admin accounts
            if (staff.role === "super_admin") {
                return res.status(403).json({
                    success: false,
                    message: "Super Admin account details cannot be accessed through this API."
                });
            }

            return res.status(200).json({
                success: true,
                message: "Staff account details retrieved successfully.",
                data: {
                    staff
                }
            });

        } catch (error) {
            console.error("Staff details error:", error.message);

            return res.status(500).json({
                success: false,
                message: "An internal server error occurred."
            });
        }
    }
);


 // Update staff account details
router.patch(
    "/staff/:userId",
    verifyToken,
    authorizeRoles("super_admin", "admin"),
    async (req, res) => {
        try {
            const { userId } = req.params;

            const {
                fullName,
                email,
                mobile,
                address,
                preferredLanguage
            } = req.body || {};

            // 1. Validate account ID
            if (!mongoose.Types.ObjectId.isValid(userId)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid staff account ID."
                });
            }

            // 2. Check whether any editable field was provided
            const updates = {};

            if (fullName !== undefined) {
                if (
                    typeof fullName !== "string" ||
                    !fullName.trim()
                ) {
                    return res.status(400).json({
                        success: false,
                        message: "Please provide a valid full name."
                    });
                }

                updates.fullName = fullName.trim();
            }

            if (email !== undefined) {
                if (typeof email !== "string") {
                    return res.status(400).json({
                        success: false,
                        message: "Invalid email address."
                    });
                }

                const normalizedEmail = email.trim().toLowerCase();
                const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

                if (!emailRegex.test(normalizedEmail)) {
                    return res.status(400).json({
                        success: false,
                        message: "Please provide a valid email address."
                    });
                }

                updates.email = normalizedEmail;
            }

            if (mobile !== undefined) {
                if (typeof mobile !== "string") {
                    return res.status(400).json({
                        success: false,
                        message: "Invalid mobile number."
                    });
                }

                const normalizedMobile = mobile.trim();
                const mobileRegex = /^[6-9]\d{9}$/;

                if (!mobileRegex.test(normalizedMobile)) {
                    return res.status(400).json({
                        success: false,
                        message: "Please provide a valid 10-digit Indian mobile number."
                    });
                }

                updates.mobile = normalizedMobile;
            }

            if (address !== undefined) {
                if (
                    typeof address !== "string" ||
                    !address.trim()
                ) {
                    return res.status(400).json({
                        success: false,
                        message: "Please provide a valid address."
                    });
                }

                updates.address = address.trim();
            }

            if (preferredLanguage !== undefined) {
                if (!["English", "Kannada"].includes(preferredLanguage)) {
                    return res.status(400).json({
                        success: false,
                        message: "Preferred language must be English or Kannada."
                    });
                }

                updates.preferredLanguage = preferredLanguage;
            }

            if (Object.keys(updates).length === 0) {
                return res.status(400).json({
                    success: false,
                    message: "No valid update fields provided."
                });
            }

            // 3. Find target staff account
            const staff = await User.findById(userId);

            if (!staff) {
                return res.status(404).json({
                    success: false,
                    message: "Staff account not found."
                });
            }

            // 4. Prevent editing Super Admin accounts
            if (staff.role === "super_admin") {
                return res.status(403).json({
                    success: false,
                    message: "Super Admin accounts cannot be modified through this API."
                });
            }

            // 5. Admin can update Officer accounts only
            if (
                req.user.role === "admin" &&
                staff.role !== "officer"
            ) {
                return res.status(403).json({
                    success: false,
                    message: "Admins can update Officer accounts only."
                });
            }

            // 6. Check duplicate email/mobile
            if (updates.email || updates.mobile) {
                const duplicateConditions = [];

                if (updates.email) {
                    duplicateConditions.push({
                        email: updates.email
                    });
                }

                if (updates.mobile) {
                    duplicateConditions.push({
                        mobile: updates.mobile
                    });
                }

                const existingUser = await User.findOne({
                    _id: { $ne: staff._id },
                    $or: duplicateConditions
                });

                if (existingUser) {
                    return res.status(409).json({
                        success: false,
                        message: "Email or mobile number is already registered."
                    });
                }
            }

            // 7. Apply permitted updates
            Object.assign(staff, updates);

            await staff.save();

            // 8. Return updated account details
            return res.status(200).json({
                success: true,
                message: "Staff account updated successfully.",
                data: {
                    id: staff._id,
                    fullName: staff.fullName,
                    email: staff.email,
                    mobile: staff.mobile,
                    role: staff.role,
                    address: staff.address,
                    locality: staff.locality,
                    preferredLanguage: staff.preferredLanguage,
                    isActive: staff.isActive
                }
            });

        } catch (error) {
            if (error.code === 11000) {
                return res.status(409).json({
                    success: false,
                    message: "Email or mobile number is already registered."
                });
            }

            console.error("Staff update error:", error.message);

            return res.status(500).json({
                success: false,
                message: "An internal server error occurred."
            });
        }
    }
);


module.exports = router;
