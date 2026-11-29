import workermodel from "../models/wokermodel.js"
import bcrypt from "bcrypt"
import jwt from "jsonwebtoken"


let CreateWorker = async (req, res) => {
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
}

export default CreateWorker