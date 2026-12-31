
const mongoose = require("mongoose");

const Notification = require("../models/Notification");

// Get logged-in user's ID
const getUserId = (req) => {
    return req.user?.id || req.user?._id;
};

// --------------------------------------------------
// 1. GET MY NOTIFICATIONS
// --------------------------------------------------

const getMyNotifications = async (req, res) => {
    try {
        const userId = getUserId(req);

        const page = Math.max(Number(req.query.page) || 1, 1);
        const limit = Math.min(
            Math.max(Number(req.query.limit) || 10, 1),
            50
        );

        const filter = {
            recipient: userId
        };

        if (req.query.isRead === "true") {
            filter.isRead = true;
        } else if (req.query.isRead === "false") {
            filter.isRead = false;
        }

        const [notifications, total, unreadCount] =
            await Promise.all([
                Notification.find(filter)
                    .populate(
                        "complaint",
                        "complaintId title status"
                    )
                    .sort({ createdAt: -1 })
                    .skip((page - 1) * limit)
                    .limit(limit),

                Notification.countDocuments(filter),

                Notification.countDocuments({
                    recipient: userId,
                    isRead: false
                })
            ]);

        return res.status(200).json({
            total,
            unreadCount,
            page,
            pages: Math.ceil(total / limit),
            notifications
        });
    } catch (error) {
        console.error("Get notifications error:", error);

        return res.status(500).json({
            message: "Unable to retrieve notifications."
        });
    }
};

// --------------------------------------------------
// 2. GET UNREAD NOTIFICATION COUNT
// --------------------------------------------------

const getUnreadNotificationCount = async (req, res) => {
    try {
        const userId = getUserId(req);

        const unreadCount = await Notification.countDocuments({
            recipient: userId,
            isRead: false
        });

        return res.status(200).json({
            unreadCount
        });
    } catch (error) {
        console.error("Unread notification count error:", error);

        return res.status(500).json({
            message: "Unable to retrieve unread notification count."
        });
    }
};

// --------------------------------------------------
// 3. MARK ONE NOTIFICATION AS READ
// --------------------------------------------------

const markNotificationAsRead = async (req, res) => {
    try {
        const userId = getUserId(req);
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                message: "Invalid notification ID."
            });
        }

        const notification = await Notification.findOne({
            _id: id,
            recipient: userId
        });

        if (!notification) {
            return res.status(404).json({
                message: "Notification not found."
            });
        }

        if (!notification.isRead) {
            notification.isRead = true;
            notification.readAt = new Date();

            await notification.save();
        }

        return res.status(200).json({
            message: "Notification marked as read.",
            notification
        });
    } catch (error) {
        console.error("Mark notification as read error:", error);

        return res.status(500).json({
            message: "Unable to mark notification as read."
        });
    }
};

// --------------------------------------------------
// 4. MARK ALL NOTIFICATIONS AS READ
// --------------------------------------------------

const markAllNotificationsAsRead = async (req, res) => {
    try {
        const userId = getUserId(req);

        const result = await Notification.updateMany(
            {
                recipient: userId,
                isRead: false
            },
            {
                $set: {
                    isRead: true,
                    readAt: new Date()
                }
            }
        );

        return res.status(200).json({
            message: "All notifications marked as read.",
            updatedCount: result.modifiedCount
        });
    } catch (error) {
        console.error("Mark all notifications as read error:", error);

        return res.status(500).json({
            message: "Unable to mark all notifications as read."
        });
    }
};

// --------------------------------------------------
// EXPORT CONTROLLERS
// --------------------------------------------------

module.exports = {
    getMyNotifications,
    getUnreadNotificationCount,
    markNotificationAsRead,
    markAllNotificationsAsRead
};
