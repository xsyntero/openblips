// Kopia ustawień w jednym pliku (agenci, skille i wybory) oraz rozmowa zapisana jako zwykły tekst. Kopia nie zawiera projektów ani rozmów.
/** `pola`: które ustawienia wolno wynieść z tego komputera. */
export const zbierz = (u, skille, pola, wersja) => ({ openblips: 1, wersja, kiedy: new Date().toISOString(), ustawienia: Object.fromEntries(pola.filter(k => u[k] !== undefined).map(k => [k, u[k]])), zespol: { agenci: u.agenci ?? {}, tryb: u.tryb, modelZespolu: u.modelZespolu ?? null, pamiec: u.pamiec ?? {} }, skille: skille.spakuj() });

/** Wczytuje kopię. Gotowi agenci wyglądają potem jak w pliku, a własni z tego komputera zostają. Zwraca ustawienia do sprawdzenia przez aplikację. */
export function przyjmij(d, agenci, skille) {
  const obiekt = x => x && typeof x === 'object' && !Array.isArray(x); if (!obiekt(d) || d.openblips !== 1 || !obiekt(d.ustawienia)) return { ok: false };
  if (Array.isArray(d.skille)) skille.rozpakuj(d.skille);
  if (obiekt(d.zespol)) agenci.wczytaj({ agenci: obiekt(d.zespol.agenci) ? d.zespol.agenci : {}, tryb: d.zespol.tryb, modelZespolu: d.zespol.modelZespolu, ...(obiekt(d.zespol.pamiec) && { pamiec: d.zespol.pamiec }) });
  return { ok: true, ustawienia: d.ustawienia };
}

/** Rozmowa projektu do przeczytania poza aplikacją. */
export function rozmowa({ nazwa, wpisy }, imie, T, lokal) {
  const punkty = l => (l ?? []).map(x => `- ${x}`), kto = (k, t) => [`**${imie(k)}**${t ? ` ${t}` : ''}`];
  const bloki = wpisy.flatMap(w => {
    const czas = w.czas ? `_${new Date(w.czas).toLocaleString(lokal, { dateStyle: 'medium', timeStyle: 'short' })}_` : '';
    const b = { ja: () => [`**${T.ty}** ${czas}`, w.tekst], wiad: () => [...kto(w.kto), w.tekst, ...punkty(w.punkty)], pytania: () => (Array.isArray(w.odp) ? [...kto(w.kto), ...w.pytania.map((p, i) => `${p.pytanie}\n→ ${w.odp[i] ?? T.wybierz}`)] : null),
      przekazanie: () => [`**${imie(w.od)}** → **${imie(w.do)}**${w.tytul ? `: ${w.tytul}` : ''}`, w.skrot || w.opis, ...punkty(w.poprawka ? w.punkty : [])], final: () => [`**${T.ogloszony}**`, w.tekst, ...punkty(w.zrobione), ...(w.uwagi?.length ? [`${T.wartoWiedziec}:`, ...punkty(w.uwagi)] : [])] }[w.t]?.();
    return b ? [b.filter(Boolean).join('\n\n').replace(/\n\n(?=- )/g, '\n')] : [];
  });
  return `# ${nazwa}\n\n${bloki.join('\n\n---\n\n')}\n`;
}
