const gameNameInput = document.getElementById("name");
const startDateInput = document.getElementById("start-date");
const endDateInput = document.getElementById("end-date");
const startingCashInput = document.getElementById("starting-balance");
const createError = document.getElementById("create-error");
const joinedGames = document.getElementById("joined-list");
const invitedGames = document.getElementById("invited-list");

function dateToString(date) {
    const dateObj = new Date(date);
    return dateObj.toLocaleString("en-US", {
        timeZone: "America/New_York",
        month: "short",
        day: "numeric"
    });
}

function getNextWeekday() {
    const date = new Date();
    const weekday = date.getDay();
    const daysToAdd = weekday < 5 ? 1 : 8 - weekday;
    date.setDate(date.getDate() + daysToAdd);
    return date.toLocaleDateString("sv-SE", { timeZone: "America/New_York" });
}

function addDays(isoDateString, days) {
    const date = new Date(isoDateString);
    date.setDate(date.getDate() + days);
    return date.toLocaleDateString("sv-SE", { timeZone: "America/New_York" });
}

function createActiveGameCard(game) {
    const card = document.createElement("div");
    const title = document.createElement("div");
    const gameLink = document.createElement("a");
    const gameStartStatus = document.createElement("div");
    const gameInfo = document.createElement("small");

    card.className = "game card";
    title.className = "title card-row";
    gameInfo.className = "light";

    gameLink.textContent = game.name || game.code;
    gameLink.href = `/games/${game.code}`;

    const hasStarted = new Date(game.start_date) < new Date();
    gameStartStatus.className = hasStarted ? "active" : "waiting";
    gameStartStatus.textContent = hasStarted ? "Active" : "Waiting";

    title.append(gameLink);
    title.append(gameStartStatus);

    card.append(title);
    card.append(gameInfo);

    if (hasStarted) {
        gameInfo.textContent = `Ends ${dateToString(game.end_date)}`
        fetch(`/api/games/${game.code}/rank-info`).then(response => response.json()).then(body => {
            const playerInfo = document.createElement("small");
            playerInfo.textContent = `You're #${body.rank} · $${body.balance}`;
            card.append(playerInfo);
        });
    } else {
        gameInfo.textContent = `Starts ${dateToString(game.start_date)}`;
    }
    gameInfo.textContent += ` · ${game.num_players} player` + (game.num_players !== 1 ? "s" : "");

    joinedGames.append(card);
}

function putNoInvitesMessage() {
    if (invitedGames.children.length === 0) {
        const p = document.createElement("p");
        p.id = "no-invites";
        p.textContent = "You have not been invited to any games";
        document.getElementById("games-invited").append(p);
    }
}

function createInviteCard(game) {
    const card = document.createElement("div");
    const title = document.createElement("div");
    const gameLink = document.createElement("a");
    const footer = document.createElement("div");
    const gameInfo = document.createElement("small");
    const buttonPair = document.createElement("div");
    const acceptButton = document.createElement("button");
    const declineButton = document.createElement("button");

    card.className = "game card";
    title.className = "title card-row";
    footer.className = "footer card-row";
    gameInfo.className = "light";
    buttonPair.className = "button-pair";
    acceptButton.className = "accept";
    declineButton.className = "decline";

    gameLink.textContent = game.name || game.code;
    gameLink.href = `/games/${game.code}`;
    title.append(gameLink);

    gameInfo.textContent = `Starts ${dateToString(game.start_date)} · ${game.num_players} player` + (game.num_players !== 1 ? "s" : "");
    acceptButton.textContent = "Accept";
    declineButton.textContent = "Decline";

    acceptButton.addEventListener("click", event => {
        fetch(`/api/games/${game.code}/invites`, { method: "PUT" }).then(response => {
            if (response.ok) {
                card.remove();
                game.num_players++;
                document.getElementById("no-games")?.remove();
                createActiveGameCard(game);
            }
            putNoInvitesMessage();
        });
    });

    declineButton.addEventListener("click", event => {
        fetch(`/api/games/${game.code}/invites`, { method: "DELETE" }).then(response => {
            if (response.ok) card.remove();
            putNoInvitesMessage();
        });
    });

    buttonPair.append(acceptButton);
    buttonPair.append(declineButton);

    footer.append(gameInfo);
    footer.append(buttonPair);
    card.append(title);
    card.append(footer);

    invitedGames.append(card);
}

startDateInput.min = startDateInput.value = getNextWeekday();
endDateInput.min = addDays(startDateInput.min, 7);

document.getElementById("create-game").addEventListener("click", event => {
    fetch("/api/games", {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            name: gameNameInput.value,
            startDate: startDateInput.value,
            endDate: endDateInput.value,
            startingCash: startingCashInput.value
        })
    }).then(response => {
        if (!response.ok) {
            response.json().then(body => {
                createError.textContent = body.msg;
            });
        } else {
            createError.textContent = "";
            response.json().then(body => {
                window.location.href = body.url;
            });
        }
    })
});

fetch("/api/games/active").then(response => {
    if (response.ok) {
        response.json().then(body => {
            if (body.games.length === 0) {
                const p = document.createElement("p");
                p.id = "no-games";
                p.textContent = "You are not currently in any games";
                document.getElementById("games-joined").append(p);
            } else {
                body.games.forEach(game => createActiveGameCard(game));
            }
        });
    }
});

fetch("/api/games/invited").then(response => {
    if (response.ok) {
        response.json().then(body => {
            body.games.forEach(game => createInviteCard(game));
            putNoInvitesMessage();
        });
    }
});