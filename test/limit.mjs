// Limit subskrypcji i wylogowanie: node test/limit.mjs [prawdziwy claude.exe]. Limit jest udawany, wylogowanie prawdziwe: uruchom z USERPROFILE ustawionym na pusty folder.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import assert from 'node:assert/strict';
import { Zespol } from '../src/zespol.mjs';
const TU = import.meta.dirname, tryb = path.join(TU, '..', '_tmp-tryb.txt'), folder = fs.mkdtempSync(path.join(os.tmpdir(), 'zespol-limit-')); let ktory = path.join(TU, 'udawany-claude.mjs');
const nowy = () => new Zespol({ folder, claude: () => ktory, przegladarka: { narzedzia: () => [], zamknij() {} }, wyslij() {} }), typy = z => z.wpisy.map(w => w.t).join(), ustaw = t => fs.writeFileSync(tryb, t);
ustaw('limit'); let z = nowy(); await z.napisz('strona');
assert.equal(z.stan.faza, 'limit'); assert.equal(typy(z), 'ja,limit'); assert.equal(z.wpisy[1].kiedy, 1893456000); console.log('OK limit: własny wpis z godziną, bez surowego tekstu');
const zapis = structuredClone(z.zapis()), y = nowy().odtworz(zapis); assert.equal(y.stan.faza, 'limit'); ustaw('dobrze'); await y.wznow(); assert.equal(y.stan.faza, 'wolne'); assert.equal(typy(y), 'ja,limit,wiad'); console.log('OK wznowienie po limicie i ponownym otwarciu aplikacji');
ustaw('limit-bez-daty'); z = nowy(); await z.napisz('strona'); assert.equal(z.stan.faza, 'limit'); assert.equal(z.wpisy[1].kiedy, 0); console.log('OK limit bez godziny');
ustaw('ostrzezenie'); z = nowy(); await z.napisz('strona'); assert.equal(z.stan.faza, 'wolne'); assert.equal(typy(z), 'ja,wiad'); console.log('OK ostrzeżenie o limicie nie przerywa pracy');
ustaw('przeciazenie'); z = nowy(); await z.napisz('strona'); assert.equal(z.stan.faza, 'blad'); assert.equal(typy(z), 'ja,blad'); console.log('OK przeciążenie:', z.wpisy[1].tekst);
ustaw('klucz'); z = nowy(); await z.napisz('strona'); await z.napisz('jeszcze'); assert.equal(typy(z), 'ja,info,wiad,ja,wiad'); console.log('OK ostrzeżenie o kluczu API, tylko raz');
if (process.argv[2]) { ktory = process.argv[2]; const log = []; assert.ok(!fs.existsSync(path.join(os.homedir(), '.claude')), 'Ustaw USERPROFILE na pusty folder'); z = nowy(); z.log = (...t) => log.push(t.join(' ')); await z.napisz('strona'); console.log('wylogowany:', z.stan.faza, typy(z), JSON.stringify(z.wpisy.at(-1)), '\n', log.join('\n ')); assert.equal(z.wpisy.at(-1).logowanie, true); console.log('OK wylogowanie'); }
