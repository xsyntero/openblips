const { contextBridge, ipcRenderer } = require('electron');
const f = n => (...a) => ipcRenderer.invoke(n, ...a);
contextBridge.exposeInMainWorld('zespol', {
  start: f('start'), utworz: f('utworz'), otworz: f('otworz'), napisz: f('napisz'), odpowiedz: f('odpowiedz'), stop: f('stop'), wznow: f('wznow'), nazwij: f('nazwij'), usun: f('usun'), cofnij: f('cofnij'), archiwum: f('archiwum'), podglad: f('podglad'), wPrzegladarce: f('wPrzegladarce'), folder: f('folder'), zaloguj: f('zaloguj'), pobierzClaude: f('pobierzClaude'), aktualizuj: f('aktualizuj'), jezyk: f('jezyk'), wskaz: f('wskaz'), nieWskazuj: f('nieWskazuj'), wersja: f('wersja'), zip: f('zip'), powiadomienia: f('powiadomienia'),
  sluchaj: cb => ipcRenderer.on('zdarzenie', (_e, typ, dane, id) => cb(typ, dane, id)),
});
