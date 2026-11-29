const { getSessionUser } = require("../services/authService.js");

function setCurrentUser(req, res, next) {
    const { token } = req.cookies;
    if (token) {
        getSessionUser(token).then(user => {
            req.sessionUser = {
                id: user.user_id,
                name: user.username
            };
            next();
        }).catch(error => {
            next();
        });
    } else {
        next();
    }
}

function authMiddleware(req, res, next) {
    const { token } = req.cookies;
    if (token === undefined) {
        return res.status(401).json({ msg: "Unauthorized" });
    }
    getSessionUser(token).then(user => {
        req.sessionUser = {
            id: user.user_id,
            name: user.username
        };
        next();
    }).catch(error => {
        return res.status(403).json({ msg: "Unauthorized" });
    });
}

module.exports = { authMiddleware, setCurrentUser };