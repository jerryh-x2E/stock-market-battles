const express = require("express");
const cookieParser = require("cookie-parser");
const env = require("../env.json");

const viewRouter = require("./routes/viewRouter.js");
const userRouter = require("./routes/userRouter.js");
const friendshipRouter = require("./routes/friendshipRouter.js");
const tradeRouter = require("./routes/tradeRouter.js");
const { startPriceUpdater } = require("./services/priceUpdater.js");

const hostname = "localhost";
const port = 3000;

const app = express();
app.use(cookieParser());
app.use(express.json());
app.use(express.static("public"));

app.use(viewRouter);
app.use(userRouter);
app.use("/api/friendships", friendshipRouter);
app.use("/api/games", tradeRouter);

app.listen(port, hostname, () => {
    console.log(`http://${hostname}:${port}`);
    startPriceUpdater(); 
});