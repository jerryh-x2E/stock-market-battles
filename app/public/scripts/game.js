const form = document.getElementById("trade-form"); //not available when game is not running
 
if (form) {
    const code = form.dataset.code;
    const tickerSelect = document.getElementById("ticker");
    const sharesInput = document.getElementById("shares");
    const totalText = document.getElementById("trade-total");
    const message = document.getElementById("trade-message");
 
    function updateTotal() {
        const option = tickerSelect.selectedOptions[0];
        const price = option && option.dataset.price ? Number(option.dataset.price) : 0;
        const total = price * (Number(sharesInput.value) || 0);
        totalText.textContent = total.toLocaleString("en-US", { style: "currency", currency: "USD" });
    }
    tickerSelect.addEventListener("change", updateTotal);
    sharesInput.addEventListener("input", updateTotal);
    updateTotal();
 
    form.addEventListener("submit", event => {
        event.preventDefault();
        const action = event.submitter.value; // either buy or sell
 
        fetch(`/api/games/${code}/${action}`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ ticker: tickerSelect.value, shares: Number(sharesInput.value) })
        })
            .then(res => res.json())
            .then(result => {
                message.textContent = result.msg;
                if (result.code === 200) {
                    message.classList.add("success");
                    setTimeout(() => location.reload(), 800);
                } else {
                    message.classList.remove("success");
                }
            })
            .catch(() => { message.textContent = "Couldn't reach the server"; });
    });

    document.querySelectorAll(".sell-row").forEach(button => {
        button.addEventListener("click", () => {
            tickerSelect.value = button.dataset.ticker;
            sharesInput.value = button.dataset.shares;
            updateTotal();
            form.scrollIntoView({ behavior: "smooth" });
            sharesInput.focus();
        });
    });
}