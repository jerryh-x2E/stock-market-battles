document.getElementById("nav-login")?.addEventListener("click", event => {
    window.location.href = "/login.html";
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