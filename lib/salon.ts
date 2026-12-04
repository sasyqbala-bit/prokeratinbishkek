import { serviceCatalog } from './content';
export type Service = { id: string; name: string; description: string; duration: number; price: string; details?: string[] };
export type Master = { id: string; name: string; specialty: string };
export type Config = { version: number; active: boolean; hoursConfirmed: boolean; servicesConfirmed: boolean; address: string; open: string; close: string; closedDates: string[]; services: Service[]; masters: Master[]; whatsappPhone: string; capacity: number };
export const BOOKING_DURATION = 180;
export const SALON_CAPACITY = 3;
export const WHATSAPP_PHONE = '996552201749';
export const initialConfig: Config = {version:2,active:true,hoursConfirmed:true,servicesConfirmed:true,address:'Токтогула, 57',open:'09:00',close:'19:00',closedDates:[],masters:[],services:serviceCatalog,whatsappPhone:WHATSAPP_PHONE,capacity:SALON_CAPACITY};
export const mapLink='https://2gis.kg/bishkek/search/'+encodeURIComponent('Токтогула 57');
export function today(){return new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Bishkek',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date())}
export function addDays(date:string,n:number){const d=new Date(date+'T12:00:00+06:00');d.setUTCDate(d.getUTCDate()+n);return new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Bishkek',year:'numeric',month:'2-digit',day:'2-digit'}).format(d)}
export function minutes(t:string){return Number(t.slice(0,2))*60+Number(t.slice(3))}
export function clock(m:number){return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')}
export function validDate(date:string){if(!/^\d{4}-\d{2}-\d{2}$/.test(date))return false;const[y,m,d]=date.split('-').map(Number);return new Date(Date.UTC(y,m-1,d)).toISOString().slice(0,10)===date}
export function validTime(time:string){return /^([01]\d|2[0-3]):(00|30)$/.test(time)}
export function slots(config:Config,_duration:number,date:string,load:ReadonlyMap<string,number>|ReadonlySet<string>){
 if(!validDate(date)||config.closedDates.includes(date))return[];const list:string[]=[];
 for(let m=minutes(config.open);m+BOOKING_DURATION<=minutes(config.close);m+=30){const t=clock(m);if(Date.parse(`${date}T${t}:00+06:00`)<=Date.now()+30*60000)continue;
 if(Array.from({length:BOOKING_DURATION/30},(_,i)=>clock(m+i*30)).every(s=>('get'in load?(load.get(s)||0)<SALON_CAPACITY:!load.has(s))))list.push(t)}return list;
}
export function whatsappUrl(b:{id:string;service:string;date:string;time:string;name:string;phone:string;comment:string}){
 const text=`Здравствуйте! Хочу записаться в PROKERATIN.\n\nУслуга: ${b.service}\nДата: ${b.date}\nВремя: ${b.time} (Бишкек)\nПродолжительность: около 3 часов\nИмя: ${b.name}\nТелефон: ${b.phone}${b.comment?'\nКомментарий: '+b.comment:''}\n\nНомер заявки: ${b.id.slice(0,8)}\nПредоплата для подтверждения: 1 000 сом (входит в стоимость процедуры).\nПожалуйста, подтвердите запись и пришлите реквизиты для предоплаты.`;
 return`https://wa.me/${WHATSAPP_PHONE}?text=${encodeURIComponent(text)}`;
}
