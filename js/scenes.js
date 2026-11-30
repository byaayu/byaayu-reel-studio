// ByAayu AI Reel Studio V1 — Automatic Scene Generator & Caption Engine

export class SceneEngine {
  // Estimate reading duration based on average Hindi/Hinglish speaking speed (~2.4 words/sec)
  static estimateDurationSeconds(scriptText) {
    const words = (scriptText || '')
      .trim()
      .split(/\s+/)
      .filter((w) => w.length > 0);
    if (words.length === 0) return 10;
    return Math.max(5, Math.round(words.length / 2.4));
  }

  // Split structured or raw script into timed scenes
  static generateScenes({ hook = '', body = '', cta = '' }, totalContentDuration) {
    const rawBlocks = [];

    if (hook.trim()) {
      rawBlocks.push({ type: 'HOOK', text: hook.trim(), zoomDir: 'in' });
    }

    const bodyLines = body
      .split(/\n+/)
      .map((line) => line.trim())
      .filter((line) => line.length > 0);

    bodyLines.forEach((line, idx) => {
      rawBlocks.push({
        type: idx === 0 ? 'PROBLEM' : 'EXPLANATION',
        text: line,
        zoomDir: idx % 2 === 0 ? 'in' : 'out'
      });
    });

    if (cta.trim()) {
      rawBlocks.push({ type: 'CTA', text: cta.trim(), zoomDir: 'in' });
    }

    if (rawBlocks.length === 0) {
      rawBlocks.push({
        type: 'DEFAULT',
        text: 'ByAayu AI Reel Studio — Build. Grow. Succeed.',
        zoomDir: 'in'
      });
    }

    // Weight scene duration proportionally by word count so longer lines stay visible longer
    const weights = rawBlocks.map((b) => Math.max(2, b.text.split(/\s+/).length));
    const totalWeight = weights.reduce((sum, w) => sum + w, 0);

    let cursor = 0;
    return rawBlocks.map((block, index) => {
      const share = weights[index] / totalWeight;
      const duration = share * totalContentDuration;
      const startTime = cursor;
      const endTime = cursor + duration;
      cursor = endTime;

      return {
        id: index + 1,
        type: block.type,
        caption: block.text,
        keywords: this.extractHighlightWords(block.text),
        zoomDir: block.zoomDir,
        startTime,
        endTime,
        duration
      };
    });
  }

  // Highlight important words (capitalized, numbers, or >6 chars) in Amber Gold
  static extractHighlightWords(sentence) {
    const stopWords = new Set([
      'aur', 'hai', 'hain', 'mein', 'liye', 'karo', 'karein',
      'nahi', 'se', 'ko', 'ka', 'ki', 'ke', 'toh', 'bhi', 'the', 'and', 'for'
    ]);

    return sentence
      .split(/\s+/)
      .map((w) => w.replace(/[.,!?;:"'()—-]/g, ''))
      .filter((clean) => clean.length >= 6 && !stopWords.has(clean.toLowerCase()))
      .slice(0, 3);
  }

  // Find active scene at a given timestamp
  static getActiveScene(scenes, elapsedSeconds) {
    if (!scenes || scenes.length === 0) return null;
    for (let i = 0; i < scenes.length; i++) {
      if (elapsedSeconds >= scenes[i].startTime && elapsedSeconds < scenes[i].endTime) {
        const sceneElapsed = elapsedSeconds - scenes[i].startTime;
        const localProgress = Math.min(1, Math.max(0, sceneElapsed / scenes[i].duration));
        return { scene: scenes[i], localProgress };
      }
    }
    return { scene: scenes[scenes.length - 1], localProgress: 1 };
  }
}
