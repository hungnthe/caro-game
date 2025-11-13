const ioUrl = "http://localhost:3000";
const socket = io(ioUrl, { transports: ["websocket"] });

const canvas = document.getElementById("board");
const ctx = canvas.getContext("2d");
const size = 15;
const cell = canvas.width / size;

const btnQueue = document.getElementById("btnQueue");
const btnReset = document.getElementById("btnReset");
const statusEl = document.getElementById("status");
const logEl = document.getElementById("log");

let roomId = null;
let myRole = null;
let state = null;

function log(t){ logEl.textContent += `${t}\n`; logEl.scrollTop = logEl.scrollHeight; }

socket.on("connect", () => { statusEl.textContent = "Đã kết nối server"; });
socket.on("disconnect", () => { statusEl.textContent = "Mất kết nối"; });

btnQueue.onclick = () => { socket.emit("queue.join"); log("→ queue.join"); };
btnReset.onclick = () => {
  if (!roomId) return;
  socket.emit("reset", { roomId });
  log("→ reset");
};

socket.on("queue.waiting", (m) => log(`… ${m.message}`));

socket.on("paired", ({ roomId: rid, role }) => {
  roomId = rid; myRole = role;
  statusEl.textContent = `Đã ghép phòng ${roomId}. Bạn là ${myRole}`;
  btnReset.disabled = false;
  socket.emit("room.state", { roomId });
});

socket.on("state", (st) => {
  state = st;
  render();
  if (state.winner) {
    statusEl.textContent = `🎉 Thắng: ${state.winner}`;
  } else {
    statusEl.textContent = `Phòng ${state.roomId} | Lượt: ${state.currentTurn} | Bạn: ${myRole ?? "?"}`;
  }
});

canvas.addEventListener("click", (e) => {
  if (!state || !roomId || state.winner) return;
  if (state.currentTurn !== myRole) return;

  const rect = canvas.getBoundingClientRect();
  const x = Math.floor((e.clientY - rect.top) / cell);
  const y = Math.floor((e.clientX - rect.left) / cell);
  socket.emit("move", { roomId, move: { x, y, player: myRole } });
  log(`→ move: (${x},${y}) by ${myRole}`);
});

function drawGrid() {
  ctx.clearRect(0,0,canvas.width, canvas.height);
  ctx.beginPath();
  for (let i = 0; i <= size; i++) {
    ctx.moveTo(i*cell, 0); ctx.lineTo(i*cell, size*cell);
    ctx.moveTo(0, i*cell); ctx.lineTo(size*cell, i*cell);
  }
  ctx.stroke();
}
function drawPieces() {
  if (!state) return;
  ctx.font = `${Math.floor(cell*0.7)}px Arial`;
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  for (let x=0; x<size; x++){
    for (let y=0; y<size; y++){
      const v = state.board[x][y];
      if (!v) continue;
      const cx = y*cell + cell/2, cy = x*cell + cell/2;
      ctx.fillText(v, cx, cy);
    }
  }
}
function render(){ drawGrid(); drawPieces(); }
render();
