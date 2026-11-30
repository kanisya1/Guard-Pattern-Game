
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const $ = id => document.getElementById(id);

const levelText = $("level");
const scoreText = $("score");
const timerText = $("timer");
const statusText = $("securityStatus");
const missionStatus = $("missionStatus");
const message = $("message");

const startBtn = $("startBtn");
const pauseBtn = $("pauseBtn");
const soundBtn = $("soundBtn");
const restartBtn = $("restartBtn");
const overlay = $("gameOverlay");
const overlayBtn = $("overlayBtn");
const overlayTitle = $("overlayTitle");
const overlayText = $("overlayText");

const W = canvas.width;
const H = canvas.height;

const exit = { x: 738, y: 25, width: 38, height: 48 };

let player;
let guards = [];
let cameras = [];
let walls = [];
let covers = [];
let keycard = null;
let hasKeycard = false;
let lasers = [];
let detectionMeter = 0;
let detectionCount = 0;
let levelStartTime = 0;
let totalDetections = 0;

let level = 1;
let score = 0;
let time = 60;

let running = false;
let paused = false;
let gameOver = false;
let gameWon = false;

let lastTime = 0;
let animationId = null;
let timerInterval = null;
let soundOn = true;
let audioContext = null;

const keys = {};

const LEVELS = [
    {
        time: 60,
        walls: [
            {x:170,y:75,width:20,height:265},
            {x:400,y:0,width:20,height:220},
            {x:610,y:230,width:20,height:245}
        ],
        covers: [
            {x:265,y:355,width:75,height:24},
            {x:485,y:85,width:70,height:24}
        ],
        guards: [
            {
                x:300,y:180,
                route:[
                    {x:240,y:180,pause:0.65},
                    {x:550,y:180,pause:1},
                    {x:550,y:300,pause:0.65},
                    {x:240,y:300,pause:1}
                ],
                speed:90
            }
        ],
        cameras:[
            {x:395,y:28,angle:Math.PI/2,range:155,sweep:0.45,speed:0.7}
        ]
    },
    {
        time:55,
        walls:[
            {x:160,y:65,width:20,height:250},
            {x:390,y:0,width:20,height:200},
            {x:600,y:250,width:20,height:220}
        ],
        covers:[
            {x:250,y:270,width:90,height:18},
            {x:475,y:390,width:75,height:24}
        ],
        guards:[
            {
                x:280,y:150,
                route:[
                    {x:230,y:150,pause:0.6},
                    {x:540,y:150,pause:0.9},
                    {x:540,y:220,pause:0.6},
                    {x:230,y:220,pause:0.9}
                ],
                speed:112
            },
            {
                x:480,y:350,
                route:[
                    {x:300,y:350,pause:0.8},
                    {x:620,y:350,pause:1.1}
                ],
                speed:95
            }
        ],
        cameras:[
            {x:390,y:25,angle:Math.PI/2,range:175,sweep:0.55,speed:0.9}
        ]
    },
    {
        time:52,
        walls:[
            {x:210,y:0,width:18,height:300},
            {x:430,y:200,width:18,height:300},
            {x:635,y:0,width:18,height:290}
        ],
        covers:[
            {x:90,y:235,width:90,height:22},
            {x:300,y:365,width:85,height:22},
            {x:520,y:95,width:70,height:22}
        ],
        guards:[
            {
                x:300,y:110,
                route:[
                    {x:245,y:110,pause:0.5},
                    {x:570,y:110,pause:0.8},
                    {x:570,y:165,pause:0.5},
                    {x:245,y:165,pause:0.8}
                ],
                speed:120
            },
            {
                x:510,y:390,
                route:[
                    {x:250,y:390,pause:0.7},
                    {x:600,y:390,pause:1}
                ],
                speed:105
            }
        ],
        cameras:[
            {x:225,y:25,angle:Math.PI/2,range:170,sweep:0.6,speed:1},
            {x:650,y:460,angle:-Math.PI/2,range:150,sweep:0.5,speed:0.8}
        ]
    },
    {
        time:48,
        walls:[
            {x:145,y:100,width:20,height:320},
            {x:345,y:0,width:20,height:260},
            {x:545,y:240,width:20,height:260}
        ],
        covers:[
            {x:205,y:345,width:85,height:22},
            {x:405,y:105,width:85,height:22},
            {x:650,y:350,width:55,height:22}
        ],
        guards:[
            {
                x:235,y:175,
                route:[
                    {x:180,y:175,pause:0.5},
                    {x:500,y:175,pause:0.8},
                    {x:500,y:220,pause:0.5},
                    {x:180,y:220,pause:0.8}
                ],
                speed:130
            },
            {
                x:430,y:390,
                route:[
                    {x:250,y:390,pause:0.7},
                    {x:650,y:390,pause:0.9}
                ],
                speed:118
            },
            {
                x:600,y:125,
                route:[
                    {x:570,y:125,pause:0.5},
                    {x:700,y:125,pause:0.9}
                ],
                speed:95
            }
        ],
        cameras:[
            {x:345,y:25,angle:Math.PI/2,range:185,sweep:0.65,speed:1.1},
            {x:545,y:475,angle:-Math.PI/2,range:165,sweep:0.55,speed:1}
        ]
    },
    {
        time:45,
        walls:[
            {x:175,y:0,width:18,height:250},
            {x:365,y:250,width:18,height:250},
            {x:555,y:0,width:18,height:250}
        ],
        covers:[
            {x:80,y:320,width:80,height:22},
            {x:250,y:120,width:75,height:22},
            {x:445,y:365,width:80,height:22},
            {x:650,y:280,width:55,height:22}
        ],
        guards:[
            {
                x:230,y:80,
                route:[
                    {x:205,y:80,pause:0.45},
                    {x:330,y:80,pause:0.75},
                    {x:330,y:160,pause:0.45},
                    {x:205,y:160,pause:0.75}
                ],
                speed:138
            },
            {
                x:420,y:320,
                route:[
                    {x:395,y:320,pause:0.5},
                    {x:530,y:320,pause:0.8},
                    {x:530,y:430,pause:0.5},
                    {x:395,y:430,pause:0.8}
                ],
                speed:132
            },
            {
                x:610,y:100,
                route:[
                    {x:585,y:100,pause:0.5},
                    {x:730,y:100,pause:0.8}
                ],
                speed:125
            }
        ],
        cameras:[
            {x:175,y:25,angle:Math.PI/2,range:185,sweep:0.7,speed:1.25},
            {x:555,y:475,angle:-Math.PI/2,range:185,sweep:0.7,speed:1.2},
            {x:785,y:250,angle:Math.PI,range:145,sweep:0.55,speed:0.9}
        ]
    }
];

// SOUND

function playTone(freq=440,duration=0.08,type="sine") {
    if (!soundOn) return;

    try {
        audioContext ||= new (
            window.AudioContext ||
            window.webkitAudioContext
        )();

        if (audioContext.state === "suspended") {
            audioContext.resume();
        }

        const osc = audioContext.createOscillator();
        const gain = audioContext.createGain();

        osc.type = type;
        osc.frequency.value = freq;

        gain.gain.setValueAtTime(
            0.07,
            audioContext.currentTime
        );

        gain.gain.exponentialRampToValueAtTime(
            0.001,
            audioContext.currentTime + duration
        );

        osc.connect(gain);
        gain.connect(audioContext.destination);

        osc.start();
        osc.stop(audioContext.currentTime + duration);
    } catch (error) {
        console.warn("Sound unavailable:", error);
    }
}

// PLAYER AND LEVEL SETUP

function makePlayer() {
    player = {
        x:40,
        y:420,
        width:22,
        height:26,
        speed:185,
        direction:"up",
        animation:0,
        crouching:false,
        running:false
    };
}

function makeGuard(data) {
    return {
        x:data.x,
        y:data.y,
        width:25,
        height:29,
        route:data.route.map(point => ({...point})),
        waypoint:0,
        speed:data.speed,
        direction:1,
        pause:0,
        animation:0,
        alert:0
    };
}

function setupLevel() {
    makePlayer();

    const data = LEVELS[level-1];

    time = data.time;

    walls = data.walls.map(w => ({...w}));
    covers = data.covers.map(c => ({...c}));
    guards = data.guards.map(makeGuard);

    cameras = data.cameras.map(c => ({
        ...c,
        baseAngle:c.angle,
        phase:0
    }));

    // Each level has a keycard and a timed laser barrier.
    hasKeycard = false;
    const cardSpots = [
        {x:700,y:420}, {x:700,y:80}, {x:700,y:420},
        {x:700,y:80}, {x:700,y:420}
    ];
    keycard = { ...cardSpots[level-1], width:18, height:22 };
    const laserSpots = [
        {x1:300,y1:70,x2:300,y2:210,period:4.2,offset:0},
        {x1:500,y1:250,x2:500,y2:385,period:3.8,offset:0.8},
        {x1:300,y1:220,x2:300,y2:345,period:4.5,offset:1.2},
        {x1:700,y1:180,x2:700,y2:315,period:3.6,offset:0.4},
        {x1:450,y1:100,x2:450,y2:230,period:3.4,offset:1.0}
    ];
    lasers = [{ ...laserSpots[level-1], phase:0, active:true }];
    detectionMeter = 0;
    detectionCount = 0;
    levelStartTime = time;

    updateHUD();
    drawGame();
}

// DRAWING

function drawFloor() {
    ctx.fillStyle = "#26353a";
    ctx.fillRect(0,0,W,H);

    for (let y=0;y<H;y+=40) {
        for (let x=0;x<W;x+=40) {
            ctx.fillStyle =
                ((x/40+y/40)%2===0)
                ? "#34454a"
                : "#304147";

            ctx.fillRect(x,y,40,40);

            ctx.strokeStyle = "#506065";
            ctx.lineWidth = 0.6;
            ctx.strokeRect(x,y,40,40);
        }
    }

    const glow = ctx.createRadialGradient(
        400,240,30,
        400,240,500
    );

    glow.addColorStop(0,"rgba(180,210,190,0.08)");
    glow.addColorStop(1,"rgba(0,0,0,0.48)");

    ctx.fillStyle = glow;
    ctx.fillRect(0,0,W,H);
}

function drawLights() {
    for (let x=100;x<W;x+=200) {
        const gradient = ctx.createRadialGradient(
            x,25,5,x,25,90
        );

        gradient.addColorStop(
            0,
            "rgba(255,240,180,0.13)"
        );

        gradient.addColorStop(
            1,
            "rgba(255,240,180,0)"
        );

        ctx.fillStyle = gradient;
        ctx.fillRect(x-90,0,180,150);

        ctx.fillStyle = "#fff0b5";
        ctx.fillRect(x-12,9,24,3);
    }
}

function drawWalls() {
    walls.forEach(w => {
        ctx.fillStyle = "#151f27";
        ctx.fillRect(w.x,w.y,w.width,w.height);

        ctx.fillStyle = "#56656c";
        ctx.fillRect(w.x,w.y,4,w.height);

        ctx.fillStyle = "#0b1319";
        ctx.fillRect(
            w.x+w.width-4,
            w.y,
            4,
            w.height
        );

        ctx.strokeStyle = "#77858b";
        ctx.strokeRect(w.x,w.y,w.width,w.height);
    });

    covers.forEach(c => {
        ctx.fillStyle = "#765536";
        ctx.fillRect(c.x,c.y,c.width,c.height);

        ctx.fillStyle = "#bd925d";
        ctx.fillRect(c.x,c.y,c.width,4);

        ctx.strokeStyle = "#d2aa75";
        ctx.strokeRect(c.x,c.y,c.width,c.height);
    });
}

function drawExit() {
    ctx.save();

    // Large glowing marker so the exit is easy to find.
    ctx.shadowColor = "#00ff99";
    ctx.shadowBlur = 25;
    ctx.fillStyle = hasKeycard ? "#063d2b" : "#4a171b";
    ctx.fillRect(exit.x - 8, exit.y - 8, exit.width + 16, exit.height + 16);

    // Exit gate: green when unlocked, red while the keycard is missing.
    ctx.shadowBlur = 0;
    ctx.fillStyle = hasKeycard ? "#00c878" : "#a83232";
    ctx.fillRect(exit.x, exit.y, exit.width, exit.height);

    ctx.lineWidth = 3;
    ctx.strokeStyle = "#ffffff";
    ctx.strokeRect(exit.x, exit.y, exit.width, exit.height);

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 11px Arial";
    ctx.textAlign = "center";
    ctx.fillText(
        hasKeycard ? "EXIT" : "LOCKED",
        exit.x + exit.width / 2,
        exit.y + exit.height + 14
    );

    ctx.fillStyle = "#00ff99";
    ctx.font = "bold 22px Arial";
    ctx.fillText("▼", exit.x + exit.width / 2, exit.y - 12);

    ctx.restore();
}

function drawKeycard() {
    if (hasKeycard || !keycard) return;
    ctx.save();
    ctx.shadowColor = "#43e8ff";
    ctx.shadowBlur = 16;
    ctx.fillStyle = "#36dff2";
    ctx.fillRect(keycard.x,keycard.y,keycard.width,keycard.height);
    ctx.shadowBlur = 0;
    ctx.fillStyle = "#07313b";
    ctx.fillRect(keycard.x+4,keycard.y+5,10,3);
    ctx.fillRect(keycard.x+4,keycard.y+12,7,3);
    ctx.restore();
}

function drawLasers() {
    lasers.forEach(laser => {
        ctx.save();
        ctx.lineWidth = 5;
        ctx.strokeStyle = laser.active ? "rgba(255,55,65,0.95)" : "rgba(80,220,160,0.28)";
        ctx.shadowColor = laser.active ? "#ff2638" : "#50e0a0";
        ctx.shadowBlur = laser.active ? 13 : 3;
        ctx.beginPath();
        ctx.moveTo(laser.x1,laser.y1);
        ctx.lineTo(laser.x2,laser.y2);
        ctx.stroke();
        ctx.restore();
    });
}

function drawMiniMap() {
    const mx= W-142, my=H-105, mw=130, mh=94;
    ctx.save();
    ctx.fillStyle="rgba(5,13,20,0.86)";
    ctx.fillRect(mx,my,mw,mh);
    ctx.strokeStyle="#83a4ad";
    ctx.strokeRect(mx,my,mw,mh);
    const sx=mw/W, sy=mh/H;
    walls.forEach(w=>{ctx.fillStyle="#82939a";ctx.fillRect(mx+w.x*sx,my+w.y*sy,Math.max(2,w.width*sx),Math.max(2,w.height*sy));});
    covers.forEach(c=>{ctx.fillStyle="#b68a56";ctx.fillRect(mx+c.x*sx,my+c.y*sy,Math.max(2,c.width*sx),Math.max(2,c.height*sy));});
    guards.forEach(g=>{ctx.fillStyle="#ff5c58";ctx.beginPath();ctx.arc(mx+(g.x+g.width/2)*sx,my+(g.y+g.height/2)*sy,3,0,Math.PI*2);ctx.fill();});
    if(!hasKeycard && keycard){ctx.fillStyle="#43e8ff";ctx.fillRect(mx+keycard.x*sx-2,my+keycard.y*sy-2,4,4);}
    ctx.fillStyle="#65f0ad";ctx.fillRect(mx+exit.x*sx-2,my+exit.y*sy-2,5,5);
    ctx.fillStyle="#65baff";ctx.beginPath();ctx.arc(mx+(player.x+11)*sx,my+(player.y+13)*sy,3,0,Math.PI*2);ctx.fill();
    ctx.fillStyle="#e5edf0";ctx.font="9px Arial";ctx.fillText("MINI MAP",mx+5,my+10);
    ctx.restore();
}

function drawVision(g) {
    const cx = g.x+g.width/2;
    const cy = g.y+g.height/2;
    const angle = g.direction===1 ? 0 : Math.PI;

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(cx,cy);

    ctx.arc(
        cx,cy,180,
        angle-Math.PI/5,
        angle+Math.PI/5
    );

    ctx.closePath();

    const gradient = ctx.createRadialGradient(
        cx,cy,5,cx,cy,180
    );

    gradient.addColorStop(
        0,
        g.alert>0
        ? "rgba(255,40,40,0.42)"
        : "rgba(255,90,65,0.28)"
    );

    gradient.addColorStop(
        1,
        "rgba(255,90,65,0.02)"
    );

    ctx.fillStyle = gradient;
    ctx.fill();
    ctx.restore();
}

function drawCameraVision(cam) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(cam.x,cam.y);

    ctx.arc(
        cam.x,
        cam.y,
        cam.range,
        cam.angle-0.35,
        cam.angle+0.35
    );

    ctx.closePath();

    const grad = ctx.createRadialGradient(
        cam.x,cam.y,4,
        cam.x,cam.y,cam.range
    );

    grad.addColorStop(
        0,
        "rgba(245,205,80,0.24)"
    );

    grad.addColorStop(
        1,
        "rgba(245,205,80,0.015)"
    );

    ctx.fillStyle = grad;
    ctx.fill();
    ctx.restore();
}

function drawCameras() {
    cameras.forEach(cam => {
        drawCameraVision(cam);

        ctx.save();
        ctx.translate(cam.x,cam.y);
        ctx.rotate(cam.angle);

        ctx.fillStyle = "#d6c16a";
        ctx.fillRect(-8,-6,16,12);

        ctx.fillStyle = "#28333a";
        ctx.fillRect(-2,-3,10,6);

        ctx.fillStyle = "#ef5350";
        ctx.beginPath();
        ctx.arc(6,0,2,0,Math.PI*2);
        ctx.fill();

        ctx.restore();
    });
}

function drawCharacter(
    x,y,type,direction,animation=0,crouching=false
) {
    const moving = Math.sin(animation*12) *
        (crouching ? 0.8 : 2);

    ctx.save();

    ctx.fillStyle = "rgba(0,0,0,0.4)";
    ctx.beginPath();

    ctx.ellipse(
        x+12,y+26,13,5,
        0,0,Math.PI*2
    );

    ctx.fill();

    const bodyY = crouching ? y+12 : y+8;

    ctx.fillStyle =
        type==="player" ? "#182d4c" : "#282e32";

    ctx.fillRect(x+5,y+18+moving,6,9);
    ctx.fillRect(x+14,y+18-moving,6,9);

    ctx.fillStyle = "#111a20";
    ctx.fillRect(x+4,y+24+moving,8,4);
    ctx.fillRect(x+13,y+24-moving,8,4);

    ctx.fillStyle =
        type==="player" ? "#237edb" : "#a33b3b";

    ctx.fillRect(
        x+3,
        bodyY,
        18,
        crouching ? 11 : 14
    );

    ctx.fillStyle =
        type==="player" ? "#7cc5ff" : "#d27b70";

    ctx.fillRect(x+10,bodyY+2,3,8);

    ctx.fillStyle = "#d7a77f";
    ctx.beginPath();

    ctx.arc(
        x+12,
        crouching ? y+8 : y+6,
        7,
        0,
        Math.PI*2
    );

    ctx.fill();

    ctx.fillStyle = "#26333c";
    ctx.fillRect(
        x+5,
        crouching ? y+2 : y,
        14,
        5
    );

    if (type==="guard") {
        ctx.fillStyle = "#d5b45b";
        ctx.fillRect(x+7,y+1,10,3);
    }

    ctx.fillStyle = "#18232a";

    if (direction==="down") {
        ctx.fillRect(x+8,y+7,2,2);
        ctx.fillRect(x+14,y+7,2,2);
    } else if (direction==="left") {
        ctx.fillRect(x+6,y+6,2,3);
    } else if (direction==="right") {
        ctx.fillRect(x+16,y+6,2,3);
    }

    ctx.restore();
}

function drawPatrolRoutes() {
    guards.forEach(g => {
        if (!g.route || g.route.length<2) return;

        ctx.save();

        ctx.setLineDash([6,7]);
        ctx.strokeStyle = "rgba(255,190,105,0.22)";
        ctx.lineWidth = 2;

        ctx.beginPath();

        g.route.forEach((point,index) => {
            const px = point.x+g.width/2;
            const py = point.y+g.height/2;

            if (index===0) {
                ctx.moveTo(px,py);
            } else {
                ctx.lineTo(px,py);
            }
        });

        ctx.closePath();
        ctx.stroke();
        ctx.setLineDash([]);

        g.route.forEach((point,index) => {
            ctx.beginPath();

            ctx.arc(
                point.x+g.width/2,
                point.y+g.height/2,
                4,0,Math.PI*2
            );

            ctx.fillStyle =
                index===g.waypoint
                ? "rgba(255,205,120,0.85)"
                : "rgba(255,205,120,0.35)";

            ctx.fill();
        });

        ctx.restore();
    });
}

function drawGuards() {
    guards.forEach(g => {
        drawVision(g);

        drawCharacter(
            g.x,
            g.y,
            "guard",
            g.direction===1 ? "right" : "left",
            g.animation
        );

        if (g.alert>0) {
            ctx.fillStyle = "#ff6b61";
            ctx.font = "bold 16px Arial";
            ctx.fillText("!",g.x+8,g.y-7);
        }
    });
}

function drawGame() {
    drawFloor();
    drawLights();
    drawWalls();
    drawExit();
    drawKeycard();
    drawLasers();
    drawCameras();
    drawPatrolRoutes();
    drawGuards();

    drawCharacter(
        player.x,
        player.y,
        "player",
        player.direction,
        player.animation,
        player.crouching
    );

    if (player.crouching) {
        ctx.fillStyle = "#8ce8ff";
        ctx.font = "bold 10px Arial";
        ctx.fillText("CROUCH",player.x-8,player.y-5);
    } else if (player.running) {
        ctx.fillStyle = "#ffc36b";
        ctx.font = "bold 10px Arial";
        ctx.fillText("RUN",player.x+2,player.y-5);
    }
    drawMiniMap();
    drawDetectionBar();
}

function drawDetectionBar() {
    ctx.save();
    ctx.fillStyle="rgba(0,0,0,0.65)";
    ctx.fillRect(12,12,150,18);
    ctx.fillStyle=detectionMeter>65 ? "#ff4d58" : detectionMeter>30 ? "#f3c45b" : "#58d6a0";
    ctx.fillRect(14,14,146*Math.max(0,Math.min(100,detectionMeter))/100,14);
    ctx.strokeStyle="#d5e2e5";
    ctx.strokeRect(12,12,150,18);
    ctx.fillStyle="#ffffff";
    ctx.font="bold 9px Arial";
    ctx.fillText("GUARD ALERT",18,25);
    ctx.restore();
}

// COLLISION AND DETECTION

function collide(a,b) {
    return (
        a.x < b.x+b.width &&
        a.x+a.width > b.x &&
        a.y < b.y+b.height &&
        a.y+a.height > b.y
    );
}

function blocked(object) {
    return [...walls,...covers].some(w => collide(object,w));
}

function pointBlocked(x,y) {
    return [...walls,...covers].some(w =>
        x>=w.x &&
        x<=w.x+w.width &&
        y>=w.y &&
        y<=w.y+w.height
    );
}

function lineBlocked(x1,y1,x2,y2) {
    const distance = Math.hypot(x2-x1,y2-y1);
    const steps = Math.max(1,Math.ceil(distance/8));

    for (let i=1;i<steps;i++) {
        const t = i/steps;

        if (pointBlocked(
            x1+(x2-x1)*t,
            y1+(y2-y1)*t
        )) {
            return true;
        }
    }

    return false;
}

function seesTarget(
    sourceX,sourceY,angle,range,halfAngle,targetX,targetY
) {
    const dx = targetX-sourceX;
    const dy = targetY-sourceY;
    const distance = Math.hypot(dx,dy);

    if (distance>range || distance===0) return false;

    let diff = Math.atan2(dy,dx)-angle;

    while (diff>Math.PI) diff-=Math.PI*2;
    while (diff<-Math.PI) diff+=Math.PI*2;

    if (Math.abs(diff)>halfAngle) return false;

    return !lineBlocked(
        sourceX,sourceY,targetX,targetY
    );
}

function seesPlayer(g) {
    const gx = g.x+12;
    const gy = g.y+14;

    const px = player.x+11;
    const py = player.y+13;

    const range = player.crouching
        ? 95
        : (player.running ? 220 : 180);

    const halfAngle = player.crouching
        ? Math.PI/7
        : Math.PI/5;

    const facing = g.direction===1 ? 0 : Math.PI;

    return seesTarget(
        gx,gy,facing,range,halfAngle,px,py
    );
}

function cameraSeesPlayer(cam) {
    return seesTarget(
        cam.x,
        cam.y,
        cam.angle,
        cam.range,
        0.35,
        player.x+11,
        player.y+13
    );
}

function updateLasers(dt) {
    lasers.forEach(laser => {
        laser.phase += dt;
        const cycle=(laser.phase+laser.offset)%laser.period;
        laser.active = cycle < laser.period*0.62;
    });
}

function playerTouchesLaser(laser) {
    if(!laser.active) return false;
    const px=player.x+player.width/2, py=player.y+player.height/2;
    const dx=laser.x2-laser.x1, dy=laser.y2-laser.y1;
    const length2=dx*dx+dy*dy;
    const t=Math.max(0,Math.min(1,((px-laser.x1)*dx+(py-laser.y1)*dy)/length2));
    const nearestX=laser.x1+t*dx, nearestY=laser.y1+t*dy;
    return Math.hypot(px-nearestX,py-nearestY)<10;
}

function checkKeycard() {
    if(!hasKeycard && keycard && collide(player,keycard)) {
        hasKeycard=true;
        score+=50;
        message.textContent="KEYCARD ACQUIRED! The exit is now unlocked.";
        playTone(820,0.12);
        updateHUD();
    }
}

// MOVEMENT

function movePlayer(dt) {
    let dx=0;
    let dy=0;

    if (keys.arrowup || keys.w) dy--;
    if (keys.arrowdown || keys.s) dy++;
    if (keys.arrowleft || keys.a) dx--;
    if (keys.arrowright || keys.d) dx++;

    if (dx && dy) {
        dx/=Math.sqrt(2);
        dy/=Math.sqrt(2);
    }

    player.crouching = !!(keys.c || keys.control);
    player.running = !!(keys.shift && !player.crouching);

    const speed = player.crouching
        ? 85
        : (player.running ? 265 : player.speed);

    if (dx || dy) {
        player.animation+=dt;

        if (Math.abs(dx)>Math.abs(dy)) {
            player.direction=dx>0 ? "right" : "left";
        } else {
            player.direction=dy>0 ? "down" : "up";
        }
    }

    const oldX=player.x;

    player.x+=dx*speed*dt;
    player.x=Math.max(5,Math.min(W-28,player.x));

    if (blocked(player)) player.x=oldX;

    const oldY=player.y;

    player.y+=dy*speed*dt;
    player.y=Math.max(5,Math.min(H-32,player.y));

    if (blocked(player)) player.y=oldY;
}

function moveGuards(dt) {
    guards.forEach(g => {
        g.animation+=dt;

        if (g.pause>0) {
            g.pause=Math.max(0,g.pause-dt);
            return;
        }

        const target=g.route[g.waypoint];

        const dx=target.x-g.x;
        const dy=target.y-g.y;
        const distance=Math.hypot(dx,dy);

        if (distance<2) {
            g.x=target.x;
            g.y=target.y;

            g.pause=target.pause || 0.6;

            g.waypoint=
                (g.waypoint+1)%g.route.length;

            return;
        }

        const step=Math.min(distance,g.speed*dt);

        g.x+=(dx/distance)*step;
        g.y+=(dy/distance)*step;

        if (Math.abs(dx)>Math.abs(dy)) {
            g.direction=dx>=0 ? 1 : -1;
        }
    });
}

function moveCameras(dt) {
    cameras.forEach(cam => {
        cam.phase+=dt*cam.speed;

        cam.angle=cam.baseAngle+
            Math.sin(cam.phase)*cam.sweep;
    });
}

// HUD AND GAME FLOW

function updateHUD() {
    levelText.textContent=level;
    scoreText.textContent=score;
    timerText.textContent=time;
    if(statusText && running && detectionMeter>65) statusText.textContent="HIGH ALERT";
}

function startTimer() {
    clearInterval(timerInterval);

    timerInterval=setInterval(() => {
        if (!running || paused) return;

        time--;
        timerText.textContent=time;

        if (time<=0) {
            finishGame(false,"MISSION TIME EXPIRED!");
        }
    },1000);
}

function stopGame() {
    running=false;
    paused=false;

    clearInterval(timerInterval);

    if (animationId!==null) {
        cancelAnimationFrame(animationId);
        animationId=null;
    }

    Object.keys(keys).forEach(k => keys[k]=false);
}

function showOverlay(title,text,buttonText) {
    overlayTitle.textContent=title;
    overlayText.textContent=text;
    overlayBtn.textContent=buttonText;

    overlay.classList.remove("hidden");
}

function finishGame(won,reason) {
    if (!running) return;

    stopGame();

    gameOver=!won;
    gameWon=won;

    pauseBtn.disabled=true;
    startBtn.disabled=true;

    if (won) {
        score+=time*5;

        message.textContent=
            "All five levels completed successfully!";

        statusText.textContent="COMPLETED";
        missionStatus.textContent="WON";

        const rank = score>=900 ? "S" : score>=700 ? "A" : score>=500 ? "B" : "C";
        showOverlay(
            "MISSION COMPLETE",
            "FINAL SCORE: "+score+" | RANK: "+rank+" | DETECTIONS: "+totalDetections+". You completed all five levels.",
            "PLAY AGAIN"
        );

        playTone(660,0.18);

        setTimeout(() => {
            playTone(880,0.22);
        },120);

    } else {
        message.textContent=reason;

        statusText.textContent="DETECTED";
        missionStatus.textContent="FAILED";

        showOverlay(
            "MISSION FAILED",
            reason+" Score: "+score+" | Detection events: "+totalDetections+". Study the repeating patrol pattern and try again.",
            "TRY AGAIN"
        );

        playTone(150,0.35,"sawtooth");
    }

    updateHUD();
}

function nextLevel() {
    score+=100;

    if (level<LEVELS.length) {
        level++;

        setupLevel();

        message.textContent=
            "LEVEL "+(level-1)+
            " COMPLETE! LEVEL "+level+" STARTED.";

        statusText.textContent="ACTIVE";
        missionStatus.textContent="PLAYING";

        playTone(520,0.12);

    } else {
        finishGame(true,"");
    }
}

function checkExit() {
    if (collide(player,exit)) {
        if(hasKeycard) nextLevel();
        else message.textContent="EXIT LOCKED: collect the cyan keycard first.";
    }
}

// MAIN GAME LOOP

function update(now) {
    if (!running || paused) return;

    const dt=Math.min((now-lastTime)/1000,0.04);

    lastTime=now;

    movePlayer(dt);
    moveGuards(dt);
    moveCameras(dt);
    guards.forEach(g => g.alert=Math.max(0,g.alert-dt));
    updateLasers(dt);
    checkKeycard();

    if (guards.some(g => collide(player,g))) {
        totalDetections++;
        finishGame(false,"You were caught by a guard!");
        return;
    }

    const spottedByGuard=guards.find(g => seesPlayer(g));
    const spottedByCamera=cameras.some(cam => cameraSeesPlayer(cam));
    const laserHit=lasers.some(playerTouchesLaser);

    if(spottedByGuard || spottedByCamera || laserHit) {
        detectionMeter=Math.min(100,detectionMeter+dt*(laserHit?95:spottedByCamera?48:38));
        if(spottedByGuard) spottedByGuard.alert=1;
        if(detectionMeter>=100) {
            totalDetections++;
            finishGame(false,laserHit ? "You crossed an active laser barrier!" : spottedByCamera ? "A security camera fully identified you!" : "A guard fully identified you!");
            return;
        }
    } else {
        detectionMeter=Math.max(0,detectionMeter-dt*22);
    }

    statusText.textContent = detectionMeter>65 ? "ALERT" : detectionMeter>30 ? "SUSPICIOUS" : "ACTIVE";

    drawGame();
    checkExit();

    if (running && !paused) {
        animationId=requestAnimationFrame(update);
    }
}

// START, PAUSE AND RESET

function startGame() {
    if (running || paused) return;

    running=true;
    paused=false;

    statusText.textContent="ACTIVE";
    missionStatus.textContent="PLAYING";

    message.textContent=
        "Read the repeating guard routes. Wait for a patrol gap, use cover, and choose your moment to move.";

    overlay.classList.add("hidden");

    startBtn.disabled=true;
    pauseBtn.disabled=false;
    pauseBtn.textContent="PAUSE";

    lastTime=performance.now();

    startTimer();

    animationId=requestAnimationFrame(update);

    playTone(520,0.08);
}

function pauseGame() {
    if (!running) return;

    paused=!paused;

    if (paused) {
        if (animationId!==null) {
            cancelAnimationFrame(animationId);
        }

        animationId=null;

        Object.keys(keys).forEach(k => keys[k]=false);

        pauseBtn.textContent="RESUME";
        statusText.textContent="PAUSED";
        missionStatus.textContent="PAUSED";

        showOverlay(
            "MISSION PAUSED",
            "Your timer is paused. Press RESUME when ready.",
            "RESUME"
        );

    } else {
        overlay.classList.add("hidden");

        pauseBtn.textContent="PAUSE";
        statusText.textContent="ACTIVE";
        missionStatus.textContent="PLAYING";

        lastTime=performance.now();

        animationId=requestAnimationFrame(update);
    }
}

function resetGame() {
    stopGame();

    level=1;
    score=0;
    time=LEVELS[0].time;

    gameOver=false;
    gameWon=false;
    totalDetections=0;

    setupLevel();

    statusText.textContent="READY";
    missionStatus.textContent="READY";

    message.textContent=
        "Press START GAME when you are ready.";

    showOverlay(
        "GUARD PATTERN",
        "CORE MECHANIC: study each repeating guard route and pause point. Use cover, avoid timed laser barriers, collect the cyan keycard, then reach the unlocked exit. The mini-map tracks guards, keycard and exit.",
        "START MISSION"
    );

    startBtn.disabled=false;
    pauseBtn.disabled=true;
    pauseBtn.textContent="PAUSE";
}

function resetIfFinished() {
    if (gameOver || gameWon) {
        resetGame();
    }
}

function toggleSound() {
    soundOn=!soundOn;

    soundBtn.textContent=soundOn
        ? "SOUND: ON"
        : "SOUND: OFF";

    if (soundOn) playTone(600,0.08);
}

// KEYBOARD CONTROLS

document.addEventListener("keydown",event => {
    const key=event.key.toLowerCase();

    if (key.startsWith("arrow") || key===" ") {
        event.preventDefault();
    }

    if (key==="p" && !event.repeat) {
        pauseGame();
        return;
    }

    if (key===" " && !event.repeat) {
        if (running) pauseGame();
        return;
    }

    keys[key]=true;
});

document.addEventListener("keyup",event => {
    keys[event.key.toLowerCase()]=false;
});

window.addEventListener("blur",() => {
    Object.keys(keys).forEach(k => keys[k]=false);
});

// BUTTON EVENTS - FIXED

startBtn.addEventListener("click",() => {
    console.log("START BUTTON CLICKED");

    resetIfFinished();
    startGame();
});

pauseBtn.addEventListener("click",pauseGame);

soundBtn.addEventListener("click",toggleSound);

restartBtn.addEventListener("click",resetGame);

overlayBtn.addEventListener("click",() => {
    if (paused && running) {
        pauseGame();
        return;
    }

    if (gameOver || gameWon) {
        resetGame();
    }

    startGame();
});

// INITIALIZE GAME WITHOUT STARTING IT

resetGame();
