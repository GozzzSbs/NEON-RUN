// ======================================================
// RETRAC SURFER 3D - SPACE GALAXY
// Three.js r128 requis avant ce fichier
// ======================================================

const canvas = document.getElementById("game");

if (!window.THREE) {
    alert("Three.js n'est pas chargé !");
    throw new Error("Three.js missing");
}

if (!canvas) throw new Error("Canvas #game introuvable");

// ======================================================
// SCÈNE
// ======================================================

const scene = new THREE.Scene();
let metroDecor = [];
let movingMetroDecor = [];
scene.background = new THREE.Color(0x55baff);
// ======================================================
// CIEL BLEU EN DÉGRADÉ
// ======================================================

const skyGeometry = new THREE.SphereGeometry(350, 32, 32);

const skyMaterial = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
        horizon: { value: new THREE.Color(0.65, 0.85, 1.0) },
        zenith: { value: new THREE.Color(0.05, 0.35, 0.85) }
    },
    vertexShader: `
        varying vec3 vWorldPosition;

        void main() {
            vec4 worldPosition = modelMatrix * vec4(position, 1.0);
            vWorldPosition = worldPosition.xyz;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
    `,
    fragmentShader: `
        uniform vec3 horizon;
        uniform vec3 zenith;
        varying vec3 vWorldPosition;

        void main() {
            float height = normalize(vWorldPosition).y;



            float gradient = smoothstep(-0.05, 0.8, height);

            gl_FragColor = vec4(
                mix(horizon, zenith, gradient),
                1.0
            );
        }
    `
});

const skyDome = new THREE.Mesh(skyGeometry, skyMaterial);
skyDome.renderOrder = -1;
scene.add(skyDome);
scene.fog = new THREE.Fog(0x55baff, 70, 230);
const camera = new THREE.PerspectiveCamera(
    65,
    (canvas.clientWidth / canvas.clientHeight) || 1,
    0.1,
    400
);

camera.position.set(0, 5, 9);
camera.lookAt(0, 1.5, -20);

const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true
});

renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
renderer.setSize(
    canvas.clientWidth || window.innerWidth,
    canvas.clientHeight || window.innerHeight
);

renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;

// ======================================================
// LUMIÈRES
// ======================================================

const hemiLight = new THREE.HemisphereLight(0xffffff, 0x7189a0, 1.8);
scene.add(hemiLight);

const mainLight = new THREE.DirectionalLight(0xffffff, 2);
mainLight.position.set(-10, 25, 10);
mainLight.castShadow = true;
mainLight.shadow.mapSize.set(1024, 1024);
scene.add(mainLight);
// ======================================================
// SOLEIL
// ======================================================

const sun = new THREE.Mesh(
    new THREE.SphereGeometry(8, 32, 32),
    new THREE.MeshBasicMaterial({
        color: 0xffee88
    })
);

sun.position.set(-35, 45, -100);
scene.add(sun);

// Halo du soleil
const sunGlow = new THREE.PointLight(0xffe6a3, 1.5, 180);
sunGlow.position.copy(sun.position);
scene.add(sunGlow);
const purpleLight = new THREE.PointLight(0x7c25ff, 2, 55);
purpleLight.position.set(0, 8, -25);
scene.add(purpleLight);
// ======================================================
// NUAGES
// ======================================================

const movingClouds = [];

function createCloud(x, y, z) {
    const cloud = new THREE.Group();

    const cloudMaterial = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 1
    });

    const parts = [
        [-2.0, 0, 0, 3.5],
        [-0.8, 0.7, 0, 4.2],
        [0.8, 0.6, 0, 4.5],
        [2.1, 0, 0, 3.4],
        [0, -0.3, 0.7, 3.2],
        [-1.2, -0.4, 0.8, 2.8],
        [1.2, -0.3, 0.8, 2.8]
    ];

    parts.forEach(part => {
        const puff = new THREE.Mesh(
            new THREE.SphereGeometry(part[3] / 2, 20, 20),
            cloudMaterial
        );

        puff.position.set(part[0], part[1], part[2]);
        cloud.add(puff);
    });

    cloud.position.set(x, y, z);
    scene.add(cloud);

    movingClouds.push(cloud);
}
// Création des nuages
for (let i = 0; i < 12; i++) {
    createCloud(
        (Math.random() - 0.5) * 100,
        25 + Math.random() * 25,
        -i * 25
    );
}
// ======================================================
// OISEAUX QUI VOLENT
// ======================================================

const movingBirds = [];

function createBird(x, y, z) {
    const bird = new THREE.Group();

    const birdMaterial = new THREE.MeshBasicMaterial({
        color: 0x252525
    });

    // Aile gauche
    const leftWing = new THREE.Mesh(
        new THREE.BoxGeometry(0.9, 0.08, 0.25),
        birdMaterial
    );

    leftWing.position.x = -0.4;
    leftWing.rotation.z = -0.25;
    bird.add(leftWing);

    // Aile droite
    const rightWing = new THREE.Mesh(
        new THREE.BoxGeometry(0.9, 0.08, 0.25),
        birdMaterial
    );

    rightWing.position.x = 0.4;
    rightWing.rotation.z = 0.25;
    bird.add(rightWing);

    bird.position.set(x, y, z);
    scene.add(bird);

    movingBirds.push(bird);
}

// Création des oiseaux
for (let i = 0; i < 8; i++) {
    createBird(
        (Math.random() - 0.5) * 35,
        17 + Math.random() * 12,
        -i * 30
    );
}
// ======================================================
// VARIABLES
// ======================================================
// ======================================================
// SÉCURITÉ SUPABASE
// ======================================================

let isDeveloper = false;

const SUPABASE_URL = "https://xumhnzfrvyjiiwftarje.supabase.co";

const SUPABASE_KEY = "sb_publishable_oJUFcIernBcgfNZqw9vBbA_TeNIJwHc";

const supabaseClient = window.supabase?.createClient
    ? window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY)
    : null;

if (!supabaseClient) {
    console.warn("Supabase non chargé : espace développeur indisponible.");
}
let running = false;
let paused = false;
let gameEnded = false;
let animationStarted = false;
const originalPlayerMaterials = new Map();
let equippedSkin = localStorage.getItem("neonEquippedSkin") || "jake";
let equippedCape = localStorage.getItem("neonEquippedCape") || "";
let equippedAccessory = localStorage.getItem("neonEquippedAccessory") || "";
let shopAccessoryObject = null;
let shopAccessoryLoadToken = 0;
let shopCapeObject = null;
let score = 0;
let distanceRun = 0; // mètres parcourus pendant la partie
let coins = Number(localStorage.getItem("neonCoins") || 0);
// TIMER NO COIN
let noCoinStartTime = 0;
let noCoinTimerInterval = null;
let noCoinElapsed = 0;
let best = 0;
let selectedLeaderboardMode = "classic";
// Diamants gagnés pendant cette partie
let diamondMilestones = 0;

let lane = 1;
let targetX = 0;

let jumping = false;
let ridingTrain = null;
let rampClimbingTrain = null;
let sliding = false;
let jumpVelocity = 0;
let graceToit = 0; // images pendant lesquelles on peut encore sauter après avoir quitté un toit
let sautEnAttente = false; // saut demandé pendant une descente rapide
let slideTimer = 0;

let speed = 0.65;
let baseSpeed = 0.65;
let speedMultiplier = 1.0;
let maxSpeedMultiplier = 2;

const SPEED_INCREASE = 0.00008;
const animationClock = new THREE.Clock();
// ======================================================
// RÉINITIALISATION DU MOT DE PASSE
// ======================================================

supabaseClient?.auth.onAuthStateChange((event, session) => {
    if (event === "PASSWORD_RECOVERY") {
        afficherFormulaireNouveauMotDePasse();
    }
});

function afficherFormulaireNouveauMotDePasse() {
    const formulaire = document.createElement("div");

    formulaire.style.cssText = `
        position:fixed;
        inset:0;
        z-index:99999;
        background:#101020;
        display:flex;
        flex-direction:column;
        justify-content:center;
        align-items:center;
        gap:15px;
        color:white;
        font-family:Arial;
    `;

    formulaire.innerHTML = `
        <h2>NOUVEAU MOT DE PASSE</h2>
        <input id="nouveauMotDePasse" type="password"
            placeholder="Nouveau mot de passe">
        <button id="validerNouveauMotDePasse">
            VALIDER
        </button>
        <p id="erreurNouveauMotDePasse"></p>
    `;

    document.body.appendChild(formulaire);

    document.getElementById("validerNouveauMotDePasse")
        .onclick = async () => {
            const password =
                document.getElementById("nouveauMotDePasse").value;

            const erreur =
                document.getElementById("erreurNouveauMotDePasse");

            if (password.length < 10) {
                erreur.textContent =
                    "10 caractères minimum.";
                return;
            }

            const { error } =
                await supabaseClient.auth.updateUser({ password });

            if (error) {
                erreur.textContent = error.message;
                return;
            }

            erreur.textContent =
                "Mot de passe modifié ! Tu peux maintenant te connecter.";
        };
}
// ======================================================
// RÉGLAGES DU FEELING (saut, trains, caméra, boucle de jeu)
// ======================================================
const TRAIN_STRETCH = 1.7;                       // les trains sont 1,7x plus hauts
const TRAIN_LARGEUR = 1.05;                      // et un peu plus larges
const DECOR_HAUTEUR = 1.4;                       // décor plus haut : on se sent tout petit
const TRAIN_ROOF_Y = 3.78 * TRAIN_STRETCH;       // hauteur du toit (personnage : 3)
const CAMERA_BONUS_TRAIN = 2.2;                  // hauteur de caméra en plus sur les toits
const JUMP_VELOCITY = 0.1875;                    // saut plus long : ~1,07 s, hauteur ~3
const JUMP_GRAVITY = 0.00586;
const BARRIER_DEPTH = 2.4; // épaisseur des barrières à sauter
const BARRIER_BOUNCE = JUMP_VELOCITY * 1.2; // rebond sur une barrière : un peu plus haut qu'un saut
const LOGIC_STEP = 1000 / 60;                    // la logique tourne à 60 Hz, quel que soit l'écran
const SPAWN_HORIZON = 380;                       // on génère la suite quand la fin du motif passe cette distance
let lastLoopTime = 0;
let stepAccumulator = 0;
let difficulty = "extreme"; // seul niveau de difficulté
window.difficulty = "extreme";
best = Number(localStorage.getItem("neonBest_" + difficulty) || 0);
let selectedMode = "nocoin";

let frame = 0;
let spawnTimer = 0;

const lanePositions = [-3, 0, 3];

let obstacles = [];
let coinObjects = [];

let movingSleepers = [];
let movingStars = [];
let movingAliens = [];
let movingTrains = [];

let player;
let playerParts;

let lavaGroup;
let lavaPlatforms = [];
let lavaPlatformTimer = 0;
let lavaLastLane = 1;

const LAVA_PLATFORM_TOP = 5.5;

const normalTrackMeshes = [];

const DIFFICULTY_SETTINGS = {
    facile:    { base: 0.36, start: 0.9,  max: 1.4 },
    normal:    { base: 0.40, start: 0.95, max: 1.6 },
    difficile: { base: 0.44, start: 1.0,  max: 1.8 },
    extreme:   { base: 0.48, start: 1.05, max: 2.0 }
};

function applyDifficultySettings(reset = true) {
    const settings =
        DIFFICULTY_SETTINGS[difficulty] || DIFFICULTY_SETTINGS.normal;

    best = Number(localStorage.getItem("neonBest_" + difficulty) || 0);

    baseSpeed = settings.base;
    maxSpeedMultiplier = settings.max;

    if (reset) speedMultiplier = window.neonBlitz ? settings.max : settings.start;

    speed = baseSpeed * speedMultiplier;
}
function calculateTrophies(score, difficulty) {
    const multipliers = {
        facile: 0.5,
        normal: 0.75,
        difficile: 1,
        extreme: 1.5
    };

    const multiplier = multipliers[difficulty] || 0.75;

    return Math.floor(Math.sqrt(Math.max(0, score) / 100) * multiplier);
}
function updateTrophyCounter() {
    const counter = document.getElementById("trophyCount");

    if (counter) {
        counter.textContent = playerTrophies;
    }
}
function openTrophyRoad() {
    const road = document.getElementById("trophyRoad");
    const count = document.getElementById("roadTrophyCount");

    if (road && count) {
        count.textContent = playerTrophies;
        updateTrophyRoad();
        road.style.display = "flex";
    }
}
function updateTrophyRoad() {
    const container = document.getElementById("trophyMilestones");

    if (!container) return;
const progressText = document.getElementById("trophyProgressText");
const progressBar = document.getElementById("trophyProgressBar");

if (progressText) {
    progressText.textContent = Math.min(playerTrophies, 500) + " / 500";
}

if (progressBar) {
    progressBar.style.width =
        Math.min(playerTrophies / 500 * 100, 100) + "%";
}
    container.innerHTML = "";

    trophyRewards.forEach((item, index) => {
        const unlocked = playerTrophies >= item.trophies;
        const claimed = claimedTrophyRewards.includes(index);

        const card = document.createElement("div");
        card.className = "trophy-milestone";

        card.innerHTML = `
    <span>🏆 ${item.trophies} trophées</span>
    <span>🎁 ${item.reward}</span>

    <strong>
        ${claimed ? "✅ RÉCUPÉRÉ" : unlocked ? "🔓 DÉBLOQUÉ" : "🔒 VERROUILLÉ"}
    </strong>

    ${unlocked && !claimed
        ? `<button onclick="claimTrophyReward(${index})">🎁 RÉCUPÉRER</button>`
        : ""}
`;
        container.appendChild(card);
    });
}
function claimTrophyReward(index) {
    const item = trophyRewards[index];

    if (!item) return;

    if (claimedTrophyRewards.includes(index)) return;

    if (playerTrophies < item.trophies) return;

    if (item.coins) {
        coins += item.coins;
        localStorage.setItem("neonCoins", coins);
    }

    if (item.diamonds) {
        shopDiamonds += item.diamonds;
        window.neonDiamants.gagner("trophee", index, item.diamonds);
        localStorage.setItem("neonDiamonds", shopDiamonds);
    }

    claimedTrophyRewards.push(index);

    localStorage.setItem(
        "neonClaimedTrophyRewards",
        JSON.stringify(claimedTrophyRewards)
    );

    updateTrophyRoad();

    alert("🎉 Récompense récupérée : " + item.reward);
}
// ======================================================
// MATÉRIAUX
// ======================================================

const _matCache = new Map();
const _geoCache = new Map();

// matériaux partagés : un seul par couleur => beaucoup moins de mémoire et pas de recompilation
function mat(color, emissive = 0x000000, intensity = 0) {
    const key = color + "|" + emissive + "|" + intensity;
    let m = _matCache.get(key);

    if (!m) {
        m = new THREE.MeshStandardMaterial({
            color,
            roughness: 0.65,
            metalness: 0.25,
            emissive,
            emissiveIntensity: intensity
        });
        m.userData.shared = true;
        _matCache.set(key, m);
    }

    return m;
}

// géométries partagées
function sharedBox(w, h, d) {
    const key = "b" + w + "," + h + "," + d;
    let g = _geoCache.get(key);
    if (!g) { g = new THREE.BoxGeometry(w, h, d); g.userData.shared = true; _geoCache.set(key, g); }
    return g;
}

function sharedCyl(rt, rb, h, seg) {
    const key = "c" + rt + "," + rb + "," + h + "," + seg;
    let g = _geoCache.get(key);
    if (!g) { g = new THREE.CylinderGeometry(rt, rb, h, seg); g.userData.shared = true; _geoCache.set(key, g); }
    return g;
}

function box(w, h, d, color, x, y, z, parent = scene) {
    const mesh = new THREE.Mesh(
        sharedBox(w, h, d),
        typeof color === "number" ? mat(color) : color
    );

    mesh.position.set(x, y, z);
    // seuls les gros volumes projettent des ombres
    mesh.castShadow = (w * h * d) > 3;
    mesh.receiveShadow = (w * h * d) > 3;
    parent.add(mesh);

    return mesh;
}

// halo lumineux bon marché (remplace les lumières ponctuelles qui provoquaient les gels)
let _glowTexture = null;
const _glowMats = new Map();

function makeGlowSprite(color, size) {
    if (!_glowTexture) {
        const c = document.createElement("canvas");
        c.width = c.height = 64;
        const g2 = c.getContext("2d");
        const gr = g2.createRadialGradient(32, 32, 0, 32, 32, 32);
        gr.addColorStop(0, "rgba(255,255,255,1)");
        gr.addColorStop(0.35, "rgba(255,255,255,0.35)");
        gr.addColorStop(1, "rgba(255,255,255,0)");
        g2.fillStyle = gr;
        g2.fillRect(0, 0, 64, 64);
        _glowTexture = new THREE.CanvasTexture(c);
    }

    let m = _glowMats.get(color);
    if (!m) {
        m = new THREE.SpriteMaterial({
            map: _glowTexture, color, transparent: true,
            blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.9
        });
        m.userData.shared = true;
        _glowMats.set(color, m);
    }

    const s = new THREE.Sprite(m);
    s.scale.set(size, size, 1);
    return s;
}

// ======================================================
// MAP STREET - RETRAC SURFER
// ======================================================

// ======================================================
// SOL URBAIN
// ======================================================

// SOL EN GRAVIER
const gravelCanvas = document.createElement("canvas");
gravelCanvas.width = 512;
gravelCanvas.height = 512;

const gravelCtx = gravelCanvas.getContext("2d");

// Fond gris-brun
gravelCtx.fillStyle = "#514943";
gravelCtx.fillRect(0, 0, 512, 512);

// Petits cailloux
for (let i = 0; i < 3500; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const size = 1 + Math.random() * 3;

    const shades = ["#77716a", "#393633", "#625b54", "#8b8177", "#45413d"];

    gravelCtx.fillStyle = shades[
        Math.floor(Math.random() * shades.length)
    ];

    gravelCtx.beginPath();
    gravelCtx.ellipse(x, y, size, size * 0.6, Math.random(), 0, Math.PI * 2);
    gravelCtx.fill();
}

const gravelTexture = new THREE.CanvasTexture(gravelCanvas);
gravelTexture.wrapS = THREE.RepeatWrapping;
gravelTexture.wrapT = THREE.RepeatWrapping;
gravelTexture.repeat.set(12, 18);

const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(300, 350),
    new THREE.MeshStandardMaterial({
        map: gravelTexture,
        roughness: 1
    })
);

floor.rotation.x = -Math.PI / 2;
floor.position.set(0, -0.48, -100);
scene.add(floor);
console.log("TEXTURE GRAVIER :", gravelTexture);
console.log("SOL :", floor);
// Route centrale
const road = box(
    12, 0.3, 220,
    mat(0x202830),
    0, -0.25, -80
);

normalTrackMeshes.push(road);

// ======================================================
// BORDURES ORANGE
// ======================================================

for (const x of [-5.8, 5.8]) {
    const edge = box(
        0.12, 0.12, 220,
        mat(0xff8c00, 0xff6500, 1.5),
        x, -0.05, -80
    );

    normalTrackMeshes.push(edge);
}

// ======================================================
// RAILS
// ======================================================

function createTrack() {
    const ballastMaterial = mat(0x303238);

    const sleeperMaterial = mat(0x555b60);

    const railMaterial = new THREE.MeshStandardMaterial({
        color: 0xb8c3ce,
        metalness: 0.85,
        roughness: 0.28
    });

    for (let i = 0; i < 3; i++) {
        const x = lanePositions[i];

        // BALLAST SOUS LES RAILS
        const ballast = box(
            2.6, 0.14, 220,
            ballastMaterial,
            x, -0.06, -80
        );

        normalTrackMeshes.push(ballast);

        // DEUX RAILS MÉTALLIQUES
        for (const side of [-0.82, 0.82]) {
            const rail = box(
                0.16, 0.16, 220,
                railMaterial,
                x + side, 0.15, -80
            );

            normalTrackMeshes.push(rail);
        }

        // TRAVERSES RAPPROCHÉES (110 traverses fusionnées en UN seul objet, qui défile en boucle)
        const sleeperGroup = new THREE.Group();
        scene.add(sleeperGroup);

        for (let j = 0; j < 110; j++) {
            box(
                2.45, 0.14, 0.42,
                sleeperMaterial,
                x, 0.04, 15 - j * 2,
                sleeperGroup
            );
        }

        mergeStaticMeshes(sleeperGroup);

        movingSleepers.push(sleeperGroup);
        normalTrackMeshes.push(sleeperGroup);
    }
}

createTrack();
// =====================================
// DÉCOR DU MODE MÉTRO
// =====================================

function createMetroDecor() {
    const wallMaterial = mat(0x18202e);
    const neonMaterial = mat(0x00eaff, 0x00eaff, 2);

    // Murs latéraux
    for (const x of [-8, 8]) {
        const wall = box(
            1, 10, 220,
            wallMaterial,
            x, 4.5, -80
        );
        metroDecor.push(wall);

        const neon = box(
            0.12, 0.15, 220,
            neonMaterial,
            x + (x < 0 ? 0.6 : -0.6), 6, -80
        );
        metroDecor.push(neon);
    }

    // Plafond
    const ceiling = box(
        18, 0.5, 220,
        mat(0x101522),
        0, 10, -80
    );
    metroDecor.push(ceiling);
// =====================================
// PORTIQUES MÉTALLIQUES DU TUNNEL
// =====================================

const tunnelMetal = new THREE.MeshStandardMaterial({
    color: 0x354352,
    metalness: 0.8,
    roughness: 0.35
});

const tunnelNeon = new THREE.MeshBasicMaterial({
    color: 0x00eaff
});

for (let i = 0; i < 8; i++) {
    const arch = new THREE.Group();

    // PILIERS LATÉRAUX
    for (const side of [-1, 1]) {
        box(
            0.35, 9, 0.4,
            tunnelMetal,
            side * 7.2, 4.5, 0,
            arch
        );

        // LIGNES LUMINEUSES
        box(
            0.08, 8, 0.08,
            tunnelNeon,
            side * 6.95, 4.5, 0.25,
            arch
        );
    }

    // BARRE MÉTALLIQUE SUPÉRIEURE
    box(
        14.5, 0.4, 0.4,
        tunnelMetal,
        0, 8.9, 0,
        arch
    );

    // ÉCLAIRAGE CENTRAL
    box(
        4.5, 0.12, 0.5,
        tunnelNeon,
        0, 8.6, 0,
        arch
    );

    arch.position.z = -15 - i * 25;

    scene.add(arch);
    metroDecor.push(arch);
    movingMetroDecor.push(arch);
}
    // Panneaux lumineux de station
    const signMaterial = mat(0x063344, 0x00eaff, 1.5);

    for (const z of [-25, -75, -125]) {
        const sign = box(
            3.5, 1.2, 0.2,
            signMaterial,
            -7.35, 7.5, z
        );
        metroDecor.push(sign);

        // Texte du panneau
        const signCanvas = document.createElement("canvas");
        signCanvas.width = 512;
        signCanvas.height = 128;

        const ctx = signCanvas.getContext("2d");
        ctx.clearRect(0, 0, 512, 128);
        ctx.fillStyle = "#00eaff";
        ctx.font = "bold 48px Arial";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("METRO RETRAC SURFER", 256, 64, 490);

        const signTexture = new THREE.CanvasTexture(signCanvas);

        const signText = new THREE.Mesh(
            new THREE.PlaneGeometry(3.3, 0.8),
            new THREE.MeshBasicMaterial({
                map: signTexture,
                transparent: true,
                side: THREE.DoubleSide
            })
        );

        signText.position.set(-7.22, 7.5, z - 0.11);
        signText.rotation.y = Math.PI / 2;

        metroDecor.push(signText);
    }
}
// ======================================================
// TEXTURE MURS EN BRIQUES
// ======================================================

function createBrickTexture() {
    const canvasTexture = document.createElement("canvas");
    canvasTexture.width = 512;
    canvasTexture.height = 256;

    const ctx = canvasTexture.getContext("2d");

    ctx.fillStyle = "#512b25";
    ctx.fillRect(0, 0, 512, 256);

    const brickWidth = 64;
    const brickHeight = 32;

    for (let row = 0; row < 8; row++) {
        for (let col = 0; col < 9; col++) {

            const offset = row % 2 === 0 ? 0 : 32;

            const x = col * brickWidth - offset;
            const y = row * brickHeight;

            const shades = [
                "#71382d",
                "#824438",
                "#603027",
                "#914b3c",
                "#78372d"
            ];

            ctx.fillStyle =
                shades[Math.floor(Math.random() * shades.length)];

            ctx.fillRect(
                x + 2,
                y + 2,
                brickWidth - 4,
                brickHeight - 4
            );
        }
    }

    const texture = new THREE.CanvasTexture(canvasTexture);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;

    return texture;
}

const brickTexture = createBrickTexture();

const brickMaterial = new THREE.MeshStandardMaterial({
    map: brickTexture,
    roughness: 0.95
});

// ======================================================
// TEXTURE GRAFFITI
// ======================================================

function createGraffitiTexture(text) {
    const canvasTexture = document.createElement("canvas");
    canvasTexture.width = 1024;
    canvasTexture.height = 512;

    const ctx = canvasTexture.getContext("2d");

    ctx.clearRect(0, 0, 1024, 512);

    ctx.save();
    ctx.translate(512, 245);
    ctx.rotate(-0.10);
    ctx.transform(1, 0, -0.18, 1, 0, 0);

    // Ombre du tag
    ctx.font = "italic 900 145px Impact, Arial Black, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    ctx.lineWidth = 35;
    ctx.strokeStyle = "#171313";
    ctx.strokeText(text, 8, 12, 920);

    // Contour extérieur rose
    ctx.lineWidth = 22;
    ctx.strokeStyle = "#ff329d";
    ctx.strokeText(text, 0, 0, 920);

    // Contour intérieur noir
    ctx.lineWidth = 10;
    ctx.strokeStyle = "#171313";
    ctx.strokeText(text, 0, 0, 920);

    // Remplissage orange
    const gradient = ctx.createLinearGradient(0, -100, 0, 100);
    gradient.addColorStop(0, "#fff0a0");
    gradient.addColorStop(0.35, "#ffad24");
    gradient.addColorStop(1, "#ff5a00");

    ctx.fillStyle = gradient;
    ctx.fillText(text, 0, 0, 920);

    // Reflet blanc
    ctx.lineWidth = 5;
    ctx.strokeStyle = "#ffffff";
    ctx.strokeText(text, 0, 0, 920);

    ctx.restore();

    // Coulures de peinture
    ctx.fillStyle = "#ff329d";

    for (let i = 0; i < 7; i++) {
        const x = 180 + i * 105;

        ctx.beginPath();
        ctx.moveTo(x, 325);
        ctx.lineTo(x + 10, 325);
        ctx.lineTo(x + 5, 370 + Math.random() * 65);
        ctx.lineTo(x - 3, 355);
        ctx.fill();
    }

    // Projections de peinture
    for (let i = 0; i < 65; i++) {
        const x = Math.random() * 1024;
        const y = Math.random() * 512;

        ctx.fillStyle = i % 2 === 0 ? "#ff8c00" : "#ff329d";

        ctx.beginPath();
        ctx.arc(x, y, 2 + Math.random() * 6, 0, Math.PI * 2);
        ctx.fill();
    }

    // Trait de signature
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(230, 405);
    ctx.quadraticCurveTo(500, 470, 790, 390);
    ctx.stroke();

    return new THREE.CanvasTexture(canvasTexture);
}
// ======================================================
// MURS URBAINS
// ======================================================

const streetWalls = [];
const movingGraffiti = [];
function createStreetWalls() {
    for (const side of [-1, 1]) {
        for (let i = 0; i < 4; i++) {
            const section = new THREE.Group();

            // Portion de mur en briques
            const wall = new THREE.Mesh(
                new THREE.BoxGeometry(0.7, 10, 30),
                brickMaterial
            );

            wall.position.y = 4.5;
            wall.castShadow = true;
            wall.receiveShadow = true;
            section.add(wall);

            // Grand graffiti
            const graffitiMaterial = new THREE.MeshBasicMaterial({
                map: createGraffitiTexture(
                    ["RETRAC SURFER", "STREET", "RS 3D"][i % 3]
                ),
                transparent: true,
                side: THREE.DoubleSide
            });

            const graffiti = new THREE.Mesh(
                new THREE.PlaneGeometry(7, 3.5),
                graffitiMaterial
            );

            graffiti.position.set(-side * 0.37, 3.5, 0);
            graffiti.rotation.y = side === -1
                ? Math.PI / 2
                : -Math.PI / 2;

            section.add(graffiti);

            section.position.set(side * 8.5, 0, -5 - i * 60);

            scene.add(section);
            streetWalls.push(section);
        }
    }
}

createStreetWalls();

// ======================================================
// LAMPADAIRES STREET
// ======================================================
const movingStreetLamps = [];
function createStreetLamp(x, z) {
    const lamp = new THREE.Group();

    const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.12, 6, 8),
        mat(0x292929)
    );

    pole.position.y = 3;
    lamp.add(pole);

    const arm = new THREE.Mesh(
        new THREE.BoxGeometry(1.5, 0.12, 0.12),
        mat(0x333333)
    );

    arm.position.set(x > 0 ? -0.6 : 0.6, 5.8, 0);
    lamp.add(arm);

    const light = new THREE.Mesh(
        new THREE.BoxGeometry(0.65, 0.18, 0.35),
        mat(0xffa52b, 0xff8800, 2)
    );

    light.position.set(x > 0 ? -1.1 : 1.1, 5.7, 0);
    lamp.add(light);

    const glow = makeGlowSprite(0xffa52b, 7);
    glow.position.set(x > 0 ? -1 : 1, 5.5, 0);
    lamp.add(glow);

    lamp.position.set(x, 0, z);

    scene.add(lamp);
    movingStreetLamps.push(lamp);
}

// Création des lampadaires des deux côtés
for (let i = 0; i < 12; i++) {
    createStreetLamp(-7.5, -i * 20);
    createStreetLamp(7.5, -i * 20);
}

// ======================================================
// DÉCOR URBAIN SUPPLÉMENTAIRE
// ======================================================

const movingBuildings = [];
// ======================================
// DÉCOR DE LA MAP DÉSERT
// ======================================

const desertDecor = new THREE.Group();
desertDecor.visible = false;

const desertSand = new THREE.MeshStandardMaterial({
    color: 0xc9a66b,
    roughness: 1
});

const cactusMaterial = new THREE.MeshStandardMaterial({
    color: 0x287a3b,
    roughness: 1
});

// Création des cactus
for (let i = 0; i < 12; i++) {
    const cactus = new THREE.Group();

    const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.25, 0.3, 3, 8),
        cactusMaterial
    );

    trunk.position.y = 1.5;
    cactus.add(trunk);

    const arm = new THREE.Mesh(
        new THREE.CylinderGeometry(0.12, 0.12, 1.2, 8),
        cactusMaterial
    );

    arm.position.set(0.4, 1.5, 0);
    cactus.add(arm);

    cactus.position.set(
        i % 2 === 0 ? -9 : 9,
        0,
        -i * 25
    );

    desertDecor.add(cactus);
}
// DUNES STYLISÉES
const duneGeometry = new THREE.SphereGeometry(1, 24, 16);

for (let i = 0; i < 16; i++) {
    const dune = new THREE.Mesh(duneGeometry, desertSand);

    dune.scale.set(7, 1.8, 12);

    dune.position.set(
        i % 2 === 0 ? -14 : 14,
        -0.5,
        -i * 30
    );

    desertDecor.add(dune);
}
// MONTAGNES STYLISÉES
const mountainColors = [
    0xc76b45,
    0xa94f42,
    0xe08b52,
    0x8f4850
];

for (let i = 0; i < 12; i++) {
    const mountainMaterial = new THREE.MeshStandardMaterial({
        color: mountainColors[i % mountainColors.length],
        flatShading: true,
        roughness: 1
    });

    const mountain = new THREE.Mesh(
        new THREE.ConeGeometry(8, 13 + Math.random() * 8, 5),
        mountainMaterial
    );

    mountain.position.set(
        i % 2 === 0 ? -25 : 25,
        5,
        -i * 35 - 20
    );

    desertDecor.add(mountain);
}
// ROCHERS STYLISÉS
const rockColors = [0x9b5945, 0xc47a50, 0x75483f];

for (let i = 0; i < 20; i++) {
    const rock = new THREE.Mesh(
        new THREE.DodecahedronGeometry(1.5, 0),
        new THREE.MeshStandardMaterial({
            color: rockColors[i % rockColors.length],
            flatShading: true,
            roughness: 1
        })
    );

    rock.scale.set(
        0.8 + Math.random(),
        0.6 + Math.random(),
        0.8 + Math.random()
    );

    rock.position.set(
        i % 2 === 0 ? -7 - Math.random() * 5 : 7 + Math.random() * 5,
        0,
        -i * 18 - 10
    );

    desertDecor.add(rock);
}
// BUISSONS DU DÉSERT
const bushMaterial = new THREE.MeshStandardMaterial({
    color: 0x71843c,
    flatShading: true
});

for (let i = 0; i < 14; i++) {
    const bush = new THREE.Mesh(
        new THREE.DodecahedronGeometry(1, 1),
        bushMaterial
    );

    bush.scale.set(1.2, 0.7, 1);

    bush.position.set(
        i % 2 === 0 ? -6 : 6,
        0.3,
        -i * 22 - 15
    );

    desertDecor.add(bush);
}
scene.add(desertDecor);

// ======================================================
// MAP FALL GUYS
// ======================================================
const fallGuysDecor = new THREE.Group();
fallGuysDecor.visible = false;
(function () {
    const FG_COLORS = [0xff5fa2, 0x4dd0ff, 0xffd23f, 0x7cff6b, 0xb67cff, 0xff8a3d];
    const rnd = (a, b) => a + Math.random() * (b - a);
    const pick = a => a[Math.floor(Math.random() * a.length)];
    const mat = c => new THREE.MeshLambertMaterial({ color: c });
    const builders = {
        pillar() {
            const g = new THREE.Group(), h = rnd(4, 9);
            const p = new THREE.Mesh(new THREE.CylinderGeometry(.7, .7, h, 14), mat(pick(FG_COLORS)));
            p.position.y = h / 2; g.add(p);
            for (let y = 1; y < h; y += 1.6) {
                const r = new THREE.Mesh(new THREE.TorusGeometry(.72, .12, 8, 16), mat(0xffffff));
                r.rotation.x = Math.PI / 2; r.position.y = y; g.add(r);
            }
            const b = new THREE.Mesh(new THREE.SphereGeometry(1.1, 16, 12), mat(pick(FG_COLORS)));
            b.position.y = h + .6; g.add(b);
            return g;
        },
        mushroom() {
            const g = new THREE.Group();
            const s = new THREE.Mesh(new THREE.CylinderGeometry(.8, 1.1, 2, 14), mat(0xfff2c9));
            s.position.y = 1; g.add(s);
            const t = new THREE.Mesh(new THREE.SphereGeometry(2.2, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat(pick(FG_COLORS)));
            t.scale.y = .7; t.position.y = 2; g.add(t);
            for (let i = 0; i < 6; i++) {
                const d = new THREE.Mesh(new THREE.SphereGeometry(.3, 8, 6), mat(0xffffff));
                d.position.set(Math.cos(i * 1.05) * 1.3, 3.2 - (i % 2) * .4, Math.sin(i * 1.05) * 1.3); g.add(d);
            }
            return g;
        },
        block() {
            const g = new THREE.Group(), s = rnd(2.5, 4.5);
            const b = new THREE.Mesh(new THREE.BoxGeometry(s, s, s), mat(pick(FG_COLORS)));
            b.position.y = s / 2; g.add(b);
            const t = new THREE.Mesh(new THREE.BoxGeometry(s * .6, s * .6, s * .6), mat(pick(FG_COLORS)));
            t.position.y = s + s * .3; t.rotation.y = rnd(0, 1); g.add(t);
            return g;
        },
        balloon() {
            const g = new THREE.Group();
            const b = new THREE.Mesh(new THREE.SphereGeometry(1.6, 16, 12), mat(pick(FG_COLORS)));
            b.scale.y = 1.2; b.position.y = 3; g.add(b);
            const k = new THREE.Mesh(new THREE.ConeGeometry(.3, .5, 8), mat(0xffffff));
            k.rotation.x = Math.PI; k.position.y = 1.1; g.add(k);
            const s = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, 3, 4), mat(0xffffff));
            s.position.y = -.4; g.add(s);
            g.userData.bob = true;
            return g;
        },
        donut() {
            const g = new THREE.Group();
            g.add(new THREE.Mesh(new THREE.TorusGeometry(rnd(2, 3.2), .8, 12, 24), mat(pick(FG_COLORS))));
            g.userData.spin = true;
            return g;
        }
    };
    const kinds = ['pillar', 'mushroom', 'block', 'balloon', 'donut'];
    const N = 40;
    for (let i = 0; i < N; i++) {
        const kind = kinds[i % kinds.length];
        const o = builders[kind]();
        const side = Math.random() < .5 ? -1 : 1;
        const high = kind === 'balloon' || kind === 'donut';
        o.userData.baseY = high ? rnd(4, 10) : 0;
        o.userData.ph = rnd(0, 6);
        o.position.set(side * rnd(11, 30), o.userData.baseY, 20 - i * (450 / N));
        fallGuysDecor.add(o);
    }
    // Confettis
    const C = 300, pos = new Float32Array(C * 3), col = new Float32Array(C * 3), tmp = new THREE.Color();
    for (let i = 0; i < C; i++) {
        pos.set([rnd(-35, 35), rnd(0, 25), rnd(-430, 20)], i * 3);
        tmp.setHex(pick(FG_COLORS)); col.set([tmp.r, tmp.g, tmp.b], i * 3);
    }
    const cg = new THREE.BufferGeometry();
    cg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    cg.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const confetti = new THREE.Points(cg, new THREE.PointsMaterial({ size: .3, vertexColors: true }));
    confetti.frustumCulled = false;
    confetti.userData.confetti = true;
    fallGuysDecor.add(confetti);
})();
scene.add(fallGuysDecor);

function updateFallGuysDecor() {
    fallGuysDecor.children.forEach(o => {
        if (o.userData.confetti) {
            const p = o.geometry.attributes.position.array;
            for (let i = 0; i < p.length; i += 3) {
                p[i + 1] -= .04;
                p[i + 2] += speed;
                if (p[i + 1] < 0) p[i + 1] = 25;
                if (p[i + 2] > 20) p[i + 2] -= 450;
            }
            o.geometry.attributes.position.needsUpdate = true;
            return;
        }
        o.position.z += speed;
        if (o.userData.spin) { o.rotation.x += .01; o.rotation.y += .02; }
        if (o.userData.bob) o.position.y = o.userData.baseY + Math.sin(frame * .03 + o.userData.ph) * .8;
        if (o.position.z > 20) o.position.z -= 450;
    });
}

// ======================================================
// MAP SUBWAY (modèle subway-map.glb)
// ======================================================
const subwayDecor = new THREE.Group();
subwayDecor.visible = false;
scene.add(subwayDecor);

const SUBWAY_SCALE = 1.36;               // 3 voies du modèle -> 3 voies du jeu
const SUBWAY_STEP = 38.5 * SUBWAY_SCALE; // longueur d'un tronçon
const SUBWAY_COUNT = 9;

// matériau simple qui garde les vraies couleurs du modèle
function simpleMaterial(src) {
    if (src.map) src.map.encoding = THREE.LinearEncoding;
    return new THREE.MeshLambertMaterial({ map: src.map || null, side: THREE.DoubleSide });
}

// ======================================================
// TRAINS ET BARRIÈRES DU MODÈLE subway-map.glb
// Tant que le modèle n'est pas chargé, les anciens obstacles sont utilisés.
// ======================================================
const subwayObstacles = {};

function buildSubwayObstacles(gltf) {
    const materials = new Map();

    // copie un objet du modèle, l'oriente face à la voie et le met à la taille voulue
    function bake(name, width, height, depth, legs) {
        const source = gltf.scene.getObjectByName(name);
        let mesh = null;
        if (source) source.traverse(o => { if (o.isMesh && !mesh) mesh = o; });
        if (!mesh) { console.error("Objet introuvable dans subway-map.glb :", name); return null; }

        const geo = mesh.geometry.clone();
        geo.applyMatrix4(mesh.matrixWorld);
        geo.rotateY(Math.PI / 2);
        geo.computeBoundingBox();
        const box3 = geo.boundingBox;
        const size = box3.getSize(new THREE.Vector3());
        const center = box3.getCenter(new THREE.Vector3());
        geo.translate(-center.x, -box3.min.y, -center.z);

        if (legs) {
            // on allonge seulement les pieds pour laisser la place de glisser dessous
            const pos = geo.attributes.position;
            const split = size.y * legs.from;
            for (let i = 0; i < pos.count; i++) {
                const y = pos.getY(i);
                pos.setY(i, y <= split
                    ? y / split * legs.to
                    : legs.to + (y - split) / (size.y - split) * (height - legs.to));
            }
            geo.scale(width / size.x, 1, depth / size.z);
        } else {
            geo.scale(width / size.x, height / size.y, depth / size.z);
        }

        let material = materials.get(mesh.material);
        if (!material) {
            material = simpleMaterial(mesh.material);
            material.userData.shared = true;
            materials.set(mesh.material, material);
        }
        return { geometry: geo, material };
    }

    // wagons : 6,5 de long chacun (2 bout à bout = 13), toit à 3,78 avant étirement
    subwayObstacles.trains = [
        "StaticMeshActor_253",   // orange
        "StaticMeshActor_265",   // bleu
        "StaticMeshActor_274"    // jaune
    ].map(name => bake(name, 2.6, 3.78, 6.5)).filter(Boolean);

    subwayObstacles.slide = bake("StaticMeshActor_242", 2.25, 4, 1.2, { from: 0.345, to: 1.9 });
    subwayObstacles.jumpLow = bake("StaticMeshActor_239", 2.25, 1.05, 1.0);
    subwayObstacles.jumpHigh = bake("StaticMeshActor_239", 2.25, 1.95, 1.2);
}

function subwayMesh(part) {
    const mesh = new THREE.Mesh(part.geometry, part.material);
    mesh.userData.keep = true;   // géométrie partagée : pas de fusion
    return mesh;
}

// remplace le dessin d'une barrière (la position et les collisions ne changent pas)
function useSubwayBarrier(group, part) {
    if (!part) return;
    group.children.slice().forEach(child => group.remove(child));
    group.add(subwayMesh(part));
}

// remplace le dessin d'un train en gardant sa rampe
function useSubwayTrain(train) {
    const list = selectedMap === "stpete" && stpeteTrains.length ? stpeteTrains : subwayObstacles.trains;
    if (!list || !list.length) return;

    train.children.slice().forEach(child => {
        if (child !== train.userData.rampGroup) train.remove(child);
    });

    const part = list[Math.floor(Math.random() * list.length)];
    // les wagons se chevauchent un peu au milieu pour ne laisser aucun espace,
    // sans changer la longueur totale du train (13)
    const length = 7.1;
    for (const z of [-(13 - length) / 2, (13 - length) / 2]) {
        const wagon = subwayMesh(part);
        wagon.position.z = z;
        wagon.scale.z = length / 6.5;
        // très légèrement plus grand à l'avant pour éviter le scintillement
        if (z > 0) wagon.scale.x = wagon.scale.y = 1.004;
        // le modèle n'est fermé qu'à un bout : on retourne le wagon côté joueur
        if (z > 0) wagon.rotation.y = Math.PI;
        train.add(wagon);
    }
    train.userData.wheels = [];
}

new THREE.GLTFLoader().load("subway-map.glb", gltf => {
    gltf.scene.updateMatrixWorld(true);
    buildSubwayObstacles(gltf);
    const source = gltf.scene.getObjectByName("StaticMeshActor_236");
    if (!source) { console.error("Tronçon introuvable dans subway-map.glb"); return; }

    const model = new THREE.Group();
    source.traverse(o => {
        if (!o.isMesh) return;
        const mesh = new THREE.Mesh(o.geometry, simpleMaterial(o.material));
        mesh.applyMatrix4(o.matrixWorld);
        model.add(mesh);
    });

    const center = new THREE.Box3().setFromObject(model).getCenter(new THREE.Vector3());
    // centre la voie du milieu et met le sol du modèle juste sous la route du jeu
    model.position.set(-center.x, -1.51, -12.35);
    const segment = new THREE.Group();
    segment.add(model);
    closeSides(segment, {
        rock: "#d9481c", shades: ["#c23a14", "#e8561f", "#f06a24", "#b83212"],
        wallTint: 0xffffff, ground: 0xc4875a, center: 0.5
    });

    for (let i = 0; i < SUBWAY_COUNT; i++) {
        const piece = segment.clone();
        piece.rotation.y = Math.PI / 2;
        piece.scale.set(SUBWAY_SCALE, SUBWAY_SCALE * DECOR_HAUTEUR, SUBWAY_SCALE);
        piece.position.z = -i * SUBWAY_STEP;
        subwayDecor.add(piece);
    }
    NeonWorld.smooth(subwayDecor);
}, undefined, err => console.error("Impossible de charger subway-map.glb", err));

function updateSubwayDecor() {
    subwayDecor.children.forEach(piece => {
        piece.position.z += speed;
        if (piece.position.z > SUBWAY_STEP) piece.position.z -= SUBWAY_COUNT * SUBWAY_STEP;
    });
}

// ======================================================
// MAP ST. PETERSBURG (modèle st-petersburg.glb, avec ses propres trains)
// "Subway surfers St. Petersburg" par monica.paola.rendon (Sketchfab), CC BY 4.0
// ======================================================
const stpeteDecor = new THREE.Group();
stpeteDecor.visible = false;
scene.add(stpeteDecor);
const stpeteTrains = [];   // trains utilisés uniquement sur cette map

new THREE.GLTFLoader().load("st-petersburg.glb", gltf => {
    gltf.scene.updateMatrixWorld(true);

    const materials = new Map();
    function basic(src) {
        if (!materials.has(src)) {
            if (src.map) src.map.encoding = THREE.LinearEncoding;
            const m = new THREE.MeshBasicMaterial({ map: src.map || null, color: 0x6675ad, side: THREE.DoubleSide });
            m.userData.shared = true;
            materials.set(src, m);
        }
        return materials.get(src);
    }
    function find(name) {
        let mesh = null;
        const node = gltf.scene.getObjectByName(name);
        if (node) node.traverse(o => { if (o.isMesh && !mesh) mesh = o; });
        if (!mesh) console.error("Objet introuvable dans st-petersburg.glb :", name);
        return mesh;
    }

    // découpe un train dans un objet qui en contient plusieurs (zone en x et z)
    function cutTrain(name, x1, x2, z1, z2) {
        const mesh = find(name);
        if (!mesh) return;
        const source = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
        source.applyMatrix4(mesh.matrixWorld);
        const pos = source.attributes.position, uv = source.attributes.uv;
        const points = [], uvs = [];
        for (let i = 0; i < pos.count; i += 3) {
            const x = (pos.getX(i) + pos.getX(i + 1) + pos.getX(i + 2)) / 3;
            const z = (pos.getZ(i) + pos.getZ(i + 1) + pos.getZ(i + 2)) / 3;
            if (x < x1 || x > x2 || z < z1 || z > z2) continue;
            for (let k = i; k < i + 3; k++) {
                points.push(pos.getX(k), pos.getY(k), pos.getZ(k));
                uvs.push(uv.getX(k), uv.getY(k));
            }
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
        geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
        geo.computeVertexNormals();
        geo.rotateY(Math.PI / 2);

        // les trains du modèle sont un peu de travers : on cherche l'angle qui les redresse
        const p = geo.attributes.position;
        let angle = 0, narrowest = Infinity;
        for (let a = -0.06; a <= 0.06; a += 0.00025) {
            const cos = Math.cos(a), sin = Math.sin(a);
            let min = Infinity, max = -Infinity;
            for (let i = 0; i < p.count; i++) {
                const x = p.getX(i) * cos + p.getZ(i) * sin;
                if (x < min) min = x;
                if (x > max) max = x;
            }
            if (max - min < narrowest) { narrowest = max - min; angle = a; }
        }
        geo.rotateY(angle);

        geo.computeBoundingBox();
        const size = geo.boundingBox.getSize(new THREE.Vector3());
        const center = geo.boundingBox.getCenter(new THREE.Vector3());
        geo.translate(-center.x, -geo.boundingBox.min.y, -center.z);
        geo.scale(2.6 / size.x, 3.78 / size.y, 6.5 / size.z);   // même taille que les autres wagons
        stpeteTrains.push({ geometry: geo, material: basic(mesh.material) });
    }
    cutTrain("Object_9", -61.21, -54.95, -22.60, -20.37);      // jaune et rouge
    cutTrain("Object_17", -342.48, -336.28, -26.47, -24.24);   // marron
    cutTrain("Object_17", -79.14, -73.24, -26.89, -24.72);     // bleu

    // tronçon de décor répété
    const source = find("Object_12");
    if (!source) return;
    const mesh = new THREE.Mesh(source.geometry, basic(source.material));
    mesh.applyMatrix4(source.matrixWorld);
    const model = new THREE.Group();
    model.add(mesh);
    model.position.set(109.6, -0.21, 23.65);   // voie du milieu au centre, rails au niveau du jeu
    const segment = new THREE.Group();
    segment.add(model);
    closeSides(segment, {
        rock: "#6e4c34", shades: ["#5c3d2a", "#7d583b", "#8a6342", "#634330"],
        wallTint: 0x596599, ground: 0x7d8fc4, center: 0      // teintes de nuit, neige
    });

    for (let i = 0; i < SUBWAY_COUNT; i++) {
        const piece = segment.clone();
        piece.rotation.y = Math.PI / 2;
        piece.scale.set(SUBWAY_SCALE, SUBWAY_SCALE * DECOR_HAUTEUR, SUBWAY_SCALE);
        piece.position.z = -i * SUBWAY_STEP;
        stpeteDecor.add(piece);
    }
    NeonWorld.smooth(stpeteDecor);
}, undefined, err => console.error("Impossible de charger st-petersburg.glb", err));

// ferme les côtés d'un tronçon : sol au bord de la route + mur derrière les piliers
function closeSides(segment, colors) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 256;
    const g = canvas.getContext("2d");
    g.fillStyle = colors.rock;
    g.fillRect(0, 0, 256, 256);
    const shades = colors.shades;
    for (let i = 0; i < 220; i++) {
        const x = Math.random() * 256, y = Math.random() * 256, r = 8 + Math.random() * 18;
        g.fillStyle = shades[i % shades.length];
        g.beginPath();
        g.moveTo(x - r, y);
        g.lineTo(x, y - r * 0.7);
        g.lineTo(x + r, y + r * 0.2);
        g.lineTo(x - r * 0.2, y + r * 0.7);
        g.fill();
    }
    const rock = new THREE.CanvasTexture(canvas);
    rock.wrapS = rock.wrapT = THREE.RepeatWrapping;
    rock.repeat.set(5, 1);

    const rockMaterial = new THREE.MeshBasicMaterial({ map: rock, color: colors.wallTint });
    const groundMaterial = new THREE.MeshBasicMaterial({ color: colors.ground });
    const length = SUBWAY_STEP / SUBWAY_SCALE + 0.2;   // léger recouvrement entre deux tronçons

    // dimensions données en unités du jeu, converties à l'échelle du tronçon
    function slab(material, width, bottom, top, x) {
        const mesh = new THREE.Mesh(
            new THREE.BoxGeometry(length, (top - bottom) / SUBWAY_SCALE, width / SUBWAY_SCALE),
            material
        );
        mesh.position.set(0, (top + bottom) / 2 / SUBWAY_SCALE, x / SUBWAY_SCALE);
        segment.add(mesh);
    }
    for (const side of [-1, 1]) {
        slab(groundMaterial, 20.8, -0.6, -0.3, colors.center + side * 15.9);   // sol au bord de la route
        slab(rockMaterial, 1, -0.6, 9.5, colors.center + side * 10.1);         // mur derrière les piliers
    }
}

function updateStpeteDecor() {
    updateSnow();
    stpeteDecor.children.forEach(piece => {
        piece.position.z += speed;
        if (piece.position.z > SUBWAY_STEP) piece.position.z -= SUBWAY_COUNT * SUBWAY_STEP;
    });
}

// ======================================================
// NUIT ET NEIGE (map ST. PETERSBURG uniquement)
// ======================================================
const SNOW_COUNT = 1800;
const snow = (function () {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 32;
    const g = canvas.getContext("2d");
    const gradient = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    gradient.addColorStop(0, "rgba(255,255,255,1)");
    gradient.addColorStop(0.5, "rgba(255,255,255,0.8)");
    gradient.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gradient;
    g.fillRect(0, 0, 32, 32);

    const positions = new Float32Array(SNOW_COUNT * 3);
    for (let i = 0; i < SNOW_COUNT; i++) {
        positions[i * 3] = (Math.random() - 0.5) * 36;
        positions[i * 3 + 1] = Math.random() * 18;
        positions[i * 3 + 2] = 10 - Math.random() * 80;
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    const points = new THREE.Points(geometry, new THREE.PointsMaterial({
        map: new THREE.CanvasTexture(canvas), size: 0.22, transparent: true, depthWrite: false
    }));
    points.frustumCulled = false;
    points.visible = false;
    scene.add(points);
    return points;
})();

function setStpeteNight(night) {
    snow.visible = night;
    skyMaterial.uniforms.horizon.value.setRGB(...(night ? [0.12, 0.18, 0.36] : [0.65, 0.85, 1.0]));
    skyMaterial.uniforms.zenith.value.setRGB(...(night ? [0.01, 0.02, 0.09] : [0.05, 0.35, 0.85]));
    hemiLight.intensity = night ? 0.9 : 1.8;
    mainLight.intensity = night ? 0.7 : 2;
    // le soleil devient une lune
    sun.material.color.setHex(night ? 0xe8eeff : 0xffee88);
    sun.scale.setScalar(night ? 0.55 : 1);
    sunGlow.color.setHex(night ? 0x8aa4ff : 0xffe6a3);
    sunGlow.intensity = night ? 0.5 : 1.5;
    movingClouds.forEach(cloud => cloud.traverse(o => {
        if (o.isMesh) o.material.color.setHex(night ? 0x3b4a75 : 0xffffff);
    }));
}

function updateSnow() {
    const pos = snow.geometry.attributes.position;
    for (let i = 0; i < SNOW_COUNT; i++) {
        let x = pos.getX(i) + Math.sin(pos.getY(i) * 1.3 + i) * 0.012;
        let y = pos.getY(i) - 0.045 - (i % 5) * 0.008;
        let z = pos.getZ(i) + speed * 0.35;   // les flocons viennent vers le joueur
        if (y < 0) y += 18;
        if (z > 10) z -= 80;
        pos.setXYZ(i, x, y, z);
    }
    pos.needsUpdate = true;
}

// Ciel / brouillard / sol selon la map
function applyMapSky() {
    setStpeteNight(selectedMap === "stpete");
    const fg = selectedMap === "fallguys", ds = selectedMap === "desert";
    if (selectedMap === "stpete") {
        scene.background = new THREE.Color(0x16234a);
        scene.fog = new THREE.Fog(0x16234a, 60, 210);
        floor.material.color.setHex(0x3a4266);
        setStpeteNight(true);
        return;
    }
    if (selectedMap === "subway") {
        scene.background = new THREE.Color(0x8fd4ff);
        scene.fog = new THREE.Fog(0x8fd4ff, 70, 230);
        floor.material.color.setHex(0xb08860);
        return;
    }
    scene.background = new THREE.Color(fg ? 0x9fe3ff : ds ? 0xc9a77b : 0x55baff);
    scene.fog = fg ? new THREE.Fog(0xcdeeff, 70, 230)
              : ds ? new THREE.Fog(0xc9a77b, 70, 230)
              : new THREE.Fog(0x55baff, 70, 230);
    floor.material.color.setHex(fg ? 0xff9bd2 : 0xffffff);
}

// COULEURS DES IMMEUBLES
const buildingColors = [
    0xe66b24, // Orange vif
    0xc94f32, // Rouge brique
    0xa83f35, // Rouge foncé
    0x276b70, // Bleu pétrole
    0x328b83, // Turquoise
    0x435b91, // Bleu profond
    0x80518f, // Violet
    0xb88a27, // Jaune moutarde
    0x754735, // Marron chaud
    0x557344  // Vert olive
];

// MATÉRIAUX DES FENÊTRES
const windowMaterial = new THREE.MeshBasicMaterial({
    color: 0xffd98a
});

// MATÉRIAUX DES BALCONS
const balconyMaterial = new THREE.MeshStandardMaterial({
    color: 0x8c9295,
    roughness: 0.8
});

const balconyRailMaterial = new THREE.MeshStandardMaterial({
    color: 0x303b43,
    metalness: 0.6,
    roughness: 0.4
});

const glassMaterial = new THREE.MeshStandardMaterial({
    color: 0x9bd9e8,
    transparent: true,
    opacity: 0.45,
    roughness: 0.15,
    metalness: 0.2
});

// COULEURS DES ENSEIGNES
const signColors = [
    0xff6b35,
    0x00d9ff,
    0xff4fd8,
    0xffd447
];

// CRÉATION DES IMMEUBLES
for (const side of [-1, 1]) {

    for (let i = 0; i < 12; i++) {

        const height = 14 + Math.random() * 12;

        const color = buildingColors[
            Math.floor(Math.random() * buildingColors.length)
        ];

        const building = box(
            7,
            height,
            12,
            mat(color),
            side * 16,
            height / 2 - 1,
            -i * 20 - 10
        );

        building.castShadow = true;
        building.receiveShadow = true;

        // ======================================================
        // DÉTAILS DES TOITS
        // ======================================================

        // Cheminée
        const chimney = new THREE.Mesh(
            new THREE.BoxGeometry(1.2, 2, 1.2),
            new THREE.MeshStandardMaterial({
                color: 0x754735,
                roughness: 0.9
            })
        );

        chimney.position.set(
            (Math.random() - 0.5) * 3,
            height / 2 + 1,
            0
        );

        building.add(chimney);

        // Antenne
        const antenna = new THREE.Mesh(
            new THREE.CylinderGeometry(0.06, 0.06, 3, 8),
            new THREE.MeshStandardMaterial({
                color: 0x303030,
                metalness: 0.7
            })
        );

        antenna.position.set(
            (Math.random() - 0.5) * 3,
            height / 2 + 1.5,
            2
        );

        building.add(antenna);

        // Lumière rouge au sommet de l'antenne
        const antennaLight = new THREE.Mesh(
            new THREE.SphereGeometry(0.18, 12, 12),
            new THREE.MeshBasicMaterial({
                color: 0xff2020
            })
        );

        antennaLight.position.set(
            antenna.position.x,
            height / 2 + 3.1,
            antenna.position.z
        );

        building.add(antennaLight);

        // Réservoir métallique sur le toit
        const tank = new THREE.Mesh(
            new THREE.CylinderGeometry(0.9, 0.9, 1.5, 16),
            new THREE.MeshStandardMaterial({
                color: 0x52636b,
                metalness: 0.7,
                roughness: 0.4
            })
        );

        tank.position.set(
            2,
            height / 2 + 0.75,
            -2
        );

        building.add(tank);

        // Petit bloc technique sur le toit
        const roofBox = new THREE.Mesh(
            new THREE.BoxGeometry(1.5, 0.8, 1.5),
            new THREE.MeshStandardMaterial({
                color: 0x303b43,
                roughness: 0.8
            })
        );

        roofBox.position.set(
            -2,
            height / 2 + 0.4,
            -2
        );

        building.add(roofBox);

        // Ajouter l'immeuble à la liste
        movingBuildings.push(building);

        // ======================================================
        // FENÊTRES
        // ======================================================

        for (let y = 0; y < Math.floor(height / 3); y++) {

            for (let x = -1; x <= 1; x++) {

                const windowMesh = new THREE.Mesh(
                    new THREE.BoxGeometry(1.1, 1.5, 0.12),
                    windowMaterial
                );

                windowMesh.position.set(
                    x * 2,
                    -height / 2 + 2.5 + y * 3,
                    6.06
                );

                building.add(windowMesh);
            }
        }

        // ======================================================
        // BALCONS MODERNES
        // ======================================================

        for (let y = 0; y < Math.floor(height / 6); y++) {

            const balconyY = -height / 2 + 4 + y * 6;

            // Plancher
            const balconyFloor = new THREE.Mesh(
                new THREE.BoxGeometry(3.4, 0.25, 1.6),
                balconyMaterial
            );

            balconyFloor.position.set(
                0,
                balconyY,
                6.8
            );

            building.add(balconyFloor);

            // Rambarde avant en verre
            const glass = new THREE.Mesh(
                new THREE.BoxGeometry(3.4, 0.9, 0.08),
                glassMaterial
            );

            glass.position.set(
                0,
                balconyY + 0.55,
                7.55
            );

            building.add(glass);

            // Côté gauche
            const sideLeft = new THREE.Mesh(
                new THREE.BoxGeometry(0.08, 0.9, 1.5),
                balconyRailMaterial
            );

            sideLeft.position.set(
                -1.65,
                balconyY + 0.55,
                6.8
            );

            building.add(sideLeft);

            // Côté droit
            const sideRight = sideLeft.clone();

            sideRight.position.x = 1.65;

            building.add(sideRight);

            // Support métallique
            const support = new THREE.Mesh(
                new THREE.BoxGeometry(3.2, 0.12, 0.12),
                balconyRailMaterial
            );

            support.position.set(
                0,
                balconyY - 0.2,
                7.3
            );

            building.add(support);
        }

        // ======================================================
        // ENSEIGNES LUMINEUSES
        // ======================================================

        const signColor = signColors[
            Math.floor(Math.random() * signColors.length)
        ];

        // Panneau
        const sign = new THREE.Mesh(
            new THREE.BoxGeometry(3.5, 1.2, 0.2),
            new THREE.MeshStandardMaterial({
                color: 0x252525,
                emissive: signColor,
                emissiveIntensity: 1.5
            })
        );

        sign.position.set(
            0,
            height / 2 - 2,
            6.15
        );

        building.add(sign);

        // Bordure lumineuse
        const signBorder = new THREE.Mesh(
            new THREE.BoxGeometry(3.7, 1.4, 0.08),
            new THREE.MeshBasicMaterial({
                color: signColor
            })
        );

        signBorder.position.set(
            0,
            height / 2 - 2,
            6.05
        );

        building.add(signBorder);
    }
}
// ======================================================
// PERSONNAGE 3D - STYLE CARTOON RÉALISTE
// ======================================================
function createGLBCharacter(fileName, skinKey) {
    player.userData.characterReady = false;
    player = new THREE.Group();

    playerParts = {
        arms: [],
        legs: [],
        body: null,
        head: null
    };

    const loader = new THREE.GLTFLoader();

    loader.load(
        fileName,

        function (gltf) {
            const model = gltf.scene;
            console.log(
    "ANIMATIONS " + skinKey + " :",
    gltf.animations.map(animation => animation.name)
);
            if (skinKey === "jacko") {
    model.traverse(function (child) {
        if (child.isBone && child.name === "head") {
            child.rotation.y += Math.PI;
        }
    });
}
            if (skinKey === "jacko") {
    model.rotation.y += Math.PI;
}
            const bones = {};

            model.traverse(function (child) {
                if (child.isSkinnedMesh) {
                    child.skeleton.bones.forEach(function (bone) {
                        bones[bone.name] = bone;
                        bone.userData.baseRotation = bone.rotation.clone();
                    });
                }
            });

            player.userData[skinKey + "Bones"] = bones;
            player.userData[skinKey + "Model"] = model;

            console.log("SQUELETTE " + skinKey + " :", Object.keys(bones));

            const box = new THREE.Box3().setFromObject(model);
            const size = box.getSize(new THREE.Vector3());

            const scale = 3 / size.y;
            model.scale.setScalar(scale);

            const scaledBox = new THREE.Box3().setFromObject(model);
            const center = scaledBox.getCenter(new THREE.Vector3());

            model.position.x -= center.x;
            model.position.z -= center.z;
            model.position.y -= scaledBox.min.y;

            model.traverse(function (child) {
                if (child.isMesh) {
                    child.castShadow = true;
                    child.receiveShadow = true;
                }
            });

            player.add(model);
player.userData.characterModel = model;
player.userData.characterReady = true;
applyShopAccessory();
// SYSTEME D'ANIMATIONS 3D
const mixer = new THREE.AnimationMixer(model);
const actions = {};

gltf.animations.forEach(function (clip) {
    actions[clip.name.toLowerCase()] = mixer.clipAction(clip);
});

player.userData.activeMixer = mixer;
player.userData.activeActions = actions;

// ANIMATION DE REPOS AU CHARGEMENT
if (actions.idle) {
    actions.idle.play();
}

console.log(skinKey + " GLB CHARGÉ !");
        },

        undefined,

        function (error) {
            console.error("ERREUR CHARGEMENT " + skinKey + " :", error);
        }
    );

   player.rotation.y = Math.PI;
player.position.set(0, 0, 0);

    scene.add(player);
}

function createStreetKing() {
    createGLBCharacter("grab3d-cozy-character.glb", "streetKing");
}

function createAstronaut() {
    createGLBCharacter("grab3d-cozy-character%20(1).glb", "astronaut");
}
function createCulprit() {
    createGLBCharacter("grab3d-cozy-character%20(5).glb", "culprit");
}
function createCooker() {
    createGLBCharacter("grab3d-cozy-character%20(6).glb", "cooker");
}
function createShella() {
    createGLBCharacter("grab3d-cozy-character%20(7).glb", "shella");
}
function createJacko() {
    createGLBCharacter("grab3d-cozy-character%20(2).glb", "jacko");
}
function createNinja() {
    const skinId = equippedSkin; // "ninja" ou "kareem"
    const holder = new THREE.Group();
    player = holder;
    playerParts = { arms: [], legs: [], body: null, head: null };

    new THREE.GLTFLoader().load(
        skinId === "kareem" ? "kareem.glb" : skinId === "tricky" ? "tricky.glb" : skinId === "squelette" ? "squelette.glb" : skinId === "skull" ? "skull.glb" : skinId === "jake" ? "jake.glb" : NinjaSkin.file,
        function (gltf) {
            const ninja = NinjaSkin.create(gltf, 3, skinId);
            holder.add(ninja.model);
            holder.userData.ninja = ninja;
            holder.userData.characterModel = ninja.model;
            holder.userData.characterReady = true;
            ninja.run(0);
            if (player === holder) {
                applyShopAccessory();
                applyShopCape(); // la cape s'accroche au dos une fois le ninja chargé
            }
        },
        undefined,
        function (error) {
            console.error("ERREUR CHARGEMENT ninja :", error);
        }
    );

    holder.rotation.y = Math.PI;
    holder.position.set(0, 0, 0);
    scene.add(holder);
}

function createPlayer() {
    player = new THREE.Group();

    if (equippedSkin === "ninja" || equippedSkin === "kareem" || equippedSkin === "tricky" || equippedSkin === "squelette" || equippedSkin === "skull" || equippedSkin === "jake") {
        createNinja();
        return;
    }

if (equippedSkin === "street_king") {
    createStreetKing();
    return;
}
if (equippedSkin === "default") {
    createJacko();
    return;
}
if (equippedSkin === "astronaut") {
    createAstronaut();
    return;
}
    if (equippedSkin === "culprit") {
    createCulprit();
    return;
}
    if (equippedSkin === "cooker") {
    createCooker();
    return;
}
    if (equippedSkin === "shella") {
    createShella();
    return;
}
    playerParts = {
        arms: [],
        legs: [],
        body: null,
        head: null
    };

    const purple = mat(0x7900b8);
    const darkPurple = mat(0x39005c);
    const black = mat(0x211b28);
    const lime = mat(0xb6ff19, 0x4cff00, 0.3);
    const skin = mat(0xd98a57);
    const white = mat(0xffffff);
    const shoeMat = mat(0x29252f);

    // Fonction pour créer une sphère
    function sphere(parent, material, x, y, z, sx, sy, sz) {
        const mesh = new THREE.Mesh(
            new THREE.SphereGeometry(1, 24, 20),
            material
        );

        mesh.position.set(x, y, z);
        mesh.scale.set(sx, sy, sz);
        mesh.castShadow = true;
        mesh.receiveShadow = true;

        parent.add(mesh);
        return mesh;
    }

    // Fonction pour créer un membre arrondi
    function roundedLimb(parent, material, radius, height, x, y, z) {
        const mesh = new THREE.Mesh(
            new THREE.CylinderGeometry(
                radius * 0.9,
                radius,
                height,
                16
            ),
            material
        );

        mesh.position.set(x, y, z);
        mesh.castShadow = true;
        parent.add(mesh);

        sphere(parent, material, x, y + height / 2, z,
            radius, radius, radius);

        sphere(parent, material, x, y - height / 2, z,
            radius, radius, radius);

        return mesh;
    }

    // ======================================================
    // CORPS
    // ======================================================

    const torso = new THREE.Group();
    torso.position.y = 1.75;
    player.add(torso);
    playerParts.body = torso;

    // Sweat principal
    sphere(
        torso, black,
        0, 0, 0,
        0.47, 0.67, 0.29
    );

    // Partie violette du sweat
    sphere(
        torso, purple,
        0, 0.12, 0.245,
        0.37, 0.42, 0.065
    );

    // Col du sweat
    sphere(
        torso, darkPurple,
        0, 0.57, 0,
        0.19, 0.13, 0.2
    );

    // Logo lumineux
    sphere(
        torso, lime,
        0, 0.12, 0.31,
        0.09, 0.09, 0.025
    );

    // Bas du sweat
    sphere(
        torso, white,
        0, -0.57, 0,
        0.43, 0.09, 0.28
    );

    // ======================================================
    // TÊTE ET VISAGE
    // ======================================================

    const head = new THREE.Group();
    head.position.set(0, 2.65, 0);
    player.add(head);
    playerParts.head = head;

    // Tête
    sphere(
        head, skin,
        0, 0, 0,
        0.34, 0.42, 0.3
    );

    // Oreilles
    for (const side of [-1, 1]) {
        sphere(
            head, skin,
            side * 0.33, -0.02, 0,
            0.09, 0.13, 0.1
        );
    }

    // Cheveux
    sphere(
        head, black,
        0, 0.25, -0.035,
        0.35, 0.25, 0.31
    );

    // Mèche à l'avant
    sphere(
        head, black,
        0, 0.19, 0.24,
        0.23, 0.13, 0.12
    );

    // Yeux
    for (const side of [-1, 1]) {
        sphere(
            head, white,
            side * 0.12, 0.035, 0.265,
            0.065, 0.085, 0.035
        );

        sphere(
            head, black,
            side * 0.12, 0.035, 0.296,
            0.027, 0.045, 0.018
        );
    }

    // Sourcils
    for (const side of [-1, 1]) {
        sphere(
            head, black,
            side * 0.12, 0.15, 0.275,
            0.075, 0.025, 0.025
        );
    }

    // Nez
    sphere(
        head, skin,
        0, -0.055, 0.31,
        0.055, 0.065, 0.055
    );

    // Sourire
    const smile = new THREE.Mesh(
        new THREE.TorusGeometry(0.075, 0.012, 8, 20, Math.PI),
        black
    );

    smile.position.set(0, -0.17, 0.29);
    smile.rotation.z = Math.PI;
    head.add(smile);

    // Casquette
    sphere(
        head, purple,
        0, 0.37, 0,
        0.36, 0.12, 0.32
    );

    sphere(
        head, lime,
        0, 0.34, 0.22,
        0.28, 0.035, 0.16
    );

    // ======================================================
    // BRAS
    // ======================================================

    for (const side of [-1, 1]) {
        const arm = new THREE.Group();
        arm.position.set(side * 0.48, 2.18, 0);
        player.add(arm);

        roundedLimb(
            arm,
            side === -1 ? purple : black,
            0.15,
            0.46,
            0, -0.23, 0
        );

        const elbow = new THREE.Group();
        elbow.position.y = -0.46;
        arm.add(elbow);

        roundedLimb(
            elbow,
            side === -1 ? black : lime,
            0.12,
            0.4,
            0, -0.2, 0
        );

        // Main
        sphere(
            elbow, skin,
            0, -0.44, 0,
            0.13, 0.13, 0.13
        );

        arm.userData.elbow = elbow;
        playerParts.arms.push(arm);
    }

    // ======================================================
    // JAMBES
    // ======================================================

    for (const side of [-1, 1]) {
        const leg = new THREE.Group();
        leg.position.set(side * 0.23, 1.22, 0);
        player.add(leg);

        // Pantalon
        roundedLimb(
            leg,
            black,
            0.16,
            0.55,
            0, -0.28, 0
        );

        const knee = new THREE.Group();
        knee.position.y = -0.55;
        leg.add(knee);

        // Bas du pantalon
        roundedLimb(
            knee,
            darkPurple,
            0.14,
            0.4,
            0, -0.19, 0
        );

        // Baskets
        sphere(
            knee, shoeMat,
            0, -0.44, 0.1,
            0.23, 0.13, 0.34
        );

        // Semelles blanches
        sphere(
            knee, white,
            0, -0.52, 0.1,
            0.23, 0.045, 0.34
        );

        // Détails verts
        sphere(
            knee, lime,
            0, -0.43, 0.32,
            0.12, 0.035, 0.035
        );

        leg.userData.knee = knee;
        playerParts.legs.push(leg);
    }

    player.rotation.y = Math.PI;
player.position.set(0, 0, 0);
scene.add(player);
    player.userData.characterReady = true;
}

createPlayer();

// ======================================================
// TRAINS SPATIAUX
// ======================================================
function createBarrier(laneIndex, z, forceVariant) {
    const barrier = new THREE.Group();

    const variant = forceVariant !== undefined ? forceVariant : Math.floor(Math.random() * 3);

    const model = [subwayObstacles.slide, subwayObstacles.jumpLow, subwayObstacles.jumpHigh][variant];
    if (!model) return barrier;   // modèle pas encore chargé : pas de barrière

    useSubwayBarrier(barrier, [subwayObstacles.slide, subwayObstacles.jumpLow, subwayObstacles.jumpHigh][variant]);
    if (isPotato()) simplifyForPotato(barrier, 0.12);
    mergeStaticMeshes(barrier);

    // barrières à sauter : bien épaisses, pour pouvoir retomber dessus facilement
    if (variant !== 0) {
        const depth = new THREE.Box3().setFromObject(barrier).getSize(new THREE.Vector3()).z;
        if (depth > 0) barrier.scale.z = BARRIER_DEPTH / depth;
    }

    barrier.position.set(lanePositions[laneIndex], 0, z);

    scene.add(barrier);

    obstacles.push({
        object: barrier,
        type: "barrier",
        lane: laneIndex,
        variant: variant
    });

    return barrier;
}
// ---------- PENTE FAÇON SUBWAY SURFERS ----------
// plancher brun usé, gros flancs en métal bleu-gris à rivets, support sous le haut
let _rampParts = null;
function rampParts() {
    if (_rampParts) return _rampParts;
    const c = document.createElement("canvas");
    c.width = 128; c.height = 256;
    const g = c.getContext("2d");
    const grad = g.createLinearGradient(0, 0, 128, 0);
    grad.addColorStop(0, "#5e4320");
    grad.addColorStop(0.5, "#a9813f");
    grad.addColorStop(1, "#5e4320");
    g.fillStyle = grad;
    g.fillRect(0, 0, 128, 256);
    // taches de rouille et de saleté
    for (let i = 0; i < 420; i++) {
        g.fillStyle = i % 3 ? "rgba(60,38,14,0.22)" : "rgba(222,180,100,0.20)";
        g.fillRect(Math.random() * 128, Math.random() * 256, 2 + Math.random() * 7, 2 + Math.random() * 12);
    }
    // joints entre les plaques
    for (let y = 0; y < 256; y += 42) {
        g.fillStyle = "#4a3418"; g.fillRect(0, y, 128, 3);
        g.fillStyle = "rgba(255,220,150,0.35)"; g.fillRect(0, y + 3, 128, 2);
    }
    const basic = color => new THREE.MeshBasicMaterial({ color: color });
    _rampParts = {
        unit: new THREE.BoxGeometry(1, 1, 1),
        floor: new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c) }),
        metal: basic(0x5f7f9c), light: basic(0x9dbbd2), dark: basic(0x33495f)
    };
    return _rampParts;
}

// RAMBARDES des rampes, au style de la map choisie
let _rails = null;
function neonRailsRampe(ramp, map) {
    if (!_rails) {
        const m = c => new THREE.MeshBasicMaterial({ color: c });
        _rails = {
            box: new THREE.BoxGeometry(1, 1, 1),
            boule: new THREE.SphereGeometry(0.5, 10, 8),
            subway: { poteau: m(0x3d3f8f), planche: m(0x5a6fc4), ombre: m(0x454fa0), dessus: m(0x8fa4e8), deco: m(0xf2621f) },
            stpete: { poteau: m(0x141c3a), barre: m(0x26335e), or: m(0xf2c14e), neige: m(0xf2f7ff) },
            sakura: { poteau: m(0xd9322e), ombre: m(0x8f1f24), noir: m(0x1c1420), or: m(0xffcf5c) }
        };
    }
    function p(mat, sx, sy, sz, x, y, z, geo) {
        const o = new THREE.Mesh(geo || _rails.box, mat);
        o.scale.set(sx, sy, sz);
        o.position.set(x, y, z);
        ramp.add(o);
    }
    const theme = map === "stpete" || map === "sakura" ? map : "subway";
    const c = _rails[theme];
    for (const cote of [-1, 1]) {
        const x = cote * 1.22;
        if (theme === "subway") {
            // palissade en planches bleues, avec des feuilles d'automne
            p(c.ombre, 0.12, 0.34, 6.6, x, 0.6, 0);
            p(c.planche, 0.16, 0.3, 6.7, x, 0.95, 0);
            p(c.dessus, 0.24, 0.08, 6.78, x, 1.14, 0);
            for (let i = 0; i < 5; i++) {
                const z = -3.22 + i * 1.61;
                p(c.poteau, 0.24, 1.05, 0.2, x, 0.83, z);
                p(c.dessus, 0.3, 0.1, 0.27, x, 1.39, z);
            }
            for (let i = 0; i < 6; i++) p(c.deco, 0.18, 0.05, 0.22, x, 1.2, -2.7 + i * 1.05 + cote * 0.15);
        } else if (theme === "stpete") {
            // grille en fer forgé à pommeaux dorés, enneigée
            p(c.barre, 0.1, 0.1, 6.7, x, 0.62, 0);
            p(c.barre, 0.14, 0.12, 6.7, x, 1.2, 0);
            p(c.neige, 0.18, 0.07, 6.7, x, 1.29, 0);
            for (let i = 0; i < 17; i++) p(c.poteau, 0.07, 0.75, 0.07, x, 0.8, -3.2 + i * 0.4);
            for (let i = 0; i < 4; i++) {
                const z = -3.22 + i * 2.147;
                p(c.poteau, 0.2, 1.15, 0.2, x, 0.93, z);
                p(c.or, 0.28, 0.28, 0.28, x, 1.6, z, _rails.boule);
                p(c.neige, 0.22, 0.08, 0.22, x, 1.74, z);
            }
        } else {
            // garde-corps japonais rouge vermillon (comme un pont de temple)
            p(c.ombre, 0.1, 0.12, 6.7, x, 0.62, 0);
            p(c.poteau, 0.12, 0.14, 6.75, x, 0.93, 0);
            p(c.poteau, 0.2, 0.16, 6.9, x, 1.27, 0);
            p(c.noir, 0.23, 0.06, 6.95, x, 1.38, 0);
            for (let i = 0; i < 4; i++) {
                const z = -3.22 + i * 2.147;
                p(c.poteau, 0.24, 1.2, 0.24, x, 0.96, z);
                p(c.noir, 0.3, 0.14, 0.3, x, 1.6, z);
                p(c.or, 0.26, 0.32, 0.26, x, 1.82, z, _rails.boule);
            }
        }
    }
}

function buildSubwayRamp(ramp) {
    const p = rampParts();
    const corps = new THREE.Group();   // plancher et flancs, étirés pour une pente plus longue
    corps.scale.z = 1.26;
    ramp.add(corps);
    function part(material, sx, sy, sz, x, y, z, parent) {
        const m = new THREE.Mesh(p.unit, material);
        m.scale.set(sx, sy, sz);
        m.position.set(x, y, z);
        (parent || corps).add(m);
        return m;
    }
    part(p.floor, 2.1, 0.16, 6.65, 0, 0, 0);
    for (const side of [-1, 1]) {
        part(p.metal, 0.26, 0.46, 6.75, side * 1.17, 0.12, 0);   // flanc
        part(p.light, 0.32, 0.09, 6.8, side * 1.17, 0.39, 0);  // dessus clair
        part(p.dark, 0.05, 0.3, 6.55, side * 1.03, 0.12, 0);     // creux intérieur
        for (let i = 0; i < 8; i++) {                            // rivets
            part(p.light, 0.05, 0.08, 0.08, side * 1.31, 0.14, -2.9 + i * 0.83);
        }
    }
    part(p.light, 2.6, 0.14, 0.22, 0, 0.03, 3.34); // lèvre du bas
    part(p.metal, 2.6, 0.2, 0.3, 0, 0.02, -3.32);   // barre du haut

    // support vertical (on annule l'inclinaison de la rampe)
    const support = new THREE.Group();
    const angle = ramp.rotation.x;
    const dy = 1.55 - ramp.position.y, dz = 7.3 - ramp.position.z;
    support.position.set(0, dy * Math.cos(angle) + dz * Math.sin(angle),
                            -dy * Math.sin(angle) + dz * Math.cos(angle));
    support.rotation.x = -angle;
    ramp.add(support);
    for (const side of [-1, 1]) {
        part(p.dark, 0.2, 3.0, 0.2, side * 1.05, 0, 0, support);
    }
    part(p.metal, 2.3, 0.35, 0.25, 0, 0.35, 0, support);
    part(p.metal, 2.4, 0.3, 0.5, 0, -1.05, 0, support);
    neonRailsRampe(corps, selectedMap);
}

// ======================================================
// GRAND TRAIN (grand-train.glb) : remplace les 3 wagons à la suite après une rampe
// "LowPoly 3D Train" par Ajaya Tamang Moktan (Sketchfab), CC BY 4.0
// ======================================================
const LONG_TRAIN_LENGTH = 50;   // même longueur que les 3 petits trains
let longTrainPart = null;

new THREE.GLTFLoader().load("grand-train.glb", gltf => {
    gltf.scene.updateMatrixWorld(true);
    let source = null;
    gltf.scene.traverse(o => { if (o.isMesh && !source) source = o; });
    if (!source) return;

    const geometry = source.geometry.clone();
    geometry.applyMatrix4(source.matrixWorld);
    geometry.computeBoundingBox();
    const size = geometry.boundingBox.getSize(new THREE.Vector3());
    const center = geometry.boundingBox.getCenter(new THREE.Vector3());
    geometry.translate(-center.x, -geometry.boundingBox.min.y, -center.z);
    geometry.scale(2.6 / size.x, 3.78 / size.y, LONG_TRAIN_LENGTH / size.z);

    const map = source.material.map || null;
    if (map) map.encoding = THREE.LinearEncoding;
    const material = new THREE.MeshLambertMaterial({
        map, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.25, side: THREE.DoubleSide
    });
    material.userData.shared = true;
    longTrainPart = { geometry, material };
}, undefined, err => console.error("Impossible de charger grand-train.glb", err));

function useLongTrain(train) {
    train.children.slice().forEach(child => {
        if (child !== train.userData.rampGroup) train.remove(child);
    });
    const body = new THREE.Mesh(longTrainPart.geometry, longTrainPart.material);
    body.position.z = 6.5 - LONG_TRAIN_LENGTH / 2;   // l'avant au même endroit qu'un train normal
    body.userData.keep = true;
    train.add(body);
    train.userData.wheels = [];
    train.userData.long = true;
    train.userData.rear = LONG_TRAIN_LENGTH - 6.5;
}

function createTrain(laneIndex, z, forceRamp, long) {

    const train = new THREE.Group();

    // 4 STYLES DE TRAINS DE MÉTRO
const styles = [
    {
        name: "Metro Bleu",
        body: 0x9aa8b5,
        neon: 0x00bfe8,
        windows: 0x122839,
        roof: 0x5c6872
    },
    {
        name: "Metro Nuit",
        body: 0x243b53,
        neon: 0xffc247,
        windows: 0x111f2c,
        roof: 0x384b5b
    },
    {
        name: "Metro Vert",
        body: 0x2d594d,
        neon: 0x7dffb0,
        windows: 0x102a29,
        roof: 0x30443f
    },
    {
        name: "Metro Rouge",
        body: 0x8c3434,
        neon: 0xff6a45,
        windows: 0x271b20,
        roof: 0x513638
    }
];

    // Choisir un style au hasard
    const style = styles[
        Math.floor(Math.random() * styles.length)
    ];

    const bodyMaterial = mat(style.body);
const roofMaterial = mat(style.roof);
    const neonMaterial = mat(style.neon, style.neon, 2);
    const windowKey = "win" + style.neon;
    let windowMaterial = _matCache.get(windowKey);
    if (!windowMaterial) {
        windowMaterial = new THREE.MeshStandardMaterial({
            color: 0x172b3b, emissive: style.neon, emissiveIntensity: 0.2, metalness: 0.35, roughness: 0.22
        });
        windowMaterial.userData.shared = true;
        _matCache.set(windowKey, windowMaterial);
    }
    // CHANCE D'AVOIR UNE RAMPE SUR LE TRAIN
const hasRamp = forceRamp !== undefined ? forceRamp : Math.random() < 0.28;
    // CORPS PRINCIPAL : dimensions conservées
    box(2.55, 3.4, 13, bodyMaterial, 0, 2, 0, train);

    // TOIT PLAT ET LARGE : même forme pour garder la surface supérieure
    box(2.48, 0.08, 12.8, roofMaterial, 0, 3.74, 0, train);
// =====================================
// RAMPE D'ACCÈS AU TOIT DU TRAIN
// =====================================

if (hasRamp) {

    const ramp = new THREE.Group();

    ramp.position.set(0, 1.88, 10.25);
    ramp.rotation.x = 0.465;

    buildSubwayRamp(ramp);

    train.add(ramp);

    train.userData.rampGroup = ramp;
}
    // LIGNES LUMINEUSES SUR LE TOIT
    for (const side of [-1, 1]) {
        box(0.07, 0.04, 12, neonMaterial,
            side * 1.12, 3.81, 0, train);
    }

    // PANNEAUX GALAXY SUR LE TOIT
    for (let zPos = -4.5; zPos <= 4.5; zPos += 3) {
        box(0.75, 0.035, 1.1, neonMaterial,
            0, 3.81, zPos, train);
    }

    // AVANT DU TRAIN
box(2.4, 1.45, 0.2, mat(0x131a24), 0, 2.9, 6.55, train);

// GRAND PARE-BRISE
box(1.9, 0.82, 0.08, windowMaterial, 0, 3.05, 6.68, train);

// SÉPARATION DU PARE-BRISE
box(0.07, 0.82, 0.06, mat(0x8795a3), 0, 3.05, 6.73, train);

// PHARES AVANT
for (const side of [-1, 1]) {
    box(
        0.32, 0.22, 0.08,
        style.windows,
        side * 0.9, 2.1, 6.68,
        train
    );
}

// BANDE LUMINEUSE AVANT
box(1.5, 0.12, 0.08, neonMaterial, 0, 1.45, 6.68, train);

    // PORTES ET FENÊTRES LATÉRALES DU MÉTRO
const doorMaterial = mat(0x687987);
const doorFrameMaterial = mat(0x273440);
const doorGlassMaterial = windowMaterial;

for (const side of [-1, 1]) {

    // FENÊTRES AUX EXTRÉMITÉS
    for (const zPos of [-4.7, 4.7]) {
        box(
            0.08, 1.25, 1.7,
            doorGlassMaterial,
            side * 1.31, 2.85, zPos,
            train
        );
    }

    // DEUX PORTES COULISSANTES
    for (const zPos of [-1.5, 1.5]) {

        box(
            0.07, 2.25, 1.25,
            doorMaterial,
            side * 1.31, 1.9, zPos,
            train
        );

        // CADRE DES PORTES
        for (const offset of [-0.62, 0.62]) {
            box(
                0.09, 2.3, 0.07,
                doorFrameMaterial,
                side * 1.36, 1.9, zPos + offset,
                train
            );
        }

        // VITRE DE PORTE
        box(
            0.045, 0.85, 0.85,
            doorGlassMaterial,
            side * 1.37, 2.65, zPos,
            train
        );
    }
}

    const wheels = [];

    // BANDES LUMINEUSES LATÉRALES
    for (const side of [-1, 1]) {

        box(0.12, 0.12, 12, neonMaterial,
            side * 1.3, 1.2, 0, train);

        const headlight = makeGlowSprite(style.neon, 4.5);
        headlight.position.set(side * 0.8, 0.8, 7.1);
        headlight.scale.y /= TRAIN_STRETCH;
        train.add(headlight);

        box(0.4, 0.4, 0.15, style.windows,
            side * 0.8, 0.8, 6.7, train);
    }

    // BAS DU TRAIN
    box(2.3, 0.4, 11, 0x090914, 0, 0.2, 0, train);

    // ROUES
    for (const zPos of [-4, 4]) {
        for (const side of [-1, 1]) {

            const wheel = new THREE.Mesh(
                sharedCyl(0.38, 0.38, 0.25, 16),
                mat(0x222233)
            );

            wheel.rotation.z = Math.PI / 2;
            wheel.position.set(side * 1.35, 0.45, zPos);

            wheel.userData.keep = true;   // les roues tournent : on ne les fusionne pas
            train.add(wheel);
            wheels.push(wheel);
        }
    }

    // TRAIN PLUS HAUT QUE LE PERSONNAGE (impossible à sauter par-dessus)
    train.scale.y = TRAIN_STRETCH;
    train.scale.x = TRAIN_LARGEUR;

    train.position.set(lanePositions[laneIndex], 0, z);

    // DONNÉES D'ANIMATION
    train.userData.wheels = wheels;
    train.userData.hasRamp = hasRamp;
    train.userData.shake = Math.random() * Math.PI * 2;
    train.userData.style = style.name;
    train.userData.front = hasRamp ? 15.3 : 6.8;   // jusqu'où le train avance vers le joueur
    train.userData.rear = 6.8;
    useSubwayTrain(train);
    if (long && longTrainPart) useLongTrain(train);
    if (isPotato()) simplifyForPotato(train, 1.2);
    mergeStaticMeshes(train);

    scene.add(train);

    obstacles.push({
        object: train,
        type: "train",
        lane: laneIndex
    });
    return train;
}

// ======================================================
// BARRIÈRES FUTURISTES
// ======================================================

function checkCollisions() {

    for (const obstacle of obstacles) {
        const distance = obstacle.object.position.z;

        const sameLane =
            Math.abs(obstacle.object.position.x - player.position.x) < 1.25;

        if (!sameLane) continue;

        // BARRIÈRES
        if (
            obstacle.type === "barrier" &&
            distance > -1.3 &&
            distance < 1.3
        ) {
            // VARIANTE 0 : BARRIÈRE SUSPENDUE
            // (un saut depuis le sol monte à 3 au maximum ; depuis un train on passe par-dessus)
            if (obstacle.variant === 0 && !sliding && player.position.y < 3.4) {
                endGame("Tu as heurté une barrière !");
                return;
            }

            // VARIANTES 1 ET 2 : SAUT OBLIGATOIRE
            if (
                (obstacle.variant === 1 || obstacle.variant === 2) &&
                player.position.y < (obstacle.variant === 1 ? 0.95 : 1.9)
            ) {
                endGame("Tu as heurté une barrière !");
                return;
            }
        }

        // TRAIN
        if (
            obstacle.type === "train" &&
            ridingTrain !== obstacle.object &&
rampClimbingTrain === null &&
player.position.y < TRAIN_ROOF_Y - 0.4 &&
            distance > -8 &&
            distance < (obstacle.object.userData.long ? obstacle.object.userData.rear - 0.5 : 2)
        ) {
            endGame("Un train spatial t'a percuté !");
            return;
        }

        // PORTIQUE
        if (
            obstacle.type === "metroGate" &&
            distance > -1.3 &&
            distance < 1.3 &&
            !jumping
        ) {
            endGame("Tu as heurté un portique !");
            return;
        }

        // PORTES
        if (
            obstacle.type === "metroDoor" &&
            distance > -1.5 &&
            distance < 1.5
        ) {
            endGame("Tu es resté devant les portes du métro !");
            return;
        }

        // CÂBLE
        if (
            obstacle.type === "metroCable" &&
            distance > -1.3 &&
            distance < 1.3 &&
            !sliding
        ) {
            endGame("Tu as heurté un câble !");
            return;
        }

        // PANNEAU
        if (
            obstacle.type === "metroSign" &&
            distance > -1.3 &&
            distance < 1.3 &&
            !sliding
        ) {
            endGame("Tu as heurté un panneau !");
            return;
        }
    }

    // RAMASSAGE DES PIÈCES
    if (selectedMode === "lava" && !window.neonDuel) return;
    for (let i = coinObjects.length - 1; i >= 0; i--) {
        const coin = coinObjects[i];

        coin.getWorldPosition(coinWorldPosition);

        if (
            Math.abs(coinWorldPosition.z) < 0.8 &&
            Math.abs(coinWorldPosition.x - player.position.x) < 0.6 &&
            Math.abs(coinWorldPosition.y - (1.3 + player.position.y)) < 1.15
        ) {
            coin.parent.remove(coin);
            coinObjects.splice(i, 1);

            if (selectedMode === "nocoin" || window.neonDuel) {
                endGame("Tu as ramassé une pièce !");
                return;
            }

            coins++;
            neonSfx("coin");
            updateDailyChallengeProgress("coins", 1);
            shopWallet++;
            localStorage.setItem("neonWallet", shopWallet);

            updateShopWallet();
        }
    }
}
// ======================================================
// PIÈCES COSMIQUES
// ======================================================
// GÉOMÉTRIES PARTAGÉES DES PIÈCES
const coinBodyGeometry = new THREE.CylinderGeometry(0.48, 0.48, 0.12, 32);
const coinRingGeometry = new THREE.TorusGeometry(0.43, 0.045, 8, 32);
const coinToothGeometry = new THREE.BoxGeometry(0.07, 0.07, 0.13);
const coinLogoGeometry = new THREE.PlaneGeometry(0.65, 0.65);

// MATÉRIAUX PARTAGÉS
const goldMaterial = new THREE.MeshStandardMaterial({
    color: 0xdba928,
    metalness: 0.55,
    roughness: 0.45
});

const ringMaterial = new THREE.MeshStandardMaterial({
    color: 0xf5cc65,
    metalness: 0.6,
    roughness: 0.4
});

const toothMaterial = new THREE.MeshStandardMaterial({
    color: 0xb98219,
    metalness: 0.5,
    roughness: 0.5
});

const logoMaterial = (() => {
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 256;

    const ctx = canvas.getContext("2d");

    ctx.clearRect(0, 0, 256, 256);
    ctx.font = "bold 110px Arial Black";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#171717";
    ctx.fillText("RS", 128, 128);

    const texture = new THREE.CanvasTexture(canvas);

    return new THREE.MeshBasicMaterial({
        map: texture,
        transparent: true,
        side: THREE.DoubleSide
    });
})();

// NOUVELLE PIÈCE (modèle coin.glb). Tant qu'il n'est pas chargé, l'ancienne pièce est utilisée.
let coinTemplate = null;

new THREE.GLTFLoader().load("coin.glb", gltf => {
    const model = gltf.scene;
    let box = new THREE.Box3().setFromObject(model);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    model.position.sub(center);

    model.traverse(o => {
        if (!o.isMesh) return;
        o.material = simpleMaterial(o.material);
        o.material.emissive.setHex(0x332200);
    });

    // la face de la pièce doit regarder le joueur (axe le plus fin = z)
    const turned = new THREE.Group();
    turned.add(model);
    if (size.y < size.x && size.y < size.z) turned.rotation.x = Math.PI / 2;
    else if (size.x < size.y && size.x < size.z) turned.rotation.y = Math.PI / 2;
    turned.scale.setScalar(1 / Math.max(size.x, size.y, size.z));

    coinTemplate = new THREE.Group();
    coinTemplate.add(turned);
}, undefined, err => console.error("Impossible de charger coin.glb", err));

function createCoin(laneIndex, z, height = 1.3, onTrain = false, train = null) {

    // en No Coin, pas de pièces sur les toits : on ne pourrait pas les éviter
    if (onTrain && selectedMode === "nocoin") return;

    const coin = new THREE.Group();

    if (coinTemplate) {
        coin.add(coinTemplate.clone());
    } else {
        // CORPS DE LA PIÈCE
        const coinBody = new THREE.Mesh(
            coinBodyGeometry,
            goldMaterial
        );

        coinBody.rotation.x = Math.PI / 2;
        coin.add(coinBody);

        // BORDURE EXTÉRIEURE
        const outerRing = new THREE.Mesh(
            coinRingGeometry,
            ringMaterial
        );

        coin.add(outerRing);


        // LOGO RS AVANT
        const frontLogo = new THREE.Mesh(
            coinLogoGeometry,
            logoMaterial
        );

        frontLogo.position.z = 0.066;
        coin.add(frontLogo);

        // LOGO RS ARRIÈRE
        const backLogo = new THREE.Mesh(
            coinLogoGeometry,
            logoMaterial
        );

        backLogo.position.z = -0.066;
        backLogo.rotation.y = Math.PI;
        coin.add(backLogo);
    }

    // POSITION
    coin.userData.onTrain = onTrain;

    if (onTrain && train) {
        // le train est étiré en hauteur : on remet la pièce à la bonne place et on la garde ronde
        height = 3.78 + (height - 3.78) / TRAIN_STRETCH;
        coin.scale.y = 1 / TRAIN_STRETCH;
        coin.scale.x = 1 / TRAIN_LARGEUR;

        coin.position.set(
            0,
            height - train.position.y,
            z - train.position.z
        );

        train.add(coin);

    } else {

        coin.position.set(
            lanePositions[laneIndex],
            height,
            z
        );

        scene.add(coin);
    }

    coinObjects.push(coin);
}

// ======================================================
// LAVE
// ======================================================

function createLavaEnvironment() {
    if (lavaGroup) return;

    lavaGroup = new THREE.Group();

    const lava = new THREE.Mesh(
        new THREE.PlaneGeometry(22, 230),
        new THREE.MeshStandardMaterial({
            color: 0xff3b08,
            emissive: 0xff2600,
            emissiveIntensity: 1.15
        })
    );

    lava.rotation.x = -Math.PI / 2;
    lava.position.set(0, -0.48, -78);
    lavaGroup.add(lava);

    scene.add(lavaGroup);
}

function setLavaVisuals(enabled) {
    createLavaEnvironment();

    normalTrackMeshes.forEach(mesh => {
        mesh.visible = !enabled;
    });

    lavaGroup.visible = enabled;
    // le décor descend pour qu'on se sente en hauteur
    [subwayDecor, stpeteDecor, desertDecor, fallGuysDecor].forEach(d => { d.position.y = enabled ? -4 : 0; });
    if (!enabled) retirerDepart();

    scene.background = new THREE.Color(
        enabled ? 0x260b12 : 0x55baff
    );

    scene.fog.color.set(
        enabled ? 0x3b1010 : 0x55baff
    );
    if (!enabled) applyMapSky();
}
// ======================================================
// PLATEFORMES DE LAVE
// ======================================================

const WAGON_LONG = 12;
const WAGON_PAS = 12.5;          // longueur + petit attelage
const PIECE_ECART = 10;          // distance entre deux pièces (slalom)
const SLALOM = [0, 1, 2, 1];
let voieSure = 1;
let fondLave = 0;                // z du dernier wagon généré
let prochainePiece = 0;
let numeroRangee = 0;
let numeroPiece = 0;
let resteRangees = 3;            // rangées avant que le chemin change de voie
let depuisPiece = 0;             // rangées depuis la dernière pièce à sauter
let chuteLave = false;           // en train de tomber vers la lave
let enRebond = false;            // en l'air après le rebond : les pièces ne tuent pas
let rebondUtilise = false;       // un seul rebond sur la lave par partie
const NIVEAU_LAVE = -0.45;
const REBOND_LAVE = 0.38;        // assez haut pour remonter sur les toits
let enSautAvant = false;         // pour repérer l'instant de l'atterrissage

// ----- départ au sol + rampe vers les toits -----
const RAMPE_BAS = 46, RAMPE_HAUT = 69;   // distance jusqu'au bas et au haut de la rampe
let departLave = null;
let distanceDepart = 0;

function retirerDepart() {
    if (departLave) scene.remove(departLave);
    departLave = null;
}

function creerDepart() {
    retirerDepart();
    departLave = new THREE.Group();
    const blanc = new THREE.MeshBasicMaterial({ color: 0xe8f4ff });
    const boite = (parent, w, h, d, m, x, y, z) => {
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
        mesh.position.set(x, y, z);
        parent.add(mesh);
        return mesh;
    };
    const chevron = (parent, y, z) => [-1, 1].forEach(c => {
        boite(parent, 0.8, 0.04, 0.22, blanc, c * 0.36, y, z).rotation.y = -c * 0.35;
    });
    const longueur = RAMPE_HAUT + 14;
    const milieu = 14 - longueur / 2;
    boite(departLave, 10, 0.3, longueur, mat(0x2a1512), 0, -0.17, milieu);
    lanePositions.forEach(x => [-0.95, 0.95].forEach(e =>
        boite(departLave, 0.14, 0.03, longueur, blanc, x + e, 0, milieu)));
    for (let z = -6; z > -RAMPE_BAS; z -= 7) chevron(departLave, 0.03, z);

    const rampe = new THREE.Group();
    const long = Math.hypot(RAMPE_HAUT - RAMPE_BAS, LAVA_PLATFORM_TOP);
    boite(rampe, 2.5, 0.2, long, mat(0xb9b6bd), 0, -0.1, 0);
    [-1.3, 1.3].forEach(x => boite(rampe, 0.14, 0.3, long, mat(0xffd23f), x, 0.08, 0));
    for (let z = long / 2 - 2; z > -long / 2 + 1; z -= 2.6) chevron(rampe, 0.03, z);
    rampe.position.set(0, LAVA_PLATFORM_TOP / 2, -(RAMPE_BAS + RAMPE_HAUT) / 2);
    rampe.rotation.x = Math.atan2(LAVA_PLATFORM_TOP, RAMPE_HAUT - RAMPE_BAS);
    departLave.add(rampe);
    scene.add(departLave);
}

// hauteur du sol sous le joueur
function hauteurLave() {
    if (distanceDepart >= RAMPE_HAUT) return LAVA_PLATFORM_TOP;
    if (distanceDepart > RAMPE_HAUT - 8 && player.position.y > LAVA_PLATFORM_TOP - 2.5) return LAVA_PLATFORM_TOP;
    if (distanceDepart <= RAMPE_BAS || Math.abs(player.position.x) > 1.6) return 0;
    return LAVA_PLATFORM_TOP * (distanceDepart - RAMPE_BAS) / (RAMPE_HAUT - RAMPE_BAS);
}

let alerteKit = null;
// plaque rouge clignotante + contour jaune sur les wagons qui vont tomber
function creerAlerte() {
    if (!alerteKit) alerteKit = {
        plaque: new THREE.BoxGeometry(2.5, 0.06, WAGON_LONG - 0.4),
        bord: new THREE.BoxGeometry(0.22, 0.16, WAGON_LONG - 0.4),
        rouge: new THREE.MeshBasicMaterial({ color: 0xff1808, transparent: true, opacity: 0.8, fog: false }),
        jaune: new THREE.MeshBasicMaterial({ color: 0xffe600, fog: false })
    };
    const alerte = new THREE.Group();
    alerte.add(new THREE.Mesh(alerteKit.plaque, alerteKit.rouge));
    [-1.25, 1.25].forEach(x => {
        const bord = new THREE.Mesh(alerteKit.bord, alerteKit.jaune);
        bord.position.x = x;
        alerte.add(bord);
    });
    alerte.position.y = LAVA_PLATFORM_TOP + 0.08;
    alerte.visible = false;
    return alerte;
}

// les mêmes trains qu'en No Coin, étirés pour que le toit soit à LAVA_PLATFORM_TOP
function createLavaPlatform(voie, z, fragile) {
    const wagon = new THREE.Group();
    const train = new THREE.Group();
    train.userData = {};
    useSubwayTrain(train);
    const haut = new THREE.Box3().setFromObject(train).max.y;
    if (haut > 0) {
        train.scale.set(1, (LAVA_PLATFORM_TOP + 0.65) / haut, WAGON_LONG / 13);
        train.position.y = -0.65; // les roues trempent dans la lave
    }
    wagon.add(train);
    wagon.position.set(lanePositions[voie], 0, z);
    scene.add(wagon);
    const alerte = fragile ? creerAlerte() : null;
    if (alerte) wagon.add(alerte);
    lavaPlatforms.push({ object: wagon, lane: voie, delai: 70 + Math.random() * 40, fragile: fragile, pieces: [], temps: 0, chute: 0, alerte: alerte });
}

// les pièces sont des pièges : beaucoup hors du chemin, parfois une à sauter dessus
function poserPieces(z, ancienne) {
    const hauteur = LAVA_PLATFORM_TOP + 1.1;
    const saut = Math.ceil(speed * 64 / WAGON_PAS);
    const wagons = lavaPlatforms.slice(-3);
    const piece = (voie, pz) => {
        createCoin(voie, pz, hauteur);
        wagons[voie].pieces.push(coinObjects[coinObjects.length - 1]);
    };
    for (let voie = 0; voie < 3; voie++) {
        if (numeroRangee <= 2 || voie === voieSure || voie === ancienne || Math.random() > 0.8) continue;
        [4, 0, -4].forEach(d => piece(voie, z + d));
    }
    depuisPiece++;
    if (ancienne !== voieSure) {
        piece(voieSure, z + 4);
        piece(ancienne, z - 4);
        depuisPiece = 0;
    } else if (numeroRangee > 4 && resteRangees > saut && depuisPiece > saut + 1 && Math.random() < 0.5) {
        piece(voieSure, z);
        depuisPiece = 0;
    }
}

// une rangée = 3 wagons ; le chemin solide change au hasard
function spawnLavaSegment(z) {
    numeroRangee++;
    const ancienne = voieSure;
    if (--resteRangees <= 0) {
        if (voieSure === 1) {
            voieSure = Math.random() < 0.5 ? 0 : 2;
            // toujours plus long qu'un saut (64 images), pour ne pas sauter les trous du milieu
            resteRangees = Math.ceil(speed * 64 / WAGON_PAS) + 3 + Math.floor(Math.random() * 5);
        } else {
            voieSure = 1;
            resteRangees = 1 + Math.floor(Math.random() * 3);
        }
    }
    for (let voie = 0; voie < 3; voie++) {
        const protege = voie === voieSure || voie === ancienne;
        // le milieu tombe toujours hors chemin ; les côtés laissent parfois un faux refuge
        const tombe = !protege && (voie === 1 || Math.random() < 0.75);
        createLavaPlatform(voie, z, numeroRangee > 3 && tombe);
    }
    poserPieces(z, ancienne);
}

function remplirLave() {
    while (fondLave > -260) {
        fondLave -= WAGON_PAS;
        spawnLavaSegment(fondLave);
    }
}

function resetLavaPlatforms() {
    lavaPlatforms.forEach(item => scene.remove(item.object));
    lavaPlatforms = [];
    retirerDepart();
    if (selectedMode !== "lava") return;

    distanceDepart = 0;
    tempsDansLeVide = 0;
    creerDepart();

    voieSure = 1;
    numeroRangee = 0;
    numeroPiece = 0;
    resteRangees = 4 + Math.floor(Math.random() * 3);
    depuisPiece = 0;
    chuteLave = false;
    enRebond = false;
    rebondUtilise = false;
    enSautAvant = false;
    fondLave = -RAMPE_HAUT + WAGON_PAS / 2;
    prochainePiece = -18; // premières pièces au sol
    // au sol, avant la rampe : des pièces sur les côtés
    [-20, -28, -36].forEach(z => [0, 2].forEach(v => createCoin(v, z, 1.1)));
    remplirLave();
}

function moveLavaPlatforms() {
    if (selectedMode !== "lava") return;

    fondLave += speed;
    prochainePiece += speed;

    const avantMur = distanceDepart < RAMPE_HAUT;
    distanceDepart += speed;
    if (departLave) {
        departLave.position.z = distanceDepart;
        if (distanceDepart > RAMPE_HAUT + 30) retirerDepart();
    }
    // au bout de la rampe : sans elle (ni un saut), on percute les trains
    if (avantMur && distanceDepart >= RAMPE_HAUT && player.position.y < LAVA_PLATFORM_TOP - 1.2) {
        endGame("Tu as percuté un train : prends la rampe !");
    }

    lavaPlatforms = lavaPlatforms.filter(item => {
        const w = item.object;
        w.position.z += speed;

        // il prévient environ 1,8 s avant d'arriver sur toi
        if (item.fragile && (item.temps > 0 || w.position.z + WAGON_LONG / 2 > -speed * item.delai)) {
            item.temps++;
            const x = lanePositions[item.lane];
            // clignote pendant le tremblement, reste allumé pendant la chute
            item.alerte.visible = item.temps >= 38 || item.temps % 14 < 9;
            if (item.temps < 38) {
                w.position.x = x + (Math.random() - 0.5) * 0.45;
                w.position.y = (Math.random() - 0.5) * 0.25;
                w.rotation.z = (Math.random() - 0.5) * 0.12;
            } else if (w.position.y > -9) {
                item.chute += 0.012;
                w.position.x = x;
                w.position.y -= item.chute;
                w.rotation.z += (item.lane === 0 ? 1 : -1) * 0.012;
            }
        }

        // les pièces tombent avec leur wagon
        if (w.position.y < -0.5) item.pieces.forEach(c => {
            c.position.y = LAVA_PLATFORM_TOP + 1.1 + w.position.y;
            c.visible = w.position.y > -6;
        });

        // un wagon tombé disparaît de l'écran, mais son trou reste jusqu'à ce qu'on l'ait dépassé
        if (w.position.y <= -9) w.visible = false;
        if (w.position.z - WAGON_LONG / 2 > 14) {
            scene.remove(w);
            return false;
        }
        return true;
    });

    remplirLave();
    // atterrir dans un trou = chute directe, sans pouvoir ressauter
    if (jumping || toitSousLeJoueur()) tempsDansLeVide = 0;
    else tempsDansLeVide = enSautAvant ? TOLERANCE_VIDE : tempsDansLeVide + 1;
    enSautAvant = jumping;

    // plus de toit sous les pieds : on tombe pour de vrai
    if (!jumping && tempsDansLeVide >= TOLERANCE_VIDE) {
        jumping = true;
        jumpVelocity = 0;
        chuteLave = true;
    }
}

const TOLERANCE_VIDE = 5;   // pas de jeu pendant lesquels on peut encore sauter
let tempsDansLeVide = 0;

// on ne tombe QUE si tous les wagons autour du joueur sont réellement tombés
function toitSousLeJoueur() {
    if (distanceDepart < RAMPE_HAUT + 0.5) return true;
    const autour = lavaPlatforms.filter(item =>
        Math.abs(lanePositions[item.lane] - player.position.x) < 1.9 &&
        Math.abs(item.object.position.z) < WAGON_PAS / 2 + 0.6);
    return autour.length === 0 || autour.some(item => item.object.position.y > -2.2);
}

function isPlayerAboveLavaPlatform() {
    return tempsDansLeVide < TOLERANCE_VIDE;
}
// ======================================================
// GÉNÉRATION
// ======================================================
// =====================================
// OBSTACLES EXCLUSIFS AU MÉTRO
// =====================================

// 1. PORTIQUE À SAUTER
function createMetroGate(lane, z) {
    const obj = new THREE.Group();

    const metal = mat(0x263746);
    const neon = mat(0x00eaff, 0x00eaff, 2);
    const warning = mat(0xff3344, 0xff3344, 1.5);

    for (const side of [-1, 1]) {
        box(0.18, 2.4, 0.2, metal, side * 1.05, 1.2, 0, obj);
        box(0.25, 0.12, 0.3, neon, side * 1.05, 2.4, 0, obj);
    }

    box(2.2, 0.35, 0.25, warning, 0, 1.9, 0, obj);
    box(2.3, 0.08, 0.3, neon, 0, 2.15, 0, obj);

    useSubwayBarrier(obj, subwayObstacles.jumpHigh);

    obj.position.set(lanePositions[lane], 0, z);
    scene.add(obj);

    obstacles.push({
        object: obj,
        type: "metroGate",
        lane
    });
}


// 2. PORTES DE WAGON
function createMetroDoor(lane, z) {
    const obj = new THREE.Group();

    const metal = mat(0x172c42);
    const glass = mat(0x00aaff, 0x00ddff, 1.5);
    const neon = mat(0x00eaff, 0x00eaff, 2);

    box(1.05, 2.8, 0.25, metal, -0.55, 1.4, 0, obj);
    box(1.05, 2.8, 0.25, metal, 0.55, 1.4, 0, obj);

    box(0.85, 2.1, 0.08, glass, -0.55, 1.45, -0.17, obj);
    box(0.85, 2.1, 0.08, glass, 0.55, 1.45, -0.17, obj);

    box(0.08, 2.5, 0.12, neon, 0, 1.4, -0.2, obj);

    obj.position.set(lanePositions[lane], 0, z);
    scene.add(obj);

    obstacles.push({
        object: obj,
        type: "metroDoor",
        lane
    });
}


// 3. CÂBLE À ÉVITER EN GLISSANT
function createMetroCable(lane, z) {
    const obj = new THREE.Group();

    const cable = mat(0xff3344, 0xff3344, 2);
    const support = mat(0x263746);

    for (const side of [-1, 1]) {
        box(0.12, 1.8, 0.12, support, side * 1.05, 3.1, 0, obj);
    }

    box(2.2, 0.15, 0.18, cable, 0, 2.5, 0, obj);

    useSubwayBarrier(obj, subwayObstacles.slide);

    obj.position.set(lanePositions[lane], 0, z);
    scene.add(obj);

    obstacles.push({
        object: obj,
        type: "metroCable",
        lane
    });
}


// 4. PANNEAU SUSPENDU
function createMetroSign(lane, z) {
    const obj = new THREE.Group();

    const frame = mat(0x152b40);
    const neon = mat(0x00eaff, 0x00eaff, 2);

    box(2.1, 0.8, 0.18, frame, 0, 2.7, 0, obj);
    box(1.9, 0.08, 0.2, neon, 0, 3.1, 0, obj);

    for (const side of [-1, 1]) {
        box(0.08, 0.7, 0.12, neon, side * 0.95, 2.7, 0, obj);
    }

    useSubwayBarrier(obj, subwayObstacles.slide);

    obj.position.set(lanePositions[lane], 0, z);
    scene.add(obj);

    obstacles.push({
        object: obj,
        type: "metroSign",
        lane
    });
}


// 5. TRAIN DE MÉTRO
function createMetroTrain(lane, z) {
    const train = new THREE.Group();

    const body = mat(0x172b3d, 0x006688, 0.8);
    const windows = mat(0x55eaff, 0x00aaff, 2);
    const neon = mat(0x00eaff, 0x00eaff, 2);

    box(2.55, 3.4, 13, body, 0, 2, 0, train);

    box(2.48, 0.12, 12.8, neon, 0, 3.74, 0, train);

    box(2.3, 1.1, 0.2, neon, 0, 3, 6.55, train);
    box(1.7, 0.85, 0.12, windows, 0, 2.8, 6.68, train);

    for (let zPos = -5; zPos <= 4; zPos += 3) {
        box(0.08, 1, 1.5, windows, -1.3, 2.8, zPos, train);
        box(0.08, 1, 1.5, windows, 1.3, 2.8, zPos, train);
    }

    train.position.set(lanePositions[lane], 0, z);

    train.userData.wheels = [];
    train.userData.shake = Math.random() * Math.PI * 2;

    useSubwayTrain(train);
    scene.add(train);

    obstacles.push({
        object: train,
        type: "train",
        lane
    });

    return train;
}
// ======================================================
// PARCOURS DIFFICILES : les pièces servent de pièges
// Les écarts sont comptés en images puis multipliés par la vitesse :
// le temps pour réagir reste le même quand le jeu accélère.
// ======================================================
const HARD_PATTERNS = ["coinSlalom", "jumpSlide", "trapRows", "trainTrap"];
let handmadePattern = false;   // vrai : on n'ajoute ni ne retire de pièces à ce parcours

function spawnHardPattern(name) {
    const gap = frames => frames * Math.max(speed, 0.5);
    const coinRow = (lane, z) => { for (const offset of [2, 0, -2]) createCoin(lane, z + offset); };
    const others = lane => [0, 1, 2].filter(l => l !== lane);
    const flip = Math.random() < 0.5;
    const side = l => (flip ? 2 - l : l);
    let z = -110;
    let exit = 1;

    if (name === "coinSlalom") {
        // une seule voie sans pièce par rangée, elle se déplace à chaque fois
        for (const [i, lane] of [1, 0, 1, 2, 1, 0].map(side).entries()) {
            others(lane).forEach(l => coinRow(l, z));
            if (i % 2) createBarrier(others(lane)[0], z - 5, i % 4 === 1 ? 1 : 0);
            exit = lane;
            z -= gap(29);
        }
    } else if (name === "jumpSlide") {
        // tapis de pièces sur les 3 voies jusqu'aux barrières : on saute par-dessus,
        // puis on glisse (bas) pour passer sous les barrières hautes
        for (let i = 0; i < 2; i++) {
            const length = gap(30);   // plus court que le saut : on passe sans toucher
            for (let d = 0; d <= length; d += 2) {
                for (const l of [0, 1, 2]) createCoin(l, z - d);
            }
            z -= gap(40);
            for (const l of [0, 1, 2]) createBarrier(l, z, 0);
            // une seule voie libre : des pièces passent sous les 2 autres barrières
            const free = Math.floor(Math.random() * 3);
            const half = gap(5);
            for (const l of others(free)) {
                for (let d = -half; d <= half; d += 2) createCoin(l, z + d);
            }
            exit = free;
            z -= gap(60);
        }
    } else if (name === "trapRows") {
        // deux voies pleines de pièces, la troisième a une barrière (sauter ou glisser)
        [[1, 1], [0, 0], [1, 1], [2, 0], [1, 2]].forEach(([lane, variant]) => {
            createBarrier(side(lane), z, variant);
            others(side(lane)).forEach(l => coinRow(l, z));
            createBarrier(others(side(lane))[0], z - 5, 1 - variant);
            exit = side(lane);
            z -= gap(44);
        });
    } else if (name === "trainTrap") {
        // deux trains côte à côte, et une pièce à sauter dans la voie libre
        z = -130;
        for (const lane of [1, 0, 1, 2].map(side)) {
            others(lane).forEach(l => {
                const train = createTrain(l, z, false);
                train.userData.speedFactor = 1;
            });
            createBarrier(lane, z, Math.random() < 0.5 ? 0 : 1);
            exit = lane;
            z -= 16 + gap(31);
        }
    }

    noCoinLane = exit;
}

// ======================================================
// NOUVEAUX PARCOURS NO COIN (escalier, faux chemin, yo-yo, couloir de trains, boss)
// Chaque morceau part de la distance z et de la voie libre "lane", et rend la suite.
// ======================================================
// ---------- décor du pattern VOÛTE ----------
let vouteMat = null, voutePilier, vouteArc;

// pièces sur le toit : seulement du décor (on ne peut ni les toucher ni les ramasser)
function decorToit(train, lane) {
    for (let dz = 4; dz >= -4; dz -= 4) {
        createCoin(lane, train.position.z + dz);
        const coin = coinObjects.pop();
        coin.scale.set(1 / TRAIN_LARGEUR, 1 / TRAIN_STRETCH, 1);
        coin.position.set(0, 3.78 + 1.1 / TRAIN_STRETCH - train.position.y, dz);
        train.add(coin);
    }
}

// l'arche à l'entrée : accrochée au train de gauche, elle avance et disparaît avec lui
function decorVoute(train) {
    const demi = Math.abs(train.position.x) * 1.5 + 0.9;
    if (!vouteMat) {
        vouteMat = new THREE.MeshStandardMaterial({ color: 0x3b3f4a, roughness: 0.9 });
        vouteMat.userData.shared = true;
        voutePilier = new THREE.BoxGeometry(1.4, 8, 1.6);
        vouteArc = new THREE.TorusGeometry(demi, 0.75, 8, 32, Math.PI);
        voutePilier.userData.shared = vouteArc.userData.shared = true;
    }
    const arche = new THREE.Group();
    for (const cote of [-1, 1]) {
        const pilier = new THREE.Mesh(voutePilier, vouteMat);
        pilier.position.set(cote * demi, 4, 0);
        arche.add(pilier);
    }
    const arc = new THREE.Mesh(vouteArc, vouteMat);
    arc.position.y = 8;
    arc.scale.y = 0.65;
    arche.add(arc);
    arche.scale.set(1 / train.scale.x, 1 / train.scale.y, 1 / train.scale.z);
    arche.position.set(-train.position.x / train.scale.x, -train.position.y / train.scale.y, 8 / train.scale.z);
    train.add(arche);
}

const NOCOIN_PATTERNS = ["stairs", "fakeWay", "yoyo", "trainCorridor", "voute", "boss", "toits"];

const ncGap = frames => frames * Math.max(speed, 0.5);
const ncCoinRow = (lane, z) => { for (const offset of [2, 0, -2]) createCoin(lane, z + offset); };
const ncNext = lane => lane === 1 ? (Math.random() < 0.5 ? 0 : 2) : 1; // toujours la voie d'à côté

const NC_PARTS = {
    // TOITS : une rampe, puis trois files de wagons collés avec des pièces à contourner
    toits(z, lane, rows) {
        const L = 12; // wagons collés : pas de trou où tomber
        const blitz = window.neonBlitz;
        // blitz : toits plus longs, pour avoir la place des grands arcs
        if (blitz) rows = Math.min(20, Math.ceil(ncGap(170) / L));
        const wagon = (voie, i) => {
            const t = createTrain(voie, z - i * L, i === 0, false);
            t.userData.speedFactor = 1;
            t.userData.convoy = true;
        };
        wagon(lane, 0);
        for (let i = 1; i <= rows; i++) [0, 1, 2].forEach(voie => wagon(voie, i));
        const fin = z - rows * L - 4;
        let dir = lane === 2 ? -1 : 1;
        let rangee = 0;
        for (let cz = z - L - ncGap(24); cz > fin; cz -= ncGap(blitz ? 40 : 30)) {
            if (lane + dir > 2 || lane + dir < 0) dir = -dir;
            lane += dir; // la voie libre se décale d'une file à chaque rangée
            [0, 1, 2].filter(l => l !== lane).forEach(l => {
                // une rangée sur deux : les pièces dessinent un arc de cercle
                const arc = rangee % 2 === 1;
                // blitz : l'arc commence bien plus tôt et finit bien plus tard
                const demi = blitz ? ncGap(14) : 3.5;
                const nombre = blitz ? 13 : 7;
                const points = arc
                    ? Array.from({ length: nombre }, (_, i) => {
                        const angle = Math.PI * i / (nombre - 1);
                        return [demi * Math.cos(angle), 1 + 3.2 * Math.sin(angle)];
                    })
                    : [[2, 1.3], [0, 1.3], [-2, 1.3]];
                for (const [d, h] of points) {
                    createCoin(l, cz + d, TRAIN_ROOF_Y + h);
                    coinObjects[coinObjects.length - 1].userData.toit = true;
                }
            });
            rangee++;
        }
        return { z: fin - 4, lane };
    },
    // sous la voûte : un train de chaque côté, on reste au milieu et on saute les pièces
    voute(z, lane, rows) {
        const debut = z - ncGap(25);
        const paires = Math.ceil(ncGap(95) / 14);
        for (let i = 0; i < paires; i++) {
            [0, 2].forEach(side => {
                const train = createTrain(side, debut - 7 - i * 14, false, false);
                train.userData.speedFactor = 1;
                decorToit(train, side);
                if (i === 0 && side === 0) decorVoute(train);
            });
        }
        for (const d of [ncGap(12), ncGap(88)]) {
            createCoin(1, debut - d);
            createCoin(1, debut - d - 2);
        }
        return { z: debut - paires * 14, lane: 1 };
    },
    // la voie libre monte et descend, rangées serrées
    stairs(z, lane, rows) {
        let dir = lane === 2 ? -1 : 1;
        for (let i = 0; i < rows; i++) {
            if (lane + dir > 2 || lane + dir < 0) dir = -dir;
            lane += dir;
            [0, 1, 2].filter(l => l !== lane).forEach(l => ncCoinRow(l, z));
            z -= ncGap(28);
        }
        return { z, lane };
    },
    // ta voie a l'air libre mais se remplit : la barrière montre le bon chemin
    fakeWay(z, lane, rows) {
        for (let i = 0; i < rows; i++) {
            const good = ncNext(lane), third = 3 - good - lane;
            for (let d = 0; d <= ncGap(30); d += 3) createCoin(third, z - d);
            createBarrier(good, z - ncGap(22), Math.random() < 0.5 ? 0 : 1);
            for (let d = ncGap(18); d <= ncGap(32); d += 2) createCoin(lane, z - d);
            lane = good;
            z -= ncGap(62);
        }
        return { z, lane };
    },
    // sauter, glisser, sauter, glisser, en changeant de voie à chaque fois
    yoyo(z, lane, rows) {
        for (let i = 0; i < rows; i++) {
            lane = ncNext(lane);
            createBarrier(lane, z, i % 2 === 0 ? 1 : 0);
            [0, 1, 2].filter(l => l !== lane).forEach(l => ncCoinRow(l, z));
            z -= ncGap(46);
        }
        return { z, lane };
    },
    // un train d'un côté puis de l'autre, avec une pièce à sauter dans la voie libre
    trainCorridor(z, lane, rows) {
        for (let i = 0; i < rows; i++) {
            const free = ncNext(lane);
            const others = [0, 1, 2].filter(l => l !== free);
            const trainLane = others.includes(lane) ? lane : others[Math.floor(Math.random() * 2)];
            const coinLane = 3 - free - trainLane;
            const train = createTrain(trainLane, z - 8, false, false);
            train.userData.speedFactor = 1;
            for (let d = 0; d <= 15; d += 3) createCoin(coinLane, z - d);
            createCoin(free, z - 8);
            lane = free;
            z -= 16 + ncGap(34);
        }
        return { z, lane };
    },

    // ----- morceaux réservés au boss : serrés, et sans aucune pause -----
    rush(z, lane, rows) {          // escalier très rapide
        let dir = lane === 2 ? -1 : 1;
        for (let i = 0; i < rows; i++) {
            if (lane + dir > 2 || lane + dir < 0) dir = -dir;
            lane += dir;
            [0, 1, 2].filter(l => l !== lane).forEach(l => ncCoinRow(l, z));
            z -= ncGap(21);
        }
        return { z, lane };
    },
    gauntlet(z, lane, rows) {      // la seule voie libre a une barrière : changer + sauter ou glisser
        for (let i = 0; i < rows; i++) {
            lane = ncNext(lane);
            createBarrier(lane, z, Math.random() < 0.5 ? 0 : 1);
            [0, 1, 2].filter(l => l !== lane).forEach(l => ncCoinRow(l, z));
            z -= ncGap(36);
        }
        return { z, lane };
    },
    tunnel(z, lane, rows) {        // deux trains, une seule voie, avec une barrière dedans
        for (let i = 0; i < rows; i++) {
            lane = ncNext(lane);
            [0, 1, 2].filter(l => l !== lane).forEach(l => {
                createTrain(l, z - 8, false, false).userData.speedFactor = 1;
            });
            createBarrier(lane, z - 8, Math.random() < 0.5 ? 0 : 1);
            z -= 16 + ncGap(28);
        }
        return { z, lane };
    }
};

// ---------- PARCOURS « SUBWAY » : lignes, diagonales et arcs de pièces ----------
function spawnSubPattern(name) {
    const pas = ncGap(5);                              // écart entre deux pièces
    const libre = Math.floor(Math.random() * 3);       // No Coin / Blitz : voie gardée sans pièces
    const X = l => lanePositions[l];
    const piece = (x, cz, h = 1.3) => {
        if (selectedMode === "nocoin" && Math.abs(x - X(libre)) < 1.6) return;
        createCoin(1, cz, h);
        coinObjects[coinObjects.length - 1].position.x = x;
    };
    // suite de pièces de (voie de départ) vers (voie d'arrivée), renvoie le z de fin
    const ligne = (de, vers, debut, n = 7) => {
        for (let i = 0; i < n; i++) {
            const t = i / (n - 1);
            piece(X(de) + (X(vers) - X(de)) * (1 - Math.cos(Math.PI * t)) / 2, debut - i * pas);
        }
        return debut - n * pas;
    };
    // barrière avec un arc de pièces qui suit le saut
    const arc = (l, milieu) => {
        createBarrier(l, milieu, 1);
        const demi = ncGap(20);
        for (let i = 0; i < 9; i++) {
            const t = i / 8;
            piece(X(l), milieu + demi - 2 * demi * t, 1.3 + 2.4 * Math.sin(Math.PI * t));
        }
    };
    const loin = ncGap(20);

    // TOUS les parcours commencent par 3 lignes de pièces
    // (même en No Coin : elles sont assez courtes pour être sautées)
    for (let i = 0; i < 6; i++) {
        for (const l of [0, 1, 2]) createCoin(l, -55 - i * pas);
    }
    const z = -55 - 5 * pas - ncGap(45); // le temps de retomber du saut
    let a = z, b;

    if (name === "sub_eventail") {          // du milieu vers les deux côtés
        a = ligne(1, 1, a, 5);
        ligne(1, 0, a);
        b = ligne(1, 2, a);
        ligne(0, 0, b, 5); ligne(2, 2, b, 5);
    } else if (name === "sub_entonnoir") {  // des côtés vers le milieu, puis un arc
        a = ligne(0, 0, a, 5); ligne(2, 2, z, 5);
        ligne(0, 1, a);
        b = ligne(2, 1, a);
        arc(1, b - ncGap(24));
    } else if (name === "sub_diagonale") {  // traverse les 3 voies
        const g = Math.random() < 0.5 ? 0 : 2;
        a = ligne(g, g, a, 5);
        a = ligne(g, 2 - g, a, 11);
        ligne(2 - g, 2 - g, a, 5);
    } else if (name === "sub_serpent") {
        for (const [de, vers] of [[1, 0], [0, 2], [2, 0], [0, 1]]) a = ligne(de, vers, a);
    } else if (name === "sub_double") {     // deux files côte à côte qui changent de place
        const autre = l => (l + 1) % 3;
        let l = Math.floor(Math.random() * 3);
        for (let i = 0; i < 3; i++, l = autre(l)) {
            ligne(l, l, a, 6);
            a = ligne(autre(l), autre(l), a, 6) - loin;
        }
    } else if (name === "sub_arc") {        // ligne, barrière avec arc, ligne
        const l = Math.floor(Math.random() * 3);
        a = ligne(l, l, a, 5);
        arc(l, a - ncGap(20));
        ligne(l, l, a - ncGap(44), 5);
    } else if (name === "sub_trois_arcs") { // 3 barrières de front, 3 arcs
        for (const l of [0, 1, 2]) arc(l, a - ncGap(22));
    } else if (name === "sub_arcs_cotes") { // arcs sur les côtés, ligne au milieu
        arc(0, a - ncGap(22));
        arc(2, a - ncGap(22));
        ligne(1, 1, a, 9);
    } else if (name === "sub_escalier") {   // un arc par voie, l'un après l'autre
        const g = Math.random() < 0.5;
        [0, 1, 2].forEach((l, i) => arc(g ? l : 2 - l, a - ncGap(22) - i * ncGap(48)));
    }
}
const SUB_PATTERNS = ["sub_eventail", "sub_entonnoir", "sub_diagonale", "sub_serpent",
    "sub_double", "sub_arc", "sub_trois_arcs", "sub_arcs_cotes", "sub_escalier"];

// ---------- VOÛTE : une marche de chaque côté (pièces en hauteur) et des pièces au milieu ----------
const MARCHE_H = 1.3, MARCHE_PENTE = 5;

// l'origine est au FOND de la marche, la pente d'entrée est du côté du joueur
function createMarche(lane, z, MARCHE_LONG) {
    const g = new THREE.Group();
    const bloc = (w, h, d, couleur, x, y, cz) => {
        const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(couleur));
        m.position.set(x, y, cz);
        g.add(m);
        return m;
    };
    bloc(2.7, MARCHE_H, MARCHE_LONG, 0x8d8a92, 0, MARCHE_H / 2, MARCHE_LONG / 2);
    bloc(1.9, 0.04, MARCHE_LONG, 0x55535c, 0, MARCHE_H + 0.02, MARCHE_LONG / 2);
    for (const x of [-1.25, 1.25]) bloc(0.18, 0.08, MARCHE_LONG, 0xd8d6de, x, MARCHE_H + 0.04, MARCHE_LONG / 2);
    const pente = bloc(2.7, 0.2, Math.hypot(MARCHE_PENTE, MARCHE_H), 0x77747d, 0, MARCHE_H / 2 - 0.1, MARCHE_LONG + MARCHE_PENTE / 2);
    pente.rotation.x = Math.atan(MARCHE_H / MARCHE_PENTE);
    g.position.set(lanePositions[lane], 0, z);
    g.userData.front = MARCHE_LONG + MARCHE_PENTE;
    g.userData.rear = 0.1;
    g.userData.longueur = MARCHE_LONG;
    scene.add(g);
    obstacles.push({ object: g, type: "marche" });
    return g;
}

// hauteur du sol sous le joueur à cause des marches
function hauteurMarche() {
    let h = 0;
    for (const o of obstacles) {
        if (o.type !== "marche" || Math.abs(o.object.position.x - player.position.x) > 1.45) continue;
        const local = -o.object.position.z;
        const MARCHE_LONG = o.object.userData.longueur;
        if (local >= 0 && local <= MARCHE_LONG) h = MARCHE_H;
        else if (local > MARCHE_LONG && local < MARCHE_LONG + MARCHE_PENTE) {
            h = Math.max(h, MARCHE_H * (MARCHE_LONG + MARCHE_PENTE - local) / MARCHE_PENTE);
        }
    }
    return h;
}

function spawnVoute3() {
    const longueur = ncGap(80);
    const fond = -60 - longueur;
    const coteTrou = Math.random() < 0.5 ? 0 : 2;
    const trou = 2;   // nombre de pièces qui manquent (virgule)
    // positions des pièces : une tous les 3, à partir de l'entrée des marches
    const places = [];
    for (let d = longueur; d > longueur - ncGap(70); d -= 3) places.push(d);
    const centre = Math.round(ncGap(25) / 3);
    const debutTrou = centre - Math.floor(trou / 2);

    for (const voie of [0, 2]) {
        const g = createMarche(voie, fond, longueur);
        places.forEach((d, i) => {
            if (voie === coteTrou && i >= debutTrou && i < debutTrou + trou) return;
            createCoin(voie, fond + d, MARCHE_H + 1.3);
        });
        if (voie === 0) {
            decorVoute(g);
            g.children[g.children.length - 1].position.z = longueur + 1;
        }
    }
    for (const d of places) createCoin(1, fond + d);
}

function spawnNoCoinPattern(name, start = -110) {
    let z = start, lane = noCoinLane;
    const boss = name === "boss";
    const parts = boss
        ? [["rush", 10], ["gauntlet", 8], ["tunnel", 5], ["fakeWay", 4], ["yoyo", 6], ["trainCorridor", 4], ["rush", 12]]
        : [[name, { stairs: 7, fakeWay: 4, yoyo: 6, trainCorridor: 4, voute: 1, toits: 9 }[name]]];
    parts.forEach(([part, rows]) => {
        const end = NC_PARTS[part](z, lane, rows);
        lane = end.lane;
        z = end.z - ncGap(boss ? 10 : 30); // respiration entre deux morceaux (presque aucune pour le boss)
    });
    noCoinLane = lane;
    return z; // fin du parcours
}

// ---------- PATTERN BOSS : à chaque minute (1:00, 2:00, ...), annoncé à l'écran ----------
let nextBossTime = 60, bossRun = 0;
let bossTravel = 0, bossFrom = 0, bossTo = 0; // distance parcourue depuis l'annonce, début et fin du boss

function bossActive() {
    return selectedMode === "nocoin" && bossRun === noCoinStartTime && bossTravel >= bossFrom && bossTravel < bossTo;
}

// zoom et tremblement de l'image pendant le boss, puis retour à la normale
function bossCamera() {
    const view = renderer.domElement;
    const over = !running || gameEnded || bossRun !== noCoinStartTime || bossTravel >= bossTo;
    const on = !over && !paused && bossActive();
    view.style.transition = on ? "" : "transform .4s";
    view.style.transform = on
        ? "translate(" + (Math.random() * 8 - 4).toFixed(1) + "px," + (Math.random() * 6 - 3).toFixed(1) + "px) scale(1.08)"
        : "";
    if (!over) requestAnimationFrame(bossCamera);
}

function showBossWarning() {
    if (!document.getElementById("bossCss")) {
        const css = document.createElement("style");
        css.id = "bossCss";
        css.textContent =
            "#bossWarning{position:fixed;inset:0;z-index:9500;pointer-events:none;display:grid;place-items:start center}" +
            "#bossWarning i{position:absolute;inset:0;background:radial-gradient(circle,transparent 35%,#ff0000b0);animation:bossFlash .5s ease-in-out 6}" +
            "#bossWarning b{position:relative;margin-top:18vh;font:400 clamp(40px,9vw,120px) 'Lilita One',sans-serif;color:#ff2b2b;white-space:nowrap;" +
            "-webkit-text-stroke:3px #000;text-shadow:0 6px 0 #000,0 0 30px #f00;animation:bossShake .12s linear infinite}" +
            "@keyframes bossFlash{0%,100%{opacity:0}50%{opacity:1}}" +
            "@keyframes bossShake{0%,100%{transform:translate(0,0)}25%{transform:translate(-5px,3px) rotate(-1deg)}75%{transform:translate(5px,-3px) rotate(1deg)}}";
        document.head.appendChild(css);
    }
    const box = document.createElement("div");
    box.id = "bossWarning";
    box.innerHTML = "<i></i><b>PATTERN BOSS</b>";
    document.body.appendChild(box);
    setTimeout(() => box.remove(), 3000);
}

// à part pour que duel.js donne le même hasard (donc le même boss) aux deux joueurs
function spawnBoss(start) {
    return spawnNoCoinPattern("boss", start);
}

function checkNoCoinBoss() {
    if (selectedMode !== "nocoin") return; // solo et 1v1
    if (bossRun !== noCoinStartTime) { bossRun = noCoinStartTime; nextBossTime = 60; bossTravel = bossFrom = bossTo = 0; } // nouvelle partie
    bossTravel += speed;
    if (noCoinElapsed < nextBossTime) return;
    nextBossTime = (Math.floor(noCoinElapsed / 60) + 1) * 60;
    showBossWarning();
    // on dégage la route au loin pour que le boss arrive environ 3 s après l'annonce
    for (const o of obstacles.slice()) if (o.object.position.z + extentOf(o).front < -35) removeObstacleNow(o);
    for (const c of coinObjects.slice()) if (!c.userData.onTrain && c.position.z < -35) removeCoinNow(c);
    const start = -Math.max(110, speed * 180);
    const end = spawnBoss(start);
    bossTravel = 0;
    bossFrom = -start - 30; // les effets démarrent juste avant la première rangée
    bossTo = -end;
    bossCamera();
}

function spawnObjects() {
    if (selectedMode === "lava") return; // le mode lave gère ses wagons et ses pièces
    handmadePattern = false;
    const laneIndex = Math.floor(Math.random() * 3);
// =====================================
// PARCOURS EXCLUSIFS AU MÉTRO
// =====================================

if (selectedMode === "metro") {

    const metroPatterns = [
        "gate", "gate",
        "doors",
        "cable", "cable",
        "sign",
        "train", "train"
    ];

    function spawnMetroObstacle(lane, z) {
        const pattern =
            metroPatterns[Math.floor(Math.random() * metroPatterns.length)];

        if (pattern === "gate") createMetroGate(lane, z);
        else if (pattern === "doors") createMetroDoor(lane, z);
        else if (pattern === "cable") createMetroCable(lane, z);
        else if (pattern === "sign") createMetroSign(lane, z);
        else if (pattern === "train") createMetroTrain(lane, z);
    }

    // Deux obstacles sur deux voies différentes
    const lanes = [0, 1, 2].sort(() => Math.random() - 0.5);

    spawnMetroObstacle(lanes[0], -105);
    spawnMetroObstacle(lanes[1], -105);

    // Un obstacle supplémentaire plus loin
    spawnMetroObstacle(
        Math.floor(Math.random() * 3),
        -190
    );

    // Pièces dans la voie restée libre
    if (selectedMode !== "lava") {
        const coinPattern = Math.floor(Math.random() * 5);

if (coinPattern === 0) {
    // Ligne droite
    for (let i = 0; i < 10; i++) {
        createCoin(lanes[2], -55 - i * 3);
    }
}

else if (coinPattern === 1) {
    // Zigzag
    const zigzag = [0, 1, 2, 1, 0, 1, 2, 1];

    zigzag.forEach((lane, i) => {
        createCoin(lane, -55 - i * 3);
    });
}

else if (coinPattern === 2) {
    // Arc
    const heights = [1.3, 2, 2.8, 3.3, 3.5, 3.3, 2.8, 2, 1.3];

    heights.forEach((height, i) => {
        createCoin(lanes[2], -55 - i * 3, height);
    });
}

else if (coinPattern === 3) {
    // Deux lignes parallèles
    for (let i = 0; i < 8; i++) {
        createCoin(lanes[1], -55 - i * 3);
        createCoin(lanes[2], -55 - i * 3);
    }
}

else {
    // Trois lignes
    for (let i = 0; i < 7; i++) {
        for (let lane = 0; lane < 3; lane++) {
            createCoin(lane, -55 - i * 3);
        }
    }
}
    }

    return;
}
    // CHOIX DU PARCOURS
const difficultyLevel = Math.min(1, Math.max(0, (score - 5000) / 45000));

const patterns = [
    "single",

    // enchaînements style "runner"
    "wallGap", "wallGap",
    "stairBarriers",
    "jumpWall",
    "trainRun", "trainRun",
    "zigzagTrains",
    "roofRun", "roofRun",
    "corridor",
    "overUnder", "overUnder",
    "weaveLoop",

    // parcours difficiles (pas en mode lave : ils ont besoin des pièces)
    ...(selectedMode === "lava" ? [] : [...HARD_PATTERNS, ...HARD_PATTERNS, ...HARD_PATTERNS, ...HARD_PATTERNS]),

    // nouveaux parcours, seulement en No Coin (le boss est lancé à chaque minute, voir checkNoCoinBoss)
    ...(selectedMode === "nocoin" ? ["stairs", "fakeWay", "yoyo", "trainCorridor", "voute", "voute", "toits", "toits"] : []),

    ...(selectedMode === "lava" ? [] : SUB_PATTERNS),
    ...(selectedMode === "lava" ? [] : ["voute3", "voute3"]),

    "double",
    "slalom",
    "sequence",
    "mixed",
    "jumps",
    "slides",
    "arc",
    "coinZigzag",

    ...Array(Math.round(difficultyLevel * 1)).fill("complex"),
    ...Array(Math.round(difficultyLevel * 1)).fill("rare")
];
// SANS PIÈCES et BLITZ : plus de parcours faciles, deux fois plus de parcours difficiles
const FACILES = ["single", "double", "jumps", "slides", "arc", "coinZigzag"];
const choix = selectedMode === "nocoin"
    ? [...patterns.filter(p => !FACILES.includes(p)), ...HARD_PATTERNS, ...HARD_PATTERNS, ...SUB_PATTERNS]
    : patterns;
const pattern = window.__forcePattern || choix[Math.floor(Math.random() * choix.length)];
if (SUB_PATTERNS.includes(pattern) || pattern === "sub") {
    handmadePattern = true;
    spawnSubPattern(pattern === "sub" ? SUB_PATTERNS[Math.floor(Math.random() * SUB_PATTERNS.length)] : pattern);
    return;
}
if (pattern === "voute3") {
    handmadePattern = true;
    spawnVoute3();
    return;
}
if (NOCOIN_PATTERNS.includes(pattern)) {
    handmadePattern = true;
    spawnNoCoinPattern(pattern);
    return;
}
if (HARD_PATTERNS.includes(pattern)) {
    handmadePattern = true;
    spawnHardPattern(pattern);
    return;
}
// AJOUT DE PIÈCES DANS LES PARCOURS SANS PIÈCES
if (
    selectedMode !== "lava" &&
    !["single", "double", "jumps", "arc", "coinZigzag", "wallGap", "stairBarriers", "jumpWall", "trainRun", "zigzagTrains", "roofRun", "corridor", "overUnder", "weaveLoop"].includes(pattern) &&
    Math.random() < 0.75
) {
    const coinLane = Math.floor(Math.random() * 3);

    for (let i = 0; i < 7; i++) {
        createCoin(coinLane, -55 - i * 3);
    }
}
// CRÉATION D'UN OBSTACLE ALÉATOIRE
function createRandomObstacle(lane, z) {
    if (Math.random() < 0.55) {
        return createTrain(lane, z);
    } else {
        createBarrier(lane, z);
        return null;
    }
}

// =====================================
// ENCHAÎNEMENTS STYLE "RUNNER" (même obstacles, nouvelles dispositions)
// =====================================
const sbCoinsOn = selectedMode !== "lava";
const sbCoin = (l, z, h) => { if (sbCoinsOn) createCoin(l, z, h); };
const sbLine = (l, z0, n, step = 3, h) => {
    for (let i = 0; i < n; i++) sbCoin(l, z0 - i * step, h);
};
const sbArc = [1.6, 2.4, 2.4, 1.6]; // pièces en arc au-dessus d'une barrière
const sbLanes = [0, 1, 2].sort(() => Math.random() - 0.5);

// MUR DE TRAINS : 2 voies bloquées, 1 libre ; la voie libre change à chaque rangée
if (pattern === "wallGap") {
    const free1 = sbLanes[0];
    const free2 = sbLanes[1];

    [0, 1, 2].filter(l => l !== free1).forEach(l => createTrain(l, -140));
    sbLine(free1, -65, 5);

    [0, 1, 2].filter(l => l !== free2).forEach((l, i) => {
        if (i === 0) createTrain(l, -250);
        else createBarrier(l, -240);
    });
    sbLine(free2, -175, 5);

    return;
}

// ESCALIER DE BARRIÈRES : une barrière par voie, en diagonale, pièces en arc
if (pattern === "stairBarriers") {
    const order = Math.random() < 0.5 ? [0, 1, 2] : [2, 1, 0];

    order.forEach((l, i) => {
        createBarrier(l, -105 - i * 60);
        for (let k = 0; k < 4; k++) {
            sbCoin(l, -90 - i * 60 - k * 5, sbArc[k]);
        }
    });

    return;
}

// MUR DE SAUT : barrières sur les 3 voies, puis mur de trains avec une voie libre
if (pattern === "jumpWall") {
    [0, 1, 2].forEach(l => createBarrier(l, -110));

    for (let k = 0; k < 4; k++) {
        sbCoin(1, -95 - k * 5, sbArc[k]);
    }

    const free = sbLanes[0];
    [0, 1, 2].filter(l => l !== free).forEach(l => createTrain(l, -240));
    sbLine(free, -175, 5);

    return;
}

// COURSE SUR LE TRAIN : pièces sur le toit, puis barrière dans une autre voie
if (pattern === "trainRun") {
    const lane = sbLanes[0];
    const train = createTrain(lane, -155);

    if (sbCoinsOn && train) {
        for (let i = 0; i < 6; i++) {
            createCoin(lane, train.position.z + 5 - i * 2, 5.08, true, train);
        }
    }

    createBarrier(sbLanes[1], -260);
    sbLine(sbLanes[2], -200, 5);

    return;
}

// TRAINS EN ZIGZAG : un train par voie, on slalome de l'une à l'autre
if (pattern === "zigzagTrains") {
    const seq = [sbLanes[0], sbLanes[1], sbLanes[2], sbLanes[1]];

    seq.forEach((l, i) => createTrain(l, -150 - i * 80));

    return;
}

// ----- motifs « toits » et « boucles » -----
// chaîne de trains collés : on monte par la rampe, on court sur les toits, petit saut entre les wagons
const sbChain = (lane, z0, count, withRamp) => {
    const list = [];
    for (let i = 0; i < count; i++) {
        const t = createTrain(lane, z0 - i * 18.5, withRamp && i === 0);
        if (t) { t.userData.speedFactor = 1; list.push(t); }
    }
    return list;
};

// COURSE SUR LES TOITS : rampe, 3 wagons collés couverts de pièces, obstacles dans les autres voies
if (pattern === "roofRun") {
    const lane = sbLanes[0];
    const big = longTrainPart ? createTrain(lane, -150, true, true) : null;
    if (big) big.userData.speedFactor = 1;
    const chain = big ? [] : sbChain(lane, -150, 3, true);

    // trois lignes de pièces tout le long du toit du grand train
    if (big && sbCoinsOn) {
        for (const start of [4, -12, -28]) {
            for (let i = 0; i < 6; i++) createCoin(lane, big.position.z + start - i * 2, 5.08, true, big);
        }
    }

    if (sbCoinsOn) {
        chain.forEach(t => {
            for (let i = 0; i < 6; i++) createCoin(lane, t.position.z + 5 - i * 2, 5.08, true, t);
        });
    }

    createBarrier(sbLanes[1], -165, 1);
    createBarrier(sbLanes[1], -200, 0);
    sbLine(sbLanes[2], -140, 8, 4);
    createBarrier(lane, -250, 1);

    return;
}

// COULOIR : deux murs de trains sur les côtés, parcours d'obstacles dans la voie du milieu
if (pattern === "corridor") {
    sbChain(0, -150, 3, false);
    sbChain(2, -150, 3, false);

    createBarrier(1, -160, 0);
    createBarrier(1, -186, 1);
    createBarrier(1, -212, 0);

    sbLine(1, -170, 3, 3);
    sbLine(1, -196, 3, 3);

    return;
}

// SAUTER / GLISSER EN BOUCLE : des rangées de barrières sur les 3 voies, une basse puis une haute
if (pattern === "overUnder") {
    [1, 0, 1, 0].forEach((variant, i) => {
        const z = -110 - i * 38;
        [0, 1, 2].forEach(l => createBarrier(l, z, variant));

        if (variant === 1) {
            for (let k = 0; k < 4; k++) sbCoin(1, z + 6 - k * 3, sbArc[k]);
        } else {
            sbLine(1, z + 4, 3, 2);
        }
    });

    return;
}

// SLALOM EN BOUCLE : un train par voie, dans l'ordre G-M-D-M-G-M-D, avec des pièces sur le chemin
if (pattern === "weaveLoop") {
    const flip = Math.random() < 0.5;
    const order = [0, 1, 2, 1, 0, 1, 2].map(l => flip ? 2 - l : l);

    order.forEach((lane, i) => {
        const z = -150 - i * 30;
        createTrain(lane, z, false);
        if (i < order.length - 1) sbLine(order[i + 1], z - 15, 3, 2);
    });

    return;
}

// =====================================
// PARCOURS SIMPLE
// =====================================

if (pattern === "single") {
    const trainSpawned = Math.random() < 0.55;
    let spawnedTrain = null;

    if (trainSpawned) {
    spawnedTrain = createTrain(laneIndex, -155);
} else {
    createBarrier(laneIndex, -145);
}

    if (selectedMode === "lava") return;

    if (spawnedTrain) {
    const coinCount = 6;

    for (let i = 0; i < coinCount; i++) {
        const coinZ = spawnedTrain.position.z + 5 - i * 2;

        createCoin(
            laneIndex,
            coinZ,
            5.08,
            true,
            spawnedTrain
        );
    }
}

    const possibleLanes = [0, 1, 2].filter(l => l !== laneIndex);
    const laneA = possibleLanes[0];
    const laneB = possibleLanes[1];

    if (trainSpawned && Math.random() < 0.5) {
        const safeLane = possibleLanes[Math.floor(Math.random() * 2)];

        for (let i = 0; i < 4; i++) {
            createCoin(safeLane, -65 - i * 3);
        }
    }

    const coinPatterns = [0, 1, 1, 1, 1, 1, 2, 3, 3, 3, 4, 4, 5, 5, 6];
    const coinPattern = coinPatterns[Math.floor(Math.random() * coinPatterns.length)];

    if (coinPattern === 0) {
        for (let i = 0; i < 6; i++) {
            createCoin(laneA, -65 - i * 3);
            createCoin(laneB, -65 - i * 3);
        }
    }

    if (coinPattern === 1) {
        const zigzag = [0, 1, 2, 1, 0, 1, 2, 1, 0, 1];

        for (let i = 0; i < zigzag.length; i++) {
            if (zigzag[i] !== laneIndex) {
                createCoin(zigzag[i], -65 - i * 3);
            }
        }
    }

    if (coinPattern === 2) {
        for (let i = 0; i < 9; i++) {
            createCoin(laneA, -65 - i * 3);
            createCoin(laneB, -65 - i * 3);
        }
    }

    if (coinPattern === 3) {
        for (let i = 0; i < 4; i++) {
            createCoin(laneA, -65 - i * 3);
        }

        for (let i = 0; i < 9; i++) {
            createCoin(laneB, -65 - i * 3);
        }
    }

    if (coinPattern === 4) {
        for (let i = 0; i < 8; i++) {
            createCoin(i % 2 === 0 ? laneA : laneB, -65 - i * 3);
        }
    }

    if (coinPattern === 5) {
        for (let i = 0; i < 4; i++) {
            createCoin(laneA, -65 - i * 3);
            createCoin(laneB, -65 - i * 3);
        }

        if (laneIndex !== 1) {
            for (let i = 0; i < 4; i++) {
                createCoin(1, -77 - i * 3);
            }
        }
    }

    if (coinPattern === 6) {
        for (let i = 0; i < 8; i++) {
            createCoin(0, -65 - i * 3);
            createCoin(1, -65 - i * 3);
            createCoin(2, -65 - i * 3);
        }
    }

    return;
}

// =====================================
// MODE LAVE
// =====================================

if (selectedMode === "lava") {
    createBarrier(laneIndex, -105);
    return;
}

// =====================================
// DEUX VOIES BLOQUÉES
// =====================================

if (pattern === "double") {
    const freeLane = laneIndex;
    const blockedLanes = [0, 1, 2].filter(l => l !== freeLane);

    createRandomObstacle(blockedLanes[0], -105);
createRandomObstacle(blockedLanes[1], -205);

    for (let i = 0; i < 5; i++) {
        createCoin(freeLane, -65 - i * 3);
    }

    return;
}

// =====================================
// SLALOM DE TRAINS
// =====================================

if (pattern === "slalom") {
    const firstLane = Math.floor(Math.random() * 3);
    const secondLane = (firstLane + 1) % 3;

    createTrain(firstLane, -155);
    createTrain(secondLane, -250);

    return;
}

// =====================================
// SAUTS EN SÉRIE
// =====================================

if (pattern === "jumps") {
    const lane = Math.floor(Math.random() * 3);

    for (let i = 0; i < 3; i++) {
        createBarrier(lane, -105 - i * 55);
    }

    for (let i = 0; i < 10; i++) {
        createCoin(lane, -85 - i * 7, 2.5);
    }

    return;
}

// =====================================
// VRAIS TUNNELS FUTURISTES
// =====================================



// =====================================
// PIÈCES EN ARC
// =====================================

if (pattern === "arc") {
    const lane = Math.floor(Math.random() * 3);

    const heights = [1.3, 2, 2.8, 3.3, 3.5, 3.3, 2.8, 2, 1.3];

    for (let i = 0; i < heights.length; i++) {
        createCoin(lane, -65 - i * 3, heights[i]);
    }

    return;
}

// =====================================
// PIÈCES EN ZIGZAG
// =====================================

if (pattern === "coinZigzag") {
    const zigzag = [0, 1, 2, 1, 0, 1, 2, 1, 0, 1, 2, 1];

    for (let i = 0; i < zigzag.length; i++) {
        createCoin(zigzag[i], -65 - i * 3);
    }

    return;
}

// =====================================
// COMBINAISON COMPLEXE
// =====================================

if (pattern === "complex") {
    const firstLane = Math.floor(Math.random() * 3);
    const secondLane = (firstLane + 1) % 3;

    createTrain(firstLane, -135);
    createBarrier(secondLane, -245);

    return;
}

// =====================================
// PATTERN RARE
// =====================================

if (pattern === "rare") {
    const firstLane = Math.floor(Math.random() * 3);
    const secondLane = (firstLane + 1) % 3;

    createTrain(firstLane, -135);
    createBarrier(secondLane, -270);

    return;
}

// =====================================
// FAUX PASSAGES
// =====================================

if (pattern === "fakePassage") {
    const firstLane = Math.floor(Math.random() * 3);
    const secondLane = (firstLane + 1) % 3;
    const thirdLane = (firstLane + 2) % 3;

    createTrain(firstLane, -115);
    createTrain(secondLane, -115);

    createTrain(firstLane, -185);
    createBarrier(thirdLane, -185);

    createBarrier(secondLane, -255);
    createTrain(thirdLane, -255);

    return;
}

// =====================================
// LONGUE SÉQUENCE
// =====================================

if (pattern === "longSequence") {
    const startLane = Math.floor(Math.random() * 3);

    const sequence = [
        startLane,
        (startLane + 1) % 3,
        (startLane + 2) % 3,
        startLane,
        (startLane + 1) % 3
    ];

    for (let i = 0; i < sequence.length; i++) {
        createRandomObstacle(
            sequence[i],
            -105 - i * 70
        );
    }

    return;
}

// =====================================
// ENCHAÎNEMENT
// =====================================

if (pattern === "sequence") {
    const firstLane = Math.floor(Math.random() * 3);
    const secondLane = (firstLane + 1) % 3;

    createRandomObstacle(firstLane, -135);
    createRandomObstacle(secondLane, -270);

    return;
}

// =====================================
// ENCHAÎNEMENTS DE GLISSADES
// =====================================

if (pattern === "slides") {
    const lane = Math.floor(Math.random() * 3);

    for (let i = 0; i < 3; i++) {
        createBarrier(lane, -105 - i * 65);
    }

    return;
}

// =====================================
// PARCOURS MIXTE
// =====================================

if (pattern === "mixed") {
    const firstLane = Math.floor(Math.random() * 3);
    const secondLane = (firstLane + 2) % 3;

    createTrain(firstLane, -135);
    createBarrier(secondLane, -270);

    return;
}
    if (pattern === "tunnel") {
    const lane = Math.floor(Math.random() * 3);
    createTunnel(lane, -100);
    return;
}
    }
// ======================================================
// MODES
// ======================================================

function selectMode(mode, button) {
    window.neonBlitz = mode === "blitz";
    selectedMode = mode === "blitz" ? "nocoin" : mode;

    document.querySelectorAll(".mode-buttons button").forEach(b => {
        b.classList.remove("active");
    });

    if (button) button.classList.add("active");

    const descriptions = {
        blitz: "⚡ Vitesse maximale dès le départ !\n🚫🪙 Ne touche aucune pièce !\n🚆 Évite les trains et les barrières.",
        classic: "🚆 Évite les trains et les barrières.\n⬆️ Saute par-dessus les obstacles.\n🏃 Glisse pour éviter les obstacles en hauteur.\n🪙 Ramasse les pièces et bats ton record !",
        nocoin: "🚫🪙 Ne touche aucune pièce !\n🚆 Évite les trains et les barrières.\n🏃 Concentre-toi sur les obstacles !",
        lava: "🌋 La voie est devenue de la lave !\n🚃 Les wagons qui tremblent vont tomber : change de voie !\n🚫🪙 Ne touche aucune pièce !\n🏃 Évite de tomber dans la lave !",
        metro: "🚇 Bienvenue dans le métro !\n🚆 Attention aux trains qui arrivent !\n⚠️ Évite les obstacles sur les rails.\n🏃 Survis le plus longtemps possible !"
    };

    const description = document.getElementById("modeDescription");

    if (description) {
        description.style.whiteSpace = "pre-line";
        description.textContent = descriptions[mode] || descriptions.classic;
    }
}

window.selectMode = selectMode;

// ======================================================
// DIFFICULTÉ
// ======================================================

window.setDifficulty = function(level, button) {
    difficulty = level;
window.difficulty = level;
    console.log("DIFFICULTÉ SÉLECTIONNÉE :", difficulty);
    document.querySelectorAll(".difficulty-buttons button").forEach(b => {
        b.classList.remove("active");
    });

    if (button) button.classList.add("active");

    applyDifficultySettings(true);
    updateTrophyCounter();
};
console.log("SETDIFFICULTY DISPONIBLE :", typeof window.setDifficulty);
// ======================================================
// COMMANDES
// ======================================================

function neonSfx(name, pan) {
    if (window.NeonAudio) window.NeonAudio.sfx(name, pan);
}

function moveLeft() {
    if (!running || paused) return;

    const before = lane;
    lane = Math.max(0, lane - 1);
    targetX = lanePositions[lane];

    if (lane !== before) neonSfx("swish", -0.7);
}

function moveRight() {
    if (!running || paused) return;

    const before = lane;
    lane = Math.min(2, lane + 1);
    targetX = lanePositions[lane];

    if (lane !== before) neonSfx("swish", 0.7);
}

function jump() {
    if (!running || paused) return;

    if (jumping && !ridingTrain && graceToit <= 0) {
        // pas de saut en l’air, mais après une glissade on le garde pour l’atterrissage
        if (sliding) sautEnAttente = true;
        return;
    }
    // en lave : pas de rebond si on vient d'atterrir au-dessus d'un trou
    if (selectedMode === "lava" && !jumping && enSautAvant && !toitSousLeJoueur()) return;
    sautEnAttente = false;
    graceToit = 0;

    ridingTrain = null;
    rampClimbingTrain = null;
    sliding = false;
    slideTimer = 0;

    player.scale.y = 1;

    jumping = true;
    jumpVelocity = JUMP_VELOCITY;
    neonSfx("jump");
}

function slide() {
    if (!running || paused) return;
    sautEnAttente = false;

    if (jumping) {
        jumpVelocity = -0.38;
        sliding = true;
        slideTimer = 50;
        neonSfx("slide");
        return;
    }

    sliding = true;
    slideTimer = 50;
    neonSfx("slide");
}

window.addEventListener("keydown", e => {
    if (window.NeonSettings && window.NeonSettings.isOpen()) return;

    const key = e.key.toLowerCase();
    const action = window.NeonSettings ? window.NeonSettings.actionFor(e) : null;
    const typing = e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName);

    if (running && !typing && (action || ["arrowleft", "arrowright", "arrowup", "arrowdown", " "].includes(key))) {
        e.preventDefault();
    }

    if (typing) return;

    if (action === "left") moveLeft();
    else if (action === "right") moveRight();
    else if (action === "jump") jump();
    else if (action === "slide") slide();
    else if (action === "pause") pauseGame();
});// ======================================================
// COLLISIONS
// ======================================================

function checkCollisions() {

    for (const obstacle of obstacles) {
        const distance = obstacle.object.position.z;
        const pas = speed; // distance parcourue en une image

        const sameLane =
            Math.abs(obstacle.object.position.x - player.position.x) < 1.25;

        if (!sameLane) continue;

        // déjà utilisée pour rebondir : on ne peut plus la percuter
        if (obstacle.bounced) continue;

        // REBOND : on retombe sur une barrière à sauter
        // (zone plus large que celle du choc, en longueur comme en hauteur)
        if (
            obstacle.type === "barrier" &&
            (obstacle.variant === 1 || obstacle.variant === 2) &&
            jumping &&
            jumpVelocity < 0 &&
            distance > -1.8 &&
            distance < Math.max(1.8, pas - 1.2)
        ) {
            const top = obstacle.variant === 1 ? 0.95 : 1.9;

            if (
                player.position.y >= top - 0.6 &&
                player.position.y <= top + 0.8
            ) {
                obstacle.bounced = true;
                player.position.y = Math.max(player.position.y, top);
                jumpVelocity = BARRIER_BOUNCE;
                sliding = false;
                slideTimer = 0;
                player.scale.y = 1;
                sautEnAttente = false;
                neonSfx("jump");
                continue;
            }
        }

        // BARRIÈRES
        if (
            obstacle.type === "barrier" &&
            distance > -1.3 &&
            distance < Math.max(1.3, pas - 1.3)
        ) {
            // VARIANTE 0 : BARRIÈRE SUSPENDUE
            // (un saut depuis le sol monte à 3 au maximum ; depuis un train on passe par-dessus)
            if (obstacle.variant === 0 && !sliding && player.position.y < 3.4) {
                endGame("Tu as heurté une barrière !");
                return;
            }

            // VARIANTES 1 ET 2 : SAUT OBLIGATOIRE
            if (
                (obstacle.variant === 1 || obstacle.variant === 2) &&
                player.position.y < (obstacle.variant === 1 ? 0.95 : 1.9)
            ) {
                endGame("Tu as heurté une barrière !");
                return;
            }
        }

        // TRAIN
        if (
            obstacle.type === "train" &&
            ridingTrain !== obstacle.object &&
            rampClimbingTrain === null &&
            player.position.y < TRAIN_ROOF_Y - 0.4 &&
            distance > -8 &&
            distance < (obstacle.object.userData.long ? obstacle.object.userData.rear - 0.5 : 8)
        ) {
            endGame("Un train spatial t'a percuté !");
            return;
        }

        // PORTIQUE
        if (
            obstacle.type === "metroGate" &&
            distance > -1.3 &&
            distance < Math.max(1.3, pas - 1.3) &&
            !jumping
        ) {
            endGame("Tu as heurté un portique !");
            return;
        }

        // PORTES
        if (
            obstacle.type === "metroDoor" &&
            distance > -1.5 &&
            distance < Math.max(1.5, pas - 1.5)
        ) {
            endGame("Tu es resté devant les portes du métro !");
            return;
        }

        // CÂBLE
        if (
            obstacle.type === "metroCable" &&
            distance > -1.3 &&
            distance < Math.max(1.3, pas - 1.3) &&
            !sliding
        ) {
            endGame("Tu as heurté un câble !");
            return;
        }

        // PANNEAU
        if (
            obstacle.type === "metroSign" &&
            distance > -1.3 &&
            distance < Math.max(1.3, pas - 1.3) &&
            !sliding
        ) {
            endGame("Tu as heurté un panneau !");
            return;
        }
    }

    // RAMASSAGE DES PIÈCES
    const lave = selectedMode === "lava"; // en lave : hitbox des pièces plus petite
    for (let i = coinObjects.length - 1; i >= 0; i--) {
        const coin = coinObjects[i];

        coin.getWorldPosition(coinWorldPosition);

        if (
            coinWorldPosition.z > -(lave ? 0.45 : 0.8) &&
            coinWorldPosition.z < Math.max(lave ? 0.45 : 0.8, speed - (lave ? 0.45 : 0.8)) &&
            Math.abs(coinWorldPosition.x - player.position.x) < (lave ? 0.45 : 0.6) &&
            Math.abs(coinWorldPosition.y - (1.3 + player.position.y)) < (lave ? 1 : 1.15)
        ) {
            coin.parent.remove(coin);
            coinObjects.splice(i, 1);

            if ((selectedMode === "nocoin" || selectedMode === "lava" || window.neonDuel) &&
                !(selectedMode === "lava" && (chuteLave || enRebond))) {
                endGame("Tu as ramassé une pièce !");
                return;
            }

            coins++;
            neonSfx("coin");
            updateDailyChallengeProgress("coins", 1);
            shopWallet++;
            localStorage.setItem("neonWallet", shopWallet);

            updateShopWallet();
        }
    }
}
// ======================================================
// SYSTÈME DE DIAMANTS
// ======================================================

function checkDiamondMilestones() {
    const reachedMilestones = Math.floor(score / 3000);

    if (reachedMilestones <= diamondMilestones) return;

    const newMilestones = reachedMilestones - diamondMilestones;
    const earned = newMilestones * 2;

    diamondMilestones = reachedMilestones;

    shopDiamonds += earned;
    for (let i = 0; i < newMilestones; i++) window.neonDiamants.gagner("course", "", 2);

    localStorage.setItem("neonDiamonds", shopDiamonds);

    updateShopWallet();

    showDiamondMessage(earned);
}

function showDiamondMessage(amount) {
    const message = document.getElementById("diamondRewardMessage");

    if (!message) return;

    message.textContent =
        "💎 VOUS AVEZ GAGNÉ " + amount + " DIAMANTS !";

    message.style.opacity = "1";

    clearTimeout(window.neonDiamondMessageTimer);

    window.neonDiamondMessageTimer = setTimeout(() => {
        message.style.opacity = "0";
    }, 2500);
}

// ======================================================
// ANIMATION DU PERSONNAGE
// ======================================================

function animateRunner() {
    const movement = frame * 0.14;
    const swing = Math.sin(movement);
    const bounce = Math.abs(Math.sin(movement * 2));

    // ANIMATION DU NINJA
    if (equippedSkin === "ninja" || equippedSkin === "kareem" || equippedSkin === "tricky" || equippedSkin === "squelette" || equippedSkin === "skull" || equippedSkin === "jake") {
        const ninja = player.userData.ninja;
        if (ninja) {
            const model = ninja.model;
            model.rotation.set(0, 0, 0);
            model.position.set(0, 0, 0);

            if (sliding) {
                ninja.slide(1 - slideTimer / 50);
            } else if (jumping) {
                const start = JUMP_VELOCITY;
                ninja.jump((start - jumpVelocity) / (2 * start));
            } else {
                ninja.run(frame * Math.PI / 12); // un cycle = 0,4 s
            }
        }
        animateCape();
        return;
    }

    // ANIMATION DES MODÈLES GLB
    if (
    equippedSkin === "street_king" ||
    equippedSkin === "astronaut" ||
        equippedSkin === "culprit" ||
        equippedSkin === "cooker" ||
        equippedSkin === "shella" ||
    equippedSkin === "default"
) {
        const skinKey =
    equippedSkin === "street_king" ? "streetKing" :
    equippedSkin === "astronaut" ? "astronaut" :
    equippedSkin === "culprit" ? "culprit" :
    equippedSkin === "cooker" ? "cooker" :
    equippedSkin === "shella" ? "shella" :
    "jacko";

        const model = player.userData[skinKey + "Model"];
        const bones = player.userData[skinKey + "Bones"];

        if (model) {

            model.position.y = bounce * 0.055;

            if (bones) {
                const run = swing * 0.55;
                const armSwing = -swing * 0.65;

                // BRAS GAUCHE
if (bones.upperArmL) {
    const base = bones.upperArmL.userData.baseRotation;
    bones.upperArmL.rotation.set(
        base.x + swing * 0.65,
        base.y,
        base.z
    );
}

// BRAS DROIT
if (bones.upperArmR) {
    const base = bones.upperArmR.userData.baseRotation;
    bones.upperArmR.rotation.set(
        base.x - swing * 0.65,
        base.y,
        base.z
    );
}

                // JAMBES
                if (bones.upperLegL) {
                    bones.upperLegL.rotation.x = -run;
                }

                if (bones.upperLegR) {
                    bones.upperLegR.rotation.x = run;
                }

                if (bones.lowerLegL) {
                    bones.lowerLegL.rotation.x = Math.max(0, run) * 0.8;
                }

                if (bones.lowerLegR) {
                    bones.lowerLegR.rotation.x = Math.max(0, -run) * 0.8;
                }
            }

            // SAUT
            if (jumping) {
                model.rotation.x = -0.12;
                model.position.y = bounce * 0.055;
                model.position.z = 0;
            }

            // ROULADE
            else if (sliding) {
                const progress = 1 - slideTimer / 50;
                const angle = progress * Math.PI * 2;

                model.rotation.x = angle;

                model.position.y = 1.5 - 1.5 * Math.cos(angle);
                model.position.z = -1.5 * Math.sin(angle);
            }

            // COURSE
            else {
                model.rotation.x = 0.035 + swing * 0.025;
                model.rotation.z = swing * 0.025;

                model.position.y = bounce * 0.055;
                model.position.z = 0;
            }
        }

        animateCape();
        return;
    }

    // ANIMATION DU PERSONNAGE CLASSIQUE
    if (!jumping && !sliding) {

        // BALANCEMENT DES BRAS
        playerParts.arms.forEach((arm, i) => {
            const direction = i === 0 ? 1 : -1;

            arm.rotation.x = swing * 0.65 * direction;
            arm.rotation.z = direction * 0.08;

            arm.userData.elbow.rotation.x =
                Math.max(0, -swing * direction) * 0.65;
        });

        // MOUVEMENT DES JAMBES
        playerParts.legs.forEach((leg, i) => {
            const direction = i === 0 ? -1 : 1;

            leg.rotation.x = swing * 0.65 * direction;

            leg.userData.knee.rotation.x =
                Math.max(0, swing * direction) * 0.9;
        });

        // MOUVEMENT DU TORSE
        playerParts.body.position.y = 1.75 + bounce * 0.055;
        playerParts.body.rotation.x = 0.035 + swing * 0.025;
        playerParts.body.rotation.z = swing * 0.025;

        // MOUVEMENT DE LA TÊTE
        playerParts.head.rotation.x = -0.025 + bounce * 0.025;
        playerParts.head.rotation.z = -swing * 0.025;
    }

    // SAUT DU PERSONNAGE CLASSIQUE
    if (jumping) {
        playerParts.arms.forEach(arm => {
            arm.rotation.x = -0.8;
            arm.rotation.z = 0;
            arm.userData.elbow.rotation.x = -0.35;
        });

        playerParts.legs[0].rotation.x = 0.4;
        playerParts.legs[1].rotation.x = -0.4;

        playerParts.body.rotation.x = -0.12;
    }

    // GLISSADE DU PERSONNAGE CLASSIQUE
    if (sliding) {
        playerParts.arms.forEach(arm => {
            arm.rotation.x = 0.7;
            arm.rotation.z = 0;
        });

        playerParts.legs.forEach(leg => {
            leg.rotation.x = -0.5;
        });

        playerParts.body.rotation.x = 0.45;
    }

    animateCape();
}

// ======================================================
// DÉFILEMENT DU DÉCOR
// ======================================================

function moveEnvironment() {
    // DÉFILEMENT DES PORTIQUES DU MÉTRO
if (selectedMode !== "lava") {
    movingMetroDecor.forEach(arch => {
        arch.position.z += speed;

        if (arch.position.z > 20) {
            arch.position.z -= 200;
        }
    });
}
    // les traverses sont espacées de 2 : il suffit de décaler le bloc et de le ramener en arrière
    movingSleepers.forEach(group => {
        group.position.z += speed;

        if (group.position.z >= 2) {
            group.position.z -= 2 * Math.floor(group.position.z / 2);
        }
    });

    movingStars.forEach(star => {
        star.position.z += speed * 0.3;

        if (star.position.z > 20) {
            star.position.z -= 260;
        }
    });

        movingAliens.forEach(ship => {
        ship.position.x += ship.userData.direction || 0.08;
        ship.position.y += Math.sin(frame * 0.025 + ship.position.z) * 0.015;
        ship.rotation.z = Math.sin(frame * 0.02 + ship.position.z) * 0.04;

        if (ship.position.x > 75) {
            ship.position.x = -75;
            ship.position.z = -40 - Math.random() * 180;
        }
    });

        // DÉFILEMENT DES LAMPADAIRES
    movingStreetLamps.forEach(lamp => {
        lamp.position.z += speed;

        if (lamp.position.z > 20) {
            lamp.position.z -= 240;
        }
    });

    // DÉFILEMENT DES MURS
    streetWalls.forEach(wall => {
        wall.position.z += speed;

        if (wall.position.z > 20) {
            wall.position.z -= 240;
        }
    });

    // DÉFILEMENT DES GRAFFITIS
    movingGraffiti.forEach(graffiti => {
        graffiti.position.z += speed;

        if (graffiti.position.z > 20) {
            graffiti.position.z -= 240;
        }
    });
// DÉFILEMENT DES IMMEUBLES
movingBuildings.forEach(building => {
    building.position.z += speed;

    if (building.position.z > 20) {
        building.position.z -= 240;
    }
});
    movingClouds.forEach(cloud => {
    cloud.position.z += speed * 0.25;

    if (cloud.position.z > 30) {
        cloud.position.z = -270;
    }
});
    movingBirds.forEach((bird, index) => {
    bird.position.z += speed * 0.5;
    bird.position.x += Math.sin(frame * 0.02 + index) * 0.015;

    if (bird.position.z > 25) {
        bird.position.z = -240;
        bird.position.x = (Math.random() - 0.5) * 35;
    }

    bird.rotation.z = Math.sin(frame * 0.08 + index) * 0.08;
});
    if (selectedMap === "fallguys") updateFallGuysDecor();
    if (selectedMap === "subway") updateSubwayDecor();
    if (selectedMap === "stpete") updateStpeteDecor();
    // DÉFILEMENT DU DÉCOR DÉSERT
if (selectedMap === "desert") {
    desertDecor.children.forEach(object => {
        object.position.z += speed;

        if (object.position.z > 20) {
            object.position.z -= 450;
        }
    });
}
    }
// ======================================================
// OBSTACLES ET TRAINS
// ======================================================

function moveObstacles() {
    obstacles.forEach(obstacle => {

        if (obstacle.type === "train") {

    const isRampTrain = obstacle.object.userData.hasRamp === true;

    // LES TRAINS AVEC RAMPE RESTENT STATIONNÉS
    obstacle.object.position.z += speed * (obstacle.object.userData.speedFactor || (isRampTrain ? 1 : 1.8));

    if (!isRampTrain) {

        // ANIMATION DES ROUES DES TRAINS NORMAUX
        const wheels = obstacle.object.userData.wheels || [];

        wheels.forEach(wheel => {
            wheel.rotation.x += speed * 0.15;
        });

        // VIBRATIONS DES TRAINS NORMAUX
        obstacle.object.position.y =
            Math.sin(frame * 0.25 + obstacle.object.userData.shake) * 0.025;

    } else {
        obstacle.object.position.y = 0;
    }

} else {
    obstacle.object.position.z += speed;
}

            
    });

    obstacles = obstacles.filter(obstacle => {
        if (obstacle.object.position.z >
            (obstacle.object.userData.long ? 20 + obstacle.object.userData.rear : 20)) {
            scene.remove(obstacle.object);
            return false;
        }

        return true;
    });
}
coinObjects = coinObjects.filter(coin => {
    const worldPosition = new THREE.Vector3();
    coin.getWorldPosition(worldPosition);

    if (worldPosition.z > 18) {
        if (coin.parent) {
            coin.parent.remove(coin);
        }
        return false;
    }

    return true;
});
// ======================================================
// HUD
// ======================================================

let _hudEls = null;
const _hudLast = {};

function updateHUD() {
    if (!_hudEls) {
        _hudEls = {
            distance: document.getElementById("distance"),
            coins: document.getElementById("coins"),
            best: document.getElementById("best"),
            gameCoins: document.getElementById("gameCoinCount")
        };
    }

    const values = { distance: Math.floor(distanceRun), coins, best, gameCoins: coins };

    for (const key in values) {
        const el = _hudEls[key];
        if (el && _hudLast[key] !== values[key]) {
            el.textContent = values[key];
            _hudLast[key] = values[key];
        }
    }
}

// ======================================================
// GAME OVER
// ======================================================

function endGame(reason) {
    if (gameEnded) return;

   gameEnded = true;
neonSfx("crash");
if (window.NeonAudio) window.NeonAudio.setMode("menu");
running = false;
paused = false;

stopNoCoinTimer();
// XP gagnée à la fin de la partie
addPassXP(10 + Math.floor(score / 100));
saveDistanceRecord().catch(console.error);
saveScoreToSupabase().catch(error => {
    console.error("Erreur lors de la sauvegarde :", error);
});
    if (score > best) {
    best = score;
    localStorage.setItem("neonBest_" + difficulty, best);
}

    const gameOver = document.getElementById("gameOver");

    const title = document.getElementById("gameOverTitle");
    const reasonElement = document.getElementById("gameOverReason");
    const finalScore = document.getElementById("finalScore");
    const finalCoins = document.getElementById("finalCoins");

    if (title) title.textContent = "GAME OVER";
    if (reasonElement) reasonElement.textContent = reason;
    if (finalScore) finalScore.textContent = score;
    if (finalCoins) finalCoins.textContent = coins;

    if (gameOver) gameOver.classList.remove("hidden");

    updateHUD();
}
// ======================================================
// SAUVEGARDE DU SCORE DANS SUPABASE
// ======================================================

// record de mètres, un par mode : Blitz, Normal (sans pièces) et Lave
async function saveDistanceRecord() {
    const pseudo = localStorage.getItem("neonPlayerPseudo");
    if (!supabaseClient || !pseudo || pseudo.trim() === "" || pseudo === "TON_PSEUDO") return;
    if (window.neonDuel || (selectedMode !== "nocoin" && selectedMode !== "lava")) return;
    const mode = window.neonBlitz ? "m_blitz" : selectedMode === "lava" ? "m_lave" : "m_normal";
    const meters = Math.floor(distanceRun);
    const level = window.difficulty || difficulty;
    const old = await supabaseClient.from("neon_scores").select("score")
        .eq("player_pseudo", pseudo).eq("game_mode", mode);
    if (old.error) return console.error("Record de mètres :", old.error);
    if (old.data.some(s => Number(s.score) >= meters)) return;
    const res = await supabaseClient.from("neon_scores").insert([{
        player_pseudo: pseudo, score: meters, coins: 0, game_mode: mode, difficulty: level, time_seconds: null
    }]);
    if (res.error) console.error("Record de mètres :", res.error);
}

async function saveScoreToSupabase() {

    const pseudo = localStorage.getItem("neonPlayerPseudo");

    if (!pseudo || pseudo.trim() === "" || pseudo === "TON_PSEUDO") {
        console.warn("Pseudo invalide : score non enregistré.");
        return;
    }

    if (!supabaseClient) {
        console.warn("Supabase n'est pas connecté !");
        return;
    }

    const mode = window.neonBlitz ? "blitz" : (selectedMode || "classic");
    const currentDifficulty = window.difficulty || difficulty;
    const newScore = Math.floor(score);

    const newTime = mode === "nocoin" || mode === "blitz"
        ? Number(noCoinElapsed.toFixed(2))
        : null;

    const { data: previousScores, error: fetchError } =
        await supabaseClient
            .from("neon_scores")
.select("score, time_seconds")
.eq("player_pseudo", pseudo)
.eq("game_mode", mode)
.eq("difficulty", currentDifficulty);

    if (fetchError) {
        console.error("Erreur récupération record :", fetchError);
        return;
    }

    if (previousScores && previousScores.length > 0) {

        if (mode === "nocoin" || mode === "blitz") {

            const validTimes = previousScores
                .map(s => Number(s.time_seconds))
                .filter(t => Number.isFinite(t) && t > 0);

            const bestTime = validTimes.length
                ? Math.max(...validTimes)
                : 0;

            if (newTime <= bestTime) {
                console.log("Pas de nouveau record No Coin.");
                return;
            }

        } else {

            const bestScore = Math.max(
                ...previousScores.map(s => Number(s.score))
            );

            if (newScore < bestScore) {
    console.log("Pas de nouveau record classique.");
    return;
}
        }
    }
console.log("DIFFICULTÉ ENREGISTRÉE :", difficulty, window.difficulty);
    const { error: insertError } = await supabaseClient
        .from("neon_scores")
        .insert([{
    player_pseudo: pseudo,
    score: newScore,
    coins: Math.floor(coins),
    game_mode: mode,
    difficulty: currentDifficulty,
    time_seconds: newTime
}]);

    if (insertError) {
        console.error("Erreur sauvegarde du record :", insertError);
    } else {
        console.log("🏆 NOUVEAU RECORD ENREGISTRÉ !");
    }
}
// ======================================================
// BOUCLE PRINCIPALE
// ======================================================
const coinWorldPosition = new THREE.Vector3();

function moveCoins() {

    for (let i = coinObjects.length - 1; i >= 0; i--) {

        const coin = coinObjects[i];

        if (!coin.userData.onTrain) {
            coin.position.z += speed;
        }

        coin.rotation.y += 0.08;

        coin.getWorldPosition(coinWorldPosition);

        if (coinWorldPosition.z > 18) {

            if (coin.parent) {
                coin.parent.remove(coin);
            }

            coinObjects.splice(i, 1);
        }
    }
}
// ======================================================
// APPARITION DES OBSTACLES (par distance, sans chevauchement)
// ======================================================
function extentOf(obstacle) {
    const u = obstacle.object.userData;
    if (obstacle.type === "marche") return { front: u.front, rear: u.rear };
    if (obstacle.type === "train") return { front: u.front || 6.8, rear: u.rear || 6.8 };
    return { front: 1.6, rear: 1.6 };
}

function removeObstacleNow(obstacle) {
    scene.remove(obstacle.object);
    const i = obstacles.indexOf(obstacle);
    if (i >= 0) obstacles.splice(i, 1);
}

function removeCoinNow(coin) {
    if (coin.parent) coin.parent.remove(coin);
    const i = coinObjects.indexOf(coin);
    if (i >= 0) coinObjects.splice(i, 1);
}

function getFarthestRearZ() {
    let far = Infinity;
    for (const o of obstacles) far = Math.min(far, o.object.position.z - extentOf(o).rear);
    for (const c of coinObjects) if (!c.userData.onTrain) far = Math.min(far, c.position.z - 0.6);
    return far;
}

// PIÈCES EN PLUS : des lignes dans les voies libres du nouveau motif
function addExtraCoins(oStart, cStart) {
    if (selectedMode === "lava") return;
    const zs = obstacles.slice(oStart).map(o => o.object.position.z).concat(
        coinObjects.slice(cStart).filter(c => !c.userData.onTrain).map(c => c.position.z));
    if (!zs.length) return;
    const near = Math.max(...zs), far = Math.min(...zs);

    function free(lane, z) {
        const x = lanePositions[lane];
        return !obstacles.some(o => {
            const e = extentOf(o), dz = z - o.object.position.z;
            return Math.abs(o.object.position.x - x) < 1.6 && dz > -(e.rear + 3) && dz < e.front + 3;
        }) && !coinObjects.some(c => !c.userData.onTrain &&
            Math.abs(c.position.x - x) < 1 && Math.abs(c.position.z - z) < 2.5);
    }

    let lane = Math.floor(Math.random() * 3);
    for (let start = near; start > far; start -= 26) { // une ligne de 6 pièces tous les 26 m
        lane = [lane, (lane + 1) % 3, (lane + 2) % 3].find(l => free(l, start - 7));
        if (lane === undefined) { lane = 0; continue; }
        for (let i = 0; i < 6; i++) {
            const z = start - i * 3;
            if (free(lane, z)) createCoin(lane, z);
        }
    }
}

// NO COIN : on garde toujours un chemin sans pièce, avec le temps de changer de voie
let noCoinLane = 1;
function keepNoCoinPath(cStart) {
    if (selectedMode !== "nocoin" && !window.neonDuel) return; // 1v1 : toujours un chemin sans pièce
    const fresh = coinObjects.slice(cStart);
    if (!fresh.length) return;
    const near = Math.max(...fresh.map(c => c.position.z)), far = Math.min(...fresh.map(c => c.position.z));
    const trainAhead = (lane, z) => obstacles.some(o => {
        if (o.type !== "train" || Math.abs(o.object.position.x - lanePositions[lane]) > 1.6) return false;
        const e = extentOf(o);
        return o.object.position.z + e.front > z - 18 && o.object.position.z - e.rear < z;
    });
    const clear = (lanes, from, to) => {
        for (const c of coinObjects.slice()) {
            if (!c.userData.onTrain && !c.userData.toit && c.position.z <= from && c.position.z >= to &&
                lanes.some(l => Math.abs(c.position.x - lanePositions[l]) < 1)) removeCoinNow(c);
        }
    };
    for (let z = near; z >= far; z -= 3) {
        if (trainAhead(noCoinLane, z)) {
            const next = [1, 0, 2].find(l => l !== noCoinLane && !trainAhead(l, z));
            if (next !== undefined) {
                // zone de changement de voie dégagée (en passant par le milieu si besoin)
                const lanes = Math.abs(next - noCoinLane) === 2 ? [0, 1, 2] : [noCoinLane, next];
                clear(lanes, z + 6, z - 12);
                noCoinLane = next;
            }
        }
        clear([noCoinLane], z + 1.5, z - 1.5);
    }
}

function settleNewSpawn(oStart, cStart) {
    const fresh = obstacles.slice(oStart);
    const freshSet = new Set(fresh);
    const freshCoins = coinObjects.slice(cStart).filter(c => !c.userData.onTrain);
    const oldObs = obstacles.slice(0, oStart);
    const oldCoins = coinObjects.slice(0, cStart).filter(c => !c.userData.onTrain);

    // 1) distance minimale entre deux motifs : le nouveau est repoussé si besoin
    let nearestNew = -Infinity;
    fresh.forEach(o => { nearestNew = Math.max(nearestNew, o.object.position.z + extentOf(o).front); });
    freshCoins.forEach(c => { nearestNew = Math.max(nearestNew, c.position.z + 0.6); });

    let farthestOld = Infinity;
    oldObs.forEach(o => { farthestOld = Math.min(farthestOld, o.object.position.z - extentOf(o).rear); });
    oldCoins.forEach(c => { farthestOld = Math.min(farthestOld, c.position.z - 0.6); });

    if (isFinite(farthestOld) && isFinite(nearestNew)) {
        const level = window.difficulty || difficulty;
        const base = { facile: 70, normal: 52, difficile: 40, extreme: 32 }[level] || 52;
        const ecart = selectedMode === "nocoin" ? base - 8 : base; // parcours plus serrés
        const shift = nearestNew - (farthestOld - (ecart + speed * 12));
        if (shift > 0) {
            fresh.forEach(o => { o.object.position.z -= shift; });
            freshCoins.forEach(c => { c.position.z -= shift; });
        }
    }

    // 2) pas de pièce coincée dans un train
    const trains = obstacles.filter(o => o.type === "train");
    freshCoins.forEach(c => {
        if (c.userData.toit) return;
        for (const t of trains) {
            const e = extentOf(t);
            if (
                Math.abs(t.object.position.x - c.position.x) < 1.6 &&
                c.position.z < t.object.position.z + e.front + 0.8 &&
                c.position.z > t.object.position.z - e.rear - 0.8
            ) {
                removeCoinNow(c);
                break;
            }
        }
    });

    // 3) pas de barrière dans un train, pas de trains qui se chevauchent dans une voie
    fresh.forEach(o => {
        if (!obstacles.includes(o)) return;
        const eo = extentOf(o);

        for (const t of obstacles.slice()) {
            if (t === o || (o.object.userData.convoy && t.object.userData.convoy)) continue;
            if (Math.abs(t.object.position.x - o.object.position.x) > 1.4) continue;

            const et = extentOf(t);
            const overlap =
                o.object.position.z - eo.rear < t.object.position.z + et.front + 3 &&
                o.object.position.z + eo.front > t.object.position.z - et.rear - 3;

            if (!overlap) continue;

            if (o.type === "train") {
                o.object.position.z = t.object.position.z - et.rear - 3 - eo.front;
            } else if (t.type === "train") {
                removeObstacleNow(o);
                break;
            }
        }
    });

    // 4) un train rapide qui risque de rattraper un objet plus lent roule à la même vitesse
    obstacles.forEach(t => {
        if (t.type !== "train" || t.object.userData.hasRamp || t.object.userData.speedFactor) return;

        const et = extentOf(t);
        const trainFront = t.object.position.z + et.front;
        let conflict = false;

        const check = (z, rear, x, isFast) => {
            if (isFast || z <= t.object.position.z) return;
            if (Math.abs(x - t.object.position.x) > 1.4) return;
            if ((z - rear) - trainFront < 0.8 * (20 - z) + 10) conflict = true;
        };

        obstacles.forEach(o => {
            if (o === t) return;
            const fast = o.type === "train" && !o.object.userData.hasRamp && !o.object.userData.speedFactor;
            check(o.object.position.z, extentOf(o).rear, o.object.position.x, fast);
        });
        coinObjects.forEach(c => {
            if (!c.userData.onTrain) check(c.position.z, 0.6, c.position.x, false);
        });

        if (conflict) t.object.userData.speedFactor = 1;
    });
}

// ======================================================
// PRÉCHAUFFAGE (compile les shaders avant la partie : plus de gel au premier train)
// ======================================================
let _prewarmed = false;

function prewarmOnce() {
    if (_prewarmed) return;
    _prewarmed = true;

    const o0 = obstacles.length, c0 = coinObjects.length;

    try {
        createTrain(0, -900, true);
        createTrain(2, -900, false);
        for (let i = 0; i < 6; i++) createBarrier(1, -900);
        createCoin(1, -900);
        createCoin(1, -900, 5.08, true, obstacles[o0].object);
        renderer.compile(scene, camera);
    } catch (e) { console.warn("préchauffage :", e); }

    obstacles.slice(o0).forEach(o => scene.remove(o.object));
    obstacles.length = o0;
    coinObjects.slice(c0).forEach(c => { if (c.parent) c.parent.remove(c); });
    coinObjects.length = c0;
}

// FLOU DE MOUVEMENT : on mélange chaque image avec les précédentes, par-dessus le jeu
let flouCanvas = null, flouActif = false;
function flouMouvement(dt) {
    const reglages = window.NeonSettings && window.NeonSettings.get();
    if (!reglages || !reglages.motionBlur || reglages.potato) return arreterFlou();
    const source = renderer.domElement;
    if (!flouCanvas) {
        flouCanvas = document.createElement("canvas");
        flouCanvas.style.cssText = "position:absolute;pointer-events:none;margin:0;";
        source.after(flouCanvas);
    }
    if (flouCanvas.width !== source.width || flouCanvas.height !== source.height) {
        flouCanvas.width = source.width;
        flouCanvas.height = source.height;
        flouActif = false;
    }
    const s = flouCanvas.style;
    s.left = source.offsetLeft + "px";
    s.top = source.offsetTop + "px";
    s.width = source.offsetWidth + "px";
    s.height = source.offsetHeight + "px";
    s.zIndex = getComputedStyle(source).zIndex;
    s.display = "block";
    const ctx = flouCanvas.getContext("2d");
    // même traînée à 60 ou 240 images par seconde
    ctx.globalAlpha = flouActif ? 1 - Math.pow(0.45, dt / 16.7) : 1;
    ctx.drawImage(source, 0, 0);
    flouActif = true;
}
function arreterFlou() {
    if (flouCanvas) flouCanvas.style.display = "none";
    flouActif = false;
}

function animate(now) {
    requestAnimationFrame(animate);
    now = now || performance.now();

    if (!running || gameEnded) arreterFlou();

    if (!running || paused || gameEnded) {
        lastLoopTime = now;
        stepAccumulator = 0;
        fpsHide();
        return;
    }

    // la logique avance par pas de 1/60 s : même vitesse sur un écran 60, 144 ou 240 Hz,
    // et un ralentissement du PC n'étire plus les sauts ni la vitesse du jeu
    stepAccumulator += Math.min(now - lastLoopTime, 250);
    lastLoopTime = now;

    let steps = 0;
    while (stepAccumulator >= LOGIC_STEP && steps < 5 && running && !paused && !gameEnded) {
        // avant le dernier pas de l'image : on note d'où partent les objets
        const dernier = stepAccumulator < 2 * LOGIC_STEP || steps === 4;
        if (dernier) noterAvant();
        gameStep();
        if (dernier) noterApres();
        stepAccumulator -= LOGIC_STEP;
        steps++;
    }
    if (steps === 5) stepAccumulator = 0;
    if (!running) return;

    // rendu à CHAQUE image de l'écran (144, 180, 240 Hz...)
    const dt = Math.min(now - derniereImage, 50);
    derniereImage = now;

    if (player && player.userData && player.userData.activeMixer) {
        player.userData.activeMixer.update(dt / 1000);
    }

    interpoler(Math.min(stepAccumulator / LOGIC_STEP, 1));
    suivreCamera(dt);
    renderer.render(scene, camera);
    flouMouvement(dt);
    restaurer();
    fpsTick(now, true);
}

// ----- interpolation entre deux pas de logique -----
let suivis = [];
let derniereImage = 0;

function parcourir(objet, niveau, action) {
    const enfants = objet.children;
    for (let i = 0; i < enfants.length; i++) {
        const o = enfants[i];
        if (!o.visible || o === camera) continue;
        action(o);
        if (niveau < 3) parcourir(o, niveau + 1, action);
    }
}

function noterAvant() {
    suivis = [];
    parcourir(scene, 1, o => suivis.push({ o: o, avant: o.position.clone(), apres: new THREE.Vector3() }));
}

function noterApres() {
    // on ne garde que ce qui a bougé (sans les téléportations de recyclage)
    suivis = suivis.filter(s => {
        s.apres.copy(s.o.position);
        const d = s.avant.distanceToSquared(s.apres);
        return d > 1e-8 && d < 64;
    });
}

function interpoler(alpha) {
    for (const s of suivis) {
        s.actif = s.o.position.equals(s.apres);
        if (s.actif) s.o.position.lerpVectors(s.avant, s.apres, alpha);
    }
}

function restaurer() {
    for (const s of suivis) {
        if (s.actif) s.o.position.copy(s.apres);
    }
}

// ----- caméra fluide, calculée à chaque image -----
function suivreCamera(dt) {
    const recul = camera.aspect < 0.8 ? 1 : 0; // écran vertical : on recule un peu
    const pas = dt / LOGIC_STEP;
    const douxX = 1 - Math.pow(1 - 0.3, pas);
    const douxY = 1 - Math.pow(1 - 0.22, pas);

    camera.position.x += (player.position.x * 0.7 - camera.position.x) * douxX;
    const suivi = selectedMode === "lava" ? 0.92 : 0.65; // lave : la caméra monte avec toi
    // sur les trains, la caméra monte encore plus haut (un saut depuis le sol ne compte pas)
    const surTrain = selectedMode === "lava" ? 0
        : THREE.MathUtils.clamp((player.position.y - 3) / (TRAIN_ROOF_Y - 3), 0, 1);
    const bonus = surTrain * CAMERA_BONUS_TRAIN;
    camera.position.y += (5.6 + recul + player.position.y * suivi + bonus - camera.position.y) * douxY;
    camera.position.z = 9 + recul * 2.5;

    const hauteur = (camera.position.y - 5.6 - recul) / suivi;
    camera.lookAt(camera.position.x, 2 + hauteur * (selectedMode === "lava" ? 0.92 : 0.4), -9);
}

function gameStep() {

    // GESTION DES ANIMATIONS DU PERSONNAGE
if (player && player.userData.activeActions) {
    const actions = player.userData.activeActions;

    const nextAnimation = jumping && actions.jump
        ? "jump"
        : (actions.run ? "run" : "idle");

    if (player.userData.currentAnimation !== nextAnimation) {
        const previousName = player.userData.currentAnimation;
        const previousAction = actions[previousName];
        const nextAction = actions[nextAnimation];

        if (nextAction) {
            nextAction.reset();

            if (nextAnimation === "jump") {
                nextAction.setLoop(THREE.LoopOnce, 1);
                nextAction.clampWhenFinished = true;
            } else {
                nextAction.setLoop(THREE.LoopRepeat, Infinity);
                nextAction.clampWhenFinished = false;
            }

            nextAction.fadeIn(0.15).play();

            if (previousAction) {
                previousAction.fadeOut(0.15);
            }

            player.userData.currentAnimation = nextAnimation;
        }
    }
}
    frame++;

    score++;
if (score % 100 === 0) {
    updateDailyChallengeProgress("score", 100);
}
    checkDiamondMilestones();

    const scoreDifficultyBonus = Math.min(
    1.2,
    Math.max(0, (score - 5000) / 40000)
);

// NO COIN, BLITZ et 1v1 : la vitesse monte sans limite
const currentMaxSpeed = selectedMode === "nocoin" || window.neonDuel
    ? Infinity
    : maxSpeedMultiplier + scoreDifficultyBonus;

speedMultiplier = Math.min(
    currentMaxSpeed,
    speedMultiplier + SPEED_INCREASE
);

    speed = baseSpeed * speedMultiplier;
    if (bossActive()) speed *= 1.1; // petit boost pendant le pattern boss
    if (selectedMode === "lava") speed *= 1.2; // lave plus rapide
    distanceRun += speed;

// EFFET DE VITESSE AVEC LA CAMÉRA
const targetFov = 65 + THREE.MathUtils.clamp(
    (speedMultiplier - 1) * 6,
    0,
    7
);

if (Math.abs(camera.fov - targetFov) > 0.01) {
    camera.fov = targetFov;
    camera.updateProjectionMatrix();
}

checkNoCoinBoss();

// APPARITION PAR DISTANCE : le motif suivant arrive quand la fin du précédent a assez avancé
if (getFarthestRearZ() > -SPAWN_HORIZON) {

    const obstacleStartIndex = obstacles.length;
    const coinStartIndex = coinObjects.length;
    const hadObjects = obstacleStartIndex > 0 || coinStartIndex > 0;

    spawnObjects();

    // le tout premier motif arrive plus près, les suivants hors de vue
    const spawnOffset = hadObjects ? 110 : 45;

    for (let i = obstacleStartIndex; i < obstacles.length; i++) {
        obstacles[i].object.position.z -= spawnOffset;
    }

    for (let i = coinStartIndex; i < coinObjects.length; i++) {
        const coin = coinObjects[i];

        if (!coin.userData.onTrain) {
            coin.position.z -= spawnOffset;
        }
    }

    settleNewSpawn(obstacleStartIndex, coinStartIndex);
    if (!handmadePattern) {
        addExtraCoins(obstacleStartIndex, coinStartIndex);
        keepNoCoinPath(coinStartIndex);
    }
}

    // DÉPLACEMENT FLUIDE ENTRE LES VOIES
player.userData.vx = player.userData.vx || 0;
player.userData.vx += ((targetX - player.position.x) * 0.26 - player.userData.vx) * 0.55; // démarre et freine en douceur
player.position.x += player.userData.vx;
NeonTrail.update(scene, player, targetX);
NeonWorld.update(scene, speed, selectedMap, selectedMode !== "metro" && selectedMap !== "stpete");

// INCLINAISON DU PERSONNAGE PENDANT LE VIRAGE
const laneDelta = targetX - player.position.x;

const targetLean = THREE.MathUtils.clamp(
    -laneDelta * 0.055,
    -0.14,
    0.14
);

player.rotation.z +=
    (targetLean - player.rotation.z) * 0.18;

    if (jumping) {
        const previousY = player.position.y;
        player.position.y += jumpVelocity;

        jumpVelocity -= JUMP_GRAVITY;
// DÉTECTION DE L'ATTERRISSAGE SUR UN TRAIN
if (jumpVelocity < 0) {
    for (const obstacle of obstacles) {
        if (obstacle.type !== "train") continue;

        const train = obstacle.object;
        const roofHeight = TRAIN_ROOF_Y + train.position.y;

        const sameLane =
            Math.abs(train.position.x - player.position.x) < 1.2;

        const aboveTrain =
            train.position.z > -6.2 &&
            train.position.z < (train.userData.long ? train.userData.rear - 0.6 : 6.2);

        if (
            sameLane &&
            aboveTrain &&
            previousY >= roofHeight - 0.4 &&   // marge : le train tremble un peu
            player.position.y <= roofHeight
        ) {
            player.position.y = roofHeight;
            jumping = false;
            jumpVelocity = 0;
            ridingTrain = train;
            break;
        }
    }
}
        let landingHeight = 0;
        if (selectedMode === "lava") {
            // après le départ : passé sous les toits au-dessus d'un trou, on va jusqu'à la lave
            if (distanceDepart >= RAMPE_HAUT + 0.5 && jumpVelocity < 0 &&
                (player.position.y < LAVA_PLATFORM_TOP - 0.6 ||
                    (player.position.y <= LAVA_PLATFORM_TOP && !toitSousLeJoueur()))) chuteLave = true;
            landingHeight = chuteLave ? NIVEAU_LAVE : hauteurLave();
        }

        // pendant le rebond on MONTE depuis la lave : pas d'atterrissage avant la redescente
        if (player.position.y <= landingHeight && !(enRebond && jumpVelocity > 0)) {
            player.position.y = landingHeight;
            jumping = false;
            jumpVelocity = 0;
            enRebond = false;
            // on a touché la lave : un rebond, la deuxième fois on meurt
            if (chuteLave) {
                if (rebondUtilise) {
                    endGame("Tu es tombé dans la lave !");
                    return;
                }
                rebondUtilise = true;
                enRebond = true;
                chuteLave = false;
                jumping = true;
                jumpVelocity = REBOND_LAVE;
                neonSfx("jump");
            }
        }
    }

    if (sliding) {
        slideTimer--;
        player.scale.y = 0.65;

        if (slideTimer <= 0) {
            sliding = false;
            player.scale.y = 1;
        }
    }

    if (selectedMode === "lava" && !jumping) {
        player.position.y = hauteurLave();
    }

    animateRunner();

    moveEnvironment();
    moveLavaPlatforms();
    moveObstacles();
    // MONTEE AUTOMATIQUE SUR LES RAMPES
if (!ridingTrain && !rampClimbingTrain) {
    // hauteur de la pente sous le joueur, selon la distance du train
    const rampHeight = z => THREE.MathUtils.clamp((z + 14) / 7.5, 0, 1) * TRAIN_ROOF_Y;

    const rampTrain = obstacles.find(obstacle =>
        obstacle.type === "train" &&
        obstacle.object.userData.hasRamp === true &&
        Math.abs(player.position.x - obstacle.object.position.x) < 1.25 &&
        obstacle.object.position.z > -14 &&
        obstacle.object.position.z < -6 &&
        // en plein saut : on se pose sur la pente dès qu'elle arrive sous les pieds
        (!jumping || player.position.y <= rampHeight(obstacle.object.position.z))
    );

    if (rampTrain) {
        rampClimbingTrain = rampTrain.object;
        jumping = false;
        jumpVelocity = 0;
    }
}

if (rampClimbingTrain) {
    const trainExists = obstacles.some(
        obstacle => obstacle.object === rampClimbingTrain
    );

    if (trainExists) {
        const progress = THREE.MathUtils.clamp(
            (rampClimbingTrain.position.z + 14) / 7.5,
            0,
            1
        );

        player.position.y = progress * TRAIN_ROOF_Y;
        jumping = false;

        // ARRIVÉE SUR LE TOIT
        if (rampClimbingTrain.position.z >= -6.5) {
            ridingTrain = rampClimbingTrain;
            rampClimbingTrain = null;
            player.position.y = TRAIN_ROOF_Y + ridingTrain.position.y;
        }
    } else {
        rampClimbingTrain = null;
        player.position.y = 0;
    }
}
    if (graceToit > 0) graceToit--;
   // JACKO RESTE SUR LE TRAIN TEMPORAIREMENT
if (ridingTrain) {
    // changement de voie sur les toits : on suit le wagon qui est sous les pieds
    if (Math.abs(ridingTrain.position.x - targetX) >= 1.2) {
        const dessous = obstacles.find(o =>
            o.type === "train" &&
            Math.abs(o.object.position.x - targetX) < 1.2 &&
            o.object.position.z > -6.2 &&
            o.object.position.z < (o.object.userData.long ? o.object.userData.rear - 0.6 : 6.2)
        );
        // pas de wagon dessous : on garde l'ancien et on cherche la suite dans la nouvelle voie
        if (dessous) ridingTrain = dessous.object;
    }
    const surSaVoie = Math.abs(ridingTrain.position.x - targetX) < 1.2;

    const trainExists = obstacles.some(
        obstacle => obstacle.object === ridingTrain
    );

    // wagons collés : le suivant est déjà sous les pieds quand on quitte celui-ci,
    // on passe directement dessus (sinon on tombait un instant avant de remonter)
    if (surSaVoie && (!trainExists || ridingTrain.position.z >=
        (ridingTrain.userData.long ? ridingTrain.userData.rear - 0.6 : 6.2))) {
        const colle = obstacles.find(o =>
            o.type === "train" &&
            o.object !== ridingTrain &&
            Math.abs(o.object.position.x - targetX) < 1.2 &&
            o.object.position.z > -6.2 &&
            o.object.position.z < (o.object.userData.long ? o.object.userData.rear - 0.6 : 6.2)
        );
        if (colle) ridingTrain = colle.object;
    }
    const encoreLa = obstacles.some(obstacle => obstacle.object === ridingTrain);

    if (surSaVoie && encoreLa && ridingTrain.position.z <
        (ridingTrain.userData.long ? ridingTrain.userData.rear - 0.6 : 6.2)) {
        player.position.y = TRAIN_ROOF_Y + ridingTrain.position.y;
        jumping = false;
    } else {
        // wagon suivant collé dans la même voie : petit saut automatique pour passer de toit en toit
        const leaving = ridingTrain;
        const next = obstacles.find(o =>
            o.type === "train" &&
            o.object !== leaving &&
            Math.abs(o.object.position.x - targetX) < 1.2 &&
            o.object.position.z < -6.2 &&
            o.object.position.z > -15.2
        );

        ridingTrain = null;
        jumping = true;
        jumpVelocity = next ? 0.05 : 0;
        graceToit = 12; // environ 0,2 s pour faire "haut" juste après "gauche" ou "droite"
    }
}
    // MARCHES : on monte dessus, on en redescend, on atterrit dessus
    if (!ridingTrain && !rampClimbingTrain && selectedMode !== "lava") {
        const h = hauteurMarche();
        if (!jumping) {
            player.position.y = Math.max(h, player.position.y - 0.2);
        } else if (jumpVelocity < 0 && player.position.y <= h) {
            player.position.y = h;
            jumping = false;
            jumpVelocity = 0;
        }
    }
    // on vient d'atterrir : le saut gardé part tout de suite
    if (sautEnAttente && !jumping) jump();
    moveCoins();

    checkCollisions();

    if (!running) return;

    updateHUD();
}
// ======================================================
// DÉMARRER
// ======================================================
// ======================================================
// TIMER NO COIN
// ======================================================

function startNoCoinTimer() {
    clearInterval(noCoinTimerInterval);

    let display = document.getElementById("noCoinTimer");

    if (selectedMode !== "nocoin" && selectedMode !== "lava") {
    if (display) display.style.display = "none";
    return;
}

    if (!display) {
        display = document.createElement("div");
        display.id = "noCoinTimer";
        document.body.appendChild(display);
    }

    display.innerHTML = `
        <div class="snow-particles"></div>
        <span id="noCoinTimerText">0.00 s</span>
    `;

    display.style.display = "block";

    noCoinStartTime = performance.now();
    noCoinElapsed = 0;

    noCoinTimerInterval = setInterval(() => {
        noCoinElapsed = (performance.now() - noCoinStartTime) / 1000;

        const timerText = document.getElementById("noCoinTimerText");

        if (timerText) {
            const minutes = Math.floor(noCoinElapsed / 60);
const seconds = Math.floor(noCoinElapsed % 60);
const centiseconds = Math.floor((noCoinElapsed % 1) * 100);

if (minutes > 0) {
    timerText.textContent =
        minutes + "m" + String(seconds).padStart(2, "0");
} else {
    timerText.textContent =
        noCoinElapsed.toFixed(2) + " s";
}
        }
    }, 30);
}

function stopNoCoinTimer() {
    clearInterval(noCoinTimerInterval);
    noCoinTimerInterval = null;

    if (selectedMode === "nocoin" || selectedMode === "lava") {
        noCoinElapsed = (performance.now() - noCoinStartTime) / 1000;

        const timer = document.getElementById("noCoinTimer");

        if (timer) {
            timer.textContent =
                "NO COIN : " + noCoinElapsed.toFixed(2) + " s";
        }
    }
}
function startGame() {
    sautEnAttente = false;
    NeonTrail.clear();
    NeonWorld.reset();
    if (window.NeonAudio) { window.NeonAudio.init(); window.NeonAudio.setMode("game"); window.NeonAudio.duck(false); }

    
// =====================================
// ACTIVATION DU DÉCOR MÉTRO
// =====================================

const metroActive = selectedMode === "metro";

if (metroActive && metroDecor.length === 0) {
    createMetroDecor();
}

metroDecor.forEach(object => {
    object.visible = metroActive;
});
// MASQUER LES DÉCORS EXTÉRIEURS DANS LE MÉTRO
const cityDecorVisible = !metroActive && selectedMap === "city";

streetWalls.forEach(wall => {
    wall.visible = cityDecorVisible;
});

movingStreetLamps.forEach(lamp => {
    lamp.visible = cityDecorVisible;
});

movingBuildings.forEach(building => {
    building.visible = cityDecorVisible;
});

movingGraffiti.forEach(graffiti => {
    graffiti.visible = cityDecorVisible;
});

desertDecor.visible = !metroActive && selectedMap === "desert";
fallGuysDecor.visible = !metroActive && selectedMap === "fallguys";
subwayDecor.visible = !metroActive && selectedMap === "subway";
stpeteDecor.visible = !metroActive && selectedMap === "stpete";
// Masquer le ciel et les éléments extérieurs
skyDome.visible = !metroActive;
sun.visible = !metroActive;
    sun.material.fog = false; // le soleil reste visible dans le ciel
sunGlow.visible = !metroActive;

movingClouds.forEach(cloud => {
    cloud.visible = !metroActive;
});

movingBirds.forEach(bird => {
    bird.visible = !metroActive;
});

// Ambiance souterraine
if (metroActive) {
    setStpeteNight(false);
    scene.background = new THREE.Color(0x101522);
    scene.fog = new THREE.Fog(0x101522, 20, 130);
} else {
    applyMapSky();
}
    score = 0;
    distanceRun = 0;
    coins = 0;

    diamondMilestones = 0;

    lane = 1;
    targetX = 0;

    jumping = false;
    ridingTrain = null;
    rampClimbingTrain = null;
    sliding = false;

    jumpVelocity = 0;
    slideTimer = 0;

    frame = 0;
    spawnTimer = 0;

    applyDifficultySettings(true);

    console.log("PLAYER :", player);
console.log("PLAYER PARTS :", playerParts);

if (!player || !playerParts ||
    (equippedSkin !== "street_king" &&
     equippedSkin !== "astronaut" &&
     equippedSkin !== "default" &&
     equippedSkin !== "culprit" &&
     equippedSkin !== "cooker" &&
     equippedSkin !== "shella" &&
     equippedSkin !== "ninja" &&
     equippedSkin !== "kareem" &&
     equippedSkin !== "tricky" &&
     equippedSkin !== "squelette" &&
     equippedSkin !== "skull" &&
     equippedSkin !== "jake" &&
     !playerParts.body)) {
    console.error("ERREUR : le personnage n'est pas correctement initialisé !");
    return;
}

player.position.set(0, 0, 0);
player.scale.set(1, 1, 1);

if (playerParts.body) {
    playerParts.body.position.y = 1.75;
}
    obstacles.forEach(obstacle => scene.remove(obstacle.object));
    coinObjects.forEach(coin => scene.remove(coin));

    obstacles = [];
    coinObjects = [];

    setLavaVisuals(selectedMode === "lava");
resetLavaPlatforms();

    applyShopSkin();
    applyShopAccessory();
    applyShopCape();

    const recul = camera.aspect < 0.8 ? 1 : 0;
    camera.position.set(0, 5.6 + recul, 9 + recul * 2.5);
    camera.lookAt(0, 2, -9);

    if (shopCapeObject) {
        shopCapeObject.rotation.set(0, 0, 0);
    }

    lastLoopTime = performance.now();
    stepAccumulator = 0;
    running = true;
    updateDailyChallengeProgress("runs", 1);
paused = false;
gameEnded = false;
const pauseMenu = document.getElementById("pauseMenu");
if (pauseMenu) pauseMenu.classList.add("hidden");
startNoCoinTimer();

    const menu = document.getElementById("menu");
    const gameScreen = document.getElementById("gameScreen");
    const gameOver = document.getElementById("gameOver");

    if (menu) menu.classList.add("hidden");
    if (gameScreen) gameScreen.classList.remove("hidden");
    const devBadge = document.getElementById("neonDeveloperBadge");
if (devBadge) devBadge.style.display = "none";
    updateGamePlayerInfo();
    if (gameOver) gameOver.classList.add("hidden");
    const modeName = document.getElementById("modeName");

    if (modeName) {
        modeName.textContent =
    window.neonBlitz ? "⚡ BLITZ" :
    selectedMode === "nocoin" ? "NO COIN" :
    selectedMode === "lava" ? "🌋 THE FLOOR IS LAVA" :
    selectedMode === "metro" ? "🚇 MÉTRO" :
    "SPACE GALAXY";
    }

    applyPotatoVisibility();
    prewarmOnce();

    updateHUD();
    renderer.render(scene, camera);

    if (!animationStarted) {
        animationStarted = true;
        animate();
    }
}

window.startGame = startGame;

// ======================================================
// PAUSE
// ======================================================

function pauseGame() {
    if (!running || gameEnded || paused) return;

    paused = true;

    const pauseMenu = document.getElementById("pauseMenu");
    if (pauseMenu) {
        pauseMenu.classList.remove("hidden");
    }
    if (window.NeonAudio) window.NeonAudio.duck(true);
}

function resumeGame() {
    paused = false;
    if (window.NeonAudio) window.NeonAudio.duck(false);

    const pauseMenu = document.getElementById("pauseMenu");
    if (pauseMenu) {
        pauseMenu.classList.add("hidden");
    }
}

window.pauseGame = pauseGame;
window.resumeGame = resumeGame;

// ======================================================
// RETOUR MENU
// ======================================================
function backToMenu() {
    if (window.NeonAudio) { window.NeonAudio.setMode("menu"); window.NeonAudio.duck(false); }
    running = false;
    paused = false;
    gameEnded = false;
const pauseMenu = document.getElementById("pauseMenu");
if (pauseMenu) pauseMenu.classList.add("hidden");
    setLavaVisuals(false);

    lavaPlatforms.forEach(item => scene.remove(item.object));
    lavaPlatforms = [];

    const menu = document.getElementById("menu");
    const gameScreen = document.getElementById("gameScreen");
    const gameOver = document.getElementById("gameOver");

    if (menu) {
        menu.classList.remove("hidden");
        menu.style.pointerEvents = "auto";
    }
const devBadge = document.getElementById("neonDeveloperBadge");
if (devBadge) devBadge.style.display = "block";
    if (gameScreen) {
        gameScreen.classList.add("hidden");
    }

    if (gameOver) {
        gameOver.classList.add("hidden");
    }

    const soonScreen = document.getElementById("soonScreen");
    if (soonScreen) {
        soonScreen.style.display = "none";
    }
}

window.backToMenu = backToMenu;

window.backToMenu = backToMenu;

// ======================================================
// REDIMENSIONNEMENT
// ======================================================

window.addEventListener("resize", () => {
    const width = canvas.clientWidth || window.innerWidth;
    const height = canvas.clientHeight || window.innerHeight;

    camera.aspect = width / height;
    camera.updateProjectionMatrix();

    renderer.setSize(width, height);
});// ======================================================
// BOUTIQUE RETRAC SURFER
// ======================================================

// ======================================================
// CATALOGUE
// ======================================================

const SHOP_CATALOG = {
    trails: [
        { id: "", name: "AUCUNE", price: 0, description: "Pas de traînée." },
        { id: "lane_echo", name: "ÉCHO DE VOIE", price: 0, description: "Des échos de ton perso quand tu changes de voie." }
    ],
    skins: [
        {
            id: "jake",
            name: "JAKE",
            price: 0,
            currency: "diamonds",
            color: 0xdc2626,
            description: "Le skin de départ. Jake a sa propre animation dans le lobby."
        },
        {
            id: "kareem",
            name: "KAREEM",
            price: 900,
            currency: "diamonds",
            color: 0xf59e0b,
            description: "Kareem salue et danse dans le lobby."
        },
        {
            id: "ninja",
            name: "NINJA",
            price: 900,
            currency: "diamonds",
            color: 0x8b0000,
            description: "Saltos, coups de pied et course de ninja."
        },
        {
            id: "tricky",
            name: "TRICKY",
            price: 900,
            currency: "diamonds",
            color: 0xdc2626,
            description: "Tricky pose, tourne et danse dans le lobby."
        },
        {
            id: "squelette",
            name: "SQUELETTE",
            price: 900,
            currency: "diamonds",
            color: 0xf59e0b,
            description: "Le squelette d'Halloween avec ses lunettes pixel."
        },
        {
            id: "skull",
            name: "SKULL",
            pass: true,   // exclusif au Retrac Pass (palier 30)
            price: 900,
            currency: "diamonds",
            color: 0xe8e0de,
            description: "Bonnet tête de mort et sweat à os."
        }
    ],

    capes: [
    {
        id: "nr",
        name: "CAPE RS",
        price: 300,
        currency: "diamonds",
        color: 0x050505,
        description: "Cape noire avec le logo RS."
    },
    {
        id: "rxn",
        name: "La RXN Cape's",
        price: 500,
        currency: "diamonds",
        color: 0x050505,
        description: "Cape noire animée : RXN blanc et lune blanche."
    },
    {
        id: "rxn_white",
        name: "La White RXN Cape's",
        price: 500,
        currency: "diamonds",
        color: 0xffffff,
        description: "Cape blanche animée : RXN noir et lune noir."
    },
    {
        id: "certified",
        name: "CAPE CERTIFIÉE",
        price: 0,
        currency: "diamonds",
        color: 0xffffff,
        exclusive: true,
        description: "Cape exclusive avec badge certifié animé."
    },
    {
        id: "rs_gold",
        name: "RS GOLD",
        price: 600,
        currency: "diamonds",
        color: 0xffd700,
        description: "Cape dorée exclusive avec le logo RS."
        },
    {
        id: "tinso_gold",
        name: "TINSO GOLD",
        price: 800,
        currency: "diamonds",
        color: 0xffffff,
        description: "Cape animée : éclairs dorés qui défilent."
    },
    {
        id: "krp",
        name: "KRIPTIXX CAPE",
        price: 700,
        currency: "diamonds",
        color: 0xffffff,
        description: "Cape animée : le logo KRP se désintègre et se reforme."
    },
    {
        id: "rxn_ink",
        name: "ENCRE ROUGE",
        price: 500,
        currency: "diamonds",
        color: 0xffffff,
        description: "Cape animée : cercle d'encre rouge qui coule autour d'une lune."
    },
    {
        id: "vague",
        name: "VAGUE BLEUE",
        price: 500,
        currency: "diamonds",
        color: 0xffffff,
        description: "Cape animée : une vague bleue peinte au pinceau."
    },
    {
        id: "encre",
        name: "ENCRE DU VENT",
        price: 0,
        currency: "diamonds",
        color: 0xffffff,
        exclusive: true,
        description: "Cape animée du Retrac Pass (niveau 10)."
    }
],

    accessories: [
        {
            id: "no_face",
            name: "NO FACE",
            price: 200,
            currency: "diamonds",
            buyable: true,
            description: "Fait disparaître la tête de ton personnage."
        }
    ]
};

// ======================================================
// SAUVEGARDE
// ======================================================

let shopWallet = Number(localStorage.getItem("neonWallet") || 0);
// ======================================================
// PASS RETRAC SURFER - PROGRESSION
// ======================================================

let passLevel = Number(localStorage.getItem("neonPassLevel") || 1);
let passXP = Number(localStorage.getItem("neonPassXP") || 0);

let passRewards = JSON.parse(
    localStorage.getItem("neonPassRewards") || "null"
);

if (!Array.isArray(passRewards) || passRewards.length !== 100) {
    passRewards = Array.from(
        { length: 100 },
        () => Math.floor(Math.random() * 28) + 3
    );

    localStorage.setItem(
        "neonPassRewards",
        JSON.stringify(passRewards)
    );
}

let claimedPassRewards = JSON.parse(
    localStorage.getItem("neonPassClaimed") || "[]"
);
let shopDiamonds = Number(localStorage.getItem("neonDiamonds") || 0);
// TROPHÉES
let playerTrophies = Number(localStorage.getItem("neonTrophies") || 0);
// ROUTE DES TROPHÉES

const trophyRewards = [
    { trophies: 50, reward: "100 pièces", coins: 100 },
    { trophies: 100, reward: "10 diamants", diamonds: 10 },
    { trophies: 250, reward: "Récompense spéciale", coins: 500 },
    { trophies: 500, reward: "Skin exclusif", coins: 1000 }
];

let claimedTrophyRewards = JSON.parse(
    localStorage.getItem("neonClaimedTrophyRewards") || "[]"
);
function readSavedArray(key, fallback) {
    try {
        const value = JSON.parse(localStorage.getItem(key) || "null");
        return Array.isArray(value) ? value : fallback;
    } catch (error) {
        return fallback;
    }
}

let ownedSkins = readSavedArray(
    "neonOwnedSkins",
    ["default"]
);

let ownedCapes = readSavedArray(
    "neonOwnedCapes",
    []
);
let ownedAccessories = readSavedArray(
    "neonOwnedAccessories",
    []
);

if (
    !SHOP_CATALOG.accessories.some(item => item.id === equippedAccessory) ||
    !ownedAccessories.includes(equippedAccessory)
) {
    equippedAccessory = "";
}


// JAKE est le seul skin de départ.
if (!ownedSkins.includes("jake")) {
    ownedSkins.push("jake");
}
// KAREEM n'est plus offert : on le retire UNE SEULE FOIS aux comptes qui l'avaient reçu.
if (!localStorage.getItem("neonKareemLocked")) {
    ownedSkins = ownedSkins.filter(id => id !== "kareem");
    localStorage.setItem("neonOwnedSkins", JSON.stringify(ownedSkins));
    localStorage.setItem("neonKareemLocked", "1");
}
ownedSkins = ownedSkins.filter(id => id === "jake" || id === "kareem" || id === "ninja" || id === "tricky" || id === "squelette" || id === "skull");

const validSkins = SHOP_CATALOG.skins.map(skin => skin.id);

if (!validSkins.includes(equippedSkin) || !ownedSkins.includes(equippedSkin)) {
    equippedSkin = "jake";
}
localStorage.setItem("neonEquippedSkin", equippedSkin);

// le choix de cape du joueur, gardé à part : la synchro en ligne ne peut pas l'écraser
function cleChoixCape() { return "choixCape:" + (localStorage.getItem("neonOwner") || ""); }
function retenirCape() { localStorage.setItem(cleChoixCape(), equippedCape); }
function reprendreCape() {
    const choix = localStorage.getItem(cleChoixCape());
    if (choix !== null && (choix === "" || ownedCapes.includes(choix))) equippedCape = choix;
}
reprendreCape();

// Vérification des capes achetées et équipées
const validCapes = SHOP_CATALOG.capes.map(cape => cape.id);

if (
    !validCapes.includes(equippedCape) ||
    !ownedCapes.includes(equippedCape)
) {
    equippedCape = "";
}

let currentShopTab = "skins";

let shopElement = null;
// MINIATURES 3D DE LA BOUTIQUE
let shopPreviewRenderer = null;
let shopPreviewScene = null;
let shopPreviewCamera = null;
let shopPreviewItems = [];
let shopPreviewAnimation = null;
// MINIATURES 3D DES SKINS
let shopSkinRenderer = null;
let shopSkinScene = null;
let shopSkinCamera = null;
let shopSkinItems = [];
let shopSkinAnimation = null;

// ======================================================
// SAUVEGARDE DES ACHATS
// ======================================================

function saveShop() {
    localStorage.setItem("neonWallet", shopWallet);
    localStorage.setItem("neonDiamonds", shopDiamonds);

    localStorage.setItem(
        "neonOwnedSkins",
        JSON.stringify(ownedSkins)
    );

    localStorage.setItem(
        "neonOwnedCapes",
        JSON.stringify(ownedCapes)
    );

    localStorage.setItem("neonEquippedSkin", equippedSkin);
    localStorage.setItem("neonEquippedCape", equippedCape);
    localStorage.setItem(
    "neonOwnedAccessories",
    JSON.stringify(ownedAccessories)
);

localStorage.setItem(
    "neonEquippedAccessory",
    equippedAccessory
);
}

function updateShopWallet() {
    shopWallet = Number(localStorage.getItem("neonWallet") || 0);
    shopDiamonds = Number(localStorage.getItem("neonDiamonds") || 0);

    const wallet = document.getElementById("shopWallet");
    const diamonds = document.getElementById("shopDiamonds");

    if (wallet) wallet.textContent = shopWallet;
    if (diamonds) diamonds.textContent = shopDiamonds;
}

window.updateShopWallet = updateShopWallet;
// ======================================================
// 👑 ESPACE DÉVELOPPEUR
// ======================================================

// ======================================================
// OBJETS QUE LE DÉVELOPPEUR PEUT OFFRIR
// Pour ajouter une traînée, une aura ou un badge : ajoute une ligne dans la liste du bon type.
// ======================================================
const GIFT_TYPES = [
    { id: "skin",  label: "🧍 Skin" },
    { id: "cape",  label: "🧣 Cape" },
    { id: "accessory", label: "👑 Accessoire" },
    { id: "trail", label: "✨ Traînée" },
    { id: "aura",  label: "🌟 Aura" },
    { id: "badge", label: "🏅 Badge" }
];

const GIFT_EXTRA_ITEMS = {
    trail: [],   // ex : { id: "flame", name: "Traînée de feu" }
    aura: [],    // ex : { id: "gold", name: "Aura dorée" }
    badge: [{id:"omen_s2",name:"Omen · Saison 1",color:"transparent",svg:'<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M15.0 2.1 25.2 8.3 32.1 1.5 39.0 8.3 49.0 2.1 45.1 12.1 32.1 16.0 18.9 12.1Z" fill="#183527" stroke="#6f9a88" stroke-width="0.800" stroke-linejoin="round"/><path d="M5.9 11.3 32.1 19.4 58.0 11.3 52.2 53.5 32.1 62.4 11.9 53.5Z" fill="#1b3b2c" stroke="#6f9a88" stroke-width="0.800" stroke-linejoin="round"/><path d="M32.1 19.4 58.0 11.3 52.2 53.5 32.1 62.4Z" fill="#0b1712"/><path d="M11.8 18.1 32.1 24.9 52.3 18.1 47.8 50.3 32.1 57.2 16.4 50.3Z" fill="#0a0f0d"/><path d="M18.0 25.1 32.1 29.3 46.0 25.1 43.2 46.8 32.1 51.6 20.7 46.8Z" fill="#2c4a3e" stroke="#ffffff" stroke-width="2" stroke-linejoin="round"/><path d="M32.1 4.9 35.4 8.5 32.1 12.3 28.7 8.5Z" fill="#ffffff" stroke="#9fd8c2" stroke-width="1"/><text x="32" y="43" text-anchor="middle" font-family="Arial Black,sans-serif" font-weight="900" font-size="12" fill="#fff">S1</text></svg>'},{id:"top5_s2",name:"Top 5 · Saison 1",color:"transparent",svg:'<svg viewBox="0 0 64 64" aria-hidden="true"><ellipse cx="23.1" cy="57.4" rx="3.4" ry="7.500" fill="#f2ad23" stroke="#8a5a06" stroke-width="1" transform="rotate(110 23.1 57.4)"/><ellipse cx="13.6" cy="51.4" rx="3.4" ry="7.500" fill="#ffd454" stroke="#8a5a06" stroke-width="1" transform="rotate(135 13.6 51.4)"/><ellipse cx="7.6" cy="41.9" rx="3.4" ry="7.500" fill="#f2ad23" stroke="#8a5a06" stroke-width="1" transform="rotate(160 7.6 41.9)"/><ellipse cx="6.1" cy="30.7" rx="3.4" ry="7.500" fill="#ffd454" stroke="#8a5a06" stroke-width="1" transform="rotate(185 6.1 30.7)"/><ellipse cx="9.5" cy="20.0" rx="3.4" ry="7.500" fill="#f2ad23" stroke="#8a5a06" stroke-width="1" transform="rotate(210 9.5 20.0)"/><ellipse cx="17.1" cy="11.7" rx="3.4" ry="7.500" fill="#ffd454" stroke="#8a5a06" stroke-width="1" transform="rotate(235 17.1 11.7)"/><ellipse cx="40.9" cy="57.4" rx="3.4" ry="7.500" fill="#f2ad23" stroke="#8a5a06" stroke-width="1" transform="rotate(70 40.9 57.4)"/><ellipse cx="50.4" cy="51.4" rx="3.4" ry="7.500" fill="#ffd454" stroke="#8a5a06" stroke-width="1" transform="rotate(45 50.4 51.4)"/><ellipse cx="56.4" cy="41.9" rx="3.4" ry="7.500" fill="#f2ad23" stroke="#8a5a06" stroke-width="1" transform="rotate(20 56.4 41.9)"/><ellipse cx="57.9" cy="30.7" rx="3.4" ry="7.500" fill="#ffd454" stroke="#8a5a06" stroke-width="1" transform="rotate(-5 57.9 30.7)"/><ellipse cx="54.5" cy="20.0" rx="3.4" ry="7.500" fill="#f2ad23" stroke="#8a5a06" stroke-width="1" transform="rotate(-30 54.5 20.0)"/><ellipse cx="46.9" cy="11.7" rx="3.4" ry="7.500" fill="#ffd454" stroke="#8a5a06" stroke-width="1" transform="rotate(-55 46.9 11.7)"/><circle cx="32" cy="34" r="19" fill="#ffc83d" stroke="#8a5a06" stroke-width="2.5"/><circle cx="32" cy="34" r="14.500" fill="#3b2274" stroke="#fff0b0" stroke-width="1.5"/><text x="32" y="42" text-anchor="middle" font-family="Arial Black,sans-serif" font-weight="900" font-size="22" fill="#fff">5</text><path d="M32 1 35.500 8.500 43.500 9.500 37.500 15 39 23 32 19 25 23 26.500 15 20.500 9.500 28.500 8.500Z" fill="#fff3a8" stroke="#8a5a06" stroke-width="1.5" stroke-linejoin="round"/><path d="M17 50H47L44 55 47 60H17L20 55Z" fill="#c9303e" stroke="#6d0f1a" stroke-width="1.2"/><text x="32" y="58" text-anchor="middle" font-family="Arial Black,sans-serif" font-weight="900" font-size="8" fill="#fff">S1</text></svg>'},{id:"top3_s1",name:"Top 3 · Saison 1",color:"transparent",svg:'<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M22 44 C8 46 1 34 1 14 C6 22 9 23 13 23 C9 19 8 14 9 9 C13 18 18 20 23 22 Z" fill="#e8232f" stroke="#3a0a12" stroke-width="1.2" stroke-linejoin="round"/><path d="M22 42 C12 42 6 34 5 24 C10 30 13 30 17 30 C15 27 14 24 15 20 C18 26 20 27 23 28 Z" fill="#ff7a18" stroke="#3a0a12" stroke-width="0.8" stroke-linejoin="round"/><path d="M22 39 C16 39 12 35 11 31 C15 34 18 34 23 33 Z" fill="#ffd23f" stroke="#3a0a12" stroke-width="0.6" stroke-linejoin="round"/><g transform="matrix(-1 0 0 1 64 0)"><path d="M22 44 C8 46 1 34 1 14 C6 22 9 23 13 23 C9 19 8 14 9 9 C13 18 18 20 23 22 Z" fill="#e8232f" stroke="#3a0a12" stroke-width="1.2" stroke-linejoin="round"/><path d="M22 42 C12 42 6 34 5 24 C10 30 13 30 17 30 C15 27 14 24 15 20 C18 26 20 27 23 28 Z" fill="#ff7a18" stroke="#3a0a12" stroke-width="0.8" stroke-linejoin="round"/><path d="M22 39 C16 39 12 35 11 31 C15 34 18 34 23 33 Z" fill="#ffd23f" stroke="#3a0a12" stroke-width="0.6" stroke-linejoin="round"/></g><path d="M32 16 L50 23 L47 45 L32 59 L17 45 L14 23 Z" fill="#ffd23f" stroke="#3a0a12" stroke-width="1.6" stroke-linejoin="round"/><path d="M32 20 L46 25.5 L43.5 43.5 L32 54 L20.500 43.5 L18 25.5 Z" fill="#8c0f24" stroke="#fff0a8" stroke-width="1" stroke-linejoin="round"/><path d="M19 18 L17 4 L25 10 L32 1 L39 10 L47 4 L45 18 Z" fill="#ffd23f" stroke="#3a0a12" stroke-width="1.5" stroke-linejoin="round"/><circle cx="32" cy="13" r="2.6" fill="#ff2d55" stroke="#fff" stroke-width=".6"/><circle cx="23" cy="14.5" r="1.6" fill="#ff2d55" stroke="#fff" stroke-width=".6"/><circle cx="41" cy="14.5" r="1.6" fill="#ff2d55" stroke="#fff" stroke-width=".6"/><text x="32" y="44" text-anchor="middle" font-family="Arial Black,sans-serif" font-weight="900" font-size="25" fill="none" stroke="#3a0a12" stroke-width="2.4">3</text><text x="32" y="44" text-anchor="middle" font-family="Arial Black,sans-serif" font-weight="900" font-size="25" fill="#fff">3</text><path d="M7 47 L57 47 L53 54 L57 61 L7 61 L11 54 Z" fill="#3a0a12" stroke="#ffd23f" stroke-width="1.4" stroke-linejoin="round"/><text x="32" y="57.8" text-anchor="middle" font-family="Arial Black,sans-serif" font-weight="900" font-size="7.200" fill="#ffd23f">TOP 3 S1</text><path d="M8 46 L9 49 L12 50 L9 51 L8 54 L7 51 L4 50 L7 49 Z" fill="#ffd23f" stroke="#3a0a12" stroke-width="0.5" stroke-linejoin="round"/><path d="M57 2 L58 5 L61 6 L58 7 L57 10 L56 7 L53 6 L56 5 Z" fill="#ffd23f" stroke="#3a0a12" stroke-width="0.5" stroke-linejoin="round"/></svg>'},
        {id:"crown",name:"Couronne",color:"transparent",svg:'<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M2.5 6.5 6.5 10 10 3.5 13.5 10l4-3.5-1.6 9H4.1Z" fill="#f6b73c" stroke="#d98d10" stroke-width="1" stroke-linejoin="round"/><path d="M4.4 14h11.2" stroke="#ffe29a" stroke-width="1.2"/><circle cx="10" cy="3.4" r="1.2" fill="#ffe29a"/></svg>'},
        { id: "certified", name: "Certifié ✔", icon: "✔", color: "transparent", svg: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 1l2.2 1.6 2.7-.2.9 2.5 2.3 1.4-.6 2.7 1 2.5-2 1.8-.3 2.7-2.7.6-1.5 2.3-2.5-1-2.5 1-1.5-2.3-2.7-.6-.3-2.7-2-1.8 1-2.5L1.9 6.3l2.3-1.4.9-2.5 2.7.2Z" fill="#3b8cf5"/><path d="m6.3 10.2 2.5 2.4 5-5" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>' },
        { id: "topTen", name: "Top 10", color: "transparent",
          svg: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h10v4a5 5 0 0 1-10 0Z" fill="#fbbf24" stroke="#b45309" stroke-width="1.2"/><path d="M7 4H3.5v1.5A3.5 3.5 0 0 0 7 9M17 4h3.5v1.5A3.5 3.5 0 0 1 17 9" fill="none" stroke="#b45309" stroke-width="1.4"/><path d="M10.5 12h3v4h-3zM8 17h8v3H8z" fill="#d97706"/></svg>' },
        { id: "artist", name: "Bug Hunter", color: "transparent",
          svg: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M8.6 3.6c2.9-1.6 6.4-.6 7.6 2.3.9 2.2.5 5.4-.6 8.2-.5 1.3-1.8 1.7-2.6.9-.6-.6-.5-1.5-1-2.3-.6-1-1.9-1.3-3-2" fill="#7fe0a8"/><path d="M11.4 4.3c-1.6.1-2.9 1.3-3.2 2.9" fill="none" stroke="#5fc98d" stroke-width=".9" stroke-linecap="round" opacity=".7"/><ellipse cx="10.4" cy="6.6" rx="3.9" ry="3.4" transform="rotate(-35 10.4 6.6)" fill="#3f9e63"/><path d="M7.7 9.4 2.6 15.6" stroke="#3f9e63" stroke-width="2.1" stroke-linecap="round"/></svg>' }
    ]
};

// dessine un badge : image SVG si le badge en a une, sinon son caractère
function neonBadgeIcon(node, d) {
    if (d.svg) node.innerHTML = d.svg;
    else node.textContent = d.icon || "★";
    return node;
}

function getGiftItems(type) {
    if (type === "cape") return SHOP_CATALOG.capes.map(c => ({ id: c.id, name: c.name }));
    if (type === "skin") return SHOP_CATALOG.skins.filter(c => c.id !== "jake").map(c => ({ id: c.id, name: c.name }));
    if (type === "accessory") return SHOP_CATALOG.accessories.map(c => ({ id: c.id, name: c.name }));
    if (type === "trail") {
        const list = SHOP_CATALOG.trails.filter(t => t.id).map(t => ({ id: t.id, name: t.name }));
        if (!list.some(t => t.id === "echo_arc")) list.push({ id: "echo_arc", name: "ÉCHO ARC-EN-CIEL" });
        return list;
    }
    return GIFT_EXTRA_ITEMS[type] || [];
}

// ======================================================
// RÉCEPTION DES OBJETS OFFERTS (à la connexion du joueur)
// ======================================================
async function syncGrantedItems(playerId) {
    const granted = { cape: [], trail: [], aura: [], badge: [], skin: [], accessory: [] };
    const missing = e => e && (e.code === "42P01" || e.code === "PGRST205");

    const { data: items, error: itemsError } = await supabaseClient
        .from("neon_player_items")
        .select("item_type, item_id")
        .eq("player_id", playerId);

    if (itemsError && !missing(itemsError)) console.error("Erreur de chargement des objets :", itemsError);
    (items || []).forEach(r => { if (granted[r.item_type] && !granted[r.item_type].includes(r.item_id)) granted[r.item_type].push(r.item_id); });

    // ancien système : cape certifiée offerte dans neon_player_capes
    const { data: legacy, error: legacyError } = await supabaseClient
        .from("neon_player_capes")
        .select("cape_id")
        .eq("player_id", playerId);

    if (legacyError && !missing(legacyError)) console.error("Erreur de chargement des capes :", legacyError);
    (legacy || []).forEach(r => { if (!granted.cape.includes(r.cape_id)) granted.cape.push(r.cape_id); });

    // si le chargement a échoué (réseau, etc.), on ne retire rien
    if ((itemsError && !missing(itemsError)) || (legacyError && !missing(legacyError))) return;

    let previous = [];
    try { previous = JSON.parse(localStorage.getItem("neonServerCapes") || "[]"); } catch (e) {}

    // les capes offertes qui ont été retirées disparaissent (la certifiée ne dépend jamais du localStorage)
    ownedCapes = ownedCapes.filter(id => !(previous.includes(id) || id === "certified") || granted.cape.includes(id));
    granted.cape.forEach(id => {
        if (SHOP_CATALOG.capes.some(c => c.id === id) && !ownedCapes.includes(id)) ownedCapes.push(id);
    });
    if (equippedCape && !ownedCapes.includes(equippedCape)) equippedCape = "";

    // skins, accessoires, traînées : on ne retire que ce que le cadeau avait ajouté
    const lire = k => { try { return JSON.parse(localStorage.getItem(k) || "[]"); } catch (e) { return []; } };
    const appliquer = (possedes, offerts, cle) => {
        const avant = lire(cle);
        const reste = possedes.filter(id => !avant.includes(id) || offerts.includes(id));
        const ajoutes = avant.filter(id => offerts.includes(id));
        offerts.forEach(id => {
            if (!reste.includes(id)) { reste.push(id); if (!ajoutes.includes(id)) ajoutes.push(id); }
        });
        localStorage.setItem(cle, JSON.stringify(ajoutes));
        return reste;
    };
    ownedSkins = appliquer(ownedSkins, granted.skin, "neonServerSkins");
    ownedAccessories = appliquer(ownedAccessories, granted.accessory, "neonServerAccessories");
    if (!ownedSkins.includes(equippedSkin)) equippedSkin = "jake";
    if (equippedAccessory && !ownedAccessories.includes(equippedAccessory)) equippedAccessory = "";
    localStorage.setItem("neonOwnedTrails", JSON.stringify(appliquer(lire("neonOwnedTrails"), granted.trail, "neonServerTrails")));
    if (granted.trail.includes("echo_arc") && !SHOP_CATALOG.trails.some(t => t.id === "echo_arc")) {
        SHOP_CATALOG.trails.push({ id: "echo_arc", name: "ÉCHO ARC-EN-CIEL", price: 0, description: "Offerte par le développeur." });
    }

    localStorage.setItem("neonServerCapes", JSON.stringify(granted.cape));
    localStorage.setItem("neonBadges", JSON.stringify(granted.badge));
    localStorage.setItem("neonTrails", JSON.stringify(granted.trail));
    localStorage.setItem("neonAuras", JSON.stringify(granted.aura));
}

function createDeveloperTools() {
    if (!isDeveloper) return;

    if (document.getElementById("neonDeveloperBadge")) return;

    // STYLE
    const style = document.createElement("style");

    style.textContent = `
        #neonDeveloperBadge {
            position: fixed;
            top: 15px;
            right: 15px;
            z-index: 1000000;
            padding: 10px 16px;
            border: 1px solid #ffd700;
            border-radius: 12px;
            background: linear-gradient(135deg, #402500, #a66b00);
            color: #fff2a0;
            font-weight: 900;
            font-size: 13px;
            letter-spacing: 1px;
            cursor: pointer;
            box-shadow: 0 0 18px #ffcc00aa;
        }

        #neonDeveloperMenu {
            display: none;
            position: fixed;
            inset: 0;
            z-index: 1000001;
            align-items: center;
            justify-content: center;
            background: #000d;
            font-family: Arial, sans-serif;
        }

        #neonDeveloperMenu.open {
            display: flex;
        }

        .neon-dev-panel {
            width: min(760px, 94%);
            max-height: 92vh;
            overflow-y: auto;
            padding: 25px;
            text-align: center;
            border: 2px solid #ffd700;
            border-radius: 20px;
            background: linear-gradient(145deg, #241700, #090716);
            color: white;
            box-shadow: 0 0 30px #ffcc0066;
        }

        .neon-dev-panel h2 {
            color: #ffd700;
            text-shadow: 0 0 12px #ffcc00;
        }

        .neon-dev-button {
            display: block;
            width: 100%;
            margin-top: 13px;
            padding: 13px;
            border: 0;
            border-radius: 10px;
            background: linear-gradient(90deg, #9b6500, #e6ad00);
            color: white;
            font-weight: bold;
            cursor: pointer;
        }

        .neon-dev-close {
            background: #393342;
        }

        .neon-dev-section {
            margin-top: 22px;
            padding: 16px;
            border: 1px solid #3498ff;
            border-radius: 12px;
            text-align: left;
        }
        .neon-dev-section h3 { margin: 0 0 12px; color: #3498ff; text-align: center; }
        .neon-dev-section label { display: block; margin: 10px 0 4px; font-size: 12px; font-weight: bold; color: #9fc8ff; }
        .neon-dev-section input,
        .neon-dev-section select {
            box-sizing: border-box;
            width: 100%;
            padding: 11px;
            border: 1px solid #3498ff;
            border-radius: 8px;
            background: #fff;
            color: #111;
            font-size: 14px;
        }
        .neon-dev-section select:disabled { background: #cfd4dc; color: #555; }
        .neon-dev-row { display: flex; gap: 10px; }
        .neon-dev-row > * { flex: 1; }
        .neon-dev-cats { display: flex; flex-wrap: wrap; gap: 8px; }
        .neon-dev-cats button { flex: 1 1 30%; padding: 11px; border: 1px solid #3498ff; border-radius: 8px; background: #14203a; color: #fff; font-weight: bold; cursor: pointer; }
        .neon-dev-cats button.on { background: #3498ff; }
        .neon-dev-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(130px, 1fr)); gap: 8px; margin-top: 10px; }
        .neon-dev-card { display: flex; flex-direction: column; justify-content: space-between; gap: 8px; padding: 10px; border-radius: 10px; background: #14203a; text-align: center; font-size: 13px; font-weight: bold; }
        .neon-dev-thumb { display: flex; align-items: center; justify-content: center; height: 150px; border: 1px solid #4fd8d0; border-radius: 10px; background: #0f1836; font-size: 64px; overflow: hidden; }
        .neon-dev-thumb img, .neon-dev-thumb canvas { display: block; height: 100%; width: auto; max-width: 100%; object-fit: contain; }
        .neon-dev-card button { padding: 9px; border: 0; border-radius: 8px; background: #1f9d4c; color: #fff; font-weight: 900; cursor: pointer; }
        .neon-dev-card button.retirer { background: #8a1c2b; }
        .neon-dev-card button:disabled { opacity: .5; }
        .neon-dev-danger { background: linear-gradient(90deg, #8a1c2b, #d6314a); }
        .neon-dev-secondary { background: #2a3a5c; }
        .neon-dev-button:disabled { opacity: .45; cursor: not-allowed; }
        .neon-dev-msg { margin-top: 12px; padding: 10px 12px; border-radius: 8px; font-size: 13px; line-height: 1.4; }
        .neon-dev-msg:empty { display: none; }
        .neon-dev-msg.ok { background: #0d3a1f; color: #8dffb4; }
        .neon-dev-msg.err { background: #4a1119; color: #ffb3bd; }
        .neon-dev-listtitle { margin: 14px 0 6px; font-size: 12px; font-weight: bold; color: #9fc8ff; }
        .neon-dev-listrow {
            display: flex; align-items: center; justify-content: space-between; gap: 10px;
            margin-bottom: 6px; padding: 8px 10px; border-radius: 8px; background: #14203a; font-size: 13px;
        }
        .neon-dev-listrow button {
            border: 0; border-radius: 6px; padding: 6px 10px; background: #8a1c2b; color: #fff; font-weight: bold; cursor: pointer;
        }
    `;

    document.head.appendChild(style);

    // BADGE
    const badge = document.createElement("button");
    badge.id = "neonDeveloperBadge";
    badge.textContent = "👑 DÉVELOPPEUR";

    document.body.appendChild(badge);

    // MENU
    const menu = document.createElement("div");
    menu.id = "neonDeveloperMenu";

    menu.innerHTML = `
        <div class="neon-dev-panel">

            <h2>👑 ESPACE DÉVELOPPEUR</h2>

            <p>Bienvenue dans ton espace secret !</p>

            <button class="neon-dev-button" id="devUnlockAll">
                🔓 DÉBLOQUER TOUS LES SKINS ET CAPES
            </button>
            <div class="neon-dev-section">
                <h3>🎁 OFFRIR UN OBJET À UN JOUEUR</h3>

                <label for="devGiftPseudo">Pseudo du joueur</label>
                <input id="devGiftPseudo" type="text" list="devPseudoList" placeholder="Pseudo du joueur" autocomplete="off">
                <datalist id="devPseudoList"></datalist>
                <button class="neon-dev-button" id="devGiftValider" type="button">✔ VALIDER LE PSEUDO</button>

                <div id="devGiftChoix" style="display:none">
                    <div class="neon-dev-listtitle" id="devGiftQuestion"></div>
                    <div class="neon-dev-cats" id="devGiftCats"></div>
                    <div class="neon-dev-grid" id="devGiftGrid"></div>
                </div>

                <button class="neon-dev-button neon-dev-secondary" id="devGiftShow" type="button">👁️ VOIR LES OBJETS DU JOUEUR</button>

                <div id="devGiftResult" class="neon-dev-msg" aria-live="polite"></div>
                <div id="devGiftListBox"></div>
            </div>

            <button class="neon-dev-button neon-dev-close" id="devClose">
                ✕ FERMER
            </button>

        </div>
    `;

    document.body.appendChild(menu);

    // OUVRIR LE MENU
    function openDeveloperMenu() {
        menu.classList.add("open");
    }

    function closeDeveloperMenu() {
        menu.classList.remove("open");
    }

    badge.onclick = openDeveloperMenu;

    document.getElementById("devClose").onclick =
        closeDeveloperMenu;

    menu.addEventListener("click", event => {
        if (event.target === menu) {
            closeDeveloperMenu();
        }
    });

    // DÉBLOCAGE TOTAL
    document.getElementById("devUnlockAll").onclick = () => {

        ownedSkins = SHOP_CATALOG.skins.map(skin => skin.id);

        ownedCapes = SHOP_CATALOG.capes.map(cape => cape.id);

        saveShop();
        renderShop();

        alert("👑 Tous les skins et toutes les capes sont débloqués !");
    };
// ---------- OFFRIR / RETIRER UN OBJET ----------
    const giftPseudo = document.getElementById("devGiftPseudo");
    const giftResult = document.getElementById("devGiftResult");
    const giftListBox = document.getElementById("devGiftListBox");
    const giftChoix = document.getElementById("devGiftChoix");
    const giftCats = document.getElementById("devGiftCats");
    const giftGrid = document.getElementById("devGiftGrid");
    let giftPlayer = null;   // joueur validé
    let giftCat = "";        // catégorie ouverte

    function giftMessage(text, ok) {
        giftResult.textContent = text;
        giftResult.className = "neon-dev-msg " + (ok ? "ok" : "err");
    }

    function giftError(error) {
        if (error.code === "23505") return "Ce joueur possède déjà cet objet.";
        if (error.code === "42P01" || error.code === "PGRST205") return "❌ Table manquante : exécute supabase-items.sql dans Supabase (SQL Editor).";
        if (error.code === "42501") return "❌ Permission refusée par Supabase : vérifie les règles de supabase-items.sql.";
        return "❌ " + (error.message || "Erreur inconnue");
    }

    function giftName(type, id) {
        const found = getGiftItems(type).find(i => i.id === id);
        return found ? found.name : id;
    }

    // suggestions de pseudos
    let suggestTimer = null;
    giftPseudo.addEventListener("input", () => {
        clearTimeout(suggestTimer);
        const q = giftPseudo.value.trim().replace(/[%_]/g, "");
        if (q.length < 2) return;
        suggestTimer = setTimeout(async () => {
            const { data } = await supabaseClient.from("neon_players").select("pseudo").ilike("pseudo", q + "%").limit(8);
            const dl = document.getElementById("devPseudoList");
            dl.innerHTML = "";
            (data || []).forEach(p => {
                const o = document.createElement("option");
                o.value = p.pseudo;
                dl.appendChild(o);
            });
        }, 250);
    });

    async function findGiftPlayer() {
        const pseudo = giftPseudo.value.trim();
        if (!pseudo) { giftMessage("Entre le pseudo du joueur.", false); return null; }
        const { data: p, error } = await supabaseClient
            .from("neon_players").select("id, pseudo").eq("pseudo", pseudo).maybeSingle();
        if (error || !p) { giftMessage("❌ Joueur introuvable : " + pseudo, false); return null; }
        return p;
    }

    async function removeGift(player, type, id) {
        const { data, error } = await supabaseClient
            .from("neon_player_items").delete()
            .eq("player_id", player.id).eq("item_type", type).eq("item_id", id).select();
        const tableMissing = error && (error.code === "42P01" || error.code === "PGRST205");
        if (error && !tableMissing) { giftMessage(giftError(error), false); return false; }
        let removed = tableMissing ? 0 : (data || []).length;
        if (type === "cape") { // ancien système (cape certifiée)
            const legacy = await supabaseClient
                .from("neon_player_capes").delete()
                .eq("player_id", player.id).eq("cape_id", id).select();
            removed += ((legacy && legacy.data) || []).length;
        }
        if (!removed) { giftMessage("Ce joueur ne possède pas cet objet (ou Supabase refuse la suppression).", false); return false; }
        return true;
    }

    async function giftRows(player) {
        const rows = [];
        const a = await supabaseClient.from("neon_player_items").select("item_type, item_id").eq("player_id", player.id);
        ((a && a.data) || []).forEach(r => rows.push({ type: r.item_type, id: r.item_id }));
        const b = await supabaseClient.from("neon_player_capes").select("cape_id").eq("player_id", player.id);
        ((b && b.data) || []).forEach(r => {
            if (!rows.some(x => x.type === "cape" && x.id === r.cape_id)) rows.push({ type: "cape", id: r.cape_id });
        });
        return rows;
    }

    async function refreshGiftList(player) {
        giftListBox.innerHTML = "";
        const rows = await giftRows(player);

        const title = document.createElement("div");
        title.className = "neon-dev-listtitle";
        title.textContent = "Objets offerts à " + player.pseudo + " (" + rows.length + ")";
        giftListBox.appendChild(title);

        if (!rows.length) {
            const empty = document.createElement("div");
            empty.className = "neon-dev-listrow";
            empty.textContent = "Aucun objet offert pour l'instant.";
            giftListBox.appendChild(empty);
            return;
        }

        rows.forEach(r => {
            const row = document.createElement("div");
            row.className = "neon-dev-listrow";
            const label = document.createElement("span");
            const t = GIFT_TYPES.find(x => x.id === r.type);
            label.textContent = (t ? t.label : r.type) + " — " + giftName(r.type, r.id);
            const del = document.createElement("button");
            del.type = "button";
            del.textContent = "✕ Retirer";
            del.setAttribute("aria-label", "Retirer " + giftName(r.type, r.id));
            del.onclick = async () => {
                if (await removeGift(player, r.type, r.id)) {
                    giftMessage("🗑️ " + giftName(r.type, r.id) + " retiré à " + player.pseudo + ". Il le perdra à sa prochaine connexion.", true);
                    refreshGiftList(player);
                    renderGiftGrid();
                }
            };
            row.appendChild(label);
            row.appendChild(del);
            giftListBox.appendChild(row);
        });
    }

    async function giveGift(player, type, id) {
        if (!isDeveloper) return false;
        const { data: authData } = await supabaseClient.auth.getUser();
        if (!authData || !authData.user) { giftMessage("❌ Session développeur introuvable !", false); return false; }
        let { error } = await supabaseClient.from("neon_player_items").insert({
            player_id: player.id,
            item_type: type,
            item_id: id,
            granted_by: authData.user.id
        });

        // table pas encore créée : les capes passent par l'ancienne table
        if (error && (error.code === "42P01" || error.code === "PGRST205") && type === "cape") {
            error = (await supabaseClient.from("neon_player_capes").insert({
                player_id: player.id, cape_id: id, granted_by: authData.user.id
            })).error;
        }

        if (error) { giftMessage(giftError(error), false); return false; }
        giftMessage("🎁 " + giftName(type, id) + " offert à " + player.pseudo + " ! Il le recevra à sa prochaine connexion.", true);
        return true;
    }

    // le même aperçu que dans le casier
    function giftPreview(type, it) {
        const box = document.createElement("div");
        box.className = "neon-dev-thumb";
        const image = src => {
            const img = new Image();
            img.alt = "";
            img.src = src;
            box.appendChild(img);
        };
        if (type === "cape" && window.neonCapeCanvas) box.appendChild(window.neonCapeCanvas(it.id));
        else if (type === "skin") image("carte-" + it.id + ".webp");
        else if (type === "trail") image("lane-echo.webp");
        else if (type === "accessory" && it.id === "no_face" && window.neonNoFaceThumb) {
            window.neonNoFaceThumb().then(url => { if (url) image(url); });
        } else {
            const badge = (GIFT_EXTRA_ITEMS[type] || []).find(b => b.id === it.id);
            if (badge) neonBadgeIcon(box, badge);
            else box.textContent = type === "accessory" ? "👑" : "🌟";
            if (badge && badge.color) box.style.color = badge.color;
        }
        return box;
    }

    // les objets d'une catégorie, chacun avec son bouton DONNER
    async function renderGiftGrid() {
        const player = giftPlayer, type = giftCat;
        if (!player || !type) return;
        const rows = await giftRows(player);
        if (player !== giftPlayer || type !== giftCat) return;
        giftGrid.innerHTML = "";
        const items = getGiftItems(type);
        if (!items.length) giftGrid.textContent = "Aucun objet de ce type pour l'instant.";
        items.forEach(it => {
            const offert = rows.some(r => r.type === type && r.id === it.id);
            const card = document.createElement("div");
            card.className = "neon-dev-card";
            const apercu = giftPreview(type, it);
            const nom = document.createElement("span");
            nom.textContent = (offert ? "✓ " : "") + it.name;
            const btn = document.createElement("button");
            btn.type = "button";
            btn.textContent = offert ? "RETIRER" : "DONNER";
            if (offert) btn.className = "retirer";
            btn.onclick = async () => {
                btn.disabled = true;
                let ok;
                if (offert) {
                    ok = await removeGift(player, type, it.id);
                    if (ok) giftMessage("🗑️ " + it.name + " retiré à " + player.pseudo + ".", true);
                } else ok = await giveGift(player, type, it.id);
                if (ok) renderGiftGrid(); else btn.disabled = false;
            };
            card.append(apercu, nom, btn);
            giftGrid.appendChild(card);
        });
    }

    function resetGift() {
        giftPlayer = null; giftCat = "";
        giftChoix.style.display = "none";
        giftGrid.innerHTML = ""; giftListBox.innerHTML = "";
        giftResult.textContent = ""; giftResult.className = "neon-dev-msg";
        Array.from(giftCats.children).forEach(b => b.classList.remove("on"));
    }

    async function validerPseudo() {
        resetGift();
        const player = await findGiftPlayer();
        if (!player) return;
        giftPlayer = player;
        document.getElementById("devGiftQuestion").textContent = "Que veux-tu donner à " + player.pseudo + " ?";
        giftChoix.style.display = "block";
    }

    GIFT_TYPES.forEach(t => {
        const b = document.createElement("button");
        b.type = "button";
        b.textContent = t.label;
        b.onclick = () => {
            giftCat = t.id;
            Array.from(giftCats.children).forEach(x => x.classList.toggle("on", x === b));
            giftGrid.textContent = "Chargement...";
            renderGiftGrid();
        };
        giftCats.appendChild(b);
    });
    document.getElementById("devGiftValider").onclick = validerPseudo;
    giftPseudo.addEventListener("keydown", e => { if (e.key === "Enter") validerPseudo(); });
    giftPseudo.addEventListener("input", resetGift);

    document.getElementById("devGiftShow").onclick = async () => {
        if (!isDeveloper) return;
        const player = await findGiftPlayer();
        if (player) { giftResult.textContent = ""; giftResult.className = "neon-dev-msg"; refreshGiftList(player); }
    };

    // RACCOURCI SECRET : CTRL + MAJ + D
    window.addEventListener("keydown", event => {
        if (
            event.ctrlKey &&
            event.shiftKey &&
            event.key.toLowerCase() === "d"
        ) {
            event.preventDefault();
            openDeveloperMenu();
        }
    });
}
// ======================================================
// STYLE DE LA BOUTIQUE
// ======================================================

function createShopStyles() {
    if (document.getElementById("neonShopStyles")) return;

    const style = document.createElement("style");
    style.id = "neonShopStyles";

    style.textContent = `
        #neonShop {
            position: fixed;
            inset: 0;
            z-index: 99999;
            display: none;
            align-items: center;
            justify-content: center;
            padding: 18px;
            background: radial-gradient(ellipse at 50% 0%, #ff850033, transparent 60%), rgba(5,5,5,0.96);
            backdrop-filter: blur(12px);
            font-family: Arial, sans-serif;
            color: white;
        }

        #neonShop.open {
    display: flex !important;
}

        .neon-shop-panel {
            position: relative;
            width: min(850px, 100%);
            max-height: 90vh;
            overflow-y: auto;
            border: 2px solid #ff8500;
            border-radius: 22px;
            padding: 25px;
            background: linear-gradient(145deg, #252525, #101010);
            box-shadow: 0 0 25px #ff850044, inset 0 0 25px #ff850011;
        }

        .neon-shop-title {
            text-align: center;
            font-size: clamp(27px, 5vw, 43px);
            font-weight: 1000;
            letter-spacing: 5px;
            color: #ff9a1f;
            text-shadow: 0 0 18px #ff8500;
            margin: 5px 0 8px;
        }

        .neon-shop-subtitle {
            text-align: center;
            color: #c7c7c7;
            margin-bottom: 20px;
            font-size: 13px;
        }

        .neon-shop-wallet {
            display: flex;
            justify-content: center;
            align-items: center;
            flex-wrap: wrap;
            gap: 22px;
            margin-bottom: 20px;
            font-weight: bold;
            font-size: 18px;
        }

        .neon-shop-coins {
            color: #ffbd35;
            text-shadow: 0 0 10px #ff8500;
        }

        .neon-shop-diamonds {
            color: #53eaff;
            text-shadow: 0 0 10px #00cfff;
        }

        .neon-shop-tabs {
            display: flex;
            justify-content: center;
            gap: 12px;
            margin-bottom: 22px;
        }

        .neon-shop-tab {
            border: 1px solid #a85b16;
            background: #292929;
            color: white;
            padding: 12px 30px;
            border-radius: 12px;
            cursor: pointer;
            font-weight: bold;
            letter-spacing: 2px;
            transition: 0.2s;
        }

        .neon-shop-tab.active {
            background: linear-gradient(180deg, #ffad33, #f06b00);
            border-color: #ffd36a;
            color: #171717;
            box-shadow: 0 0 17px #ff850055;
        }

        .neon-shop-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
    gap: 15px;
    position: relative;
}

#shopPreview3DCanvas,
#shopSkinPreview3DCanvas {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    pointer-events: none;
    z-index: 2;
    background: transparent !important;
    border: none !important;
    outline: none !important;
    display: block;
}
        .neon-shop-card {
            position: relative;
            overflow: hidden;
            padding: 17px;
            min-height: 210px;
            text-align: center;
            border: 1px solid #494949;
            border-bottom: 3px solid #ff8500;
            border-radius: 16px;
            background: linear-gradient(150deg, #303030, #171717);
            transition: 0.2s;
        }

        .neon-shop-card:hover {
            transform: translateY(-4px);
            border-color: #ff9a1f;
            box-shadow: 0 0 18px #ff850044;
        }

        .neon-shop-preview {
    height: 90px;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 53px;
    margin-bottom: 0px;
    background: radial-gradient(circle, #303744 0%, #171d29 100%);
    border-radius: 10px;
    filter: drop-shadow(0 0 12px currentColor);
}

        .neon-shop-preview[data-preview-type="skin"] {
            height: 130px;
        }


        .neon-shop-card h3 {
            margin: 5px 0;
            font-size: 16px;
            letter-spacing: 1px;
        }

        .neon-shop-card p {
            color: #c7c7c7;
            font-size: 12px;
            min-height: 30px;
        }

        .neon-shop-price {
            color: #ffbd35;
            font-weight: bold;
            margin: 9px 0;
        }

        .neon-shop-action {
            width: 100%;
            padding: 10px;
            border: 0;
            border-radius: 9px;
            cursor: pointer;
            color: #171717;
            background: linear-gradient(180deg, #ffad33, #ed6900);
            font-weight: bold;
            letter-spacing: 1px;
            transition: 0.2s;
        }

        .neon-shop-action:hover {
            filter: brightness(1.2);
            transform: translateY(-2px);
        }

        .neon-shop-action.equipped {
            background: #176b49;
            color: white;
            cursor: default;
        }

        .neon-shop-action.locked {
            background: #454545;
            color: white;
        }

        .neon-shop-close {
            display: block;
            margin: 23px auto 0;
            padding: 11px 35px;
            border: 1px solid #ff8500;
            border-radius: 10px;
            color: white;
            background: #292929;
            cursor: pointer;
            font-weight: bold;
            transition: 0.2s;
        }

        .neon-shop-close:hover {
            background: #ed6900;
        }

        .neon-shop-message {
            text-align: center;
            min-height: 22px;
            color: #ffbd35;
            margin-top: 12px;
            font-size: 13px;
        }

        #diamondRewardMessage {
            position: fixed;
            z-index: 99998;
            top: 18%;
            left: 50%;
            transform: translateX(-50%);
            padding: 13px 25px;
            border: 1px solid #ffbd35;
            border-radius: 14px;
            background: #202020ee;
            color: #ffbd35;
            font-size: 20px;
            font-weight: 900;
            text-shadow: 0 0 12px #ff8500;
            box-shadow: 0 0 25px #ff850077;
            pointer-events: none;
            opacity: 0;
            transition: opacity 0.3s;
        }

        @media(max-width: 500px) {
            .neon-shop-panel {
                padding: 15px;
            }

            .neon-shop-tab {
                padding: 11px 20px;
            }
        }
    `;

    document.head.appendChild(style);
}

// ======================================================
// CRÉATION HTML BOUTIQUE
// ======================================================

function createShop() {
    if (document.getElementById("neonShop")) {
        shopElement = document.getElementById("neonShop");
        return;
    }

    createShopStyles();

    shopElement = document.createElement("div");
    shopElement.id = "neonShop";

    const sections = [["skins", "🧑 SKINS"], ["capes", "🦸 CAPES"],
                      ["trails", "✨ TRAÎNÉES"], ["accessories", "🫥 ACCESSOIRES"]];
    sections.unshift(["boxes", "📦 BOÎTES"]);
    const gridId = key => "shopGrid_" + key;

    shopElement.innerHTML = `
        <header class="shop-bar">
            <button class="shop-back" id="closeNeonShop">← Retour au menu</button>
            <nav>${sections.map(x => `<button data-go="${x[0]}">${x[1]}</button>`).join("")}</nav>
            <div class="shop-money">
                <span>💎 <b id="shopDiamonds">0</b></span>
            </div>
        </header>
        <main class="neon-shop-panel">
            <h1 class="neon-shop-title">BOUTIQUE</h1>
            <p class="shop-sub">Fais défiler pour tout découvrir</p>
            ${sections.map(x => `
            <section id="shopSection_${x[0]}">
                <h2>${x[1]}</h2>
                <div class="neon-shop-grid" id="${gridId(x[0])}"></div>
            </section>`).join("")}
        </main>
        <div class="neon-shop-message" id="shopMessage"></div>
    `;

    const page = document.createElement("style");
    page.textContent = `
        #neonShop { display:none; flex-direction:column; align-items:stretch; justify-content:flex-start;
            padding:0; overflow-y:auto; scroll-behavior:smooth; backdrop-filter:none;
            background:linear-gradient(#0b1a3a,#16325f 50%,#0b1a3a) fixed; }
        #neonShop .shop-bar { position:sticky; top:0; z-index:20; display:flex; flex-wrap:wrap; gap:12px;
            align-items:center; justify-content:space-between; padding:14px 22px; background:#081430f2;
            border-bottom:5px solid #f4f9ff; }
        #neonShop .shop-bar button { border:0; border-radius:999px; padding:11px 18px; cursor:pointer;
            font-weight:800; color:#fff; background:#ffffff1c; }
        #neonShop .shop-bar button:hover { background:#ffffff3a; }
        #neonShop .shop-bar .shop-back { background:#c8243a; font-size:16px; }
        #neonShop nav { display:flex; flex-wrap:wrap; gap:8px; }
        #neonShop .shop-money { display:flex; gap:16px; font-size:17px; }
        #neonShop .neon-shop-panel { width:min(1200px,100%); max-height:none; overflow:visible; margin:0 auto;
            box-sizing:border-box; flex:none; border:0; background:none; box-shadow:none; padding:24px 22px 80px; }
        #neonShop .neon-shop-title { text-align:center; font-size:48px; margin:10px 0 0; }
        #neonShop .shop-sub { text-align:center; opacity:.7; }
        #neonShop section { padding-top:34px; scroll-margin-top:90px; }
        #neonShop section h2 { font-size:28px; border-bottom:3px solid #ffffff40; padding-bottom:10px; }
        #neonShop .neon-shop-grid { grid-template-columns:repeat(auto-fill,minmax(230px,1fr)); gap:20px; }
        #neonShop .neon-shop-card { background:linear-gradient(160deg,#24467a,#10254a); border:1px solid #9fc6ff55;
            border-top:6px solid #f4f9ff; border-bottom:3px solid #c8243a; }
        #neonShop .neon-shop-preview { height:200px; box-sizing:border-box; padding:0; opacity:1;
            display:flex; align-items:center; justify-content:center; font-size:64px;
            background:#ffffff12; border:0; box-shadow:none; }
        #neonShop .neon-shop-message { position:fixed; left:50%; bottom:24px; transform:translateX(-50%);
            z-index:30; background:#081430; padding:12px 22px; border-radius:999px; }
        #neonShop .neon-shop-message:empty { display:none; }
    `;
    shopElement.appendChild(page);

    document.body.appendChild(shopElement);

    shopElement.querySelectorAll("[data-go]").forEach(button => {
        button.onclick = () => changeShopTab(button.dataset.go);
    });
    document.getElementById("closeNeonShop").onclick = closeShop;

    renderShop();
}

// ======================================================
// CHANGER D'ONGLET
// ======================================================

function changeShopTab(tab) {
    const section = document.getElementById("shopSection_" + tab);
    if (section) section.scrollIntoView({ behavior: "smooth" });
}

// ======================================================
// AFFICHER LES ARTICLES
// ======================================================
// Aperçus des capes (inventaire et boutique) : même modèle, mêmes animations qu'en jeu
const capePreviewModels = {};

function getCapePreviewModel(id) {
    if (!capePreviewModels[id]) {
        const model = buildCape(id);
        model.cape.position.set(0, 0, 0);
        model.cape.userData.lastPhase = -1;
        capePreviewModels[id] = model;
    }
    return capePreviewModels[id];
}

function animateCapePreview(id, model, time) {
    const data = model.cape.userData;
    const material = model.cloth.material;
    if (id === "tinso_gold") setTinsoGoldFrame(material, tinsoGoldFrameAt(time));
    if (id === "krp") setKrpFrame(material, krpFrameAt(time));
    if (id === "rxn_ink") setRxnInkFrame(material, rxnInkFrameAt(time));
    if (id === "encre") setEncreFrame(material, rxnInkFrameAt(time));
    if (id === "vague") setVagueFrame(material, rxnInkFrameAt(time));
    if (id === "rxn" || id === "rxn_white") {
        const phase = Math.floor(time) % 2;
        if (phase !== data.lastPhase) {
            data.lastPhase = phase;
            data.drawCapeLogo(phase ? "moon" : "rxn");
            data.logoTexture.needsUpdate = true;
        }
    }
    if (player) softCape(model.cape, model.cloth, time);
}

// scène avec la cape vue de dos ; aspect = largeur / hauteur de la vignette
function createCapePreviewScene() {
    const scene = new THREE.Scene();
    scene.add(new THREE.HemisphereLight(0xffffff, 0x7189a0, 0.85));
    const light = new THREE.DirectionalLight(0xffffff, 0.45);
    light.position.set(2, 4, -5);
    scene.add(light);
    const camera = new THREE.OrthographicCamera(-0.85, 0.85, 1.02, -1.02, 0.1, 20);
    camera.position.set(0, 1.04, -6);
    camera.lookAt(0, 1.04, 0);
    function fit(aspect) {
        const halfHeight = Math.max(1.02, 0.85 / aspect);
        camera.left = -halfHeight * aspect;
        camera.right = halfHeight * aspect;
        camera.top = halfHeight;
        camera.bottom = -halfHeight;
        camera.updateProjectionMatrix();
    }
    return { scene, camera, fit };
}

function setupShopCapePreviews() {
    const grid = document.getElementById("shopGrid_capes");
    if (!grid) return;

    let canvas = shopPreviewRenderer
        ? shopPreviewRenderer.domElement
        : document.getElementById("shopPreview3DCanvas");

    if (!canvas) {
        canvas = document.createElement("canvas");
        canvas.id = "shopPreview3DCanvas";
    }

    if (canvas.parentNode !== grid) grid.appendChild(canvas);

    if (!shopPreviewRenderer) {
        shopPreviewRenderer = new THREE.WebGLRenderer({
            canvas: canvas,
            alpha: true,
            antialias: true
        });
        shopPreviewRenderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
        shopPreviewRenderer.setClearColor(0x000000, 0);
        shopPreviewScene = createCapePreviewScene();
    }

    if (shopPreviewAnimation) {
        cancelAnimationFrame(shopPreviewAnimation);
        shopPreviewAnimation = null;
    }

    shopPreviewItems = [];
    grid.querySelectorAll('.neon-shop-preview[data-preview-type="cape"]').forEach(preview => {
        const id = preview.dataset.previewId;
        if (id) shopPreviewItems.push({ id, preview });
    });

    function animatePreviews() {
        if (!shopElement || !shopElement.classList.contains("open")) {
            shopPreviewAnimation = null;
            return;
        }

        const width = grid.clientWidth;
        const height = grid.clientHeight;

        if (width && height) {
            const { scene, camera, fit } = shopPreviewScene;
            shopPreviewRenderer.setSize(width, height, false);

            const canvasRect = canvas.getBoundingClientRect();
            const time = performance.now() * 0.001;

            shopPreviewRenderer.setScissorTest(false);
            shopPreviewRenderer.clear();
            shopPreviewRenderer.setScissorTest(true);

            shopPreviewItems.forEach(item => {
                const rect = item.preview.getBoundingClientRect();
                const w = rect.width;
                const h = rect.height;
                if (w <= 0 || h <= 0 || rect.bottom < 0 || rect.top > window.innerHeight) return;

                const x = rect.left - canvasRect.left;
                const y = canvasRect.bottom - rect.bottom;
                shopPreviewRenderer.setViewport(x, y, w, h);
                shopPreviewRenderer.setScissor(x, y, w, h);

                const model = getCapePreviewModel(item.id);
                animateCapePreview(item.id, model, time);
                fit(w / h);
                scene.add(model.cape);
                shopPreviewRenderer.render(scene, camera);
                scene.remove(model.cape);
            });

            shopPreviewRenderer.setScissorTest(false);
        }

        shopPreviewAnimation = requestAnimationFrame(animatePreviews);
    }

    animatePreviews();
}
function setupShopSkinPreviews() {
    const grid = document.getElementById("shopGrid_skins");
    if (!grid) return;

    let canvas = shopSkinRenderer
        ? shopSkinRenderer.domElement
        : document.getElementById("shopSkinPreview3DCanvas");

    if (!canvas) {
        canvas = document.createElement("canvas");
        canvas.id = "shopSkinPreview3DCanvas";
    }

    if (canvas.parentNode !== grid) grid.appendChild(canvas);

    if (!shopSkinRenderer) {
        shopSkinRenderer = new THREE.WebGLRenderer({
            canvas: canvas,
            alpha: true,
            antialias: true
        });

        shopSkinRenderer.setPixelRatio(
            Math.min(window.devicePixelRatio || 1, 1.5)
        );
        shopSkinRenderer.setClearColor(0x000000, 0);

        shopSkinScene = new THREE.Scene();

        shopSkinCamera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
        shopSkinCamera.position.set(0, 1.25, 4.8);
        shopSkinCamera.lookAt(0, 1.2, 0);

        shopSkinScene.add(new THREE.AmbientLight(0xffffff, 1.5));

        const light = new THREE.DirectionalLight(0xffffff, 2.5);
        light.position.set(2, 3, 5);
        shopSkinScene.add(light);
    }

    if (shopSkinAnimation) {
        cancelAnimationFrame(shopSkinAnimation);
        shopSkinAnimation = null;
    }

    shopSkinItems.forEach(item => {
        shopSkinScene.remove(item.group);
    });
    shopSkinItems = [];

    const models = {
        default: "grab3d-cozy-character%20(2).glb",
        street_king: "grab3d-cozy-character.glb",
        astronaut: "grab3d-cozy-character%20(1).glb",
        culprit: "grab3d-cozy-character%20(5).glb",
        cooker: "grab3d-cozy-character%20(6).glb",
        shella: "grab3d-cozy-character%20(7).glb",
        ninja: "ninja.glb",
        jake: "jake.glb",
        kareem: "kareem.glb",
        tricky: "tricky.glb",
        squelette: "squelette.glb",
        skull: "skull.glb"
    };

    const loader = new THREE.GLTFLoader();

    grid.querySelectorAll(
        '.neon-shop-preview[data-preview-type="skin"]'
    ).forEach(preview => {
        const id = preview.dataset.previewId;
        const file = models[id];

        if (!file) return;

        const group = new THREE.Group();
        shopSkinScene.add(group);

        shopSkinItems.push({ id, preview, group });

        loader.load(file, function(gltf) {
            if (id === "ninja" || id === "kareem" || id === "tricky" || id === "squelette" || id === "skull" || id === "jake") {
                const ninja = NinjaSkin.create(gltf, 2.5, id);
                group.add(ninja.model);
                group.rotation.y = Math.PI;
                shopSkinItems.forEach(item => {
                    if (item.group === group) item.ninja = ninja;
                });
                return;
            }
            const model = gltf.scene;

            if (id === "default") {
                model.rotation.y += Math.PI;
            }

            const box = new THREE.Box3().setFromObject(model);
            const size = box.getSize(new THREE.Vector3());
            const scale = 2.5 / size.y;

            model.scale.setScalar(scale);

            const scaledBox = new THREE.Box3().setFromObject(model);
            const center = scaledBox.getCenter(new THREE.Vector3());

            model.position.x -= center.x;
            model.position.z -= center.z;
            model.position.y -= scaledBox.min.y;

            group.add(model);
            group.rotation.y = Math.PI;
        });
    });

    function animateSkinPreviews() {
        if (
            !shopElement ||
            !shopElement.classList.contains("open")
        ) {
            shopSkinAnimation = null;
            return;
        }

        const width = grid.clientWidth;
        const height = grid.clientHeight;

        if (width && height) {
            shopSkinRenderer.setSize(width, height, false);

            const pixelRatio = shopSkinRenderer.getPixelRatio();
            const canvasRect = canvas.getBoundingClientRect();
            const time = performance.now() * 0.001;

            shopSkinRenderer.setScissorTest(true);

            shopSkinItems.forEach(item => {
                shopSkinItems.forEach(other => {
                    other.group.visible = other === item;
                });

                const rect = item.preview.getBoundingClientRect();

                const x = rect.left - canvasRect.left;
                const y = canvasRect.bottom - rect.bottom;
                const w = rect.width;
                const h = rect.height;

                if (w <= 0 || h <= 0 || rect.bottom < 0 || rect.top > window.innerHeight) return;

                shopSkinRenderer.setViewport(x, y, w, h);
                shopSkinRenderer.setScissor(x, y, w, h);
                shopSkinRenderer.clear(true, true, true);

                item.group.rotation.y = Math.PI + time * 0.7;
                if (item.ninja) {
                    item.ninja.show(Math.min((time - (item.last || time)), 0.1));
                    item.last = time;
                    item.group.rotation.y = 0;
                }

                shopSkinCamera.aspect = w / h;
                shopSkinCamera.updateProjectionMatrix();

                shopSkinRenderer.render(
                    shopSkinScene,
                    shopSkinCamera
                );
            });

            shopSkinRenderer.setScissorTest(false);
        }

        shopSkinAnimation = requestAnimationFrame(animateSkinPreviews);
    }

    animateSkinPreviews();
}
function renderShop() {
    if (!shopElement) return;

    updateShopWallet();

    for (const id of ["shopPreview3DCanvas", "shopSkinPreview3DCanvas"]) {
        const canvas = document.getElementById(id);
        if (canvas) canvas.remove();
    }
    const scroll = shopElement.scrollTop;
    ["skins", "capes", "trails", "accessories"].forEach(renderShopSection);
    setupShopSkinPreviews();
    setupShopCapePreviews();
    if (window.neonRenderBoxes) window.neonRenderBoxes(document.getElementById("shopGrid_boxes"));
    shopElement.scrollTop = scroll;
}

function renderShopSection(category) {
    const container = document.getElementById("shopGrid_" + category);
    const catalog = SHOP_CATALOG[category];
    container.innerHTML = "";
    if (category === "trails") {
        catalog.forEach(item => {
            const on = NeonTrail.equipped() === item.id;
            const card = document.createElement("div");
            card.className = "neon-shop-card";
            card.innerHTML = `
                <div class="neon-shop-preview">
                    ${item.id ? '<img src="lane-echo.webp" alt="" style="height:100%;max-width:100%;object-fit:contain">' : ""}
                </div>
                <h3>${item.name}</h3>
                <p>${item.description}</p>
                <div class="neon-shop-price">GRATUIT</div>
                <button class="neon-shop-action ${on ? "equipped" : ""}">${on ? "✓ ÉQUIPÉ" : "ÉQUIPER"}</button>`;
            card.querySelector("button").onclick = () => {
                NeonTrail.equip(item.id);
                renderShop();
            };
            container.appendChild(card);
        });
        return;
    }

    catalog.forEach(item => {
        const isSkin = category === "skins";
const isCape = category === "capes";
const isAccessory = category === "accessories";
const ownedList = isSkin
    ? ownedSkins
    : isCape
        ? ownedCapes
        : ownedAccessories;

const equippedId = isSkin
    ? equippedSkin
    : isCape
        ? equippedCape
        : equippedAccessory;

const owned = ownedList.includes(item.id);
const equipped = equippedId === item.id;

        const unavailable = item.exclusive && !owned;

        let buttonText = "";
        let buttonClass = "";

        if (equipped) {
            buttonText = "✓ ÉQUIPÉ";
            buttonClass = "equipped";
        } else if (owned) {
            buttonText = "ÉQUIPER";
        } else if (unavailable) {
            buttonText = "INDISPONIBLE";
            buttonClass = "unavailable";
        } else {
            buttonText = item.buyable ? "ACHETER" : "🔒 VERROUILLÉ";
            buttonClass = item.buyable ? "" : "locked";
        }

        const card = document.createElement("div");
        card.className = "neon-shop-card";

        let priceText = "GRATUIT";

        // plus d'achat direct : les objets se gagnent dans les Neon Box
        const locked = !owned && !unavailable && !item.buyable;
        if (owned) priceText = "DÉBLOQUÉ";
        else if (item.buyable) priceText = item.price + " 💎";
        else if (locked) priceText = item.id === "prince" ? "🏆 DÉBLOQUABLE À 500 TROPHÉES" : item.pass ? "🌈 CHROMATIQUE · PALIER 30 DU RETRAC PASS" : "🎁 DÉBLOQUER DANS LES NEON BOX";

        card.innerHTML = `
            <div class="neon-shop-preview"
     data-preview-type="${isSkin ? "skin" : isCape ? "cape" : "accessory"}"
     data-preview-id="${item.id}">
    ${isAccessory && item.id !== "no_face" ? "🫥" : ""}
</div>

            <h3>${item.name}</h3>

            <p>${item.description}</p>

            <div class="neon-shop-price">
                ${priceText}
            </div>

            <button
                class="neon-shop-action ${buttonClass}"
                ${unavailable || locked ? "disabled" : ""}
                style="${unavailable ? "background:#555;color:#aaa;border:1px solid #777;cursor:not-allowed;opacity:0.8;" : ""}">
                ${buttonText}
            </button>
        `;

        

        if (item.id === "no_face" && window.neonNoFaceThumb) {
            window.neonNoFaceThumb().then(url => {
                const preview = card.querySelector(".neon-shop-preview");
                if (url && preview) preview.innerHTML = '<img src="' + url + '" alt="NO FACE" style="height:100%;max-width:100%;object-fit:contain">';
            });
        }
        if (!unavailable && !locked) {
            card.querySelector("button").onclick = () => {
    handleShopItem(item, category);
};
        }

                container.appendChild(card);
    });
}

// ======================================================
// ACHETER OU ÉQUIPER
// ======================================================

function handleShopItem(item, category) {
    const isSkin = category === "skins";
    const isCape = category === "capes";

    const ownedList = isSkin
        ? ownedSkins
        : isCape
            ? ownedCapes
            : ownedAccessories;

    const equipped = isSkin
        ? equippedSkin
        : isCape
            ? equippedCape
            : equippedAccessory;

    const message = document.getElementById("shopMessage");

    // recliquer sur un accessoire équipé l'enlève
    if (equipped === item.id) {
        if (category === "accessories") {
            equippedAccessory = "";
            applyShopAccessory();
            saveShop();
            renderShop();
        }
        return;
    }

    // pas d'achat : on ne peut équiper que ce qu'on possède déjà
    if (!ownedList.includes(item.id)) {
        if (!item.buyable) return;
        shopDiamonds = Number(localStorage.getItem("neonDiamonds") || 0);
        if (shopDiamonds < item.price || !window.neonDiamants.peut(item.price)) {
            if (message) message.textContent = "Pas assez de diamants !";
            else alert("Pas assez de diamants !");
            return;
        }
        shopDiamonds -= item.price;
        window.neonDiamants.depenser(item.price);
        ownedList.push(item.id);
    }

    // ÉQUIPEMENT
    if (isSkin) {
        equippedSkin = item.id;
        // reconstruit le modèle 3D pour que la partie utilise le nouveau personnage
        if (player) scene.remove(player);
        createPlayer();
        applyShopSkin();
        applyShopCape();
        applyShopAccessory();
    } else if (isCape) {
        equippedCape = item.id;
        retenirCape();
        applyShopCape();
    } else {
        equippedAccessory = item.id;
        applyShopAccessory();
    }

    saveShop();
    renderShop();
}

// ======================================================
// APPLIQUER LE SKIN
// ======================================================

function applyShopSkin() {
    if (!player) return;

    player.traverse(object => {
        if (!object.isMesh || !object.material) return;

        const materials = Array.isArray(object.material)
            ? object.material
            : [object.material];

        materials.forEach(material => {
            if (!material.color) return;

            if (!originalPlayerMaterials.has(material)) {
                originalPlayerMaterials.set(material, {
                    color: material.color.clone(),
                    emissive: material.emissive
                        ? material.emissive.clone()
                        : null,
                    emissiveIntensity: material.emissiveIntensity
                });
            }
        });
    });

    if (equippedSkin === "default") {
        originalPlayerMaterials.forEach((original, material) => {
            material.color.copy(original.color);

            if (material.emissive && original.emissive) {
                material.emissive.copy(original.emissive);
            }

            material.emissiveIntensity = original.emissiveIntensity;
        });

        return;
    }
if (equippedSkin === "electric") {
    originalPlayerMaterials.forEach((original, material) => {
        material.color.set(0x00eaff);
        if (material.emissive) material.emissive.set(0x00eaff);
        material.emissiveIntensity = 0.6;
    });
}

if (equippedSkin === "inferno") {
    originalPlayerMaterials.forEach((original, material) => {
        material.color.set(0xff3300);
        if (material.emissive) material.emissive.set(0xff3300);
        material.emissiveIntensity = 0.6;
    });
}

if (equippedSkin === "royal") {
    originalPlayerMaterials.forEach((original, material) => {
        material.color.set(0xffd700);
        if (material.emissive) material.emissive.set(0xffd700);
        material.emissiveIntensity = 0.5;
    });
}

if (equippedSkin === "galaxy") {
    originalPlayerMaterials.forEach((original, material) => {
        material.color.set(0x8a2be2);
        if (material.emissive) material.emissive.set(0x8a2be2);
        material.emissiveIntensity = 0.7;
    });
}

if (equippedSkin === "diamond") {
    originalPlayerMaterials.forEach((original, material) => {
        material.color.set(0xffffff);
        if (material.emissive) material.emissive.set(0x66ccff);
        material.emissiveIntensity = 0.8;
    });
}
    if (equippedSkin === "el_blackito") {
        originalPlayerMaterials.forEach((original, material) => {
            const originalColor = original.color;

            const isDetail =
                originalColor.r > 0.25 ||
                originalColor.g > 0.35 ||
                originalColor.b > 0.25;

            if (isDetail) {
                material.color.set(0xffffff);

                if (material.emissive) {
                    material.emissive.set(0xffffff);
                }

                material.emissiveIntensity = 0.35;
            } else {
                material.color.set(0x050505);

                if (material.emissive) {
                    material.emissive.set(0x000000);
                }

                material.emissiveIntensity = 0;
            }
        });
    }
}

// ======================================================
// CRÉER LA CAPE RS
// ======================================================

// ======================================================
// CAPE TINSO GOLD (ANIMÉE : 7 IMAGES QUI DÉFILENT)
// ======================================================
let tinsoGoldFrames = null;
const TINSO_GOLD_ORDER = [0, 1, 2, 3, 4, 5, 6, 5, 4, 3, 2, 1];

function getTinsoGoldFrames() {
    if (!tinsoGoldFrames) {
        const loader = new THREE.TextureLoader();
        tinsoGoldFrames = [0, 1, 2, 3, 4, 5, 6].map(i => loader.load("tinso-gold-0" + i + ".webp"));
    }
    return tinsoGoldFrames;
}

function tinsoGoldFrameAt(seconds) {
    return TINSO_GOLD_ORDER[Math.floor(seconds * 12) % TINSO_GOLD_ORDER.length];
}

function setTinsoGoldFrame(material, index) {
    const tex = getTinsoGoldFrames()[index];
    if (!tex || material.userData.tinsoFrame === index) return;
    const first = !material.map;
    material.userData.tinsoFrame = index;
    material.map = tex;
    material.emissiveMap = tex;
    if (first) material.needsUpdate = true;
}

// ======================================================
// CAPE KRP (ANIMÉE : 8 IMAGES, TEXTE QUI SE DÉSINTÈGRE ET SE REFORME)
// ======================================================
let krpFrames = null;
const KRP_DURATIONS = [0.15, 0.12, 0.12, 0.12, 0.12, 0.12, 0.7, 0.7];

function getKrpFrames() {
    if (!krpFrames) {
        const loader = new THREE.TextureLoader();
        krpFrames = [0, 1, 2, 3, 4, 5, 6, 7].map(i => loader.load("krp-0" + i + ".webp"));
    }
    return krpFrames;
}

function krpFrameAt(seconds) {
    const total = KRP_DURATIONS.reduce((a, b) => a + b, 0);
    let t = seconds % total;
    for (let i = 0; i < KRP_DURATIONS.length; i++) {
        if (t < KRP_DURATIONS[i]) return i;
        t -= KRP_DURATIONS[i];
    }
    return 0;
}

function setKrpFrame(material, index) {
    const tex = getKrpFrames()[index];
    if (!tex || material.userData.krpFrame === index) return;
    const first = !material.map;
    material.userData.krpFrame = index;
    material.map = tex;
    material.emissiveMap = tex;
    if (first) material.needsUpdate = true;
}

// ======================================================
// CAPE RXN INK (ANIMÉE : 12 IMAGES)
// ======================================================
let rxnInkFrames = null;

function getRxnInkFrames() {
    if (!rxnInkFrames) {
        const loader = new THREE.TextureLoader();
        rxnInkFrames = Array.from({ length: 12 }, (_, i) =>
            loader.load("rxn-ink-" + String(i).padStart(2, "0") + ".webp"));
    }
    return rxnInkFrames;
}

function rxnInkFrameAt(seconds) {
    return Math.floor(seconds * 10) % 12;
}

function setRxnInkFrame(material, index) {
    const tex = getRxnInkFrames()[index];
    if (!tex || material.userData.rxnInkFrame === index) return;
    const first = !material.map;
    material.userData.rxnInkFrame = index;
    material.map = tex;
    material.emissiveMap = tex;
    if (first) material.needsUpdate = true;
}

// CAPE ENCRE DU VENT (12 images, palier 10 du passe)
let encreFrames = null;
function setEncreFrame(material, index) {
    if (!encreFrames) {
        const loader = new THREE.TextureLoader();
        encreFrames = Array.from({ length: 12 }, (_, i) =>
            loader.load("anim-encre-" + String(i).padStart(2, "0") + ".jpg"));
    }
    if (material.userData.encreFrame === index) return;
    const first = !material.map;
    material.userData.encreFrame = index;
    material.map = material.emissiveMap = encreFrames[index];
    if (first) material.needsUpdate = true;
}

// CAPE VAGUE BLEUE (12 images)
let vagueFrames = null;
function setVagueFrame(material, index) {
    if (!vagueFrames) {
        const loader = new THREE.TextureLoader();
        vagueFrames = Array.from({ length: 12 }, (_, i) =>
            loader.load("vague-" + String(i).padStart(2, "0") + ".webp"));
    }
    if (material.userData.vagueFrame === index) return;
    const first = !material.map;
    material.userData.vagueFrame = index;
    material.map = material.emissiveMap = vagueFrames[index];
    if (first) material.needsUpdate = true;
}

// Modèle 3D d'une cape (utilisé en jeu et dans l'inventaire)
function buildCape(id) {
    const cape = new THREE.Group();
    cape.position.set(0, 0, 0);
    cape.scale.set(1, 0.85, 1);
if (id === "certified") {
    cape.position.z = 0.10;
}
    if (id === "rxn_white") {
        cape.position.z = 0.10;
    }

    // TISSU SOUPLE ET ANIMABLE
const widthSegments = 16;
const heightSegments = 22;

const geometry = new THREE.BufferGeometry();

const vertices = [];
const indices = [];
const uvs = [];
for (let y = 0; y <= heightSegments; y++) {
    const v = y / heightSegments;

    for (let x = 0; x <= widthSegments; x++) {
        const u = x / widthSegments;

        const topX = -0.38 + u * 0.76;
        const bottomX = -0.62 + u * 1.24;

        vertices.push(
    THREE.MathUtils.lerp(topX, bottomX, v),
    2.25 - v * 2,
    -0.09 - v * 0.22          // tissu proche du dos, sans le traverser
);

uvs.push(1 - u, 1 - v);

        if (x < widthSegments && y < heightSegments) {
            const a = y * (widthSegments + 1) + x;
            const b = a + 1;
            const c = a + widthSegments + 1;
            const d = c + 1;

            indices.push(a, c, b);
            indices.push(b, c, d);
        }
    }
}

geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(vertices, 3)
);
geometry.setAttribute(
    "uv",
    new THREE.Float32BufferAttribute(uvs, 2)
);
geometry.setIndex(indices);
geometry.computeVertexNormals();

const capeMaterial = new THREE.MeshStandardMaterial({
    color: ["rxn_white", "certified", "rs_gold", "tinso_gold", "krp", "rxn_ink", "encre", "vague"].includes(id)
        ? 0xffffff
        : 0x030303,
    roughness: 0.85,
    metalness: 0.1,
    side: THREE.DoubleSide
});

if (id === "rs_gold") {
    new THREE.TextureLoader().load("cape_rs.webp", texture => {
        capeMaterial.map = texture;
        capeMaterial.needsUpdate = true;
    });
}

if (id === "tinso_gold") {
    capeMaterial.emissive = new THREE.Color(0xffffff);
    capeMaterial.emissiveIntensity = 0.85;
    setTinsoGoldFrame(capeMaterial, 0);
}

if (id === "krp") {
    capeMaterial.emissive = new THREE.Color(0xffffff);
    capeMaterial.emissiveIntensity = 0.9;
    setKrpFrame(capeMaterial, 0);
}

if (id === "rxn_ink") {
    capeMaterial.emissive = new THREE.Color(0xffffff);
    capeMaterial.emissiveIntensity = 0.85;
    setRxnInkFrame(capeMaterial, 0);
}

if (id === "encre") {
    capeMaterial.emissive = new THREE.Color(0xffffff);
    capeMaterial.emissiveIntensity = 0.55;
    setEncreFrame(capeMaterial, 0);
}

if (id === "vague") {
    capeMaterial.emissive = new THREE.Color(0xffffff);
    capeMaterial.emissiveIntensity = 0.55;
    setVagueFrame(capeMaterial, 0);
}

const cloth = new THREE.Mesh(geometry, capeMaterial);
cape.add(cloth);

// DONNÉES POUR L'ANIMATION DU TISSU
cape.userData.clothBasePositions = vertices.slice();
cape.userData.widthSegments = widthSegments;
cape.userData.heightSegments = heightSegments;

    // BADGE CERTIFIÉ
    if (id === "certified") {

        const badgeCanvas = document.createElement("canvas");
        badgeCanvas.width = 256;
        badgeCanvas.height = 256;

        const ctx = badgeCanvas.getContext("2d");
ctx.translate(256, 0);
ctx.scale(-1, 1);
        ctx.fillStyle = "#1DA1F2";
        ctx.beginPath();
        ctx.arc(128, 128, 105, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = "white";
        ctx.lineWidth = 22;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";

        ctx.beginPath();
        ctx.moveTo(72, 130);
        ctx.lineTo(110, 166);
        ctx.lineTo(185, 85);
        ctx.stroke();
ctx.restore();
        const badgeTexture = new THREE.CanvasTexture(badgeCanvas);

        const badge = new THREE.Mesh(
            new THREE.PlaneGeometry(0.50, 0.50),
            new THREE.MeshBasicMaterial({
                map: badgeTexture,
                transparent: true,
                side: THREE.DoubleSide,
                depthWrite: false
            })
        );

        badge.position.set(0, 1.35, -0.55);
        cape.add(badge);

        // CONTOUR BLEU FESTONNÉ QUI TOURNE
const ringGroup = new THREE.Group();

const geometry = new THREE.BufferGeometry();

const segments = 192;
const bumps = 14;
const vertices = [];
const indices = [];

for (let i = 0; i < segments; i++) {
    const angle = (i / segments) * Math.PI * 2;

    const outerRadius = 0.245 + 0.006 * Math.cos(bumps * angle);
    const innerRadius = 0.205;

    vertices.push(
        Math.cos(angle) * outerRadius,
        Math.sin(angle) * outerRadius,
        0
    );

    vertices.push(
        Math.cos(angle) * innerRadius,
        Math.sin(angle) * innerRadius,
        0
    );

    const next = (i + 1) % segments;

    indices.push(
        i * 2,
        next * 2,
        i * 2 + 1
    );

    indices.push(
        next * 2,
        next * 2 + 1,
        i * 2 + 1
    );
}

geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(vertices, 3)
);

geometry.setIndex(indices);
geometry.computeVertexNormals();

const lace = new THREE.Mesh(
    geometry,
    new THREE.MeshBasicMaterial({
        color: 0x168cff,
        side: THREE.DoubleSide
    })
);

ringGroup.add(lace);

ringGroup.position.set(0, 1.35, -0.56);
cape.add(ringGroup);

cape.userData.badgeRing = ringGroup;
        cape.userData.badgeTexture = badgeTexture;
    }

    // LOGOS DES AUTRES CAPES
    else if (id !== "rs_gold" && id !== "tinso_gold" && id !== "krp" && id !== "rxn_ink" && id !== "encre" && id !== "vague") {

        const logoCanvas = document.createElement("canvas");
        logoCanvas.width = 512;
        logoCanvas.height = 256;

        const ctx = logoCanvas.getContext("2d");

        function drawCapeLogo(type) {
            ctx.clearRect(0, 0, 512, 256);
ctx.save();
ctx.translate(512, 0);
ctx.scale(-1, 1);
            const logoColor = id === "rxn_white"
                ? "#000000"
                : "#ffffff";

            if (type === "nr") {
                ctx.fillStyle = logoColor;
                ctx.font = "bold 230px Arial";
                ctx.textAlign = "center";
                ctx.textBaseline = "middle";
                ctx.fillText("RS", 256, 128);
            }

            if (type === "rxn") {
                ctx.fillStyle = logoColor;
                ctx.font = "bold 190px Arial Black";
                ctx.textAlign = "center";
                ctx.textBaseline = "middle";
                ctx.fillText("RXN", 256, 128);
            }

            if (type === "moon") {
    ctx.fillStyle = logoColor;
    ctx.beginPath();
    ctx.arc(256, 128, 105, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalCompositeOperation = "destination-out";

    ctx.beginPath();
    ctx.arc(310, 85, 95, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalCompositeOperation = "source-over";
}

ctx.restore();
}

        drawCapeLogo(id === "nr" ? "nr" : "rxn");

        const texture = new THREE.CanvasTexture(logoCanvas);

        const logoMaterial = new THREE.MeshBasicMaterial({
            map: texture,
            transparent: true,
            side: THREE.DoubleSide,
            depthWrite: false
        });

        const logo = new THREE.Mesh(
            new THREE.PlaneGeometry(0.95, 0.48),
            logoMaterial
        );

        logo.position.set(0, 1.35, -0.52);
        cape.add(logo);

        cape.userData.drawCapeLogo = drawCapeLogo;
        cape.userData.logoTexture = texture;
    }

    return { cape, cloth };
}

function createCape() {
    if (!player) return;

    if (shopCapeObject) {
        shopCapeObject.parent.remove(shopCapeObject);

        shopCapeObject.traverse(object => {
            if (object.geometry) object.geometry.dispose();

            if (object.material) {
                const materials = Array.isArray(object.material)
                    ? object.material
                    : [object.material];

                materials.forEach(material => {
                    if (material.map) material.map.dispose();
                    material.dispose();
                });
            }
        });

        shopCapeObject = null;
    }

    if (
        !["nr", "rxn", "rxn_white", "certified", "rs_gold", "tinso_gold", "krp", "rxn_ink", "encre", "vague"].includes(equippedCape) ||
        !ownedCapes.includes(equippedCape)
    ) {
        return;
    }

    const { cape, cloth } = buildCape(equippedCape);

    let bones = null;

if (equippedSkin === "street_king") {
    bones = player.userData.streetKingBones;
}

if (equippedSkin === "astronaut") {
    bones = player.userData.astronautBones;
}
    if (equippedSkin === "cooker") {
    bones = player.userData.cookerBones;
}
    if (equippedSkin === "shella") {
    bones = player.userData.shellaBones;
}
if (equippedSkin === "culprit") {
    bones = player.userData.culpritBones;
}
if (
    (equippedSkin === "street_king" ||
     equippedSkin === "astronaut" ||
     equippedSkin === "culprit" ||
     equippedSkin === "shella" ||
     equippedSkin === "cooker") &&
    bones &&
    bones.chest
) {
    bones.chest.add(cape);

    cape.position.set(0, -0.226, -0.18);
    cape.scale.set(0.30, 0.187, 0.35);

} else if ((equippedSkin === "ninja" || equippedSkin === "kareem" || equippedSkin === "tricky" || equippedSkin === "squelette" || equippedSkin === "skull" || equippedSkin === "jake") && player.userData.ninja) {
    // accrochée au haut du dos : elle suit la course, le saut et la roulade
    const sx = 0.8, sy = 0.68, sz = 0.6;
    cape.scale.set(sx, sy, sz);
    cape.scale.set(sx * 0.85, sy * 0.85, sz);          // un peu plus petite en jeu
    cape.position.set(0, -2.25 * sy * 0.85, 0.05 * sz);
    cape.children.forEach(child => {
        if (child !== cloth) child.position.z += 0.2; // logo collé au tissu
    });
    player.userData.ninja.capeAnchor.add(cape);
    cape.userData.onNinja = true;
} else {
    cape.scale.set(0.85, 0.72, 1);   // un peu plus petite en jeu, le haut reste au même endroit
    cape.position.y = 2.25 * (0.85 - 0.72);
    player.add(cape);
}

shopCapeObject = cape;

    shopCapeObject.userData.cloth = cloth;
    shopCapeObject.userData.capeId = equippedCape;
    shopCapeObject.userData.lastPhase = -1;
}
// ======================================================
// TISSU MOU : la cape traîne, rebondit et ondule
// ======================================================
const CAPE_NODES = 5;   // points "ressorts" du haut vers le bas

function softCape(cape, cloth, time) {
    const data = cape.userData;
    const onNinja = !!data.onNinja;

    let m = data.motion;
    if (!m) {
        m = data.motion = {
            time, x: player.position.x, y: player.position.y,
            side: new Array(CAPE_NODES + 1).fill(0), sideSpeed: new Array(CAPE_NODES + 1).fill(0),
            lift: new Array(CAPE_NODES + 1).fill(0), liftSpeed: new Array(CAPE_NODES + 1).fill(0)
        };
    }

    const dt = Math.min(time - m.time, 0.05);
    if (dt > 0) {
        const vx = THREE.MathUtils.clamp((player.position.x - m.x) / dt, -9, 9);
        const vy = THREE.MathUtils.clamp((player.position.y - m.y) / dt, -9, 9);
        m.time = time;
        m.x = player.position.x;
        m.y = player.position.y;

        // chaque point suit celui du dessus avec du retard : c'est ce qui donne l'effet mou
        const steps = Math.ceil(dt / 0.008);
        const h = dt / steps;
        for (let step = 0; step < steps; step++) {
            for (let n = 1; n <= CAPE_NODES; n++) {
                const sideTarget = m.side[n - 1] - vx * 0.011;
                const liftTarget = m.lift[n - 1] - vy * 0.011;
                m.sideSpeed[n] += ((sideTarget - m.side[n]) * 230 - m.sideSpeed[n] * 11) * h;
                m.liftSpeed[n] += ((liftTarget - m.lift[n]) * 230 - m.liftSpeed[n] * 11) * h;
                m.side[n] += m.sideSpeed[n] * h;
                m.lift[n] += m.liftSpeed[n] * h;
            }
        }
    }

    // déplacement d'un point du tissu (u = largeur, v = hauteur, de 0 à 1)
    function offset(u, v) {
        const at = v * CAPE_NODES;
        const n = Math.min(Math.floor(at), CAPE_NODES - 1);
        const side = THREE.MathUtils.lerp(m.side[n], m.side[n + 1], at - n);
        const lift = THREE.MathUtils.lerp(m.lift[n], m.lift[n + 1], at - n);

        const wave = Math.sin(time * 9 - v * 7 + u * 2.5) * 0.045 * v
                   + Math.sin(time * 5.5 - v * 4 - u * 4) * 0.03 * v;
        const belly = Math.sin(u * Math.PI) * Math.sin(v * Math.PI * 0.85) * 0.1;   // arrondi autour du dos
        const folds = Math.sin(u * Math.PI * 4 + Math.sin(time * 3) * 0.6) * 0.022 * v;

        // toujours vers l'arrière, pour ne pas traverser le personnage
        let push = Math.max(0, v * v * 0.12 + belly + wave + folds + (sliding ? v * 0.12 : 0));
        push *= onNinja ? 0.8 : 1;

        return [
            side + Math.sin(time * 4.5 - v * 5) * 0.07 * v * v,
            lift + push * v * 0.45 + Math.sin(u * Math.PI * 3 + time * 8) * 0.045 * v * v * v,
            -push
        ];
    }

    const positions = cloth.geometry.attributes.position;
    const base = data.clothBasePositions;
    const columns = data.widthSegments;
    const rows = data.heightSegments;

    for (let y = 0; y <= rows; y++) {
        for (let x = 0; x <= columns; x++) {
            const i = y * (columns + 1) + x;
            const [dx, dy, dz] = y === 0 ? [0, 0, 0] : offset(x / columns, y / rows);
            positions.setXYZ(i, base[i * 3] + dx, base[i * 3 + 1] + dy, base[i * 3 + 2] + dz);
        }
    }
    positions.needsUpdate = true;
    cloth.geometry.computeVertexNormals();
    cloth.frustumCulled = false;

    // les logos sont collés au tissu et se plient avec lui
    if (!data.decals) {
        data.decals = cape.children
            .filter(child => child !== cloth && child.isMesh && child.geometry.parameters)
            .map(mesh => {
                const { width, height } = mesh.geometry.parameters;
                const x = mesh.position.x, y = mesh.position.y;
                mesh.geometry.dispose();
                mesh.geometry = new THREE.PlaneGeometry(width, height, 12, 8);
                mesh.position.set(0, 0, 0);
                mesh.frustumCulled = false;
                return { mesh, x, y, flat: mesh.geometry.attributes.position.array.slice() };
            });
    }

    // position d'un point (x, y) posé sur le tissu
    function onCloth(x, y) {
        const v = THREE.MathUtils.clamp((2.25 - y) / 2, 0, 1);
        const u = THREE.MathUtils.clamp(0.5 + x / THREE.MathUtils.lerp(0.76, 1.24, v), 0, 1);
        const [dx, dy, dz] = offset(u, v);
        return [x + dx, y + dy, -0.09 - v * 0.22 + dz - 0.03];
    }

    data.decals.forEach(decal => {
        const p = decal.mesh.geometry.attributes.position;
        for (let i = 0; i < p.count; i++) {
            const [x, y, z] = onCloth(decal.x + decal.flat[i * 3], decal.y + decal.flat[i * 3 + 1]);
            p.setXYZ(i, x, y, z);
        }
        p.needsUpdate = true;
    });

    // l'anneau du badge certifié suit le centre
    // chaque point de l'anneau tourne puis épouse les plis, comme le rond bleu : il ne se décolle plus
    if (data.badgeRing) {
        const ring = data.badgeRing.children[0].geometry.attributes.position;
        if (!data.ringFlat) {
            data.ringFlat = ring.array.slice();
            data.badgeRing.position.set(0, 0, 0);
            data.badgeRing.children[0].frustumCulled = false;
        }
        const c = Math.cos(time * 1.2), s = Math.sin(time * 1.2);
        for (let i = 0; i < ring.count; i++) {
            const rx = data.ringFlat[i * 3], ry = data.ringFlat[i * 3 + 1];
            const [x, y, z] = onCloth(rx * c - ry * s, 1.35 + rx * s + ry * c);
            ring.setXYZ(i, x, y, z - 0.004);
        }
        ring.needsUpdate = true;
    }
}

// ======================================================
// ANIMATION CAPE
// ======================================================

function animateCape() {
    if (!shopCapeObject || !player) return;

    const time = performance.now() * 0.001;

    const cloth = shopCapeObject.userData.cloth;

    if (cloth) {
        softCape(shopCapeObject, cloth, time);
    }

    // Mouvement général de la cape (sur le ninja, c'est le dos qui la porte)
    if (!shopCapeObject.userData.onNinja) {
        shopCapeObject.rotation.z = Math.sin(time * 4) * 0.045;
        shopCapeObject.rotation.x = -0.15 + Math.sin(time * 3) * 0.020;
    }

    // Alternance du logo RXN et de la lune
    if (["rxn", "rxn_white"].includes(shopCapeObject.userData.capeId)) {
        const phase = Math.floor(time) % 2;

        if (phase !== shopCapeObject.userData.lastPhase) {
            shopCapeObject.userData.lastPhase = phase;

            shopCapeObject.userData.drawCapeLogo(
                phase === 0 ? "rxn" : "moon"
            );

            shopCapeObject.userData.logoTexture.needsUpdate = true;
        }
    }

    // Cape TINSO GOLD : les images défilent
    if (
        shopCapeObject.userData.capeId === "tinso_gold" &&
        shopCapeObject.userData.cloth
    ) {
        setTinsoGoldFrame(
            shopCapeObject.userData.cloth.material,
            tinsoGoldFrameAt(time)
        );
    }

    // Cape KRP : les images défilent
    if (
        shopCapeObject.userData.capeId === "krp" &&
        shopCapeObject.userData.cloth
    ) {
        setKrpFrame(
            shopCapeObject.userData.cloth.material,
            krpFrameAt(time)
        );
    }

    if (shopCapeObject.userData.capeId === "encre" && shopCapeObject.userData.cloth) {
        setEncreFrame(shopCapeObject.userData.cloth.material, rxnInkFrameAt(time));
    }

    if (shopCapeObject.userData.capeId === "vague" && shopCapeObject.userData.cloth) {
        setVagueFrame(shopCapeObject.userData.cloth.material, rxnInkFrameAt(time));
    }

    // Cape RXN INK : les images défilent
    if (
        shopCapeObject.userData.capeId === "rxn_ink" &&
        shopCapeObject.userData.cloth
    ) {
        setRxnInkFrame(
            shopCapeObject.userData.cloth.material,
            rxnInkFrameAt(time)
        );
    }
}
// ======================================================
// APPLIQUER LA CAPE
// ======================================================

function applyShopCape() {
    createCape();
}
function disposeAccessoryModel(object) {
    if (!object) return;

    object.traverse(child => {
        if (child.isMesh) {
            if (child.geometry) {
                child.geometry.dispose();
            }

            if (child.material) {
                const materials = Array.isArray(child.material)
                    ? child.material
                    : [child.material];

                materials.forEach(material => material.dispose());
            }
        }
    });
}


function removeShopAccessory() {
    shopAccessoryLoadToken++;

    if (shopAccessoryObject) {
        if (shopAccessoryObject.parent) {
            shopAccessoryObject.parent.remove(shopAccessoryObject);
        }

        disposeAccessoryModel(shopAccessoryObject);
        shopAccessoryObject = null;
    }
}


function applyShopAccessory() {
    removeShopAccessory();

    // NO FACE : voir noface.js
    if (player) player.userData.noFace = equippedAccessory === "no_face";

    if (equippedAccessory !== "royal_crown") return;

    if (!player || !player.userData.characterReady) return;

    const loadToken = shopAccessoryLoadToken;
    const loader = new THREE.GLTFLoader();

    loader.load(
        "crown.glb",

        function (gltf) {
            if (
                loadToken !== shopAccessoryLoadToken ||
                equippedAccessory !== "royal_crown"
            ) {
                disposeAccessoryModel(gltf.scene);
                return;
            }

            let sourceMesh = null;

            gltf.scene.traverse(obj => {
                if (!sourceMesh && obj.isMesh) {
                    sourceMesh = obj;
                }
            });

            if (!sourceMesh) {
                console.error("AUCUN MAILLAGE DANS LA COURONNE");
                return;
            }

            const geometry = sourceMesh.geometry.clone();

            geometry.computeBoundingBox();

            const box = geometry.boundingBox;
            const size = new THREE.Vector3();
            const center = new THREE.Vector3();

            box.getSize(size);
            box.getCenter(center);

            geometry.translate(
                -center.x,
                -box.min.y,
                -center.z
            );

            const targetWidth = 0.36;

            const scale = targetWidth / size.x;

            geometry.scale(scale, scale, scale);

            disposeAccessoryModel(gltf.scene);

            const originalMaterial = Array.isArray(sourceMesh.material)
    ? sourceMesh.material.map(mat => mat.clone())
    : sourceMesh.material.clone();

const crown = new THREE.Mesh(
    geometry,
    originalMaterial
);

            let headBone = null;

            player.traverse(obj => {
                if (
                    !headBone &&
                    obj.isBone &&
                    obj.name.toLowerCase() === "head"
                ) {
                    headBone = obj;
                }
            });

            if (player.userData.ninja) headBone = player.userData.ninja.head;

            if (!headBone) {
                console.error("OS DE LA TÊTE INTROUVABLE");
                return;
            }

            headBone.add(crown);

            crown.position.set(0, 0.40, 0);
            crown.rotation.set(0, 0, 0);

            crown.castShadow = true;
            crown.frustumCulled = false;
            crown.renderOrder = 10;

            crown.updateMatrixWorld(true);

            shopAccessoryObject = crown;

            console.log("COURONNE ROYALE ÉQUIPÉE !");
        },

        undefined,

        function (error) {
            console.error("ERREUR COURONNE :", error);
        }
    );
}
// ======================================================
// OUVRIR BOUTIQUE
// ======================================================

function openShop() {
    createShop();

    shopWallet = Number(localStorage.getItem("neonWallet") || 0);
    shopDiamonds = Number(localStorage.getItem("neonDiamonds") || 0);

    shopElement.classList.remove("hidden");
shopElement.style.display = "flex";
shopElement.classList.add("open");
renderShop();
}

window.openShop = openShop;

// ======================================================
// FERMER BOUTIQUE
// ======================================================

function closeShop() {
    shopElement.remove();
    shopElement = null;
}

window.closeShop = closeShop;
// ======================================================
// CONNECTER LE BOUTON BOUTIQUE EXISTANT
// ======================================================

function connectShopButton() {
    const buttons = document.querySelectorAll("button");

    buttons.forEach(button => {
        // Ne jamais connecter les boutons situés dans la boutique
        if (button.closest("#neonShop")) return;

        const text = button.textContent.trim().toLowerCase();

        const isShopButton =
            text.includes("boutique") ||
            text.includes("shop") ||
            button.id.toLowerCase().includes("shop") ||
            button.id.toLowerCase().includes("boutique");

        if (!isShopButton) return;

        if (button.dataset.neonShopConnected === "true") return;

        button.dataset.neonShopConnected = "true";

        button.addEventListener("click", event => {
            event.preventDefault();
            event.stopPropagation();
            openShop();
        });
    });
}

// ======================================================
// INITIALISATION COSMÉTIQUES
// ======================================================

function initShop() {
    createShopStyles();
    createShop();

    connectShopButton();

    applyShopSkin();
    applyShopCape();
    applyShopAccessory();

    updateShopWallet();

    // Sauvegarde les équipements et achats.
    saveShop();
}
// ======================================================
// AUTHENTIFICATION DÉVELOPPEUR SUPABASE
// ======================================================

async function verifyDeveloper(user) {
    if (!user) return false;

    const { data, error } = await supabaseClient
        .from("developer_access")
        .select("user_id")
        .eq("user_id", user.id)
        .maybeSingle();

    if (error) {
        console.error("Erreur de vérification :", error);
        return false;
    }

    return !!data;
}

async function loginDeveloper() {
    const email = prompt("Adresse e-mail développeur :");

    if (!email) return;

    const password = prompt("Mot de passe développeur :");

    if (!password) return;

    const { data, error } = await supabaseClient.auth.signInWithPassword({
        email,
        password
    });

    if (error) {
        alert("❌ Connexion refusée : " + error.message);
        return;
    }

    const authorized = await verifyDeveloper(data.user);

    if (!authorized) {
        await supabaseClient.auth.signOut({ scope: "local" });
        alert("⛔ Tu n'es pas autorisé à accéder à cet espace !");
        return;
    }

    isDeveloper = true;

    createDeveloperTools();

    alert("👑 Bienvenue, développeur !");
}

async function restoreDeveloperSession() {
    const { data } = await supabaseClient.auth.getSession();

    if (!data.session) return;

    const authorized = await verifyDeveloper(data.session.user);

    if (authorized) {
        isDeveloper = true;
        createDeveloperTools();
    }
}
// RÉCUPÉRER AUTOMATIQUEMENT LES CADEAUX AU RECHARGEMENT
async function restorePlayerGiftItems() {
    if (!supabaseClient) return;

    const { data: authData, error: authError } =
        await supabaseClient.auth.getUser();

    if (authError || !authData.user) return;

    let { data: player, error: playerError } =
        await supabaseClient
            .from("neon_players")
            .select("id, pseudo")
            .eq("auth_user_id", authData.user.id)
            .maybeSingle();

    if (playerError) {
        console.error("Erreur récupération du joueur :", playerError);
        return;
    }

    // connecté avec le compte développeur : ce compte n'a pas de profil joueur,
    // on charge donc les objets du pseudo utilisé sur ce navigateur
    // (réservé au développeur, lui seul a le droit de lire les objets des autres)
    if (!player && await verifyDeveloper(authData.user)) {
        const pseudo = localStorage.getItem("neonPlayerPseudo");
        if (pseudo) {
            ({ data: player } = await supabaseClient
                .from("neon_players")
                .select("id, pseudo")
                .eq("pseudo", pseudo)
                .maybeSingle());
        }
    }

    if (!player) return;

    await syncGrantedItems(player.id);

    reprendreCape();
    applyShopCape();
    saveShop();

    console.log("🎁 Cadeaux automatiquement synchronisés !");
}
// Raccourci CTRL + MAJ + D pour se connecter
window.addEventListener("keydown", event => {
    if (
        event.ctrlKey &&
        event.shiftKey &&
        event.key.toLowerCase() === "d"
    ) {
        event.preventDefault();

        // plus de connexion par e-mail : elle remplaçait la session du joueur
        if (isDeveloper) document.getElementById("neonDeveloperBadge")?.click();
    }
});
// ======================================================
// INITIALISATION
// ======================================================

// le bouton développeur suit le compte connecté (droits lus dans developer_access)
if (supabaseClient) supabaseClient.auth.onAuthStateChange(event => {
    if (event === "SIGNED_IN") setTimeout(restoreDeveloperSession, 0);
    if (event === "SIGNED_OUT") {
        isDeveloper = false;
        document.getElementById("neonDeveloperBadge")?.remove();
        document.getElementById("neonDeveloperMenu")?.remove();
    }
});

// écran de connexion / création de compte (le menu reste caché derrière)
function showAuthScreen(visible) {
    const screen = document.getElementById("profileSetup");
    const menu = document.getElementById("menu");
    if (screen) screen.style.display = visible ? "flex" : "none";
    if (menu) {
        menu.style.display = visible ? "none" : "";
        if (!visible) menu.classList.remove("hidden");
    }
}

async function initNeonRun() {
    // premier lancement (personne n'est connecté sur ce navigateur)
    if (supabaseClient && !localStorage.getItem("neonPlayerPseudo")) showAuthScreen(true);

    applyDifficultySettings(true);
    updateHUD();

    initShop();

await restorePlayerGiftItems();

await restoreDeveloperSession();

    renderer.render(scene, camera);

    console.log("RETRAC SURFER - SPACE GALAXY chargé !");
}

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initNeonRun);
} else {
    initNeonRun();
}

// Si le bouton boutique est ajouté plus tard.
const shopButtonObserver = new MutationObserver(() => {
    connectShopButton();
});

shopButtonObserver.observe(document.body, {
    childList: true,
    subtree: true
});

// ======================================================
// FIN RETRAC SURFER
// ======================================================
async function savePlayerPseudo() {

    const input = document.getElementById("playerPseudo");
    const error = document.getElementById("pseudoError");
    const button = document.querySelector("#profileSetup button");

    const pseudo = input.value.trim();

    error.textContent = "";

    if (pseudo.length < 3 || pseudo.length > 16) {
        error.textContent = "Le pseudo doit contenir entre 3 et 16 caractères.";
        return;
    }

    button.disabled = true;
    button.textContent = "VÉRIFICATION...";

    try {

        const { data: existing } = await supabaseClient
            .from("neon_players")
            .select("id")
            .ilike("pseudo", pseudo)
            .limit(1);

        if (existing && existing.length > 0) {
            error.textContent = "❌ Ce pseudo est déjà utilisé !";
            return;
        }

        const { error: insertError } = await supabaseClient
            .from("neon_players")
            .insert([{ pseudo: pseudo }]);

        if (insertError) {
            if (insertError.code === "23505") {
                error.textContent = "❌ Ce pseudo est déjà utilisé !";
            } else {
                error.textContent = "Erreur de création du profil.";
                console.error(insertError);
            }
            return;
        }

        localStorage.setItem("neonPlayerPseudo", pseudo);

        document.getElementById("profileSetup").style.display = "none";

        updatePlayerPseudo();

    } catch (err) {
        console.error(err);
        error.textContent = "Impossible de vérifier le pseudo.";
    } finally {
        button.disabled = false;
        button.textContent = "🚀 COMMENCER";
    }
}
// ======================================================
// CLASSEMENT MONDIAL
// ======================================================
function changeLeaderboardMode(mode) {

    selectedLeaderboardMode = mode;

    document.getElementById("classicLeaderboardBtn")
        .classList.toggle("active", mode === "classic");

    document.getElementById("noCoinLeaderboardBtn")
        .classList.toggle("active", mode === "nocoin");

    openLeaderboard();
}
async function updateGamePlayerInfo() {
    const pseudo = localStorage.getItem("neonPlayerPseudo") || "RUNNER";

    const pseudoElement = document.getElementById("gamePlayerPseudo");
    const badgeElement = document.getElementById("gamePlayerBadge");

    pseudoElement.textContent = pseudo;
    badgeElement.textContent = "";

    function addBadge(d) {
        const badge = neonBadgeIcon(document.createElement("i"), d);
        badge.style.background = d.color || "#8a5cff";
        badge.title = d.name;
        badgeElement.appendChild(badge);
    }

    // badges offerts au joueur (rien si aucun)
    let owned = [];
    try { owned = JSON.parse(localStorage.getItem("neonBadges")) || []; } catch (e) {}
    owned.forEach(id => {
        const d = GIFT_EXTRA_ITEMS.badge.find(x => x.id === id);
        if (d) addBadge(d);
    });

    if (!supabaseClient || owned.includes("certified")) return;

    const { data, error } = await supabaseClient
        .from("neon_players")
        .select("verified")
        .ilike("pseudo", pseudo)
        .maybeSingle();

    if (error) {
        console.error("Erreur badge joueur :", error);
        return;
    }

    if (data && data.verified === true) addBadge(Object.assign({}, GIFT_EXTRA_ITEMS.badge.find(x => x.id === "certified"), { name: "Joueur certifié" }));
}
function openPass() {
    document.getElementById("neonPass").style.display = "block";
    renderPass();
}

function closePass() {
    document.getElementById("neonPass").style.display = "none";
}

function renderPass() {
    document.getElementById("passLevel").textContent = passLevel;
    document.getElementById("passXp").textContent = passXP;

    document.getElementById("passXpBar").style.width =
        Math.min(passXP, 100) + "%";

    const container = document.getElementById("passRewards");
    container.innerHTML = "";

    for (let i = 0; i < 100; i++) {
        const level = i + 1;
        const reward = passRewards[i];
        const claimed = claimedPassRewards.includes(level);
        const unlocked = level <= passLevel;

        const card = document.createElement("div");

        card.style.cssText = `
            background:linear-gradient(145deg,#17172b,#080820);
            border:1px solid ${unlocked ? "#00eaff" : "#444"};
            border-radius:15px;
            padding:15px;
            text-align:center;
            box-shadow:${unlocked ? "0 0 12px #00eaff55" : "none"};
            transition:0.25s;
        `;

        card.onmouseenter = () => {
            card.style.transform = "scale(1.05)";
            card.style.boxShadow = "0 0 20px #00eaff";
        };

        card.onmouseleave = () => {
            card.style.transform = "scale(1)";
            card.style.boxShadow = unlocked ? "0 0 12px #00eaff55" : "none";
        };

        card.innerHTML = `
            <h3>NIVEAU ${level}</h3>
            <p style="font-size:22px">💎 ${reward}</p>
            ${
                claimed
                    ? "<span style='color:#00ff88'>RÉCUPÉRÉ</span>"
                    : unlocked
                        ? `<button onclick="claimPassReward(${level})">RÉCUPÉRER</button>`
                        : "<span style='color:#999'>🔒 VERROUILLÉ</span>"
            }
        `;

        container.appendChild(card);
    }
}

function addPassXP(amount) {
    if (passLevel >= 100) return;

    passXP += amount;

    while (passXP >= 100 && passLevel < 100) {
        passXP -= 100;
        passLevel++;
    }

    if (passLevel >= 100) {
        passLevel = 100;
        passXP = 0;
    }

    localStorage.setItem("neonPassLevel", passLevel);
    localStorage.setItem("neonPassXP", passXP);

    if (document.getElementById("neonPass")?.style.display === "block") {
        renderPass();
    }
}
function claimPassReward(level) {
    if (level > passLevel || level < 1 || level > 100) return;
    if (claimedPassRewards.includes(level)) return;

    const reward = passRewards[level - 1];

    shopDiamonds += reward;
    claimedPassRewards.push(level);

    localStorage.setItem(
        "neonPassClaimed",
        JSON.stringify(claimedPassRewards)
    );

    saveShop();
    updateShopWallet();
    renderPass();
}
function closePass() {
    document.getElementById("neonPass").style.display = "none";
}
async function openLeaderboard() {

    const screen = document.getElementById("leaderboardScreen");
    const players = document.getElementById("leaderboardPlayers");
    const podium = document.getElementById("leaderboardPodium");

    document.getElementById("menu").classList.add("hidden");
    document.getElementById("gameScreen").classList.add("hidden");

    screen.classList.remove("hidden");

    players.textContent = "Chargement...";

    const leaderboardMode = selectedLeaderboardMode || "classic";
const isNoCoin = leaderboardMode === "nocoin";
const leaderboardDifficulty = window.selectedLeaderboardDifficulty || "facile";

    // RÉCUPÉRER LES SCORES
    const { data, error } = await supabaseClient
        .from("neon_scores")
        .select("player_pseudo, score, game_mode, time_seconds, difficulty")
        .eq("game_mode", leaderboardMode)
.eq("difficulty", leaderboardDifficulty)
.limit(1000);

    if (error) {
        players.textContent = "Erreur de chargement.";
        console.error(error);
        return;
    }

    podium.replaceChildren();
    players.replaceChildren();

    if (!data || data.length === 0) {
        players.textContent = "Aucun joueur pour le moment.";
        return;
    }

    // GARDER UNIQUEMENT LE MEILLEUR RECORD DE CHAQUE JOUEUR
    const bestPlayers = new Map();

    data.forEach(joueur => {

        const key = joueur.player_pseudo.toLowerCase();
        const previous = bestPlayers.get(key);

        if (!previous) {
            bestPlayers.set(key, joueur);
            return;
        }

        if (isNoCoin) {

            if (Number(joueur.time_seconds) > Number(previous.time_seconds)) {
                bestPlayers.set(key, joueur);
            }

        } else {

            if (Number(joueur.score) > Number(previous.score)) {
                bestPlayers.set(key, joueur);
            }
        }
    });

    // TRIER LES MEILLEURS RECORDS
    const rankedPlayers = [...bestPlayers.values()].sort((a, b) => {

        if (isNoCoin) {
            return Number(b.time_seconds) - Number(a.time_seconds);
        }

        return Number(b.score) - Number(a.score);
    });

    // RÉCUPÉRER LES BADGES
    const pseudos = [...new Set(rankedPlayers.map(j => j.player_pseudo))];

    const { data: verifiedPlayers, error: verifiedError } =
        await supabaseClient
            .from("neon_players")
            .select("pseudo, verified")
            .in("pseudo", pseudos)
            .eq("verified", true);

    if (verifiedError) {
        console.error("Erreur badges :", verifiedError);
    }

    const verifiedPseudos = new Set(
        (verifiedPlayers || []).map(j => j.pseudo.toLowerCase())
    );

    function createPlayerName(pseudo) {

        const name = document.createElement("span");
        name.textContent = pseudo;

        if (verifiedPseudos.has(pseudo.toLowerCase())) {

            const badge = document.createElement("span");

            badge.innerHTML = GIFT_EXTRA_ITEMS.badge.find(x => x.id === "certified").svg;
            badge.title = "Joueur certifié";
            badge.style.cssText = "display:inline-block;width:18px;height:18px;margin-left:6px;vertical-align:middle;";

            name.appendChild(badge);
        }

        return name;
    }
function formatNoCoinTime(time) {
    const total = Number(time) || 0;
    const minutes = Math.floor(total / 60);
    const seconds = Math.floor(total % 60);

    if (minutes > 0) {
        return minutes + "m" + String(seconds).padStart(2, "0");
    }

    return total.toFixed(2) + " s";
}
    // PODIUM
    [1, 0, 2].forEach(index => {

        const joueur = rankedPlayers[index];

        const card = document.createElement("div");
        card.className = "podium-player";

        if (joueur) {

            const rank = document.createElement("strong");
            rank.textContent = ["🥇", "🥈", "🥉"][index];

            const name = createPlayerName(joueur.player_pseudo);

            const points = document.createElement("div");

            points.textContent = isNoCoin
                ? formatNoCoinTime(joueur.time_seconds)
                : joueur.score + " points";

            card.append(rank, name, points);

        } else {
            card.textContent = "—";
        }

        podium.appendChild(card);
    });

    // LISTE DU CLASSEMENT
    rankedPlayers.forEach((joueur, index) => {

        const row = document.createElement("div");
        row.className = "leaderboard-row";

        const rank = document.createElement("span");
        rank.textContent = "#" + (index + 1);

        const name = createPlayerName(joueur.player_pseudo);

        const result = document.createElement("span");

        result.textContent = isNoCoin
            ? formatNoCoinTime(joueur.time_seconds)
            : joueur.score;

        row.append(rank, name, result);

        players.appendChild(row);
    });
}
// ==========================================
// SYSTÈME DE COMPTES RETRAC SURFER
// ==========================================

function showAuthForm(type) {
    document.getElementById("registerForm").style.display =
        type === "register" ? "block" : "none";

    document.getElementById("loginForm").style.display =
        type === "login" ? "block" : "none";

    document.getElementById("pseudoError").textContent = "";
}


// INSCRIPTION
async function registerPlayer() {

    const pseudo = document.getElementById("registerPseudo").value.trim();
    const password = document.getElementById("registerPassword").value;
    const confirmation = document.getElementById("confirmPassword").value;
    const error = document.getElementById("pseudoError");

    error.textContent = "";

    if (pseudo.length < 3 || pseudo.length > 16) {
        error.textContent = "Le pseudo doit contenir entre 3 et 16 caractères.";
        return;
    }

    if (password.length < 10) {
        error.textContent = "Le mot de passe doit contenir au moins 10 caractères.";
        return;
    }

    if (password !== confirmation) {
        error.textContent = "Les mots de passe ne correspondent pas.";
        return;
    }

    if (!supabaseClient) {
        error.textContent = "Connexion au serveur impossible.";
        return;
    }

    try {

        const { data: existing } = await supabaseClient
            .from("neon_players")
            .select("id")
            .ilike("pseudo", pseudo)
            .limit(1);

        if (existing && existing.length > 0) {
            error.textContent = "Ce pseudo est déjà utilisé !";
            return;
        }

        const email = pseudoToLoginEmail(pseudo);

        const { data, error: authError } =
            await supabaseClient.auth.signUp({
                email: email,
                password: password,
                options: {
                    data: { pseudo: pseudo }
                }
            });

        if (authError) {
            error.textContent = authError.message;
            return;
        }

        if (!data.user) {
            error.textContent = "Impossible de créer le compte.";
            return;
        }

        const { error: insertError } = await supabaseClient
            .from("neon_players")
            .insert([{
                pseudo: pseudo,
                auth_user_id: data.user.id
            }]);

        if (insertError) {
            console.error(insertError);
            error.textContent = "Compte créé, mais erreur lors de la création du profil.";
            return;
        }

        if (window.neonChangerCompte && await neonChangerCompte(data.user.id, pseudo)) return;
        localStorage.setItem("neonPlayerPseudo", pseudo);

        showAuthScreen(false);

        updatePlayerPseudo();

    } catch (err) {
        console.error(err);
        error.textContent = "Une erreur est survenue.";
    }
}


// CONNEXION
function pseudoToLoginEmail(pseudo) {
    const bytes = new TextEncoder().encode(pseudo.trim().toLowerCase());
    let binary = "";

    bytes.forEach(byte => {
        binary += String.fromCharCode(byte);
    });

    const encoded = btoa(binary)
        .replace(/\+/g, "-")
        .replace(/\//g, "_")
        .replace(/=+$/g, "");

    return "p-" + encoded + "@accounts.neonrun.invalid";
}
async function loginPlayer() {

    const pseudo = document.getElementById("loginPseudo").value.trim();
    const password = document.getElementById("loginPassword").value;
    const error = document.getElementById("pseudoError");

    error.textContent = "";

    if (!pseudo || !password) {
        error.textContent = "Remplis tous les champs.";
        return;
    }

    try {

        const emails = [
    pseudoToLoginEmail(pseudo),
    pseudo.toLowerCase() + "@accounts.neonrun.invalid"
];

let data = null;
let loginError = null;

for (const email of [...new Set(emails)]) {
    const result = await supabaseClient.auth.signInWithPassword({
        email: email,
        password: password
    });

    data = result.data;
    loginError = result.error;

    if (!loginError) break;
}

        if (loginError) {
            error.textContent = "Pseudo ou mot de passe incorrect.";
            return;
        }

        const { data: player, error: playerError } =
            await supabaseClient
                .from("neon_players")
                .select("id, pseudo")
                .eq("auth_user_id", data.user.id)
                .single();

        if (playerError || !player) {
            error.textContent = "Profil joueur introuvable.";
            return;
        }
// CHARGER LES OBJETS OFFERTS DEPUIS SUPABASE (capes, badges, traînées, auras)
if (window.neonChangerCompte && await neonChangerCompte(data.user.id, player.pseudo)) return;
await syncGrantedItems(player.id);

saveShop();
        localStorage.setItem("neonPlayerPseudo", player.pseudo);

        showAuthScreen(false);

        updatePlayerPseudo();

    } catch (err) {
        console.error(err);
        error.textContent = "Erreur de connexion.";
    }
}
window.changePlayerPseudo = async function (newPseudo) {
    newPseudo = newPseudo.trim();
    if (newPseudo.length < 3 || newPseudo.length > 16) {
        return { error: "Le pseudo doit contenir entre 3 et 16 caractères." };
    }
    try {
        // tout se fait côté serveur (pseudo.sql) : Supabase refuse de changer l'adresse depuis le navigateur
        const { data, error } = await supabaseClient.rpc("neon_rename", { p_new: newPseudo });
        if (error) return { error: "Erreur de modification du compte : " + error.message };
        if (data !== "ok") return { error: data };

        localStorage.setItem("neonPlayerPseudo", newPseudo);
        await supabaseClient.auth.refreshSession();
        if (typeof updatePlayerPseudo === "function") updatePlayerPseudo();
        return { success: true };
    } catch (err) {
        console.error(err);
        return { error: "Une erreur inattendue est survenue." };
    }
};
async function logoutPlayer() {
    ["neonBadges", "neonTrails", "neonAuras"].forEach(k => localStorage.removeItem(k));
    const { error } = await supabaseClient.auth.signOut({ scope: "local" });

    if (error) {
        alert("Erreur lors de la déconnexion : " + error.message);
        return;
    }

    localStorage.removeItem("neonPlayerPseudo");

    showAuthScreen(true);

    updatePlayerPseudo();

    console.log("Déconnexion réussie !");
}
// RETOUR AU MENU DEPUIS LE CLASSEMENT
function closeLeaderboard() {
    document.getElementById("leaderboardScreen").classList.add("hidden");
    document.getElementById("menu").classList.remove("hidden");
}

window.closeLeaderboard = closeLeaderboard;
async function openAccount() {
    document.getElementById("menu").classList.add("hidden");
    document.getElementById("accountScreen").classList.remove("hidden");

    const pseudo = localStorage.getItem("neonPlayerPseudo") || "RUNNER";

    document.getElementById("accountPseudo").textContent = pseudo;
    document.getElementById("accountRuns").textContent =
        localStorage.getItem("neonRunsPlayed") || 0;

    document.getElementById("accountClassic").textContent = "Chargement...";
    document.getElementById("accountNoCoin").textContent = "Chargement...";

    if (!supabaseClient) {
        document.getElementById("accountClassic").textContent = "—";
        document.getElementById("accountNoCoin").textContent = "—";
        return;
    }

    const { data, error } = await supabaseClient
        .from("neon_scores")
        .select("score, time_seconds, game_mode")
        .eq("player_pseudo", pseudo);

    if (error) {
        console.error("Erreur profil :", error);
        document.getElementById("accountClassic").textContent = "Erreur";
        document.getElementById("accountNoCoin").textContent = "Erreur";
        return;
    }

    const scores = data || [];

    const classic = scores.filter(s => s.game_mode === "classic");
    const noCoin = scores.filter(s => s.game_mode === "nocoin");

    const bestClassic = classic.length
        ? Math.max(...classic.map(s => Number(s.score) || 0))
        : 0;

    const bestNoCoin = noCoin.length
        ? Math.max(...noCoin.map(s => Number(s.time_seconds) || 0))
        : 0;

    document.getElementById("accountClassic").textContent = bestClassic;
    document.getElementById("accountNoCoin").textContent =
        bestNoCoin.toFixed(2) + " s";
}
window.selectedLeaderboardDifficulty = "facile";

function changeLeaderboardDifficulty(level, button) {

    window.selectedLeaderboardDifficulty = level;

    document.querySelectorAll(".difficulty-leaderboard-tabs button")
        .forEach(b => b.classList.remove("active"));

    button.classList.add("active");

    openLeaderboard();
}

window.changeLeaderboardDifficulty = changeLeaderboardDifficulty;
// ===============================
// DÉFIS QUOTIDIENS
// ===============================

const dailyChallengePool = [
    { id: "score1000", name: "🏃 Atteindre 1000 points", reward: 30, target: 1000 },
    { id: "score5000", name: "🏃 Atteindre 5000 points", reward: 100, target: 5000 },
    { id: "score10000", name: "🏆 Atteindre 10000 points", reward: 200, target: 10000 },
    { id: "runs3", name: "🎮 Jouer 3 parties", reward: 40, target: 3 },
    { id: "runs5", name: "🎮 Jouer 5 parties", reward: 80, target: 5 },
    { id: "runs10", name: "🔥 Jouer 10 parties", reward: 150, target: 10 }
];

function getDailyChallenges() {
    const today = new Date().toLocaleDateString("fr-CA");
    const saved = JSON.parse(localStorage.getItem("dailyChallengesData") || "{}");

    if (saved.date === today && !saved.challenges.some(c => c.id.startsWith("coins"))) return saved.challenges;

    const shuffled = [...dailyChallengePool].sort(() => Math.random() - 0.5);
    const challenges = shuffled.slice(0, 3);

    localStorage.setItem("dailyChallengesData", JSON.stringify({
        date: today,
        challenges: challenges
    }));

    return challenges;
}
function openDailyChallenges() {
    document.getElementById("menu").classList.add("hidden");
    document.getElementById("dailyChallengesScreen").classList.remove("hidden");

    renderDailyChallenges();
}

function renderDailyChallenges() {
    const challenges = getDailyChallenges();
    const data = JSON.parse(localStorage.getItem("dailyChallengesData") || "{}");

    if (!data.progress) data.progress = {};
    if (!data.claimed) data.claimed = [];

    localStorage.setItem("dailyChallengesData", JSON.stringify(data));

    document.getElementById("dailyChallengesList").innerHTML =
        challenges.map(challenge => {
            const progress = Math.min(
                data.progress[challenge.id] || 0,
                challenge.target
            );

            const claimed = data.claimed.includes(challenge.id);
            const completed = progress >= challenge.target;

            return `
                <div class="account-card">
                    <h3>${challenge.name}</h3>
                    <p>💎 ${challenge.reward} diamants</p>
                    <p>Progression : ${progress} / ${challenge.target}</p>

                    <div style="background:#222;border-radius:10px;height:10px;margin:12px 0;">
                        <div style="background:#00eaff;width:${progress / challenge.target * 100}%;height:10px;border-radius:10px;"></div>
                    </div>

                    ${
                        claimed
                        ? '<p>✅ RÉCOMPENSE RÉCUPÉRÉE</p>'
                        : completed
                            ? `<button onclick="claimDailyChallenge('${challenge.id}')">💎 RÉCUPÉRER</button>`
                            : '<p>🔒 EN COURS</p>'
                    }
                </div>
            `;
        }).join("");
}

function claimDailyChallenge(id) {
    const data = JSON.parse(localStorage.getItem("dailyChallengesData") || "{}");
    const challenge = getDailyChallenges().find(c => c.id === id);

    if (!challenge || !data.progress || !data.claimed) return;
    if (data.claimed.includes(id)) return;
    if ((data.progress[id] || 0) < challenge.target) return;

    data.claimed.push(id);

    shopDiamonds += challenge.reward;
    window.neonDiamants.gagner("defi", id + ":" + data.date, challenge.reward);
    localStorage.setItem("neonDiamonds", shopDiamonds);
    localStorage.setItem("dailyChallengesData", JSON.stringify(data));

    updateShopWallet();
    renderDailyChallenges();
}

window.claimDailyChallenge = claimDailyChallenge;
function updateDailyChallengeProgress(type, amount) {
    const data = JSON.parse(
        localStorage.getItem("dailyChallengesData") || "{}"
    );

    if (!data.progress) data.progress = {};
    if (!data.claimed) data.claimed = [];

    const challenges = getDailyChallenges();

    challenges.forEach(challenge => {
        const challengeType = challenge.id.replace(/[0-9]/g, "");

        if (challengeType !== type) return;
        if (data.claimed.includes(challenge.id)) return;

        data.progress[challenge.id] =
            (data.progress[challenge.id] || 0) + amount;
    });

    localStorage.setItem("dailyChallengesData", JSON.stringify(data));
}
function closeDailyChallenges() {
    document.getElementById("dailyChallengesScreen").classList.add("hidden");
    document.getElementById("menu").classList.remove("hidden");
}

function closeDailyChallenges() {
    document.getElementById("dailyChallengesScreen").classList.add("hidden");
    document.getElementById("menu").classList.remove("hidden");
}

window.closeDailyChallenges = closeDailyChallenges;
console.log("GLTFLoader :", THREE.GLTFLoader);
// ======================================
// MENU DE SÉLECTION DES MAPS
// ======================================

function openMapSelection() {
    const el = document.getElementById("map-screen");
    if (el) el.classList.remove("hidden");
}

function closeMapSelection() {
    const el = document.getElementById("map-screen");
    if (el) el.classList.add("hidden");
}

let selectedMap = "subway";

function selectMap(mapName) {
    if (!["subway", "stpete"].includes(mapName)) return;

    selectedMap = mapName;

    const isCity = mapName === "city";

    desertDecor.visible = mapName === "desert";
    fallGuysDecor.visible = mapName === "fallguys";
    subwayDecor.visible = mapName === "subway";
    stpeteDecor.visible = mapName === "stpete";

    // Éléments de la ville : visibles seulement sur la map ville
    streetWalls.forEach(wall => wall.visible = isCity);
    movingStreetLamps.forEach(lamp => lamp.visible = isCity);
    movingBuildings.forEach(building => building.visible = isCity);
    movingGraffiti.forEach(graffiti => graffiti.visible = isCity);

    applyMapSky();

    closeMapSelection();
    applyPotatoVisibility();
}


// ======================================================
// MODE POTATO + RÉGLAGES GRAPHIQUES + COMPTEUR DE FPS
// ======================================================
// fusionne les petits éléments statiques d'un objet (fenêtres, balcons...) par matériau :
// des centaines d'appels de dessin deviennent quelques dizaines
function mergeStaticMeshes(parent) {
    const buckets = new Map();

    parent.children.slice().forEach(ch => {
        if (!ch.isMesh || ch.userData.keep || ch.children.length || Array.isArray(ch.material) || !ch.geometry.index) return;
        if (!buckets.has(ch.material.uuid)) buckets.set(ch.material.uuid, []);
        buckets.get(ch.material.uuid).push(ch);
    });

    const v = new THREE.Vector3();
    const nm = new THREE.Matrix3();

    buckets.forEach(list => {
        if (list.length < 2) return;

        let vCount = 0, iCount = 0;
        list.forEach(m => { vCount += m.geometry.attributes.position.count; iCount += m.geometry.index.count; });

        const pos = new Float32Array(vCount * 3);
        const nor = new Float32Array(vCount * 3);
        const uv = new Float32Array(vCount * 2);
        const idx = new Uint32Array(iCount);
        let vo = 0, io = 0;

        list.forEach(m => {
            m.updateMatrix();
            nm.getNormalMatrix(m.matrix);
            const geo = m.geometry, p = geo.attributes.position, n = geo.attributes.normal, u = geo.attributes.uv;

            for (let i = 0; i < p.count; i++) {
                v.fromBufferAttribute(p, i).applyMatrix4(m.matrix);
                pos[(vo + i) * 3] = v.x; pos[(vo + i) * 3 + 1] = v.y; pos[(vo + i) * 3 + 2] = v.z;
                if (n) {
                    v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize();
                    nor[(vo + i) * 3] = v.x; nor[(vo + i) * 3 + 1] = v.y; nor[(vo + i) * 3 + 2] = v.z;
                }
                if (u) { uv[(vo + i) * 2] = u.getX(i); uv[(vo + i) * 2 + 1] = u.getY(i); }
            }
            for (let i = 0; i < geo.index.count; i++) idx[io + i] = geo.index.getX(i) + vo;

            vo += p.count;
            io += geo.index.count;
            parent.remove(m);
        });

        const merged = new THREE.BufferGeometry();
        merged.setAttribute("position", new THREE.BufferAttribute(pos, 3));
        merged.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
        merged.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
        merged.setIndex(new THREE.BufferAttribute(idx, 1));

        const mesh = new THREE.Mesh(merged, list[0].material);
        mesh.castShadow = false;
        mesh.receiveShadow = list[0].receiveShadow;
        parent.add(mesh);
    });
}

function mergeAllDecor() {
    [movingBuildings, movingStreetLamps, movingGraffiti, movingClouds].forEach(list => list.forEach(mergeStaticMeshes));
}

function isPotato() {
    return !!(window.NeonSettings && window.NeonSettings.get().potato);
}

// retire les petits détails d'un objet (fenêtres, roues, bandes...) pour alléger le rendu
function simplifyForPotato(group, minVolume) {
    group.children.slice().forEach(child => {
        if (child.isSprite) { group.remove(child); return; }
        if (!child.isMesh) return;

        const p = child.geometry && child.geometry.parameters;
        if (!p) return;

        let volume = Infinity;
        if (p.width !== undefined && p.height !== undefined && p.depth !== undefined) {
            volume = p.width * p.height * p.depth;
        } else if (p.radiusTop !== undefined) {
            volume = 0;
        }

        if (volume < minVolume) group.remove(child);
    });

    if (group.userData.wheels) group.userData.wheels = [];
}

function applyPotatoVisibility() {
    if (!isPotato()) return;

    [streetWalls, movingStreetLamps, movingBuildings, movingGraffiti, metroDecor, movingMetroDecor, movingClouds]
        .forEach(list => list.forEach(o => { o.visible = false; }));

    desertDecor.visible = false;
    fallGuysDecor.visible = false;
    subwayDecor.visible = false;
    stpeteDecor.visible = false;
    sun.visible = false;
    sunGlow.visible = false;
    purpleLight.visible = false;
}

function restoreFromPotato() {
    sun.visible = true;
    sunGlow.visible = true;
    purpleLight.visible = true;
    movingClouds.forEach(c => { c.visible = true; });
    selectMap(selectedMap);
}

function applyGraphicsSettings() {
    const potato = isPotato();

    renderer.setPixelRatio(potato ? 0.7 : Math.min(window.devicePixelRatio, 1.5));
    renderer.setSize(canvas.clientWidth || window.innerWidth, canvas.clientHeight || window.innerHeight);

    if (renderer.shadowMap.enabled === potato) {
        renderer.shadowMap.enabled = !potato;
        scene.traverse(o => {
            if (o.material) [].concat(o.material).forEach(m => { m.needsUpdate = true; });
        });
    }
    mainLight.castShadow = !potato;

    if (potato) applyPotatoVisibility();
    else restoreFromPotato();
}

let _fpsFrames = 0, _fpsLast = 0, _fpsEl = null;

function fpsHide() {
    if (_fpsEl) _fpsEl.style.display = "none";
}

function fpsTick(now, rendered) {
    if (!(window.NeonSettings && window.NeonSettings.get().showFps)) { fpsHide(); return; }

    if (!_fpsEl) {
        _fpsEl = document.createElement("div");
        _fpsEl.id = "neonFps";
        document.body.appendChild(_fpsEl);
    }

    _fpsEl.style.display = "block";
    if (rendered) _fpsFrames++;

    if (now - _fpsLast >= 500) {
        _fpsEl.textContent = Math.round(_fpsFrames * 1000 / (now - _fpsLast)) + " FPS";
        _fpsFrames = 0;
        _fpsLast = now;
    }
}

window.addEventListener("neon-settings", e => {
    const what = e.detail && e.detail.what;
    if (what === "potato" || what === "all") applyGraphicsSettings();
});

mergeAllDecor();
if (isPotato()) applyGraphicsSettings();

// Subway est la map par défaut
window.addEventListener("load", () => selectMap(selectedMap));
