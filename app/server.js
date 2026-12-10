const express = require("express");
const cookieParser = require("cookie-parser");
const env = require("./config.js");

const redirect = require("./middleware/redirect.js");
const viewRouter = require("./routes/viewRouter.js");
const userRouter = require("./routes/userRouter.js");
const friendshipRouter = require("./routes/friendshipRouter.js");
const gameRouter = require("./routes/gameRouter.js");
const { startTimers } = require("./services/gameService.js");
const { startPriceUpdater } = require("./services/priceUpdater.js");

const hostname = "0.0.0.0";
const port = process.env.PORT || 3000;

const app = express();
app.use(cookieParser());
app.use(express.json());

app.get("/{*splat}", redirect);
app.use(express.static("public"));

app.use(viewRouter);
app.use(userRouter);
app.use("/api/friendships", friendshipRouter);
app.use("/api/games", gameRouter);

app.listen(port, hostname, () => {
    console.log(`http://${hostname}:${port}`);
    startPriceUpdater();
    startTimers();
});