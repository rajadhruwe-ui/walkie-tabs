import { Component, NgZone, OnDestroy } from '@angular/core';
import { PttService } from '../services/ptt.service';

@Component({
  selector: 'app-tab1',
  templateUrl: './tab1.page.html',
  styleUrls: ['./tab1.page.scss'],
  standalone: false // This component is not standalone, it is part of a module
})
export class Tab1Page implements OnDestroy {
  roomId = 'lobby';
  joined = false;

  // Recording
  private mediaRecorder?: MediaRecorder;
  private stream?: MediaStream;
  private seq = 0;
  isTransmitting = false;

  // Playback
  isReceiving = false;
  private playQueue: Blob[] = [];
  private playing = false;

  constructor(private ptt: PttService, private zone: NgZone) {
    this.setupIncoming();
  }

  ngOnDestroy() {
    this.stopRec();
  }

  joinRoom() {
    this.ptt.join(this.roomId);
    this.ptt.onJoined(() => this.zone.run(() => (this.joined = true)));
  }

  private setupIncoming() {
    this.ptt.onPttStart(() => this.zone.run(() => (this.isReceiving = true)));
    this.ptt.onPttStop(() => this.zone.run(() => (this.isReceiving = false)));

    this.ptt.onChunk(async (data) => {
      // Rebuild blob then enqueue for playback
      const blob = new Blob([data.chunk], { type: data.mimeType || 'audio/webm;codecs=opus' });
      this.playQueue.push(blob);
      if (!this.playing) {
        this.playing = true;
        this.drainQueue();
      }
    });
  }

  private async drainQueue() {
    while (this.playQueue.length) {
      const b = this.playQueue.shift()!;
      const url = URL.createObjectURL(b);
      await this.playAudio(url);
      URL.revokeObjectURL(url);
    }
    this.playing = false;
  }

  private playAudio(url: string): Promise<void> {
    return new Promise((resolve) => {
      const audio = new Audio(url);
      audio.onended = () => resolve();
      audio.onerror = () => resolve();
      audio.play();
    });
  }

  async startRec() {
    if (this.isTransmitting) return;

    this.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });

    const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus') ? 'audio/webm;codecs=opus' : 'audio/webm';

    this.mediaRecorder = new MediaRecorder(this.stream, { mimeType, audioBitsPerSecond: 32000 });
    this.seq = 0;
    this.ptt.emitPttStart();
    this.isTransmitting = true;

    this.mediaRecorder.ondataavailable = async (e) => {
      if (e.data && e.data.size > 0) {
        const buf = await e.data.arrayBuffer();
        this.ptt.emitChunk(buf, mimeType, this.seq++);
      }
    };

    // Emit small chunks for lower latency
    this.mediaRecorder.start(250);
  }

  stopRec() {
    if (!this.isTransmitting) return;
    this.isTransmitting = false;

    this.mediaRecorder?.stop();
    this.stream?.getTracks().forEach(t => t.stop());
    this.mediaRecorder = undefined;
    this.stream = undefined;

    this.ptt.emitPttStop();
  }
}

