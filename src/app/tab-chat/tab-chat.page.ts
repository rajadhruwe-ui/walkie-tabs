// tab-chat.page.ts
import { Component, OnInit, OnDestroy } from '@angular/core';
import { io } from 'socket.io-client';


@Component({
  standalone: false, // This component is not standalone, it is part of a module
  selector: 'app-tab-chat',
  templateUrl: './tab-chat.page.html',
  styleUrls: ['./tab-chat.page.scss']
})

export class TabChatPage implements OnInit, OnDestroy {
  private socket = io('https://walkie-server-f9cs.onrender.com');
  private mediaRecorder!: MediaRecorder;
  private audioChunks: Blob[] = [];

  messages: { user?: string; text?: string; type?: string; url?: string }[] = [];
  newMessage: string = '';
  username = 'User' + Math.floor(Math.random() * 1000);

  ngOnInit() {
    // text messages
    this.socket.on('chat message', (msg: any) => {
      this.messages.push({ user: msg.user, text: msg.text, type: 'text' });
    });

    // audio messages
    this.socket.on('audioMessage', (buffer: ArrayBuffer) => {
      const blob = new Blob([buffer], { type: 'audio/webm' });
      const url = URL.createObjectURL(blob);
      this.messages.push({ type: 'audio', url });
    });
  }

  // ---- TEXT CHAT ----
  sendMessage() {
    if (this.newMessage.trim() !== '') {
      const msg = { user: this.username, text: this.newMessage };
      this.socket.emit('chat message', msg);
      this.newMessage = '';
    }
  }

  // ---- AUDIO CHAT ----
  async startRecording() {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    this.mediaRecorder = new MediaRecorder(stream);
    this.audioChunks = [];

    this.mediaRecorder.ondataavailable = (event) => {
      if (event.data.size > 0) {
        this.audioChunks.push(event.data);
      }
    };

    this.mediaRecorder.onstop = () => {
      const audioBlob = new Blob(this.audioChunks, { type: 'audio/webm' });
      this.sendAudio(audioBlob);
    };

    this.mediaRecorder.start();
  }

  stopRecording() {
    if (this.mediaRecorder) {
      this.mediaRecorder.stop();
    }
  }

  private sendAudio(blob: Blob) {
    blob.arrayBuffer().then((buffer) => {
      this.socket.emit('audioMessage', buffer);
    });
  }

  ngOnDestroy() {
    if (this.socket) {
      this.socket.disconnect();
    }
  }
}
