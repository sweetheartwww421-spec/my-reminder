import {remind} from './lib/lib.mjs';
export default async () => { await remind('evening'); };
export const config = {schedule: '0 11 * * *'}; // 18:00 เวลาไทย
