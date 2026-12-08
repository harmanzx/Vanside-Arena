
/* =================================
   VANSIDE ARENA - MATCHMAKING DEMO
================================= */

let matchTimer = null;

function startMatchmaking() {
    const gameElement = document.getElementById("gameSelect");
    const modeElement = document.getElementById("modeSelect");
    const teamElement = document.getElementById("teamSizeSelect");
    const regionElement = document.getElementById("regionSelect");

    if (!gameElement || !modeElement || !teamElement || !regionElement) {
        alert("Matchmaking dropdowns could not be found. Check their IDs.");
        return;
    }

    const game = gameElement.value;
    const mode = modeElement.value;
    const team = teamElement.value;
    const region = regionElement.value;

    // Show selected preferences
    document.getElementById("searchGame").textContent = game;
    document.getElementById("searchMode").textContent = mode;
    document.getElementById("searchTeam").textContent = team;
    document.getElementById("searchRegion").textContent = region;

    document.getElementById("foundGame").textContent = game;
    document.getElementById("foundMode").textContent = mode;
    document.getElementById("foundTeam").textContent = team;
    document.getElementById("foundRegion").textContent = region;

    // Reset popup screens
    document.getElementById("searchingScreen").style.display = "block";
    document.getElementById("foundScreen").style.display = "none";
    document.getElementById("acceptedScreen").style.display = "none";

    // Display popup
    document.getElementById("matchOverlay").classList.add("active");

    // Clear previous timer
    clearTimeout(matchTimer);

    // Simulate finding a match after 4.5 seconds
    matchTimer = setTimeout(() => {
        document.getElementById("searchingScreen").style.display = "none";
        document.getElementById("foundScreen").style.display = "block";
    }, 4500);
}

function acceptMatch() {
    clearTimeout(matchTimer);

    document.getElementById("foundScreen").style.display = "none";
    document.getElementById("acceptedScreen").style.display = "block";
}

function cancelMatch() {
    clearTimeout(matchTimer);

    document.getElementById("matchOverlay").classList.remove("active");
}

// Close popup when clicking outside
document.addEventListener("DOMContentLoaded", function () {
    const overlay = document.getElementById("matchOverlay");

    if (overlay) {
        overlay.addEventListener("click", function (event) {
            if (event.target === overlay) {
                cancelMatch();
            }
        });
    }
});
