
"use strict";

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const overlay = document.getElementById("overlay");
const overlayTitle = document.getElementById("overlayTitle");
const overlayDescription = document.getElementById("overlayDescription");
const startButton = document.getElementById("startButton");
const restartButton = document.getElementById("restartButton");

const scoreText = document.getElementById("score");
const timerText = document.getElementById("timer");
const levelTag = document.getElementById("levelTag");
const detectionText = document.getElementById("detectionText");
const objectiveText = document.getElementById("objective");

const WIDTH = canvas.width;
const HEIGHT = canvas.height;

const keys = {};

let gameState = "menu";
let level = 1;
let score = 0;
let elapsed = 0;
let countdown = 75;
let detection = 0;
let lastTime = 0;
let player;
let guards = [];
let walls = [];
let covers = [];
let exitDoor;
let movingWall;
let message = "";
let messageTime = 0;

const levelData = {
    1: {
        title: "LEVEL 1 - TRAINING ROOM",
        player: { x: 75, y: 470 },
        exit: { x: 820, y: 65, w: 48, h: 72 },
        walls: [
            [0, 0, 900, 18],
            [0, 542, 900, 18],
            [0, 0, 18, 560],
            [882, 0, 18, 560],
            [190, 90, 22, 250],
            [190, 340, 200, 22],
            [390, 90, 22, 160],
            [610, 180, 22, 280]
        ],
        covers: [
            [85, 190, 65, 48],
            [280, 425, 75, 45],
            [460, 100, 70, 45],
            [690, 400, 65, 45]
        ],
        guards: [
            {
                route: [
                    [300, 130],
                    [520, 130],
                    [520, 300],
                    [300, 300]
                ],
                speed: 48,
                pause: 1
            }
        ],
        timeLimit: null
    },

    2: {
        title: "LEVEL 2 - SHIFTING SECTOR",
        player: { x: 65, y: 470 },
        exit: { x: 820, y: 65, w: 48, h: 72 },
        walls: [
            [0, 0, 900, 18],
            [0, 542, 900, 18],
            [0, 0, 18, 560],
            [882, 0, 18, 560],
            [160, 80, 22, 280],
            [160, 360, 210, 22],
            [370, 80, 22, 180],
            [570, 180, 22, 290],
            [730, 250, 150, 22]
        ],
        covers: [
            [70, 180, 65, 45],
            [270, 430, 70, 45],
            [440, 95, 70, 45],
            [660, 420, 65, 45]
        ],
        guards: [
            {
                route: [
                    [240, 120],
                    [480, 120],
                    [480, 300],
                    [240, 300]
                ],
                speed: 58,
                pause: 0.7
            },
            {
                route: [
                    [630, 100],
                    [810, 100],
                    [810, 210],
                    [630, 210]
                ],
                speed: 52,
                pause: 0.8
            }
        ],
        timeLimit: 75
    }
};

function makeRect(data) {
    return {
        x: data[0],
        y: data[1],
        w: data[2],
        h: data[3]
    };
}

function loadLevel(number) {
    const data = levelData[number];

    level = number;
    elapsed = 0;
    countdown = data.timeLimit || 0;
    detection = 0;

    player = {
        x: data.player.x,
        y: data.player.y,
        radius: 11,
        angle: -Math.PI / 2,
        crouching: false
    };

    walls = data.walls.map(makeRect);
    covers = data.covers.map(makeRect);
    exitDoor = { ...data.exit };

    guards = data.guards.map(item => ({
        route: item.route.map(point => ({
            x: point[0],
            y: point[1]
        })),
        x: item.route[0][0],
        y: item.route[0][1],
        target: 1,
        speed: item.speed,
        pause: item.pause,
        pauseLeft: 0,
        angle: 0
    }));

    movingWall = number === 2
        ? {
            x: 430,
            y: 330,
            w: 110,
            h: 18,
            active: true,
            clock: 0,
            interval: 4
        }
        : null;

    levelTag.textContent = data.title;
    objectiveText.textContent = number === 1
        ? "Observe the guard. Cross when the guard turns away."
        : "Watch the moving wall, avoid guards and reach the exit before time runs out.";

    updateHUD();
}

function resetGame() {
    score = 0;
    loadLevel(1);

    gameState = "menu";
    overlayTitle.textContent = "GUARD PATTERN";
    overlayDescription.textContent =
        "Study patrol routes and cross when guards turn away. Learn the guard pattern before moving.";
    startButton.classList.remove("hidden");
    restartButton.classList.add("hidden");
    overlay.classList.remove("hidden");
}

function startGame() {
    if (!["menu", "won", "lost"].includes(gameState)) return;

    score = 0;
    loadLevel(1);
    gameState = "playing";
    overlay.classList.add("hidden");
    lastTime = performance.now();
}

function finishGame(won, text) {
    if (gameState !== "playing") return;

    gameState = won ? "won" : "lost";
    overlay.classList.remove("hidden");
    startButton.classList.add("hidden");
    restartButton.classList.remove("hidden");

    overlayTitle.textContent = won ? "MISSION COMPLETE" : "MISSION FAILED";
    overlayDescription.textContent = text;
}

function completeLevel() {
    if (level === 1) {
        score += 500;
        loadLevel(2);
        showMessage("LEVEL 2: SHIFTING SECTOR");
        return;
    }

    score += 1000;
    finishGame(
        true,
        "You completed both levels. You successfully studied the patrol routes, crossed when the guards turned away and reached the exit."
    );
}

function updateHUD() {
    scoreText.textContent = String(score).padStart(4, "0");

    const shownTime = level === 2
        ? Math.max(0, Math.ceil(countdown))
        : Math.floor(elapsed);

    const minutes = Math.floor(shownTime / 60);
    const seconds = shownTime % 60;

    timerText.textContent =
        String(minutes).padStart(2, "0") + ":" +
        String(seconds).padStart(2, "0");

    detectionText.textContent =
        detection < 30 ? "LOW" :
        detection < 70 ? "WATCH" : "HIGH";
}

function showMessage(text) {
    message = text;
    messageTime = 2;
}

function circleRectCollision(cx, cy, radius, r) {
    const nearestX = Math.max(r.x, Math.min(cx, r.x + r.w));
    const nearestY = Math.max(r.y, Math.min(cy, r.y + r.h));
    const dx = cx - nearestX;
    const dy = cy - nearestY;

    return dx * dx + dy * dy < radius * radius;
}

function isBlocked(x, y, radius) {
    if (walls.some(w => circleRectCollision(x, y, radius, w))) {
        return true;
    }

    if (movingWall && movingWall.active &&
        circleRectCollision(x, y, radius, movingWall)) {
        return true;
    }

    return false;
}

function movePlayer(dx, dy, dt) {
    const speed = player.crouching ? 85 : 145;
    const moveX = dx * speed * dt;
    const moveY = dy * speed * dt;

    if (!isBlocked(player.x + moveX, player.y, player.radius)) {
        player.x += moveX;
    }

    if (!isBlocked(player.x, player.y + moveY, player.radius)) {
        player.y += moveY;
    }
}

function updatePlayer(dt) {
    let dx = 0;
    let dy = 0;

    if (keys.w || keys.arrowup) dy--;
    if (keys.s || keys.arrowdown) dy++;
    if (keys.a || keys.arrowleft) dx--;
    if (keys.d || keys.arrowright) dx++;

    player.crouching = !!keys.c;

    if (dx !== 0 || dy !== 0) {
        const length = Math.hypot(dx, dy);
        dx /= length;
        dy /= length;

        player.angle = Math.atan2(dy, dx);
        movePlayer(dx, dy, dt);
    }

    player.x = Math.max(30, Math.min(WIDTH - 30, player.x));
    player.y = Math.max(30, Math.min(HEIGHT - 30, player.y));

    checkGuardContact();
    checkExit();
}

function hasLineOfSight(guard) {
    const dx = player.x - guard.x;
    const dy = player.y - guard.y;
    const distance = Math.hypot(dx, dy);
    const range = player.crouching ? 95 : 185;

    if (distance > range) return false;

    const targetAngle = Math.atan2(dy, dx);
    const difference = Math.atan2(
        Math.sin(targetAngle - guard.angle),
        Math.cos(targetAngle - guard.angle)
    );

    if (Math.abs(difference) > 0.58) return false;

    const steps = Math.ceil(distance / 7);

    for (let i = 1; i < steps; i++) {
        const x = guard.x + dx * i / steps;
        const y = guard.y + dy * i / steps;

        const blockedByWall = walls.some(w =>
            x > w.x && x < w.x + w.w &&
            y > w.y && y < w.y + w.h
        );

        const blockedByCover = covers.some(c =>
            x > c.x && x < c.x + c.w &&
            y > c.y && y < c.y + c.h
        );

        const blockedByMovingWall = movingWall &&
            movingWall.active &&
            x > movingWall.x && x < movingWall.x + movingWall.w &&
            y > movingWall.y && y < movingWall.y + movingWall.h;

        if (blockedByWall || blockedByCover || blockedByMovingWall) {
            return false;
        }
    }

    return true;
}

function updateGuards(dt) {
    for (const guard of guards) {
        if (guard.pauseLeft > 0) {
            guard.pauseLeft -= dt;
        } else {
            const target = guard.route[guard.target];
            const dx = target.x - guard.x;
            const dy = target.y - guard.y;
            const distance = Math.hypot(dx, dy);

            if (distance < 3) {
                guard.target = (guard.target + 1) % guard.route.length;
                guard.pauseLeft = guard.pause;
            } else {
                const step = Math.min(distance, guard.speed * dt);
                guard.x += dx / distance * step;
                guard.y += dy / distance * step;
                guard.angle = Math.atan2(dy, dx);
            }
        }

        if (hasLineOfSight(guard)) {
            detection = Math.min(100, detection + 38 * dt);
        } else {
            detection = Math.max(0, detection - 20 * dt);
        }

        if (detection >= 100) {
            finishGame(false, "The guard detected you. Study the patrol pattern and try crossing when the guard turns away.");
            return;
        }
    }
}

function checkGuardContact() {
    for (const guard of guards) {
        const distance = Math.hypot(
            player.x - guard.x,
            player.y - guard.y
        );

        if (distance < player.radius + 12) {
            finishGame(false, "You came too close to a guard. Observe the patrol route and try again.");
            return;
        }
    }
}

function updateMovingWall(dt) {
    if (!movingWall) return;

    movingWall.clock += dt;

    if (movingWall.clock >= movingWall.interval) {
        movingWall.clock = 0;

        const nextState = !movingWall.active;

        if (nextState && circleRectCollision(
            player.x,
            player.y,
            player.radius,
            movingWall
        )) {
            return;
        }

        movingWall.active = nextState;
        showMessage(
            movingWall.active
                ? "STAGE GEOMETRY: BARRIER ACTIVE"
                : "STAGE GEOMETRY: BARRIER MOVED"
        );
    }
}

function checkExit() {
    const inside =
        player.x + player.radius > exitDoor.x &&
        player.x - player.radius < exitDoor.x + exitDoor.w &&
        player.y + player.radius > exitDoor.y &&
        player.y - player.radius < exitDoor.y + exitDoor.h;

    if (inside) {
        completeLevel();
    }
}

function update(dt) {
    if (gameState !== "playing") return;

    elapsed += dt;

    if (level === 2) {
        countdown -= dt;

        if (countdown <= 0) {
            countdown = 0;
            updateHUD();
            finishGame(false, "Time is up. Level 2 requires you to study the patrols and shifting stage geometry while managing the countdown.");
            return;
        }

        updateMovingWall(dt);
    }

    updatePlayer(dt);

    if (gameState !== "playing") return;

    updateGuards(dt);

    if (messageTime > 0) messageTime -= dt;

    updateHUD();
}

// ---------------- DRAWING ----------------

function drawFloor() {
    ctx.fillStyle = "#30393c";
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    const size = 40;

    for (let y = 0; y < HEIGHT; y += size) {
        for (let x = 0; x < WIDTH; x += size) {
            ctx.fillStyle =
                ((x / size + y / size) % 2 === 0)
                    ? "#384144"
                    : "#323b3e";

            ctx.fillRect(x, y, size, size);

            ctx.strokeStyle = "#414b4e";
            ctx.lineWidth = 1;
            ctx.strokeRect(x, y, size, size);
        }
    }

    // Floor markings
    ctx.strokeStyle = "#77796c";
    ctx.lineWidth = 2;
    ctx.setLineDash([12, 10]);

    ctx.beginPath();
    ctx.moveTo(30, 280);
    ctx.lineTo(870, 280);
    ctx.stroke();

    ctx.setLineDash([]);
}

function drawWall(w) {
    ctx.fillStyle = "#151c20";
    ctx.fillRect(w.x + 5, w.y + 6, w.w, w.h);

    const gradient = ctx.createLinearGradient(
        w.x, w.y, w.x, w.y + w.h
    );

    gradient.addColorStop(0, "#879297");
    gradient.addColorStop(0.25, "#58666d");
    gradient.addColorStop(1, "#303b40");

    ctx.fillStyle = gradient;
    ctx.fillRect(w.x, w.y, w.w, w.h);

    ctx.strokeStyle = "#a9b3b4";
    ctx.lineWidth = 2;
    ctx.strokeRect(w.x, w.y, w.w, w.h);

    ctx.strokeStyle = "#273238";
    ctx.lineWidth = 2;

    if (w.w > w.h) {
        for (let x = w.x + 12; x < w.x + w.w; x += 25) {
            ctx.beginPath();
            ctx.moveTo(x, w.y + 3);
            ctx.lineTo(x, w.y + w.h - 3);
            ctx.stroke();
        }
    } else {
        for (let y = w.y + 12; y < w.y + w.h; y += 25) {
            ctx.beginPath();
            ctx.moveTo(w.x + 3, y);
            ctx.lineTo(w.x + w.w - 3, y);
            ctx.stroke();
        }
    }
}

function drawCover(c) {
    ctx.fillStyle = "#171d1d";
    ctx.fillRect(c.x + 5, c.y + 6, c.w, c.h);

    const gradient = ctx.createLinearGradient(
        c.x, c.y, c.x, c.y + c.h
    );

    gradient.addColorStop(0, "#9b835e");
    gradient.addColorStop(1, "#51483b");

    ctx.fillStyle = gradient;
    ctx.fillRect(c.x, c.y, c.w, c.h);

    ctx.strokeStyle = "#c1a67c";
    ctx.lineWidth = 2;
    ctx.strokeRect(c.x, c.y, c.w, c.h);

    ctx.fillStyle = "#464337";
    ctx.fillRect(c.x + 8, c.y + 8, c.w - 16, c.h - 16);

    ctx.strokeStyle = "#a99169";
    ctx.strokeRect(c.x + 8, c.y + 8, c.w - 16, c.h - 16);
}

function drawMovingWall() {
    if (!movingWall || !movingWall.active) return;

    drawWall(movingWall);

    ctx.fillStyle = "#e4bb72";
    ctx.font = "bold 9px Arial";
    ctx.textAlign = "center";
    ctx.fillText(
        "MOVING BARRIER",
        movingWall.x + movingWall.w / 2,
        movingWall.y - 8
    );
}

function drawExit() {
    ctx.fillStyle = "#11191b";
    ctx.fillRect(
        exitDoor.x - 5,
        exitDoor.y - 5,
        exitDoor.w + 10,
        exitDoor.h + 10
    );

    ctx.fillStyle = "#344c43";
    ctx.fillRect(
        exitDoor.x,
        exitDoor.y,
        exitDoor.w,
        exitDoor.h
    );

    ctx.strokeStyle = "#9bc18d";
    ctx.lineWidth = 3;
    ctx.strokeRect(
        exitDoor.x,
        exitDoor.y,
        exitDoor.w,
        exitDoor.h
    );

    ctx.fillStyle = "#b7d49d";
    ctx.fillRect(
        exitDoor.x + 8,
        exitDoor.y + 10,
        exitDoor.w - 16,
        5
    );

    ctx.fillStyle = "#d7e1d1";
    ctx.font = "bold 10px Arial";
    ctx.textAlign = "center";
    ctx.fillText(
        "EXIT",
        exitDoor.x + exitDoor.w / 2,
        exitDoor.y + exitDoor.h + 16
    );
}

function drawVision(guard) {
    const range = 185;
    const spread = 0.58;

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(guard.x, guard.y);
    ctx.arc(
        guard.x,
        guard.y,
        range,
        guard.angle - spread,
        guard.angle + spread
    );
    ctx.closePath();

    const gradient = ctx.createRadialGradient(
        guard.x,
        guard.y,
        5,
        guard.x,
        guard.y,
        range
    );

    gradient.addColorStop(0, "rgba(232,177,95,0.22)");
    gradient.addColorStop(1, "rgba(232,177,95,0.015)");

    ctx.fillStyle = gradient;
    ctx.fill();
    ctx.restore();
}

function drawCharacter(x, y, angle, type, crouching = false) {
    const isPlayer = type === "player";

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);

    // Shadow
    ctx.fillStyle = "#101517";
    ctx.beginPath();
    ctx.ellipse(0, 8, 14, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    // Legs
    ctx.fillStyle = isPlayer ? "#344638" : "#39434a";
    ctx.fillRect(-9, -6, 8, 17);
    ctx.fillRect(3, -6, 8, 17);

    // Boots
    ctx.fillStyle = "#171d20";
    ctx.fillRect(-10, 7, 10, 5);
    ctx.fillRect(2, 7, 10, 5);

    // Uniform body
    const body = ctx.createLinearGradient(-10, -10, 10, 10);

    if (isPlayer) {
        body.addColorStop(0, "#71846d");
        body.addColorStop(1, "#344b39");
    } else {
        body.addColorStop(0, "#899297");
        body.addColorStop(1, "#39464d");
    }

    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.roundRect(-10, -11, 20, 23, 5);
    ctx.fill();

    ctx.strokeStyle = "#172024";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Shoulders
    ctx.fillStyle = isPlayer ? "#93a181" : "#b0b7b6";
    ctx.beginPath();
    ctx.arc(-9, -6, 4, 0, Math.PI * 2);
    ctx.arc(9, -6, 4, 0, Math.PI * 2);
    ctx.fill();

    // Head
    ctx.fillStyle = "#b99d7b";
    ctx.beginPath();
    ctx.arc(0, -14, 7, 0, Math.PI * 2);
    ctx.fill();

    // Helmet
    ctx.fillStyle = isPlayer ? "#42583f" : "#4b565d";
    ctx.beginPath();
    ctx.arc(0, -16, 8, Math.PI, Math.PI * 2);
    ctx.lineTo(8, -14);
    ctx.lineTo(-8, -14);
    ctx.closePath();
    ctx.fill();

    // Backpack
    ctx.fillStyle = isPlayer ? "#52664b" : "#626d70";
    ctx.fillRect(-7, -3, 14, 9);

    // Direction marker
    ctx.fillStyle = "#e4d2ae";
    ctx.fillRect(-2, -23, 4, 3);

    if (isPlayer) {
        ctx.fillStyle = "#d4b16f";
        ctx.fillRect(9, -3, 10, 4);
    } else {
        ctx.fillStyle = "#242e32";
        ctx.fillRect(9, -3, 12, 5);
    }

    if (crouching && isPlayer) {
        ctx.strokeStyle = "#b7cf91";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, 18, 0, Math.PI * 2);
        ctx.stroke();
    }

    ctx.restore();
}

function drawGuard(guard) {
    drawVision(guard);
    drawCharacter(guard.x, guard.y, guard.angle, "guard");
}

function drawPlayer() {
    drawCharacter(
        player.x,
        player.y,
        player.angle,
        "player",
        player.crouching
    );
}

function drawMessage() {
    if (messageTime <= 0) return;

    ctx.fillStyle = "#101a20e8";
    ctx.fillRect(230, 20, 440, 38);

    ctx.strokeStyle = "#d0a15d";
    ctx.strokeRect(230, 20, 440, 38);

    ctx.fillStyle = "#f1cc8c";
    ctx.font = "bold 12px Arial";
    ctx.textAlign = "center";
    ctx.fillText(message, 450, 44);
}

function drawPause() {
    if (gameState !== "paused") return;

    ctx.fillStyle = "#081019cc";
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    ctx.fillStyle = "#e5bd7d";
    ctx.textAlign = "center";
    ctx.font = "bold 34px Arial";
    ctx.fillText("MISSION PAUSED", WIDTH / 2, HEIGHT / 2);

    ctx.font = "14px Arial";
    ctx.fillText("PRESS P TO RESUME", WIDTH / 2, HEIGHT / 2 + 32);
}

function draw() {
    drawFloor();

    for (const cover of covers) drawCover(cover);
    for (const wall of walls) drawWall(wall);

    drawMovingWall();
    drawExit();

    for (const guard of guards) drawGuard(guard);

    if (player) drawPlayer();

    drawMessage();
    drawPause();
}

// ---------------- INPUT AND GAME LOOP ----------------

window.addEventListener("keydown", event => {
    const key = event.key.toLowerCase();

    if ([
        "arrowup", "arrowdown",
        "arrowleft", "arrowright", " "
    ].includes(key)) {
        event.preventDefault();
    }

    keys[key] = true;

    if (key === "p") {
        if (gameState === "playing") {
            gameState = "paused";
        } else if (gameState === "paused") {
            gameState = "playing";
            lastTime = performance.now();
        }
    }
});

window.addEventListener("keyup", event => {
    keys[event.key.toLowerCase()] = false;
});

window.addEventListener("blur", () => {
    for (const key in keys) keys[key] = false;
});

startButton.addEventListener("click", startGame);

restartButton.addEventListener("click", () => {
    resetGame();
    startGame();
});

function gameLoop(time) {
    const dt = Math.min((time - lastTime) / 1000 || 0, 0.04);
    lastTime = time;

    update(dt);
    draw();

    requestAnimationFrame(gameLoop);
}

resetGame();
requestAnimationFrame(time => {
    lastTime = time;
    gameLoop(time);
});


        
   
