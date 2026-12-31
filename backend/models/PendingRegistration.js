
const mongoose = require("mongoose");

const pendingRegistrationSchema = new mongoose.Schema(
    {
        fullName: {
            type: String,
            required: true,
            trim: true
        },

        email: {
            type: String,
            required: true,
            lowercase: true,
            trim: true
        },

        mobile: {
            type: String,
            required: true,
            trim: true
        },

        password: {
            type: String,
            required: true
        },

        address: {
            type: String,
            required: true,
            trim: true
        },

        locality: {
            type: String,
            required: true,
            trim: true
        },

        preferredLanguage: {
            type: String,
            enum: ["English", "Kannada"],
            required: true
        },

        // Prevents simultaneous registration finalization.
        isFinalizing: {
            type: Boolean,
            default: false
        },

        // Pending registration expires after 30 minutes.
        expiresAt: {
            type: Date,
            required: true,
            index: {
                expires: 0
            }
        }
    },
    {
        timestamps: true
    }
);

// Prevent duplicate pending registrations.
pendingRegistrationSchema.index(
    { email: 1 },
    { unique: true }
);

pendingRegistrationSchema.index(
    { mobile: 1 },
    { unique: true }
);

module.exports = mongoose.model(
    "PendingRegistration",
    pendingRegistrationSchema
);
