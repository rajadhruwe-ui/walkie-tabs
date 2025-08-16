import { Injectable } from '@angular/core';
import { io, Socket } from 'socket.io-client';

@Injectable({ providedIn: 'root' })
export class PttService {
  private socket!: Socket;
  // ⚠️ Set this to your server's URL (update IP below)
  private serverUrl = 'https://walkie-server-f9cs.onrender.com';
  roomId: string | null = null;

  private ensureSocket() {
    if (this.socket) return;
    this.socket = io(this.serverUrl, { transports: ['websocket'] });

    this.socket.on('connect', () => console.log('Socket connected', this.socket.id));
    this.socket.on('disconnect', () => console.log('Socket disconnected'));
  }

  join(roomId: string) {
    this.ensureSocket();
    this.socket.emit('join', roomId);
    this.roomId = roomId;
  }

  onJoined(cb: (roomId: string) => void) { this.ensureSocket(); this.socket.on('joined', cb); }
  emitPttStart() { if (this.roomId) this.socket.emit('ptt-start', { roomId: this.roomId }); }
  emitPttStop() { if (this.roomId) this.socket.emit('ptt-stop', { roomId: this.roomId }); }

  emitChunk(chunk: ArrayBuffer, mimeType: string, seq: number) {
    if (!this.roomId) return;
    this.socket.emit('ptt-chunk', { roomId: this.roomId, chunk, mimeType, seq });
  }

  onPttStart(cb: () => void) { this.ensureSocket(); this.socket.on('ptt-start', cb); }
  onPttStop(cb: () => void) { this.ensureSocket(); this.socket.on('ptt-stop', cb); }
  onChunk(cb: (data: { chunk: ArrayBuffer; mimeType: string; seq: number }) => void) {
    this.ensureSocket();
    this.socket.on('ptt-chunk', cb);
  }
}