document.getElementById("join-form").addEventListener("submit", event => {
    event.preventDefault();
    const code = document.getElementById("join-code").value.trim();
    const message = document.getElementById("join-message");
    fetch(`/api/games/${encodeURIComponent(code)}/join`, { method: "POST" })
        .then(res => res.json())
        .then(result => {
            if (result.code === 200) {
                location.reload();
            } else {
                message.textContent = result.msg;
            }
        })
        .catch(() => { message.textContent = "Couldn't reach the server"; });
});

document.getElementById("create-form").addEventListener("submit", event => {
    event.preventDefault();
    const message = document.getElementById("create-message");
    const start = document.getElementById("start-date").value;
    const end = document.getElementById("end-date").value;
 
    fetch("/api/games", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            name: document.getElementById("game-name").value.trim(),
            startDate: new Date(start).toISOString(),
            endDate: new Date(end).toISOString(),
            startingBalance: Number(document.getElementById("starting-cash").value)
        })
    })
        .then(res => res.json())
        .then(result => {
            if (result.code === 200) {
                location.reload();
            } else {
                message.textContent = result.msg;
            }
        })
        .catch(() => { message.textContent = "Couldn't reach the server"; });
});