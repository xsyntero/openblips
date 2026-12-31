// Co dostają agenci przy zdjęciach, wskazaniu i powrocie. Bez Claude: podmieniamy samo uruchomienie kroku.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import assert from 'node:assert/strict';
import { Zespol } from '../src/zespol.mjs';
const zrob = () => { const kroki = [], z = new Zespol({ folder: fs.mkdtempSync(path.join(os.tmpdir(), 'silnik-')), claude: () => 'x', przegladarka: {}, wyslij: () => {} }); z.uruchom = k => { kroki.push(k); return z.koniec = Promise.resolve(); }; return [z, kroki]; };
{ const [z, k] = zrob(); z.napisz('', { zdjecia: [{ plik: 'photos/kot.webp', szer: 800, wys: 600, mini: 'data:x' }] }); assert.match(k[0].prompt, /photos\/kot\.webp \(800×600\)/); assert.deepEqual(z.wpisy[0].zdjecia, [{ plik: 'photos/kot.webp', mini: 'data:x' }]); assert(!JSON.stringify(k[0]).includes('data:x')); }
{ const [z, k] = zrob(); z.napisz('Większy', { cel: { nazwa: 'Start', opis: '<button>, text: "Start"' } }); assert.match(k[0].prompt, /pointed at a place[\s\S]*<button>/); assert.equal(z.wpisy[0].cel, 'Start'); }
{ const [z, k] = zrob(); z.zestaw = 'strona'; z.etapy = ['budowniczy', 'tester']; z.sesje = { planista: 'a', budowniczy: 'b', tester: 'c' }; z.pokaz({ obecna: 'w9' });
  z.poPowrocie({ wersja: 'w3', z: 1, przed: 'przed-1', wersje: ['w3', 'w9', 'przed-1'] }); assert.deepEqual(z.sesje, { planista: 'a' }); assert.equal(z.stan.obecna, 'w3'); assert.equal(z.stan.faza, 'wolne');
  const zapis = JSON.parse(JSON.stringify(z.zapis())), [n, kn] = zrob(); n.odtworz(zapis); n.napisz('Zmień kolor'); assert.match(kn[0].prompt, /earlier version/); n.napisz('I jeszcze'); assert(!/earlier version/.test(kn.at(-1)?.prompt.split('I jeszcze')[0] ?? '') || kn.length === 1); console.log('OK dopisek po ponownym otwarciu');
  z.poPowrocie({ wersja: 'przed-1', z: 2, przed: 'przed-2', wersje: [] }); assert.equal(z.stan.obecna, 'w9'); assert.equal(z.wpisy.at(-1).cofniete, true); z.napisz('ok'); assert.match(k[0].prompt, /earlier version/); }
console.log('OK silnik nowości');
