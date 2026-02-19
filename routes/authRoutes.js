const express= require("express");
const router = express.Router();
const authController = require("../controllers/authController")
const authMiddleware = require("../middleware/authMiddleware")
// const memberController = require("../controllers/MemberController")
const roleMiddleware = require("../middleware/roleMiddleware");
router.post("/signup" , authController.signup )


router.post("/login" , authController.login )


router.get("/member-table" ,authMiddleware,roleMiddleware("admin"), authController.getMembersTable )

router.post("/forget-password" ,roleMiddleware("admin" , "member"), authController.forgetPassword )

router.get("/get-user-profile",authMiddleware,roleMiddleware("admin" , "member"), authController.getUserInfo);

router.put("/edit-user-profile" , authMiddleware,roleMiddleware("admin" , "member"), authController.editUserInfo)

router.put("/update-user-password" , authMiddleware , authController.updateUserPassword)

router.get("/active-members", authMiddleware,roleMiddleware("admin" , "member"), authController.getActiveMembers);

// router.get("/member-chart-data" ,authMiddleware, memberController.getMemberTaskStats )

router.post("/reset-password/:token" , authController.resetPassword )

router.put("/toggle-member/:id", authMiddleware,roleMiddleware("admin" , "member"), authController.toggleMemberStatus);

module.exports =router