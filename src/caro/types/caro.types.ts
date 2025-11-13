export type Player = 'X' | 'O';

export interface Move {
  x: number;
  y: number;
  player: Player;
}

export interface GameState {
  board: (Player | null)[][];
  currentTurn: Player;
  winner: Player | null;
}

export interface RoomState extends GameState {
  size: number;
  roomId: string;
  players: { X?: string; O?: string }; // socket.id
  startedAt: number; // ms
  moves: Array<Move & { ts: number }>;
}
