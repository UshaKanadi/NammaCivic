
const Complaint = require("../models/Complaint");

// Validate and prepare date filters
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

// 1. OVERALL COMPLAINT REPORT
const getComplaintReport = async (req, res) => {
    try {
        const dateFilter = getDateFilter(req.query);

        const [
            total,
            publicationStats,
            statusStats,
            priorityStats,
            monthlyStats
        ] = await Promise.all([
            Complaint.countDocuments(dateFilter),

            Complaint.aggregate([
                { $match: dateFilter },
                {
                    $group: {
                        _id: "$publicationStatus",
                        count: { $sum: 1 }
                    }
                }
            ]),

            Complaint.aggregate([
                { $match: dateFilter },
                {
                    $group: {
                        _id: "$status",
                        count: { $sum: 1 }
                    }
                }
            ]),

            Complaint.aggregate([
                { $match: dateFilter },
                {
                    $group: {
                        _id: "$priority",
                        count: { $sum: 1 }
                    }
                }
            ]),

            Complaint.aggregate([
                { $match: dateFilter },
                {
                    $group: {
                        _id: {
                            year: { $year: "$createdAt" },
                            month: { $month: "$createdAt" }
                        },
                        total: { $sum: 1 }
                    }
                },
                { $sort: { "_id.year": 1, "_id.month": 1 } }
            ])
        ]);

        return res.status(200).json({
            message: "Complaint report generated successfully.",
            total,
            publicationStats,
            statusStats,
            priorityStats,
            monthlyStats
        });
    } catch (error) {
        console.error("Complaint report error:", error);

        return res.status(400).json({
            message: error.message || "Unable to generate complaint report."
        });
    }
};

// 2. LOCALITY-WISE REPORT
const getLocalityReport = async (req, res) => {
    try {
        const dateFilter = getDateFilter(req.query);

        const report = await Complaint.aggregate([
            { $match: dateFilter },
            {
                $group: {
                    _id: "$locality",
                    total: { $sum: 1 },
                    pending: {
                        $sum: {
                            $cond: [
                                {
                                    $in: [
                                        "$status",
                                        ["Submitted", "Under Review", "Assigned", "In Progress"]
                                    ]
                                },
                                1,
                                0
                            ]
                        }
                    },
                    resolved: {
                        $sum: {
                            $cond: [
                                {
                                    $in: [
                                        "$status",
                                        ["Resolved", "Closed"]
                                    ]
                                },
                                1,
                                0
                            ]
                        }
                    },
                    rejected: {
                        $sum: {
                            $cond: [
                                { $eq: ["$status", "Rejected"] },
                                1,
                                0
                            ]
                        }
                    }
                }
            },
            { $sort: { total: -1 } },
            {
                $lookup: {
                    from: "localities",
                    localField: "_id",
                    foreignField: "_id",
                    as: "locality"
                }
            },
            {
                $unwind: {
                    path: "$locality",
                    preserveNullAndEmptyArrays: true
                }
            },
            {
                $project: {
                    _id: 0,
                    localityId: "$_id",
                    localityName: "$locality.name",
                    localityCode: "$locality.code",
                    total: 1,
                    pending: 1,
                    resolved: 1,
                    rejected: 1
                }
            }
        ]);

        return res.status(200).json({
            message: "Locality report generated successfully.",
            report
        });
    } catch (error) {
        console.error("Locality report error:", error);

        return res.status(400).json({
            message: error.message || "Unable to generate locality report."
        });
    }
};

// 3. DEPARTMENT-WISE REPORT
const getDepartmentReport = async (req, res) => {
    try {
        const dateFilter = getDateFilter(req.query);

        const report = await Complaint.aggregate([
            {
                $match: {
                    ...dateFilter,
                    assignedDepartment: { $ne: null }
                }
            },
            {
                $group: {
                    _id: "$assignedDepartment",
                    total: { $sum: 1 },
                    pending: {
                        $sum: {
                            $cond: [
                                {
                                    $in: [
                                        "$status",
                                        ["Submitted", "Under Review", "Assigned", "In Progress"]
                                    ]
                                },
                                1,
                                0
                            ]
                        }
                    },
                    resolved: {
                        $sum: {
                            $cond: [
                                {
                                    $in: [
                                        "$status",
                                        ["Resolved", "Closed"]
                                    ]
                                },
                                1,
                                0
                            ]
                        }
                    },
                    rejected: {
                        $sum: {
                            $cond: [
                                { $eq: ["$status", "Rejected"] },
                                1,
                                0
                            ]
                        }
                    }
                }
            },
            { $sort: { total: -1 } },
            {
                $lookup: {
                    from: "departments",
                    localField: "_id",
                    foreignField: "_id",
                    as: "department"
                }
            },
            {
                $unwind: {
                    path: "$department",
                    preserveNullAndEmptyArrays: true
                }
            },
            {
                $project: {
                    _id: 0,
                    departmentId: "$_id",
                    departmentName: "$department.name",
                    departmentCode: "$department.code",
                    total: 1,
                    pending: 1,
                    resolved: 1,
                    rejected: 1
                }
            }
        ]);

        return res.status(200).json({
            message: "Department report generated successfully.",
            report
        });
    } catch (error) {
        console.error("Department report error:", error);

        return res.status(400).json({
            message: error.message || "Unable to generate department report."
        });
    }
};

// 4. SLA PERFORMANCE REPORT
const getSLAReport = async (req, res) => {
    try {
        const dateFilter = getDateFilter(req.query);

        const [
            totalWithSLA,
            withinSLA,
            overdue,
            breached
        ] = await Promise.all([
            Complaint.countDocuments({
                ...dateFilter,
                publicationStatus: "Approved",
                "sla.dueAt": { $ne: null }
            }),

            Complaint.countDocuments({
                ...dateFilter,
                publicationStatus: "Approved",
                "sla.dueAt": { $ne: null, $gte: new Date() },
                status: { $in: ["Resolved", "Closed"] }
            }),

            Complaint.countDocuments({
                ...dateFilter,
                publicationStatus: "Approved",
                status: { $in: ["Assigned", "In Progress"] },
                "sla.dueAt": { $lt: new Date() }
            }),

            Complaint.countDocuments({
                ...dateFilter,
                "sla.breachedAt": { $ne: null }
            })
        ]);

        return res.status(200).json({
            message: "SLA report generated successfully.",
            report: {
                totalWithSLA,
                resolvedWithinSLA: withinSLA,
                currentlyOverdue: overdue,
                recordedBreaches: breached
            }
        });
    } catch (error) {
        console.error("SLA report error:", error);

        return res.status(400).json({
            message: error.message || "Unable to generate SLA report."
        });
    }
};

module.exports = {
    getComplaintReport,
    getLocalityReport,
    getDepartmentReport,
    getSLAReport
};
