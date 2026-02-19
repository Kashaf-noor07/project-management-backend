const multer = require("multer");
const path = require("path");
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, "uploads/tasks"); 
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + path.extname(file.originalname));
  },
});

const upload = multer({ storage });

exports.uploadAttachments = upload.array("attachments");







// SETTINGS UPLOAD (favicon, sidebar logos)
const settingsStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, "uploads/setting"); 
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + "-" + file.originalname);
  },
});

// Allow multiple types of images
const settingsUpload = multer({
  storage: settingsStorage,
});

exports.uploadSettingsFiles = settingsUpload.fields([
  { name: "favicon", maxCount: 1 },
  { name: "sidebarLogo", maxCount: 1 },
  { name: "sidebarLogoSmall", maxCount: 1 },
]);
