let env;
try {
    env = require("../env.json");
} catch {
    env = {
        db_config: { connectionString: process.env.DATABASE_URL },
        alpaca_key: process.env.ALPACA_KEY,
        alpaca_secret: process.env.ALPACA_SECRET
    };
}
module.exports = env;