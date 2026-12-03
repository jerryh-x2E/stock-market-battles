const express = require("express")
const { setCurrentUser } = require("../middleware/auth.js");
const { viewProfile, viewDashboard } = require("../controllers/viewController.js");

const viewRouter = express.Router();
viewRouter.use(setCurrentUser);
viewRouter.get("/profile{/:username}", viewProfile);
viewRouter.get("/dashboard", viewDashboard);

module.exports = viewRouter;