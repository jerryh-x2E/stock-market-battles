const searchDialog = document.getElementById("search");
const inviteDialog = document.getElementById("invite");
const friendRequests = document.getElementById("friend-req-list");
const friends = document.getElementById("friend-list");

const searchInput = document.getElementById("search-unfriended");
const searchResults = document.getElementById("search-results");

const gameList = document.getElementById("games");

let friend;

function appendSearchResult(username) {
    const div = document.createElement("div");
    const link = document.createElement("a");
    const button = document.createElement("button");
    
    div.className = "search-result";
    link.textContent = username;
    link.href = `/profile/${username}`;
    link.target = "_blank";
    button.textContent = "Add";

    div.append(link);
    div.append(button);

    button.addEventListener("click", event => {
        fetch(`/api/friendships/${username}`, {
            method: "POST"
        }).then(response => {
            if (response.ok) {
                const msg = document.createElement("em");
                msg.textContent = "Friend request sent";
                button.remove();
                div.append(msg);
                appendFriendRequest(true, username);
            }
        });
    });
    searchResults.append(div);
}

function appendFriendRequest(clientIsSender, username) {
    document.getElementById("no-reqs")?.remove();
    const card = document.createElement("div");
    const cardRow = document.createElement("div");
    const link = document.createElement("a");

    card.className = "friend card";
    cardRow.className = "title card-row";
    link.textContent = username;
    link.href = `/profile/${username}`;

    card.append(cardRow);
    cardRow.append(link);

    if (clientIsSender) {
        const em = document.createElement("em");
        em.textContent = "Request sent";
        cardRow.append(em);
    } else {
        const buttonPair = document.createElement("div");
        const acceptBtn = document.createElement("button");
        const declineBtn = document.createElement("button");

        buttonPair.className = "button-pair";
        acceptBtn.className = "accept";
        acceptBtn.textContent = "Accept"
        declineBtn.className = "decline";
        declineBtn.textContent = "Decline";

        acceptBtn.addEventListener("click", event => {
            fetch(`/api/friendships/${username}`, { method: "PUT" })
            .then(response => {
                if (response.ok) {
                    card.remove();
                    appendFriend(username);
                }
            });
        });

        declineBtn.addEventListener("click", event => {
            fetch(`/api/friendships/${username}`, { method: "DELETE" })
            .then(response => {
                if (response.ok) card.remove();
            });
        });

        buttonPair.append(acceptBtn);
        buttonPair.append(declineBtn);

        cardRow.append(buttonPair);
    }
    friendRequests.append(card);
}

function appendFriend(username) {
    document.getElementById("no-friends")?.remove();
    const card = document.createElement("div");
    const cardRow = document.createElement("div");
    const link = document.createElement("a");
    const button = document.createElement("button");

    card.className = "friend card";
    cardRow.className = "title card-row";
    link.href = `/profile/${username}`;
    link.textContent = username;
    button.textContent = "Invite";

    button.addEventListener("click", event => {
        friend = username;
        inviteDialog.showModal();
    });

    cardRow.append(link);
    cardRow.append(button);
    card.append(cardRow);
    friends.append(card);
}

function appendGame(game) {
    const card = document.createElement("div");
    const title = document.createElement("div");
    const gameLink = document.createElement("a");
    const footer = document.createElement("div");
    const gameInfo = document.createElement("small");
    const button = document.createElement("button");

    const dateToString = date => {
        const dateObj = new Date(date);
        return dateObj.toLocaleString("en-US", {
            timeZone: "America/New_York",
            month: "short",
            day: "numeric"
        });
    }

    card.className = "game card";
    title.className = "title card-row";
    gameInfo.className = "light";
    footer.className = "footer card-row";

    gameLink.textContent = game.name || game.code;
    gameLink.href = `/games/${game.code}`;
    gameLink.target = "_blank";

    title.append(gameLink);

    gameInfo.textContent = `Starts ${dateToString(game.start_date)}`;
    gameInfo.textContent += ` · ${game.num_players} player` + (game.num_players !== 1 ? "s" : "");

    button.textContent = "Invite";
    button.addEventListener("click", event => {
        fetch(`api/games/${game.code}/invites/${friend}`, { method: "POST" })
        .then(response => {
            if (response.ok) {
                const em = document.createElement("em");
                em.textContent = "Invite sent";
                button.remove();
                footer.append(em);
            }
        });
    });
    
    footer.append(gameInfo);
    footer.append(button);

    card.append(title);
    card.append(footer);

    gameList.append(card);
}

document.getElementById("open-search").addEventListener("click", event => {
    searchDialog.showModal();
});

document.getElementById("close-search").addEventListener("click", event => {
    searchDialog.close();
});

document.getElementById("close-invite").addEventListener("click", event => {
    inviteDialog.close();
});

inviteDialog.addEventListener("toggle", event => {
    if (event.newState === "open") {
        inviteDialog.getElementsByTagName("h2")[0].textContent = `Invite ${friend} to games`;
        document.getElementById("no-invites")?.remove();
        gameList.textContent = "";
        fetch(`/api/games/can-invite/${friend}`).then(response => {
            if (response.ok) {
                response.json().then(body => {
                    body.games.forEach(game => appendGame(game));
                    if (gameList.children.length === 0) {
                        const p = document.createElement("p");
                        p.id = "no-invites";
                        p.textContent = `You currently cannot invite ${friend} to any games.`;
                        inviteDialog.append(p);
                    }
                });
            }
        });
    }
});

let searchTimeout;
searchInput.addEventListener("input", event => {
    clearTimeout(searchTimeout);
    searchTimeout = setTimeout(() => {
        fetch(`api/friendships/find-new?usernameQuery=${searchInput.value}`).then(response => {
            if (response.ok) {
                response.json().then(body => {
                    body.users.forEach(username => appendSearchResult(username));
                });
            }
        });
    }, 250);
});

fetch("/api/friendships").then(response => {
    if (response.ok) {
        response.json().then(body => {
            for (const friendship of body.friendships) {
                if (friendship.accepted) {
                    appendFriend(friendship.username);
                } else {
                    appendFriendRequest(friendship.user_is_sender, friendship.username);
                }
            }
            if (friendRequests.children.length === 0) {
                const p = document.createElement("p");
                p.textContent = "You have no pending friend requests";
                p.id = "no-reqs";
                document.getElementById("friend-reqs").append(p);
            }
            if (friends.children.length === 0) {
                const p = document.createElement("p");
                p.textContent = "You have no friends";
                p.id = "no-friends";
                document.getElementById("friends").append(p);
            }
        });
    }
});