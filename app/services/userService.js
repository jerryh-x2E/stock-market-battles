const bcrypt = require("bcrypt");
const pool = require("../db.js");
const saltRounds = 10;

function signUp(username, password) {
    if (username.length < 3 || username.length > 24) {
        return Promise.resolve({ 
            code: 400, 
            msg: "Username must be between 3 and 24 characters long" 
        });
    }

    const illegal = /[^a-zA-Z0-9_-]/;
    if (illegal.test(username)) {
        return Promise.resolve({
            code: 400,
            msg: "Username contains illegal characters"
        });
    }

    if (password.length < 6) {
        return Promise.resolve({
            code: 400,
            msg: "Password must be at least 6 characters long"
        });
    }
    const hash = bcrypt.hashSync(password, saltRounds);
    return pool.query(
        "INSERT INTO users (username, pw_hash) VALUES ($1, $2)", 
        [username, hash]
    ).then(result => {
        return { code: 200, msg: "OK" }; 
    }).catch(error => {
        if (error.code === "23505") { // Unique Constraint Violation
            return { code: 400, msg: "Player with this username already exists" };
        }
        return { code: 500, msg: "Something went wrong" };
    });
}

function checkLogin(username, password) {
    return pool.query(
        `SELECT username, pw_hash 
        FROM users WHERE username = $1`, [username]
    ).then(result => {
        if (result.rowCount === 0) {
            return false;
        }
        const passwordHash = result.rows[0].pw_hash;
        return bcrypt.compare(password, passwordHash);
    });
}

function checkUsername(username) {
    return pool.query(
        "SELECT username FROM users WHERE username = $1", [username]
    ).then(result => result.rowCount === 0);
}

function getUserId(username) {
    return pool.query(
        "SELECT id FROM users WHERE username = $1", [username]
    ).then(result => {
        if (result.rowCount !== 0) {
            return result.rows[0].id;
        } else {
            throw new RangeError();
        }
    });
}

function getProfileInfo(userId) {
    const stats = pool.query(
        `SELECT games_played, games_won, best_return
        FROM users WHERE id = $1`, [userId]
    ).then(result => {
        if (result.rowCount !== 0) {
            return result.rows[0];
        }
        throw new RangeError();
    });

    const games = pool.query(
        `SELECT 
            games.code, 
            games.name, 
            games.end_date < NOW() AS finished,
            ROUND(100 * (a.balance / games.starting_balance - 1), 1) AS percent_return,
            user_rank,
            num_players
        FROM (
            SELECT
                user_id,
                game_code,
                balance,
                RANK() OVER(PARTITION BY game_code ORDER BY balance DESC) AS user_rank,
                COUNT(*) OVER(PARTITION BY game_code) AS num_players
            FROM (
                SELECT ug.game_code, ug.user_id, ug.cash + COALESCE(SUM(u.s * sp.price), 0) AS balance
                FROM user_games ug
                LEFT JOIN LATERAL unnest(ug.tickers, ug.shares) AS u(t, s) ON TRUE
                LEFT JOIN stock_prices sp ON sp.ticker = u.t
                WHERE ug.game_code IN (
                    SELECT game_code FROM user_games WHERE user_id = $1
                ) AND ug.joined = TRUE
                GROUP BY ug.game_code, ug.user_id, ug.cash
            )
        ) AS a
        JOIN games ON games.code = a.game_code
        WHERE a.user_id = $1
        ORDER BY games.end_date DESC
        LIMIT 5`, [userId]
    ).then(result => {
        result.rows.forEach(game => {
            game.percent_return = Number(game.percent_return);
        });
        return result.rows;
    }).catch(error => {
        console.error(error);   
    });

    return Promise.all([stats, games]).then(values => ({
        stats: values[0],
        recentGames: values[1]
    }));
}

module.exports = { signUp, checkLogin, checkUsername, getUserId, getProfileInfo };