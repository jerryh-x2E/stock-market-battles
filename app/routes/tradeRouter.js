const express = require("express");
const { authMiddleware } = require("../middleware/auth.js");
const { buy, sell } = require("../controllers/tradeController.js");

const tradeRouter = express.Router();

tradeRouter.use(authMiddleware);
tradeRouter.post("/:code/buy", buy);
tradeRouter.post("/:code/sell", sell);

module.exports = tradeRoute;