import {
  WebSocketGateway, WebSocketServer, SubscribeMessage, MessageBody,
  ConnectedSocket, OnGatewayConnection, OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { CaroService } from '../service/caro.service';   // ⬅ đổi ./ -> ../
import type { Player, RoomState, Move } from '../types/caro.types';
import { CaroMatch } from '../entities/caro-match.entity';

@WebSocketGateway({ cors: true })
export class CaroGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer() server: Server;

  constructor(private readonly caroService: CaroService) {}

  handleConnection(client: Socket) {
    // có thể gửi chào mừng
  }

  handleDisconnect(client: Socket) {
    // nếu đang trong hàng đợi -> bỏ ra
    this.caroService.leaveQueue(client.id);
    // TODO: nếu muốn, kiểm tra phòng và thông báo đối thủ rời trận
  }

  /** Client yêu cầu vào hàng đợi ghép cặp */
  @SubscribeMessage('queue.join')
  async queueJoin(@ConnectedSocket() client: Socket) {
    const paired = this.caroService.enqueue(client.id);
    if (!paired) {
      client.emit('queue.waiting', { message: 'Waiting for opponent...' });
      return;
    }
    // đã ghép được -> join room cho cả 2
    const { roomId, X, O } = paired;
    const sX = this.server.sockets.sockets.get(X);
    const sO = this.server.sockets.sockets.get(O);
    if (sX) { sX.join(roomId); sX.emit('paired', { roomId, role: 'X' }); }
    if (sO) { sO.join(roomId); sO.emit('paired', { roomId, role: 'O' }); }

    const state = this.caroService.getRoomState(roomId)!;
    this.server.to(roomId).emit('state', state);
  }

  /** Client xin state hiện tại của phòng */
  @SubscribeMessage('room.state')
  roomState(@MessageBody() data: { roomId: string }) {
    const state = this.caroService.getRoomState(data.roomId);
    if (state) this.server.to(data.roomId).emit('state', state);
  }

  /** Đi một nước */
  @SubscribeMessage('move')
  handleMove(
    @MessageBody() payload: { roomId: string; move: Move },
    @ConnectedSocket() client: Socket,
  ) {
    const { roomId, move } = payload;
    const state = this.caroService.makeMove(roomId, move);
    if (state) this.server.to(roomId).emit('state', state);
  }

  /** Reset ván trong phòng */
  @SubscribeMessage('reset')
  handleReset(@MessageBody() data: { roomId: string }) {
    this.caroService.resetRoom(data.roomId);
    const state = this.caroService.getRoomState(data.roomId);
    if (state) this.server.to(data.roomId).emit('state', state);
  }
}
