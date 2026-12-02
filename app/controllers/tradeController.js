const express = require("express");
const { authMiddleware } = require("../middleware/auth.js");
const { buyStock, sellStock } = require("../services/trades.js");

const tradeRouter = express.Router();

tradeRouter.use(authMiddleware);

tradeRouter.post("/:code/buy", (req, res) => {
    const { ticker, shares } = req.body ?? {};
    buyStock(req.sessionUser.id, req.params.code, ticker, Number(shares))
        .then(result => res.status(result.code).json(result));
});

tradeRouter.post("/:code/sell", (req, res) => {
    const { ticker, shares } = req.body ?? {};
    sellStock(req.sessionUser.id, req.params.code, ticker, Number(shares))
        .then(result => res.status(result.code).json(result));
});

module.exports = tradeRouter;