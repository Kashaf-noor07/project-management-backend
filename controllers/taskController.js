const Task = require("../models/tasks");
const Project = require("../models/projects");
const User = require("../models/User");
const mongoose = require("mongoose");
const fs = require("fs");
const path = require("path");
const updateProjectProgress = require("./utils/updateProjectProgress");

const {
  sendTaskAssignmentEmails,
  sendDeadlineReminders,
} = require("../utils/emailNotifications");

exports.addTask = async (req, res) => {
  try {
    const {
      projectId,
      title,
      description,
      status,
      priority,
      startDate,
      dueDate,
    } = req.body;

    // Parse assignedTo and comments safely
    let assignedTo = [];
    let comments = [];

    try {
      assignedTo =
        typeof req.body.assignedTo === "string"
          ? JSON.parse(req.body.assignedTo)
          : req.body.assignedTo || [];

      comments =
        typeof req.body.comments === "string"
          ? JSON.parse(req.body.comments)
          : req.body.comments || [];
    } catch (error) {
      console.error("Invalid JSON for assignedTo/comments:", error);
    }
    const commentsWithUser = comments.map((c) => ({
      comment: c.comment,
      userId: req.user?.id || null,
      createdAt: c.createdAt || Date.now(),
    }));

    const project = await Project.findById(projectId);
    if (!project) {
      return res.status(404).json({ message: "Project not found." });
    }

    if (assignedTo && assignedTo.length > 0) {
      const members = await User.find({ _id: { $in: assignedTo } });

      if (members.length !== assignedTo.length) {
        return res
          .status(400)
          .json({ message: "Some assigned members not found." });
      }
    }

    // ✅ Handle attachments
    const attachments = req.files ? req.files.map((f) => f.filename) : [];

    // ✅ Create new task
    const newTask = new Task({
      projectId,
      title,
      description,
      assignedTo,
      status,
      priority,
      startDate,
      dueDate,
      attachments,
      comments: commentsWithUser,
    });

    await newTask.save();

    // Optionally: send email notifications
    await sendTaskAssignmentEmails(newTask);

    //  Update project progress after adding task
    await updateProjectProgress(projectId);

    res.status(201).json({
      success: true,
      message: "Task created successfully.",
      task: newTask,
    });
  } catch (err) {
    console.error("Error adding task:", err);
    res.status(500).json({ error: err.message });
  }
};
exports.addComment = async (req, res) => {
  try {
    const { taskId } = req.params;
    const { comment } = req.body;

    if (!comment || comment.trim() === "") {
      return res.status(400).json({ message: "Comment cannot be empty." });
    }

    const task = await Task.findById(taskId);
    if (!task) return res.status(404).json({ message: "Task not found" });
   const userName = req.user.userName; 
   const newComment = {
  comment,
  userId: req.user.id,
  userName: req.user.name,
  createdAt: new Date(),
};

    task.comments.push(newComment);
    await task.save();

    res.json({
      message: "Comment added successfully",
      comment: newComment,
    });

  } catch (err) {
    console.error("Error adding comment:", err);
    res.status(500).json({ message: "Server Error" });
  }
};


exports.updateTask = async (req, res) => {
  try {
    const { id } = req.params;

    const {
      projectId,
      title,
      description,
      status,
      priority,
      startDate,
      dueDate,
      assignedTo,
      comments,
    } = req.body;

    // Parse arrays safely
    const assignedArray = JSON.parse(assignedTo || "[]");
    const commentsArray = JSON.parse(comments || "[]");
    const removedFiles = JSON.parse(req.body.removedFiles || "[]");

    const task = await Task.findById(id);
    if (!task) return res.status(404).json({ message: "Task not found" });

    // ✅ Check if new members were added
    const oldMembers = task.assignedTo.map((id) => id.toString());
    const newMembers = assignedArray.filter((id) => !oldMembers.includes(id));
    const membersAdded = newMembers.length > 0;

    // ✅ Handle attachments
    let currentAttachments = task.attachments || [];

    // 1️⃣ Delete removed files from server
    for (const filename of removedFiles) {
      const filePath = path.join(__dirname, "..", "uploads", "tasks", filename);
      if (fs.existsSync(filePath)) await fs.promises.unlink(filePath);
      currentAttachments = currentAttachments.filter((f) => f !== filename);
    }

    // 2️⃣ Add new uploaded files
    const newFiles = req.files?.map((f) => f.filename) || [];
    currentAttachments = [...currentAttachments, ...newFiles];

    // ✅ Update task
    const updatedTask = await Task.findByIdAndUpdate(
      id,
      {
        projectId,
        title,
        description,
        status,
        priority,
        startDate,
        dueDate,
        assignedTo: assignedArray,
        comments: commentsArray,
        attachments: currentAttachments,
      },
      { new: true }
    ).populate("projectId", "projectName");

    // ✅ Update project progress
    await updateProjectProgress(updatedTask.projectId);


    // ✅ Send email only if new members assigned
    if (membersAdded) {
      const taskForEmail = {
        ...updatedTask.toObject(),
        assignedTo: newMembers,
      };
      await sendTaskAssignmentEmails(taskForEmail);
    }

    res.status(200).json({
      success: true,
      message: "Task updated successfully",
      task: updatedTask,
    });
  } catch (error) {
    console.error("Error updating task:", error);
    res
      .status(500)
      .json({ message: "Failed to update task", error: error.message });
  }
};

exports.taskTable = async (req, res) => {
  try {
    let filter = {}
    if(req.user.role !== "admin"){
      filter = {assignedTo: req.user.id}
    }
    const tasks = await Task.find(filter)
      .populate("projectId", "projectName status")
      .populate("assignedTo", "name email")
  .populate("comments.userId", "name")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: tasks.length,
      tasks,
    });
    
  } catch (err) {
    console.error("Error fetching tasks:", err);
    res
      .status(500)
      .json({
        success: false,
        message: "Error fetching tasks",
        error: err.message,
      });
  }
};

exports.deleteTask = async (req, res) => {
  try {
    const { id } = req.params;

    const task = await Task.findById(id);
    if (!task) return res.status(404).json({ message: "Task not found" });

    if (task.attachments?.length > 0) {
      await Promise.all(
        task.attachments.map(async (filePath) => {
          const filename = path.basename(filePath);
          const fullPath = path.join(
            __dirname,
            "..",
            "uploads",
            "tasks",
            filename
          );

          try {
            await fs.promises.unlink(fullPath);
          } catch (err) {
            if (err.code === "ENOENT") {
              console.warn(`File not found: ${fullPath}`);
            } else {
              console.error(`Error deleting file: ${fullPath}`, err);
            }
          }
        })
      );
    }

    await Task.findByIdAndDelete(id);
    await updateProjectProgress(task.projectId);

    res
      .status(200)
      .json({ message: "Task and attachments deleted successfully" });
  } catch (error) {
    console.error("Error deleting task:", error);
    res.status(500).json({ message: "Failed to delete task", error });
  }
};

//for task details page
exports.getTaskDetails = async (req, res) => {
  try {
    const { id } = req.params;
    const task = await Task.findById(id)
      .populate("projectId", "projectName")
      .populate("assignedTo", "name email")
      .populate("comments.userId", "name email");

    if (!task) {
      return res.status(404).json({ message: "Task not found" });
    }

    res.status(200).json(task);
  } catch (err) {
    console.error("Error getting task details:", err);
    res.status(500).json({ message: "Failed to get task details", err });
  }
};

// Get total tasks and monthly tasks for widgets 
exports.getTotalTasks = async (req, res) => {
  try {
    let filter ={}
    if(req.user.role !== "admin"){
      filter = {assignedTo : req.user.id}
    }
    const totalTasks = await Task.countDocuments(filter);
    const monthlyTasksAggregation = await Task.aggregate([
      {$match : filter},
      {
        
        $group: {
          _id: { $month: "$startDate" }, 
          count: { $sum: 1 },
        },
      },
    ]);

    // Initialize array for 12 months with 0
    const monthlyTasks = Array(12).fill(0);

    // Fill counts from aggregation
    monthlyTasksAggregation.forEach((item) => {
      monthlyTasks[item._id - 1] = item.count; // month 1 => index 0
    });

    res.json({ totalTasks, monthlyTasks });
  } catch (err) {
    console.error("Error fetching total tasks", err);
    res.status(500).json({ message: "Server Error" });
  }
};

// Get tasks whose due date is tomorrow deadlines
exports.getTasksDueTomorrow = async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);

    const dayAfterTomorrow = new Date(tomorrow);
    dayAfterTomorrow.setDate(tomorrow.getDate() + 1);


    let filter = {
      dueDate: { $gte: tomorrow, $lt: dayAfterTomorrow }
    };


    if (req.user.role !== "admin") {
      filter.assignedTo = req.user.id;
    }

    const tasks = await Task.find(filter)
      .populate("assignedTo", "name email")
      .populate("projectId", "projectName");

    res.json({ tasks });

  } catch (err) {
    console.error("Error fetching tasks due tomorrow", err);
    res.status(500).json({ message: "Server Error" });
  }
};

// Get total tasks, overdue tasks, and completed tasks for tasks page pie chart
exports.getOverdueTaskChartData = async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    let filter = {};

    if (req.user.role !== "admin") {
      filter.assignedTo = req.user.id;
    }

    const totalTasks = await Task.countDocuments(filter);

    const overdueFilter = {
      ...filter,
      dueDate: { $lt: today },
      status: { $ne: "Done" }
    };

    const overdueTasks = await Task.find(overdueFilter);

    const overdueCount = overdueTasks.length;

    const doneTasks = await Task.countDocuments({
      ...filter,
      status: "Done"
    });

    
    const allStatuses = ["To Do", "In Progress", "In Review", "Done"];
    const statusCounts = {};

    for (const status of allStatuses) {
      statusCounts[status] = await Task.countDocuments({
        ...filter,
        status
      });
    }

    res.json({
      totalTasks,
      overdueCount,
      doneTasks,
      overdueTasks,     
      statusCounts      
    });

  } catch (err) {
    console.error("Error fetching overdue task chart data", err);
    res.status(500).json({ message: "Server Error" });
  }
};


//  monthly task counts for each status of tasks + total tasks  for tasks page small bar chart and dashboard chart
exports.getMonthlyTaskStatusChart = async (req, res) => {
  try {
    
    let filter = {};
    if (req.user.role !== "admin") {
      filter.assignedTo = req.user.id;
    }

    const totalTasks = await Task.countDocuments(filter);
    const aggregation = await Task.aggregate([
      {
        $match: filter,  
      },
      {
        $group: {
          _id: {
            month: { $month: "$startDate" },
            status: "$status",
          },
          count: { $sum: 1 },
        },
      },
    ]);

   
    const result = {
      totalTasks,
      toDo: Array(12).fill(0),
      inProgress: Array(12).fill(0),
      inReview: Array(12).fill(0),
      done: Array(12).fill(0),
    };

    aggregation.forEach((item) => {
      const monthIndex = item._id.month - 1;

      switch (item._id.status) {
        case "To Do":
          result.toDo[monthIndex] = item.count;
          break;
        case "In Progress":
          result.inProgress[monthIndex] = item.count;
          break;
        case "In Review":
          result.inReview[monthIndex] = item.count;
          break;
        case "Done":
          result.done[monthIndex] = item.count;
          break;
      }
    });

    return res.json(result);
  } catch (err) {
    console.error("Error fetching monthly task status chart:", err);
    res.status(500).json({ message: "Server Error" });
  }
};
  //dough chart of tasks member details
exports.getSingleMemberTaskStats = async (req, res) => {
  try {
    const memberId = req.params.memberId;

    const member = await User.findById(memberId, "name email isMemberActive");
    if (!member) {
      return res.status(404).json({ error: "Member not found" });
    }

    const tasks = await Task.find({ assignedTo: memberId });

    const totalTasks = tasks.length;

    const todoTasks = tasks.filter((t) => t.status === "To Do").length;
    const inProgressTasks = tasks.filter((t) => t.status === "In Progress").length;
    const inReviewTasks = tasks.filter((t) => t.status === "In Review").length;
    const doneTasks = tasks.filter((t) => t.status === "Done").length;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const overdueTasks = tasks.filter((t) => {
      const due = new Date(t.dueDate);
      due.setHours(0, 0, 0, 0);
      return t.status !== "Done" && due < today;
    }).length;

    const progress =
      totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0;

    return res.status(200).json({
      member: {
        _id: member._id,
        name: member.name,
        email: member.email,
        isMemberActive: member.isMemberActive,
        totalTasks,
        todoTasks,
        inProgressTasks,
        inReviewTasks,
        doneTasks,
        overdueTasks,
        progress,
      },
    });
  } catch (err) {
    console.error("Error fetching member stats:", err);
    res.status(500).json({ error: err.message });
  }
};
//for tasks range chart
exports.getSingleMemberTaskStatsForChart = async (req, res) => {
  try {
    const memberId = req.params.memberId;
    const range = req.query.range || "currentWeek";

    const now = new Date();
    let startDate;
    let endDate;

    switch (range) {
      case "currentWeek": {
        const day = now.getDay();
        const monday = new Date(now);
        monday.setDate(now.getDate() - ((day + 6) % 7));

        const sunday = new Date(monday);
        sunday.setDate(monday.getDate() + 6);

        startDate = new Date(monday.setHours(0, 0, 0, 0));
        endDate = new Date(sunday.setHours(23, 59, 59, 999));
        break;
      }

      case "currentMonth": {
        const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
        const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0);

        startDate = new Date(firstDay.setHours(0, 0, 0, 0));
        endDate = new Date(lastDay.setHours(23, 59, 59, 999));
        break;
      }

      case "lastWeek": {
        const day = now.getDay();
        const lastMonday = new Date(now);
        lastMonday.setDate(now.getDate() - ((day + 6) % 7) - 7);

        const lastSunday = new Date(lastMonday);
        lastSunday.setDate(lastMonday.getDate() + 6);

        startDate = new Date(lastMonday.setHours(0, 0, 0, 0));
        endDate = new Date(lastSunday.setHours(23, 59, 59, 999));
        break;
      }

      case "lastMonth": {
        const firstDay = new Date(now.getFullYear(), now.getMonth() - 1, 1);
        const lastDay = new Date(now.getFullYear(), now.getMonth(), 0);

        startDate = new Date(firstDay.setHours(0, 0, 0, 0));
        endDate = new Date(lastDay.setHours(23, 59, 59, 999));
        break;
      }

      case "3months": {
        startDate = new Date(now.getFullYear(), now.getMonth() - 3, 1);
        startDate.setHours(0, 0, 0, 0);
        endDate = new Date(now.setHours(23, 59, 59, 999));
        break;
      }

      case "6months": {
        startDate = new Date(now.getFullYear(), now.getMonth() - 6, 1);
        startDate.setHours(0, 0, 0, 0);
        endDate = new Date(now.setHours(23, 59, 59, 999));
        break;
      }

      default: {
        startDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
        startDate.setHours(0, 0, 0, 0);

        endDate = new Date(now.getFullYear(), now.getMonth(), 0);
        endDate.setHours(23, 59, 59, 999);
      }
    }

    
    const tasks = await Task.find({
      assignedTo: memberId,
      startDate: { $lte: endDate },
      dueDate: { $gte: startDate }
    });

    const todo = tasks.filter(t => t.status === "To Do").length;
    const inProgress = tasks.filter(t => t.status === "In Progress").length;
    const inReview = tasks.filter(t => t.status === "In Review").length;
    const done = tasks.filter(t => t.status === "Done").length;

    const totalTasks = tasks.length;

    const today = new Date();
    today.setHours(23, 59, 59, 999);

    const overdueTasks = tasks.filter(t => {
      if (!t.dueDate) return false;

      const due = new Date(t.dueDate);
      due.setHours(23, 59, 59, 999);

      return t.status !== "Done" && due < today;
    }).length;

    return res.status(200).json({
      stats: {
        todo,
        inProgress,
        inReview,
        done,
        totalTasks,
        overdueTasks,
      },
    });

  } catch (err) {
    console.error("Error fetching member task chart stats:", err);
    res.status(500).json({ error: err.message });
  }
};

