// The day line of the screen "Routines": who stands where. No window, no Claude: node test/day-line.ts
import assert from 'node:assert/strict'; import { dayPart, DRIFT, ofToday, placeStops, ROOM } from '../renderer/day.ts';
const sunday = new Date(2027, 0, 3, 14, 24).getTime(), r = (time: string, days = [0, 1, 2, 3, 4, 5, 6]) => ({ time, days }), place = (times: string[], width = 960) => placeStops(ofToday(times.map(t => r(t)), sunday), width);
assert.equal(dayPart(sunday), .6); assert.deepEqual(ofToday([r('18:00'), r('07:30', [0]), r('09:00', [1, 2])], sunday).map(x => x.r.time), ['07:30', '18:00']); console.log('OK only the routines of today, from the earliest');
assert.deepEqual(place(['06:00', '12:00', '18:00']).map(s => [s.x, s.row, s.more]), [[240, 0, 0], [480, 0, 0], [720, 0, 0]]); console.log('OK far hours stand exactly at their place');
assert.deepEqual(place(['12:00', '12:10']).map(s => s.row), [0, 1]); assert.equal(place(['12:00', '12:10'])[1]!.x, 730 / 1440 * 960); console.log('OK near hours go to two rows');
for (const width of [560, 960, 1400]) for (const times of [Array(3).fill('12:00'), Array(10).fill('12:00'), Array(40).fill('23:59'), ['00:00', '00:00', '23:59'], Array.from({ length: 96 }, (_, i) => `${String(i >> 2).padStart(2, '0')}:${String(i % 4 * 15).padStart(2, '0')}`)]) {
  const s = place(times, width); assert.equal(s.reduce((n, x) => n + 1 + x.more, 0), times.length, 'nobody disappears');
  for (const row of [0, 1]) { const own = s.filter(x => x.row === row); own.forEach((x, i) => { assert(x.x >= 0 && x.x <= width && x.x - x.at * width <= DRIFT, 'inside the line and near its hour'); if (i) assert(x.x - own[i - 1]!.x > ROOM - .01, 'faces do not cover each other'); }); }
}
console.log('OK many at one hour: nobody is covered, outside the line or forgotten'); assert.deepEqual(place([]), []);
