const mongoose = require("mongoose");

const complaintAccessSchema = new mongoose.Schema(
    {
        citizen: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        complaint: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Complaint",
            required: true
        },

        // Hashed private tracking token, if token-based
        // access is needed in the future.
        trackingTokenHash: {
            type: String,
            default: null,
            select: false
        }
    },
    {
        timestamps: true
    }
);

// A citizen should have only one access record per complaint.
complaintAccessSchema.index(
    {
        citizen: 1,
        complaint: 1
    },
    {
        unique: true
    }
);

// Efficient citizen dashboard queries.
complaintAccessSchema.index({
    citizen: 1,
    createdAt: -1
});

// Efficient private complaint access checks.
complaintAccessSchema.index({
    complaint: 1
});

module.exports = mongoose.model(
    "ComplaintAccess",
    complaintAccessSchema
);