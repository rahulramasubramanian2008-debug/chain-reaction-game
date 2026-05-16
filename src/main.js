/* Refactored chain-reaction game: clearer structure and naming */

const ROWS = 12;
const COLS = 6;
let board = [];
let currentPlayer = 'red';
let moveCount = 0;
let animating = false;
let paused = false;
let startTime = Date.now();

let audioCtx = null;
function ensureAudioContext() {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
}
function playSound(freq, type = 'sine', duration = 0.1) {
    try {
        ensureAudioContext();
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
        gain.gain.setValueAtTime(0.1, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + duration);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start();
        osc.stop(audioCtx.currentTime + duration);
    } catch (e) {
        // ignore audio errors — not critical
    }
}

// Cache DOM references for efficiency
const refs = {
    boardEl: null,
    redCountEl: null,
    blueCountEl: null,
    moveCountEl: null,
    currentPlayerEl: null,
    timerEl: null,
    winModalEl: null,
    winnerTextEl: null,
    restartBtn: null,
    pauseBtn: null,
};

function getCellId(r, c) {
    return `cell-${r}-${c}`;
}

function createBoard() {
    refs.boardEl.innerHTML = '';
    board = Array.from({ length: ROWS }, (_, r) =>
        Array.from({ length: COLS }, (_, c) => ({ count: 0, player: null, capacity: getCapacity(r, c) }))
    );

    for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
            const cell = document.createElement('div');
            cell.className = 'cell';
            cell.id = getCellId(r, c);
            cell.dataset.r = r;
            cell.dataset.c = c;
            cell.addEventListener('click', onCellClick);
            refs.boardEl.appendChild(cell);
        }
    }
}

function getCapacity(r, c) {
    const isCorner = (r === 0 || r === ROWS - 1) && (c === 0 || c === COLS - 1);
    const isEdge = r === 0 || r === ROWS - 1 || c === 0 || c === COLS - 1;
    if (isCorner) return 2;
    if (isEdge) return 3;
    return 4;
}

function renderBoard() {
    let redOrbs = 0;
    let blueOrbs = 0;

    for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
            const cellData = board[r][c];
            const cellEl = document.getElementById(getCellId(r, c));
            cellEl.innerHTML = '';
            cellEl.classList.remove('explode-flash');

            if (cellData.count > 0) {
                const container = document.createElement('div');
                container.className = 'orb-container';
                for (let i = 0; i < cellData.count; i++) {
                    const orb = document.createElement('div');
                    orb.className = `orb ${cellData.player}-orb`;
                    container.appendChild(orb);
                }
                cellEl.appendChild(container);

                if (cellData.player === 'red') redOrbs += cellData.count;
                else if (cellData.player === 'blue') blueOrbs += cellData.count;
            }
        }
    }

    refs.redCountEl.innerText = redOrbs;
    refs.blueCountEl.innerText = blueOrbs;
}

function onCellClick(e) {
    if (animating || paused) return;
    const r = Number(e.currentTarget.dataset.r);
    const c = Number(e.currentTarget.dataset.c);
    makeMove(r, c);
}

async function makeMove(r, c) {
    const cell = board[r][c];
    if (cell.player !== null && cell.player !== currentPlayer) return;

    playSound(440, 'sine', 0.1);

    cell.count += 1;
    cell.player = currentPlayer;
    moveCount += 1;
    refs.moveCountEl.innerText = moveCount;

    renderBoard();

    animating = true;
    await processChainReactions();

    if (!checkWinner()) {
        currentPlayer = currentPlayer === 'red' ? 'blue' : 'red';
        updateTurnUI();
    }
    animating = false;
}

async function processChainReactions() {
    while (true) {
        const toExplode = [];
        for (let r = 0; r < ROWS; r++) {
            for (let c = 0; c < COLS; c++) {
                if (board[r][c].count >= board[r][c].capacity) toExplode.push([r, c]);
            }
        }

        if (toExplode.length === 0) break;

        playSound(150, 'triangle', 0.25);

        for (const [r, c] of toExplode) {
            const cell = board[r][c];
            const owner = cell.player;
            const neighbors = getNeighbors(r, c);

            cell.count -= cell.capacity;
            if (cell.count <= 0) cell.player = null;

            for (const [nr, nc] of neighbors) {
                board[nr][nc].count += 1;
                board[nr][nc].player = owner;
                const neighborEl = document.getElementById(getCellId(nr, nc));
                neighborEl.classList.add('explode-flash');
            }

            const el = document.getElementById(getCellId(r, c));
            el.classList.add('explode-flash');
        }

        renderBoard();
        await new Promise(res => setTimeout(res, 200));

        document.querySelectorAll('.cell').forEach(x => x.classList.remove('explode-flash'));

        if (moveCount > 1 && checkWinner()) break;
    }
}

function getNeighbors(r, c) {
    const n = [];
    if (r > 0) n.push([r - 1, c]);
    if (r < ROWS - 1) n.push([r + 1, c]);
    if (c > 0) n.push([r, c - 1]);
    if (c < COLS - 1) n.push([r, c + 1]);
    return n;
}

function checkWinner() {
    if (moveCount < 2) return false;
    let red = 0, blue = 0;
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
        if (board[r][c].player === 'red') red += board[r][c].count;
        if (board[r][c].player === 'blue') blue += board[r][c].count;
    }

    if (red > 0 && blue === 0) return showWin('RED');
    if (blue > 0 && red === 0) return showWin('BLUE');
    return false;
}

function showWin(winner) {
    paused = true;
    refs.winnerTextEl.innerText = `${winner} WINS!`;
    refs.winnerTextEl.style.color = winner === 'RED' ? 'var(--red-neon)' : 'var(--blue-neon)';
    refs.winModalEl.classList.remove('hidden');
    playSound(600, 'square', 0.45);
    return true;
}

function updateTurnUI() {
    refs.currentPlayerEl.innerText = currentPlayer.toUpperCase();
    refs.currentPlayerEl.style.color = currentPlayer === 'red' ? 'var(--red-neon)' : 'var(--blue-neon)';
}

function startTimer() {
    setInterval(() => {
        if (paused) return;
        const elapsed = Math.floor((Date.now() - startTime) / 1000);
        const m = Math.floor(elapsed / 60).toString().padStart(2, '0');
        const s = (elapsed % 60).toString().padStart(2, '0');
        refs.timerEl.innerText = `${m}:${s}`;
    }, 1000);
}

function wireUpButtons() {
    refs.restartBtn.addEventListener('click', () => location.reload());
    refs.pauseBtn.addEventListener('click', () => {
        paused = !paused;
        refs.pauseBtn.innerText = paused ? 'Resume' : 'Pause';
    });
}

function init() {
    refs.boardEl = document.getElementById('game-board');
    refs.redCountEl = document.getElementById('red-count');
    refs.blueCountEl = document.getElementById('blue-count');
    refs.moveCountEl = document.getElementById('move-count');
    refs.currentPlayerEl = document.getElementById('current-player-name');
    refs.timerEl = document.getElementById('timer-display');
    refs.winModalEl = document.getElementById('win-modal');
    refs.winnerTextEl = document.getElementById('winner-text');
    refs.restartBtn = document.getElementById('restart-btn');
    refs.pauseBtn = document.getElementById('pause-btn');

    createBoard();
    updateTurnUI();
    wireUpButtons();
    startTimer();
}

document.addEventListener('DOMContentLoaded', init);
