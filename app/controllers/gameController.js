const { create, join } = require("../controllers/gameController.js");

tradeRouter.post("/", create);
tradeRouter.post("/:code/join", join);