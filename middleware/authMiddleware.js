const jwt = require("jsonwebtoken");
const User = require("../models/User");
require("dotenv").config();

async function authMiddleware(req, res, next) {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];

  if (!token) return res.status(401).json({ error: "Access denied, token missing" });

  try {
    const verified = jwt.verify(token, process.env.SECRET_KEY);
    const user = await User.findById(verified.id);
    if (!user) return res.status(404).json({ error: "User not found" });

   
    if (user.passwordChangedAt && verified.iat * 1000 < user.passwordChangedAt.getTime()) {
      return res.status(401).json({ error: "Token expired due to password change. Please login again." });
    }

    req.user = { id: user._id, email: user.email, role: user.role,userName : user.name };
    next();
  } catch (err) {
    res.status(401).json({ error: "Invalid token" });
  }
}

module.exports = authMiddleware;

