import type { Metadata } from 'next';
import './globals.css';
export const metadata: Metadata = {title:'PROKERATIN — время для красивых волос',description:'Кератин, ботокс, нанопластика и уход за волосами. Услуги и цены, выбор времени и запись через WhatsApp. Токтогула, 57. Ежедневно 09:00–19:00.',icons:{icon:'/favicon.svg'}};
export default function RootLayout({children}:{children:React.ReactNode}) { return <html lang="ru"><body>{children}</body></html>; }
