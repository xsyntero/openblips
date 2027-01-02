import type { Driver } from './driver.ts';
export default async ({ screenshot }: Driver) => { await screenshot('start'); };
