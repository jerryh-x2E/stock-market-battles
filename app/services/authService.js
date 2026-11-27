const pool = require("../db.js");

function insertToken(token, userId) {
    return pool.query(
        `INSERT INTO sessions (token, user_id)
        VALUES ($1, $2)`, [token, userId]
    ).then(response => true).catch(error => false);
}

function deleteSession(token) {
    return pool.query("DELETE FROM sessions WHERE token = $1", [token]).then(result => undefined);
}

function getSessionUser(token) {
    return pool.query(
        `SELECT a.user_id, b.username
        FROM sessions AS a
        JOIN users AS b ON a.user_id = b.user_id 
        WHERE token = $1`, [token]
    ).then(result => {
        if (result.rowCount === 1) {
            return result.rows[0];
        }
        throw new RangeError();
    });
}

module.exports = { insertToken, deleteSession, getSessionUser };