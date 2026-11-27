
const mongoose = require("mongoose");

const claimSchema = new mongoose.Schema({
    item: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Item",
        required: true
    },

    claimedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },

    // Claim = responding to a Found post
    // FoundItemResponse = responding to a Lost post
    requestType: {
        type: String,
        enum: ["Claim", "FoundItemResponse"],
        required: true
    },

    message: {
        type: String,
        required: true,
        trim: true
    },

    status: {
        type: String,
        enum: ["Pending", "Approved", "Rejected"],
        default: "Pending"
    },

    // Used later for the mutual post-closing process
    closeRequestedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        default: null
    },

    closeConfirmedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        default: null
    },

    closeStatus: {
        type: String,
        enum: ["NotRequested", "Pending", "Confirmed"],
        default: "NotRequested"
    }

}, {
    timestamps: true
});

const Claim =
    mongoose.models.Claim ||
    mongoose.model("Claim", claimSchema);

module.exports = Claim;
