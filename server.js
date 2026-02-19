const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const path = require('path');
require('dotenv').config();

const connectDB = require("./config/db");
const authRoutes = require('./routes/authRoutes');
const roleRoutes = require("./routes/roleRoutes")
const clientRoutes = require("./routes/clientRoutes");
const projectRoutes = require("./routes/projectRoutes");
const taskRoutes = require("./routes/taskRoutes");
const settingRoutes= require("./routes/settingRoutes")
const cron = require("node-cron");
const { sendDeadlineReminders } = require("./utils/emailNotifications");



const app = express();

// Middleware
app.use(cors());
app.use(bodyParser.json());

// ✅ Serve uploaded files publicly
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// Routes
app.use("/auth", authRoutes);
app.use("/role", roleRoutes);
app.use("/client", clientRoutes);
app.use("/project", projectRoutes);
app.use("/task", taskRoutes);
app.use("/setting", settingRoutes);

// Connect DB
connectDB();

cron.schedule(
  "0 21 * * *",
  () => {
    console.log("Running deadline reminder job...");
    sendDeadlineReminders();
  },
  { timezone: "Asia/Karachi" }
);

// Test route
app.get("/", (req, res) => {
  res.send("Backend is running...");
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
