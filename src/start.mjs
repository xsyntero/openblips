// The way into the app. Usually starts OpenBlips, and with --update-dir= only the window that covers the gap during an update (src/update-window.mjs).
await import(process.argv.some(a => a.startsWith('--update-dir=')) ? './update-window.mjs' : './main.mjs');
