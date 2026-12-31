
const express = require("express");

const router = express.Router();

const {
    verifyToken
} = require("../middleware/authMiddleware");

const {
    getMyNotifications,
    getUnreadNotificationCount,
    markNotificationAsRead,
    markAllNotificationsAsRead
} = require("../controllers/notificationController");

// All notification routes require login
router.use(verifyToken);

// Get logged-in user's notifications
router.get(
    "/",
    getMyNotifications
);

// Get unread notification count
router.get(
    "/unread-count",
    getUnreadNotificationCount
);

// Mark all notifications as read
router.patch(
    "/read-all",
    markAllNotificationsAsRead
);

// Mark one notification as read
router.patch(
    "/:id/read",
    markNotificationAsRead
);

module.exports = router;
