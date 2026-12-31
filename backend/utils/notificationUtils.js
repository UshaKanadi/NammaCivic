const Notification = require("../models/Notification");

// Create a notification for a user
const createNotification = async ({
    recipient,
    complaint = null,
    type,
    title,
    message
}) => {
    if (!recipient) {
        throw new Error("Notification recipient is required.");
    }

    if (!type || !title || !message) {
        throw new Error(
            "Notification type, title and message are required."
        );
    }

    const notification = await Notification.create({
        recipient,
        complaint,
        type,
        title,
        message
    });

    return notification;
};

// Create notifications for multiple users
const createBulkNotifications = async (
    recipients,
    notificationData
) => {
    if (!Array.isArray(recipients) || recipients.length === 0) {
        return [];
    }

    const notifications = recipients.map((recipient) => ({
        recipient,
        complaint: notificationData.complaint || null,
        type: notificationData.type,
        title: notificationData.title,
        message: notificationData.message
    }));

    return await Notification.insertMany(notifications);
};

module.exports = {
    createNotification,
    createBulkNotifications
};