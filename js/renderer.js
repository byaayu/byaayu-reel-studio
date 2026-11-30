// ByAayu AI Reel Studio V1 — HTML5 Canvas + MediaRecorder Video Engine

import { SceneEngine } from './scenes.js';

export class VideoRenderer {
  constructor(canvasElement) {
    this.canvas = canvasElement;
    this.ctx = canvasElement.getContext('2d');
    this.avatarImage = null;
    this.bgImage = null;
    this.avatarScale = 1.0;
    this.avatarYOffset = 0;
    this.captionFontSize = 38;
    this.brand = {
      brandName: 'ByAayu',
      tagline: 'Build. Grow. Succeed.',
      watermark: '@byaayu.store'
    };
    this.wakeLock = null;
  }

  setAvatarImage(img) {
    this.avatarImage = img;
  }

  setBackgroundImage(img) {
    this.bgImage = img;
  }

  setAvatarTransform({ scale = 1.0, yOffset = 0 }) {
    this.avatarScale = Number(scale);
    this.avatarYOffset = Number(yOffset);
  }

  setCaptionFontSize(size) {
    this.captionFontSize = Number(size) || 38;
  }

  setBrandSettings(brandObj) {
    this.brand = { ...this.brand, ...brandObj };
  }

  async _acquireWakeLock() {
    try {
      if ('wakeLock' in navigator) {
        this.wakeLock = await navigator.wakeLock.request('screen');
      }
    } catch (e) {
      // Wake lock optional on unsupported browsers
    }
  }

  _releaseWakeLock() {
    if (this.wakeLock) {
      this.wakeLock.release().catch(() => {});
      this.wakeLock = null;
    }
  }

  // Draw a single 720x1280 video frame
  drawFrame({ scene, localProgress = 0, isOutro = false, outroProgress = 0 }) {
    const ctx = this.ctx;
    const W = this.canvas.width;
    const H = this.canvas.height;

    // 1. Background Layer (Custom image or Dark Navy gradient)
    if (this.bgImage) {
      ctx.drawImage(this.bgImage, 0, 0, W, H);
      ctx.fillStyle = 'rgba(8, 8, 8, 0.52)';
      ctx.fillRect(0, 0, W, H);
    } else {
      const grad = ctx.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, '#101827');
      grad.addColorStop(1, '#080808');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);
    }

    // Warm Amber Ambient Glow behind avatar
    const glow = ctx.createRadialGradient(W / 2, H * 0.37, 40, W / 2, H * 0.37, 290);
    glow.addColorStop(0, 'rgba(245, 158, 11, 0.24)');
    glow.addColorStop(1, 'rgba(245, 158, 11, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    // 2. Animated Masked Avatar Layer
    const zoomFactor =
      scene && scene.zoomDir === 'out'
        ? 1.08 - localProgress * 0.08
        : 1.0 + localProgress * 0.08;

    const finalScale = this.avatarScale * zoomFactor;
    const centerY = H * 0.37 + this.avatarYOffset;

    ctx.save();
    ctx.translate(W / 2, centerY);
    ctx.scale(finalScale, finalScale);

    if (this.avatarImage) {
      const radius = 215;
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.closePath();
      ctx.save();
      ctx.clip();
      ctx.drawImage(this.avatarImage, -radius, -radius, radius * 2, radius * 2);
      ctx.restore();

      // Amber ring border
      ctx.lineWidth = 6;
      ctx.strokeStyle = '#F59E0B';
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(0, 0, 185, 0, Math.PI * 2);
      ctx.fillStyle = '#182234';
      ctx.fill();
      ctx.lineWidth = 6;
      ctx.strokeStyle = '#F59E0B';
      ctx.stroke();

      ctx.fillStyle = '#F59E0B';
      ctx.font = 'bold 44px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(this.brand.brandName.toUpperCase(), 0, 14);
    }
    ctx.restore();

    // 3. Top Subtle Watermark
    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.font = '600 25px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(this.brand.watermark, W / 2, 68);

    // 4. Branded Outro vs Scene Captions
    if (isOutro) {
      const alpha = Math.min(1, outroProgress * 2.5);
      ctx.fillStyle = `rgba(8, 8, 8, ${0.88 * alpha})`;
      ctx.fillRect(0, 0, W, H);

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = '#F59E0B';
      ctx.font = 'bold 68px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(this.brand.brandName, W / 2, H / 2 - 24);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = '500 32px sans-serif';
      ctx.fillText(this.brand.tagline, W / 2, H / 2 + 38);
      ctx.restore();
      return;
    }

    if (scene && scene.caption) {
      // Smooth fade transition during first 15% of each scene
      const fadeAlpha = Math.min(1, localProgress / 0.15);
      this._drawCaptionBox(scene.caption, scene.keywords || [], fadeAlpha);
    }
  }

  _drawCaptionBox(text, keywords, alpha) {
    const ctx = this.ctx;
    const W = this.canvas.width;
    const H = this.canvas.height;
    const boxX = 46;
    const boxY = H * 0.69;
    const boxW = W - 92;
    const boxH = 220;

    ctx.save();
    ctx.globalAlpha = alpha;

    // Dark translucent card
    ctx.fillStyle = 'rgba(8, 8, 8, 0.82)';
    ctx.beginPath();
    ctx.roundRect(boxX, boxY, boxW, boxH, 18);
    ctx.fill();

    ctx.lineWidth = 3;
    ctx.strokeStyle = '#F59E0B';
    ctx.stroke();

    // Word wrap with Amber Gold keyword highlighting
    const fontSize = this.captionFontSize;
    const lineHeight = Math.round(fontSize * 1.32);
    ctx.font = `bold ${fontSize}px sans-serif`;
    ctx.textAlign = 'left';

    const keywordSet = new Set(keywords.map((k) => k.toLowerCase()));
    const words = text.split(/\s+/);
    const lines = [];
    let currentLine = [];
    let currentWidth = 0;
    const maxLineWidth = boxW - 60;

    for (const word of words) {
      const wWidth = ctx.measureText(word + ' ').width;
      if (currentWidth + wWidth > maxLineWidth && currentLine.length > 0) {
        lines.push({ words: currentLine, width: currentWidth });
        currentLine = [word];
        currentWidth = wWidth;
      } else {
        currentLine.push(word);
        currentWidth += wWidth;
      }
    }
    if (currentLine.length > 0) {
      lines.push({ words: currentLine, width: currentWidth });
    }

    const totalTextHeight = lines.length * lineHeight;
    let startY = boxY + (boxH - totalTextHeight) / 2 + fontSize * 0.82;

    lines.slice(0, 4).forEach((lineObj) => {
      let cursorX = boxX + (boxW - lineObj.width) / 2;
      lineObj.words.forEach((word) => {
        const cleanWord = word.replace(/[.,!?;:"'()—-]/g, '').toLowerCase();
        ctx.fillStyle = keywordSet.has(cleanWord) ? '#F59E0B' : '#FFFFFF';
        ctx.fillText(word, cursorX, startY);
        cursorX += ctx.measureText(word + ' ').width;
      });
      startY += lineHeight;
    });

    ctx.restore();
  }

  // Export complete 720x1280 video with AudioContext master sync clock
  async renderReel({ scriptData, voiceStudio, onProgress }) {
    await this._acquireWakeLock();

    const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') {
      await audioCtx.resume();
    }

    const outroSeconds = 2.5;
    const audioSetup = await voiceStudio.prepareRenderAudio(audioCtx, outroSeconds);
    const scenes = SceneEngine.generateScenes(scriptData, audioSetup.contentDuration);

    const canvasStream = this.canvas.captureStream(24);
    const combinedStream = new MediaStream([
      ...canvasStream.getVideoTracks(),
      ...audioSetup.audioStream.getAudioTracks()
    ]);

    // Prefer MP4 if browser natively supports it, fallback to WebM
    const preferredTypes = [
      'video/mp4;codecs=avc1,mp4a.40.2',
      'video/mp4',
      'video/webm;codecs=vp9,opus',
      'video/webm;codecs=vp8,opus',
      'video/webm'
    ];
    const mimeType =
      preferredTypes.find((type) => MediaRecorder.isTypeSupported(type)) || 'video/webm';
    const fileExtension = mimeType.includes('mp4') ? 'mp4' : 'webm';

    const recorder = new MediaRecorder(combinedStream, {
      mimeType,
      videoBitsPerSecond: 2_500_000
    });

    const chunks = [];
    recorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) chunks.push(e.data);
    };

    return new Promise((resolve, reject) => {
      recorder.onerror = (err) => {
        audioSetup.stopAll();
        this._releaseWakeLock();
        audioCtx.close();
        reject(err);
      };

      recorder.onstop = () => {
        audioSetup.stopAll();
        this._releaseWakeLock();
        audioCtx.close();
        const blob = new Blob(chunks, { type: mimeType });
        resolve({
          blob,
          extension: fileExtension,
          duration: audioSetup.totalDuration
        });
      };

      recorder.start();
      const audioStartTime = audioCtx.currentTime;
      audioSetup.startAll();

      const tick = () => {
        const elapsed = audioCtx.currentTime - audioStartTime;

        if (elapsed >= audioSetup.totalDuration) {
          if (recorder.state !== 'inactive') {
            recorder.stop();
          }
          return;
        }

        if (typeof onProgress === 'function') {
          const pct = Math.min(100, Math.round((elapsed / audioSetup.totalDuration) * 100));
          onProgress(pct, elapsed, audioSetup.totalDuration);
        }

        if (elapsed >= audioSetup.contentDuration) {
          const outroProgress = (elapsed - audioSetup.contentDuration) / outroSeconds;
          this.drawFrame({ isOutro: true, outroProgress });
        } else {
          const active = SceneEngine.getActiveScene(scenes, elapsed);
          this.drawFrame({
            scene: active.scene,
            localProgress: active.localProgress,
            isOutro: false
          });
        }

        requestAnimationFrame(tick);
      };

      requestAnimationFrame(tick);
    });
  }
}
