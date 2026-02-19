
const User =  require("../models/User")
require("dotenv").config();
const bcrypt = require("bcrypt")
const nodemailer = require("nodemailer")
const jwt = require("jsonwebtoken")

// Signup
exports.signup = async (req, res) => {
  try {
    const { name, email, password, role } = req.body;
    const exist = await User.findOne({ email });

    if (exist) return res.status(400).json({ message: "User already exists" });

    let assignedRole = role;
    const adminExit = await User.findOne({ role: "admin" });
    if (assignedRole === "admin" && adminExit) {
      return res.status(403).json({ message: "Admin already exist" });
    }
    if (!adminExit) {
      assignedRole = "admin";
    } else {
      assignedRole = "member";
    }
    const hashed = await bcrypt.hash(password, 10);
 await User.create({ name, email, password: hashed, role: assignedRole });

    res.json({ message: `User registered successfully with username ${name}` });
  } catch (err) {
    console.error("Something went wrong with signup process", err);
    res.status(500).json({ error: err.message });
  }
};



exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });

    if (!user) {
      return res
        .status(404)
        .json({ message: `User with email ${email} not found` });
    }
    const match = await bcrypt.compare(password, user.password);
    if (!match) {
      return res.status(400).json({ error: "Invalid Credentials" });
    }
    const token = jwt.sign(
      { id: user._id, role: user.role, email: user.email },
      process.env.SECRET_KEY,
      { expiresIn: "10h" }
    );

    res.json({
      message: "Login successful",
      token,
      user: {
        id: user._id,
        email: user.email,
        role: user.role,
        name: user.name,
      },
    });
  } catch (err) {
    console.error("Something went wrong with login process", err);
    res.status(500).json({ error: err.message });
  }
};

exports.forgetPassword= async(req,res) =>{
  try {
    const {email} =  req.body;
    if(!email || email.trim() === ""){
      return res.status(400).json({ message : "Plz enter your email"})
    }
    const user = await User.findOne({email})
    if(!user){
      return res.status(404).json({ message : "User not found"})
    }

    const resetToken = jwt.sign({id : user._id}, process.env.SECRET_KEY , {expiresIn :"15m"})
    const link =   `${process.env.FRONTEND_URL}/#/reset-password/${resetToken}`

    const transporter = nodemailer.createTransport({
      service  : "gmail" ,
      auth :{
         user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      }
    });
        await transporter.sendMail({
      from: `"Ibex Stack globalsmtp2024@gmail.com"`,
      to: email,
      subject: "Password Reset Link",
      html: `
       <p>Hello ${user.name},</p>
        <p>Click the link below to reset your password:</p>
        <a href="${link}">${link}</a>
        <p>This link will expire in 15 minutes.</p>
       `,
    });
    res.status(200).json({ message: "Reset Link send successfully" });
    
  } catch (err) {
    console.error("Something went wrong with forget process", err);
    res.status(500).json({ error: err.message });
  }
}

exports.resetPassword = async (req, res) => {
  try {
    const { token } = req.params;
    const { password } = req.body;

    const decoded = jwt.verify(token, process.env.SECRET_KEY);
    const user = await User.findById(decoded.id);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    const isSamePassword = await bcrypt.compare(password , user.password);
    if(isSamePassword){
      return res.status(400).json({ message: "New password cannot be same as old password." });
    }
    const hashed = await bcrypt.hash(password, 10);
    user.password = hashed;
    user.passwordChangedAt = new Date();
    await user.save();
    res.status(200).json({ message: "Password reset successful. Please login again." });
  } catch (err) {
    console.error("Error in updating password", err);
    res.status(500).json({ error: err.message });
  }
};


exports.getMembersTable = async (req, res) => {
  try { 
    const members = await User.find(
      { role: "member" },
      "name email isMemberActive"
    );
    res.status(200).json({ members });
  } catch (err) {
    console.error("Error fetching members:", err);
    res.status(500).json({ error: err.message });
  }
};



// Toggle Member Active/Inactive Status
exports.toggleMemberStatus = async (req, res) => {
  try {
    const member = await User.findById(req.params.id);
    if (!member) {
      return res.status(404).json({ message: "Member not found" });
    }

    const updatedMember = await User.findByIdAndUpdate(
      req.params.id,
      { $set: { isMemberActive: !member.isMemberActive } },
      { new: true }
    );

    res.status(200).json({
      success: true,
      message: `Member status changed to ${updatedMember.isMemberActive ? "Active" : "Inactive"}`,
      member: updatedMember,
    });
  } catch (err) {
    console.error("Error in toggleMemberStatus of member:", err);
    res.status(500).json({ error: err.message });
  }
};


// to get the active members to dropdown in project form 
exports.getActiveMembers = async (req, res) => {
  try {
    const activeMembers = await User.find(
      { isMemberActive: true },
      "_id name" 
    );

    res.status(200).json({
      success: true,
      members: activeMembers,
    });
  } catch (err) {
    console.error("Error fetching active members:", err);
    res.status(500).json({ error: err.message });
  }
};


exports.getUserInfo = async(req,res) => {
try {
  const user =await User.findById(req.user.id).select("name email role")
  if(!user){
     return res.status(404).json({ message: "User not found" });
  }
  return res.status(200).json({user})
} catch (err) {
   console.error("Error fetching user data", err);
    res.status(500).json({ error: err.message });
}
}


//for editing user data
exports.editUserInfo= async (req,res) => {
  try {
    const userId = req.user.id;
    const {name , email} = req.body;

    if(!name || !email){
          return res.status(400).json({ message: "Name and Email is required" });
    }
    
    const emailExists = await User.findOne({email , _id :{$ne : userId}})
    if(emailExists){
       return res.status(400).json({ message: "Email is alraedy Exists" });
    }
    const updateUser = await User.findByIdAndUpdate(userId ,
      { name , email },
      {new : true}
    )
    if (!updateUser){
       return res.status(404).json({ message: "User not found" });
    }
   return res.status(200).json({
  message: "User updated successfully",
  user: {
    id: updateUser._id,
    name: updateUser.name,
    email: updateUser.email,
    role: updateUser.role,
  },
});
  } catch (err) {
     console.error("Error in editing data", err);
    res.status(500).json({ error: err.message });
  }
}




exports.updateUserPassword = async (req, res) => {
  try {
    const userId = req.user.id 
    const { oldPassword, newPassword, confirmPassword } = req.body

  
    if (!oldPassword || !newPassword || !confirmPassword) {
      return res.status(400).json({ message: 'All fields are required.' })
    }

  
    if (newPassword !== confirmPassword) {
      return res.status(400).json({ message: 'Passwords do not match.' })
    }

  
    const user = await User.findById(userId)
    if (!user) {
      return res.status(404).json({ message: 'User not found.' })
    }


    const isMatch = await bcrypt.compare(oldPassword, user.password)
    if (!isMatch) {
      return res.status(400).json({ message: 'Old password is incorrect.' })
    }

   
    const salt = await bcrypt.genSalt(10)
    user.password = await bcrypt.hash(newPassword, salt)
    await user.save()

    res.json({ message: 'Password changed successfully.' })
  } catch (error) {
    console.error('Password change error:', error)
    res.status(500).json({ message: 'Server error.' })
  }
}

