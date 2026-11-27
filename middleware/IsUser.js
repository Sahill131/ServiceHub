function isUser(req, res, next) {



  if (req.user.role !== "User") {
    return res.status(403).send("acess denied")
  }
  next()
}

export default isUser