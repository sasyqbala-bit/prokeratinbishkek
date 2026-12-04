import {getConfig,json,sameOrigin,readJson,clientIp,incrementDailyRateLimit,reserveBooking} from '../../../lib/server';
import {slots,today,addDays,validDate,BOOKING_DURATION,whatsappUrl} from '../../../lib/salon';
export const runtime = 'nodejs';
export async function POST(req:Request){
 if(!sameOrigin(req))return json({error:'Недопустимый запрос.'},403);
 try{
  const body=await readJson(req,6000),c=await getConfig();if(!c.active)return json({error:'Онлайн-запись временно приостановлена. Свяжитесь с салоном в WhatsApp.'},503);
  const service=c.services.find(s=>s.id===body.service),{date,time}=body;
  const name=typeof body.name==='string'?body.name.trim():'',phone=typeof body.phone==='string'?body.phone.replace(/[\s()-]/g,''):'',comment=typeof body.comment==='string'?body.comment.trim():'';
  if(!service||typeof date!=='string'||!validDate(date)||date<today()||date>addDays(today(),60)||typeof time!=='string'||name.length<2||name.length>80||!/^\+996\d{9}$/.test(phone)||comment.length>500||body.consent!==true||body.website)return json({error:'Проверьте имя, телефон (+996 и 9 цифр), дату и согласие.'},400);
  if(!slots(c,BOOKING_DURATION,date,new Map()).includes(time))return json({error:'Это время недоступно.'},409);
  const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(clientIp(req)+today())),rateKey=Array.from(new Uint8Array(hash),x=>x.toString(16).padStart(2,'0')).join('');
  if(await incrementDailyRateLimit(rateKey)>20)return json({error:'Слишком много попыток. Свяжитесь с салоном в WhatsApp.'},429);
  const requestedId=body.requestId;if(requestedId!==undefined&&(typeof requestedId!=='string'||! /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(requestedId)))return json({error:'Неверный идентификатор заявки.'},400);
  const id=typeof requestedId==='string'?requestedId:crypto.randomUUID();
  const result=await reserveBooking({id,service:service.name,date,time,name,phone,comment});
  if(result.kind==='conflict')return json({error:'Начните новую заявку: данные этой заявки уже изменились.'},409);
  if(result.kind==='capacity')return json({error:'На это время уже записались три клиента. Выберите другое время.'},409);
  return json({id:result.booking.id,whatsappUrl:whatsappUrl(result.booking)},201);
 }catch(e){if(String(e).includes('REQUEST_TOO_LARGE'))return json({error:'Слишком большой запрос.'},413);if(e instanceof SyntaxError||String(e).includes('INVALID_JSON'))return json({error:'Проверьте данные заявки.'},400);if(e&&typeof e==='object'&&'code'in e&&'message'in e&&e.code==='23514'&&String(e.message).includes('SALON_CAPACITY_EXCEEDED'))return json({error:'На это время уже записались три клиента. Выберите другое время.'},409);return json({error:'Не удалось сохранить заявку. Проверьте соединение и попробуйте ещё раз.'},503)}
}
