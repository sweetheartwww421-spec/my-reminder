import {remind} from './lib/lib.mjs';
export default async () => { await remind('morning'); };
export const config = {schedule: '20 1 * * *'}; // 08:20 เวลาไทย
