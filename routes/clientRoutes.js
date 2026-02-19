const express= require("express");
const router = express.Router();
const authMiddleware = require("../middleware/authMiddleware")
const clientController = require("../controllers/clientController")
const roleMiddleware = require("../middleware/roleMiddleware");
router.post("/add-client" , authMiddleware, roleMiddleware("admin"), clientController.addClient);


router.get("/client-table" , authMiddleware ,roleMiddleware("admin"), clientController.getClientTable);

router.get("/active-clients", authMiddleware,roleMiddleware("admin", "member"), clientController.getActiveClients); 

router.get("/total-client", authMiddleware, roleMiddleware("admin", "member"),clientController.getTotalClients); 

router.get("/client-chart-data", authMiddleware,roleMiddleware("admin", "member"), clientController.getClientChart);

router.delete("/delete-client/:id", authMiddleware, roleMiddleware("admin"),clientController.deleteClients);

router.put("/update-client/:id", authMiddleware,roleMiddleware("admin"), clientController.updateClient);

router.put("/toggle-client/:id", authMiddleware, roleMiddleware("admin"),clientController.toggleClientStatus);

router.get("/client-details/:id", authMiddleware, roleMiddleware("admin", "member"),clientController.getClientWithProjects);
 
module.exports =router