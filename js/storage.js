// ByAayu AI Reel Studio V1 — Local IndexedDB Storage Engine

const DB_NAME = 'ByAayuReelStudioDB';
const DB_VERSION = 1;

const STORES = {
  PROJECTS: 'projects',
  ASSETS: 'assets',
  SETTINGS: 'settings'
};

function openDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = event.target.result;
      if (!db.objectStoreNames.contains(STORES.PROJECTS)) {
        db.createObjectStore(STORES.PROJECTS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORES.ASSETS)) {
        db.createObjectStore(STORES.ASSETS, { keyPath: 'key' });
      }
      if (!db.objectStoreNames.contains(STORES.SETTINGS)) {
        db.createObjectStore(STORES.SETTINGS, { keyPath: 'key' });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export const StudioStorage = {
  // Save or update a Reel project (script, audio blob, metadata)
  async saveProject(project) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORES.PROJECTS, 'readwrite');
      const store = tx.objectStore(STORES.PROJECTS);
      const record = {
        ...project,
        updatedAt: Date.now()
      };
      store.put(record);
      tx.oncomplete = () => resolve(record);
      tx.onerror = () => reject(tx.error);
    });
  },

  // Get all saved projects sorted by latest first
  async getAllProjects() {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORES.PROJECTS, 'readonly');
      const store = tx.objectStore(STORES.PROJECTS);
      const req = store.getAll();
      req.onsuccess = () => {
        const list = req.result || [];
        list.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
        resolve(list);
      };
      req.onerror = () => reject(req.error);
    });
  },

  // Delete a project by ID
  async deleteProject(id) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORES.PROJECTS, 'readwrite');
      tx.objectStore(STORES.PROJECTS).delete(id);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error);
    });
  },

  // Save default avatar or custom background image blob
  async saveAsset(key, blob, filename = '') {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORES.ASSETS, 'readwrite');
      tx.objectStore(STORES.ASSETS).put({
        key,
        blob,
        filename,
        savedAt: Date.now()
      });
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error);
    });
  },

  // Retrieve saved asset (e.g., 'default_avatar')
  async getAsset(key) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORES.ASSETS, 'readonly');
      const req = tx.objectStore(STORES.ASSETS).get(key);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  },

  // Save Brand Settings (Brand name, tagline, watermark)
  async saveSettings(settingsObj) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORES.SETTINGS, 'readwrite');
      tx.objectStore(STORES.SETTINGS).put({
        key: 'brand_config',
        ...settingsObj
      });
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error);
    });
  },

  // Get Brand Settings with ByAayu defaults
  async getSettings() {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORES.SETTINGS, 'readonly');
      const req = tx.objectStore(STORES.SETTINGS).get('brand_config');
      req.onsuccess = () => {
        resolve(
          req.result || {
            brandName: 'ByAayu',
            tagline: 'Build. Grow. Succeed.',
            watermark: '@byaayu.store'
          }
        );
      };
      req.onerror = () => reject(req.error);
    });
  }
};
