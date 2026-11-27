
const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const dotenv = require("dotenv");
const path = require("path");
const messageRoutes = require("./routes/messageRoutes");

// Load environment variables
dotenv.config({
    path: path.join(__dirname, ".env")
});

// Create Express application
const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Import routes
const authRoutes = require("./routes/authRoutes");
const itemRoutes = require("./routes/Itemroutes");
const claimRoutes = require("./routes/claimRoutes");
const adminRoutes = require("./routes/adminRoutes");

// Connect routes
app.use("/api/auth", authRoutes);
app.use("/api/items", itemRoutes);
app.use("/api/claims", claimRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/messages", messageRoutes);

// Home route
app.get("/", (req, res) => {
    res.send("Campus Lost and Found Portal Backend is Running!");
});

// Test route
app.get("/test", (req, res) => {
    res.status(200).json({
        message: "Backend is working!"
    });
});

// Connect MongoDB and start server
mongoose.connect(process.env.MONGO_URI)
    .then(() => {
        console.log("MongoDB Connected Successfully!");

        const PORT = process.env.PORT || 5000;

        app.listen(PORT, () => {
            console.log(`Server running at http://localhost:${PORT}`);
        });
    })
    .catch((error) => {
        console.log("MongoDB Connection Failed!");
        console.log(error.message);
    });
