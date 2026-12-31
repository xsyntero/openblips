// Wejście do aplikacji. Zwykle uruchamia OpenBlips, a z --most= tylko okno, które zasłania przerwę podczas aktualizacji (src/most.mjs).
await import(process.argv.some(a => a.startsWith('--most=')) ? './most.mjs' : './main.mjs');
