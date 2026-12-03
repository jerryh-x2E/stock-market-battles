const { create, join } = require("../controllers/gameController.js");

function create(req, res) {
    const { name, startDate, endDate, startingBalance } = req.body ?? {};
    createGame(req.sessionUser.id, name, startDate, endDate, startingBalance)
        .then(result => {res.status(result.code).json(result);});
}

function join(req, res) {
    joinGame(req.sessionUser.id, req.params.code)
    .then(result => {res.status(result.code).json(result);});
}
 
module.exports = { create, join };