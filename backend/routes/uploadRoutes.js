
const express = require("express");

const router = express.Router();

const {
  verifyToken,
  authorizeRoles,
} = require("../middleware/authMiddleware");

const handleComplaintImageUpload = require(
  "../middleware/uploadMiddleware"
);

const {
  uploadComplaintImages,
} = require("../controllers/uploadController");

// Only authenticated citizens can upload complaint images.
router.post(
  "/images",
  verifyToken,
  authorizeRoles("citizen"),
  handleComplaintImageUpload,
  uploadComplaintImages
);

module.exports = router;
