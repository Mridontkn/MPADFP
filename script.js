const canvas = document.getElementById('myCanvas');
const ctx = canvas.getContext('2d');

// Set canvas size to viewport size
canvas.width = window.innerWidth;
canvas.height = window.innerHeight;

const world = {
    width: canvas.width * 3,
    height: canvas.height * 3
};

const player = {
    x: canvas.width / 2,
    y: canvas.height / 2, 
    radius: 15,
    speed: 3,
    dx: 0,
    dy: 0
};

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
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#4CAF50'; // Light green background
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // Draw grid for texture
    ctx.strokeStyle = '#2E7D32'; // Dark green grid
    ctx.lineWidth = 1;
    const gridSize = 100;
    
    // Vertical lines
    for (let x = Math.floor(camera.x / gridSize) * gridSize; x <= camera.x + canvas.width; x += gridSize) {
        ctx.beginPath();
        ctx.moveTo(x - camera.x, 0);
        ctx.lineTo(x - camera.x, canvas.height);
        ctx.stroke();
    }
    
    // Horizontal lines
    for (let y = Math.floor(camera.y / gridSize) * gridSize; y <= camera.y + canvas.height; y += gridSize) {
        ctx.beginPath();
        ctx.moveTo(0, y - camera.y);
        ctx.lineTo(canvas.width, y - camera.y);
        ctx.stroke();
    }
    
    ctx.fillStyle = 'blue';
    ctx.beginPath();
    ctx.arc(player.x - camera.x, player.y - camera.y, player.radius, 0, 2 * Math.PI);
    ctx.fill();
    update();
    requestAnimationFrame(gameLoop);
}
gameLoop();


function update() {
    player.dx = 0;
    player.dy = 0;
    if (keys['d']) player.dx = player.speed;
    if (keys['a']) player.dx = -player.speed;
    if (keys['w']) player.dy = -player.speed;
    if (keys['s']) player.dy = player.speed;
    player.x += player.dx;
    player.y += player.dy;

    // Update camera to follow player
    camera.x = player.x - canvas.width / 2;
    camera.y = player.y - canvas.height / 2;
    
    // Clamp camera to world boundaries
    camera.x = Math.max(0, Math.min(camera.x, world.width - canvas.width));
    camera.y = Math.max(0, Math.min(camera.y, world.height - canvas.height));
    
    // Clamp player to stay within camera view
    player.x = Math.max(camera.x, Math.min(player.x, camera.x + canvas.width));
    player.y = Math.max(camera.y, Math.min(player.y, camera.y + canvas.height));
}