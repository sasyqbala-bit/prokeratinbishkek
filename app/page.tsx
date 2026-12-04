'use client';

import { useEffect, useState, useRef } from 'react';
import { Sparkles, CalendarDays, MapPin, Clock, Camera, Check, ChevronLeft, ChevronRight, Menu, X, Scissors, Flower2, Heart, ShieldCheck, CheckCircle2, Loader2, MessageCircle, Phone } from 'lucide-react';
import { initialConfig, today, addDays, type Config } from '../lib/salon';
import { faqs } from '../lib/content';
import { useScrollReveal } from './use-scroll-reveal';

const instagram = 'https://www.instagram.com/prokeratin.kg/';
const whatsapp = 'https://wa.me/996552201749';
const pretty = (date: string) => new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', timeZone: 'Asia/Bishkek' }).format(new Date(date + 'T12:00:00+06:00'));
type SavedRequest = { id: string; whatsappUrl: string };

export default function Home() {
  const main = useRef<HTMLElement>(null);
  useScrollReveal(main);
  const [config, setConfig] = useState<Config>(initialConfig);
  const [loaded, setLoaded] = useState(false);
  const [configError, setConfigError] = useState('');
  const [mobile, setMobile] = useState(false);
  const [service, setService] = useState(initialConfig.services[0]?.id || 'keratin');
  const [date, setDate] = useState(today());
  const [time, setTime] = useState('');
  const [offset, setOffset] = useState(0);
  const [times, setTimes] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [slotError, setSlotError] = useState('');
  const [reload, setReload] = useState(0);
  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('+996 ');
  const [comment, setComment] = useState('');
  const [consent, setConsent] = useState(false);
  const [website, setWebsite] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState<SavedRequest | null>(null);
  const booking = useRef<HTMLElement>(null);
  const attempt = useRef<{ payload: string; requestId: string } | null>(null);
  const selected = config.services.find(item => item.id === service);

  useEffect(() => {
    fetch('/api/config').then(async response => {
      const data = await response.json() as Config & { error?: string };
      if (!response.ok) throw Error(data.error);
      setConfig(data);
      setService(data.services[0]?.id);
      setLoaded(true);
    }).catch(() => setConfigError('Не удалось загрузить расписание. Перезагрузите страницу или напишите нам в WhatsApp.'));
  }, []);

  useEffect(() => {
    if (!loaded) return;
    const controller = new AbortController();
    setBusy(true);
    setSlotError('');
    setTime('');
    fetch('/api/availability?' + new URLSearchParams({ service, date }), { signal: controller.signal })
      .then(async response => {
        const data = await response.json() as { error?: string; slots: string[] };
        if (!response.ok) throw Error(data.error);
        setTimes(data.slots);
      }).catch(cause => {
        if (cause.name !== 'AbortError') { setTimes([]); setSlotError(cause.message); }
      }).finally(() => { if (!controller.signal.aborted) setBusy(false); });
    return () => controller.abort();
  }, [loaded, service, date, reload]);

  function start(serviceId?: string) {
    if (serviceId) setService(serviceId);
    setStep(0);
    setSuccess(null);
    setError('');
    attempt.current = null;
    booking.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setMobile(false);
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (submitting) return;
    setError('');
    setSubmitting(true);
    const payload = JSON.stringify({ service, date, time, name, phone, comment, consent, website });
    if (!attempt.current || attempt.current.payload !== payload) attempt.current = { payload, requestId: crypto.randomUUID() };
    try {
      const response = await fetch('/api/bookings', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...JSON.parse(payload), requestId: attempt.current.requestId })
      });
      const data = await response.json() as SavedRequest & { error?: string };
      if (!response.ok) {
        if (response.status === 409) { setStep(0); setReload(value => value + 1); }
        throw Error(data.error || 'Не удалось сохранить заявку. Попробуйте ещё раз.');
      }
      setSuccess(data);
      // Click-to-chat opens a draft. Only the customer can send it in WhatsApp.
      if (data.whatsappUrl.startsWith(whatsapp + '?text=')) window.location.assign(data.whatsappUrl);
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Не удалось сохранить заявку.'); }
    finally { setSubmitting(false); }
  }

  return <>
    <header className="header">
      <a className="brand" href="#" aria-label="PROKERATIN на главную">PRO<span>KERATIN</span><small>HAIR STUDIO</small></a>
      <nav className={mobile ? 'nav open' : 'nav'}>
        <a href="#services" onClick={() => setMobile(false)}>Услуги и цены</a>
        <a href="#about" onClick={() => setMobile(false)}>О студии</a>
        <a href="#faq" onClick={() => setMobile(false)}>Вопросы</a>
        <a href="#contacts" onClick={() => setMobile(false)}>Контакты</a>
      </nav>
      <div className="header-end">
        <a className="instagram-icon" href={instagram} target="_blank" rel="noreferrer" aria-label="Instagram PROKERATIN"><Camera size={20}/></a>
        <button className="button small" onClick={() => start()}>Записаться онлайн</button>
        <button className="mobile-menu" aria-label={mobile ? 'Закрыть меню' : 'Открыть меню'} onClick={() => setMobile(!mobile)}>{mobile ? <X/> : <Menu/>}</button>
      </div>
    </header>

    <main ref={main}>
      <section className="hero">
        <div className="hero-copy">
          <div className="eyebrow"><span className="little-star">✧</span> СТУДИЯ КРАСИВЫХ ВОЛОС</div>
          <h1>Волосы, в которые<br/>хочется <em>влюбиться.</em></h1>
          <p>Гладкость, мягкость и тот самый блеск.<br/>Бережный уход за вашими волосами в PROKERATIN.</p>
          <div className="hero-actions"><button className="button" onClick={() => start()}><CalendarDays size={19}/>Выбрать время</button><a className="button secondary" href="#services">Услуги и цены</a></div>
          <div className="hero-bottom">
            <div className="mini-spark"><Sparkles size={24}/></div>
            <span>Ваши волосы. Ваш характер.<br/><strong>Наша забота.</strong></span>
            <span className="hero-divider"/>
            <div><span className="location-label"><MapPin size={16}/>{config.address}</span><small>Ежедневно · {config.open}–{config.close}</small></div>
          </div>
        </div>
        <div className="hero-photo">
          <img src="/hero-v2.png" alt="Гладкие ухоженные волосы — иллюстрация PROKERATIN" fetchPriority="high"/>
          <div className="photo-top">SMOOTH HAIR, HAPPY YOU</div>
          <span className="hero-sticker"><Sparkles size={25}/><span>Меньше укладки.<br/><strong>Больше себя.</strong></span></span>
          <div className="photo-bottom">THE ART OF HAIR CARE <span>PROKERATIN</span></div>
        </div>
      </section>

      <div className="benefit-strip"><span><Flower2/>Бережный подход</span><span><Sparkles/>Уход под ваши волосы</span><span><Heart/>Внимание к каждой детали</span><span><MessageCircle/>Запись через WhatsApp</span></div>

      <section className="booking-section section" id="booking" ref={booking}>
        <div className="section-intro" data-reveal=""><div><div className="eyebrow">НЕМНОГО ВРЕМЕНИ ДЛЯ СЕБЯ</div><h2>Ваша следующая <em>запись</em></h2></div><p>Выберите уход и удобное время.<br/>Подготовим заявку для администратора в WhatsApp.</p></div>
        <div className="booking-card" data-reveal="">
          <div className="booking-main">
            <div className="steps"><span className={step === 0 ? 'current' : ''}><b>{step > 0 ? <Check size={14}/> : '1'}</b>Услуга и время</span><i/><span className={step === 1 ? 'current' : ''}><b>2</b>Ваши контакты</span></div>
            {success ? <div className="success">
              <CheckCircle2 size={48}/><h3>Осталось написать нам</h3>
              <p>Заявка сохранена на сайте. Отправьте подготовленное сообщение в WhatsApp, чтобы администратор согласовал детали и предоплату.</p>
              <strong>{pretty(date)} · {time}</strong><p>{selected?.name}</p><small>Номер заявки: {success.id.slice(0, 8)}</small>
              <a className="button" href={success.whatsappUrl}><MessageCircle size={19}/>Открыть WhatsApp</a>
              <p className="handoff-note">Сообщение не отправляется автоматически. Нажмите «Отправить» в WhatsApp. Запись подтвердит администратор после предоплаты 1 000 сом.</p>
              <button className="text-link" onClick={() => { setSuccess(null); setStep(0); attempt.current = null; setReload(value => value + 1); }}>Вернуться к расписанию</button>
            </div> : step === 0 ? <>
              <label className="field-label" htmlFor="service">Какая забота нужна вашим волосам?</label>
              <div className="select-wrap"><Scissors size={18}/><select id="service" value={service} onChange={event => setService(event.target.value)}>{config.services.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select><ChevronRight size={16} className="select-chevron"/></div>
              <div className="visit-duration"><Clock size={17}/><span>На визит отводим около 3 часов</span></div>
              <div className="date-heading"><label className="field-label" htmlFor="date">Удобная дата</label><input aria-label="Выбрать другую дату" id="date" type="date" min={today()} max={addDays(today(), 60)} value={date} onChange={event => { if (event.target.value >= today() && event.target.value <= addDays(today(), 60)) { setDate(event.target.value); setOffset(Math.floor((Date.parse(event.target.value) - Date.parse(today())) / 604800000) * 7); } }}/></div>
              <div className="date-row"><button className="date-nav" disabled={offset === 0} aria-label="Предыдущая неделя" onClick={() => setOffset(value => Math.max(0, value - 7))}><ChevronLeft size={18}/></button>
                {Array.from({ length: 7 }, (_, index) => { const day = addDays(today(), offset + index); return <button key={day} disabled={day > addDays(today(), 60)} aria-pressed={date === day} className={date === day ? 'date-item selected' : 'date-item'} onClick={() => setDate(day)}><small>{new Intl.DateTimeFormat('ru-RU', { weekday: 'short' }).format(new Date(day + 'T12:00:00+06:00'))}</small><strong>{day.slice(8)}</strong><small>{new Intl.DateTimeFormat('ru-RU', { month: 'short' }).format(new Date(day + 'T12:00:00+06:00')).replace('.', '')}</small></button>; })}
                <button className="date-nav" disabled={offset >= 56} aria-label="Следующая неделя" onClick={() => setOffset(value => value + 7)}><ChevronRight size={18}/></button>
              </div>
              <div className="time-heading"><span className="field-label">Свободное время</span><small>Бишкек · UTC+6</small></div>
              <div className="time-grid">{busy || (!loaded && !configError) ? <span className="muted" role="status"><Loader2 className="spin" size={18}/>Проверяем расписание…</span> : slotError ? <div className="error" role="alert">{slotError} <button className="text-link" onClick={() => setReload(value => value + 1)}>Повторить</button></div> : times.length ? times.map(slot => <button key={slot} aria-pressed={time === slot} onClick={() => setTime(slot)} className={time === slot ? 'time selected' : 'time'}>{slot}</button>) : !configError && <p className="muted">На эту дату нет доступного времени. Выберите другой день.</p>}</div>
              <p className="capacity-note">Не больше трёх гостей одновременно — чтобы уделить внимание каждой.</p>
              {configError && <p className="error" role="alert">{configError} <a href={whatsapp} className="text-link">WhatsApp</a></p>}
              {error && <p className="error" role="alert">{error}</p>}
            </> : <form id="contact-form" onSubmit={submit}>
              <h3>Как с вами связаться?</h3><p className="muted">Соберём заявку и откроем сообщение в WhatsApp студии.</p>
              <div className="form-grid"><label>Ваше имя<input autoComplete="given-name" required minLength={2} maxLength={80} placeholder="Как к вам обращаться?" value={name} onChange={event => setName(event.target.value)}/></label><label>Номер телефона<input autoComplete="tel" type="tel" required pattern={String.raw`\+996[\s\(\)0-9\-]{9,16}`} placeholder="+996 700 000 000" value={phone} onChange={event => setPhone(event.target.value)}/></label></div>
              <label className="full-field">Комментарий <small>необязательно</small><textarea maxLength={500} placeholder="Ваши пожелания к визиту" value={comment} onChange={event => setComment(event.target.value)}/></label>
              <div className="honeypot" aria-hidden="true"><label>Website<input tabIndex={-1} autoComplete="off" value={website} onChange={event => setWebsite(event.target.value)}/></label></div>
              <label className="checkbox"><input type="checkbox" required checked={consent} onChange={event => setConsent(event.target.checked)}/><span>Согласна на использование имени, телефона и комментария студией PROKERATIN для организации визита, сохранение заявки на сайте и передачу сообщения в WhatsApp. <a href="#privacy">Подробнее</a></span></label>
              <p className="deposit-callout"><ShieldCheck size={19}/><span>Для подтверждения — предоплата <strong>1 000 сом</strong>. Она входит в стоимость процедуры. Реквизиты сообщит администратор в WhatsApp.</span></p>
              <button type="button" className="text-link" onClick={() => { setStep(0); setError(''); }}>Изменить услугу или время</button>
              {error && <p className="error" role="alert">{error}</p>}
            </form>}
          </div>
          <aside className="booking-summary">
            <div className="summary-icon"><Sparkles size={25}/></div><h3>Ваш момент красоты</h3><p className="summary-caption">Маленький шаг к любимым волосам</p>
            <div className="summary-line"><Scissors size={17}/><div><small>Услуга</small><strong>{selected?.name}</strong></div></div>
            <div className="summary-line"><CalendarDays size={17}/><div><small>Дата и время</small><strong>{pretty(date)}{time ? ' · ' + time : ''}</strong></div></div>
            <div className="summary-line"><Clock size={17}/><div><small>Продолжительность</small><strong>Около 3 часов</strong></div></div>
            <div className="summary-total"><span>Стоимость</span><strong>{selected?.price || 'Уточняется'}</strong></div>
            <p className="price-note">Окончательная стоимость — после очной консультации. Зависит от услуги и густоты волос.</p>
            {!success && (step === 0 ? <button type="button" className="button full" disabled={!time || busy || !loaded || !config.active} onClick={event => { event.preventDefault(); setStep(1); setError(''); }}>Продолжить</button> : <button className="button full" type="submit" form="contact-form" disabled={submitting || !config.active}>{submitting ? <><Loader2 className="spin" size={17}/>Сохраняем…</> : <><MessageCircle size={18}/>Перейти в WhatsApp</>}</button>)}
            {config.active ? <p className="secure"><ShieldCheck size={15}/>Запись подтвердит администратор</p> : <p className="launch-note">Онлайн-запись временно приостановлена. <a href={whatsapp}>Написать в WhatsApp</a></p>}
            {!success && step === 1 && <p className="launch-note">Заявка сохранится на сайте. Сообщение нужно отправить в WhatsApp самостоятельно.</p>}
          </aside>
        </div>
      </section>

      <section className="services section" id="services">
        <div className="section-intro" data-reveal=""><div><div className="eyebrow">УХОД, КОТОРЫЙ ВЫ ИСКАЛИ</div><h2>Красота начинается <em>с заботы</em></h2></div><p>Знакомьтесь с нашими процедурами.<br/>Подходящий уход подберём вместе.</p></div>
        <div className="service-grid">{config.services.map((item, index) => <article className={'service-card service-' + index % 4} key={item.id} data-reveal="">
          <span className="service-icon">{index % 4 === 0 ? <Sparkles/> : index % 4 === 1 ? <Flower2/> : index % 4 === 2 ? <Heart/> : <Scissors/>}</span>
          <h3>{item.name}</h3><p>{item.description}</p>
          {!!item.details?.length && <ul className="service-details">{item.details.map((detail, detailIndex) => <li key={detailIndex}>{detail}</li>)}</ul>}
          <div className="service-footer"><strong>{item.price || 'Стоимость уточняется'}</strong><button className="button service-cta" onClick={() => start(item.id)}><CalendarDays size={17}/>Записаться</button></div>
        </article>)}</div>
        <div className="services-footnote" data-reveal=""><p>Окончательную стоимость мастер сообщает после очной консультации.</p><a href={whatsapp} className="button secondary"><MessageCircle size={17}/>Помочь с выбором ухода</a></div>
      </section>

      <section className="about section" id="about">
        <div className="about-art" data-reveal=""><span>pro<span>care.</span></span><Flower2/><small>КРАСОТА В ДЕТАЛЯХ</small></div>
        <div className="about-copy" data-reveal=""><div className="eyebrow">ПРО ВОЛОСЫ. ПРО ВАС.</div><h2>Место, где можно<br/><em>просто быть собой.</em></h2><p>PROKERATIN — студия ухода за волосами. Здесь можно выдохнуть, посвятить время себе и доверить нам заботу о ваших волосах.</p><p>Сначала обсудим ваши пожелания, затем подберём уход и расскажем, как поддерживать результат дома.</p><a href={instagram} target="_blank" rel="noreferrer" className="text-link instagram-link"><Camera size={18}/>Познакомиться с нами в Instagram</a></div>
      </section>

      <section className="faq section" id="faq">
        <div data-reveal=""><div className="eyebrow">ОТВЕТЫ НА ВАШИ ВОПРОСЫ</div><h2>Перед <em>визитом</em></h2><p className="faq-intro">О процедурах, уходе и записи.<br/>Если остались вопросы — мы рядом.</p><a href={whatsapp} className="button secondary whatsapp-link"><MessageCircle size={18}/>Спросить в WhatsApp</a></div>
        <div>{faqs.map(item => <details key={item.question} data-reveal=""><summary>{item.question}</summary><p>{item.answer}</p>{item.question === 'Где находится ваша студия?' && <a className="text-link faq-contact" href="#contacts">Перейти к контактам</a>}</details>)}</div>
      </section>

      <section className="contacts section" id="contacts">
        <div data-reveal=""><div className="eyebrow">БУДЕМ РАДЫ ВАС ВИДЕТЬ</div><h2>Встретимся <em>в PROKERATIN</em></h2>
          <div className="contact-line"><MapPin/><div><strong>{config.address}</strong><p>Бишкек · Кыргызстан</p></div></div>
          <div className="contact-line"><Clock/><div><strong>Ежедневно, {config.open}–{config.close}</strong><p>По предварительной записи</p></div></div>
          <div className="contact-line"><Phone/><div><a href="tel:+996552201749"><strong>+996 552 201 749</strong></a><p><a href={whatsapp}>Написать в WhatsApp</a></p></div></div>
          <a href={'https://2gis.kg/bishkek/search/' + encodeURIComponent(config.address)} target="_blank" rel="noreferrer" className="button secondary"><MapPin size={18}/>Открыть в 2ГИС</a>
        </div>
        <a className="map-card" data-reveal="" href={'https://2gis.kg/bishkek/search/' + encodeURIComponent(config.address)} target="_blank" rel="noreferrer" aria-label="Найти адрес студии на карте 2ГИС"><div className="map-grid"/><span className="map-road road-one">ул. Токтогула</span><span className="map-road road-two">Бишкек</span><div className="map-pin"><MapPin size={27}/><strong>PROKERATIN</strong><small>{config.address}</small></div><span className="map-label">Найти нас в 2ГИС</span></a>
      </section>

      <section id="privacy" className="privacy section"><details><summary>Как мы используем ваши данные</summary><p>Студия PROKERATIN использует имя, телефон и комментарий для организации визита и связи с вами. Заявка сохраняется в системе записи. При переходе в WhatsApp эти данные включаются в черновик сообщения для студии по номеру +996 552 201 749. Отправка происходит, когда вы нажимаете «Отправить» в WhatsApp. Не указывайте медицинские и другие чувствительные сведения в комментарии. Для изменения или удаления данных <a href={whatsapp}>напишите администратору в WhatsApp</a>.</p></details></section>
    </main>
    <footer><a className="brand" href="#">PRO<span>KERATIN</span><small>HAIR STUDIO</small></a><p>Красивые волосы. С любовью к вам.</p><div><a href={whatsapp}>WhatsApp</a><a href={instagram} target="_blank" rel="noreferrer">Instagram</a></div><small>© {new Date().getFullYear()} PROKERATIN</small></footer>
  </>;
}
