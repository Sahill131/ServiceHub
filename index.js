import express from "express"
const app = express()


import path from "path"
import usermodel from "./models/usermodel.js";
import bookingmodel from "./models/bookingmodel.js";
import reviewmodel from "./models/reviewsmodel.js";
import workermodel from "./models/wokermodel.js"

import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import cookieParser from "cookie-parser";


import upload from "./utils/multerconfig.js";
import islogin from "./middleware/IsLogin.js"
import isAdmin from "./middleware/IsAdmin.js"
import IsWorker from "./middleware/IsWorker.js"
import isUser from "./middleware/IsUser.js"

import "dotenv/config";

import sendEmail from "./utils/NodeMailer.js";
import {
  invalidateBookingUsersProfileCache,
  invalidateProfileCache,
} from "./utils/Redis.js";


import UserAuth from "./controllers/user.control.js"
import UserLogin from "./controllers/UserLogin.control.js"
import UserLogout from "./controllers/UserLogout.contoller.js"
import Booking from "./controllers/Booking.js"
import pagination from "./controllers/Pagination.js"
import Userreviews from "./controllers/Reviews.js"
import DeleteReview from "./controllers/DeleteReview.js"
import Profile from "./controllers/Profile.js"
import UserReviews from "./controllers/UserReviews.js"

import WorkerReject from "./controllers/WorkerReject.js";
import WorkerAccept from "./controllers/WorkerAccept.js";




app.use(cookieParser());

app.use(express.static('public'))

app.use(express.json())

app.use(express.urlencoded({ extended: true }))


app.set('view engine', 'ejs')




app.post('/create', UserAuth)

app.post('/check', UserLogin)


app.get('/logout', UserLogout)

app.get('/profile', islogin, isUser, Profile)

app.get("/User/Reviews", islogin, Userreviews)



app.get("/admin", islogin, isAdmin, pagination);






app.post('/booking', islogin, Booking)

app.get('/', async (req, res) => {
  let user = await usermodel.find({ role: "User" }).populate("review")
  res.render('index', { user, cookie: req.cookies.token })
})

app.get('/login', (req, res) => {
  res.render('login')
})

app.get('/register', (req, res) => {
  res.render('register')
})

app.get('/admin/login', (req, res) => {
  res.render('adminlogin')
})





app.post("/user/reviews", islogin, UserReviews)


app.get('/worker/accept/:id', WorkerAccept)


app.get('/worker/reject/:id', WorkerReject)

app.get('/admin/complete/:id', async (req, res) => {

  const id = req.params.id;

  const idd = await bookingmodel.findOne({ _id: id }).populate("user")
  if (!idd) {
    return res.status(404).send("Booking not found");
  }
  idd.Status = "Completed"
  await idd.save()
  await invalidateBookingUsersProfileCache(idd)
  res.redirect("/admin")

})




app.get("/profile/uplaod", islogin, (req, res) => {
  res.render("profilepic")
})

app.post("/uplaods", islogin, upload.single("images"), async (req, res) => {
  let users = await usermodel.findOne({ email: req.user.email })
  users.profilepic = req.file.filename;

  await users.save()
  await invalidateProfileCache(req.user.email)
  res.redirect("/profile")


})

app.get("/worker/register", (req, res) => {
  res.render("workerregister")
})

app.get("/worker/login", (req, res) => {
  res.render("workerlogin")
})



app.post("/worker/create", islogin, async (req, res) => {
  let { name, email, password, service, location, experience, job, visit, price, description } = req.body;

  let worker = await workermodel.findOne({ email: email })
  if (worker) {
    return res.status(409).send("Already Register")
  }

  bcrypt.genSalt(10, function (err, salt) {
    bcrypt.hash(password, salt, async function (err, hash) {

      let workers = await workermodel.create({
        name,
        email,
        password: hash,
        experience,
        description,
        visit,
        price,
        location,
        job,
        service,
        role: "worker",

      })

      let token = jwt.sign({ email: email, role: workers.role, _id: workers._id }, process.env.JWTSECRET)
      res.cookie("token", token, {
        httpOnly: true,
        sameSite: "strict"
      })
      return res.redirect("/worker/dashboard")
    })

  })
})


app.post('/login', async (req, res) => {

  let { email, password } = req.body

  let worker = await workermodel.findOne({ email: email })
  if (!worker) return res.status(500).send("something went wrong")



  bcrypt.compare(password, worker.password, function (err, result) {




    var token = jwt.sign({ email: email, role: worker.role, _id: worker._id }, process.env.JWTSECRET);
    res.cookie("token", token, {
      httpOnly: true
    })


    res.redirect("/worker/dashboard")

  });
})




app.get("/worker", async (req, res) => {

  let worker = await workermodel.find()
  res.render("worker", { worker })

}
)







app.get("/worker/dashboard", islogin, IsWorker, async (req, res) => {

  let workers = await bookingmodel.find({ worker: req.user._id }).populate("user")
  let wokersemail = await workermodel.findOne({ email: req.user.email }).populate("booking")
  res.render("workerdashboard", { workers, wokersemail, })

})

app.get("/User/Reviews/Delete/:id", DeleteReview)

app.get("/User/Reviews/Edit/:id", islogin, async (req, res) => {

  let id = req.params.id;

  let edit = await reviewmodel.findOne({ _id: id });

  res.render("UserReview", { edit });

});


app.post("/User/Reviews/Edit/:id", islogin, async (req, res) => {

  let { reviewname, reviwes } = req.body;
  let id = req.params.id;

  await reviewmodel.findByIdAndUpdate(
    id,
    {
      name: reviewname,
      review: reviwes
    }
  );

  res.redirect("/User/Reviews");

});










const PORT = Number(process.env.PORT) || 4000;

const server = app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
