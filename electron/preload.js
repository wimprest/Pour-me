// Preload script for Electron
// This file runs in the renderer process before web content loads

const { contextBridge } = require('electron');

contextBridge.exposeInMainWorld('electron', {
  // Add any APIs you want to expose to the renderer process
  platform: process.platform,
  version: process.versions.electron,
});
