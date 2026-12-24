/**
 * Malimba Collimator Game 2D
 * Phase 20 - Final testing and optimization
 */

const PITCH_PRESETS = [
    { note: "C4", pitchAngle: -0.26, slitWidth: 26 },
    { note: "D4", pitchAngle: -0.13, slitWidth: 20 },
    { note: "E4", pitchAngle: 0, slitWidth: 12 },
    { note: "F4", pitchAngle: 0.13, slitWidth: 20 },
    { note: "G4", pitchAngle: 0.26, slitWidth: 26 },
];

const GAME_CONFIG = {
    width: 800,
    height: 600,
    backgroundColor: "#141018",
};

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

canvas.width = GAME_CONFIG.width;
canvas.height = GAME_CONFIG.height;

let lastTimestamp = 0;
let elapsedTime = 0;

// Organized game object state variables
const gameState = {
    source: {
        x: 135,
        y: 332,
        radius: 20,
        angle: 0,
        color: "#ffb347",
        glowColor: "rgba(255, 179, 71, 0.35)",
        active: true,
    },
    collimator: {
        selectedNode: "nodeA",
        draggingNode: null,
        nodeA: {
            x: 330,
            y: 332,
            radius: 18,
            slitWidth: 28,
            pitchAngle: 0,
            pitchIndex: 2,
            color: "#6ee7b7",
        },
        nodeB: {
            x: 470,
            y: 332,
            radius: 18,
            slitWidth: 18,
            pitchAngle: 0,
            pitchIndex: 2,
            color: "#6ee7b7",
        },
        nodeC: {
            x: 545,
            y: 332,
            radius: 18,
            slitWidth: 20,
            pitchAngle: 0,
            pitchIndex: 2,
            color: "#6ee7b7",
            enabled: false,
        },
    },
    targetAperture: {
        x: 665,
        y: 332,
        radius: 24,
        innerRadius: 12,
        color: "#93c5fd",
        aligned: false,
        status: "idle", // "idle" | "aligned" | "misaligned"
        activeIndex: 1,
        positions: [
            { x: 665, y: 255, label: "Upper" },
            { x: 665, y: 332, label: "Center" },
            { x: 665, y: 410, label: "Lower" },
        ],
    },
    paths: [
        { from: "source", to: "nodeA" },
        { from: "nodeA", to: "nodeB" },
        { from: "nodeB", to: "targetAperture" },
    ],
    player: {
        x: 400,
        y: 490,
        radius: 14,
        speed: 190,
        facingX: 0,
        facingY: -1,
        color: "#f5d061",
    },
    beam: {
        particles: [],
        spawnTimer: 0,
        spawnInterval: 0.14,
        speed: 240,
        rayOffsets: [-12, -6, 0, 6, 12],
        collimated: false,
    },
    dampeners: [
        { x: 240, y: 260, radius: 18, phaseOffset: 0.0, period: 2.0, active: false, pulse: 0 },
        { x: 240, y: 405, radius: 18, phaseOffset: 0.5, period: 2.0, active: false, pulse: 0 },
        { x: 560, y: 260, radius: 18, phaseOffset: 1.0, period: 2.0, active: false, pulse: 0 },
        { x: 560, y: 405, radius: 18, phaseOffset: 1.5, period: 2.0, active: false, pulse: 0 },
    ],
    sound: {
        noiseLevel: 0,
        maxNoise: 100,
        decayRate: 18,
        alertThreshold: 75,
        alerted: false,
        makingNoise: false,
    },
    sentries: [
        { x: 375, y: 310, radius: 13, speed: 65, minY: 280, maxY: 540, dir: 1, detectionRadius: 72, state: "patrol" },
        { x: 425, y: 500, radius: 13, speed: 65, minY: 280, maxY: 540, dir: -1, detectionRadius: 72, state: "patrol" },
    ],
    status: "playing", // "playing" | "detected"
    failureReason: "",
    hud: {
        level: 1,
        alignmentPercent: 0,
        feedbackText: "",
        feedbackTimer: 0,
    },
    levelConfig: {
        dampenersEnabled: false,
        sentriesEnabled: false,
        tutorialHint: "Tutorial: 1/2 Select Node | Z/X Pitch Preset | Q/E Angle | R/F Narrow",
    },
};

/**
 * Configure game state for the specified level.
 * @param {number} levelNumber - 1-indexed level number.
 */
function loadLevel(levelNumber) {
    gameState.hud.level = levelNumber;
    gameState.status = "playing";
    gameState.failureReason = "";
    gameState.sound.noiseLevel = 0;
    gameState.sound.alerted = false;
    gameState.beam.particles = [];
    gameState.collimator.selectedNode = "nodeA";

    if (levelNumber === 1) {
        gameState.levelConfig.dampenersEnabled = false;
        gameState.levelConfig.sentriesEnabled = false;
        gameState.collimator.nodeC.enabled = false;
        gameState.paths = [
            { from: "source", to: "nodeA" },
            { from: "nodeA", to: "nodeB" },
            { from: "nodeB", to: "targetAperture" },
        ];
        gameState.targetAperture.positions = [{ x: 665, y: 332, label: "Center" }];
        gameState.targetAperture.activeIndex = 0;
        gameState.targetAperture.x = 665;
        gameState.targetAperture.y = 332;

        // Start nodes slightly off-center for introductory tuning
        gameState.collimator.nodeA.pitchIndex = 1;
        gameState.collimator.nodeA.pitchAngle = PITCH_PRESETS[1].pitchAngle;
        gameState.collimator.nodeA.slitWidth = PITCH_PRESETS[1].slitWidth;

        gameState.collimator.nodeB.pitchIndex = 3;
        gameState.collimator.nodeB.pitchAngle = PITCH_PRESETS[3].pitchAngle;
        gameState.collimator.nodeB.slitWidth = PITCH_PRESETS[3].slitWidth;
    } else if (levelNumber === 2) {
        gameState.levelConfig.dampenersEnabled = true;
        gameState.levelConfig.sentriesEnabled = true;
        gameState.targetAperture.positions = [
            { x: 665, y: 255, label: "Upper" },
            { x: 665, y: 332, label: "Center" },
            { x: 665, y: 410, label: "Lower" },
        ];
        gameState.targetAperture.activeIndex = 1;
        gameState.targetAperture.x = 665;
        gameState.targetAperture.y = 332;
        gameState.targetAperture.aligned = false;
        gameState.targetAperture.status = "idle";

        gameState.collimator.nodeA.pitchIndex = 0;
        gameState.collimator.nodeA.pitchAngle = PITCH_PRESETS[0].pitchAngle;
        gameState.collimator.nodeA.slitWidth = PITCH_PRESETS[0].slitWidth;

        gameState.collimator.nodeB.pitchIndex = 4;
        gameState.collimator.nodeB.pitchAngle = PITCH_PRESETS[4].pitchAngle;
        gameState.collimator.nodeB.slitWidth = PITCH_PRESETS[4].slitWidth;

        gameState.collimator.nodeC.enabled = true;
        gameState.collimator.nodeC.pitchIndex = 1;
        gameState.collimator.nodeC.pitchAngle = PITCH_PRESETS[1].pitchAngle;
        gameState.collimator.nodeC.slitWidth = PITCH_PRESETS[1].slitWidth;

        gameState.paths = [
            { from: "source", to: "nodeA" },
            { from: "nodeA", to: "nodeB" },
            { from: "nodeB", to: "nodeC" },
            { from: "nodeC", to: "targetAperture" },
            { from: "source", to: "targetAperture" },
        ];
    }
}

function showFeedback(text, duration = 1.6) {
    gameState.hud.feedbackText = text;
    gameState.hud.feedbackTimer = duration;
}

function addNoise(amount) {
    const s = gameState.sound;
    s.noiseLevel = Math.min(s.maxNoise, s.noiseLevel + amount);
    s.makingNoise = true;
}

// Track currently pressed movement keys
const keysPressed = new Set();

window.addEventListener("keydown", (e) => {
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) {
        e.preventDefault();
    }
    if (e.code === "Escape") {
        restartGame();
        return;
    }
    if (e.code === "Enter") {
        if (gameState.status === "detected") {
            resetAfterDetection();
            return;
        }
        if (gameState.status === "victory") {
            loadLevel(gameState.hud.level + 1);
            return;
        }
    }
    if (e.code === "Digit1") {
        gameState.collimator.selectedNode = "nodeA";
    } else if (e.code === "Digit2") {
        gameState.collimator.selectedNode = "nodeB";
    } else if (e.code === "Digit3" && gameState.collimator.nodeC.enabled) {
        gameState.collimator.selectedNode = "nodeC";
    } else if (e.code === "Space") {
        const ta = gameState.targetAperture;
        ta.activeIndex = (ta.activeIndex + 1) % ta.positions.length;
        ta.x = ta.positions[ta.activeIndex].x;
        ta.y = ta.positions[ta.activeIndex].y;
        addNoise(12);
    } else if (e.code === "KeyZ" || e.code === "KeyX") {
        const node = gameState.collimator[gameState.collimator.selectedNode];
        const step = e.code === "KeyZ" ? -1 : 1;
        node.pitchIndex = Math.max(0, Math.min(PITCH_PRESETS.length - 1, node.pitchIndex + step));
        const preset = PITCH_PRESETS[node.pitchIndex];
        node.pitchAngle = preset.pitchAngle;
        node.slitWidth = preset.slitWidth;
        addNoise(15);
        showFeedback(`Node ${gameState.collimator.selectedNode === "nodeA" ? 1 : 2} Tuned: ${preset.note}`);
    }
    keysPressed.add(e.code);
});

window.addEventListener("keyup", (e) => {
    keysPressed.delete(e.code);
});

window.addEventListener("blur", () => {
    keysPressed.clear();
    gameState.collimator.draggingNode = null;
});

function getCanvasCoords(event) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
        x: (event.clientX - rect.left) * scaleX,
        y: (event.clientY - rect.top) * scaleY,
    };
}

canvas.addEventListener("mousedown", (e) => {
    const pos = getCanvasCoords(e);

    // On-screen restart button click
    if (
        pos.x >= restartButton.x &&
        pos.x <= restartButton.x + restartButton.width &&
        pos.y >= restartButton.y &&
        pos.y <= restartButton.y + restartButton.height
    ) {
        restartGame();
        return;
    }

    const { nodeA, nodeB } = gameState.collimator;

    if (Math.hypot(pos.x - nodeA.x, pos.y - nodeA.y) <= nodeA.radius + 14) {
        gameState.collimator.selectedNode = "nodeA";
        gameState.collimator.draggingNode = "nodeA";
    } else if (Math.hypot(pos.x - nodeB.x, pos.y - nodeB.y) <= nodeB.radius + 14) {
        gameState.collimator.selectedNode = "nodeB";
        gameState.collimator.draggingNode = "nodeB";
    }
});

window.addEventListener("mousemove", (e) => {
    const dragging = gameState.collimator.draggingNode;
    if (!dragging) return;

    const pos = getCanvasCoords(e);
    const node = gameState.collimator[dragging];
    const angle = Math.atan2(pos.y - node.y, pos.x - node.x);
    node.pitchAngle = Math.max(-Math.PI / 4, Math.min(Math.PI / 4, angle));
});

window.addEventListener("mouseup", () => {
    gameState.collimator.draggingNode = null;
});

canvas.addEventListener("wheel", (e) => {
    e.preventDefault();
    const node = gameState.collimator[gameState.collimator.selectedNode];
    const delta = e.deltaY > 0 ? 2 : -2;
    node.slitWidth = Math.max(8, Math.min(34, node.slitWidth + delta));
}, { passive: false });

// Ambient floating musical dust/motes
const motes = Array.from({ length: 28 }, (_, i) => ({
    x: (i * 97) % GAME_CONFIG.width,
    y: (i * 53) % GAME_CONFIG.height,
    radius: 1 + (i % 3) * 0.7,
    speedY: -8 - (i % 5) * 3,
    driftPhase: i * 0.8,
    alpha: 0.2 + (i % 4) * 0.12,
}));

// Wooden marimba platform definitions
const marimbaPlatforms = [
    // Left tiered marimba wing
    { x: 70, y: 315, width: 170, height: 34, bars: 7, hue: 24 },
    { x: 95, y: 405, width: 190, height: 36, bars: 8, hue: 20 },
    // Right tiered marimba wing
    { x: 560, y: 315, width: 170, height: 34, bars: 7, hue: 24 },
    { x: 515, y: 405, width: 190, height: 36, bars: 8, hue: 20 },
    // Upper central resonant stage
    { x: 285, y: 225, width: 230, height: 32, bars: 9, hue: 28 },
];

// Decorative pillar positions
const pillars = [
    { x: 46, y: 120, width: 34, height: 420 },
    { x: 720, y: 120, width: 34, height: 420 },
    { x: 215, y: 135, width: 26, height: 220 },
    { x: 559, y: 135, width: 26, height: 220 },
];

/**
 * Resolve circle-vs-rectangle collision by pushing the circle out along the shortest axis.
 */
function resolveCircleRectCollision(circle, rect) {
    const closestX = Math.max(rect.x, Math.min(circle.x, rect.x + rect.width));
    const closestY = Math.max(rect.y, Math.min(circle.y, rect.y + rect.height));

    const dx = circle.x - closestX;
    const dy = circle.y - closestY;
    const distSq = dx * dx + dy * dy;

    if (distSq < circle.radius * circle.radius) {
        const dist = Math.sqrt(distSq);
        if (dist > 0.0001) {
            const overlap = circle.radius - dist;
            circle.x += (dx / dist) * overlap;
            circle.y += (dy / dist) * overlap;
        } else {
            // Center is inside rect; push out vertically
            circle.y = rect.y - circle.radius;
        }
    }
}

/**
 * Update player movement, boundaries, and environmental collisions.
 * @param {number} dt - Delta time in seconds.
 */
function updatePlayer(dt) {
    const player = gameState.player;
    let moveX = 0;
    let moveY = 0;

    if (keysPressed.has("KeyW") || keysPressed.has("ArrowUp")) moveY -= 1;
    if (keysPressed.has("KeyS") || keysPressed.has("ArrowDown")) moveY += 1;
    if (keysPressed.has("KeyA") || keysPressed.has("ArrowLeft")) moveX -= 1;
    if (keysPressed.has("KeyD") || keysPressed.has("ArrowRight")) moveX += 1;

    if (moveX !== 0 || moveY !== 0) {
        const length = Math.hypot(moveX, moveY);
        moveX /= length;
        moveY /= length;

        player.facingX = moveX;
        player.facingY = moveY;

        player.x += moveX * player.speed * dt;
        player.y += moveY * player.speed * dt;
        addNoise(14 * dt);
    }

    // Clamp to playable amphitheater floor boundaries
    const minX = player.radius + 16;
    const maxX = GAME_CONFIG.width - player.radius - 16;
    const minY = 225 + player.radius;
    const maxY = GAME_CONFIG.height - player.radius - 16;

    player.x = Math.max(minX, Math.min(maxX, player.x));
    player.y = Math.max(minY, Math.min(maxY, player.y));

    // Collide with pillars and marimba platforms
    for (const pillar of pillars) {
        resolveCircleRectCollision(player, pillar);
    }
    for (const plat of marimbaPlatforms) {
        resolveCircleRectCollision(player, plat);
    }
}

/**
 * Update collimator mallet-pitch angles and slit widths from keyboard controls.
 * @param {number} dt - Delta time in seconds.
 */
function updateCollimator(dt) {
    const { collimator } = gameState;
    const node = collimator[collimator.selectedNode];
    const rotateSpeed = 1.6;
    const slitSpeed = 24;

    if (keysPressed.has("KeyQ")) {
        node.pitchAngle = Math.max(-Math.PI / 4, node.pitchAngle - rotateSpeed * dt);
        addNoise(28 * dt);
    }
    if (keysPressed.has("KeyE")) {
        node.pitchAngle = Math.min(Math.PI / 4, node.pitchAngle + rotateSpeed * dt);
        addNoise(28 * dt);
    }
    if (keysPressed.has("KeyR")) {
        node.slitWidth = Math.max(8, node.slitWidth - slitSpeed * dt);
        addNoise(24 * dt);
    }
    if (keysPressed.has("KeyF")) {
        node.slitWidth = Math.min(34, node.slitWidth + slitSpeed * dt);
        addNoise(24 * dt);
    }
    if (keysPressed.has("KeyI")) {
        node.y = Math.max(250, node.y - 90 * dt);
        addNoise(20 * dt);
    }
    if (keysPressed.has("KeyK")) {
        node.y = Math.min(415, node.y + 90 * dt);
        addNoise(20 * dt);
    }
}

/**
 * Emit and animate parallel light-ray particles from the beam source.
 * @param {number} dt - Delta time in seconds.
 */
function updateBeam(dt) {
    const { source, beam, collimator } = gameState;
    if (!source.active) return;

    beam.spawnTimer += dt;
    while (beam.spawnTimer >= beam.spawnInterval) {
        beam.spawnTimer -= beam.spawnInterval;

        for (const offsetY of beam.rayOffsets) {
            beam.particles.push({
                x: source.x + source.radius * 0.6,
                y: source.y + offsetY,
                vx: Math.cos(source.angle) * beam.speed,
                vy: Math.sin(source.angle) * beam.speed,
                length: 22,
                life: 0,
                maxLife: 2.5,
                passedA: false,
                passedB: false,
            });
        }
    }

    for (let i = beam.particles.length - 1; i >= 0; i--) {
        const p = beam.particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.life += dt;

        // Narrow and deflect ray at collimator nodeA
        if (!p.passedA && p.x >= collimator.nodeA.x) {
            p.passedA = true;
            const offsetA = p.y - collimator.nodeA.y;
            if (Math.abs(offsetA) > collimator.nodeA.slitWidth / 2) {
                beam.particles.splice(i, 1);
                continue;
            }
            p.y = collimator.nodeA.y + offsetA * 0.65;
            p.vx = Math.cos(collimator.nodeA.pitchAngle) * beam.speed;
            p.vy = Math.sin(collimator.nodeA.pitchAngle) * beam.speed;
        }

        // Narrow and align ray at collimator nodeB
        if (!p.passedB && p.x >= collimator.nodeB.x) {
            p.passedB = true;
            const offsetB = p.y - collimator.nodeB.y;
            if (Math.abs(offsetB) > collimator.nodeB.slitWidth / 2) {
                beam.particles.splice(i, 1);
                continue;
            }
            p.y = collimator.nodeB.y + offsetB * 0.45;
            p.vx = Math.cos(collimator.nodeB.pitchAngle) * beam.speed;
            p.vy = Math.sin(collimator.nodeB.pitchAngle) * beam.speed;
        }

        // Optional Level 2 third collimator nodeC
        if (collimator.nodeC.enabled && !p.passedC && p.x >= collimator.nodeC.x) {
            p.passedC = true;
            const offsetC = p.y - collimator.nodeC.y;
            if (Math.abs(offsetC) > collimator.nodeC.slitWidth / 2) {
                beam.particles.splice(i, 1);
                continue;
            }
            p.y = collimator.nodeC.y + offsetC * 0.4;
            p.vx = Math.cos(collimator.nodeC.pitchAngle) * beam.speed;
            p.vy = Math.sin(collimator.nodeC.pitchAngle) * beam.speed;
        }

        if (p.life >= p.maxLife || p.x > GAME_CONFIG.width + 30) {
            beam.particles.splice(i, 1);
        }
    }

    const alignedAngles =
        Math.abs(collimator.nodeA.pitchAngle) < 0.08 &&
        Math.abs(collimator.nodeB.pitchAngle) < 0.08 &&
        (!collimator.nodeC.enabled || Math.abs(collimator.nodeC.pitchAngle) < 0.08);
    const narrowedSlit =
        collimator.nodeB.slitWidth <= 14 &&
        (!collimator.nodeC.enabled || collimator.nodeC.slitWidth <= 14);
    beam.collimated = alignedAngles && narrowedSlit;

    // Check whether narrowed parallel rays hit the active target aperture
    const ta = gameState.targetAperture;
    let hitsTarget = 0;
    let nearTargetPlane = 0;

    for (const p of beam.particles) {
        if (p.x >= ta.x - 16 && p.x <= ta.x + 16) {
            nearTargetPlane++;
            if (Math.abs(p.y - ta.y) <= ta.innerRadius) {
                hitsTarget++;
            }
        }
    }

    if (hitsTarget > 0 && narrowedSlit) {
        if (!ta.aligned) {
            showFeedback("Target Aperture Aligned!", 2.0);
        }
        ta.aligned = true;
        ta.status = "aligned";
    } else if (nearTargetPlane > 0) {
        ta.aligned = false;
        ta.status = "misaligned";
    } else {
        ta.aligned = false;
        ta.status = "idle";
    }

    // Compute alignment percentage for HUD
    const angleScoreA = Math.max(0, 1 - Math.abs(collimator.nodeA.pitchAngle) / 0.35);
    const angleScoreB = Math.max(0, 1 - Math.abs(collimator.nodeB.pitchAngle) / 0.35);
    const slitScore = Math.max(0, 1 - Math.max(0, collimator.nodeB.slitWidth - 12) / 22);
    const targetBonus = ta.aligned ? 1 : 0.7;
    gameState.hud.alignmentPercent = Math.round(((angleScoreA + angleScoreB + slitScore) / 3) * targetBonus * 100);
}

/**
 * Update timing-based off-beat activation for acoustic dampeners.
 */
function updateDampeners() {
    for (const d of gameState.dampeners) {
        const cycle = (elapsedTime + d.phaseOffset) % d.period;
        d.active = cycle < d.period * 0.45;
        d.pulse = d.active ? 0.65 + 0.35 * Math.sin((cycle / (d.period * 0.45)) * Math.PI) : 0;
    }
}

/**
 * Update sound detection noise meter: decays when the player is quiet.
 * @param {number} dt - Delta time in seconds.
 */
function updateSoundDetection(dt) {
    const s = gameState.sound;
    if (!s.makingNoise) {
        s.noiseLevel = Math.max(0, s.noiseLevel - s.decayRate * dt);
    }
    s.alerted = s.noiseLevel >= s.alertThreshold;
    s.makingNoise = false;
}

/**
 * Update sound-sensitive sentry patrols, detection zones, and alert states.
 * @param {number} dt - Delta time in seconds.
 */
function updateSentries(dt) {
    const { player, sound, sentries } = gameState;

    for (const sentry of sentries) {
        const distToPlayer = Math.hypot(player.x - sentry.x, player.y - sentry.y);
        const heardPlayer = sound.alerted || (distToPlayer <= sentry.detectionRadius && sound.noiseLevel > 20);

        if (heardPlayer) {
            sentry.state = "alert";
            if (distToPlayer > 1) {
                const vx = (player.x - sentry.x) / distToPlayer;
                const vy = (player.y - sentry.y) / distToPlayer;
                sentry.x += vx * (sentry.speed * 1.35) * dt;
                sentry.y += vy * (sentry.speed * 1.35) * dt;
            }
        } else {
            sentry.state = "patrol";
            sentry.y += sentry.dir * sentry.speed * dt;
            if (sentry.y >= sentry.maxY) {
                sentry.y = sentry.maxY;
                sentry.dir = -1;
            } else if (sentry.y <= sentry.minY) {
                sentry.y = sentry.minY;
                sentry.dir = 1;
            }
        }
    }
}

const restartButton = {
    x: 690,
    y: 558,
    width: 96,
    height: 28,
};

function restartGame() {
    gameState.player.x = 400;
    gameState.player.y = 490;
    loadLevel(gameState.hud.level);
}
function resetAfterDetection() {
    gameState.player.x = 400;
    gameState.player.y = 490;
    gameState.sound.noiseLevel = 0;
    gameState.sound.alerted = false;
    gameState.sentries[0].x = 375;
    gameState.sentries[0].y = 310;
    gameState.sentries[0].state = "patrol";
    gameState.sentries[1].x = 425;
    gameState.sentries[1].y = 500;
    gameState.sentries[1].state = "patrol";
    gameState.status = "playing";
    gameState.failureReason = "";
}

/**
 * Check sprite collisions between the player, sentries, and active acoustic dampeners.
 */
function checkHazardsAndCollisions() {
    const { player, sentries, dampeners } = gameState;

    for (const sentry of sentries) {
        const dist = Math.hypot(player.x - sentry.x, player.y - sentry.y);
        if (dist < player.radius + sentry.radius) {
            gameState.status = "detected";
            gameState.failureReason = "Caught by a Sound-Sensitive Sentry!";
            return;
        }
    }

    for (const d of dampeners) {
        if (!d.active) continue;
        const dist = Math.hypot(player.x - d.x, player.y - d.y);
        if (dist < player.radius + d.radius) {
            gameState.status = "detected";
            gameState.failureReason = "Struck by an Active Acoustic Dampener!";
            return;
        }
    }
}

/**
 * Update game state.
 * @param {number} dt - Delta time in seconds since the last frame.
 */
function update(dt) {
    elapsedTime += dt;

    if (gameState.hud.feedbackTimer > 0) {
        gameState.hud.feedbackTimer = Math.max(0, gameState.hud.feedbackTimer - dt);
    }

    if (gameState.status === "playing") {
        updatePlayer(dt);
        updateCollimator(dt);
        if (gameState.levelConfig.dampenersEnabled) {
            updateDampeners();
        }
        updateBeam(dt);
        updateSoundDetection(dt);
        if (gameState.levelConfig.sentriesEnabled) {
            updateSentries(dt);
            checkHazardsAndCollisions();
        }
        if (gameState.beam.collimated && gameState.targetAperture.aligned) {
            gameState.status = "victory";
        }
    }

    for (const mote of motes) {
        mote.y += mote.speedY * dt;
        mote.x += Math.sin(elapsedTime * 1.2 + mote.driftPhase) * 8 * dt;

        if (mote.y < -10) {
            mote.y = GAME_CONFIG.height + 10;
            mote.x = (mote.x + 137) % GAME_CONFIG.width;
        }
    }
}

/**
 * Draw the sky/vaulted backdrop and distant ancient temple silhouettes.
 */
function drawBackdrop(context) {
    const skyGrad = context.createLinearGradient(0, 0, 0, GAME_CONFIG.height);
    skyGrad.addColorStop(0, "#120d1d");
    skyGrad.addColorStop(0.45, "#1f182c");
    skyGrad.addColorStop(1, "#18131c");
    context.fillStyle = skyGrad;
    context.fillRect(0, 0, GAME_CONFIG.width, GAME_CONFIG.height);

    // Subtle acoustic halo behind the central stage
    const halo = context.createRadialGradient(400, 210, 20, 400, 210, 280);
    halo.addColorStop(0, "rgba(255, 196, 107, 0.14)");
    halo.addColorStop(0.5, "rgba(130, 92, 180, 0.07)");
    halo.addColorStop(1, "rgba(20, 16, 24, 0)");
    context.fillStyle = halo;
    context.fillRect(0, 0, GAME_CONFIG.width, GAME_CONFIG.height);
}

/**
 * Draw stepped ancient amphitheater stone tiers and arches.
 */
function drawAmphitheaterTiers(context) {
    const tiers = [
        { y: 115, height: 32, color: "#2b2436", trim: "#3e344d" },
        { y: 147, height: 34, color: "#322a3e", trim: "#483c59" },
        { y: 181, height: 38, color: "#393047", trim: "#524566" },
    ];

    for (const tier of tiers) {
        context.fillStyle = tier.color;
        context.fillRect(0, tier.y, GAME_CONFIG.width, tier.height);

        context.fillStyle = tier.trim;
        context.fillRect(0, tier.y, GAME_CONFIG.width, 4);
    }

    // Carved stone arches along the upper gallery
    context.fillStyle = "#191323";
    for (let x = 95; x <= 665; x += 95) {
        context.beginPath();
        context.arc(x + 20, 150, 16, Math.PI, 0);
        context.lineTo(x + 36, 181);
        context.lineTo(x + 4, 181);
        context.closePath();
        context.fill();
    }

    // Main amphitheater stone floor
    const floorGrad = context.createLinearGradient(0, 219, 0, GAME_CONFIG.height);
    floorGrad.addColorStop(0, "#292330");
    floorGrad.addColorStop(1, "#1c1822");
    context.fillStyle = floorGrad;
    context.fillRect(0, 219, GAME_CONFIG.width, GAME_CONFIG.height - 219);
}

/**
 * Draw the central stone walkway with inlaid musical rune tiles.
 */
function drawCentralWalkway(context) {
    // Tapered perspective walkway
    context.fillStyle = "#3a3142";
    context.beginPath();
    context.moveTo(335, 255);
    context.lineTo(465, 255);
    context.lineTo(505, GAME_CONFIG.height);
    context.lineTo(295, GAME_CONFIG.height);
    context.closePath();
    context.fill();

    // Walkway border trim
    context.strokeStyle = "#62536e";
    context.lineWidth = 3;
    context.stroke();

    // Inlaid rune stones along the walkway
    const pulse = 0.45 + 0.25 * Math.sin(elapsedTime * 2.2);
    for (let i = 0; i < 6; i++) {
        const t = i / 5;
        const y = 285 + t * 270;
        const halfW = 36 + t * 32;

        context.strokeStyle = `rgba(240, 185, 90, ${pulse * 0.55})`;
        context.lineWidth = 1.5;
        context.strokeRect(400 - halfW, y, halfW * 2, 26);

        // Central harmonic diamond motif
        context.fillStyle = `rgba(255, 210, 120, ${pulse * 0.4})`;
        context.beginPath();
        context.moveTo(400, y + 5);
        context.lineTo(400 + 8, y + 13);
        context.lineTo(400, y + 21);
        context.lineTo(400 - 8, y + 13);
        context.closePath();
        context.fill();
    }
}

/**
 * Draw wooden marimba platforms with resonator tubes and individual keys.
 */
function drawMarimbaPlatforms(context) {
    for (const plat of marimbaPlatforms) {
        // Resonator tubes beneath the platform
        const barWidth = (plat.width - 16) / plat.bars;
        for (let i = 0; i < plat.bars; i++) {
            const bx = plat.x + 8 + i * barWidth;
            const tubeHeight = 16 + Math.sin((i / plat.bars) * Math.PI) * 14;
            context.fillStyle = "#5c4a38";
            context.fillRect(bx + barWidth * 0.25, plat.y + plat.height, barWidth * 0.5, tubeHeight);
        }

        // Wooden frame shadow
        context.fillStyle = "rgba(0, 0, 0, 0.35)";
        context.fillRect(plat.x + 4, plat.y + 6, plat.width, plat.height);

        // Main wooden frame
        context.fillStyle = `hsl(${plat.hue}, 42%, 24%)`;
        context.fillRect(plat.x, plat.y, plat.width, plat.height);
        context.strokeStyle = `hsl(${plat.hue}, 48%, 38%)`;
        context.lineWidth = 2;
        context.strokeRect(plat.x, plat.y, plat.width, plat.height);

        // Individual marimba wooden bars
        for (let i = 0; i < plat.bars; i++) {
            const bx = plat.x + 8 + i * barWidth;
            context.fillStyle = i % 2 === 0 ? `hsl(${plat.hue + 4}, 52%, 34%)` : `hsl(${plat.hue}, 46%, 29%)`;
            context.fillRect(bx + 2, plat.y + 5, barWidth - 4, plat.height - 10);
        }
    }
}

/**
 * Draw decorative fluted stone pillars with capitals and bases.
 */
function drawPillars(context) {
    for (const p of pillars) {
        // Pillar shaft
        const shaftGrad = context.createLinearGradient(p.x, 0, p.x + p.width, 0);
        shaftGrad.addColorStop(0, "#3a3245");
        shaftGrad.addColorStop(0.5, "#594e69");
        shaftGrad.addColorStop(1, "#2f2838");
        context.fillStyle = shaftGrad;
        context.fillRect(p.x, p.y, p.width, p.height);

        // Fluting lines
        context.strokeStyle = "rgba(20, 16, 28, 0.45)";
        context.lineWidth = 1.5;
        for (let fx = p.x + 7; fx < p.x + p.width - 4; fx += 7) {
            context.beginPath();
            context.moveTo(fx, p.y + 16);
            context.lineTo(fx, p.y + p.height - 16);
            context.stroke();
        }

        // Capital (top) & Base (bottom)
        context.fillStyle = "#6a5d7d";
        context.fillRect(p.x - 6, p.y, p.width + 12, 14);
        context.fillRect(p.x - 6, p.y + p.height - 14, p.width + 12, 14);
    }
}

/**
 * Draw glowing musical puzzle atmosphere: brazier lights, acoustic rings, and motes.
 */
function drawAtmosphere(context) {
    const pulse = 0.6 + 0.4 * Math.sin(elapsedTime * 2.5);

    // Subtle harmonic wave rings on the central stage
    context.strokeStyle = `rgba(255, 200, 110, ${0.18 * pulse})`;
    context.lineWidth = 1.5;
    for (let r = 28; r <= 76; r += 24) {
        context.beginPath();
        context.ellipse(400, 241, r * 1.4, r * 0.45, 0, 0, Math.PI * 2);
        context.stroke();
    }

    // Floating ambient motes
    for (const mote of motes) {
        context.fillStyle = `rgba(255, 218, 145, ${mote.alpha})`;
        context.beginPath();
        context.arc(mote.x, mote.y, mote.radius, 0, Math.PI * 2);
        context.fill();
    }
}

/**
 * Draw connecting conduit paths between source, collimator nodes, and target aperture.
 */
function drawConnectingPaths(context) {
    const anchors = {
        source: gameState.source,
        nodeA: gameState.collimator.nodeA,
        nodeB: gameState.collimator.nodeB,
        nodeC: gameState.collimator.nodeC,
        targetAperture: gameState.targetAperture,
    };

    context.save();
    for (const path of gameState.paths) {
        const start = anchors[path.from];
        const end = anchors[path.to];

        // Outer carved stone channel
        context.strokeStyle = "#4b4059";
        context.lineWidth = 10;
        context.beginPath();
        context.moveTo(start.x, start.y);
        context.lineTo(end.x, end.y);
        context.stroke();

        // Inner brass/harmonic guide line
        context.strokeStyle = "rgba(240, 195, 110, 0.45)";
        context.lineWidth = 2;
        context.setLineDash([8, 6]);
        context.beginPath();
        context.moveTo(start.x, start.y);
        context.lineTo(end.x, end.y);
        context.stroke();
        context.setLineDash([]);
    }
    if (gameState.levelConfig.tutorialHint && gameState.hud.level === 1) {
        context.fillStyle = "rgba(20, 16, 28, 0.78)";
        context.fillRect(140, GAME_CONFIG.height - 34, 520, 24);
        context.fillStyle = "#cbd5e1";
        context.font = "11px system-ui, sans-serif";
        context.textAlign = "center";
        context.fillText(gameState.levelConfig.tutorialHint, 400, GAME_CONFIG.height - 18);
    }

    // On-screen Restart button
    context.fillStyle = "rgba(30, 25, 42, 0.88)";
    context.fillRect(restartButton.x, restartButton.y, restartButton.width, restartButton.height);
    context.strokeStyle = "#64748b";
    context.lineWidth = 1.5;
    context.strokeRect(restartButton.x, restartButton.y, restartButton.width, restartButton.height);

    context.fillStyle = "#e2e8f0";
    context.font = "bold 11px system-ui, sans-serif";
    context.textAlign = "center";
    context.fillText(
        "Restart (Esc)",
        restartButton.x + restartButton.width / 2,
        restartButton.y + 18
    );

    context.restore();
}

/**
 * Draw the animated parallel light rays emitted from the particle beam source.
 */
function drawBeam(context) {
    const { particles } = gameState.beam;

    context.save();
    for (const p of particles) {
        const fadeIn = Math.min(1, p.life / 0.15);
        const fadeOut = Math.max(0, 1 - Math.max(0, p.life - (p.maxLife - 0.35)) / 0.35);
        const alpha = fadeIn * fadeOut;

        // Soft outer glow
        context.strokeStyle = `rgba(255, 196, 90, ${0.28 * alpha})`;
        context.lineWidth = 5;
        context.lineCap = "round";
        context.beginPath();
        context.moveTo(p.x - p.length, p.y);
        context.lineTo(p.x, p.y);
        context.stroke();

        // Bright inner ray core
        context.strokeStyle = `rgba(255, 240, 185, ${0.9 * alpha})`;
        context.lineWidth = 2;
        context.beginPath();
        context.moveTo(p.x - p.length * 0.85, p.y);
        context.lineTo(p.x, p.y);
        context.stroke();
    }
    if (gameState.levelConfig.tutorialHint && gameState.hud.level === 1) {
        context.fillStyle = "rgba(20, 16, 28, 0.78)";
        context.fillRect(140, GAME_CONFIG.height - 34, 520, 24);
        context.fillStyle = "#cbd5e1";
        context.font = "11px system-ui, sans-serif";
        context.textAlign = "center";
        context.fillText(gameState.levelConfig.tutorialHint, 400, GAME_CONFIG.height - 18);
    }

    // On-screen Restart button
    context.fillStyle = "rgba(30, 25, 42, 0.88)";
    context.fillRect(restartButton.x, restartButton.y, restartButton.width, restartButton.height);
    context.strokeStyle = "#64748b";
    context.lineWidth = 1.5;
    context.strokeRect(restartButton.x, restartButton.y, restartButton.width, restartButton.height);

    context.fillStyle = "#e2e8f0";
    context.font = "bold 11px system-ui, sans-serif";
    context.textAlign = "center";
    context.fillText(
        "Restart (Esc)",
        restartButton.x + restartButton.width / 2,
        restartButton.y + 18
    );

    context.restore();
}

/**
 * Draw the particle beam source emitter.
 */
function drawBeamSource(context) {
    const { x, y, radius, color, glowColor } = gameState.source;
    const pulse = 0.8 + 0.2 * Math.sin(elapsedTime * 3);

    // Pedestal base
    context.fillStyle = "#3f344d";
    context.beginPath();
    context.arc(x, y, radius + 7, 0, Math.PI * 2);
    context.fill();

    // Emitter glow
    context.fillStyle = glowColor;
    context.beginPath();
    context.arc(x, y, radius * 1.4 * pulse, 0, Math.PI * 2);
    context.fill();

    // Core crystal
    context.fillStyle = color;
    context.beginPath();
    context.arc(x, y, radius * 0.65, 0, Math.PI * 2);
    context.fill();
}

/**
 * Draw the two-node mallet-pitch collimator assembly.
 */
function drawCollimator(context) {
    const entries = [
        { key: "nodeA", label: "1", node: gameState.collimator.nodeA },
        { key: "nodeB", label: "2", node: gameState.collimator.nodeB },
    ];
    if (gameState.collimator.nodeC.enabled) {
        entries.push({ key: "nodeC", label: "3", node: gameState.collimator.nodeC });
    }

    for (const { key, label, node } of entries) {
        const isSelected = gameState.collimator.selectedNode === key;

        // Outer stone ring
        context.fillStyle = "#352c42";
        context.beginPath();
        context.arc(node.x, node.y, node.radius + 5, 0, Math.PI * 2);
        context.fill();

        // Selection highlight ring
        if (isSelected) {
            context.strokeStyle = "#f5d061";
            context.lineWidth = 2.5;
            context.beginPath();
            context.arc(node.x, node.y, node.radius + 9, 0, Math.PI * 2);
            context.stroke();
        }

        // Rotating mallet-pitch guide bar
        context.save();
        context.translate(node.x, node.y);
        context.rotate(node.pitchAngle);

        context.fillStyle = node.color;
        context.fillRect(-14, -node.slitWidth / 2 - 5, 28, 5);
        context.fillRect(-14, node.slitWidth / 2, 28, 5);

        // Mallet head indicator
        context.fillStyle = "#f5d061";
        context.beginPath();
        context.arc(14, 0, 4, 0, Math.PI * 2);
        context.fill();
        context.restore();

        // Node index and mallet pitch label
        const pitchNote = PITCH_PRESETS[node.pitchIndex].note;
        context.fillStyle = "rgba(230, 237, 243, 0.85)";
        context.font = "11px system-ui, sans-serif";
        context.textAlign = "center";
        context.fillText(`${label} (${pitchNote})`, node.x, node.y - node.radius - 12);
    }
}

/**
 * Draw all target aperture positions and visual alignment feedback.
 */
function drawTargetAperture(context) {
    const ta = gameState.targetAperture;

    // Draw inactive aperture sockets
    for (let i = 0; i < ta.positions.length; i++) {
        if (i === ta.activeIndex) continue;
        const pos = ta.positions[i];
        context.strokeStyle = "rgba(147, 197, 253, 0.25)";
        context.lineWidth = 2;
        context.beginPath();
        context.arc(pos.x, pos.y, ta.radius - 4, 0, Math.PI * 2);
        context.stroke();
    }

    const { x, y, radius, innerRadius, color, status } = ta;
    const ringColor =
        status === "aligned" ? "#6ee7b7" : status === "misaligned" ? "#f87171" : color;
    const coreColor =
        status === "aligned"
            ? "rgba(110, 231, 183, 0.55)"
            : status === "misaligned"
            ? "rgba(248, 113, 113, 0.35)"
            : "rgba(147, 197, 253, 0.25)";

    // Outer receiver housing
    context.fillStyle = "#2d2638";
    context.beginPath();
    context.arc(x, y, radius + 6, 0, Math.PI * 2);
    context.fill();

    // Aperture ring
    context.strokeStyle = ringColor;
    context.lineWidth = status === "idle" ? 4 : 5;
    context.beginPath();
    context.arc(x, y, radius, 0, Math.PI * 2);
    context.stroke();

    // Inner target core
    context.fillStyle = coreColor;
    context.beginPath();
    context.arc(x, y, innerRadius, 0, Math.PI * 2);
    context.fill();

    // Alignment status label
    if (status !== "idle") {
        context.fillStyle = ringColor;
        context.font = "bold 11px system-ui, sans-serif";
        context.textAlign = "center";
        context.fillText(status === "aligned" ? "ALIGNED" : "MISALIGNED", x, y - radius - 10);
    }
}

/**
 * Draw the player character with a soft shadow and facing indicator.
 */
function drawPlayer(context) {
    const { x, y, radius, facingX, facingY, color } = gameState.player;

    // Ground shadow
    context.fillStyle = "rgba(0, 0, 0, 0.45)";
    context.beginPath();
    context.ellipse(x, y + radius * 0.75, radius * 0.9, radius * 0.4, 0, 0, Math.PI * 2);
    context.fill();

    // Outer harmonic aura
    context.fillStyle = "rgba(245, 208, 97, 0.2)";
    context.beginPath();
    context.arc(x, y, radius + 5, 0, Math.PI * 2);
    context.fill();

    // Player body
    context.fillStyle = color;
    context.beginPath();
    context.arc(x, y, radius, 0, Math.PI * 2);
    context.fill();

    context.strokeStyle = "#fff3c4";
    context.lineWidth = 2;
    context.stroke();

    // Facing indicator
    context.fillStyle = "#2b2136";
    context.beginPath();
    context.arc(x + facingX * (radius * 0.45), y + facingY * (radius * 0.45), 3.5, 0, Math.PI * 2);
    context.fill();
}

/**
 * Draw off-beat acoustic dampener objects with active/inactive visual indicators.
 */
function drawDampeners(context) {
    for (const d of gameState.dampeners) {
        // Base stone housing
        context.fillStyle = "#292234";
        context.beginPath();
        context.arc(d.x, d.y, d.radius + 4, 0, Math.PI * 2);
        context.fill();

        if (d.active) {
            // Active acoustic dampening aura
            context.fillStyle = `rgba(192, 132, 252, ${0.28 * d.pulse})`;
            context.beginPath();
            context.arc(d.x, d.y, d.radius + 10 * d.pulse, 0, Math.PI * 2);
            context.fill();

            context.strokeStyle = "#c084fc";
            context.lineWidth = 3;
            context.beginPath();
            context.arc(d.x, d.y, d.radius, 0, Math.PI * 2);
            context.stroke();

            context.fillStyle = "#e9d5ff";
            context.beginPath();
            context.arc(d.x, d.y, 6, 0, Math.PI * 2);
            context.fill();
        } else {
            // Inactive state
            context.strokeStyle = "rgba(148, 163, 184, 0.35)";
            context.lineWidth = 2;
            context.beginPath();
            context.arc(d.x, d.y, d.radius, 0, Math.PI * 2);
            context.stroke();

            context.fillStyle = "rgba(148, 163, 184, 0.2)";
            context.beginPath();
            context.arc(d.x, d.y, 5, 0, Math.PI * 2);
            context.fill();
        }
    }
}

/**
 * Draw the sound detection noise meter HUD.
 */
function drawNoiseMeter(context) {
    const { noiseLevel, maxNoise, alertThreshold, alerted } = gameState.sound;
    const x = 20;
    const y = 20;
    const width = 170;
    const height = 14;
    const ratio = noiseLevel / maxNoise;

    context.save();
    context.fillStyle = "rgba(20, 16, 28, 0.78)";
    context.fillRect(x - 6, y - 6, width + 12, height + 26);

    context.fillStyle = "#e6edf3";
    context.font = "bold 11px system-ui, sans-serif";
    context.textAlign = "left";
    context.fillText(alerted ? "NOISE: ALERT!" : `NOISE: ${Math.round(noiseLevel)}%`, x, y + 6);

    const barY = y + 12;
    context.fillStyle = "#2d2638";
    context.fillRect(x, barY, width, height);

    context.fillStyle = alerted ? "#f87171" : noiseLevel > 45 ? "#fbbf24" : "#6ee7b7";
    context.fillRect(x, barY, width * ratio, height);

    // Threshold marker
    const threshX = x + width * (alertThreshold / maxNoise);
    context.strokeStyle = "#f87171";
    context.lineWidth = 1.5;
    context.beginPath();
    context.moveTo(threshX, barY - 2);
    context.lineTo(threshX, barY + height + 2);
    context.stroke();
    if (gameState.levelConfig.tutorialHint && gameState.hud.level === 1) {
        context.fillStyle = "rgba(20, 16, 28, 0.78)";
        context.fillRect(140, GAME_CONFIG.height - 34, 520, 24);
        context.fillStyle = "#cbd5e1";
        context.font = "11px system-ui, sans-serif";
        context.textAlign = "center";
        context.fillText(gameState.levelConfig.tutorialHint, 400, GAME_CONFIG.height - 18);
    }

    // On-screen Restart button
    context.fillStyle = "rgba(30, 25, 42, 0.88)";
    context.fillRect(restartButton.x, restartButton.y, restartButton.width, restartButton.height);
    context.strokeStyle = "#64748b";
    context.lineWidth = 1.5;
    context.strokeRect(restartButton.x, restartButton.y, restartButton.width, restartButton.height);

    context.fillStyle = "#e2e8f0";
    context.font = "bold 11px system-ui, sans-serif";
    context.textAlign = "center";
    context.fillText(
        "Restart (Esc)",
        restartButton.x + restartButton.width / 2,
        restartButton.y + 18
    );

    context.restore();
}

/**
 * Draw sound-sensitive sentries, their detection zones, and alert indicators.
 */
function drawSentries(context) {
    for (const sentry of gameState.sentries) {
        const isAlert = sentry.state === "alert";

        // Detection zone circle
        context.fillStyle = isAlert ? "rgba(248, 113, 113, 0.14)" : "rgba(251, 191, 36, 0.08)";
        context.beginPath();
        context.arc(sentry.x, sentry.y, sentry.detectionRadius, 0, Math.PI * 2);
        context.fill();

        context.strokeStyle = isAlert ? "rgba(248, 113, 113, 0.5)" : "rgba(251, 191, 36, 0.25)";
        context.lineWidth = 1.5;
        context.stroke();

        // Sentry body
        context.fillStyle = isAlert ? "#ef4444" : "#94a3b8";
        context.beginPath();
        context.arc(sentry.x, sentry.y, sentry.radius, 0, Math.PI * 2);
        context.fill();

        context.strokeStyle = isAlert ? "#fecaca" : "#e2e8f0";
        context.lineWidth = 2;
        context.stroke();

        // Alert indicator
        if (isAlert) {
            context.fillStyle = "#f87171";
            context.font = "bold 14px system-ui, sans-serif";
            context.textAlign = "center";
            context.fillText("!", sentry.x, sentry.y - sentry.radius - 8);
        }
    }
}

/**
 * Draw the complete HUD: level, objective, alignment %, collimator status, sentry status, and feedback.
 */
function drawHUD(context) {
    const { hud, collimator, sentries, targetAperture } = gameState;
    const anyAlert = sentries.some((s) => s.state === "alert");

    context.save();

    // Top-center: Level & Objective Progress
    context.fillStyle = "rgba(20, 16, 28, 0.78)";
    context.fillRect(280, 14, 240, 40);

    context.fillStyle = "#f5d061";
    context.font = "bold 12px system-ui, sans-serif";
    context.textAlign = "center";
    const activePos = targetAperture.positions[targetAperture.activeIndex];
    context.fillText(`LEVEL ${hud.level} — ${activePos.label.toUpperCase()} APERTURE`, 400, 30);

    context.fillStyle = targetAperture.aligned ? "#6ee7b7" : "#cbd5e1";
    context.font = "11px system-ui, sans-serif";
    context.fillText(
        targetAperture.aligned ? "Objective: Aligned (1/1)" : "Objective: Narrow & Align Beam (0/1)",
        400,
        46
    );

    // Top-right: Beam Alignment % & Collimator Status
    const rx = 590;
    const ry = 14;
    const rw = 190;
    context.fillStyle = "rgba(20, 16, 28, 0.78)";
    context.fillRect(rx, ry, rw, 52);

    context.fillStyle = "#e6edf3";
    context.font = "bold 11px system-ui, sans-serif";
    context.textAlign = "left";
    context.fillText(`ALIGNMENT: ${hud.alignmentPercent}%`, rx + 8, ry + 15);

    context.fillStyle = "#2d2638";
    context.fillRect(rx + 8, ry + 20, rw - 16, 8);
    context.fillStyle = hud.alignmentPercent >= 85 ? "#6ee7b7" : "#93c5fd";
    context.fillRect(rx + 8, ry + 20, ((rw - 16) * hud.alignmentPercent) / 100, 8);

    const noteA = PITCH_PRESETS[collimator.nodeA.pitchIndex].note;
    const noteB = PITCH_PRESETS[collimator.nodeB.pitchIndex].note;
    context.fillStyle = "#cbd5e1";
    context.font = "11px system-ui, sans-serif";
    context.fillText(`Collimator: 1(${noteA})  2(${noteB})`, rx + 8, ry + 43);

    // Sentry status badge below noise meter
    context.fillStyle = "rgba(20, 16, 28, 0.78)";
    context.fillRect(14, 52, 182, 22);
    context.fillStyle = anyAlert ? "#f87171" : "#94a3b8";
    context.font = "bold 11px system-ui, sans-serif";
    context.fillText(`SENTRIES: ${anyAlert ? "ALERTED" : "PATROL"}`, 20, 67);

    // Visual feedback toast for successful adjustments
    if (hud.feedbackTimer > 0 && hud.feedbackText) {
        const alpha = Math.min(1, hud.feedbackTimer / 0.4);
        context.fillStyle = `rgba(110, 231, 183, ${alpha})`;
        context.font = "bold 14px system-ui, sans-serif";
        context.textAlign = "center";
        context.fillText(hud.feedbackText, 400, 80);
    }

    if (gameState.levelConfig.tutorialHint && gameState.hud.level === 1) {
        context.fillStyle = "rgba(20, 16, 28, 0.78)";
        context.fillRect(140, GAME_CONFIG.height - 34, 520, 24);
        context.fillStyle = "#cbd5e1";
        context.font = "11px system-ui, sans-serif";
        context.textAlign = "center";
        context.fillText(gameState.levelConfig.tutorialHint, 400, GAME_CONFIG.height - 18);
    }

    // On-screen Restart button
    context.fillStyle = "rgba(30, 25, 42, 0.88)";
    context.fillRect(restartButton.x, restartButton.y, restartButton.width, restartButton.height);
    context.strokeStyle = "#64748b";
    context.lineWidth = 1.5;
    context.strokeRect(restartButton.x, restartButton.y, restartButton.width, restartButton.height);

    context.fillStyle = "#e2e8f0";
    context.font = "bold 11px system-ui, sans-serif";
    context.textAlign = "center";
    context.fillText(
        "Restart (Esc)",
        restartButton.x + restartButton.width / 2,
        restartButton.y + 18
    );

    context.restore();
}

/**
 * Draw warning indicators and the detection failure overlay.
 */
function drawHazardWarnings(context) {
    const anyAlert = gameState.sentries.some((s) => s.state === "alert");

    if (anyAlert && gameState.status === "playing") {
        const pulse = 0.35 + 0.25 * Math.sin(elapsedTime * 8);
        context.strokeStyle = `rgba(248, 113, 113, ${pulse})`;
        context.lineWidth = 8;
        context.strokeRect(4, 4, GAME_CONFIG.width - 8, GAME_CONFIG.height - 8);

        context.fillStyle = "#f87171";
        context.font = "bold 13px system-ui, sans-serif";
        context.textAlign = "center";
        context.fillText("WARNING: SENTRY ALERTED", GAME_CONFIG.width / 2, 28);
    }

    if (gameState.status === "detected") {
        context.fillStyle = "rgba(15, 10, 20, 0.78)";
        context.fillRect(0, 0, GAME_CONFIG.width, GAME_CONFIG.height);

        context.fillStyle = "#f87171";
        context.font = "bold 34px system-ui, sans-serif";
        context.textAlign = "center";
        context.fillText("GAME OVER", GAME_CONFIG.width / 2, GAME_CONFIG.height / 2 - 20);

        context.fillStyle = "#e6edf3";
        context.font = "16px system-ui, sans-serif";
        context.fillText(gameState.failureReason, GAME_CONFIG.width / 2, GAME_CONFIG.height / 2 + 16);

        context.fillStyle = "#94a3b8";
        context.font = "14px system-ui, sans-serif";
        context.fillText("Press Enter to Retry", GAME_CONFIG.width / 2, GAME_CONFIG.height / 2 + 52);
    }

    if (gameState.status === "victory") {
        context.fillStyle = "rgba(15, 10, 20, 0.78)";
        context.fillRect(0, 0, GAME_CONFIG.width, GAME_CONFIG.height);

        context.fillStyle = "#6ee7b7";
        context.font = "bold 34px system-ui, sans-serif";
        context.textAlign = "center";
        context.fillText(`LEVEL ${gameState.hud.level} COMPLETE!`, GAME_CONFIG.width / 2, GAME_CONFIG.height / 2 - 20);

        context.fillStyle = "#e6edf3";
        context.font = "16px system-ui, sans-serif";
        context.fillText("All parallel rays narrowed and aligned!", GAME_CONFIG.width / 2, GAME_CONFIG.height / 2 + 16);

        context.fillStyle = "#f5d061";
        context.font = "14px system-ui, sans-serif";
        context.fillText(
            `Press Enter for Level ${gameState.hud.level + 1}`,
            GAME_CONFIG.width / 2,
            GAME_CONFIG.height / 2 + 52
        );
    }
}

/**
 * Render the current frame to the canvas.
 * @param {CanvasRenderingContext2D} context - The 2D rendering context.
 */
function render(context) {
    drawBackdrop(context);
    drawAmphitheaterTiers(context);
    drawCentralWalkway(context);
    drawMarimbaPlatforms(context);
    if (gameState.levelConfig.dampenersEnabled) {
        drawDampeners(context);
    }
    drawConnectingPaths(context);
    drawBeam(context);
    drawBeamSource(context);
    drawCollimator(context);
    drawTargetAperture(context);
    if (gameState.levelConfig.sentriesEnabled) {
        drawSentries(context);
    }
    drawPlayer(context);
    drawPillars(context);
    drawAtmosphere(context);
    drawNoiseMeter(context);
    drawHUD(context);
    drawHazardWarnings(context);
}

/**
 * Main animation loop driven by requestAnimationFrame.
 * @param {number} timestamp - High-resolution timestamp provided by requestAnimationFrame.
 */
function gameLoop(timestamp) {
    if (!lastTimestamp) {
        lastTimestamp = timestamp;
    }

    const dt = Math.min(0.05, (timestamp - lastTimestamp) / 1000);
    lastTimestamp = timestamp;

    update(dt);
    render(ctx);

    loadLevel(1);
requestAnimationFrame(gameLoop);
}

loadLevel(1);
requestAnimationFrame(gameLoop);
