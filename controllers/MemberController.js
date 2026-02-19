require("dotenv").config();
const mongoose = require("mongoose");
const User = require("../models/User");
const Clients = require("../models/clients");
const Project = require ("../models/projects")
const Task = require("../models/tasks")


exports.getMemberTaskStats = async (req, res) => {
  try {

    const memberId = req.query.memberId;
    if (!memberId) {
      return res.status(400).json({ message: "memberId is required" });
    }

    const now = new Date();

  
    const stats = await Task.aggregate([
      { $match: { assignedTo: mongoose.Types.ObjectId(memberId) } },
      {
        $group: {
          _id: "$assignedTo",
          totalAssigned: { $sum: 1 },
          doneTasks: {
            $sum: { $cond: [{ $eq: ["$status", "Done"] }, 1, 0] },
          },
          overdueTasks: {
            $sum: {
              $cond: [
                { $and: [{ $lt: ["$dueDate", now] }, { $ne: ["$status", "Done"] }] },
                1,
                0,
              ],
            },
          },
        },
      },
    ]);

    const member = await User.findById(memberId).select("name email");

    res.json({
      member,
      stats: stats[0] || {
        totalAssigned: 0,
        doneTasks: 0,
        overdueTasks: 0,
      },
    });
  } catch (error) {
    console.error("Error fetching member task stats:", error);
    res.status(500).json({ message: "Server error" });
  }
};
