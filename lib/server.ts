import { getSql } from '../db';
import { initialConfig, BOOKING_DURATION, SALON_CAPACITY, WHATSAPP_PHONE, type Config } from './salon';

export function json(value: unknown, status = 200) {
  return Response.json(value, {
    status,
    headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' },
  });
}

export async function getConfig(): Promise<Config> {
  const [row] = await getSql()`SELECT value FROM settings WHERE key = ${'config'}`;
  if (!row) return structuredClone(initialConfig);
  const stored = JSON.parse(row.value as string) as Partial<Config>;
  const current = stored.version === 2
    ? { ...structuredClone(initialConfig), ...stored }
    : {
        ...structuredClone(initialConfig),
        address: stored.address || initialConfig.address,
        open: stored.open || initialConfig.open,
        close: stored.close || initialConfig.close,
        closedDates: stored.closedDates || [],
      };
  return {
    ...current,
    version: 2,
    masters: [],
    capacity: SALON_CAPACITY,
    whatsappPhone: WHATSAPP_PHONE,
    services: current.services.map(service => ({ ...service, duration: BOOKING_DURATION })),
  };
}

export function sameOrigin(req: Request) {
  const origin = req.headers.get('origin');
  const host = req.headers.get('host');
  if (!origin || !host) return false;
  try {
    // Next.js can normalize req.url to an internal localhost address. Host is
    // the public request authority; Vercel supplies the trusted TLS protocol.
    const requestUrl = new URL(req.url);
    const forwardedProtocol = process.env.VERCEL === '1'
      ? req.headers.get('x-forwarded-proto')
      : null;
    const protocol = forwardedProtocol === 'http' || forwardedProtocol === 'https'
      ? `${forwardedProtocol}:`
      : requestUrl.protocol;
    return new URL(origin).origin === new URL(`${protocol}//${host}`).origin;
  } catch {
    return false;
  }
}

export async function readJson(req: Request, maxBytes: number): Promise<Record<string, unknown>> {
  const text = await req.text();
  if (new TextEncoder().encode(text).length > maxBytes) throw new Error('REQUEST_TOO_LARGE');
  const value: unknown = JSON.parse(text);
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('INVALID_JSON');
  return value as Record<string, unknown>;
}

export async function dateLoad(date: string): Promise<Map<string, number>> {
  const rows = await getSql()`
    SELECT time, SUM(places) AS places
    FROM (
      SELECT time, places FROM salon_load WHERE date = ${date}
      UNION ALL
      SELECT time, 1 AS places FROM occupied WHERE date = ${date}
    ) AS loads
    GROUP BY time
  `;
  return new Map(rows.map(row => [row.time as string, Number(row.places)]));
}

export function clientIp(req: Request) {
  // Vercel overwrites this header at its trusted proxy. The other header is
  // used only by local Next.js development and integration tests.
  const header = process.env.VERCEL === '1' ? 'x-vercel-forwarded-for' : 'x-forwarded-for';
  return req.headers.get(header)?.split(',')[0]?.trim() || '127.0.0.1';
}

export async function incrementDailyRateLimit(key: string) {
  const [row] = await getSql()`
    INSERT INTO rate_limits(key, count) VALUES (${key}, 1)
    ON CONFLICT(key) DO UPDATE SET count = rate_limits.count + 1
    RETURNING count
  `;
  return Number(row.count);
}

export type Booking = {
  id: string;
  service: string;
  date: string;
  time: string;
  name: string;
  phone: string;
  comment: string;
  status: string;
};

type ReservationResult =
  | { kind: 'created'; booking: Booking }
  | { kind: 'replay'; booking: Booking }
  | { kind: 'capacity' }
  | { kind: 'conflict' };

export async function reserveBooking(booking: Omit<Booking, 'status'>): Promise<ReservationResult> {
  const sql = getSql();
  const [[row]] = await sql.transaction([sql`
    SELECT reserve_booking(
      ${booking.id}, ${booking.service}, ${booking.date}, ${booking.time},
      ${booking.name}, ${booking.phone}, ${booking.comment}, ${new Date().toISOString()}
    ) AS result
  `], { isolationLevel: 'ReadCommitted' });
  return row.result as ReservationResult;
}
