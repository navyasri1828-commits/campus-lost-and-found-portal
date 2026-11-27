
const express = require("express");

const User = require("../models/User");
const Item = require("../models/item");
const Claim = require("../models/Claim");

const verifyToken = require("../middleware/authMiddleware");
const verifyAdmin = require("../middleware/adminMiddleware");

const router = express.Router();

// Protect all admin routes
router.use(verifyToken, verifyAdmin);


// =====================================
// 1. ADMIN DASHBOARD STATISTICS
// =====================================

router.get("/stats", async (req, res) => {
    try {
        const totalUsers = await User.countDocuments();
        const totalItems = await Item.countDocuments();
        const lostItems = await Item.countDocuments({ reportType: "Lost" });
        const foundItems = await Item.countDocuments({ reportType: "Found" });

        const totalClaims = await Claim.countDocuments();
        const pendingClaims = await Claim.countDocuments({ status: "Pending" });
        const approvedClaims = await Claim.countDocuments({ status: "Approved" });
        const rejectedClaims = await Claim.countDocuments({ status: "Rejected" });

        res.status(200).json({
            message: "Admin statistics retrieved successfully!",
            statistics: {
                totalUsers,
                totalItems,
                lostItems,
                foundItems,
                totalClaims,
                pendingClaims,
                approvedClaims,
                rejectedClaims
            }
        });

    } catch (error) {
        console.error("Admin statistics error:", error);

        res.status(500).json({
            message: "Unable to retrieve statistics."
        });
    }
});


// =====================================
// 2. VIEW ALL REPORTED ITEMS
// =====================================

router.get("/items", async (req, res) => {
    try {
        const items = await Item.find()
            .populate("reportedBy", "name email")
            .sort({ createdAt: -1 });

        res.status(200).json({
            message: "All items retrieved successfully!",
            count: items.length,
            items
        });

    } catch (error) {
        console.error("Admin items error:", error);

        res.status(500).json({
            message: "Unable to retrieve items."
        });
    }
});


// =====================================
// 3. UPDATE ITEM STATUS
// =====================================

router.patch("/items/:itemId", async (req, res) => {
    try {
        const { status } = req.body;

        if (!["Open", "Claimed", "Resolved"].includes(status)) {
            return res.status(400).json({
                message: "Invalid item status."
            });
        }

        const item = await Item.findById(req.params.itemId);

        if (!item) {
            return res.status(404).json({
                message: "Item not found."
            });
        }

        item.status = status;
        await item.save();

        res.status(200).json({
            message: "Item status updated successfully!",
            item
        });

    } catch (error) {
        console.error("Update item status error:", error);

        res.status(500).json({
            message: "Unable to update item status."
        });
    }
});


// =====================================
// 4. VIEW ALL CLAIMS
// =====================================

router.get("/claims", async (req, res) => {
    try {
        const claims = await Claim.find()
            .populate("item")
            .populate("claimedBy", "name email")
            .sort({ createdAt: -1 });

        res.status(200).json({
            message: "All claims retrieved successfully!",
            count: claims.length,
            claims
        });

    } catch (error) {
        console.error("Admin claims error:", error);

        res.status(500).json({
            message: "Unable to retrieve claims."
        });
    }
});


// =====================================
// 5. ADMIN APPROVES OR REJECTS CLAIM
// =====================================

router.patch("/claims/:claimId", async (req, res) => {
    try {
        const { status } = req.body;

        if (!["Approved", "Rejected"].includes(status)) {
            return res.status(400).json({
                message: "Status must be Approved or Rejected."
            });
        }

        const claim = await Claim.findById(req.params.claimId);

        if (!claim) {
            return res.status(404).json({
                message: "Claim not found."
            });
        }

        const item = await Item.findById(claim.item);

        if (!item) {
            return res.status(404).json({
                message: "Associated item not found."
            });
        }

        if (claim.status !== "Pending" || item.status !== "Open") {
            return res.status(400).json({
                message: "This claim can no longer be reviewed."
            });
        }

        claim.status = status;
        await claim.save();

        if (status === "Approved") {
            item.status = "Claimed";
            await item.save();

            await Claim.updateMany(
                {
                    item: item._id,
                    _id: { $ne: claim._id },
                    status: "Pending"
                },
                {
                    status: "Rejected"
                }
            );
        }

        res.status(200).json({
            message: `Claim ${status.toLowerCase()} successfully!`,
            claim
        });

    } catch (error) {
        console.error("Admin claim review error:", error);

        res.status(500).json({
            message: "Unable to review claim."
        });
    }
});

module.exports = router;
