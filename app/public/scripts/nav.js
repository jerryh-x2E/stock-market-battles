const navUserElement = document.getElementById("nav-user");

if (navUserElement && !navUserElement.textContent) {
    fetch("/api/sessions").then(response => {
        if (response.ok) {
            response.json().then(body => {
                navUserElement.textContent = body.name;
            });
        }
    });
}

document.getElementById("nav-login")?.addEventListener("click", event => {
    window.location.href = "/login.html";
});

document.getElementById("dashboard-link")?.addEventListener("click", event => {
    window.location.href = "/dashboard.html";
});

document.getElementById("profile-link")?.addEventListener("click", event => {
    window.location.href = "/profile";
});

document.getElementById("friends-link")?.addEventListener("click", event => {
    window.location.href = "/friends.html";
});

document.getElementById("logout")?.addEventListener("click", event => {
    fetch("/api/sessions", { method: "DELETE" }).then(response => {
        window.location.href = "/login.html";
    });
});