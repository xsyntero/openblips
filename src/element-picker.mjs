// Wskazywanie w podglądzie: skrypt wstrzykiwany do ramki projektu. Podświetla element pod kursorem i opisuje ten, który użytkownik kliknie.
/** Działa w stronie projektu, więc nie może korzystać z niczego spoza siebie. */
function wskazywanie() {
  window.__blipsKoniec?.();
  return new Promise(ok => {
    const ramka = document.createElement('div'), styl = document.createElement('style'), czysty = (t, n) => String(t ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
    ramka.style.cssText = 'position:fixed;z-index:2147483647;pointer-events:none;box-sizing:border-box;border:3px solid #ff7a4f;border-radius:8px;background:rgb(255 122 79/.16);box-shadow:0 0 0 2px #fff;display:none';
    styl.textContent = '*{cursor:crosshair!important}'; document.documentElement.append(ramka, styl);
    const pod = e => { const x = document.elementFromPoint(e.clientX, e.clientY); return x && x !== document.documentElement ? x.closest('svg') ?? x : null; };
    const obrysuj = x => { if (!x) return void (ramka.style.display = 'none'); const b = x.getBoundingClientRect(); Object.assign(ramka.style, { display: 'block', left: `${b.left - 4}px`, top: `${b.top - 4}px`, width: `${b.width + 8}px`, height: `${b.height + 8}px` }); }, ruch = e => obrysuj(pod(e));
    const stoj = e => { e.preventDefault(); e.stopImmediatePropagation(); };
    const sciezka = x => { const c = []; for (let e = x; e && e !== document.body && c.length < 5; e = e.parentElement) { if (e.id) { c.unshift(`#${e.id}`); break; } const r = [...(e.parentElement?.children ?? [])].filter(y => y.tagName === e.tagName); c.unshift(e.tagName.toLowerCase() + (r.length > 1 ? `:nth-of-type(${r.indexOf(e) + 1})` : '')); } return c.join(' > ') || 'body'; };
    const wybor = e => {
      stoj(e); const x = pod(e); if (!x) return; const b = x.getBoundingClientRect(), tag = x.tagName.toLowerCase(), tekst = czysty(x.innerText ?? x.textContent, 120), nazwa = czysty(x.getAttribute('aria-label') || x.getAttribute('alt') || x.getAttribute('placeholder') || tekst, 40);
      const naglowek = czysty([...document.querySelectorAll('h1,h2,h3')].filter(h => h !== x && (h.compareDocumentPosition(x) & 4)).at(-1)?.innerText, 60);
      koniec(x, { nazwa, opis: [`<${tag}${x.getAttribute('class') ? ` class="${czysty(x.getAttribute('class'), 80)}"` : ''}>`, `CSS path: ${sciezka(x)}`, tekst && `text: "${tekst}"`, naglowek && `under the heading "${naglowek}"`, ['canvas', 'svg'].includes(tag) && `clicked ${Math.round((e.clientX - b.left) / b.width * 100)}% from its left edge and ${Math.round((e.clientY - b.top) / b.height * 100)}% from its top edge`, `page width ${innerWidth} px`].filter(Boolean).join(', ') });
    };
    const klawisz = e => { if (e.key === 'Escape') { stoj(e); koniec(); } }, zdarzenia = [['pointermove', ruch], ['click', wybor], ['pointerdown', stoj], ['pointerup', stoj], ['mousedown', stoj], ['mouseup', stoj], ['touchstart', stoj], ['keydown', klawisz]];
    // Obrys wybranego miejsca zostaje, dopóki użytkownik pisze, co w nim zmienić.
    function koniec(x, wynik = null) {
      for (const [n, f] of zdarzenia) removeEventListener(n, f, true); styl.remove(); const rusz = () => obrysuj(x), sprzatnij = () => { ramka.remove(); removeEventListener('scroll', rusz, true); removeEventListener('resize', rusz); delete window.__blipsKoniec; };
      if (x) { rusz(); addEventListener('scroll', rusz, true); addEventListener('resize', rusz); window.__blipsKoniec = sprzatnij; } else sprzatnij();
      ok(wynik);
    }
    window.__blipsKoniec = () => koniec(); for (const [n, f] of zdarzenia) addEventListener(n, f, { capture: true, passive: false });
  });
}
const ramka = (okno, adres) => okno.webContents.mainFrame.framesInSubtree.find(f => f.url.startsWith(adres));
/** Czeka, aż użytkownik kliknie element. Zwraca { nazwa, opis } albo null, gdy się rozmyślił. */
export async function wskaz(okno, adres) {
  const r = await ramka(okno, adres)?.executeJavaScript(`(${wskazywanie})()`, true).catch(() => null);
  // Strona projektu może zwrócić cokolwiek, więc bierzemy tylko krótkie teksty.
  return typeof r?.opis === 'string' ? { nazwa: String(r.nazwa ?? '').slice(0, 40), opis: r.opis.slice(0, 500) } : null;
}
export const przerwijWskazywanie = (okno, adres) => ramka(okno, adres)?.executeJavaScript('window.__blipsKoniec?.()').catch(() => {});
