// Nazwy modeli. Bez niczego z Node, bo korzysta z nich i główny proces, i okno.
export const rodzina = id => String(id).match(/fable|opus|sonnet|haiku/)?.[0] ?? 'inny';
export const duza = t => t[0].toUpperCase() + t.slice(1);
/** „claude-opus-5-5” → „Opus 5.5”. Dla modeli, których nie ma na liście. */
export const zNazwy = id => { const r = rodzina(id); return r === 'inny' ? id : [duza(r), id.match(/-(\d{1,2}(?:-\d{1,2})?)(?:-\d{6,})?(?:\[|$)/)?.[1].replace('-', '.')].filter(Boolean).join(' '); };
export const znajdzModel = (id, lista) => lista.find(m => m.id === id) ?? lista.find(m => m.pelne === id);
export const nazwaModelu = (id, lista) => znajdzModel(id, lista)?.nazwa ?? zNazwy(id);
