const express = require("express")
const { setCurrentUser } = require("../middleware/auth.js");
const { viewProfile } = require("../controllers/viewController.js");

const viewRouter = express.Router();
viewRouter.use(setCurrentUser);
viewRouter.get("/profile{/:username}", viewProfile);

module.exports = viewRouter;