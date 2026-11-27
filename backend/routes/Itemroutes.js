
const express = require("express");
const Item = require("../models/item");
const verifyToken = require("../middleware/authMiddleware");

const router = express.Router();

// =====================================
// 1. CREATE A LOST OR FOUND ITEM
// =====================================

router.post("/", verifyToken, async (req, res) => {
    try {
        const {
            itemName,
            reportType,
            category,
            description,
            location,
            date
        } = req.body;

        if (
            !itemName ||
            !reportType ||
            !category ||
            !description ||
            !location ||
            !date
        ) {
            return res.status(400).json({
                message: "Please fill in all required fields."
            });
        }

        if (!["Lost", "Found"].includes(reportType)) {
            return res.status(400).json({
                message: "Report type must be Lost or Found."
            });
        }

        const newItem = new Item({
            itemName,
            reportType,
            category,
            description,
            location,
            date,
            reportedBy: req.user.id
        });

        await newItem.save();

        res.status(201).json({
            message: "Item reported successfully!",
            item: newItem
        });

    } catch (error) {
        console.error("Item report error:", error);

        res.status(500).json({
            message: "Server error while reporting item."
        });
    }
});


// =====================================
// 2. GET MY REPORTS
// =====================================

router.get("/my", verifyToken, async (req, res) => {
    console.log("MY REPORTS ROUTE HIT!");

    try {
        const items = await Item.find({
            reportedBy: req.user.id
        }).sort({ createdAt: -1 });

        res.status(200).json({
            message: "My reports retrieved successfully!",
            count: items.length,
            items: items
        });

    } catch (error) {
        console.error("My reports error:", error);

        res.status(500).json({
            message: "Unable to retrieve your reports."
        });
    }
});


// =====================================
// 3. GET ALL ITEMS WITH SEARCH/FILTER
// =====================================

router.get("/", async (req, res) => {
    try {
        const {
            keyword,
            category,
            location,
            reportType
        } = req.query;

        const filter = {};

        if (keyword) {
            filter.$or = [
                {
                    itemName: {
                        $regex: keyword,
                        $options: "i"
                    }
                },
                {
                    description: {
                        $regex: keyword,
                        $options: "i"
                    }
                }
            ];
        }

        if (category) {
            filter.category = category;
        }

        if (location) {
            filter.location = {
                $regex: location,
                $options: "i"
            };
        }

        if (reportType) {
            filter.reportType = reportType;
        }

        const items = await Item.find(filter)
            .populate("reportedBy", "name email")
            .sort({ createdAt: -1 });

        res.status(200).json({
            message: "Items retrieved successfully!",
            count: items.length,
            items: items
        });

    } catch (error) {
        console.error("Get items error:", error);

        res.status(500).json({
            message: "Unable to retrieve items."
        });
    }
});

module.exports = router;
