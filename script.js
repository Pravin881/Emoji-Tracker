// =========================
// VARIABLES
// =========================

const video = document.getElementById("video");
const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");

canvas.width = window.innerWidth;
canvas.height = window.innerHeight;

const particles = [];

let smoothX = 0;
let smoothY = 0;

let lastX = 0;
let lastY = 0;

// =========================
// LOAD IMAGE
// =========================

const smile = new Image();

let imageLoaded = false;

smile.onload = () => {
    imageLoaded = true;
    console.log("Smile image loaded!");
};

smile.onerror = () => {
    console.error("Cannot load images/smile.png");
};

smile.src = "images/smile.png";

// =========================
// PARTICLES
// =========================

function createParticle(x, y) {

    particles.push({

        x: x,
        y: y,

        alpha: 1,

        size: 64,

        vx: (Math.random() - 0.5) * 1.5,
        vy: -0.8

    });

}

function updateParticles() {

    for (let i = particles.length - 1; i >= 0; i--) {

        const p = particles[i];

        p.x += p.vx;
        p.y += p.vy;

        p.alpha -= 0.015;

        p.size -= 0.2;

        if (p.size < 28)
            p.size = 28;

        if (p.alpha <= 0) {

            particles.splice(i, 1);

        }

    }

}

function drawParticles() {

    for (const p of particles) {

        ctx.globalAlpha = p.alpha;

        ctx.shadowColor = "#FFD700";
        ctx.shadowBlur = 25;

        if (imageLoaded) {

            ctx.drawImage(
                smile,
                p.x - p.size / 2,
                p.y - p.size / 2,
                p.size,
                p.size
            );

        }

    }

    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;

}

// =========================
// CAMERA
// =========================

async function startCamera() {

    const stream = await navigator.mediaDevices.getUserMedia({

        video: true

    });

    video.srcObject = stream;

    video.onloadedmetadata = () => {

        video.play();

        startHandTracking();

    };

}

// =========================
// MEDIAPIPE
// =========================

function startHandTracking() {

    const hands = new Hands({
        locateFile: (file) =>
            `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`
    });

    hands.setOptions({
        maxNumHands: 1,
        modelComplexity: 1,
        minDetectionConfidence: 0.7,
        minTrackingConfidence: 0.7
    });

    hands.onResults(onResults);

    const camera = new Camera(video, {
        onFrame: async () => {
            await hands.send({ image: video });
        },
        width: 1280,
        height: 720
    });

    camera.start();
}

// =========================
// DRAW
// =========================

function onResults(results) {

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (
        !results.multiHandLandmarks ||
        results.multiHandLandmarks.length === 0
    ) {
        return;
    }

    const tip = results.multiHandLandmarks[0][8];

    const x = tip.x * canvas.width;
    const y = tip.y * canvas.height;

    // Smooth movement
    smoothX += (x - smoothX) * 0.2;
    smoothY += (y - smoothY) * 0.2;

    // Create particles only after moving enough
    const distance = Math.hypot(
        smoothX - lastX,
        smoothY - lastY
    );

    if (distance > 20) {

        createParticle(smoothX, smoothY);

        lastX = smoothX;
        lastY = smoothY;
    }

    updateParticles();
    drawParticles();
}

// =========================
// RESIZE
// =========================

window.addEventListener("resize", () => {

    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

});

// =========================
// START
// =========================

startCamera();