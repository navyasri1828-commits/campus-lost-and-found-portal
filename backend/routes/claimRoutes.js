
const express = require("express");
const Claim = require("../models/Claim");
const Item = require("../models/item");
const verifyToken = require("../middleware/authMiddleware");

const router = express.Router();


// =====================================
// 1. SUBMIT A REQUEST FOR LOST OR FOUND
// =====================================

router.post("/:itemId", verifyToken, async (req, res) => {
    try {
        const { message } = req.body;

        if (!message || !message.trim()) {
            return res.status(400).json({
                message: "Please provide a message."
            });
        }

        const item = await Item.findById(req.params.itemId);

        if (!item) {
            return res.status(404).json({
                message: "Item not found."
            });
        }

        if (!["Found", "Lost"].includes(item.reportType)) {
            return res.status(400).json({
                message: "Invalid item report type."
            });
        }

        if (item.status !== "Open") {
            return res.status(400).json({
                message: "This item is no longer available for requests."
            });
        }

        if (item.reportedBy.toString() === req.user.id) {
            return res.status(403).json({
                message: "You cannot respond to your own item."
            });
        }

        const existingClaim = await Claim.findOne({
            item: item._id,
            claimedBy: req.user.id,
            status: { $in: ["Pending", "Approved"] }
        });

        if (existingClaim) {
            return res.status(409).json({
                message: "You already have an active request for this item."
            });
        }

        const requestType =
            item.reportType === "Found"
                ? "Claim"
                : "FoundItemResponse";

        const newClaim = new Claim({
            item: item._id,
            claimedBy: req.user.id,
            requestType,
            message: message.trim()
        });

        await newClaim.save();

        res.status(201).json({
            message: item.reportType === "Found"
                ? "Your claim has been submitted successfully!"
                : "Your found-item response has been submitted successfully!",
            claim: newClaim
        });

    } catch (error) {
        console.error("Submit request error:", error);

        res.status(500).json({
            message: "Unable to submit your request."
        });
    }
});


// =====================================
// 2. VIEW REQUESTS RECEIVED FOR MY ITEMS
// =====================================

router.get("/received", verifyToken, async (req, res) => {
    try {
        const myItems = await Item.find({
            reportedBy: req.user.id
        }).select("_id");

        const itemIds = myItems.map(item => item._id);

        const claims = await Claim.find({
            item: { $in: itemIds }
        })
            .populate("item")
            .populate("claimedBy", "name email")
            .sort({ createdAt: -1 });

        res.status(200).json({
            message: "Received requests retrieved successfully!",
            count: claims.length,
            claims
        });

    } catch (error) {
        console.error("Received requests error:", error);

        res.status(500).json({
            message: "Unable to retrieve received requests."
        });
    }
});


// =====================================
// 3. VIEW MY SUBMITTED REQUESTS
// =====================================

router.get("/my", verifyToken, async (req, res) => {
    try {
        const claims = await Claim.find({
            claimedBy: req.user.id
        })
            .populate("item")
            .sort({ createdAt: -1 });

        res.status(200).json({
            message: "My requests retrieved successfully!",
            count: claims.length,
            claims
        });

    } catch (error) {
        console.error("My requests error:", error);

        res.status(500).json({
            message: "Unable to retrieve your requests."
        });
    }
});


// =====================================
// 4. APPROVE OR REJECT A REQUEST
// =====================================

router.patch("/:claimId", verifyToken, async (req, res) => {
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
                message: "Request not found."
            });
        }

        const item = await Item.findById(claim.item);

        if (!item) {
            return res.status(404).json({
                message: "Associated item not found."
            });
        }

        if (item.reportedBy.toString() !== req.user.id) {
            return res.status(403).json({
                message: "You are not authorized to review this request."
            });
        }

        if (claim.status !== "Pending" || item.status !== "Open") {
            return res.status(400).json({
                message: "This request can no longer be reviewed."
            });
        }

        if (status === "Approved") {
            // Only one request can be approved for an item
            const alreadyApproved = await Claim.findOne({
                item: item._id,
                status: "Approved"
            });

            if (alreadyApproved) {
                return res.status(409).json({
                    message: "Another request has already been approved."
                });
            }
        }

        claim.status = status;
        await claim.save();

        if (status === "Approved") {
            item.status = "Claimed";
            await item.save();

            // Reject other pending requests for this item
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
            message: `Request ${status.toLowerCase()} successfully!`,
            claim
        });

    } catch (error) {
        console.error("Review request error:", error);

        res.status(500).json({
            message: "Unable to review this request."
        });
    }
});


// =====================================
// 5. REQUEST OR CONFIRM ITEM RESOLUTION
// =====================================

router.patch("/:claimId/resolve", verifyToken, async (req, res) => {
    try {
        const { action } = req.body;

        if (!["request", "confirm"].includes(action)) {
            return res.status(400).json({
                message: "Action must be request or confirm."
            });
        }

        const claim = await Claim.findById(req.params.claimId);

        if (!claim) {
            return res.status(404).json({
                message: "Conversation not found."
            });
        }

        if (claim.status !== "Approved") {
            return res.status(400).json({
                message: "Only approved conversations can be resolved."
            });
        }

        const item = await Item.findById(claim.item);

        if (!item) {
            return res.status(404).json({
                message: "Item not found."
            });
        }

        const userId = req.user.id;
        const ownerId = item.reportedBy.toString();
        const claimantId = claim.claimedBy.toString();

        // Only the two conversation participants can resolve the item
        if (userId !== ownerId && userId !== claimantId) {
            return res.status(403).json({
                message: "You are not authorized to resolve this item."
            });
        }

        if (item.status === "Resolved") {
            return res.status(400).json({
                message: "This item has already been resolved."
            });
        }

        if (action === "request") {

            if (claim.closeStatus === "Pending") {
                return res.status(400).json({
                    message: "A resolution request is already waiting for confirmation."
                });
            }

            if (claim.closeStatus === "Confirmed") {
                return res.status(400).json({
                    message: "This item has already been resolved."
                });
            }

            claim.closeRequestedBy = userId;
            claim.closeConfirmedBy = null;
            claim.closeStatus = "Pending";

            await claim.save();

            return res.status(200).json({
                message: "Resolution request sent. Waiting for the other person to confirm.",
                claim
            });
        }

        // Confirmation must come from the other participant
        if (claim.closeStatus !== "Pending") {
            return res.status(400).json({
                message: "There is no pending resolution request."
            });
        }

        if (claim.closeRequestedBy.toString() === userId) {
            return res.status(403).json({
                message: "The person who requested resolution cannot confirm it."
            });
        }

        claim.closeConfirmedBy = userId;
        claim.closeStatus = "Confirmed";
        item.status = "Resolved";

        await claim.save();
        await item.save();

        return res.status(200).json({
            message: "Item successfully marked as Resolved!",
            claim,
            item
        });

    } catch (error) {
        console.error("Resolve item error:", error);

        res.status(500).json({
            message: "Unable to resolve this item."
        });
    }
});


module.exports = router;
