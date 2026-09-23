import usermodel from "../models/usermodel.js"
import reviewmodel from "../models/reviewsmodel.js"


let UserReviews = async (req, res) => {

  let user = await usermodel.findOne({ email: req.user.email })
  let { reviewname, reviews } = req.body;


  let r = await reviewmodel.create({
    user: user._id,
    name: reviewname,
    review: reviews,









  })
  user.review.push(r._id);
  await user.save()

  res.redirect("/User/Reviews")

}

export default UserReviews