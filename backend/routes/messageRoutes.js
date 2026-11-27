
const express = require("express");
const router = express.Router();

const Claim = require("../models/Claim");
const Item = require("../models/item");
const Message = require("../models/Message");
const verifyToken = require("../middleware/authMiddleware");

// Get all approved conversations for the logged-in user
router.get("/conversations", verifyToken, async (req, res) => {
    try {
        const userId = req.user.id;

        // Find items reported by this user
        const myItemIds = await Item.find({
            reportedBy: userId
        }).distinct("_id");

        // Find approved claims where the user is either finder or claimant
        const claims = await Claim.find({
            status: "Approved",
            $or: [
                { claimedBy: userId },
                { item: { $in: myItemIds } }
            ]
        })
        .populate({
            path: "item",
            populate: {
                path: "reportedBy",
                select: "name email"
            }
        })
        .populate("claimedBy", "name email")
        .sort({ updatedAt: -1 });

        
const conversations = claims
    .filter(claim => claim.item && claim.item.reportedBy)
    .map(claim => {
        const isClaimant =
            claim.claimedBy._id.toString() === userId;

        return {
            claimId: claim._id,
            item: claim.item,
            otherPerson: isClaimant
                ? claim.item.reportedBy
                : claim.claimedBy,

            closeStatus: claim.closeStatus || "NotRequested",

            closeRequestedBy: claim.closeRequestedBy
                ? claim.closeRequestedBy.toString()
                : null,

            closeConfirmedBy: claim.closeConfirmedBy
                ? claim.closeConfirmedBy.toString()
                : null
        };
    });


        res.status(200).json({ conversations });

    } catch (error) {
        res.status(500).json({
            message: "Error loading conversations",
            error: error.message
        });
    }
});


// Get messages for one approved conversation
router.get("/:claimId", verifyToken, async (req, res) => {
    try {
        const userId = req.user.id;

        const claim = await Claim.findById(req.params.claimId)
            .populate("item")
            .populate("claimedBy", "name email");

        if (!claim || claim.status !== "Approved" || !claim.item) {
            return res.status(404).json({
                message: "Approved conversation not found"
            });
        }

        const finderId = claim.item.reportedBy.toString();
        const claimantId = claim.claimedBy._id.toString();

        if (userId !== finderId && userId !== claimantId) {
            return res.status(403).json({
                message: "You are not allowed to view this conversation"
            });
        }

        const messages = await Message.find({
            claim: claim._id
        })
        .populate("sender", "name")
        .populate("receiver", "name")
        .sort({ createdAt: 1 });

        // Mark incoming messages as read
        await Message.updateMany(
            {
                claim: claim._id,
                receiver: userId,
                read: false
            },
            { $set: { read: true } }
        );

        res.status(200).json({ messages });

    } catch (error) {
        res.status(500).json({
            message: "Error loading messages",
            error: error.message
        });
    }
});


// Send a message in an approved conversation
router.post("/:claimId", verifyToken, async (req, res) => {
    try {
        const userId = req.user.id;
        const { text } = req.body;

        if (!text || !text.trim()) {
            return res.status(400).json({
                message: "Message cannot be empty"
            });
        }

        const claim = await Claim.findById(req.params.claimId)
            .populate("item");

        if (!claim || claim.status !== "Approved" || !claim.item) {
            return res.status(404).json({
                message: "Approved conversation not found"
            });
        }

        const finderId = claim.item.reportedBy.toString();
        const claimantId = claim.claimedBy.toString();

        if (userId !== finderId && userId !== claimantId) {
            return res.status(403).json({
                message: "You are not allowed to send messages here"
            });
        }

        const receiverId =
            userId === finderId ? claimantId : finderId;

        const newMessage = await Message.create({
            claim: claim._id,
            sender: userId,
            receiver: receiverId,
            text: text.trim()
        });

        const savedMessage = await Message.findById(newMessage._id)
            .populate("sender", "name")
            .populate("receiver", "name");

        res.status(201).json({
            message: "Message sent successfully",
            newMessage: savedMessage
        });

    } catch (error) {
        res.status(500).json({
            message: "Error sending message",
            error: error.message
        });
    }
});

module.exports = router;
