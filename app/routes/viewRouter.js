const express = require("express")
const { viewProfile } = require("../controllers/viewController.js");

const viewRouter = express.Router();

viewRouter.get("/profile{/:username}", viewProfile);

module.exports = viewRouter;