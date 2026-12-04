import {db,getConfig,json,sameOrigin,readJson} from '../../../lib/server';
import {slots,today,addDays,minutes,clock,validDate,BOOKING_DURATION,whatsappUrl} from '../../../lib/salon';
export async function POST(req:Request){
 if(!sameOrigin(req))return json({error:'Недопустимый запрос.'},403);
 try{
  const body=await readJson(req,6000),c=await getConfig();if(!c.active)return json({error:'Онлайн-запись временно приостановлена. Свяжитесь с салоном в WhatsApp.'},503);
  const service=c.services.find(s=>s.id===body.service),{date,time}=body;
  const name=typeof body.name==='string'?body.name.trim():'',phone=typeof body.phone==='string'?body.phone.replace(/[\s()-]/g,''):'',comment=typeof body.comment==='string'?body.comment.trim():'';
  if(!service||typeof date!=='string'||!validDate(date)||date<today()||date>addDays(today(),60)||typeof time!=='string'||name.length<2||name.length>80||!/^\+996\d{9}$/.test(phone)||comment.length>500||body.consent!==true||body.website)return json({error:'Проверьте имя, телефон (+996 и 9 цифр), дату и согласие.'},400);
  if(!slots(c,BOOKING_DURATION,date,new Map()).includes(time))return json({error:'Это время недоступно.'},409);
  const ip=req.headers.get('cf-connecting-ip')||'local',hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(ip+today())),rateKey=Array.from(new Uint8Array(hash),x=>x.toString(16).padStart(2,'0')).join('');
  const rate=await db().prepare('INSERT INTO rate_limits(key,count) VALUES (?,1) ON CONFLICT(key) DO UPDATE SET count=count+1 RETURNING count').bind(rateKey).first<{count:number}>();if(rate&&rate.count>20)return json({error:'Слишком много попыток. Свяжитесь с салоном в WhatsApp.'},429);
  const requestedId=body.requestId;if(requestedId!==undefined&&(typeof requestedId!=='string'||! /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(requestedId)))return json({error:'Неверный идентификатор заявки.'},400);
  const id=typeof requestedId==='string'?requestedId:crypto.randomUUID();
  async function existing(requestId:string){return db().prepare('SELECT id,service,date,time,name,phone,comment,status FROM bookings WHERE id=?').bind(requestId).first<{id:string;service:string;date:string;time:string;name:string;phone:string;comment:string;status:string}>()}
  function replay(prior:NonNullable<Awaited<ReturnType<typeof existing>>>){if(prior.service!==service!.name||prior.date!==date||prior.time!==time||prior.name!==name||prior.phone!==phone||prior.comment!==comment||prior.status==='cancelled')return json({error:'Начните новую заявку: данные этой заявки уже изменились.'},409);return json({id:prior.id,whatsappUrl:whatsappUrl(prior)},201)}
  const prior=await existing(id);if(prior)return replay(prior);
  const commands=[db().prepare('INSERT INTO bookings(id,master,service,date,time,duration,name,phone,comment,status,notified,created) VALUES (?,?,?,?,?,?,?,?,?,?,0,?)').bind(id,'Без выбора мастера',service.name,date,time,BOOKING_DURATION,name,phone,comment,'pending',new Date().toISOString()),...Array.from({length:BOOKING_DURATION/30},(_,i)=>db().prepare('INSERT INTO salon_load(booking,date,time,places) VALUES (?,?,?,1)').bind(id,date,clock(minutes(time)+30*i)))];
  try{await db().batch(commands)}catch(e){if(String(e).includes('UNIQUE')){const prior=await existing(id);if(prior)return replay(prior)}if(String(e).includes('SALON_CAPACITY_EXCEEDED')||String(e).includes('UNIQUE'))return json({error:'На это время уже записались три клиента. Выберите другое время.'},409);throw e}
  return json({id,whatsappUrl:whatsappUrl({id,service:service.name,date,time,name,phone,comment})},201);
 }catch(e){if(String(e).includes('REQUEST_TOO_LARGE'))return json({error:'Слишком большой запрос.'},413);if(e instanceof SyntaxError||String(e).includes('INVALID_JSON'))return json({error:'Проверьте данные заявки.'},400);return json({error:'Не удалось сохранить заявку. Проверьте соединение и попробуйте ещё раз.'},503)}
}
