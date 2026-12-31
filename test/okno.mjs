// Samo okno, bez Claude: przewijanie, limit, błąd, brak logowania.
export default async ({ w, js, zrzut, spij, klik }) => {
  const s = (t, d) => w.webContents.send('zdarzenie', t, d, null), dol = () => js(`(() => { const l = document.getElementById('lista'); return Math.round(l.scrollHeight - l.scrollTop - l.clientHeight); })()`);
  const stan = (o = {}) => s('stan', { faza: 'praca', nazwa: 'Test', sklad: ['planista', 'budowniczy', 'tester'], agenci: { planista: { stan: 'pracuje', teraz: 'Pisze' }, budowniczy: { stan: 'czeka', teraz: 'x' }, tester: { stan: 'czeka', teraz: 'x' } }, ma: 'planista', zrobione: [], ...o });
  let n = 0; const wpis = d => s('wpis', { id: `t${++n}`, czas: Date.now(), ...d });
  stan(); s('mysli', 'planista');
  for (let i = 0; i < 12; i++) { wpis({ t: 'wiad', kto: 'planista', tekst: `Wiadomość ${i} `.repeat(12) }); await spij(120); }
  await spij(1500); console.log('od dołu po serii:', await dol());
  wpis({ t: 'kroki', kto: 'planista', lista: ['a'], teraz: '', trwa: false }); wpis({ t: 'wiad', kto: 'planista', tekst: 'Ostatnia wiadomość' }); s('mysli', null); stan({ faza: 'wolne' });
  await spij(1500); console.log('od dołu po końcu:', await dol());
  wpis({ t: 'limit', kiedy: Date.now() / 1000 + 7200 }); stan({ faza: 'limit' }); await spij(1200); console.log('od dołu, limit:', await dol()); await zrzut('limit');
  wpis({ t: 'blad', tekst: 'Brak połączenia z internetem.' }); stan({ faza: 'blad' }); await spij(1200); console.log('od dołu, błąd:', await dol());
  await js(`document.getElementById('lista').scrollTop = 0; document.getElementById('lista').dispatchEvent(new WheelEvent('wheel', { bubbles: true }))`); await spij(200);
  wpis({ t: 'wiad', kto: 'planista', tekst: 'Nowa, gdy ktoś czyta wyżej' }); await spij(800); console.log('czytam wyżej, scrollTop:', await js(`document.getElementById('lista').scrollTop`), 'przycisk:', await js(`!!document.getElementById('najnowsze')`));
  await klik('#najnowsze'); await spij(1200); console.log('po „Najnowsze”:', await dol());
};
