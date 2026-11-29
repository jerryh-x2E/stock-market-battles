const express = require("express");
const { authMiddleware } = require("../middleware/auth.js");
const {
    getFriendships,
    addFriend,
    acceptFriendship,
    rejectFriendship,
    findUnfriended
} = require("../controllers/friendshipController.js");

const friendshipRouter = express.Router();

friendshipRouter.use(authMiddleware);
friendshipRouter.get("/", getFriendships);
friendshipRouter.get("/find-new", findUnfriended);
friendshipRouter.post("/:friend", addFriend);
friendshipRouter.put("/:friend", acceptFriendship);
friendshipRouter.delete("/:friend", rejectFriendship);

module.exports = friendshipRouter;