const Task = require("../../models/tasks");
const User = require("../../models/User");

const updateMemberProgress = async (userId) => {
  try {

    const tasks = await Task.find({ assignedTo: userId }, "status");

    const totalTasks = tasks.length;
    const completedTasks = tasks.filter(task => task.status === "Done").length;

   
    const progress = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

 
    await User.findByIdAndUpdate(userId, { progress });

    return progress;
  } catch (error) {
    console.error(`Error updating member progress for user ${userId}:`, error);
    return 0;
  }
};

module.exports = updateMemberProgress;



