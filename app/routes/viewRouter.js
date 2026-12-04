const express = require("express")
const { setCurrentUser } = require("../middleware/auth.js");
const { viewProfile, viewGame } = require("../controllers/viewController.js");

const viewRouter = express.Router();
viewRouter.use(setCurrentUser);
viewRouter.get("/profile{/:username}", viewProfile);
viewRouter.get("/games/:code", viewGame);

module.exports = viewRouter;