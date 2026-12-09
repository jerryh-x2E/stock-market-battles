const { getUserId, getProfileInfo } = require("../services/userService");
const { getMyGames, getStandings, getPortfolio, getPrices } = require("../services/gameService.js");

const loginButton = `<button id="nav-login">Log In</button>`;
const dropdownMenu = username => (
    `<div id="dropdown">
        <div id="nav-user">${username}</div>
        <div id="dropdown-contents">
            <button id="dashboard-link">Dashboard</button>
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
    return "color: " + (percentChange > 0 ? "#15803D" : "#B91C1C");
}

function percentChangeToString(percentChange) {
    if (percentChange === null) return "--";
    if (percentChange === 0) return "0.0";
    const prefix = percentChange > 0 ? "▲ +" : "▼ ";
    return `${prefix}${percentChange}`;
}

async function viewProfile(req, res) {
    const username = req.params.username ?? req.sessionUser?.name;
    if (!username) return res.redirect("/");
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

function formatDate(date) {
    return new Date(date).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}
 
function formatMoney(amount) {
    return Number(amount).toLocaleString("en-US", { style: "currency", currency: "USD" });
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
            return res.redirect("/dashboard.html"); //kicks back to dashboard if code doesn't work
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
                        <a id="home" href="/">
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

module.exports = { viewProfile, viewGame };