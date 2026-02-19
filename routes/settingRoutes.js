const express= require("express");
const router = express.Router();
const authMiddleware = require("../middleware/authMiddleware")
const { uploadSettingsFiles } = require("../middleware/multerStorage");
const settingController = require("../controllers/settingController")
const roleMiddleware = require("../middleware/roleMiddleware");
router.put("/update-setting" , authMiddleware,roleMiddleware("admin"), uploadSettingsFiles, settingController.updateSetting )

router.get("/fetch-setting" , authMiddleware,roleMiddleware("admin", "member"),  settingController.getSettings )

module.exports =router
