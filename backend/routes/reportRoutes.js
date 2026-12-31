
const express = require("express");

const router = express.Router();

const {
    verifyToken,
    authorizeRoles
} = require("../middleware/authMiddleware");

const {
    getComplaintReport,
    getLocalityReport,
    getDepartmentReport,
    getSLAReport
} = require("../controllers/reportController");

// All report APIs are restricted to Admin and Super Admin
router.use(
    verifyToken,
    authorizeRoles("admin", "super_admin")
);

// Overall complaint statistics
router.get("/complaints", getComplaintReport);

// Locality-wise complaint statistics
router.get("/localities", getLocalityReport);

// Department-wise complaint statistics
router.get("/departments", getDepartmentReport);

// SLA performance report
router.get("/sla", getSLAReport);

module.exports = router;
