const express = require("express");
const {
    getUserCreatedGames,
    getJoinedGamesHandler,
    getActiveInvitesHandler,
    acceptInviteHandler,
    rejectInviteHandler,
    createGameHandler,
    getPlayerInfoHandler,
    standings
} = require("../controllers/gameController.js");
const { buy, sell } = require("../controllers/tradeController.js");
const { authMiddleware } = require("../middleware/auth.js");

const gameRouter = express.Router();

gameRouter.use(authMiddleware)
gameRouter.get("/active", getJoinedGamesHandler);
gameRouter.get("/invited", getActiveInvitesHandler);
gameRouter.get("/owned", getUserCreatedGames);
gameRouter.get("/:gameCode/rank-info", getPlayerInfoHandler);
gameRouter.post("/", createGameHandler);
// gameRouter.post("/:gameCode/invites");
gameRouter.put("/:gameCode/invites", acceptInviteHandler);
gameRouter.delete("/:gameCode/invites", rejectInviteHandler);
gameRouter.post("/:code/buy", buy);
gameRouter.post("/:code/sell", sell);
gameRouter.get("/:code/standings", standings);

module.exports = gameRouter;