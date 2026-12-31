const mongoose = require("mongoose");

const complaintCounterSchema = new mongoose.Schema(
    {
        // City-specific complaint ID prefix
        prefix: {
            type: String,
            required: true,
            default: "NC-KLB"
        },

        // Complaint registration year
        year: {
            type: Number,
            required: true
        },

        // Latest sequential complaint number
        sequence: {
            type: Number,
            required: true,
            default: 0,
            min: 0
        }
    },
    {
        timestamps: true
    }
);

// Each prefix and year combination must be unique
complaintCounterSchema.index(
    {
        prefix: 1,
        year: 1
    },
    {
        unique: true
    }
);

module.exports = mongoose.model(
    "ComplaintCounter",
    complaintCounterSchema
);