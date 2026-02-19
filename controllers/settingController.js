
const Setting = require("../models/setting");





exports.getSettings = async(req, res) => {
  const setting = await Setting.findOne();
  res.json({ success: true, data: setting });
};



exports.updateSetting= async (req, res) => {
  try {
    const updateData = {
   
      websiteTitle: req.body.websiteTitle,
    };

    if (req.files.favicon) {
      updateData.favicon = "uploads/setting/" + req.files.favicon[0].filename;
    }
    if (req.files.sidebarLogo) {
      updateData.sidebarLogo =
        "uploads/setting/" + req.files.sidebarLogo[0].filename;
    }
    if (req.files.sidebarLogoSmall) {
      updateData.sidebarLogoSmall =
        "uploads/setting/" + req.files.sidebarLogoSmall[0].filename;
    }

    let setting = await Setting.findOne();

    if (!setting) setting = await Setting.create(updateData);
    else await setting.updateOne(updateData);

   const saved = await Setting.findOne();
return res.json({
  success: true,
  message: "Settings updated successfully",
  data: saved,
});

  } catch (err) {
    console.error(err);
    res.status(500).send("Error updating settings");
  }
}

