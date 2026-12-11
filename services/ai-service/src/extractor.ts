export type Category = 'concert' | 'conference' | 'sports' | 'theatre' | 'other';

export interface EventFormFields {
  code?: string;
  name?: string;
  venue?: string;
  category?: Category;
  date?: string; // YYYY-MM-DD, as the person means it
  time?: string; // HH:mm
  price?: number;
  seatsAvailable?: number;
}

export interface BookingRequest {
  name?: string;
  venue?: string;
  category?: Category;
  dateFrom?: string;
  dateTo?: string;
  maxPrice?: number;
  tickets?: number;
}

/** Turns free text into structured values. It reads text and has no way to act. */
export interface Extractor {
  readonly source: 'claude' | 'rules';
  eventForm(text: string, today: string): Promise<EventFormFields>;
  request(text: string, today: string): Promise<BookingRequest>;
}

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const CATEGORY_WORDS: [Category, RegExp][] = [
  ['concert', /\b(concert|gig|music)\b/i],
  ['conference', /\b(conference|summit|meetup)\b/i],
  ['sports', /\b(sports?|match|derby)\b/i],
  ['theatre', /\b(theatre|theater|play|drama)\b/i],
];

const compact = <T extends object>(value: T) =>
  Object.fromEntries(Object.entries(value).filter(([, v]) => v !== undefined && v !== '')) as T;
const number = (match: RegExpMatchArray | null) => (match ? Number(match[1]!.replace(/,/g, '')) : undefined);
const category = (text: string) => CATEGORY_WORDS.find(([, words]) => words.test(text))?.[0];
const pad = (n: number) => String(n).padStart(2, '0');

function findDate(text: string, today: string): string | undefined {
  const iso = text.match(/\b\d{4}-\d{2}-\d{2}\b/);
  if (iso) return iso[0];
  const month = `(${MONTHS.join('|')})[a-z]*`;
  const dayFirst = text.match(new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+${month}`, 'i'));
  const monthFirst = text.match(new RegExp(`\\b${month}\\s+(\\d{1,2})\\b`, 'i'));
  const day = Number(dayFirst?.[1] ?? monthFirst?.[2]);
  const name = (dayFirst?.[2] ?? monthFirst?.[1])?.toLowerCase();
  if (!name || day < 1 || day > 31) return undefined;
  const year = Number(today.slice(0, 4));
  const date = `${year}-${pad(MONTHS.indexOf(name) + 1)}-${pad(day)}`;
  // A day that has already gone by means next year.
  return date >= today ? date : `${year + 1}${date.slice(4)}`;
}

function findTime(text: string): string | undefined {
  const match = text.match(/\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/i);
  if (!match) return undefined;
  const hour = (Number(match[1]) % 12) + (match[3]!.toLowerCase() === 'pm' ? 12 : 0);
  return `${pad(hour)}:${match[2] ?? '00'}`;
}

export function rulesExtractor(): Extractor {
  return {
    source: 'rules',
    async eventForm(text, today) {
      const parts = text.split(',').map((p) => p.trim());
      const venue = text.match(/\b(?:at|venue:?)\s+([A-Za-z][^,]*)/i)?.[1]?.trim();
      return compact({
        code: text.match(/\bcode:?\s+([A-Za-z0-9-]+)/i)?.[1]?.toUpperCase(),
        name: /\d{2,}|₹/.test(parts[0] ?? '') ? undefined : parts[0],
        venue,
        category: category(text),
        date: findDate(text, today),
        time: findTime(text),
        price: number(text.match(/(?:₹|\brs\.?|\binr)\s*([\d,]+)/i) ?? text.match(/\b([\d,]+)\s*(?:rupees|rs\b)/i)),
        seatsAvailable: number(text.match(/\b([\d,]+)\s*seats?\b/i)),
      });
    },
    async request(text, today) {
      return compact({
        category: category(text),
        venue: text.match(/\bin\s+([A-Z][a-z]+)/)?.[1],
        dateFrom: findDate(text, today),
        dateTo: findDate(text, today),
        maxPrice: number(text.match(/\b(?:under|below|max|upto|up to)\s*(?:₹|rs\.?)?\s*([\d,]+)/i)),
        tickets: number(text.match(/\b(\d+)\s+(?:\w+\s+)?(?:tickets?|seats?)\b/i) ?? text.match(/\bbook\s+(\d+)\b/i)),
      });
    },
  };
}

/** Uses the second extractor whenever the first one fails, so forms keep working. */
export function withFallback(primary: Extractor, backup: Extractor): Extractor {
  const attempt = async <T>(run: (e: Extractor) => Promise<T>) => {
    try {
      return await run(primary);
    } catch (error) {
      console.error('AI extraction failed, using rules:', (error as Error).message);
      return run(backup);
    }
  };
  return {
    source: primary.source,
    eventForm: (text, today) => attempt((e) => e.eventForm(text, today)),
    request: (text, today) => attempt((e) => e.request(text, today)),
  };
}
