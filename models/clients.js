const mongoose = require("mongoose");

const clientSchema = new mongoose.Schema({
  clientName: { type: String, required: true },
  clientEmail: { type: String, required: true, unique: true },
  clientPassword: { type: String, required: true }, 
  clientNumber: { type: Number, required: true  },
  clientAddress: { type: String, required: true},
  clientState:{ type: String, required: true},
  clientCity:{ type: String, required: true},
  zipCode:{ type: String, required: true},
  isActive: { type: Boolean, default: true },


}, { timestamps: true }); 

module.exports = mongoose.model("Clients", clientSchema);
 