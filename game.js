const gameArea = document.getElementById("game-area");
const goat = document.getElementById("goat");
const gameMessage = document.getElementById("game-message");
const levelValue = document.getElementById("level-value");
const pointsValue = document.getElementById("points-value");
const livesValue = document.getElementById("lives-value");
const modal = document.getElementById("game-modal");
const modalTitle = document.getElementById("modal-title");
const modalBody = document.getElementById("modal-body");
const modalButton = document.getElementById("modal-button");

const GOOD_ITEMS = ["APPLE", "WHEAT", "BERRY"];
const BAD_ITEMS = ["SHOE", "SOCK", "HAMMER"];

// Map item labels to asset filenames (paths with spaces are encoded when used)
const ITEM_ASSETS = {
    APPLE: "apple.png",
    WHEAT: "wheat.png",
    BERRY: "berries.png",
    SHOE: "boot-bad.png",
    SOCK: "brick-bad.png",
    HAMMER: "pickaxe-bad.png"
};

const MAX_LEVEL = 10;
const START_LIVES = 4;

let level = 1;
let points = 0;
let lives = START_LIVES;
let isRunning = false;
let isPaused = false;
let lastSpawnTime = 0;
let lastFrameTime = 0;
let itemsCaughtThisLevel = 0;
let targetItemsThisLevel = 6;
let mouseActive = false;

const activeItems = new Set();

function setMessage(text) {
    gameMessage.textContent = text;
}

function setLevelStyle() {
    gameArea.className = `game-area level-${level}`;
}

function updateHud() {
    levelValue.textContent = String(level);
    pointsValue.textContent = String(points);
    livesValue.textContent = String(lives);
}

function levelConfig() {
    return {
        spawnInterval: Math.max(500, 1600 - level * 120),
        fallSpeed: 70 + level * 18,
        badChance: Math.min(0.5, 0.18 + level * 0.03),
        targetItems: 4 + level * 2
    };
}

function clamp(value, min, max) {
    return Math.min(Math.max(value, min), max);
}

function setGoatPosition(clientX) {
    const rect = gameArea.getBoundingClientRect();
    const goatRect = goat.getBoundingClientRect();
    const goatWidth = goatRect.width || 70;
    const x = clamp(clientX - rect.left - goatWidth / 2, 8, rect.width - goatWidth - 8);
    goat.style.left = `${x}px`;
}

function spawnItem() {
    const config = levelConfig();
    const isBad = Math.random() < config.badChance;
    const label = isBad
        ? BAD_ITEMS[Math.floor(Math.random() * BAD_ITEMS.length)]
        : GOOD_ITEMS[Math.floor(Math.random() * GOOD_ITEMS.length)];

    const item = document.createElement("div");
    item.className = `game-item ${isBad ? "bad" : "good"}`;
    const img = document.createElement("img");
    img.src = encodeURI("assets/" + (ITEM_ASSETS[label] || "apple.png"));
    img.alt = label;
    img.setAttribute("aria-hidden", "true");
    item.appendChild(img);

    const rect = gameArea.getBoundingClientRect();
    const x = Math.random() * (rect.width - 80) + 16;
    item.style.left = `${x}px`;

    const itemData = {
        element: item,
        isBad,
        y: -30,
        speed: config.fallSpeed + Math.random() * 20
    };

    item.dataset.id = String(Date.now() + Math.random());
    activeItems.add(itemData);
    gameArea.appendChild(item);
}

function removeItem(itemData) {
    if (itemData.element.parentElement) {
        itemData.element.parentElement.removeChild(itemData.element);
    }
    activeItems.delete(itemData);
}

function checkCollision(itemData) {
    const goatRect = goat.getBoundingClientRect();
    const itemRect = itemData.element.getBoundingClientRect();

    return !(
        itemRect.right < goatRect.left ||
        itemRect.left > goatRect.right ||
        itemRect.bottom < goatRect.top ||
        itemRect.top > goatRect.bottom
    );
}

function handleCatch(itemData) {
    if (itemData.isBad) {
        lives -= 1;
        setMessage("Ouch! Avoid bad items.");
    } else {
        points += 10;
        itemsCaughtThisLevel += 1;
        setMessage("Yum! Keep going.");
    }
    updateHud();
    removeItem(itemData);
}

function checkLevelUp() {
    if (itemsCaughtThisLevel >= targetItemsThisLevel) {
        if (level < MAX_LEVEL) {
            pauseGame();
            level += 1;
            itemsCaughtThisLevel = 0;
            targetItemsThisLevel = levelConfig().targetItems;
            setLevelStyle();
            showModal(
                `Level ${level - 1} complete!`,
                `Welcome to level ${level}. Items will fall faster.`
            );
        } else {
            pauseGame();
            showModal("You win!", "You cleared all levels. Play again?");
            modalButton.textContent = "Restart";
            modalButton.onclick = resetGame;
        }
    }
}

function checkGameOver() {
    if (lives <= 0) {
        pauseGame();
        showModal("Game Over", "The goat is full. Try again?");
        modalButton.textContent = "Restart";
        modalButton.onclick = resetGame;
    }
}

function updateItems(delta) {
    const rect = gameArea.getBoundingClientRect();
    activeItems.forEach((itemData) => {
        itemData.y += itemData.speed * delta;
        itemData.element.style.top = `${itemData.y}px`;

        if (checkCollision(itemData)) {
            handleCatch(itemData);
            return;
        }

        if (itemData.y > rect.height + 40) {
            removeItem(itemData);
        }
    });
}

function loop(timestamp) {
    if (!isRunning) {
        return;
    }

    if (!lastFrameTime) {
        lastFrameTime = timestamp;
    }

    const delta = (timestamp - lastFrameTime) / 1000;
    lastFrameTime = timestamp;

    if (!isPaused) {
        const config = levelConfig();
        if (timestamp - lastSpawnTime > config.spawnInterval) {
            spawnItem();
            lastSpawnTime = timestamp;
        }
        updateItems(delta);
        checkLevelUp();
        checkGameOver();
    }

    requestAnimationFrame(loop);
}

function startGame() {
    if (isRunning) {
        return;
    }
    isRunning = true;
    isPaused = false;
    lastSpawnTime = performance.now();
    lastFrameTime = 0;
    setMessage("Catch the good stuff!");
    requestAnimationFrame(loop);
}

function pauseGame() {
    isPaused = true;
}

function resumeGame() {
    isPaused = false;
    setMessage("Level " + level + " - Go!");
}

function clearItems() {
    activeItems.forEach((itemData) => removeItem(itemData));
}

function resetGame() {
    level = 1;
    points = 0;
    lives = START_LIVES;
    itemsCaughtThisLevel = 0;
    targetItemsThisLevel = levelConfig().targetItems;
    setLevelStyle();
    updateHud();
    clearItems();
    modalButton.textContent = "Continue";
    modalButton.onclick = () => {
        hideModal();
        resumeGame();
    };
    hideModal();
    resumeGame();
}

function showModal(title, body) {
    modalTitle.textContent = title;
    modalBody.textContent = body;
    modal.classList.remove("is-hidden");
}

function hideModal() {
    modal.classList.add("is-hidden");
}

gameArea.addEventListener("mousemove", (event) => {
    mouseActive = true;
    if (!isRunning) {
        startGame();
    }
    setGoatPosition(event.clientX);
});

gameArea.addEventListener("mouseleave", () => {
    setMessage("Move your mouse to resume.");
});

modalButton.addEventListener("click", () => {
    hideModal();
    resumeGame();
});

targetItemsThisLevel = levelConfig().targetItems;
updateHud();
setLevelStyle();
setMessage("Move your mouse to start.");

