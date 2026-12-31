
const mongoose = require("mongoose");

const Complaint = require("../models/Complaint");
const ComplaintAccess = require("../models/ComplaintAccess");
const Locality = require("../models/Locality");
const Department = require("../models/Department");

const getUserId = (req) => {
    return req.user?.id || req.user?._id;
};

const isValidId = (id) => {
    return mongoose.Types.ObjectId.isValid(id);
};

const getDateFilter = (query) => {
    const filter = {};

    if (query.startDate || query.endDate) {
        filter.createdAt = {};

        if (query.startDate) {
            const startDate = new Date(query.startDate);

            if (Number.isNaN(startDate.getTime())) {
                throw new Error("Invalid start date.");
            }

            startDate.setHours(0, 0, 0, 0);
            filter.createdAt.$gte = startDate;
        }

        if (query.endDate) {
            const endDate = new Date(query.endDate);

            if (Number.isNaN(endDate.getTime())) {
                throw new Error("Invalid end date.");
            }

            endDate.setHours(23, 59, 59, 999);
            filter.createdAt.$lte = endDate;
        }

        if (
            filter.createdAt.$gte &&
            filter.createdAt.$lte &&
            filter.createdAt.$gte > filter.createdAt.$lte
        ) {
            throw new Error("Start date cannot be after end date.");
        }
    }

    return filter;
};

// 1. CITIZEN DASHBOARD
const getCitizenDashboard = async (req, res) => {
    try {
        const citizenId = getUserId(req);

        if (!citizenId || !isValidId(citizenId)) {
            return res.status(401).json({
                message: "Invalid citizen authentication."
            });
        }

        const accessRecords = await ComplaintAccess.find({
            citizen: citizenId
        }).select("complaint");

        const complaintIds = accessRecords.map(
            (record) => record.complaint
        );

        const complaints = await Complaint.find({
            _id: { $in: complaintIds }
        }).select(
            "complaintId title category locality status publicationStatus priority createdAt sla.dueAt resolution.resolvedAt"
        ).populate("locality", "name code");

        const stats = {
            total: complaints.length,
            submitted: 0,
            underReview: 0,
            assigned: 0,
            inProgress: 0,
            resolved: 0,
            closed: 0,
            rejected: 0,
            overdue: 0
        };

        const currentDate = new Date();

        complaints.forEach((complaint) => {
            switch (complaint.status) {
                case "Submitted":
                    stats.submitted++;
                    break;
                case "Under Review":
                    stats.underReview++;
                    break;
                case "Assigned":
                    stats.assigned++;
                    break;
                case "In Progress":
                    stats.inProgress++;
                    break;
                case "Resolved":
                    stats.resolved++;
                    break;
                case "Closed":
                    stats.closed++;
                    break;
                case "Rejected":
                    stats.rejected++;
                    break;
                default:
                    break;
            }

            if (
                complaint.sla?.dueAt &&
                complaint.sla.dueAt < currentDate &&
                !["Resolved", "Closed", "Rejected"].includes(
                    complaint.status
                )
            ) {
                stats.overdue++;
            }
        });

        return res.status(200).json({
            message: "Citizen dashboard retrieved successfully.",
            stats,
            complaints
        });
    } catch (error) {
        console.error("Citizen dashboard error:", error);

        return res.status(500).json({
            message: error.message || "Unable to retrieve citizen dashboard."
        });
    }
};

// 2. OFFICER DASHBOARD
const getOfficerDashboard = async (req, res) => {
    try {
        const officerId = getUserId(req);

        if (!officerId || !isValidId(officerId)) {
            return res.status(401).json({
                message: "Invalid officer authentication."
            });
        }

        const dateFilter = getDateFilter(req.query);

        const baseFilter = {
            assignedOfficer: officerId,
            publicationStatus: "Approved",
            ...dateFilter
        };

        const [
            total,
            assigned,
            inProgress,
            resolved,
            closed,
            overdue,
            complaints
        ] = await Promise.all([
            Complaint.countDocuments(baseFilter),

            Complaint.countDocuments({
                ...baseFilter,
                status: "Assigned"
            }),

            Complaint.countDocuments({
                ...baseFilter,
                status: "In Progress"
            }),

            Complaint.countDocuments({
                ...baseFilter,
                status: "Resolved"
            }),

            Complaint.countDocuments({
                ...baseFilter,
                status: "Closed"
            }),

            Complaint.countDocuments({
                ...baseFilter,
                status: { $in: ["Assigned", "In Progress"] },
                "sla.dueAt": { $lt: new Date() }
            }),

            Complaint.find(baseFilter)
                .populate("locality", "name code")
                .populate("assignedDepartment", "name code")
                .sort({ createdAt: -1 })
                .limit(100)
        ]);

        return res.status(200).json({
            message: "Officer dashboard retrieved successfully.",
            stats: {
                total,
                assigned,
                inProgress,
                resolved,
                closed,
                overdue
            },
            complaints
        });
    } catch (error) {
        console.error("Officer dashboard error:", error);

        return res.status(500).json({
            message: error.message || "Unable to retrieve officer dashboard."
        });
    }
};

// 3. ADMIN DASHBOARD
const getAdminDashboard = async (req, res) => {
    try {
        const dateFilter = getDateFilter(req.query);

        const baseFilter = {
            ...dateFilter
        };

        const [
            total,
            pendingApproval,
            approved,
            rejected,
            submitted,
            underReview,
            assigned,
            inProgress,
            resolved,
            closed,
            overdue,
            localityReport,
            departmentReport,
            categoryReport
        ] = await Promise.all([
            Complaint.countDocuments(baseFilter),

            Complaint.countDocuments({
                ...baseFilter,
                publicationStatus: "Pending"
            }),

            Complaint.countDocuments({
                ...baseFilter,
                publicationStatus: "Approved"
            }),

            Complaint.countDocuments({
                ...baseFilter,
                publicationStatus: "Rejected"
            }),

            Complaint.countDocuments({
                ...baseFilter,
                status: "Submitted"
            }),

            Complaint.countDocuments({
                ...baseFilter,
                status: "Under Review"
            }),

            Complaint.countDocuments({
                ...baseFilter,
                status: "Assigned"
            }),

            Complaint.countDocuments({
                ...baseFilter,
                status: "In Progress"
            }),

            Complaint.countDocuments({
                ...baseFilter,
                status: "Resolved"
            }),

            Complaint.countDocuments({
                ...baseFilter,
                status: "Closed"
            }),

            Complaint.countDocuments({
                ...baseFilter,
                publicationStatus: "Approved",
                status: { $in: ["Assigned", "In Progress"] },
                "sla.dueAt": { $lt: new Date() }
            }),

            Complaint.aggregate([
                { $match: baseFilter },
                {
                    $group: {
                        _id: "$locality",
                        total: { $sum: 1 },
                        resolved: {
                            $sum: {
                                $cond: [
                                    { $in: ["$status", ["Resolved", "Closed"]] },
                                    1,
                                    0
                                ]
                            }
                        }
                    }
                },
                { $sort: { total: -1 } }
            ]),

            Complaint.aggregate([
                { $match: baseFilter },
                {
                    $group: {
                        _id: "$assignedDepartment",
                        total: { $sum: 1 },
                        resolved: {
                            $sum: {
                                $cond: [
                                    { $in: ["$status", ["Resolved", "Closed"]] },
                                    1,
                                    0
                                ]
                            }
                        }
                    }
                },
                { $sort: { total: -1 } }
            ]),

            Complaint.aggregate([
                { $match: baseFilter },
                {
                    $group: {
                        _id: "$category",
                        total: { $sum: 1 }
                    }
                },
                { $sort: { total: -1 } }
            ])
        ]);

        const localityIds = localityReport
            .map((item) => item._id)
            .filter(Boolean);

        const departmentIds = departmentReport
            .map((item) => item._id)
            .filter(Boolean);

        const [localities, departments] = await Promise.all([
            Locality.find({
                _id: { $in: localityIds }
            }).select("name code"),

            Department.find({
                _id: { $in: departmentIds }
            }).select("name code")
        ]);

        const localityMap = new Map(
            localities.map((item) => [
                item._id.toString(),
                item
            ])
        );

        const departmentMap = new Map(
            departments.map((item) => [
                item._id.toString(),
                item
            ])
        );

        const formattedLocalityReport = localityReport.map((item) => ({
            locality: localityMap.get(item._id?.toString()) || null,
            total: item.total,
            resolved: item.resolved
        }));

        const formattedDepartmentReport = departmentReport.map((item) => ({
            department: departmentMap.get(item._id?.toString()) || null,
            total: item.total,
            resolved: item.resolved
        }));

        return res.status(200).json({
            message: "Admin dashboard retrieved successfully.",
            stats: {
                total,
                pendingApproval,
                approved,
                rejected,
                submitted,
                underReview,
                assigned,
                inProgress,
                resolved,
                closed,
                overdue
            },
            reports: {
                localityWise: formattedLocalityReport,
                departmentWise: formattedDepartmentReport,
                categoryWise: categoryReport
            }
        });
    } catch (error) {
        console.error("Admin dashboard error:", error);

        return res.status(500).json({
            message: error.message || "Unable to retrieve admin dashboard."
        });
    }
};

module.exports = {
    getCitizenDashboard,
    getOfficerDashboard,
    getAdminDashboard
};
