const mongoose = require("mongoose");

const taskSchema = new mongoose.Schema(
  {
    projectId: { type: mongoose.Schema.Types.ObjectId,ref: "Project",required: true,},
    title: {type: String,required: true,trim: true, },
    description: {type: String,trim: true,},
    assignedTo: [{ type: mongoose.Schema.Types.ObjectId, ref: "User", required: true }],
    status: { type: String,  enum: ["To Do", "In Progress", "In Review", "Done"]},
    priority: {type: String, enum: ["Low", "Medium", "High"]},
    startDate: { type: Date,required: true,},
    dueDate: { type: Date, required: true, },
    attachments: [{ type: String, trim: true, }, ],
    comments: [ { userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", },
        comment: {  type: String, trim: true, },
        userName: { type: String },   
        createdAt: { type: Date, default: Date.now, },
      }, 
    ],
  },
  { timestamps: true }
);

module.exports = mongoose.model("Task", taskSchema);
