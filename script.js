
const canvas = document.getElementById("myCanvas");
const ctx = canvas.getContext("2d");

function resizeCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
resizeCanvas();
window.addEventListener("resize", resizeCanvas);

ctx.imageSmoothingEnabled = false;

const keys = Object.create(null);

document.addEventListener("keydown", (e) => {
  keys[e.key.toLowerCase()] = true;
});

document.addEventListener("keyup", (e) => {
  keys[e.key.toLowerCase()] = false;
});


const dialogueOverlay = document.getElementById("dialogueOverlay");
const dialogueTextEl = document.getElementById("dialogueText");
const speakerNameEl = document.getElementById("speakerName");
const promptOverlay = document.getElementById("promptOverlay");
const fadeOverlay = document.getElementById("fadeOverlay");


function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}
function dist(x1, y1, x2, y2) {
  return Math.hypot(x2 - x1, y2 - y1);
}
function rectsOverlap(a, b) {
  return (
    a.x < b.x + b.w &&
    a.x + a.w > b.x &&
    a.y < b.y + b.h &&
    a.y + a.h > b.y
  );
}

function fillRectWorld(x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

function strokeRectWorld(x, y, w, h, color, lineW = 2) {
  ctx.strokeStyle = color;
  ctx.lineWidth = lineW;
  ctx.strokeRect(x, y, w, h);
}

function drawShadowRect(x, y, w, h, color, shadowColor) {
  ctx.fillStyle = shadowColor;
  ctx.fillRect(x + 6, y + 6, w, h);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}


let gameState = "dialogue"; // "dialogue" | "play" | "cutscene"

const dialogue = {
  active: false,
  lines: [],
  index: 0,
  charIndex: 0,
  typing: false,
  typeSpeedMs: 18,
  timer: null,
  speaker: "Narration",
  onEnd: null
};

function startDialogue(lines, speaker = "Narration", onEnd = null) {
  gameState = "dialogue";
  dialogue.active = true;
  dialogue.lines = lines;
  dialogue.index = 0;
  dialogue.charIndex = 0;
  dialogue.typing = false;
  dialogue.speaker = speaker;
  dialogue.onEnd = onEnd;

  speakerNameEl.textContent = speaker;
  dialogueOverlay.classList.add("show");
  showCurrentLine();
}

function showCurrentLine() {
  if (dialogue.timer) {
    clearInterval(dialogue.timer);
    dialogue.timer = null;
  }

  const full = dialogue.lines[dialogue.index] ?? "";
  dialogueTextEl.textContent = "";
  dialogue.charIndex = 0;
  dialogue.typing = true;

  dialogue.timer = setInterval(() => {
    dialogue.charIndex++;
    dialogueTextEl.textContent = full.slice(0, dialogue.charIndex);

    if (dialogue.charIndex >= full.length) {
      clearInterval(dialogue.timer);
      dialogue.timer = null;
      dialogue.typing = false;
    }
  }, dialogue.typeSpeedMs);
}

function finishLineInstant() {
  if (dialogue.timer) {
    clearInterval(dialogue.timer);
    dialogue.timer = null;
  }
  const full = dialogue.lines[dialogue.index] ?? "";
  dialogueTextEl.textContent = full;
  dialogue.typing = false;
}

function nextDialogueStep() {
  if (!dialogue.active) return;

  if (dialogue.typing) {
    finishLineInstant();
    return;
  }

  dialogue.index++;
  if (dialogue.index >= dialogue.lines.length) {
    endDialogue();
  } else {
    showCurrentLine();
  }
}

function endDialogue() {
  dialogue.active = false;
  dialogueOverlay.classList.remove("show");

  if (dialogue.timer) {
    clearInterval(dialogue.timer);
    dialogue.timer = null;
  }

  const cb = dialogue.onEnd;
  dialogue.onEnd = null;

  if (typeof cb === "function") cb();
  else gameState = "play";
}

document.addEventListener("keydown", (e) => {
  if (gameState !== "dialogue") return;
  if (e.key === " " || e.key === "Enter") {
    e.preventDefault();
    nextDialogueStep();
  }
});


function fadeOut() {
  return new Promise((resolve) => {
    fadeOverlay.classList.add("show");
    setTimeout(resolve, 520);
  });
}
function fadeIn() {
  return new Promise((resolve) => {
    fadeOverlay.classList.remove("show");
    setTimeout(resolve, 520);
  });
}


function makePattern(tileW, tileH, painterFn) {
  const t = document.createElement("canvas");
  t.width = tileW;
  t.height = tileH;
  const tctx = t.getContext("2d");
  tctx.imageSmoothingEnabled = false;
  painterFn(tctx, tileW, tileH);
  return ctx.createPattern(t, "repeat");
}

const classroomPattern = makePattern(96, 96, (tctx, w, h) => {
  tctx.fillStyle = "#6b6f78";
  tctx.fillRect(0, 0, w, h);

  tctx.fillStyle = "rgba(0,0,0,0.25)";
  for (let i = 0; i <= w; i += 24) {
    tctx.fillRect(i, 0, 2, h);
    tctx.fillRect(0, i, w, 2);
  }

  for (let i = 0; i < 420; i++) {
    const x = (Math.random() * w) | 0;
    const y = (Math.random() * h) | 0;
    tctx.fillStyle = Math.random() < 0.5
      ? "rgba(255,255,255,0.05)"
      : "rgba(0,0,0,0.06)";
    tctx.fillRect(x, y, 1, 1);
  }
});

const forestPattern = makePattern(128, 128, (tctx, w, h) => {
  tctx.fillStyle = "#2d8a3a";
  tctx.fillRect(0, 0, w, h);

  for (let i = 0; i < 900; i++) {
    const x = (Math.random() * w) | 0;
    const y = (Math.random() * h) | 0;
    tctx.fillStyle = Math.random() < 0.5
      ? "rgba(0,0,0,0.08)"
      : "rgba(255,255,255,0.06)";
    tctx.fillRect(x, y, 1, 1);
  }

  tctx.strokeStyle = "rgba(18,60,22,0.55)";
  tctx.lineWidth = 1;
  for (let i = 0; i < 90; i++) {
    const x = Math.random() * w;
    const height = 10 + Math.random() * 26;
    tctx.beginPath();
    tctx.moveTo(x, h);
    tctx.lineTo(x + (Math.random() - 0.5) * 8, h - height);
    tctx.stroke();
  }

  for (let i = 0; i < 28; i++) {
    const x = (Math.random() * w) | 0;
    const y = (Math.random() * h) | 0;
    tctx.fillStyle = "rgba(10,40,14,0.35)";
    tctx.fillRect(x, y, 3, 2);
  }
});


const player = {
  x: 420,
  y: 780,
  r: 12,
  speed: 3
};

const camera = { x: 0, y: 0 };

function circleRectCollide(cx, cy, cr, rx, ry, rw, rh) {
  const closestX = clamp(cx, rx, rx + rw);
  const closestY = clamp(cy, ry, ry + rh);
  const dx = cx - closestX;
  const dy = cy - closestY;
  return (dx * dx + dy * dy) < (cr * cr);
}


const scenes = {
  classroom: {
    id: "classroom",
    world: { w: 2200, h: 1200 },
    spawn: { x: 420, y: 780 },
    pattern: classroomPattern,

    solids: [
      { x: 300, y: 220, w: 520, h: 140 },   // side bench
      { x: 820, y: 520, w: 520, h: 160 },   // central bench
      { x: 1380, y: 420, w: 520, h: 150 },  // teacher bench
      { x: 80,  y: 80,  w: 120, h: 1040 },  // left cabinets
      { x: 2000,y: 80,  w: 120, h: 1040 },  // right cabinets
    ],

    interact: {
      flask:   { x: 1000, y: 600, radius: 70 },
      inject:  { x: 1450, y: 540, radius: 85 },
      teacher: { x: 1650, y: 470, radius: 85 },
    },

    flags: {
      sawIntro: false,
      spillDone: false,
      injectionDone: false,
      biteDone: false,
      teacherChecked: false
    }
  },

  forest: {
    id: "forest",
    pattern: forestPattern,
    flags: { entered: false },

    rooms: {
      forest1: {
        id: "forest1",
        bounds: { x: 0, y: 0, w: 6000, h: 1200 },
        doors: [
          { x: 5800, y: 450, w: 200, h: 300, to: "forest2", spawn: { x: 6300, y: 900 } }
        ],
        seen: false
      },
      forest2: {
        id: "forest2",
        bounds: { x: 6000, y: 0, w: 6000, h: 1200 },
        doors: [
          { x: 6100, y: 450, w: 200, h: 300, to: "forest1", spawn: { x: 5700, y: 900 } }
        ],
        seen: false,

        chest: { x: 8200, y: 740, radius: 55 },
        chest2: { x: 8500, y: 740, radius: 55 }
      }
    },

    activeRoom: "forest1",
    spawn: { x: 900, y: 900 }
  }
};

let currentScene = "classroom";


async function prologueIntro() {
  const s = scenes.classroom;
  if (s.flags.sawIntro) return;
  s.flags.sawIntro = true;

  startDialogue([
    "PROLOGUE.",
    "CANTERBURY HIGH SCHOOL — OTTAWA.",
    "BIOLOGY LAB.",
    "OBJECTIVE: SYNTHETIC PRIONS.",
    "INJECT MICE WITH A BSE STRAIN.",
    "OBSERVE PROGRESSION.",
    "GO GET THE CHEMICAL FLASK FROM THE CABINET.",
    "",
    "MOVE WITH WASD.",
    "INTERACT WITH E."
  ], "Narration", () => {
    gameState = "play";
  });
}

function setPrompt(text, show) {
  if (!show) {
    promptOverlay.classList.remove("show");
    return;
  }
  promptOverlay.textContent = text;
  promptOverlay.classList.add("show");
}

function event_spill() {
  const s = scenes.classroom;
  if (s.flags.spillDone) return;

  gameState = "cutscene";
  setPrompt("", false);

  startDialogue([
    "THE FLASK SLIPS FROM ALEX'S HAND.",
    "THE CHEMICAL SUBSTANCE SPILLS ACROSS THE FLOOR.",
    "SYNTHETIC PRIONS SPREAD IN A THIN FILM.",
    "HE FREEZES.",
    "NO ONE NOTICES.",
    "HE DOESN'T CONFESS.",
    "HE TOPS IT OFF WITH RANDOM CHEMICALS.",
    "ENOUGH TO HIDE THE SPILL."
  ], "Narration", () => {
    s.flags.spillDone = true;
    gameState = "play";
  });
}

function event_injection() {
  const s = scenes.classroom;
  if (!s.flags.spillDone || s.flags.injectionDone) return;

  gameState = "cutscene";
  setPrompt("", false);

  startDialogue([
    "THE SYRINGE PUNCTURES THE MOUSE'S SKIN.",
    "THE CLASS LEANS IN.",
    "THE MOUSE WRITHES.",
    "THAT'S NOT SUPPOSED TO HAPPEN.",
    "ITS SKIN TURNS SICKLY GREEN.",
    "ITS NOISES DEEPEN INTO A GROWL.",
    "THE GLASS CHAMBER SHUDDERS."
  ], "Narration", () => {
    s.flags.injectionDone = true;
    gameState = "play";
  });
}

async function event_biteAndTransition() {
  const s = scenes.classroom;
  if (!s.flags.injectionDone || s.flags.biteDone) return;

  gameState = "cutscene";
  setPrompt("", false);

  startDialogue([
    "THE MOUSE SLAMS AGAINST THE GLASS.",
    "ONCE.",
    "TWICE.",
    "THE CHAMBER CRACKS.",
    "IT LAUNCHES OUT—FAST.",
    "TEETH SINK INTO THE TEACHER'S NECK.",
    "SHE COLLAPSES, SCREAMING.",
    "SHE INSISTS SHE'S FINE.",
    "SHE SAYS SHE'LL GET CHECKED FOR RABIES."
  ], "Narration", async () => {
    s.flags.biteDone = true;

    await fadeOut();
    await fadeIn();
    runDayOneThenDayTwo();
  });
}

function runDayOneThenDayTwo() {
  const dayOne = [
    "DAY ONE.",
    "DAYS PASS.",
    "THE TEACHER DOESN'T RETURN.",
    "A HOSPITAL SHUTS DOWN.",
    "PATIENTS 'LOSE CONTROL.'",
    "WINDOWS BREAK FROM THE INSIDE.",
    "GREEN, RIPPED SKIN.",
    "BITES.",
    "SCREAMS.",
    "OTTAWA COLLAPSES."
  ];

  const dayTwo = [
    "DAY TWO.",
    "THE GROUP GOES OUT AT DAWN.",
    "THEY SPLIT UP TO COVER MORE GROUND.",
    "ALEX IS ALONE IN THE FOREST.",
    "HUNGRY.",
    "COLD.",
    "LISTENING FOR FOOTSTEPS."
  ];

  startDialogue(dayOne, "Narration", () => {
    startDialogue(dayTwo, "Alex", async () => {
      await fadeOut();
      currentScene = "forest";
      scenes.forest.activeRoom = "forest1";
      player.x = scenes.forest.spawn.x;
      player.y = scenes.forest.spawn.y;
      camera.x = 0; camera.y = 0;

      await fadeIn();
      gameState = "play";
    });
  });
}



const playerInventory = [];
const chestInventory = [
  { name: "Apple", quantity: 3 },
  { name: "Knife", quantity: 1 }
];

function drawTextShadow(text, x, y, color = "white") {
  ctx.fillStyle = "rgba(0,0,0,0.75)";
  ctx.fillText(text, x + 2, y + 2);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}


function getSceneWorld() {
  if (currentScene === "classroom") {
    return scenes.classroom.world;
  }
  return { w: 12000, h: 2500 };
}

function getForestRoom() {
  return scenes.forest.rooms[scenes.forest.activeRoom];
}


function movePlayer(dx, dy) {
  const s = scenes[currentScene];
  const world = getSceneWorld();

  let nextX = player.x + dx;
  let nextY = player.y;

  if (currentScene === "classroom") {
    let blocked = false;
    for (const solid of s.solids) {
      if (circleRectCollide(nextX, nextY, player.r, solid.x, solid.y, solid.w, solid.h)) {
        blocked = true;
        break;
      }
    }
    if (!blocked) player.x = nextX;
  } else {
    player.x = nextX;
  }

  nextX = player.x;
  nextY = player.y + dy;

  if (currentScene === "classroom") {
    let blocked = false;
    for (const solid of s.solids) {
      if (circleRectCollide(nextX, nextY, player.r, solid.x, solid.y, solid.w, solid.h)) {
        blocked = true;
        break;
      }
    }
    if (!blocked) player.y = nextY;
  } else {
    player.y = nextY;
  }

  if (currentScene === "classroom") {
    player.x = clamp(player.x, 82, world.w - 82);
    player.y = clamp(player.y, 82, world.h - 82);
  } else {
    player.x = clamp(player.x, 0, world.w);
    player.y = clamp(player.y, 0, world.h);
  }

  if (currentScene === "forest") {
    const room = getForestRoom();
    const b = room.bounds;
    player.x = clamp(player.x, b.x, b.x + b.w);
    player.y = clamp(player.y, b.y, b.y + b.h);
  }
}


function updatePrompt() {
  if (gameState !== "play") {
    setPrompt("", false);
    return;
  }

  if (currentScene === "classroom") {
    const s = scenes.classroom;
    const I = s.interact;

    const nearFlask = dist(player.x, player.y, I.flask.x, I.flask.y) < I.flask.radius;
    const nearInject = dist(player.x, player.y, I.inject.x, I.inject.y) < I.inject.radius;

    if (nearFlask && !s.flags.spillDone) {
      setPrompt("Press E — Flask", true);
      return;
    }

    if (nearInject && s.flags.spillDone && !s.flags.injectionDone) {
      setPrompt("Press E — Inject", true);
      return;
    }

    if (nearInject && s.flags.injectionDone && !s.flags.biteDone) {
      setPrompt("Press E — Watch", true);
      return;
    }

    setPrompt("", false);
    return;
  }

  if (currentScene === "forest") {
    const room = getForestRoom();

    if (room.chest) {
      const nearChest = dist(player.x, player.y, room.chest.x, room.chest.y) < room.chest.radius;
      if (nearChest) {
        setPrompt("Press E — Search", true);
        return;
      }
    }

    if (room.chest2 && room.__looted) {
      const nearChest2 = dist(player.x, player.y, room.chest2.x, room.chest2.y) < room.chest2.radius;
      if (nearChest2) {
        setPrompt("Press E — Search", true);
        return;
      }
    }

    setPrompt("", false);
  }
}


document.addEventListener("keydown", (e) => {
  if (e.key.toLowerCase() !== "e") return;
  if (gameState !== "play") return;

  if (currentScene === "classroom") {
    const s = scenes.classroom;
    const I = s.interact;

    const nearFlask = dist(player.x, player.y, I.flask.x, I.flask.y) < I.flask.radius;
    const nearInject = dist(player.x, player.y, I.inject.x, I.inject.y) < I.inject.radius;

    if (nearFlask && !s.flags.spillDone) {
      event_spill();
      return;
    }

    if (nearInject && s.flags.spillDone && !s.flags.injectionDone) {
      event_injection();
      return;
    }

    if (nearInject && s.flags.injectionDone && !s.flags.biteDone) {
      event_biteAndTransition();
      return;
    }

    return;
  }

  if (currentScene === "forest") {
    const room = getForestRoom();
    if (room.chest) {
      const nearChest = dist(player.x, player.y, room.chest.x, room.chest.y) < room.chest.radius;
      if (nearChest) {
        gameState = "cutscene";
        setPrompt("", false);

        startDialogue([
          "A STASH. HIDDEN IN THE BRUSH.",
          "SOMEONE WAS HERE RECENTLY.",
          "ALEX OPENS IT CAREFULLY.",
          "",
          "FOUND: APPLE x3",
          "FOUND: KNIFE x1"
        ], "Alex", () => {
          if (!room.__looted) {
            room.__looted = true;
            for (const item of chestInventory) {
              const existing = playerInventory.find(i => i.name === item.name);
              if (existing) existing.quantity += item.quantity;
              else playerInventory.push({ name: item.name, quantity: item.quantity });
            }
          }
          gameState = "play";
        });

        return;
      }
    }

    if (room.chest2 && room.__looted) {
      const nearChest2 = dist(player.x, player.y, room.chest2.x, room.chest2.y) < room.chest2.radius;
      if (nearChest2) {
        gameState = "cutscene";
        setPrompt("", false);

        startDialogue([
          "ANOTHER STASH. DEEPER IN THE BRUSH.",
          "THIS ONE FEELS OLDER.",
          "ALEX OPENS IT.",
          "",
          "FOUND: WATER x2",
          "FOUND: BANDAGE x1"
        ], "Alex", () => {
          if (!room.__looted2) {
            room.__looted2 = true;
            const chestInventory2 = [
              { name: "Water", quantity: 2 },
              { name: "Bandage", quantity: 1 }
            ];
            for (const item of chestInventory2) {
              const existing = playerInventory.find(i => i.name === item.name);
              if (existing) existing.quantity += item.quantity;
              else playerInventory.push({ name: item.name, quantity: item.quantity });
            }
          }
          gameState = "play";
        });

        return;
      }
    }
  }
});


function checkForestDoors() {
  if (currentScene !== "forest") return;
  if (gameState !== "play") return;

  const room = getForestRoom();

  for (const door of room.doors) {
    const zone = { x: door.x, y: door.y, w: door.w, h: door.h };
    const p = { x: player.x - 3, y: player.y - 3, w: 6, h: 6 };

    if (rectsOverlap(p, zone)) {
      scenes.forest.activeRoom = door.to;
      player.x = door.spawn.x;
      player.y = door.spawn.y;

      const newRoom = getForestRoom();
      if (!newRoom.seen) {
        newRoom.seen = true;
        startDialogue([
          "THE TREES CHANGE HERE.",
          "THE AIR FEELS HEAVIER.",
          "SILENCE THAT DOESN'T FEEL NATURAL."
        ], "Alex", () => {
          gameState = "play";
        });
      }
      break;
    }
  }
}


function update() {
  if (gameState !== "play") return;

  let dx = 0, dy = 0;
  if (keys["d"]) dx += player.speed;
  if (keys["a"]) dx -= player.speed;
  if (keys["w"]) dy -= player.speed;
  if (keys["s"]) dy += player.speed;

  movePlayer(dx, dy);

  const world = getSceneWorld();
  camera.x = clamp(player.x - canvas.width / 2, 0, Math.max(0, world.w - canvas.width));
  camera.y = clamp(player.y - canvas.height / 2, 0, Math.max(0, world.h - canvas.height));

  updatePrompt();
  checkForestDoors();

  if (currentScene === "forest") {
    if (!scenes.forest.flags.entered) {
      scenes.forest.flags.entered = true;
      startDialogue([
        "THE FOREST FEELS WRONG.",
        "NO BIRDS.",
        "NO WIND.",
        "JUST DISTANCE… AND TIME."
      ], "Alex", () => {
        gameState = "play";
      });
    }
  }
}


function drawClassroomRoom(s) {
  fillRectWorld(0, 0, s.world.w, s.world.h, "#deb887"); // warm floor base

  ctx.strokeStyle = "rgba(0,0,0,0.15)";
  ctx.lineWidth = 2;
  for (let y = 0; y < s.world.h; y += 40) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(s.world.w, y);
    ctx.stroke();
  }

  const wallT = 70;
  fillRectWorld(0, 0, s.world.w, wallT, "#4a5563"); // top
  fillRectWorld(0, s.world.h - wallT, s.world.w, wallT, "#4a5563"); // bottom
  fillRectWorld(0, 0, wallT, s.world.h, "#3f4955"); // left
  fillRectWorld(s.world.w - wallT, 0, wallT, s.world.h, "#3f4955"); // right

  strokeRectWorld(
    wallT, wallT,
    s.world.w - wallT * 2,
    s.world.h - wallT * 2,
    "rgba(255,255,255,0.25)",
    4
  );

  for (let i = 0; i < 5; i++) {
    const wx = 220 + i * 340;
    const wy = 18;
    drawShadowRect(wx, wy, 220, 40, "rgba(170, 220, 255, 0.35)", "rgba(0,0,0,0.18)");
    strokeRectWorld(wx, wy, 220, 40, "rgba(255,255,255,0.25)", 2);
  }

  drawShadowRect(820, 90, 560, 200, "#f7f7f7", "rgba(0,0,0,0.18)");
  strokeRectWorld(820, 90, 560, 200, "rgba(0,0,0,0.20)", 3);

  ctx.fillStyle = "rgba(0,0,0,0.15)";
  for (let i = 0; i < 5; i++) {
    ctx.fillRect(860, 130 + i * 30, 420, 8);
  }

  for (const solid of s.solids) {
    const isCabinet = solid.w <= 140 && solid.h >= 900;

    if (isCabinet) {
      drawShadowRect(solid.x, solid.y, solid.w, solid.h, "#2b323c", "rgba(0,0,0,0.25)");
      ctx.fillStyle = "rgba(255,255,255,0.06)";
      for (let y = solid.y + 30; y < solid.y + solid.h - 40; y += 120) {
        ctx.fillRect(solid.x + 18, y, solid.w - 36, 70);
      }
      continue;
    }

    drawShadowRect(solid.x, solid.y, solid.w, solid.h, "#7a4b2a", "rgba(0,0,0,0.25)");
    ctx.fillStyle = "rgba(255,255,255,0.10)";
    ctx.fillRect(solid.x + 8, solid.y + 8, solid.w - 16, 18);
    strokeRectWorld(solid.x, solid.y, solid.w, solid.h, "rgba(0,0,0,0.22)", 3);
  }

  drawShadowRect(950, 560, 120, 80, "#a64cff", "rgba(0,0,0,0.20)");  // flask
  drawShadowRect(1400, 520, 140, 90, "#4cff88", "rgba(0,0,0,0.20)"); // chamber
  drawShadowRect(1600, 420, 160, 120, "#ffcf4c", "rgba(0,0,0,0.20)"); // teacher

  
  ctx.font = "16px Arial";
  ctx.fillStyle = "rgba(0,0,0,0.55)";
  ctx.fillText("FLASK", 980, 610);
  ctx.fillText("CHAMBER", 1410, 575);
  ctx.fillText("TEACHER", 1630, 485);
}


function draw() {
  const s = scenes[currentScene];
  const world = getSceneWorld();

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.save();
  ctx.translate(-camera.x, -camera.y);

  if (currentScene === "classroom") {
    drawClassroomRoom(s);
  } else {
    ctx.fillStyle = s.pattern;
    ctx.fillRect(0, 0, world.w, world.h);
  }

  ctx.fillStyle = "#2f7bff";
  ctx.beginPath();
  ctx.arc(player.x, player.y, player.r, 0, Math.PI * 2);
  ctx.fill();

  if (currentScene === "forest") {
    ctx.font = "14px monospace";
    ctx.fillStyle = "rgba(0,0,0,0.65)";
    ctx.fillRect(camera.x + 18, camera.y + 18, 320, 58);
    ctx.fillStyle = "white";
    const invText = playerInventory.length
      ? playerInventory.map(i => `${i.name}x${i.quantity}`).join("  ")
      : "(empty)";
    ctx.fillText(`INV: ${invText}`, camera.x + 26, camera.y + 50);
  }

  ctx.restore();
}



function loop() {
  update();
  draw();
  requestAnimationFrame(loop);
}


function boot() {
  currentScene = "classroom";
  player.x = scenes.classroom.spawn.x;
  player.y = scenes.classroom.spawn.y;
  camera.x = 0; camera.y = 0;

  prologueIntro();

  loop();
}

boot();
