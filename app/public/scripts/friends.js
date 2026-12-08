const searchDialog = document.getElementById("search");
const inviteDialog = document.getElementById("invite");
const friendRequests = document.getElementById("friend-req-list");
const friends = document.getElementById("friend-list");

const searchInput = document.getElementById("search-unfriended");
const searchResults = document.getElementById("search-results");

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

document.getElementById("open-search").addEventListener("click", event => {
    searchDialog.showModal();
});

document.getElementById("close-search").addEventListener("click", event => {
    searchDialog.close();
});

document.getElementById("close-invite").addEventListener("click", event => {
    inviteDialog.close();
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