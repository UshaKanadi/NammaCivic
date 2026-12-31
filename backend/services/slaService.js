
const Complaint = require("../models/Complaint");
const ComplaintAccess = require("../models/ComplaintAccess");
const { createNotification } = require("../utils/notificationUtils");

// Check and process complaints that have exceeded their SLA deadline
const processOverdueComplaints = async () => {
    try {
        const currentDate = new Date();

        // Find approved complaints that are assigned or in progress
        const overdueComplaints = await Complaint.find({
            publicationStatus: "Approved",
            status: { $in: ["Assigned", "In Progress"] },
            "sla.dueAt": {
                $ne: null,
                $lte: currentDate
            },
            "sla.breachedAt": null
        });

        let processedCount = 0;

        for (const complaint of overdueComplaints) {
            // Record the SLA breach only once
            complaint.sla.breachedAt = currentDate;
            await complaint.save();

            // Notify the assigned officer
            if (complaint.assignedOfficer) {
                await createNotification({
                    recipient: complaint.assignedOfficer,
                    complaint: complaint._id,
                    type: "sla_overdue",
                    title: "Complaint SLA overdue",
                    message: `Complaint ${complaint.complaintId} has exceeded its 15-day resolution deadline.`
                });
            }

            // Find the citizen who privately owns this complaint
            const complaintAccessRecords = await ComplaintAccess.find({
                complaint: complaint._id
            }).select("citizen");

            // Notify the complaint-owning citizen
            for (const accessRecord of complaintAccessRecords) {
                await createNotification({
                    recipient: accessRecord.citizen,
                    complaint: complaint._id,
                    type: "sla_overdue",
                    title: "Complaint resolution delayed",
                    message: `Your complaint ${complaint.complaintId} has exceeded its 15-day resolution deadline.`
                });
            }

            processedCount++;
        }

        return {
            success: true,
            processedCount,
            message: `${processedCount} overdue complaint(s) processed.`
        };
    } catch (error) {
        console.error("SLA processing error:", error);
        throw error;
    }
};

module.exports = {
    processOverdueComplaints
};
