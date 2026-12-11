const pool = require("../db.js");

async function getUnjoinedGamesByCreator(userId, creatorId) {
    const result = await pool.query(
        `SELECT g.code, g.name, g.start_date, a.num_players
        FROM games AS g JOIN (
            SELECT game_code, COUNT(*) AS num_players 
            FROM user_games
            WHERE game_code IN (
                SELECT code FROM games WHERE created_by = $1
            )
            GROUP BY game_code
        ) AS a ON g.code = a.game_code
        WHERE g.code NOT IN (
            SELECT game_code FROM user_games WHERE user_id = $2
        ) AND g.start_date > NOW()`, [creatorId, userId]
    );
    result.rows.forEach(game => game.num_players = Number(game.num_players));
    return result.rows;
}

async function getUserGames(userId, joined) {
    const result = await pool.query(
        `SELECT 
            games.code,
            games.name,
            games.start_date,
            games.end_date,
            a.num_players
        FROM (
            SELECT 
                game_code,
                COUNT(*) AS num_players
            FROM user_games
            WHERE game_code IN (
                SELECT game_code 
                FROM user_games 
                WHERE user_id = $1 AND joined = $2
            ) AND joined = TRUE
            GROUP BY game_code
        ) AS a
        JOIN games ON a.game_code = games.code
        WHERE games.end_date > NOW()`, [userId, joined]
    );
    result.rows.forEach(game => game.num_players = Number(game.num_players));
    return result.rows;
}

async function getRankAndBalance(userId, gameCode) {
    const result = await pool.query(
        `SELECT "rank", rounded_balance AS balance
        FROM (
            SELECT
                RANK() OVER(ORDER BY balance DESC),
                user_id,
                ROUND(balance, 2) AS rounded_balance
            FROM (
                SELECT ug.user_id, ug.cash + COALESCE(SUM(u.s * sp.price), 0) AS balance
                FROM user_games AS ug
                LEFT JOIN LATERAL unnest(ug.tickers, ug.shares) AS u(t, s) ON TRUE
                LEFT JOIN stock_prices sp ON sp.ticker = u.t
                WHERE ug.game_code = $1 AND ug.joined = TRUE
                GROUP BY ug.user_id, ug.cash
            )
        ) WHERE user_id = $2`, [gameCode, userId]
    );

    if (result.rowCount !== 0) {
        return result.rows[0];
    }
    
    return {};
}

function getStandings(userId, gameCode) {
    return pool.query(
        `SELECT name, end_date,
                CASE WHEN NOW() < start_date THEN 'upcoming'
                     WHEN NOW() < end_date THEN 'running'
                     ELSE 'ended' END AS status
         FROM games WHERE code = $1`,
        [gameCode]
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
            [gameCode]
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
    }).catch(error => {
        console.error(error);
        return { code: 500, msg: "An error occurred" };
    });
}

function generateGameCode() {
    const chars = [];
    for (let i = 0; i < 10; i++) {
        const addUpperCaseLetter = !!Math.round(Math.random());
        const codeOffset = Math.floor(Math.random() * 26);
        const newChar = addUpperCaseLetter ? String.fromCharCode(65 + codeOffset) : String.fromCharCode(97 + codeOffset);
        chars.push(newChar);
    }
    return chars.join("");
}

async function generateNewGameCode() {
    while (true) {
        const gameCode = generateGameCode();
        const queryResult = await pool.query(
            "SELECT 1 FROM games WHERE code = $1", 
            [gameCode]
        );
        if (queryResult.rowCount === 0) {
            return gameCode;
        }
    }
}

async function startGame(gameCode) {
    const result = await pool.query(
        "SELECT 1 FROM user_games WHERE game_code = $1 AND joined = TRUE", [gameCode]
    );

    if (result.rowCount > 1) {
        pool.query(`DELETE FROM user_games WHERE game_code = $1 AND joined = FALSE`, [gameCode]);
        const endDate = (
            await pool.query(
                `SELECT end_date FROM games WHERE code = $1`, [gameCode]
            )
        ).rows[0].end_date;
        setTimeout(() => {
            endGame(gameCode);
        }, endDate - Date.now());
    } else {
        pool.query(`DELETE FROM games WHERE code = $1`, [gameCode]);
    }
}

async function endGame(gameCode) {
    const startingBalance = (
        await pool.query(
            "SELECT starting_balance FROM games WHERE code = $1",
            [gameCode]
        )
    ).rows[0].starting_balance;

    // sell all shares
    await pool.query(
        `UPDATE user_games AS ug
        SET
            cash = ug.cash + p.portfolio_value,
            tickers = '{}',
            shares = '{}'
        FROM (
            SELECT t.user_id, COALESCE(SUM(u.s * sp.price), 0) AS portfolio_value
            FROM user_games AS t
            LEFT JOIN LATERAL UNNEST(t.tickers, t.shares) AS u(t, s) ON TRUE
            LEFT JOIN stock_prices AS sp ON u.t = sp.ticker
            WHERE t.game_code = $1
            GROUP BY t.user_id
        ) AS p
        WHERE ug.game_code = $1 AND ug.user_id = p.user_id`, [gameCode]
    );

    pool.query(
        `UPDATE users AS u
        SET 
            games_played = u.games_played + 1,
            best_return = CASE
                WHEN u.best_return IS NULL THEN s.return
                WHEN s.return > u.best_return THEN s.return
                ELSE u.best_return
            END,
            games_won = CASE
                WHEN s.pos = 1 THEN games_won + 1
                ELSE u.games_won
            END
        FROM (
            SELECT 
                user_id, 
                RANK() OVER(ORDER BY cash DESC) AS pos,
                100 * (cash / $1 - 1) AS return
            FROM user_games WHERE game_code = $2
        ) AS s
        WHERE u.id = s.user_id`, [startingBalance, gameCode]
    );
}

async function startTimers() {
    const result = await pool.query(
        "SELECT code, start_date, end_date FROM games WHERE end_date > NOW()"
    );
    for (const game of result.rows) {
        const currentTime = Date.now();
        if (currentTime < game.start_date) {
            setTimeout(() => {
                startGame(game.code);
            }, game.start_date - currentTime);
        } else if (currentTime < game.end_date) {
            setTimeout(() => {
                endGame(game.code);
            }, game.end_date - currentTime);
        }
    }
}

async function createGame(creator, startDate, endDate, startingBalance, name) {
    if (name && name.length > 128) {
        return { code: 400, msg: "Name too long" };
    }

    const isValidISODate = dateStr => {
        const dateRegex = /^\d{4}-\d{2}-\d{2}/;
        if (!dateRegex.test(dateStr)) return false;

        const date = new Date(dateStr);
        if (isNaN(date.getTime())) return false;

        const [year, month, day] = dateStr.split("-").map(Number);
        return (
            date.getFullYear() === year &&
            date.getUTCMonth() === month - 1 &&
            date.getUTCDate() === day
        ); 
    }

    if (!isValidISODate(startDate) || !isValidISODate(endDate)) {
        return { code: 400, msg: "Please provide valid dates" };
    }

    if (startDate >= endDate) {
        return { code: 400, msg: "End date must come after start date" };
    }
    
    const gameCode = await generateNewGameCode();
    try {
        const startDateResult = await pool.query(
            "SELECT $1::TIMESTAMP AT TIME ZONE 'America/New_York' AS time", 
            [startDate + "T08:00:00"]
        );

        const startDateObj = startDateResult.rows[0].time;
        await pool.query(
            `INSERT INTO games (created_by, code, start_date, end_date, starting_balance, name) 
            VALUES ( $1, $2, $3, $4::TIMESTAMP AT TIME ZONE 'America/New_York', $5, $6)`, 
            [creator, gameCode, startDateObj, endDate + "T17:00:00", startingBalance, name]
        );
        setTimeout(() => {
            startGame(gameCode);
        }, startDateObj - Date.now());
        pool.query(
            `INSERT INTO user_games (user_id, game_code, joined, cash)
            VALUES ($1, $2, TRUE, $3)`, [creator, gameCode, startingBalance]
        );
        return { code: 302, msg: `/games/${gameCode}` };
    } catch (error) {
        console.error(error);
        return { code: 500, msg: "Database insertion error" };
    }
}

async function inviteFriend(userId, gameCode, friendId) {
    try {
        const canInvite = (
            await pool.query(
                `SELECT 1 FROM games WHERE code = $1 AND created_by = $2`,
                [gameCode, userId]
            )
        ).rowCount === 1;
        if (canInvite) {
            try {
                await pool.query(
                    `INSERT INTO user_games (user_id, game_code)
                    VALUES ($1, $2)`, [friendId, gameCode]
                );
                return { code: 200, msg: "OK" };
            } catch (error) {
                if (error.code === "23505") {
                    return { code: 400, msg: "Friend was already invited" };
                } else {
                    return { code: 500, msg: "Database insertion error" };
                }
            }
        } else {
            return { code: 403, msg: "Forbidden" };
        }
    } catch {
        return { code: 500, msg: "Database query error" };
    }
}

async function acceptInvite(userId, gameCode) {
    const result = await pool.query(
        `UPDATE user_games
        SET joined = TRUE,
        cash = (SELECT starting_balance FROM games WHERE code = $2)
        WHERE user_id = $1 AND game_code = $2`, 
        [userId, gameCode]
    );
    if (result.rowCount === 0) {
        return { code: 404, msg: "Invite not found" };
    }
    return { code: 200, msg: "OK" };
}

async function rejectInvite(userId, gameCode) {
    const result = await pool.query(
        "DELETE FROM user_games WHERE user_id = $1 AND game_code = $2", 
        [userId, gameCode]
    );
    if (result.rowCount === 0) {
        return { code: 404, msg: "Invite not found" };
    }
    return { code: 200, msg: "OK" };
}

function getPortfolio(userId, code) {
    return pool.query(
        `SELECT ug.cash, g.starting_balance, g.start_date,
                u.t AS ticker, u.s AS shares, sp.price, sp.prev_close
         FROM user_games ug
         JOIN games g ON g.code = ug.game_code
         LEFT JOIN LATERAL unnest(ug.tickers, ug.shares) WITH ORDINALITY AS u(t, s, n) ON TRUE
         LEFT JOIN stock_prices sp ON sp.ticker = u.t
         WHERE ug.user_id = $1 AND ug.game_code = $2 AND ug.joined = TRUE
         ORDER BY u.n`,
        [userId, code]
    ).then(result => {
        if (result.rowCount === 0) {
            return null;
        }
        const first = result.rows[0];
        const holdings = result.rows
            .filter(row => row.ticker !== null)
            .map(row => {
                let price = 0;
                if (row.price !== null) {
                    price = Number(row.price);
                }
                let change = null;
                if (row.prev_close !== null && Number(row.prev_close) !== 0) {
                    const prevClose = Number(row.prev_close);
                    change = (price - prevClose) / prevClose * 100;
                }
                return {
                    ticker: row.ticker,
                    shares: row.shares,
                    price: price,
                    value: Math.round(row.shares * price * 100) / 100,
                    change: change
                };
            });
        const cash = Number(first.cash);
        const stocksValue = Math.round(holdings.reduce((sum, h) => sum + h.value, 0) * 100) / 100;
        return {
            cash: cash,
            stocksValue: stocksValue,
            total: Math.round((cash + stocksValue) * 100) / 100,
            startingBalance: Number(first.starting_balance),
            startDate: first.start_date,
            holdings: holdings
        };
    });
}

function getPrices() {
    return pool.query(
        "SELECT ticker, price, prev_close FROM stock_prices ORDER BY ticker"
    ).then(result => result.rows.map(row => ({
        ticker: row.ticker,
        price: Number(row.price)
    })));
}
 
module.exports = {
    getUnjoinedGamesByCreator,
    getUserGames,
    getRankAndBalance,
    getStandings,
    createGame,
    inviteFriend,
    acceptInvite,
    rejectInvite,
    getPortfolio, 
    getPrices,
    startTimers
};