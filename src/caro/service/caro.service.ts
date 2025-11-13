import { Injectable } from '@nestjs/common';
import type { Player, RoomState, Move } from '../types/caro.types';
import { Repository } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';
import { CaroMatch } from '../entities/caro-match.entity';

@Injectable()
export class CaroService {
  private readonly size = 15;
  private rooms = new Map<string, RoomState>(); // roomId -> state
  private queue: string[] = []; // hàng đợi socketId để ghép cặp

  constructor(
    @InjectRepository(CaroMatch) private readonly matchRepo: Repository<CaroMatch>,
  ) {}

  enqueue(socketId: string) {
    if (!this.queue.includes(socketId)) this.queue.push(socketId);
    return this.tryPair();
  }

  leaveQueue(socketId: string) {
    this.queue = this.queue.filter((id) => id !== socketId);
  }

  /** Thử ghép 2 người trong hàng đợi -> tạo roomId, state */
  tryPair(): { roomId: string; X: string; O: string } | null {
    if (this.queue.length < 2) return null;
    const X = this.queue.shift()!;
    const O = this.queue.shift()!;
    const roomId = `room_${Date.now()}_${Math.random().toString(36).slice(2,8)}`;
    const state: RoomState = {
      roomId,
      size: this.size,
      board: Array.from({ length: this.size }, () => Array(this.size).fill(null)),
      currentTurn: 'X',
      winner: null,
      players: { X, O },
      startedAt: Date.now(),
      moves: [],
    };
    this.rooms.set(roomId, state);
    return { roomId, X, O };
  }

  /** Lấy state phòng (để emit cho client) */
  getRoomState(roomId: string): RoomState | undefined {
    return this.rooms.get(roomId);
  }

  makeMove(roomId: string, move: Move): RoomState | undefined {
    const room = this.rooms.get(roomId);
    if (!room || room.winner) return room;

    const { x, y, player } = move;
    if (x < 0 || y < 0 || x >= this.size || y >= this.size) return room;

    // đúng lượt?
    if (player !== room.currentTurn) return room;
    // ô trống?
    if (room.board[x][y] !== null) return room;

    room.board[x][y] = player;
    room.moves.push({ ...move, ts: Date.now() });

    if (this.checkWin(room.board, x, y, player)) {
      room.winner = player;
      this.persistMatch(room).catch(() => {});
    } else {
      room.currentTurn = player === 'X' ? 'O' : 'X';
    }
    return room;
  }

  resetRoom(roomId: string) {
    const old = this.rooms.get(roomId);
    if (!old) return;
    const newState: RoomState = {
      ...old,
      board: Array.from({ length: this.size }, () => Array(this.size).fill(null)),
      currentTurn: 'X',
      winner: null,
      startedAt: Date.now(),
      moves: [],
    };
    this.rooms.set(roomId, newState);
  }

  /** Lưu lịch sử vào DB khi có winner */
  private async persistMatch(room: RoomState) {
    const durationMs = Date.now() - room.startedAt;
    const rec = this.matchRepo.create({
      roomId: room.roomId,
      moves: room.moves,
      winner: room.winner,
      durationMs,
      pX: room.players.X,
      pO: room.players.O,
    });
    await this.matchRepo.save(rec);
  }

  /** Xóa phòng khi cả 2 rời? (tùy chọn) */
  deleteRoom(roomId: string) {
    this.rooms.delete(roomId);
  }

  private checkWin(board: (Player|null)[][], x: number, y: number, player: Player): boolean {
    const dirs = [[1,0],[0,1],[1,1],[1,-1]];
    for (const [dx,dy] of dirs) {
      let count = 1;
      for (let s=1; s<5; s++) {
        const nx=x+dx*s, ny=y+dy*s;
        if (this.in(nx,ny) && board[nx][ny]===player) count++; else break;
      }
      for (let s=1; s<5; s++) {
        const nx=x-dx*s, ny=y-dy*s;
        if (this.in(nx,ny) && board[nx][ny]===player) count++; else break;
      }
      if (count>=5) return true;
    }
    return false;
  }
  private in(x:number,y:number){ return x>=0 && x<this.size && y>=0 && y<this.size; }
}
