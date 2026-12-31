
const mongoose = require("mongoose");

const localitySchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true
        },

        code: {
            type: String,
            required: true,
            uppercase: true,
            trim: true,
            unique: true
        },

        city: {
            type: String,
            required: true,
            trim: true,
            default: "Kalaburagi"
        },

        description: {
            type: String,
            trim: true,
            maxlength: 500,
            default: ""
        },

        isActive: {
            type: Boolean,
            default: true
        },

        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },
        // One responsible officer per locality
        assignedOfficer: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        default: null
    }
    },
    {
        timestamps: true
    }
);

// Prevent duplicate locality names within the same city
localitySchema.index(
    { name: 1, city: 1 },
    { unique: true }
);

// An officer can be assigned to only one locality
localitySchema.index(
    { assignedOfficer: 1 },
    {
        unique: true,
        partialFilterExpression: {
            assignedOfficer: { $type: "objectId" }
        }
    }
);

module.exports = mongoose.model(
    "Locality",
    localitySchema
);
