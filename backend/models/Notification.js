const mongoose = require("mongoose");

const notificationSchema = new mongoose.Schema(
    {
        recipient: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true
        },

        complaint: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Complaint",
            default: null
        },

        type: {
            type: String,
            required: true,
            enum: [
                "complaint_submitted",
                "complaint_approved",
                "complaint_rejected",
                "complaint_assigned",
                "status_updated",
                "complaint_resolved",
                "complaint_closed",
                "reopening_requested",
                "complaint_reopened",
                "sla_reminder",
                "sla_overdue",
                "general"
            ]
        },

        title: {
            type: String,
            required: true,
            trim: true,
            maxlength: 150
        },

        message: {
            type: String,
            required: true,
            trim: true,
            maxlength: 1000
        },

        isRead: {
            type: Boolean,
            default: false
        },

        readAt: {
            type: Date,
            default: null
        }
    },
    {
        timestamps: true
    }
);

// Efficient notification retrieval for each user
notificationSchema.index({
    recipient: 1,
    isRead: 1,
    createdAt: -1
});

// Complaint-related notification lookup
notificationSchema.index({
    complaint: 1,
    createdAt: -1
});

module.exports = mongoose.model(
    "Notification",
    notificationSchema
);