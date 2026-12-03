const { getUserId, getProfileInfo } = require("../services/userService");
const { getMyGames, getStandings, getPortfolio, getPrices } = require("../services/gameService.js");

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

function escapeHtml(text) {
    return String(text)
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#39;");
} //for valid input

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
                    <link rel="stylesheet" href="styles/styles.css">
                    <link rel="stylesheet" href="styles/profile.css">
                </head>
                <body>
                    <div id="nav">
                        <a id="home" href="/">
                            <img src="logo.svg" alt="Logo">
                            <h4>Stock Market Simulator</h4>
                        </a>
                        ${req.sessionUser ? dropdownMenu(req.sessionUser.name) : loginButton}
                    </div>
                    <div id="main">
                        <h2>${id === req.sessionUser.id ? "Your" : `${username}'s`} stats</h2>
                        <div id="stats-container">
                            <div class="stat-cell">
                                <small>Games played</small>
                                <h3>${stats.games_played}</h3>
                            </div>
                            <div class="stat-cell">
                                <small>Wins</small>
                                <h3>${stats.games_won}</h3>
                            </div>
                            <div class="stat-cell">
                                <small>Best return</small>
                                <h3 style="${percentChangeToStyle(stats.best_return)}">${percentChangeToString(stats.best_return)}</h3>
                            </div>
                        </div>
                        <div class="table-wrapper">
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
                    <script src="scripts/nav.js"></script>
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

function formatDate(date) {
    return new Date(date).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}
 
function formatMoney(amount) {
    return Number(amount).toLocaleString("en-US", { style: "currency", currency: "USD" });
}

function gameCardHtml(game) {
    let badge, line2, line3;
 
    if (game.status === "running") {
        badge = `<span class="badge active">Active</span>`;
        line2 = `Ends ${formatDate(game.endDate)} · ${game.players} players`;
        line3 = `You're #${game.rank} · ${formatMoney(game.total)}`;
    } else if (game.status === "upcoming") {
        badge = `<span class="badge waiting">Waiting</span>`;
        line2 = `Starts ${formatDate(game.startDate)} · ${game.players} players`;
        line3 = `Invite code: ${escapeHtml(game.code)}`;
    } else {
        badge = `<span class="badge ended">Ended</span>`;
        line2 = `Ended ${formatDate(game.endDate)} · ${game.players} players`;
        line3 = game.rank === 1
            ? `You won · ${formatMoney(game.total)}`
            : `You finished #${game.rank} · ${formatMoney(game.total)}`;
    }
 
    return `
        <a class="game-card" href="/games/${encodeURIComponent(game.code)}">
            <div class="game-card-header">
                <span class="game-name">${escapeHtml(game.name || game.code)}</span>
                ${badge}
            </div>
            <p class="game-detail">${line2}</p>
            <p>${line3}</p>
        </a>`;
}

async function viewDashboard(req, res) {
    if (!req.sessionUser) {
        return res.redirect("/login.html");
    }
    try {
        const games = await getMyGames(req.sessionUser.id, req.sessionUser.name);
 
        const gamesHtml = games.length === 0
            ? `<p class="empty">Create or join a game to get started.</p>`
            : games.map(gameCardHtml).join("");
 
        res.send(
            `<!DOCTYPE html>
            <html>
                <head>
                    <meta charset="utf-8">
                    <title>Dashboard</title>
                    <link rel="stylesheet" href="/styles/styles.css">
                    <link rel="stylesheet" href="/styles/dashboard.css">
                </head>
                <body>
                    <div id="nav">
                        <a id="home" href="/">
                            <img src="/logo.svg" alt="Logo">
                            <h4>Stock Market Simulator</h4>
                        </a>
                        ${dropdownMenu(escapeHtml(req.sessionUser.name))}
                    </div>
                    <div id="main">
                        <h2>Current games</h2>
                        <div id="game-list">
                            ${gamesHtml}
                        </div>
 
                        <form id="join-form" class="panel">
                            <h3>Join a game</h3>
                            <label for="join-code">Game code</label>
                            <input id="join-code" type="text" placeholder="B20E102313" required>
                            <button type="submit">Join</button>
                            <small class="error" id="join-message"></small>
                        </form>
 
                        <form id="create-form" class="panel">
                            <h3>Create a game</h3>
                            <label for="game-name">Game name</label>
                            <input id="game-name" type="text" placeholder="Friends League" maxlength="128">
                            <div class="row">
                                <div>
                                    <label for="start-date">Start date</label>
                                    <input id="start-date" type="datetime-local" required>
                                </div>
                                <div>
                                    <label for="end-date">End date</label>
                                    <input id="end-date" type="datetime-local" required>
                                </div>
                            </div>
                            <label for="starting-cash">Starting cash</label>
                            <input id="starting-cash" type="number" min="1" step="0.01" value="10000" required>
                            <button type="submit">Create game</button>
                            <small class="error" id="create-message"></small>
                        </form>
                    </div>
                    <script src="/scripts/nav.js"></script>
                    <script src="/scripts/dashboard.js"></script>
                </body>
            </html>`
        );
    } catch (error) {
        console.error(error);
        res.status(500).send();
    }
}

function timeLeft(date) {
    const minutes = Math.max(0, Math.floor((new Date(date) - Date.now()) / 60000));
    const days = Math.floor(minutes / 1440);
    const hours = Math.floor((minutes % 1440) / 60);
    if (days > 0) return `${days}d ${hours}h`;
    if (hours > 0) return `${hours}h ${minutes % 60}m`;
    return `${minutes}m`;
}

function changeHtml(percent, suffix = "") {
    if (percent === null || percent === undefined) return "";
    const rounded = Math.round(percent * 10) / 10;
    if (rounded === 0) return `<span class="change">0.0%${suffix}</span>`;
    if (rounded > 0) { //
        return `<span class="change up">▲ +${rounded}%${suffix}</span>`;
    }
    return `<span class="change down">▼ ${rounded}%${suffix}</span>`;
}
 
async function viewGame(req, res) {
    if (!req.sessionUser) {
        return res.redirect("/login.html");
    }
    const me = req.sessionUser;
    const code = req.params.code;
    try {
        const standings = await getStandings(me.id, code);
        if (standings.code !== 200) {
            return res.redirect("/dashboard"); //kicks back to dashboard if code doesn't work
        }
        const portfolio = await getPortfolio(me.id, code);
        const prices = await getPrices();
        const status = standings.status;
        let subtitle;
        if (status === "running") {
            subtitle = `Ends in ${timeLeft(standings.endDate)}`;
        } else if (status === "upcoming") {
            subtitle = `Starts ${formatDate(portfolio.startDate)}`;
        } else {
            subtitle = `Ended ${formatDate(standings.endDate)}`;
        }
        subtitle += ` · Started with ${formatMoney(portfolio.startingBalance)}`;

        let banner = "";
        if (status === "ended") {
            banner = `<div class="banner">Game over · Winner: ${escapeHtml(standings.winner)}</div>`;
        } else if (status === "upcoming") {
            banner = `<div class="banner">Trading opens ${formatDate(portfolio.startDate)}</div>`;
        }
 
        const playerRows = standings.standings.map(p => { //leaderboard
            let rowClass = "player";
            let label = escapeHtml(p.username);
            if (p.username === me.name) {
                rowClass = "player you";
                label = "You";
            }
            return `
            <div class="${rowClass}">
                <span class="rank">${p.rank}</span>
                <span class="avatar">${escapeHtml(p.username[0].toUpperCase())}</span>
                <div>
                    <div class="player-name">${label}</div>
                    <small>${formatMoney(p.total)}</small>
                </div>
            </div>`;
        }).join("");
 
        let holdingRows;
        if (portfolio.holdings.length === 0) {
            holdingRows = `<tr><td colspan="5" class="empty">You don't own any stocks yet.</td></tr>`;
        } else {
            holdingRows = portfolio.holdings.map(h => {
                let sellButton = "";
                if (status === "running") {
                    sellButton = `<button type="button" class="sell-row" data-ticker="${h.ticker}" data-shares="${h.shares}">Sell</button>`;
                }
                return `
                <tr>
                    <td>${h.ticker}</td>
                    <td>${h.shares}</td>
                    <td>${formatMoney(h.value)}</td>
                    <td>${changeHtml(h.change)}</td>
                    <td>${sellButton}</td>
                </tr>`;
            }).join("");
        }
 
        const tickerOptions = prices
            .map(p => `<option value="${p.ticker}" data-price="${p.price}">${p.ticker} · ${formatMoney(p.price)}</option>`)
            .join("");
 
        let tradePanel = "";
        if (status === "running") {
            tradePanel = `
            <form id="trade-form" class="panel" data-code="${escapeHtml(code.toUpperCase())}">
                <h3>Trade</h3>
                <label for="ticker">Stock</label>
                <select id="ticker" required>
                    <option value="">Choose a stock</option>
                    ${tickerOptions}
                </select>
                <label for="shares">Shares</label>
                <input id="shares" type="number" min="1" step="1" value="1" required>
                <div class="line"><span>Total</span><strong id="trade-total">$0.00</strong></div>
                <small class="muted">Cash available: ${formatMoney(portfolio.cash)}</small>
                <div class="buttons">
                    <button type="submit" value="buy">Buy</button>
                    <button type="submit" value="sell" class="sell">Sell</button>
                </div>
                <small class="error" id="trade-message"></small>
            </form>`;
        }
 
        const totalChange = (portfolio.total / portfolio.startingBalance - 1) * 100;
 
        res.send(
            `<!DOCTYPE html>
            <html>
                <head>
                    <meta charset="utf-8">
                    <title>${escapeHtml(standings.name || code)}</title>
                    <link rel="stylesheet" href="/styles/styles.css">
                    <link rel="stylesheet" href="/styles/game.css">
                </head>
                <body>
                    <div id="nav">
                        <a id="home" href="/dashboard">
                            <img src="/logo.svg" alt="Logo">
                            <h4>Stock Market Simulator</h4>
                        </a>
                        ${dropdownMenu(escapeHtml(me.name))}
                    </div>
                    <div id="game">
                        <aside class="panel" id="players">
                            <h3>Players</h3>
                            ${playerRows}
                        </aside>
 
                        <section id="center">
                            <div>
                                <h2>${escapeHtml(standings.name || code)}</h2>
                                <small class="muted">${subtitle}</small>
                            </div>
                            ${banner}
                            <div id="stats">
                                <div class="stat">
                                    <small>Portfolio value</small>
                                    <h3>${formatMoney(portfolio.stocksValue)}</h3>
                                </div>
                                <div class="stat">
                                    <small>Current balance</small>
                                    <h3>${formatMoney(portfolio.cash)}</h3>
                                </div>
                                <div class="stat">
                                    <small>Total</small>
                                    <h3>${formatMoney(portfolio.total)} ${changeHtml(totalChange)}</h3>
                                </div>
                            </div>
                            <div class="table-wrapper">
                                <h4>Portfolio</h4>
                                <table>
                                    <thead>
                                        <tr><th>Stock</th><th>Shares</th><th>Value</th><th>Today</th><th></th></tr>
                                    </thead>
                                    <tbody>
                                        ${holdingRows}
                                    </tbody>
                                </table>
                            </div>
                        </section>
 
                        ${tradePanel}
                    </div>
                    <script src="/scripts/nav.js"></script>
                    <script src="/scripts/game.js"></script>
                </body>
            </html>`
        );
    } catch (error) {
        console.error(error);
        res.status(500).send();
    }
}

module.exports = { viewProfile, viewDashboard, viewGame };