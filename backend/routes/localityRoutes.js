const express = require("express");
const router = express.Router();

const mongoose = require("mongoose");
const Locality = require("../models/Locality");
const User = require("../models/User");

const {
    verifyToken,
    authorizeRoles
} = require("../middleware/authMiddleware");

// All locality routes require authentication.
// All authenticated users can view localities.
// Only Admin and Super Admin can modify locality records.
router.use(verifyToken);

router.use((req, res, next) => {
    if (req.method === "GET") {
        return next();
    }

    return authorizeRoles("admin", "super_admin")(req, res, next);
});

// ========================================
// CREATE LOCALITY
// Super Admin and Admin only
// ========================================

router.post("/create", async (req, res) => {
    try {
        const {
            name,
            code,
            city,
            description
        } = req.body;

        // 1. Validate required fields
        if (!name || !code) {
            return res.status(400).json({
                success: false,
                message: "Locality name and code are required."
            });
        }

        // 2. Normalize input
        const localityName = name.trim();
        const localityCode = code.trim().toUpperCase();
        const localityCity = city ? city.trim() : "Kalaburagi";

        if (!localityName || !localityCode || !localityCity) {
            return res.status(400).json({
                success: false,
                message: "Locality name, code and city cannot be empty."
            });
        }

        // 3. Check duplicate locality name within the city
        const existingLocality = await Locality.findOne({
            $or: [
                {
                    name: localityName,
                    city: localityCity
                },
                {
                    code: localityCode
                }
            ]
        });

        if (existingLocality) {
            return res.status(409).json({
                success: false,
                message: "Locality name or code already exists."
            });
        }

        // 4. Create locality
        const locality = await Locality.create({
            name: localityName,
            code: localityCode,
            city: localityCity,
            description: description ? description.trim() : "",
            createdBy: req.user.id
        });

        // 5. Send response
        return res.status(201).json({
            success: true,
            message: "Locality created successfully.",
            data: locality
        });

    } catch (error) {
        console.error("Create locality error:", error.message);

        // Handle duplicate key errors
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "Locality name or code already exists."
            });
        }

        return res.status(500).json({
            success: false,
            message: "Unable to create locality."
        });
    }
});

// ========================================
// GET ALL LOCALITIES
// Super Admin and Admin only
// ========================================

router.get("/", async (req, res) => {
    try {
        const {
            search,
            status,
            city,
            page = 1,
            limit = 10
        } = req.query;

        // 1. Build filter
        const filter = {};

        // 2. Search by locality name or code
        if (search) {
            const searchRegex = new RegExp(
                search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
                "i"
            );

            filter.$or = [
                { name: searchRegex },
                { code: searchRegex }
            ];
        }

        // 3. Filter by status
        if (status === "active") {
            filter.isActive = true;
        } else if (status === "inactive") {
            filter.isActive = false;
        }

        // 4. Filter by city
        if (city) {
            filter.city = city.trim();
        }

        // 5. Validate pagination
        const currentPage = Math.max(
            1,
            parseInt(page, 10) || 1
        );

        const perPage = Math.min(
            100,
            Math.max(1, parseInt(limit, 10) || 10)
        );

        const skip = (currentPage - 1) * perPage;

        // 6. Fetch localities
        const localities = await Locality.find(filter)
            .populate("createdBy", "fullName email role")
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(perPage);

        // 7. Count matching localities
        const totalLocalities =
            await Locality.countDocuments(filter);

        // 8. Send response
        return res.status(200).json({
            success: true,
            message: "Localities retrieved successfully.",
            data: localities,
            pagination: {
                total: totalLocalities,
                currentPage,
                totalPages: Math.ceil(
                    totalLocalities / perPage
                ),
                limit: perPage
            }
        });

    } catch (error) {
        console.error("Get localities error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve localities."
        });
    }
});

// ========================================
// GET LOCALITY BY ID
// Super Admin and Admin only
// ========================================

router.get("/:localityId", async (req, res) => {
    try {
        const { localityId } = req.params;

        // 1. Validate MongoDB ObjectId
        if (!mongoose.Types.ObjectId.isValid(localityId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid locality ID."
            });
        }

        // 2. Find locality
        const locality = await Locality.findById(localityId)
            .populate("createdBy", "fullName email role");

        if (!locality) {
            return res.status(404).json({
                success: false,
                message: "Locality not found."
            });
        }

        // 3. Send response
        return res.status(200).json({
            success: true,
            message: "Locality retrieved successfully.",
            data: locality
        });

    } catch (error) {
        console.error("Get locality error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve locality."
        });
    }
});


// ========================================
// UPDATE LOCALITY
// Super Admin and Admin only
// ========================================

router.patch("/:localityId", async (req, res) => {
    try {
        const { localityId } = req.params;

        const {
            name,
            code,
            city,
            description
        } = req.body;

        // 1. Validate locality ID
        if (!mongoose.Types.ObjectId.isValid(localityId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid locality ID."
            });
        }

        // 2. Check whether update fields are provided
        if (
            name === undefined &&
            code === undefined &&
            city === undefined &&
            description === undefined
        ) {
            return res.status(400).json({
                success: false,
                message: "Please provide at least one field to update."
            });
        }

        // 3. Validate field types
        if (
            (name !== undefined && typeof name !== "string") ||
            (code !== undefined && typeof code !== "string") ||
            (city !== undefined && typeof city !== "string") ||
            (description !== undefined &&
                typeof description !== "string")
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid locality field values."
            });
        }

        // 4. Find locality
        const locality = await Locality.findById(localityId);

        if (!locality) {
            return res.status(404).json({
                success: false,
                message: "Locality not found."
            });
        }

        // 5. Prepare updated values
        const updatedName = name !== undefined
            ? name.trim()
            : locality.name;

        const updatedCode = code !== undefined
            ? code.trim().toUpperCase()
            : locality.code;

        const updatedCity = city !== undefined
            ? city.trim()
            : locality.city;

        if (!updatedName || !updatedCode || !updatedCity) {
            return res.status(400).json({
                success: false,
                message: "Locality name, code and city cannot be empty."
            });
        }

        // 6. Check for duplicate locality name or code
        const duplicateLocality = await Locality.findOne({
            _id: { $ne: localityId },
            $or: [
                {
                    name: updatedName,
                    city: updatedCity
                },
                {
                    code: updatedCode
                }
            ]
        });

        if (duplicateLocality) {
            return res.status(409).json({
                success: false,
                message: "Locality name or code already exists."
            });
        }

        // 7. Update locality
        locality.name = updatedName;
        locality.code = updatedCode;
        locality.city = updatedCity;

        if (description !== undefined) {
            locality.description = description.trim();
        }

        await locality.save();

        // 8. Send response
        return res.status(200).json({
            success: true,
            message: "Locality updated successfully.",
            data: locality
        });

    } catch (error) {
        console.error("Update locality error:", error.message);

        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "Locality name or code already exists."
            });
        }

        return res.status(500).json({
            success: false,
            message: "Unable to update locality."
        });
    }
});

// ========================================
// UPDATE LOCALITY STATUS
// Super Admin and Admin only
// ========================================

router.patch("/:localityId/status", async (req, res) => {
    try {
        const { localityId } = req.params;
        const { isActive } = req.body;

        // 1. Validate locality ID
        if (!mongoose.Types.ObjectId.isValid(localityId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid locality ID."
            });
        }

        // 2. Validate status
        if (typeof isActive !== "boolean") {
            return res.status(400).json({
                success: false,
                message: "isActive must be true or false."
            });
        }

        // 3. Find locality
        const locality = await Locality.findById(localityId);

        if (!locality) {
            return res.status(404).json({
                success: false,
                message: "Locality not found."
            });
        }

        // 4. Update status
        locality.isActive = isActive;

        await locality.save();

        return res.status(200).json({
            success: true,
            message: isActive
                ? "Locality activated successfully."
                : "Locality deactivated successfully.",
            data: locality
        });

    } catch (error) {
        console.error("Locality status update error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to update locality status."
        });
    }
});


 // ========================================
 // ASSIGN OFFICER TO LOCALITY
 // ========================================

router.patch("/:localityId/assign-officer", async (req, res) => {
    try {
        const { localityId } = req.params;
        const { officerId } = req.body;

        // 1. Validate IDs
        if (
            !mongoose.Types.ObjectId.isValid(localityId) ||
            !officerId ||
            !mongoose.Types.ObjectId.isValid(officerId)
        ) {
            return res.status(400).json({
                success: false,
                message: "Valid locality ID and officer ID are required."
            });
        }

        // 2. Check whether officer exists and is active
        const officer = await User.findOne({
            _id: officerId,
            role: "officer",
            isActive: true
        });

        if (!officer) {
            return res.status(404).json({
                success: false,
                message: "Active officer not found."
            });
        }

        // 3. Assign officer only if locality is active
        // and currently unassigned or assigned to this officer.
        const locality = await Locality.findOneAndUpdate(
            {
                _id: localityId,
                isActive: true,
                assignedOfficer: {
                    $in: [null, officer._id]
                }
            },
            {
                $set: {
                    assignedOfficer: officer._id
                }
            },
            {
                new: true,
                runValidators: true
            }
        );

        // 4. Handle unsuccessful assignment
        if (!locality) {
            const existingLocality =
                await Locality.findById(localityId);

            if (!existingLocality) {
                return res.status(404).json({
                    success: false,
                    message: "Locality not found."
                });
            }

            if (!existingLocality.isActive) {
                return res.status(400).json({
                    success: false,
                    message: "Cannot assign officer to an inactive locality."
                });
            }

            return res.status(409).json({
                success: false,
                message: "This locality already has another assigned officer."
            });
        }

        // 5. Populate officer details
        const populatedLocality = await Locality.findById(locality._id)
            .populate("assignedOfficer", "fullName email role")
            .populate("createdBy", "fullName email role");

        return res.status(200).json({
            success: true,
            message: "Officer assigned successfully.",
            data: populatedLocality
        });

    } catch (error) {
        console.error("Assign Officer Error:", error.message);

        // Unique index prevents one officer being assigned
        // to multiple localities.
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "This officer is already assigned to another locality."
            });
        }

        return res.status(500).json({
            success: false,
            message: "Unable to assign officer."
        });
    }
});


// ========================================
// REASSIGN OFFICER TO LOCALITY
// Super Admin and Admin only
// Concurrency-safe reassignment
// ========================================

router.patch("/:localityId/reassign-officer", async (req, res) => {
    try {
        const { localityId } = req.params;
        const { officerId } = req.body;

        // 1. Validate IDs
        if (
            !mongoose.Types.ObjectId.isValid(localityId) ||
            !officerId ||
            !mongoose.Types.ObjectId.isValid(officerId)
        ) {
            return res.status(400).json({
                success: false,
                message: "Valid locality ID and officer ID are required."
            });
        }

        // 2. Verify new officer
        const officer = await User.findOne({
            _id: officerId,
            role: "officer",
            isActive: true
        }).select("_id fullName email role");

        if (!officer) {
            return res.status(404).json({
                success: false,
                message: "Active officer not found."
            });
        }

        // 3. Find current assignment
        const currentLocality = await Locality.findById(localityId);

        if (!currentLocality) {
            return res.status(404).json({
                success: false,
                message: "Locality not found."
            });
        }

        if (!currentLocality.isActive) {
            return res.status(400).json({
                success: false,
                message: "Cannot reassign an officer to an inactive locality."
            });
        }

        if (!currentLocality.assignedOfficer) {
            return res.status(400).json({
                success: false,
                message: "No officer is currently assigned to this locality."
            });
        }

        const previousOfficerId =
            currentLocality.assignedOfficer.toString();

        // 4. Prevent unnecessary reassignment
        if (previousOfficerId === officerId) {
            return res.status(400).json({
                success: false,
                message: "This officer is already assigned to this locality."
            });
        }

        // 5. Atomically replace the existing officer
        const updatedLocality = await Locality.findOneAndUpdate(
            {
                _id: localityId,
                isActive: true,
                assignedOfficer: currentLocality.assignedOfficer
            },
            {
                $set: {
                    assignedOfficer: officerId
                }
            },
            {
                new: true,
                runValidators: true
            }
        )
            .populate("assignedOfficer", "fullName email role")
            .populate("createdBy", "fullName email role");

        if (!updatedLocality) {
            return res.status(409).json({
                success: false,
                message: "The locality assignment changed during this request. Please refresh and try again."
            });
        }

        return res.status(200).json({
            success: true,
            message: "Officer reassigned successfully.",
            data: updatedLocality
        });

    } catch (error) {
        console.error("Reassign officer error:", error.message);

        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "This officer is already assigned to another locality."
            });
        }

        return res.status(500).json({
            success: false,
            message: "Unable to reassign officer."
        });
    }
});


 // ========================================
 // REMOVE ASSIGNED OFFICER
 // Super Admin and Admin only
 // Concurrency-safe removal
 // ========================================

router.patch("/:localityId/remove-officer", async (req, res) => {
    try {
        const { localityId } = req.params;

        // 1. Validate locality ID
        if (!mongoose.Types.ObjectId.isValid(localityId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid locality ID."
            });
        }

        // 2. Find locality
        const locality = await Locality.findById(localityId);

        if (!locality) {
            return res.status(404).json({
                success: false,
                message: "Locality not found."
            });
        }

        // 3. Check whether an officer is assigned
        if (!locality.assignedOfficer) {
            return res.status(400).json({
                success: false,
                message: "No officer is currently assigned to this locality."
            });
        }

        // 4. Atomically remove the officer
        // Only remove if the assignment has not changed.
        const updatedLocality = await Locality.findOneAndUpdate(
            {
                _id: localityId,
                assignedOfficer: locality.assignedOfficer
            },
            {
                $set: {
                    assignedOfficer: null
                }
            },
            {
                new: true,
                runValidators: true
            }
        )
            .populate("assignedOfficer", "fullName email role")
            .populate("createdBy", "fullName email role");

        // 5. Handle concurrent assignment changes
        if (!updatedLocality) {
            return res.status(409).json({
                success: false,
                message: "The locality assignment changed during this request. Please refresh and try again."
            });
        }

        // 6. Return updated locality
        return res.status(200).json({
            success: true,
            message: "Officer removed from locality successfully.",
            data: updatedLocality
        });

    } catch (error) {
        console.error("Remove officer error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to remove officer from locality."
        });
    }
});


module.exports = router;