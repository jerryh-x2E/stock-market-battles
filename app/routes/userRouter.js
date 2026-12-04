const express = require("express");
const {logIn, logOut, register} = require("../controllers/userController");
const { authMiddleware } = require("../middleware/auth.js");
const userRouter = express.Router();

userRouter.post("/api/users", register);
userRouter.post("/api/sessions", logIn);
userRouter.get("/api/sessions", authMiddleware);
userRouter.get("/api/sessions", (req, res) => {
    res.json({ name: req.sessionUser.name });
});
userRouter.delete("/api/sessions", logOut);

module.exports = userRouter;