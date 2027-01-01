// The real run that made Snail Mail, in five steps. The English texts come from the saved conversation (test/snail-mail-source.json),
// shortened in places but never extended. The Polish ones are translations. The code is from the game itself (test/snail-mail-game.js.txt).
import { useEffect, useState } from 'react';
import { MINT } from './brand.js';
import { glue } from './copy.js';
import { colorOf } from './looks.js';

export const PROMPT = { en: 'A small game where a snail delivers mail before the rain starts', pl: glue('Mała gra, w której ślimak roznosi listy, zanim zacznie padać') };
export const PLAN = {
  en: ['A cozy garden where you guide a snail with a bag of letters', 'Little houses waiting for their mail', 'A sky that slowly darkens until the rain begins', 'Three short levels for the whole family'],
  pl: ['Przytulny ogród, w którym prowadzisz ślimaka z torbą listów', 'Domki, które czekają na pocztę', 'Niebo, które powoli ciemnieje, aż zacznie padać', 'Trzy krótkie poziomy dla całej rodziny'].map(glue),
};
/** What the Tester checked. */
export const CHECKS = {
  en: ['played all three gardens to the final message', 'pressed Try again and got the same garden afresh', 'held a finger on the phone-width screen'],
  pl: ['przeszedł wszystkie trzy ogrody do końca', 'wybrał Try again i dostał ten sam ogród od nowa', 'przytrzymał palec na ekranie o szerokości telefonu'].map(glue),
};
export const CODE_LINES = [
  '  const SPEED = { path: 86, grass: 66, tall: 43 };',
  '',
  '  // circles are [x, y, radius], beds are [x, y, width, height]',
  '  const LEVELS = [',
  '    {',
  "      hint: 'Look around first. The cloud only moves once you do.',",
  '      slack: 1.9,',
  '      start: [480, 390],',
  '      houses: [[170, 190], [960, 500]],',
  '      paths: [[[170, 190], [180, 290], [270, 365], [400, 400], [480, 390], [620, 335], [780, 335], [900, 410], [960, 500]]],',
  '      stones: [[330, 230, 38], [387, 258, 26], [800, 200, 42], [800, 560, 34]],',
  '      puddles: [[[620, 520, 62], [690, 550, 48], [565, 550, 40]]],',
  '      beds: [[130, 480, 230, 80], [560, 130, 130, 70]],',
  '      tall: [[960, 230, 80], [1030, 290, 60], [885, 185, 50], [430, 600, 60], [350, 630, 46]]',
];

/** `mood` is what the agent's eyes do while it works. In the last step everybody is done and the Planner speaks. */
export const STEPS = [
  {
    id: 'plan', role: 'planner', light: colorOf('planner'), sheet: 'plan', mood: 'thinking',
    doing: { en: 'Making the plan', pl: 'Układa plan gry' },
    quote: {
      source: 'What a lovely idea, a snail racing the clouds with a bag of letters!',
      en: 'What a lovely idea, a snail racing the clouds with a bag of letters!',
      pl: glue('Uroczy pomysł: ślimak z torbą listów ściga się z chmurami!'),
    },
  },
  {
    id: 'code', role: 'coder', light: colorOf('coder'), sheet: 'code', mood: 'writes',
    doing: { en: 'Writing the rules', pl: 'Pisze zasady i sterowanie' },
    quote: {
      source: 'The whole game is built: the start screen, three gardens, the darkening sky with its cloud bar, the rain, the sounds and every message from the plan.',
      en: 'The whole game is built: the start screen, three gardens, the darkening sky, the rain, the sounds and every message from the plan.',
      pl: glue('Cała gra już jest: ekran startowy, trzy ogrody, ciemniejące niebo, deszcz, dźwięki i wszystkie komunikaty z planu.'),
    },
  },
  {
    id: 'look', role: 'artist', light: colorOf('artist'), sheet: 'game', mood: 'looks',
    doing: { en: 'Improving the drawings', pl: 'Poprawia kolory i rysunki' },
    quote: {
      source: 'I gave the start screen a proper scene, made the puddles and stones look real, and turned the result messages into striped airmail envelopes.',
      en: 'I gave the start screen a proper scene and turned the result messages into striped airmail envelopes.',
      pl: glue('Ekran startowy ma teraz prawdziwą scenę, a komunikaty o wyniku to koperty lotnicze w paski.'),
    },
  },
  {
    id: 'check', role: 'tester', light: colorOf('tester'), sheet: 'checks', mood: 'looks',
    doing: { en: 'Playing and checking', pl: 'Gra i sprawdza' },
    quote: {
      source: 'Snail Mail works: all three gardens can be won on a computer, the final message appears, and it fits and reads well on a phone screen too.',
      en: 'Snail Mail works: all three gardens can be won on a computer, and it fits and reads well on a phone screen too.',
      pl: glue('Snail Mail działa: na komputerze da się wygrać wszystkie trzy ogrody, a na telefonie gra mieści się na ekranie i dobrze się ją czyta.'),
    },
  },
  {
    id: 'done', role: null, light: MINT, sheet: 'checks', mood: 'done',
    doing: { en: 'Done', pl: 'Gotowe' },
    quote: {
      source: 'Snail Mail is ready to play: all three gardens can be won, right through to the final message.',
      en: 'Snail Mail is ready to play: all three gardens can be won, right through to the final message.',
      pl: glue('Snail Mail jest gotowa do grania: da się wygrać wszystkie trzy ogrody, aż do ostatniego komunikatu.'),
    },
  },
];
/** The agents of this project, in the order they work. */
export const CREW = STEPS.filter(s => s.role).map(s => s.role);

const LAST = STEPS.length - 1, STEP_MS = 3200, HOLD_MS = 10000;

/** Plays the run in a loop. It starts at the last step, as in the HTML from the server, and goes to the first one as soon as it isn't paused.
 *  After a pause the current step gets its full time again, so nothing is skipped. `select` shows a step and holds it for 10 seconds,
 *  `toggle` stops the loop until the next `toggle`. */
export const useRun = ({ paused }) => {
  const [now, setNow] = useState({ step: LAST, wait: 0 }), [stopped, setStopped] = useState(false);
  useEffect(() => {
    if (paused || stopped) return;
    const timer = setTimeout(() => setNow({ step: (now.step + 1) % STEPS.length, wait: STEP_MS }), now.wait);
    return () => clearTimeout(timer);
  }, [paused, stopped, now]);
  const toggle = () => { setStopped(!stopped); setNow({ step: now.step, wait: STEP_MS }); };
  return { step: now.step, select: step => setNow({ step, wait: HOLD_MS }), stopped, toggle };
};
