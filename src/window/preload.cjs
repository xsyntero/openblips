const { contextBridge, ipcRenderer } = require('electron');
const f = n => (...a) => ipcRenderer.invoke(n, ...a);
contextBridge.exposeInMainWorld('zespol', {
  ...Object.fromEntries(['start', 'claude', 'zainstalujClaude', 'zaloguj', 'ustaw', 'jezyk', 'tryb', 'zmienAgenta', 'dodajAgenta', 'usunAgenta', 'zapomnij', 'zapamietaj', 'cofnijAgenta', 'przywrocAgenta', 'modelZespolu', 'instrukcja', 'agenciProjektu', 'zmienWProjekcie', 'zapiszKopie', 'wczytajKopie', 'zapiszRozmowe', 'dodajSkill', 'usunSkill', 'trescSkilla', 'sprawdzAktualizacje', 'folderProjektow', 'strona', 'aktualizuj', 'narysowane', 'most', 'otworzAplikacje', 'utworz', 'otworz', 'napisz', 'odpowiedz', 'stop', 'wznow', 'nazwij', 'przypnij', 'otworzFolder', 'spoznione', 'ustawRutyne', 'usunRutyne', 'uruchomRutyne', 'pominRutyne', 'szukaj', 'sklad', 'usun', 'cofnij', 'archiwum', 'podglad', 'wPrzegladarce', 'folder', 'wskaz', 'nieWskazuj', 'wersja', 'zip', 'plikiProjektu', 'pokazPlik'].map(n => [n, f(n)])),
  sluchaj: cb => ipcRenderer.on('zdarzenie', (_e, typ, dane, id) => cb(typ, dane, id)),
});
