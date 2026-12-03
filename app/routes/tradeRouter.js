const express = require("express");
const { authMiddleware } = require("../middleware/auth.js");
const { buy, sell } = require("../controllers/tradeController.js");
const { create, join, standings } = require("../controllers/gameController.js");

const tradeRouter = express.Router();

tradeRouter.use(authMiddleware);
tradeRouter.post("/", create);
tradeRouter.post("/:code/join", join); 
tradeRouter.post("/:code/buy", buy);
tradeRouter.post("/:code/sell", sell);
tradeRouter.get("/:code/standings", standings);

module.exports = tradeRouter;