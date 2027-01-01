// Wygląd agentów: kolory i kształty głów do wyboru. Korzysta z tego okno i główny proces.
/** Nazwa → [kolor głowy, kolor imienia w jasnym motywie, kolor imienia w ciemnym]. Kontrast pilnuje test/agents.mjs. */
export const KOLORY = {
  bursztyn: ['#f5b83d', '#8a5a00', '#f5c257'], koral: ['#ff7a4f', '#b83e14', '#ff9573'], zielen: ['#2fc48b', '#0f7a52', '#54d6a3'], roz: ['#ff7eb6', '#b32a6d', '#ff9bc7'], blekit: ['#4fa3ff', '#1763b8', '#7dbbff'],
  fiolet: ['#a98bff', '#6a43c9', '#bda6ff'], turkus: ['#35c5d6', '#0b6b78', '#62d5e3'], limonka: ['#b4d440', '#566600', '#c3df62'], wisnia: ['#ff6b78', '#b8273a', '#ff929c'], piasek: ['#d9b38c', '#7c5528', '#e0c09f'], srebro: ['#aab6c8', '#4f5d73', '#c2ccda'],
};
/** Kształty głów, każdy z własnymi oczami. Rysunki są w renderer/components/blip.jsx. */
export const GLOWY = ['miekka', 'skrzynka', 'kula', 'balon', 'krysztal', 'kapsula', 'domek', 'wiadro', 'stozek', 'uszy', 'chmurka'];
export const WYGLAD_ROLI = {
  planista: { kolor: 'bursztyn', glowa: 'miekka' }, budowniczy: { kolor: 'koral', glowa: 'skrzynka' }, programista: { kolor: 'zielen', glowa: 'kula' }, grafik: { kolor: 'roz', glowa: 'balon' }, tester: { kolor: 'blekit', glowa: 'krysztal' },
  badacz: { kolor: 'wisnia', glowa: 'chmurka' }, analityk: { kolor: 'piasek', glowa: 'stozek' }, dzwiekowiec: { kolor: 'turkus', glowa: 'domek' }, redaktor: { kolor: 'fiolet', glowa: 'kapsula' }, tlumacz: { kolor: 'limonka', glowa: 'wiadro' }, narzedziowiec: { kolor: 'srebro', glowa: 'uszy' },
};
export const WYSILKI = ['low', 'medium', 'high', 'xhigh', 'max'];
export const ROZMIARY = [1, 1.15, 1.3];
export const MOTYWY = ['auto', 'jasny', 'ciemny'];
