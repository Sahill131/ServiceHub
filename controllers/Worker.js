import redis from "../utils/Redis.js";
import workermodel from "../models/wokermodel.js";



let worker = async (req, res) => {

  // let cachedkey = "worker:all";

  // let cached = await redis.get(cached)

  // if (cached) {
  //   let worker = JSON.pars(cached)
  //   res.render("worker", { worker })
  // }
  let worker = await workermodel.find()
  res.render("worker", { worker })
  if (!worker) {
    res.status(500).send("No workers are found !")
  }

}

export default worker