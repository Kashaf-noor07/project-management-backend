const express= require("express");
const router = express.Router();
const authMiddleware = require("../middleware/authMiddleware")
const projectController = require("../controllers/projectController")
const middleware = require("../middleware/multerStorage")
const roleMiddleware = require("../middleware/roleMiddleware");
router.post("/add-project" , authMiddleware ,roleMiddleware("admin" , "member"),middleware.uploadAttachments, projectController.addProject);


router.get("/project-table" , authMiddleware ,roleMiddleware("admin" , "member"), projectController.getProjectTable);

router.get("/active-projects", authMiddleware,roleMiddleware("admin" , "member"), projectController.getActiveProjects);

router.get("/total-project", authMiddleware,roleMiddleware("admin" , "member"), projectController.getTotalProjects);

router.get("/project-stats-widgets", authMiddleware,roleMiddleware("admin" , "member"), projectController.getProjectStats);

router.get("/project-chart-data" , authMiddleware,roleMiddleware("admin" , "member"), projectController.getMonthlyProjectOverview)

router.get("/project-members/:projectId",authMiddleware,roleMiddleware("admin" , "member"),projectController.getProjectMembers);

router.get("/project-details/:id",authMiddleware,roleMiddleware("admin" , "member"), projectController.getProjectDetails);

router.delete("/delete-project/:id", authMiddleware,roleMiddleware("admin" , "member"), projectController.deleteProject);

router.put("/update-project/:id", authMiddleware,roleMiddleware("admin" , "member"),middleware.uploadAttachments ,projectController.updateProject);

router.get ("/member/:memberId/project-stats" , authMiddleware ,roleMiddleware("admin" , "member"), projectController.getSingleMemberProjectStatsForChart)



module.exports =router