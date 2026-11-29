import usermodel from "../models/usermodel.js";
import redis from "../utils/Redis.js"

const Profile = async (req, res) => {
  // try {
  //   const email = req.user.email;


  //   const cacheKey = `user:profile:${email}`;


  //   const cachedUser = await redis.get(cacheKey);

  //   if (cachedUser) {


  //     const user = JSON.parse(cachedUser);

  //     return res.render("profile", { user });
  //   }


    const user = await usermodel
      .findOne({
        email: req.user.email,
        role: "User",
      })
      .populate("booking")
      .lean();

    if (!user) {
      return res.status(404).send("User not found");
    }


    // await redis.set(
    //   cacheKey,
    //   JSON.stringify(user),
    //   "EX",
    //   3600
    // );




    res.render("profile", { user });

  // } catch (error) {
  //   console.error(error);
  //   res.status(500).send("Server Error");
  }


export default Profile;