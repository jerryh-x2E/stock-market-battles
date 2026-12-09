const pool = require("../db.js");

function getFriends(userId) {
    return pool.query(
        `SELECT b.username, a.accepted, a.user_is_sender
        FROM (
            SELECT
                CASE
                    WHEN user_low = $1 THEN user_high
                    ELSE user_low
                END AS friend_id,
                accepted,
                ((user_low = $1) = is_sender_low) AS user_is_sender
            FROM friendships 
            WHERE user_low = $1 OR user_high = $1
        ) AS a
        INNER JOIN (
            SELECT id, username FROM users
        ) AS b
        ON a.friend_id = b.id`,
        [userId]
    ).then(result => result.rows);
}

function makeFriendRequest(senderId, receiverId) {
    const values = getValues(senderId, receiverId);
    return pool.query(
        `INSERT INTO friendships 
        (user_low, user_high, is_sender_low)
        VALUES ($1, $2, $3)`, values
    ).then(
        result => ({ code: 200, msg: "OK" })
    ).catch(error => {
        if (error.code === "23505") {
            return {code: 400, msg: "Friend request already exists" };
        } else {
            return { code: 500, msg: "Database insertion error" };
        }
    });
}

function acceptFriendRequest(receiverId, senderId) {
    const values = getValues(senderId, receiverId);
    return pool.query(
        `UPDATE friendships 
        SET accepted = TRUE
        WHERE user_low = $1 AND user_high = $2 
        AND is_sender_low = $3`, values
    ).then(result => {
        if (result.rowCount === 0) {
            throw new RangeError();
        }
    }).catch(error => {
        throw error;
    });
}

function rejectFriendRequest(receiverId, senderId) {
    const values = getValues(senderId, receiverId);
    return pool.query(
        `DELETE FROM friendships 
        WHERE user_low = $1 AND user_high = $2
        AND is_sender_low = $3`, values
    ).then(result => {
        if (result.rowCount === 0) {
            throw new RangeError();
        }
    }).catch(error => {
        throw error;
    });
}

function queryUnfriended(userId, query) {
    return pool.query(
        `SELECT username FROM users 
        WHERE id != $1 AND POSITION($2 IN username) != 0
        AND id NOT IN (
            SELECT
                CASE
                    WHEN user_low = $1 THEN user_high
                    ELSE user_low
                END AS friend
            FROM friendships
            WHERE user_low = $1 OR user_high = $1
        )
        ORDER BY POSITION($2 IN username), username
        LIMIT 5`,
        [userId, query]
    ).then(result => result.rows.map(obj => obj.username));
}

function getValues(senderId, receiverId) {
    return senderId < receiverId ? 
    [senderId, receiverId, true] : 
    [receiverId, senderId, false];
}

module.exports = { 
    getFriends, 
    makeFriendRequest, 
    acceptFriendRequest, 
    rejectFriendRequest,
    queryUnfriended
};