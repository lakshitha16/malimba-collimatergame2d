/**
 * Malimba Collimator Game 2D
 * Phase 01 - Initialize game project
 */

const GAME_CONFIG = {
    width: 800,
    height: 600,
    backgroundColor: "#161b22",
};

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

// Configure game dimensions
canvas.width = GAME_CONFIG.width;
canvas.height = GAME_CONFIG.height;

let lastTimestamp = 0;

/**
 * Update game state.
 * @param {number} dt - Delta time in seconds since the last frame.
 */
function update(dt) {
    // Game logic updates will go here
}

/**
 * Render the current frame to the canvas.
 * @param {CanvasRenderingContext2D} context - The 2D rendering context.
 */
function render(context) {
    context.fillStyle = GAME_CONFIG.backgroundColor;
    context.fillRect(0, 0, canvas.width, canvas.height);
}

/**
 * Main animation loop driven by requestAnimationFrame.
 * @param {number} timestamp - High-resolution timestamp provided by requestAnimationFrame.
 */
function gameLoop(timestamp) {
    if (!lastTimestamp) {
        lastTimestamp = timestamp;
    }

    const dt = (timestamp - lastTimestamp) / 1000;
    lastTimestamp = timestamp;

    update(dt);
    render(ctx);

    requestAnimationFrame(gameLoop);
}

// Start the main animation loop
requestAnimationFrame(gameLoop);
