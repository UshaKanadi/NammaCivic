const ComplaintCounter = require("../models/ComplaintCounter");

const generateComplaintId = async () => {
    const currentYear = new Date().getFullYear();
    const prefix = "NC-KLB";

    try {
        const counter = await ComplaintCounter.findOneAndUpdate(
            {
                prefix,
                year: currentYear
            },
            {
                $inc: {
                    sequence: 1
                }
            },
            {
                new: true,
                upsert: true,
                setDefaultsOnInsert: true
            }
        );

        const sequenceNumber = String(counter.sequence).padStart(5, "0");

        return `${prefix}-${currentYear}-${sequenceNumber}`;
    } catch (error) {
        // A concurrent first-time upsert may cause a duplicate-key error.
        if (error.code === 11000) {
            const counter = await ComplaintCounter.findOneAndUpdate(
                {
                    prefix,
                    year: currentYear
                },
                {
                    $inc: {
                        sequence: 1
                    }
                },
                {
                    new: true
                }
            );

            const sequenceNumber = String(counter.sequence).padStart(5, "0");

            return `${prefix}-${currentYear}-${sequenceNumber}`;
        }

        throw error;
    }
};

module.exports = generateComplaintId;