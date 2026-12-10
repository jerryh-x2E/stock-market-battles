const { Pool } = require("pg");
const env = require("./config.js");

const pool = new Pool(env.db_config);
pool.connect().then(() => {
    console.log("Connected to database");
});

module.exports = pool;