const { hasToken } = require("../services/authService.js");

async function redirect(req, res, next) {
    const { token } = req.cookies;

    let loggedIn = false;
    if (token) {
        try {
            loggedIn = await hasToken(token);
        } catch {
        }
    }

    switch (req.path) {
        case "/":
            if (loggedIn) return res.redirect("dashboard.html");
            return res.redirect("landing.html");
        case "/landing.html":
        case "/login.html":
        case "/signup.html":
            if (loggedIn) return res.redirect("/dashboard.html");
            break;
        case "/dashboard.html":
        case "/friends.html":
            if (!loggedIn) return res.redirect("/landing.html");
            break;
    }
    next();
}

module.exports = redirect;