const { getUserId } = require("../services/userService.js");
const {
    getFriends,
    makeFriendRequest,
    acceptFriendRequest,
    rejectFriendRequest,
    queryUnfriended
} = require("../services/friendshipService.js");

async function getFriendships(req, res) {
    try {
        const rows = await getFriends(req.sessionUser.id);
        res.status(200).json({ friendships: rows });
    } catch {
        res.status(500).json({ msg: "Database query error" });
    }
}

async function addFriend(req, res) {
    const { friend } = req.params;
    if (!friend) {
        return res.status(400).send();
    }
    try {
        const friendId = await getUserId(friend);
        if (req.sessionUser.id === friendId) {
            return res.status(400).json({ msg: "Cannot add self as friend" });
        }
        const result = await makeFriendRequest(req.sessionUser.id, friendId);
        res.status(result.code).json({ msg: result.msg });
    } catch (error) {
        if (error instanceof RangeError) {
            return res.status(404).json({ msg: "User does not exist" });
        }
        res.status(500).json({ msg: "Database query error" });
    }
}

async function acceptFriendship(req, res) {
    const { friend } = req.params;
    if (!friend) {
        return res.status(400).send();
    }
    try {
        const friendId = await getUserId(friend);
        await acceptFriendRequest(req.sessionUser.id, friendId);
        res.send();
    } catch (error) {
        if (error instanceof RangeError) {
            return res.status(404).json({ msg: "Friend request does not exist" });
        }
        res.status(500).json({ msg: "Database error" });
    }
}

async function rejectFriendship(req, res) {
    const { friend } = req.params;
    if (!friend) {
        return res.status(400).send();
    }
    try {
        const friendId = await getUserId(friend);
        await rejectFriendRequest(req.sessionUser.id, friendId);
        res.send();
    } catch (error) {
        if (error instanceof RangeError) {
            return res.status(404).json({ msg: "User does not exist" });
        }
        res.status(500).json({ msg: "Database error" });
    }
}

async function findUnfriended(req, res) {
    const query = req.query.usernameQuery;
    if (!query) {
        return res.status(200).json({ users: [] });
    }
    try {
        const result = await queryUnfriended(req.sessionUser.id, query);
        res.status(200).json({ users: result });
    } catch {
        res.status(500).json({ msg: "Database query error" });
    }
}

module.exports = {
    getFriendships,
    addFriend,
    acceptFriendship,
    rejectFriendship,
    findUnfriended
}