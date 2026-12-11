import type { CatalogEvent } from './catalog.ts';

export interface Preferences {
  categories: string[];
  cities: string[];
  maxPrice?: number | null;
}

/** Plain, explainable scoring: no model decides what you are shown. */
export function rank(events: CatalogEvent[], { categories, cities, maxPrice }: Preferences) {
  return events
    .filter((event) => event.seatsAvailable > 0)
    .map((event) => {
      const reasons: string[] = [];
      let score = 0;
      if (categories.includes(event.category)) {
        score += 3;
        reasons.push(`you like ${event.category} events`);
      }
      const city = cities.find((c) => c && event.venue.toLowerCase().includes(c.toLowerCase()));
      if (city) {
        score += 2;
        reasons.push(`it is in ${city}`);
      }
      if (maxPrice && event.price <= maxPrice) {
        score += 1;
        reasons.push('it fits your budget');
      }
      return { event, score, reason: reasons.join(', ') };
    })
    .sort((a, b) => b.score - a.score || a.event.startsAt.localeCompare(b.event.startsAt));
}
