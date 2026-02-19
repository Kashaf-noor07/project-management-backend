const express= require("express");
const router = express.Router();
const taskController = require("../controllers/taskController")
const authMiddleware = require("../middleware/authMiddleware")
const middleware = require("../middleware/multerStorage")
const roleMiddleware = require("../middleware/roleMiddleware");

router.post("/add-task" , authMiddleware ,roleMiddleware("admin" , "member"),middleware.uploadAttachments, taskController.addTask)

router.get("/task-table", authMiddleware, roleMiddleware("admin" , "member"),taskController.taskTable);

router.get("/task-status-chart", authMiddleware,roleMiddleware("admin" , "member"), taskController.getMonthlyTaskStatusChart);

router.get("/overdue-task-chart-data", authMiddleware,roleMiddleware("admin" , "member"), taskController.getOverdueTaskChartData);

router.get("/total-task", authMiddleware,roleMiddleware("admin" , "member"), taskController.getTotalTasks);

router.get("/task-deadline",authMiddleware,roleMiddleware("admin" , "member"), taskController.getTasksDueTomorrow)

router.get("/member-task-stat/:memberId", authMiddleware,roleMiddleware("admin" , "member"), taskController.getSingleMemberTaskStats);

router.post("/add-comment/:taskId", authMiddleware,roleMiddleware("admin" , "member"), taskController.addComment);

router.delete("/delete-task/:id", authMiddleware,roleMiddleware("admin" , "member"), taskController.deleteTask);

router.put("/update-task/:id" ,authMiddleware,roleMiddleware("admin" , "member"),middleware.uploadAttachments , taskController.updateTask);

router.get("/task-details/:id",authMiddleware,roleMiddleware("admin" , "member"), taskController.getTaskDetails)

router.get( "/member/:memberId/task-stats",authMiddleware,roleMiddleware("admin" , "member"),taskController.getSingleMemberTaskStatsForChart); 


module.exports =router