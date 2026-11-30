// ByAayu AI Reel Studio V1 — Voice Recorder & Web Audio Mixer

export class VoiceStudio {
  constructor() {
    this.micRecorder = null;
    this.micChunks = [];
    this.micStream = null;
    this.voiceBlob = null;
    this.bgMusicBlob = null;
    this.voiceVolume = 1.0;
    this.bgVolume = 0.2;
  }

  // Request mic permission only when recording starts
  async startRecording(onStopCallback) {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      throw new Error('Browser microphone API unsupported hai. HTTPS check karein.');
    }

    this.micStream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true
      }
    });

    this.micChunks = [];
    let mimeType = 'audio/webm;codecs=opus';
    if (!MediaRecorder.isTypeSupported(mimeType)) {
      mimeType = '';
    }

    this.micRecorder = mimeType
      ? new MediaRecorder(this.micStream, { mimeType })
      : new MediaRecorder(this.micStream);

    this.micRecorder.ondataavailable = (event) => {
      if (event.data && event.data.size > 0) {
        this.micChunks.push(event.data);
      }
    };

    this.micRecorder.onstop = () => {
      this.voiceBlob = new Blob(this.micChunks, {
        type: this.micRecorder.mimeType || 'audio/webm'
      });
      this._releaseMicStream();
      if (typeof onStopCallback === 'function') {
        onStopCallback(this.voiceBlob);
      }
    };

    this.micRecorder.start();
  }

  stopRecording() {
    if (this.micRecorder && this.micRecorder.state !== 'inactive') {
      this.micRecorder.stop();
    }
  }

  _releaseMicStream() {
    if (this.micStream) {
      this.micStream.getTracks().forEach((track) => track.stop());
      this.micStream = null;
    }
  }

  setVoiceFile(fileOrBlob) {
    this.voiceBlob = fileOrBlob;
  }

  clearVoice() {
    this.voiceBlob = null;
  }

  setBgMusicFile(fileOrBlob) {
    this.bgMusicBlob = fileOrBlob;
  }

  setVolumes(voiceVol, bgVol) {
    this.voiceVolume = Math.max(0, Math.min(1.5, Number(voiceVol)));
    this.bgVolume = Math.max(0, Math.min(1.0, Number(bgVol)));
  }

  // Builds mixed audio graph for Video Renderer (Voice + Looping BG Music)
  async prepareRenderAudio(audioCtx, outroSeconds = 2.5) {
    const destination = audioCtx.createMediaStreamDestination();
    let voiceBuffer = null;
    let bgBuffer = null;

    if (this.voiceBlob) {
      const arrayBuf = await this.voiceBlob.arrayBuffer();
      voiceBuffer = await audioCtx.decodeAudioData(arrayBuf);
    }

    if (this.bgMusicBlob) {
      try {
        const bgBuf = await this.bgMusicBlob.arrayBuffer();
        bgBuffer = await audioCtx.decodeAudioData(bgBuf);
      } catch (e) {
        console.warn('BG music decode failed, skipping BG track:', e);
      }
    }

    const contentDuration = voiceBuffer ? Math.max(voiceBuffer.duration, 3) : 10;
    const totalDuration = contentDuration + outroSeconds;

    const activeSources = [];

    if (voiceBuffer) {
      const voiceSource = audioCtx.createBufferSource();
      voiceSource.buffer = voiceBuffer;
      const voiceGain = audioCtx.createGain();
      voiceGain.gain.value = this.voiceVolume;
      voiceSource.connect(voiceGain);
      voiceGain.connect(destination);
      activeSources.push(voiceSource);
    }

    if (bgBuffer) {
      const bgSource = audioCtx.createBufferSource();
      bgSource.buffer = bgBuffer;
      bgSource.loop = true;

      const bgGain = audioCtx.createGain();
      bgGain.gain.setValueAtTime(this.bgVolume, audioCtx.currentTime);
      // Smooth fade out during final 1.2s of outro
      bgGain.gain.setValueAtTime(
        this.bgVolume,
        audioCtx.currentTime + Math.max(0, totalDuration - 1.2)
      );
      bgGain.gain.linearRampToValueAtTime(0.001, audioCtx.currentTime + totalDuration);

      bgSource.connect(bgGain);
      bgGain.connect(destination);
      activeSources.push(bgSource);
    }

    return {
      audioStream: destination.stream,
      totalDuration,
      contentDuration,
      startAll: () => {
        activeSources.forEach((src) => src.start(0));
      },
      stopAll: () => {
        activeSources.forEach((src) => {
          try {
            src.stop();
          } catch (e) {}
        });
      }
    };
  }
}
