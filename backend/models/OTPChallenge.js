
const mongoose = require("mongoose");

const otpChallengeSchema = new mongoose.Schema(
    {
        pendingRegistration: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "PendingRegistration",
            required: true
        },

        channel: {
            type: String,
            enum: ["email", "sms"],
            required: true
        },

        otpHash: {
            type: String,
            required: true
        },

        // OTP itself expires after 5 minutes.
        expiresAt: {
            type: Date,
            required: true
        },

        // Keep the record until its pending registration expires.
        cleanupAt: {
            type: Date,
            required: true
        },

        attempts: {
            type: Number,
            default: 0
        },

        isUsed: {
            type: Boolean,
            default: false
        },

        lastSentAt: {
            type: Date,
            default: Date.now
        }
    },
    {
        timestamps: true
    }
);

// One challenge per registration and channel.
otpChallengeSchema.index(
    { pendingRegistration: 1, channel: 1 },
    { unique: true }
);

// Delete challenge when the pending registration expires.
otpChallengeSchema.index(
    { cleanupAt: 1 },
    { expireAfterSeconds: 0 }
);

module.exports = mongoose.model(
    "OTPChallenge",
    otpChallengeSchema
);
