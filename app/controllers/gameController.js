const {
    getGamesByCreator,
    getUserGames,
    getRankAndBalance, 
    createGame, 
    inviteFriend,
    rejectInvite,
    acceptInvite,
    getStandings
} = require("../services/gameService.js");

async function getUserCreatedGames(req, res) {
    try {
        const games = await getGamesByCreator(req.sessionUser.id);
        res.json({ games: games });
    } catch (error) {
        console.error(error);
        res.status(500).json({ msg: "Something went wrong" });
    }
}

async function getJoinedGamesHandler(req, res) {
    try {
        const games = await getUserGames(req.sessionUser.id, true);
        res.json({ games: games });
    } catch (error ) {
        console.error(error);
        res.status(500).json({ msg: "Something went wrong" });
    }
}

async function getActiveInvitesHandler(req, res) {
    try {
        const invitedGames = await getUserGames(req.sessionUser.id, false);
        res.json({ games: invitedGames });
    } catch {
        res.status(500).json({ msg: "Something went wrong" });
    }
}

async function getPlayerInfoHandler(req, res) {
    const { gameCode } = req.params;
    try {
        const result = await getRankAndBalance(req.sessionUser.id, gameCode);
        res.json(result);
    } catch (error) {
        res.status(500).json({ msg: "Something went wrong" });
    }
}

function rejectInviteHandler(req, res) {
    const { gameCode } = req.params;
    rejectInvite(req.sessionUser.id, gameCode);
    res.status(200).send();
}

function acceptInviteHandler(req, res) {
    const { gameCode } = req.params;
    acceptInvite(req.sessionUser.id, gameCode);
    res.status(200).send();
}

async function createGameHandler(req, res) {
    const { name, startDate, endDate, startingCash } = req.body;
    if (!startDate) {
        return res.status(400).json({ msg: "You must provide a start date" });
    }
    if (!endDate) {
        return res.status(400).json({ msg: "You must provide an end date" });
    }
    if (!startingCash) {
        return res.status(400).json({ msg: "You must provide a starting cash balance" });
    }
    if (isNaN(Number(startingCash)) || Number(startingCash) < 0) {
        return res.status(400).json({ msg: "Starting balance must be a positive number" });
    }
    const { code, msg } = await createGame(req.sessionUser.id, startDate, endDate, Number(startingCash), name);
    res.status(code).json({ msg: msg });
}

function standings(req, res) {
    getStandings(req.sessionUser.id, req.params.code)
        .then(result => { res.status(result.code).json(result); });
}
 
module.exports = {
    getUserCreatedGames,
    getJoinedGamesHandler,
    getActiveInvitesHandler,
    getPlayerInfoHandler,
    rejectInviteHandler,
    acceptInviteHandler,
    createGameHandler,
    standings
};