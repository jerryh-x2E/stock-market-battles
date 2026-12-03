const crypto = require("crypto");
const pool = require("../db.js");
const { logBalances } = require("./trades.js");

function makeCode() {
    return crypto.randomBytes(5).toString("hex").toUpperCase();
}
 
function joinGame(userId, code) {
    code = String(code || "").trim().toUpperCase();
 
    return pool.query(
        "SELECT starting_balance, end_date FROM games WHERE code = $1",
        [code]
    ).then(gameResult => {
        if (gameResult.rowCount === 0) {
            return { code: 404, msg: "No game with that code" };
        }
        const game = gameResult.rows[0];
        if (new Date(game.end_date) <= new Date()) {
            return { code: 400, msg: "This game has already ended" };
        }
 
        return pool.query(
            `INSERT INTO user_games (user_id, game_code, cash, joined)
             VALUES ($1, $2, $3, TRUE)
             ON CONFLICT (user_id, game_code) DO UPDATE
             SET joined = TRUE, cash = EXCLUDED.cash
             WHERE user_games.joined = FALSE`,
            [userId, code, game.starting_balance]
        ).then(result => {
            if (result.rowCount === 0) {
                return { code: 400, msg: "You're already in this game" };
            }
            return logBalances(userId, code).catch(() => {}).then(() => {
                return { code: 200, msg: "Joined game", game: code };
            });
        });
    }).catch(() => {
        return { code: 500, msg: "An error occurred" };
    });
}

function createGame(userId, name, startDate, endDate, startingBalance) {
    const start = new Date(startDate);
    const end = new Date(endDate);
    const balance = Number(startingBalance);
 
    if (name && String(name).length > 128) {
        return Promise.resolve({ code: 400, msg: "Game name must be 128 characters or fewer" });
    }
    if (isNaN(start) || isNaN(end)) {
        return Promise.resolve({ code: 400, msg: "Enter a valid start and end date" });
    }
    if (end <= start) {
        return Promise.resolve({ code: 400, msg: "End date must be after the start date" });
    }
    if (end <= new Date()) {
        return Promise.resolve({ code: 400, msg: "End date must be in the future" });
    }
    if (!(balance > 0) || balance > 999999.99) {
        return Promise.resolve({ code: 400, msg: "Starting cash must be between $1 and $999,999.99" });
    }
 
    const code = makeCode();
    return pool.query(
        `INSERT INTO games (code, name, start_date, end_date, starting_balance, created_by)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [code, name || null, start, end, balance, userId]
    ).then(() => {
        return joinGame(userId, code);
    }).then(joined => {
        if (joined.code !== 200) {
            return joined;
        }
        return { code: 200, msg: "Game created", game: code };
    }).catch(error => {
        if (error.code === "23505") {
            return createGame(userId, name, startDate, endDate, startingBalance);
        }
        return { code: 500, msg: "An error occurred" };
    });
}

function getStandings(userId, code) {
    code = String(code || "").trim().toUpperCase();
    return pool.query(
        `SELECT name, end_date,
                CASE WHEN NOW() < start_date THEN 'upcoming'
                     WHEN NOW() < end_date THEN 'running'
                     ELSE 'ended' END AS status
         FROM games WHERE code = $1`,
        [code]
    ).then(gameResult => {
        if (gameResult.rowCount === 0) {
            return { code: 404, msg: "No game with that code" };
        }
        const game = gameResult.rows[0];
        return pool.query( //gets users from the specific and orders them by end prices
            `SELECT ug.user_id, users.username, ug.cash + COALESCE(SUM(u.s * sp.price), 0) AS total
             FROM user_games ug
             JOIN users ON users.id = ug.user_id
             LEFT JOIN LATERAL unnest(ug.tickers, ug.shares) AS u(t, s) ON TRUE
             LEFT JOIN stock_prices sp ON sp.ticker = u.t
             WHERE ug.game_code = $1 AND ug.joined = TRUE
             GROUP BY ug.user_id, users.username, ug.cash
             ORDER BY total DESC`,
            [code]
        ).then(result => {
            if (!result.rows.some(row => row.user_id === userId)) {
                return { code: 403, msg: "You haven't joined this game" };
            } // prevents calls from outside of the browser
            const totals = result.rows.map(row => Math.round(Number(row.total) * 100) / 100); // to round off ties to a cent
            const standings = result.rows.map((row, i) => ({
                rank: totals.filter(t => t > totals[i]).length + 1, //allow ties
                username: row.username,
                total: totals[i]
            }));

            return {
                code: 200,
                name: game.name,
                status: game.status,
                endDate: game.end_date,
                winner: game.status === "ended" ? standings.filter(s => s.rank === 1).map(s => s.username).join(" and ") : null,
                standings: standings
            };
        });
    }).catch(() => {
        return { code: 500, msg: "An error occurred" };
    });
}
 
module.exports = { createGame, joinGame, getStandings };

