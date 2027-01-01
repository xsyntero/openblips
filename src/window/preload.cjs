const { contextBridge, ipcRenderer } = require('electron');
const f = n => (...a) => ipcRenderer.invoke(n, ...a);
contextBridge.exposeInMainWorld('team', {
  ...Object.fromEntries(['start', 'claude', 'installClaude', 'signInNow', 'set', 'language', 'mode', 'changeAgent', 'addAgent', 'deleteAgent', 'forget', 'memorize', 'restoreDeletedAgent', 'resetAgent', 'teamModel', 'instructions', 'agentsOfProject', 'changeInProject', 'saveBackup', 'loadBackup', 'saveConversation', 'addSkill', 'deleteSkill', 'skillContent', 'checkForUpdates', 'projectsFolder', 'page', 'installUpdate', 'painted', 'updateWindow', 'openApp', 'create', 'open', 'sendMessage', 'answer', 'stop', 'resume', 'rename', 'pin', 'openFolder', 'lateRoutines', 'setRoutine', 'deleteRoutine', 'runRoutine', 'skipRoutine', 'search', 'lineup', 'remove', 'undo', 'archive', 'preview', 'openInBrowser', 'folder', 'pick', 'stopPicking', 'version', 'zip', 'projectFiles', 'showFile', 'speech', 'downloadSpeech', 'stopDownload', 'deleteSpeech', 'prepareSpeech', 'recognizeSpeech', 'microphoneSettings'].map(n => [n, f(n)])),
  listen: cb => ipcRenderer.on('event', (_e, type, data, id) => cb(type, data, id)),
});
