import {env} from 'cloudflare:workers';
import {initialConfig,BOOKING_DURATION,SALON_CAPACITY,WHATSAPP_PHONE,type Config} from './salon';
export function db(){if(!env.DB)throw new Error('Database not configured');return env.DB}
export function json(value:unknown,status=200){return Response.json(value,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}})}
export async function getConfig():Promise<Config>{
 const row=await db().prepare('SELECT value FROM settings WHERE key=?').bind('config').first<{value:string}>();if(!row)return structuredClone(initialConfig);
 const stored=JSON.parse(row.value) as Partial<Config>;
 // Replace the original placeholder catalog once while preserving the salon schedule.
 const current=stored.version===2?{...structuredClone(initialConfig),...stored}:{...structuredClone(initialConfig),address:stored.address||initialConfig.address,open:stored.open||initialConfig.open,close:stored.close||initialConfig.close,closedDates:stored.closedDates||[]};
 return{...current,version:2,masters:[],capacity:SALON_CAPACITY,whatsappPhone:WHATSAPP_PHONE,services:current.services.map(s=>({...s,duration:BOOKING_DURATION}))};
}
export function sameOrigin(req:Request){return req.headers.get('origin')===new URL(req.url).origin}
export async function readJson(req:Request,maxBytes:number):Promise<Record<string,unknown>>{const text=await req.text();if(new TextEncoder().encode(text).length>maxBytes)throw new Error('REQUEST_TOO_LARGE');const value:unknown=JSON.parse(text);if(!value||typeof value!=='object'||Array.isArray(value))throw new Error('INVALID_JSON');return value as Record<string,unknown>}
export async function dateLoad(date:string):Promise<Map<string,number>>{const rows=await db().prepare('SELECT time,SUM(places) AS places FROM (SELECT time,places FROM salon_load WHERE date=? UNION ALL SELECT time,1 AS places FROM occupied WHERE date=?) GROUP BY time').bind(date,date).all<{time:string;places:number}>();return new Map(rows.results.map(r=>[r.time,Number(r.places)]))}
