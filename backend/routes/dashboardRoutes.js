
const express = require("express");

const router = express.Router();

const {
    verifyToken,
    authorizeRoles
} = require("../middleware/authMiddleware");

const {
    getCitizenDashboard,
    getOfficerDashboard,
    getAdminDashboard
} = require("../controllers/dashboardController");

// CITIZEN DASHBOARD
router.get(
    "/citizen",
    verifyToken,
    authorizeRoles("citizen"),
    getCitizenDashboard
);

// OFFICER DASHBOARD
router.get(
    "/officer",
    verifyToken,
    authorizeRoles("officer"),
    getOfficerDashboard
);

// ADMIN DASHBOARD
router.get(
    "/admin",
    verifyToken,
    authorizeRoles("admin", "super_admin"),
    getAdminDashboard
);

module.exports = router;
