const mongoose = require("mongoose");

const messageSchema = new mongoose.Schema({
    claim: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Claim",
        required: true
    },

    sender: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },

    receiver: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },

    text: {
        type: String,
        required: true,
        trim: true
    },

    isRead: {
        type: Boolean,
        default: false
    }

}, { timestamps: true });

module.exports =
    mongoose.models.Message ||
    mongoose.model("Message", messageSchema);