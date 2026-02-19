const Task = require("../../models/tasks");
const Project = require("../../models/projects");

const updateProjectProgress = async (projectId) => {
  try {
    // Fetch all tasks of this project
    const tasks = await Task.find({ projectId });

    // Calculate completed tasks
    const completedTasks = tasks.filter((t) => t.status === "Done").length;

    // Calculate percentage
    const progress = tasks.length > 0 ? (completedTasks / tasks.length) * 100 : 0;

    // Save calculated progress to project
    await Project.findByIdAndUpdate(projectId, { progress: Math.round(progress) });

    return Math.round(progress);
  } catch (error) {
    console.error("Error updating project progress:", error);
  }
};

module.exports = updateProjectProgress;
