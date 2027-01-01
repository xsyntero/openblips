// Wejście do aplikacji. Zwykle uruchamia OpenBlips, a z --most= tylko okno, które zasłania przerwę podczas aktualizacji (src/update-window.mjs).
await import(process.argv.some(a => a.startsWith('--most=')) ? './update-window.mjs' : './main.mjs');
