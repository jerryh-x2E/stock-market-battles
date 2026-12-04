const express = require("express");
const {
    getJoinedGamesHandler,
    getActiveInvitesHandler,
    acceptInviteHandler,
    rejectInviteHandler,
    createGameHandler,
    getPlayerInfoHandler
} = require("../controllers/gameController.js");

const gameRouter = express.Router();

gameRouter.get("/active", getJoinedGamesHandler);
gameRouter.get("/invited", getActiveInvitesHandler);
gameRouter.get("/:gameCode/rank-info", getPlayerInfoHandler);
gameRouter.post("/", createGameHandler);
// gameRouter.post("/:gameCode/invites");
gameRouter.put("/:gameCode/invites", acceptInviteHandler);
gameRouter.delete("/:gameCode/invites", rejectInviteHandler);

module.exports = gameRouter;