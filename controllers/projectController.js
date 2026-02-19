require("dotenv").config();
const mongoose = require("mongoose");
const User = require("../models/User");
const Clients = require("../models/clients");
const Project = require("../models/projects");
const Task = require("../models/tasks");
const fs = require("fs");
const path = require("path");

// ✅ ADD PROJECT (Fixed)
exports.addProject = async (req, res) => {
  try {
    const {
      projectName,
      clientId,
      assignedMembers,
      description,
      projectSource,
      startDate,
      dueDate,
      budget,
      status,
    } = req.body;

    const clientExists = await Clients.findById(clientId);
    if (!clientExists) {
      return res.status(404).json({ message: "Client not found." });
    }

    // ✅ Parse assignedMembers if it's a string
    let assignedMembersParsed = [];
    if (assignedMembers) {
      try {
        assignedMembersParsed = Array.isArray(assignedMembers)
          ? assignedMembers
          : JSON.parse(assignedMembers);
      } catch {
        assignedMembersParsed = [];
      }
    }

    // ✅ Validate assigned members (only if provided)
    if (assignedMembersParsed.length > 0) {
      const members = await User.find({ _id: { $in: assignedMembersParsed } });
      if (members.length !== assignedMembersParsed.length) {
        return res
          .status(400)
          .json({ message: "Some assigned members not found." });
      }
    }

    // ✅ Handle file uploads
    const attachments = req.files ? req.files.map((f) => f.filename) : [];

    const newProject = new Project({
      projectName,
      clientId,
      attachments,
      assignedMembers: assignedMembersParsed,
      description,
      projectSource,
      startDate,
      dueDate,
      budget,
      status,
    });

    await newProject.save();

    res.status(201).json({
      message: "Project created successfully.",
      project: newProject,
    });
  } catch (err) {
    console.error("Error in adding project:", err);
    res.status(500).json({ error: err.message });
  }
};

//  Get projects that are NOT completed in task form
exports.getActiveProjects = async (req, res) => {
  try {
    const activeProjects = await Project.find({
      status: { $in: ["Not Started", "Active", "On Hold"] },
    }).select("projectName status");

    res.status(200).json({ projects: activeProjects });
  } catch (err) {
    console.error("Error fetching active projects:", err);
    res.status(500).json({ error: err.message });
  }
};

// to get members which are assigned to project to the task form
exports.getProjectMembers = async (req, res) => {
  try {
    const { projectId } = req.params;

    const project = await Project.findById(projectId).populate(
      "assignedMembers",
      "name email"
    );

    if (!project) {
      return res.status(404).json({ message: "Project not found" });
    }

    res.status(200).json({ members: project.assignedMembers });
  } catch (err) {
    console.error("Error fetching project members:", err);
    res.status(500).json({ error: err.message });
  }
};

exports.updateProject = async (req, res) => {
  try {
    const { id } = req.params;

    const {
      projectName,
      clientId,
      assignedMembers,
      description,
      startDate,
      dueDate,
      budget,
      status,
      projectSource,
    } = req.body;

    // ✅ Parse arrays safely
    let assignedArray = [];
    try {
      assignedArray = Array.isArray(assignedMembers)
        ? assignedMembers
        : JSON.parse(assignedMembers || "[]");
    } catch {
      assignedArray = [];
    }

    const removedFiles = JSON.parse(req.body.removedFiles || "[]");

    // ✅ Find project
    const project = await Project.findById(id);
    if (!project) {
      return res.status(404).json({ message: "Project not found." });
    }

    // ✅ Validate client
    if (clientId) {
      const clientExists = await Clients.findById(clientId);
      if (!clientExists) {
        return res.status(404).json({ message: "Client not found." });
      }
    }

    // ✅ Validate members
    if (assignedArray.length > 0) {
      const members = await User.find({ _id: { $in: assignedArray } });
      if (members.length !== assignedArray.length) {
        return res
          .status(400)
          .json({ message: "Some assigned members not found." });
      }
    }

    // ✅ Handle attachments
    let currentAttachments = project.attachments || [];

    // 1️⃣ Remove deleted files from server
    for (const filename of removedFiles) {
      try {
        const filePath = path.join(
          __dirname,
          "..",
          "uploads",
          "tasks",
          filename
        );
        if (fs.existsSync(filePath)) await fs.promises.unlink(filePath);
        currentAttachments = currentAttachments.filter((f) => f !== filename);
      } catch (err) {
        console.error(`Failed to delete file ${filename}:`, err.message);
      }
    }

    // 2️⃣ Add new uploaded files
    const newFiles = req.files?.map((f) => f.filename) || [];
    currentAttachments = [...currentAttachments, ...newFiles];

    // ✅ Update fields
    project.projectName = projectName || project.projectName;
    project.clientId = clientId || project.clientId;
    project.assignedMembers = assignedArray.length
      ? assignedArray
      : project.assignedMembers;
    project.description = description || project.description;
    project.projectSource = projectSource || project.projectSource;
    project.startDate = startDate || project.startDate;
    project.dueDate = dueDate || project.dueDate;
    project.budget = budget || project.budget;
    project.status = status || project.status;
    project.attachments = currentAttachments;

    const updatedProject = await project.save();

    res.status(200).json({
      message: "Project updated successfully.",
      project: updatedProject,
    });
  } catch (err) {
    console.error("Error updating project:", err);
    res.status(500).json({ error: err.message });
  }
};

exports.deleteProject = async (req, res) => {
  try {
    const { id } = req.params;

    const project = await Project.findById(id);
    if (!project) {
      return res.status(404).json({ message: "Project not found." });
    }

    // ✅ Delete all project attachments from the uploads folder
    if (project.attachments && project.attachments.length > 0) {
      for (const filename of project.attachments) {
        try {
          const filePath = path.join(
            __dirname,
            "..",
            "uploads",
            "tasks",
            filename
          );
          if (fs.existsSync(filePath)) {
            await fs.promises.unlink(filePath);
          }
        } catch (err) {
          console.error(`⚠️ Failed to delete file ${filename}:`, err.message);
        }
      }
    }

    // ✅ Delete project from database
    await Project.findByIdAndDelete(id);

    res
      .status(200)
      .json({ message: "Project and attachments deleted successfully." });
  } catch (err) {
    console.error("Error deleting project:", err);
    res.status(500).json({ error: err.message });
  }
};

exports.getProjectTable = async (req, res) => {
  try {
    let filter = {}
      if (req.user.role !== "admin"){
        filter = {assignedMembers : req.user.id}
      }
   
    const projects = await Project.find(filter)
      .populate("clientId", "clientName")
      .populate("assignedMembers", "name email");

    const projectsWithProgress = await Promise.all(
      projects.map(async (project) => {
        const tasks = await Task.find({ projectId: project._id });
        const completedTasks = tasks.filter((t) => t.status === "Done").length;
        const progress =
          tasks.length > 0 ? (completedTasks / tasks.length) * 100 : 0;

        return {
          ...project.toObject(),
          progress: Math.round(progress),
        };
      })
    );

    res.status(200).json({ projects: projectsWithProgress });
  } catch (err) {
    console.error("Error fetching projects with progress:", err);
    res.status(500).json({ error: err.message });
  }
};

exports.getProjectDetails = async (req, res) => {
  try {
    const { id } = req.params;

    const project = await Project.findById(id)
      .populate("clientId", "clientName clientEmail")
      .populate("assignedMembers", "name email role");

    if (!project) {
      return res.status(404).json({ message: "Project not found" });
    }

    const tasks = await Task.find({ projectId: id })
      .populate("assignedTo", "name email role")
      .select("title description status priority dueDate assignedTo");

    const completedTasks = tasks.filter((t) => t.status === "Done").length;
    const progress =
      tasks.length > 0 ? (completedTasks / tasks.length) * 100 : 0;

    res.status(200).json({
      project: { ...project.toObject(), progress: Math.round(progress) },
      tasks,
    });
  } catch (error) {
    console.error("Error fetching project details:", error);
    res.status(500).json({ message: "Server error" });
  }
};

//get project stats for widgets
exports.getProjectStats = async (req, res) => {
  try {
    let filter = {}
    if(req.user.role !== "admin"){
      filter = {assignedMembers : req.user.id}
    }
    const totalProjects = await Project.countDocuments(filter);

    // Count projects by specific statuses
    const statusCounts = await Project.aggregate([
    { $match: { 
      ...filter ,
      status: { $in: ["Active", "Completed", "Canceled"] } } },
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 },
        },
      },
    ]);

    const result = {
      total: totalProjects,
      Active: 0,
      Completed: 0,
      Canceled: 0,
    };

    statusCounts.forEach((item) => {
      if (result.hasOwnProperty(item._id)) {
        result[item._id] = item.count;
      }
    });

    res.status(200).json(result);
  } catch (err) {
    console.error("Error fetching project stats:", err);
    res.status(500).json({ error: err.message });
  }
};


// to get the total and active projects in barchart of dashboard
exports.getMonthlyProjectOverview = async (req, res) => {
  try {
    let filter = {}
    if (req.user.role !=="admin" ){
      filter = {assignedMembers : req.user.id}
    }
    const monthlyStats = await Project.aggregate([
      {$match : filter},
      {
        $group: {
          _id: { $month: "$startDate" },
          total: { $sum: 1 },
          active: {
            $sum: { $cond: [{ $eq: ["$status", "Active"] }, 1, 0] },
          },
          completed: {
            $sum: { $cond: [{ $eq: ["$status", "Completed"] }, 1, 0] },
          },
          canceled: {
            $sum: { $cond: [{ $eq: ["$status", "Canceled"] }, 1, 0] },
          },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    const months = [
      "Jan",
      "Feb",
      "Mar",
      "Apr",
      "May",
      "Jun",
      "Jul",
      "Aug",
      "Sep",
      "Oct",
      "Nov",
      "Dec",
    ];

    const result = months.map((month, index) => {
      const found = monthlyStats.find((item) => item._id === index + 1);
      return {
        month,
        total: found ? found.total : 0,
        active: found ? found.active : 0,
        completed: found ? found.completed : 0,
        canceled: found ? found.canceled : 0,
      };
    });

    res.status(200).json(result);
  } catch (err) {
    console.error("Error fetching monthly project overview:", err);
    res.status(500).json({ error: err.message });
  }
};

// Get total projects and monthly projects
exports.getTotalProjects = async (req, res) => {
  try {
    let filter = {}
    if(req.user.role !== "admin"){
      filter = {assignedMembers: req.user.id}
    }

    const totalProjects = await Project.countDocuments(filter);
    const monthlyProjectsAggregation = await Project.aggregate([
      {$match : filter},
      {
        $group: {
          _id: { $month: "$startDate" },
          count: { $sum: 1 },
        },
      },
    ]);
    const monthlyProjects = Array(12).fill(0);
    monthlyProjectsAggregation.forEach((item) => {
      monthlyProjects[item._id - 1] = item.count;
    });

    res.json({ totalProjects, monthlyProjects });
  } catch (err) {
    console.error("Error fetching total projects", err);
    res.status(500).json({ message: "Server Error" });
  }
};

//for range chart
exports.getSingleMemberProjectStatsForChart = async (req, res) => {
  try {
    const memberId = req.params.memberId;
    const range = req.query.range || "currentWeek";
    const now = new Date();

    let startDate, endDate;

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
        const first = new Date(now.getFullYear(), now.getMonth(), 1);
        const last = new Date(now.getFullYear(), now.getMonth() + 1, 0);

        startDate = new Date(first.setHours(0, 0, 0, 0));
        endDate = new Date(last.setHours(23, 59, 59, 999));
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
        const first = new Date(now.getFullYear(), now.getMonth() - 1, 1);
        const last = new Date(now.getFullYear(), now.getMonth(), 0);

        startDate = new Date(first.setHours(0, 0, 0, 0));
        endDate = new Date(last.setHours(23, 59, 59, 999));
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

   
    const projects = await Project.find({
      assignedMembers: memberId,

      // Project STARTS before the end of the range
      startDate: { $lte: endDate },

      // AND Project ENDS after the start of the range
      dueDate: { $gte: startDate }
    });

    const notStarted = projects.filter(p => p.status === "Not Started").length;
    const onHold = projects.filter(p => p.status === "On Hold").length;
    const active = projects.filter(p => p.status === "Active").length;
    const completed = projects.filter(p => p.status === "Completed").length;
    const canceled = projects.filter(p => p.status === "Canceled").length;

    const totalProjects = projects.length;

    const today = new Date();
    today.setHours(23, 59, 59, 999);

    const overdueProjects = projects.filter(p => {
      if (!p.dueDate) return false;
      const due = new Date(p.dueDate);
      due.setHours(23, 59, 59, 999);
      return p.status !== "Completed" && due < today;
    }).length;

    return res.status(200).json({
      stats: {
        notStarted,
        onHold,
        active,
        completed,
        canceled,
        totalProjects,
        overdueProjects,
      },
    });

  } catch (err) {
    console.error("Error fetching member project stats:", err);
    res.status(500).json({ error: err.message });
  }
};
