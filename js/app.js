// ByAayu AI Reel Studio V1 — Main Application Controller

import { StudioStorage } from './storage.js';
import { VoiceStudio } from './voice.js';
import { SceneEngine } from './scenes.js';
import { VideoRenderer } from './renderer.js';

const voiceStudio = new VoiceStudio();
let renderer = null;
let currentProjectId = `proj_${Date.now()}`;

document.addEventListener('DOMContentLoaded', async () => {
  const canvas = document.getElementById('reelCanvas');
  renderer = new VideoRenderer(canvas);

  setupNavigation();
  await loadSavedAssetsAndSettings();
  await refreshDashboard();
  setupScriptStudio();
  setupVoiceStudio();
  setupAvatarStudio();
  setupVideoMaker();
  setupBrandSettings();

  // Draw initial live preview
  updateLivePreview();
});

// 1. Mobile Tab Navigation
function setupNavigation() {
  const tabs = document.querySelectorAll('.nav-tab');
  const sections = document.querySelectorAll('.module-section');

  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const target = tab.dataset.target;
      tabs.forEach((t) => t.classList.remove('active'));
      sections.forEach((s) => s.classList.remove('active'));

      tab.classList.add('active');
      const activeSection = document.getElementById(target);
      if (activeSection) activeSection.classList.add('active');

      if (target === 'mod-maker') updateLivePreview();
      if (target === 'mod-dashboard') refreshDashboard();
    });
  });
}

// 2. Load Default Avatar & Brand Settings from IndexedDB
async function loadSavedAssetsAndSettings() {
  const settings = await StudioStorage.getSettings();
  renderer.setBrandSettings(settings);

  document.getElementById('brandNameInput').value = settings.brandName || 'ByAayu';
  document.getElementById('taglineInput').value = settings.tagline || 'Build. Grow. Succeed.';
  document.getElementById('watermarkInput').value = settings.watermark || '@byaayu.store';

  const savedAvatar = await StudioStorage.getAsset('default_avatar');
  if (savedAvatar && savedAvatar.blob) {
    const img = await blobToImage(savedAvatar.blob);
    renderer.setAvatarImage(img);
    document.getElementById('avatarStatus').textContent =
      `Saved Default Avatar loaded (${savedAvatar.filename || 'ByAayu Avatar'})`;
  }
}

// 3. Dashboard & Saved Projects List
async function refreshDashboard() {
  const projects = await StudioStorage.getAllProjects();
  document.getElementById('totalProjectsCount').textContent = projects.length;

  const listContainer = document.getElementById('savedProjectsList');
  listContainer.innerHTML = '';

  if (projects.length === 0) {
    listContainer.innerHTML =
      '<p class="status-badge">Abhi koi saved project nahi hai. Naya Reel banayein!</p>';
    return;
  }

  projects.forEach((proj) => {
    const item = document.createElement('div');
    item.className = 'card';
    item.style.marginBottom = '10px';
    item.style.padding = '12px';

    const title = proj.hook || proj.body?.slice(0, 45) || 'Untitled Reel';
    const dateStr = new Date(proj.updatedAt).toLocaleDateString('en-IN');

    item.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
        <div>
          <strong style="color:#F59E0B; font-size:0.92rem;">${escapeHtml(title)}</strong>
          <div style="font-size:0.78rem; color:#9CA3AF;">Saved: ${dateStr}</div>
        </div>
        <div style="display:flex; gap:6px;">
          <button class="btn btn-secondary" style="padding:8px 12px; min-height:36px;" data-load="${proj.id}">Load</button>
          <button class="btn btn-danger" style="padding:8px 12px; min-height:36px;" data-del="${proj.id}">Del</button>
        </div>
      </div>
    `;

    item.querySelector('[data-load]').addEventListener('click', () => loadProjectIntoEditor(proj));
    item.querySelector('[data-del]').addEventListener('click', async () => {
      await StudioStorage.deleteProject(proj.id);
      await refreshDashboard();
    });

    listContainer.appendChild(item);
  });
}

function loadProjectIntoEditor(proj) {
  currentProjectId = proj.id;
  document.getElementById('hookInput').value = proj.hook || '';
  document.getElementById('bodyInput').value = proj.body || '';
  document.getElementById('ctaInput').value = proj.cta || '';

  if (proj.voiceBlob) {
    voiceStudio.setVoiceFile(proj.voiceBlob);
    const preview = document.getElementById('voicePreview');
    preview.src = URL.createObjectURL(proj.voiceBlob);
    preview.style.display = 'block';
    document.getElementById('voiceStatus').textContent = 'Project voiceover loaded!';
  }

  updateScriptMetrics();
  document.querySelector('[data-target="mod-script"]').click();
}

// 4. Script Studio Setup
function setupScriptStudio() {
  const inputs = ['hookInput', 'bodyInput', 'ctaInput'];
  inputs.forEach((id) => {
    document.getElementById(id).addEventListener('input', updateScriptMetrics);
  });

  document.getElementById('newProjectBtn').addEventListener('click', () => {
    currentProjectId = `proj_${Date.now()}`;
    document.getElementById('hookInput').value = '';
    document.getElementById('bodyInput').value = '';
    document.getElementById('ctaInput').value = '';
    voiceStudio.clearVoice();
    document.getElementById('voicePreview').style.display = 'none';
    document.getElementById('voiceStatus').textContent = 'New project ready — voice record karein.';
    updateScriptMetrics();
    document.querySelector('[data-target="mod-script"]').click();
  });

  document.getElementById('saveProjectBtn').addEventListener('click', async () => {
    const scriptData = getScriptData();
    await StudioStorage.saveProject({
      id: currentProjectId,
      ...scriptData,
      voiceBlob: voiceStudio.voiceBlob || null
    });
    document.getElementById('scriptSaveStatus').textContent = '✅ Project saved locally on device!';
    await refreshDashboard();
  });

  updateScriptMetrics();
}

function getScriptData() {
  return {
    hook: document.getElementById('hookInput').value,
    body: document.getElementById('bodyInput').value,
    cta: document.getElementById('ctaInput').value
  };
}

function updateScriptMetrics() {
  const { hook, body, cta } = getScriptData();
  const fullText = `${hook} ${body} ${cta}`.trim();
  const charCount = fullText.length;
  const estSec = SceneEngine.estimateDurationSeconds(fullText);
  const scenes = SceneEngine.generateScenes({ hook, body, cta }, estSec);

  document.getElementById('scriptStats').textContent =
    `Characters: ${charCount} | Est. Duration: ~${estSec}s | Auto Scenes: ${scenes.length}`;
}

// 5. Voice Studio Setup
function setupVoiceStudio() {
  const recBtn = document.getElementById('startRecBtn');
  const stopBtn = document.getElementById('stopRecBtn');
  const voiceUpload = document.getElementById('voiceUploadInput');
  const bgUpload = document.getElementById('bgMusicInput');
  const voicePreview = document.getElementById('voicePreview');
  const voiceStatus = document.getElementById('voiceStatus');
  const voiceVol = document.getElementById('voiceVolSlider');
  const bgVol = document.getElementById('bgVolSlider');

  recBtn.addEventListener('click', async () => {
    try {
      await voiceStudio.startRecording((blob) => {
        voicePreview.src = URL.createObjectURL(blob);
        voicePreview.style.display = 'block';
        voiceStatus.textContent = '✅ Voice recorded & ready for Reel!';
      });
      recBtn.disabled = true;
      stopBtn.disabled = false;
      voiceStatus.textContent = '🔴 Recording... Apni script bolein';
    } catch (err) {
      voiceStatus.textContent = `Mic Error: ${err.message}`;
    }
  });

  stopBtn.addEventListener('click', () => {
    voiceStudio.stopRecording();
    recBtn.disabled = false;
    stopBtn.disabled = true;
  });

  voiceUpload.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    voiceStudio.setVoiceFile(file);
    voicePreview.src = URL.createObjectURL(file);
    voicePreview.style.display = 'block';
    voiceStatus.textContent = `✅ Audio loaded: ${file.name}`;
  });

  bgUpload.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    voiceStudio.setBgMusicFile(file);
    document.getElementById('bgMusicStatus').textContent = `🎵 BG Music active: ${file.name}`;
  });

  const syncVolumes = () => {
    voiceStudio.setVolumes(voiceVol.value, bgVol.value);
  };
  voiceVol.addEventListener('input', syncVolumes);
  bgVol.addEventListener('input', syncVolumes);
}

// 6. Avatar Studio Setup
function setupAvatarStudio() {
  const avatarUpload = document.getElementById('avatarUploadInput');
  const bgImgUpload = document.getElementById('bgImageUploadInput');
  const scaleSlider = document.getElementById('avatarScaleSlider');
  const ySlider = document.getElementById('avatarYSlider');

  avatarUpload.addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const img = await blobToImage(file);
    renderer.setAvatarImage(img);
    await StudioStorage.saveAsset('default_avatar', file, file.name);
    document.getElementById('avatarStatus').textContent =
      `✅ Saved as Default Avatar: ${file.name}`;
    updateLivePreview();
  });

  bgImgUpload.addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const img = await blobToImage(file);
    renderer.setBackgroundImage(img);
    updateLivePreview();
  });

  const updateTransform = () => {
    renderer.setAvatarTransform({
      scale: scaleSlider.value,
      yOffset: ySlider.value
    });
    updateLivePreview();
  };

  scaleSlider.addEventListener('input', updateTransform);
  ySlider.addEventListener('input', updateTransform);
}

// 7. Video Maker & Export Setup
function setupVideoMaker() {
  const fontSlider = document.getElementById('captionSizeSlider');
  const renderBtn = document.getElementById('exportReelBtn');
  const statusEl = document.getElementById('renderStatus');
  const progressWrap = document.getElementById('renderProgressWrap');
  const progressFill = document.getElementById('renderProgressFill');
  const videoEl = document.getElementById('finalVideoPreview');
  const downloadBtn = document.getElementById('downloadReelBtn');

  fontSlider.addEventListener('input', () => {
    renderer.setCaptionFontSize(fontSlider.value);
    updateLivePreview();
  });

  renderBtn.addEventListener('click', async () => {
    renderBtn.disabled = true;
    videoEl.style.display = 'none';
    downloadBtn.style.display = 'none';
    progressWrap.style.display = 'block';
    progressFill.style.width = '0%';

    const scriptData = getScriptData();

    try {
      // Auto-save project before rendering
      await StudioStorage.saveProject({
        id: currentProjectId,
        ...scriptData,
        voiceBlob: voiceStudio.voiceBlob || null
      });

      const result = await renderer.renderReel({
        scriptData,
        voiceStudio,
        onProgress: (pct, elapsed, total) => {
          progressFill.style.width = `${pct}%`;
          statusEl.textContent = `⏳ Rendering Reel... ${pct}% (${elapsed.toFixed(1)}s / ${total.toFixed(1)}s)`;
        }
      });

      const url = URL.createObjectURL(result.blob);
      videoEl.src = url;
      videoEl.style.display = 'block';

      downloadBtn.href = url;
      downloadBtn.download = `ByAayu-Reel-${Date.now()}.${result.extension}`;
      downloadBtn.style.display = 'block';

      statusEl.textContent = `✅ Export Complete (${result.extension.toUpperCase()}, ${result.duration.toFixed(1)}s)!`;
      await refreshDashboard();
    } catch (err) {
      statusEl.textContent = `❌ Render Error: ${err.message || 'Browser codec issue'}`;
    } finally {
      renderBtn.disabled = false;
    }
  });
}

// 8. Brand Settings Setup
function setupBrandSettings() {
  document.getElementById('saveBrandBtn').addEventListener('click', async () => {
    const brandObj = {
      brandName: document.getElementById('brandNameInput').value.trim() || 'ByAayu',
      tagline: document.getElementById('taglineInput').value.trim() || 'Build. Grow. Succeed.',
      watermark: document.getElementById('watermarkInput').value.trim() || '@byaayu.store'
    };
    await StudioStorage.saveSettings(brandObj);
    renderer.setBrandSettings(brandObj);
    document.getElementById('brandSaveStatus').textContent = '✅ Brand identity updated!';
    updateLivePreview();
  });
}

function updateLivePreview() {
  if (!renderer) return;
  const scriptData = getScriptData();
  const scenes = SceneEngine.generateScenes(scriptData, 10);
  renderer.drawFrame({
    scene: scenes[0],
    localProgress: 0.2,
    isOutro: false
  });
}

function blobToImage(blob) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = URL.createObjectURL(blob);
  });
}

function escapeHtml(str) {
  return str.replace(/[&<>"']/g, (m) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[m]));
      }
