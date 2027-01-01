// What the window and the main process say to each other.
/** The functions of the main process that the window may call. The preload script passes on only these. */
export const CHANNELS = [
  'start', 'claude', 'installClaude', 'signInNow', 'set', 'language', 'mode', 'changeAgent', 'addAgent', 'deleteAgent', 'forget', 'memorize', 'restoreDeletedAgent', 'resetAgent', 'teamModel', 'instructions',
  'agentsOfProject', 'changeInProject', 'saveBackup', 'loadBackup', 'saveConversation', 'addSkill', 'findWebSkills', 'addWebSkill', 'seeWebSkill', 'deleteSkill', 'skillContent', 'checkForUpdates', 'projectsFolder',
  'page', 'installUpdate', 'painted', 'updateWindow', 'openApp', 'create', 'open', 'sendMessage', 'answer', 'stop', 'resume', 'rename', 'pin', 'openFolder', 'lateRoutines', 'setRoutine', 'deleteRoutine', 'runRoutine',
  'skipRoutine', 'search', 'lineup', 'remove', 'undo', 'archive', 'preview', 'openInBrowser', 'folder', 'pick', 'stopPicking', 'version', 'zip', 'projectFiles', 'showFile', 'speech', 'downloadSpeech', 'stopDownload',
  'deleteSpeech', 'prepareSpeech', 'recognizeSpeech', 'microphoneSettings',
] as const;
