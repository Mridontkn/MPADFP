const canvas = document.getElementById('myCanvas');
const ctx = canvas.getContext('2d');

canvas.width = window.innerWidth;
canvas.height = window.innerHeight;

// Create texture for forest floor
const textureCanvas = document.createElement('canvas');
textureCanvas.width = 100;
textureCanvas.height = 100;
const textureCtx = textureCanvas.getContext('2d');

// Base color
textureCtx.fillStyle = '#32CD32';
textureCtx.fillRect(0, 0, 100, 100);

// Add grass blades
textureCtx.strokeStyle = '#228B22';
textureCtx.lineWidth = 1;
for (let i = 0; i < 50; i++) {
    const x = Math.random() * 100;
    const height = 10 + Math.random() * 20;
    textureCtx.beginPath();
    textureCtx.moveTo(x, 100);
    textureCtx.lineTo(x + (Math.random() - 0.5) * 5, 100 - height);
    textureCtx.stroke();
}

// Add some darker spots
textureCtx.fillStyle = '#228B22';
for (let i = 0; i < 20; i++) {
    const x = Math.random() * 100;
    const y = Math.random() * 100;
    textureCtx.fillRect(x, y, 3, 3);
}

const forestTexture = ctx.createPattern(textureCanvas, 'repeat');

const world = {
    width: 10000,
    height: canvas.height * 3
};

const player = {
    x: 8800,
    y: 150, 
    radius: 15,
    speed: 3,
    dx: 0,
    dy: 0
};


let gameState = "dialogue";

const playerInventory = [];
const chestInventory = [
    { name: "Apple", quantity: 3 },
    { name: "Knife", quantity: 1 }
];

let showInteractPrompt = false;

const dialogueOverlay = document.getElementById("dialogueOverlay");
const dialogueTextEl = document.getElementById("dialogueText");
const speakerNameEl = document.getElementById("speakerName");
const dialogueOptionsEl = document.getElementById("dialogueOptions");

const inventoryOverlay = document.getElementById("inventoryOverlay");
const playerInvEl = document.getElementById("playerInventory");
const chestInvEl = document.getElementById("chestInventory");

const dialogue = {
  active: false,
  lines: [],
  index: 0,
  charIndex: 0,
  typing: false,
  typeSpeedMs: 18,
  timer: null,
  speaker: "Alex",
  choices: []
};

function startDialogue(lines, speaker = "Alex", choices = []) {
  gameState = "dialogue";
  dialogue.active = true;
  dialogue.lines = lines;
  dialogue.index = 0;
  dialogue.charIndex = 0;
  dialogue.typing = false;
  dialogue.speaker = speaker;
  dialogue.choices = choices;

  speakerNameEl.textContent = speaker;
  dialogueOverlay.classList.add("show");
  dialogueOptionsEl.classList.remove("show");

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

  // If currently typing, skip to end of line
  if (dialogue.typing) {
    finishLineInstant();
    return;
  }

  // If line finished, go next
  dialogue.index++;

  if (dialogue.index >= dialogue.lines.length) {
    if (dialogue.choices.length > 0) {
      showChoices();
    } else {
      endDialogue();
    }
  } else {
    showCurrentLine();
  }
}

function showChoices() {
  dialogueOptionsEl.innerHTML = '';
  dialogue.choices.forEach(choice => {
    const btn = document.createElement('button');
    btn.textContent = choice.text;
    btn.className = 'choiceBtn';
    btn.addEventListener('click', () => {
      if (choice.action) {
        choice.action();
      }
      endDialogue();
    });
    dialogueOptionsEl.appendChild(btn);
  });
  dialogueOptionsEl.classList.add('show');
}

function endDialogue() {
  gameState = "play";
  dialogue.active = false;
  dialogueOverlay.classList.remove("show");
  dialogueOptionsEl.classList.remove("show");

  if (dialogue.timer) {
    clearInterval(dialogue.timer);
    dialogue.timer = null;
  }
}




const rooms = {
    forest1: {
        pos: { x: 0, y: 0 },
        width: 9000,
        height: 300,
        player_spawn: { x: 900, y: 150 },
        walls: [
            { x: 0, y: 0, width: 120, height: 20 }, // Left part of top wall
            { x: 180, y: 0, width: 8820, height: 20 }, // Right part of top wall
            { x: 0, y: 0, width: 20, height: 300 }, // Left wall
            { x: 0, y: 280, width: 9000, height: 20 }, // Bottom wall
            { x: 8980, y: 0, width: 20, height: 300 }  // Right wall
        ],
        doors: [
            { x: 120, y: 0, width: 60, height: 30, 
                to_room: 'forest2', 
                spawn_point: { x: 150, y: 250 } }
        ]
    },
    forest2: {
        pos: { x: 600, y: 0 },
        width: 300,
        height: 300,
        player_spawn: { x: 150, y: 260 },
        walls: [
            { x: 0, y: 0, width: 300, height: 20 }, // Top wall
            { x: 0, y: 0, width: 20, height: 300 }, // Left wall
            { x: 0, y: 280, width: 120, height: 20 }, // Left part of bottom wall
            { x: 180, y: 280, width: 120, height: 20 }, // Right part of bottom wall
            { x: 280, y: 0, width: 20, height: 300 }, // Right wall
            { x: 100, y: 100, width: 100, height: 20 }, // Inner horizontal wall
            { x: 140, y: 120, width: 20, height: 80 }  // Inner vertical wall
        ],
        doors: [
            { x: 120, y: 280, width: 60, height: 30,
                to_room: 'forest1',
                spawn_point: { x: 150, y: 50 } }
        ],
        chest: { x: 150, y: 50, radius: 10 }
    }
};

rooms.forest2.seen = false;

let currentRoom = 'forest1';

const camera = {
    x: 0,
    y: 0
};

const keys = {}; 
document.addEventListener('keydown', (e) => {
    keys[e.key] = true;
});
document.addEventListener('keyup', (e) => {
    keys[e.key] = false;
});

function gameLoop() {
    const room = rooms[currentRoom];
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    ctx.fillStyle = 'black';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    ctx.save();
    ctx.translate(room.pos.x - camera.x, room.pos.y - camera.y);
    ctx.fillStyle = forestTexture;
    ctx.fillRect(0, 0, room.width, room.height);
    ctx.restore();
    
    ctx.fillStyle = 'black';
    room.walls.forEach(wall => {
        ctx.fillRect(wall.x + room.pos.x - camera.x, wall.y + room.pos.y - camera.y, wall.width, wall.height);
    });
    

    ctx.fillStyle = 'yellow';
    room.doors.forEach(door => {
        ctx.fillRect(door.x + room.pos.x - camera.x, door.y + room.pos.y - camera.y, door.width, door.height);
    });
    
    if (room.chest) {
        ctx.fillStyle = 'green';
        ctx.beginPath();
        ctx.arc(room.chest.x + room.pos.x - camera.x, room.chest.y + room.pos.y - camera.y, room.chest.radius, 0, 2 * Math.PI);
        ctx.fill();
    }
    
    ctx.fillStyle = 'blue';
    ctx.beginPath();
    ctx.arc(player.x - camera.x, player.y - camera.y, player.radius, 0, 2 * Math.PI);
    ctx.fill();

    if (showInteractPrompt) {
        ctx.fillStyle = 'white';
        ctx.font = '16px Arial';
        ctx.fillText('Press E to interact', canvas.width / 2 - 80, canvas.height - 50);
    }

    update();
    requestAnimationFrame(gameLoop);
}
gameLoop();

document.addEventListener("keydown", (e) => {
  if (gameState !== "dialogue") return;

  if (e.key === " " || e.key === "Enter") {
    e.preventDefault();
    nextDialogueStep();
  }
});


startDialogue([
  "DAY 2.",
  "The group went out to gather supplies at dawn.",
  "We split up to cover more ground.",
  "Now I'm alone in the forest—cold, hungry, and listening for footsteps.",
  "Press SPACE to move through dialogue."
], "Alex");


function update() {
    if (gameState !== "play") return;

    player.dx = 0;
    player.dy = 0;
    if (keys['d']) player.dx = player.speed;
    if (keys['a']) player.dx = -player.speed;
    if (keys['w']) player.dy = -player.speed;
    if (keys['s']) player.dy = player.speed;
    
    let newX = player.x + player.dx;
    let newY = player.y + player.dy;
    
    // Check collision with walls
    const room = rooms[currentRoom];
    let canMove = true;
    room.walls.forEach(wall => {
        const wx = wall.x + room.pos.x;
        const wy = wall.y + room.pos.y;
        if (newX + player.radius > wx && newX - player.radius < wx + wall.width &&
            newY + player.radius > wy && newY - player.radius < wy + wall.height) {
            canMove = false;
        }
    });
    
    if (canMove) {
        player.x = newX;
        player.y = newY;
    }
    
    room.doors.forEach(door => {
        const dx = door.x + room.pos.x;
        const dy = door.y + room.pos.y;
        if (player.x + player.radius > dx && player.x - player.radius < dx + door.width &&
            player.y + player.radius > dy && player.y - player.radius < dy + door.height) {
            currentRoom = door.to_room;
            const newRoom = rooms[currentRoom];
            player.x = door.spawn_point.x + newRoom.pos.x;
            player.y = door.spawn_point.y + newRoom.pos.y;

            if (currentRoom === "forest2" && !rooms.forest2.seen) {
                rooms.forest2.seen = true;
                startDialogue([
                    "The trees are thicker here.",
                    "No birds. No wind.",
                    "Just silence… and the feeling he's being watched."
                ], "Alex",);
            }
        }
    });

    // Check for chest interaction
    if (room.chest) {
        const cx = room.chest.x + room.pos.x;
        const cy = room.chest.y + room.pos.y;
        const dist = Math.sqrt((player.x - cx) ** 2 + (player.y - cy) ** 2);
        showInteractPrompt = dist < player.radius + room.chest.radius + 20; // slightly larger for prompt
        if (showInteractPrompt && keys['e']) {
            openInventory();
        }
    } else {
        showInteractPrompt = false;
    }

    camera.x = player.x - canvas.width / 2;
    camera.y = player.y - canvas.height / 2;
    
    camera.x = Math.max(0, Math.min(camera.x, world.width - canvas.width));
    camera.y = Math.max(0, Math.min(camera.y, world.height - canvas.height));
    
    // Allow movement back to forest 1 by clamping player to world bounds instead of camera view
    player.x = Math.max(0, Math.min(player.x, world.width));
    player.y = Math.max(0, Math.min(player.y, world.height));

}

function openInventory() {
    gameState = "inventory";
    inventoryOverlay.classList.add("show");
    updateInventoryDisplay();
}

function closeInventory() {
    gameState = "play";
    inventoryOverlay.classList.remove("show");
}

function updateInventoryDisplay() {
    playerInvEl.innerHTML = '<h3>Player Inventory</h3>';
    playerInventory.forEach((item, index) => {
        const div = document.createElement('div');
        div.innerHTML = `${item.name} x${item.quantity} <button onclick="transferToChest(${index})">To Chest</button>`;
        playerInvEl.appendChild(div);
    });

    chestInvEl.innerHTML = '<h3>Chest Inventory</h3>';
    chestInventory.forEach((item, index) => {
        const div = document.createElement('div');
        div.innerHTML = `${item.name} x${item.quantity} <button onclick="transferToPlayer(${index})">To Player</button>`;
        chestInvEl.appendChild(div);
    });
}

function transferToChest(index) {
    const item = playerInventory.splice(index, 1)[0];
    const existing = chestInventory.find(i => i.name === item.name);
    if (existing) {
        existing.quantity += item.quantity;
    } else {
        chestInventory.push(item);
    }
    updateInventoryDisplay();
}

function transferToPlayer(index) {
    const item = chestInventory.splice(index, 1)[0];
    const existing = playerInventory.find(i => i.name === item.name);
    if (existing) {
        existing.quantity += item.quantity;
    } else {
        playerInventory.push(item);
    }
    updateInventoryDisplay();
}

document.addEventListener("keydown", (e) => {
    if (gameState === "inventory" && e.key === "Escape") {
        closeInventory();
    }
});