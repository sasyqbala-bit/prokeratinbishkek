import { getConfig,json } from '../../../lib/server';
export async function GET() { try { return json(await getConfig()); } catch { return json({error:'Не удалось загрузить настройки салона.'},503); } }
