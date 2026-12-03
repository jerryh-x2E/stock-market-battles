const { buyStock, sellStock } = require("../services/trades.js");

tradeRouter.use(authMiddleware);

function buy(req, res) {
    const { ticker, shares } = req.body ?? {};
    buyStock(req.sessionUser.id, req.params.code, ticker, Number(shares))
        .then(result => res.status(result.code).json(result));
};

function sell(req, res) {
    const { ticker, shares } = req.body ?? {};
    sellStock(req.sessionUser.id, req.params.code, ticker, Number(shares))
        .then(result => res.status(result.code).json(result));
};

module.exports = { buy, sell };