const mongoose = require("mongoose");

const SettingSchema = new mongoose.Schema(
  {
   
 websiteTitle: { type: String, default: "Client Management System"},
    favicon: { type: String, default: "" },         
    sidebarLogo: { type: String, default: "" },      
    sidebarLogoSmall: { type: String, default: "" }, 
   
  },
  { timestamps: true }
);

module.exports = mongoose.model("Setting", SettingSchema);
