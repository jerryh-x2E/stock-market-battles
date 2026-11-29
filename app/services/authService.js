const pool = require("../db.js");

function insertToken(token, userId) {
    return pool.query(
        `INSERT INTO sessions (token, user_id)
        VALUES ($1, $2)`, [token, userId]
    ).then(response => true).catch(error => false);
}

function deleteSession(token) {
    return pool.query("DELETE FROM sessions WHERE token = $1", [token]).then(result => {});
}

function hasToken(token) {
    return pool.query(
        `SELECT 1 FROM sessions WHERE token = $1`, [token]
    ).then(result => result.rowCount === 1);
}

function getSessionUser(token) {
    return pool.query(
        `SELECT sessions.user_id, users.username
        FROM sessions
        JOIN users ON sessions.user_id = users.id 
        WHERE sessions.token = $1`, [token]
    ).then(result => {
        if (result.rowCount === 1) {
            return result.rows[0];
        }
        throw new RangeError();
    });
}

module.exports = { insertToken, deleteSession, hasToken, getSessionUser };