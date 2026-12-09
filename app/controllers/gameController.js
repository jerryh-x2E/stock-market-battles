const {
    getUnjoinedGamesByCreator,
    getUserGames,
    getRankAndBalance, 
    createGame, 
    inviteFriend,
    rejectInvite,
    acceptInvite,
    getStandings
} = require("../services/gameService.js");

const { getUserId } = require("../services/userService.js");

async function getInvitableGames(req, res) {
    const { username } = req.params;
    if (!username) return res.status(400).send();
    try {
        const toInviteId = await getUserId(username);
        const games = await getUnjoinedGamesByCreator(toInviteId, req.sessionUser.id);
        res.json({ games: games });
    } catch (error) {
        if (error instanceof RangeError) {
            return res.status(400).send();
        }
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

async function makeInvite(req, res) {
    const { gameCode, friend } = req.params;
    try {
        const friendId = await getUserId(friend);
        const { code, msg } = await inviteFriend(req.sessionUser.id, gameCode, friendId);
        res.status(code).json({ msg: msg });
    } catch (error) {
        res.status(500).json({ msg: "Something went wrong" });
    }
}

async function rejectInviteHandler(req, res) {
    const { gameCode } = req.params;
    try {
        const { code, msg } = await rejectInvite(req.sessionUser.id, gameCode);
        res.status(code).json({ msg: msg });
    } catch {
        res.status(500).json({ msg: "Something went wrong" });
    }
}

async function acceptInviteHandler(req, res) {
    const { gameCode } = req.params;
    try {
        const { code, msg } = await acceptInvite(req.sessionUser.id, gameCode);
        res.status(code).send({ msg: msg });
    } catch {
        res.status(500).json({ msg: "Something went wrong" });
    }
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
    if (code >= 400) {
        return res.status(code).json({ msg: msg });
    }
    res.redirect(`/games/${msg}`);
}

function standings(req, res) {
    getStandings(req.sessionUser.id, req.params.code)
        .then(result => { res.status(result.code).json(result); });
}
 
module.exports = {
    getInvitableGames,
    getJoinedGamesHandler,
    getActiveInvitesHandler,
    getPlayerInfoHandler,
    makeInvite,
    rejectInviteHandler,
    acceptInviteHandler,
    createGameHandler,
    standings
};