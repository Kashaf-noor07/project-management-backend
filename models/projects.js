const mongoose = require("mongoose");

const projectSchema = new mongoose.Schema(
  {
    projectName: {type: String,required: true,trim: true,},
    clientId: { type: mongoose.Schema.Types.ObjectId,ref: "Clients", required: true,},
    assignedMembers: [{ type: mongoose.Schema.Types.ObjectId, ref: "User", },],
       attachments: [{ type: String, trim: true, }, ],
    description: {type: String, trim: true,},
    projectSource: {type: String,enum: ["Fiver", "Upwork", "LinkedIn", "Direct Client" , "Referral" , "Others"]},
    startDate: { type: Date, required: true,},
    dueDate: {type: Date,required: true, },
    budget: {type: Number,required: true,min: 0, },
    status: {type: String,enum: ["Not Started","On Hold", "Completed","Active", "Canceled" ,]},
    progress: {type: Number,default: 0,min: 0, max: 100, },
  },
  { timestamps: true }
); 

module.exports = mongoose.model("Project", projectSchema);
  