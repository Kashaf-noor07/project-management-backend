require("dotenv").config();
const User =  require("../models/User")
const Clients = require("../models/clients")
const bcrypt = require("bcrypt")
const Project = require("../models/projects")

exports.addClient = async(req, res) => {
     try {
    const {
      clientName,
      clientEmail,
      clientPassword,
      clientNumber,
      clientAddress,
      clientState,
      clientCity,
      zipCode,
    } = req.body;


    if (
      !clientName ||
      !clientEmail ||
      !clientPassword ||
      !clientNumber ||
      !clientAddress ||
      !clientState ||
      !clientCity ||
      !zipCode
    ) {
      return res.status(400).json({ message: "All fields are required" });
    }

 
    const existingUser = await Clients.findOne({ clientEmail });
    if (existingUser) {
      return res.status(400).json({ message: "Email already registered" });
    }

    
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(clientPassword, salt);

 
    const newClient = new Clients({
      clientName,
      clientEmail,
      clientPassword: hashedPassword,
      clientNumber,
      clientAddress,
      clientState,
      clientCity,
      zipCode,
    });

 await newClient.save();
    res.status(201).json({ message: "Client added successfully", client: newClient });
  } catch (err) {
         console.error("Error in adding client", err);
    res.status(500).json({ error: err.message });
    }
} 


exports.getClientTable = async (req, res) => {
  try {
    const clients = await Clients.find(); 
    res.json(clients);
  } catch (err) {
    console.error("Error fetching clients for the table:", err);
    res.status(500).json({ error: err.message });
  }
};

exports.deleteClients = async (req, res) => {
  try {
    const { id } = req.params;
    const deletedClient = await Clients.findByIdAndDelete(id);
    if (!deletedClient) {
      return res.status(404).json({ message: "Client not found" });
    }
    res.json({ message: "Client deleted successfully" });
  } catch (err) {
    console.error("Error deleting client:", err);
    res.status(500).json({ error: err.message });
  }
};


exports.updateClient= async (req, res) => {
    try {
      const { id } = req.params;
      const {
        clientName,
        clientEmail,
      
        clientNumber,
        clientAddress,
        clientState,
        clientCity,
        zipCode,
      } = req.body;

      const updatedClient = await Clients.findByIdAndUpdate(
        id,
        {
          clientName,
          clientEmail,
   
          clientNumber,
          clientAddress,
          clientState,
          clientCity,
          zipCode,
        },
        { new: true }
      );

      if (!updatedClient) {
        return res.status(404).json({ message: "Client not found" });
      }

      res.status(200).json({
        message: "Client updated successfully",
        client: updatedClient,
      });
    } catch (error) {
      console.error("Error updating client:", error);
      res.status(500).json({ message: "Server error" });
    }  
  }

  
exports.toggleClientStatus = async (req, res) => {
  try {
    const client = await Clients.findById(req.params.id);
    if (!client) {
      return res.status(404).json({ message: "Client not found" });
    }

    const updatedClient = await Clients.findByIdAndUpdate(
      req.params.id,
      { $set: { isActive: !client.isActive } },
      { new: true } 
    );

    res.status(200).json({
      success: true,
      message: `Client status changed to ${updatedClient.isActive ? "Active" : "Inactive"}`,
      client: updatedClient,
    });
  } catch (err) {
    console.error("Error in toggleClientStatus:", err);
    res.status(500).json({ error: err.message });
  }
};

exports.getActiveClients = async(req,res) =>{
  try {
    const clients = await Clients.find({ isActive: true }).select("_id clientName");
  res.status(200).json({ success: true, clients });
  } catch (err) {
     console.error("Error getting active clients", err);
    res.status(500).json({ error: err.message });
  }
}




// ✅ Get client details along with assigned projects
exports.getClientWithProjects = async (req, res) => {
try {
    const clientId = req.params.id;
    const client = await Clients.findById(clientId);
    if (!client) return res.status(404).json({ message: "Client not found" });

    const projects = await Project.find({ clientId })
      .populate("assignedMembers", "name email") 
      .sort({ createdAt: -1 });

    res.json({ client, projects });
  } catch (error) {
    console.error("Error fetching client details:", error);
    res.status(500).json({ message: "Server error" });
  }
};


// controllers/clientController.js
exports.getClientChart = async (req, res) => {
  try {
    const totalClients = await Clients.countDocuments();
    const activeClients = await Clients.countDocuments({ isActive: true });
    const inactiveClients = await Clients.countDocuments({ isActive: false });

    res.json({
      labels: ["Total Clients", "Active Clients", "Inactive Clients"],
      dataValues: [totalClients, activeClients, inactiveClients],
    });
  } catch (err) {
    console.error("Error fetching client chart data:", err);
    res.status(500).json({ message: "Server Error" });
  }
};
// Get total clients and monthly clients
exports.getTotalClients = async (req, res) => {
  try {
    
   
    const totalClients = await Clients.countDocuments();

    
    const monthlyClientsAggregation = await Clients.aggregate([
      {
        $group: {
          _id: { $month: "$createdAt" }, 
          count: { $sum: 1 },
        },
      },
    ]);

    
    const monthlyClients = Array(12).fill(0);

    // Fill counts from aggregation
    monthlyClientsAggregation.forEach((item) => {
      monthlyClients[item._id - 1] = item.count; 
    });

    res.json({ totalClients, monthlyClients });
  } catch (err) {
    console.error("Error fetching total clients", err);
    res.status(500).json({ message: "Server Error" });
  }
};


