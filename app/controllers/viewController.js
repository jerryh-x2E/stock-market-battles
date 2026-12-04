const { getUserId, getProfileInfo } = require("../services/userService");

const loginButton = `<button id="nav-login">Log In</button>`;
const dropdownMenu = username => (
    `<div id="dropdown">
        <div id="nav-user">${username}</div>
        <div id="dropdown-contents">
            <button id="profile-link">Profile</button>
            <button id="friends-link">Friends</button>
            <button id="logout">Log Out</button>
        </div>
    </div>`
);

function percentChangeToStyle(percentChange) {
    if (!percentChange) return "";
    return "color=" + (percentChange > 0 ? "#15803D" : "#B91C1C");
}

function percentChangeToString(percentChange) {
    if (percentChange === null) return "--";
    if (percentChange === 0) return "0.0";
    const prefix = percentChange > 0 ? "▲ +" : "▼ ";
    return `${prefix}${percentChange}`;
}

async function viewProfile(req, res) {
    const username = req.params.username ?? req.sessionUser?.name;
    if (!username) return res.sendStatus(404);
    try {
        const id = await getUserId(username);
        const { stats, recentGames } = await getProfileInfo(id);
        const gameRowHtml = game => (
            `<tr>
                <td><a href="/games/${game.code}">${game.name ? game.name : game.code}</a></td>
                <td>${game.finished ? `${game.user_rank} of ${game.num_players}` : "In progress"}</td>
                <td style="${percentChangeToStyle(game.percent_return)}">${percentChangeToString(game.percent_return)}</td>
            </tr>\n`
        );

        let recentGamesTableBody = "";
        for (const game of recentGames) {
            recentGamesTableBody += gameRowHtml(game);
        }

        res.send(
            `<!DOCTYPE html>
            <html>
                <head>
                    <meta charset="utf-8">
                    <title>Friends</title>
                    <link rel="stylesheet" href="/styles/styles.css">
                    <link rel="stylesheet" href="/styles/profile.css">
                </head>
                <body>
                    <div id="nav">
                        <a id="home" href="/">
                            <img src="/logo.svg" alt="Logo">
                            <h4>Stock Market Simulator</h4>
                        </a>
                        ${req.sessionUser ? dropdownMenu(req.sessionUser.name) : loginButton}
                    </div>
                    <div id="main">
                        <h2>${id === req.sessionUser.id ? "Your" : `${username}'s`} stats</h2>
                        <div id="stats-container">
                            <div class="card stat-cell">
                                <small class="light">Games played</small>
                                <h3>${stats.games_played}</h3>
                            </div>
                            <div class="card stat-cell">
                                <small class="light">Wins</small>
                                <h3>${stats.games_won}</h3>
                            </div>
                            <div class="card stat-cell">
                                <small class="light">Best return</small>
                                <h3 style="${percentChangeToStyle(stats.best_return)}">${percentChangeToString(stats.best_return)}</h3>
                            </div>
                        </div>
                        <div class="card table-wrapper">
                            <h4>Recent games</h4>
                            <table>
                                <thead>
                                    <tr>
                                        <th>Game</th>
                                        <th>Finish</th>
                                        <th>Return</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    ${recentGamesTableBody}
                                </tbody>
                            </table>
                        </div>
                    </div>
                    <script src="/scripts/nav.js"></script>
                </body>
            </html>`
        );
    } catch (error) {
        console.error(error);
        if (error instanceof RangeError) {
            res.sendStatus(404);
        }
        res.status(500).send();
    }
}

module.exports = { viewProfile };