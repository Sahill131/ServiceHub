 import usermodel from "../models/usermodel.js"
 
 
 let Profile = async (req, res) => {

  let user = await usermodel.findOne({ email: req.user.email, role: "User" }).populate("booking")





  res.render("profile", { user,  })





} 

export default Profile
