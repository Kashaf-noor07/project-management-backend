const nodemailer = require("nodemailer");
const Task = require("../models/tasks")
const User = require("../models/User");


const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
      user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
  },
});


const sendEmail = async (to, subject, htmlContent) => {
  try {
    await transporter.sendMail({
      from: `"Project Manager" <${process.env.EMAIL_USER}>`,
      to,
      subject,
     html: htmlContent,
    });
  } catch (error) {
   console.error("Email send failed:", error);

  }
};

const sendTaskAssignmentEmails = async (task) => {
  try {
    const members = await User.find({ _id: { $in: task.assignedTo } });

    for (const member of members) {
      console.log(`Sending email to: ${member.email}`);

      const emailHtml = `
        <div style="font-family: Arial, sans-serif; line-height: 1.5; color: #333;">
          <h2 style="color: #1e90ff;">New Task Assigned!</h2>
          <p>Hi <strong>${member.name}</strong>,</p>
          <p>You have been assigned a new task in <strong>${task.projectId?.projectName || 'a project'}</strong>:</p>
          <table style="width: 100%; border-collapse: collapse; margin-top: 10px;">
            <tr>
              <td style="padding: 8px; border: 1px solid #ddd;"><strong>Task:</strong></td>
              <td style="padding: 8px; border: 1px solid #ddd;">${task.title}</td>
            </tr>
            <tr>
              <td style="padding: 8px; border: 1px solid #ddd;"><strong>Deadline:</strong></td>
              <td style="padding: 8px; border: 1px solid #ddd;">${new Date(task.dueDate).toLocaleDateString()}</td>
            </tr>
            ${task.description ? `
            <tr>
              <td style="padding: 8px; border: 1px solid #ddd;"><strong>Description:</strong></td>
              <td style="padding: 8px; border: 1px solid #ddd;">${task.description}</td>
            </tr>` : ''}
          </table>
          <p style="margin-top: 15px;">Please check the <a href="${process.env.FRONTEND_URL}/tasks/${task._id}" style="color: #1e90ff;">Project Management System</a> for details.</p>
          <p style="margin-top: 20px; color: #888; font-size: 0.9rem;">- Project Management System</p>
        </div>
      `;

      await sendEmail(member.email, `🔔 New Task Assigned: ${task.title}`, emailHtml);
    }
  } catch (err) {
    console.error("Error sending assignment emails:", err.message);
  }
};


const sendDeadlineReminders = async () => {
  try {
    const now = new Date();
    const startOfToday = new Date(now.setHours(0, 0, 0, 0));
    const twoDaysLater = new Date(startOfToday.getTime() + 2 * 24 * 60 * 60 * 1000);

    const tasks = await Task.find({
      dueDate: { $lte: twoDaysLater },
      status: { $ne: "Done" },
    })
      .populate("assignedTo", "name email")
      .populate("projectId", "projectName");

    for (const task of tasks) {
      if (!task.assignedTo || task.assignedTo.length === 0) continue;

      const taskDueDate = new Date(task.dueDate);
      const daysLeft = Math.ceil((taskDueDate - startOfToday) / (1000 * 60 * 60 * 24));

      if (daysLeft <= 2 && daysLeft > 0) {
        for (const member of task.assignedTo) {
          const formattedDate = taskDueDate.toLocaleDateString();

          const emailHtml = `
            <div style="font-family: Arial, sans-serif; line-height: 1.5; color: #333;">
              <h2 style="color: #ff6600;">⏰ Task Deadline Reminder</h2>
              <p>Hi <strong>${member.name}</strong>,</p>
              <p>Your task <strong>${task.title}</strong> in project <strong>${task.projectId?.projectName || 'a project'}</strong> is due on <strong>${formattedDate}</strong>.</p>
              <p>Please make sure to complete it on time.</p>
              <p style="margin-top: 15px;">Check details here:
                <a href="${process.env.FRONTEND_URL}/tasks/${task._id}" style="color: #1e90ff;">View Task</a>
              </p>
              <p style="margin-top: 20px; color: #888; font-size: 0.9rem;">- Project Management System</p>
            </div>
          `;

          await sendEmail(
            member.email,
            `⏰ Reminder: Task "${task.title}" Deadline Approaching`,
            emailHtml
          );

          console.log(`Reminder email sent to ${member.email} for task "${task.title}"`);
        }
      }
    }
  } catch (err) {
    console.error("Error sending deadline reminders:", err.message);
  }
};


module.exports = { sendTaskAssignmentEmails, sendDeadlineReminders };
