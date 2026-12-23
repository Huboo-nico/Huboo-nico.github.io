import { OriginHub, ShippingDestination } from '../types';

export const ORIGIN_HUBS: OriginHub[] = [
  {
    id: 'madrid',
    name: 'Madrid Hub (Coslada)',
    city: 'Madrid',
    countryCode: 'ES',
    coords: [40.4239, -3.5613],
    address: 'Centro Logístico Coslada / Corredor del Henares, Madrid',
    cutoff: '18:00 CET',
    osmEmbedUrl:
      'https://www.openstreetmap.org/export/embed.html?bbox=-3.6100%2C40.3980%2C-3.5150%2C40.4520&layer=mapnik&marker=40.4239%2C-3.5613',
  },
  {
    id: 'barcelona',
    name: 'Barcelona Hub (ZAL)',
    city: 'Barcelona',
    countryCode: 'ES',
    coords: [41.3264, 2.1381],
    address: 'Zona de Actividades Logísticas, El Prat / Barcelona',
    cutoff: '18:30 CET',
    osmEmbedUrl:
      'https://www.openstreetmap.org/export/embed.html?bbox=2.0900%2C41.3000%2C2.1850%2C41.3520&layer=mapnik&marker=41.3264%2C2.1381',
  },
  {
    id: 'bristol',
    name: 'Bristol Hub (Emersons)',
    city: 'Bristol',
    countryCode: 'UK',
    coords: [51.5033, -2.4783],
    address: 'Emersons Green Logistics Park, Bristol BS16',
    cutoff: '17:00 GMT',
    osmEmbedUrl:
      'https://www.openstreetmap.org/export/embed.html?bbox=-2.5300%2C51.4780%2C-2.4250%2C51.5280&layer=mapnik&marker=51.5033%2C-2.4783',
  },
];

// Fictional / Demo shipping tariffs for visualization purposes only
export const SHIPPING_DESTINATIONS: ShippingDestination[] = [
  {
    id: 'lisbon',
    city: 'Lisboa',
    country: { es: 'Portugal', en: 'Portugal' },
    region: 'europe',
    coords: [38.7223, -9.1393],
    baseRateEur: 4.9,
    perKgRateEur: 0.9,
    standardDays: '2–3 días',
    expressDays: '24 h',
    priorityDays: '18 h',
    carrierLabel: 'GLS / CTT Express',
    customsNote: { es: 'Sin aduanas (UE)', en: 'Duty-free (EU)' },
  },
  {
    id: 'paris',
    city: 'París',
    country: { es: 'Francia', en: 'France' },
    region: 'europe',
    coords: [48.8566, 2.3522],
    baseRateEur: 7.4,
    perKgRateEur: 1.4,
    standardDays: '3–4 días',
    expressDays: '48 h',
    priorityDays: '24 h',
    carrierLabel: 'DPD / Colissimo',
    customsNote: { es: 'Sin aduanas (UE)', en: 'Duty-free (EU)' },
  },
  {
    id: 'london',
    city: 'Londres',
    country: { es: 'Reino Unido', en: 'United Kingdom' },
    region: 'europe',
    coords: [51.5072, -0.1276],
    baseRateEur: 10.9,
    perKgRateEur: 2.1,
    standardDays: '4–6 días',
    expressDays: '2–3 días',
    priorityDays: '24 h',
    carrierLabel: 'DHL / Evri',
    customsNote: { es: 'DDP pre-despacho', en: 'DDP pre-cleared' },
  },
  {
    id: 'berlin',
    city: 'Berlín',
    country: { es: 'Alemania', en: 'Germany' },
    region: 'europe',
    coords: [52.52, 13.405],
    baseRateEur: 8.6,
    perKgRateEur: 1.6,
    standardDays: '4–5 días',
    expressDays: '48 h',
    priorityDays: '24–36 h',
    carrierLabel: 'DHL Paket',
    customsNote: { es: 'Sin aduanas (UE)', en: 'Duty-free (EU)' },
  },
  {
    id: 'milan',
    city: 'Milán',
    country: { es: 'Italia', en: 'Italy' },
    region: 'europe',
    coords: [45.4642, 9.19],
    baseRateEur: 8.2,
    perKgRateEur: 1.5,
    standardDays: '3–5 días',
    expressDays: '48 h',
    priorityDays: '24–36 h',
    carrierLabel: 'GLS Italy / BRT',
    customsNote: { es: 'Sin aduanas (UE)', en: 'Duty-free (EU)' },
  },
  {
    id: 'amsterdam',
    city: 'Ámsterdam',
    country: { es: 'Países Bajos', en: 'Netherlands' },
    region: 'europe',
    coords: [52.3676, 4.9041],
    baseRateEur: 8.4,
    perKgRateEur: 1.55,
    standardDays: '3–4 días',
    expressDays: '48 h',
    priorityDays: '24 h',
    carrierLabel: 'PostNL / DPD',
    customsNote: { es: 'Sin aduanas (UE)', en: 'Duty-free (EU)' },
  },
  {
    id: 'newyork',
    city: 'New York',
    country: { es: 'Estados Unidos', en: 'United States' },
    region: 'americas',
    coords: [40.7128, -74.006],
    baseRateEur: 18.5,
    perKgRateEur: 4.9,
    standardDays: '6–9 días',
    expressDays: '3–4 días',
    priorityDays: '48 h',
    carrierLabel: 'FedEx / DHL Express',
    customsNote: { es: 'Despacho electrónico', en: 'Paperless customs' },
  },
  {
    id: 'miami',
    city: 'Miami',
    country: { es: 'Estados Unidos', en: 'United States' },
    region: 'americas',
    coords: [25.7617, -80.1918],
    baseRateEur: 19.9,
    perKgRateEur: 5.2,
    standardDays: '7–10 días',
    expressDays: '3–5 días',
    priorityDays: '48–72 h',
    carrierLabel: 'UPS Worldwide',
    customsNote: { es: 'Despacho electrónico', en: 'Paperless customs' },
  },
  {
    id: 'cdmx',
    city: 'Ciudad de México',
    country: { es: 'México', en: 'Mexico' },
    region: 'americas',
    coords: [19.4326, -99.1332],
    baseRateEur: 24.0,
    perKgRateEur: 6.4,
    standardDays: '8–12 días',
    expressDays: '4–5 días',
    priorityDays: '72 h',
    carrierLabel: 'DHL Express',
    customsNote: { es: 'Arancel estimado en checkout', en: 'Estimated duty at checkout' },
  },
  {
    id: 'buenosaires',
    city: 'Buenos Aires',
    country: { es: 'Argentina', en: 'Argentina' },
    region: 'americas',
    coords: [-34.6037, -58.3816],
    baseRateEur: 29.5,
    perKgRateEur: 7.8,
    standardDays: '10–14 días',
    expressDays: '5–6 días',
    priorityDays: '3–4 días',
    carrierLabel: 'DHL / FedEx Air',
    customsNote: { es: 'Courier simplificado', en: 'Simplified courier clearance' },
  },
  {
    id: 'saopaulo',
    city: 'São Paulo',
    country: { es: 'Brasil', en: 'Brazil' },
    region: 'americas',
    coords: [-23.5505, -46.6333],
    baseRateEur: 27.9,
    perKgRateEur: 7.3,
    standardDays: '9–14 días',
    expressDays: '4–6 días',
    priorityDays: '3–4 días',
    carrierLabel: 'UPS Air / DHL',
    customsNote: { es: 'Gestión documental incluida', en: 'Customs paperwork included' },
  },
  {
    id: 'dubai',
    city: 'Dubái',
    country: { es: 'Emiratos Árabes', en: 'United Arab Emirates' },
    region: 'mena',
    coords: [25.2048, 55.2708],
    baseRateEur: 21.5,
    perKgRateEur: 5.8,
    standardDays: '6–9 días',
    expressDays: '3–4 días',
    priorityDays: '48 h',
    carrierLabel: 'Aramex / DHL',
    customsNote: { es: 'Despacho prioritario', en: 'Priority clearance' },
  },
  {
    id: 'tokyo',
    city: 'Tokio',
    country: { es: 'Japón', en: 'Japan' },
    region: 'apac',
    coords: [35.6762, 139.6503],
    baseRateEur: 26.8,
    perKgRateEur: 6.9,
    standardDays: '8–12 días',
    expressDays: '4–5 días',
    priorityDays: '72 h',
    carrierLabel: 'DHL / FedEx Priority',
    customsNote: { es: 'Factura comercial automática', en: 'Auto commercial invoice' },
  },
  {
    id: 'sydney',
    city: 'Sídney',
    country: { es: 'Australia', en: 'Australia' },
    region: 'apac',
    coords: [-33.8688, 151.2093],
    baseRateEur: 31.2,
    perKgRateEur: 8.1,
    standardDays: '10–15 días',
    expressDays: '5–7 días',
    priorityDays: '3–4 días',
    carrierLabel: 'DHL Express Air',
    customsNote: { es: 'DDP disponible', en: 'DDP available' },
  },
];

export function haversineDistanceKm(
  a: [number, number],
  b: [number, number]
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(b[0] - a[0]);
  const dLon = toRad(b[1] - a[1]);
  const lat1 = toRad(a[0]);
  const lat2 = toRad(b[0]);
  const h =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return Math.round(R * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h)));
}

/** Smoothly curved arc points between two [lat, lng] coordinates for Leaflet polylines */
export function buildCurvedArc(
  start: [number, number],
  end: [number, number],
  segments = 36
): Array<[number, number]> {
  const points: Array<[number, number]> = [];
  const dLat = end[0] - start[0];
  const dLng = end[1] - start[1];
  const dist = Math.sqrt(dLat * dLat + dLng * dLng);
  // Subtle northern arch scaled by distance for visual clarity on Web Mercator
  const arch = Math.min(22, dist * 0.16);

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const lat = start[0] + dLat * t + Math.sin(Math.PI * t) * arch;
    const lng = start[1] + dLng * t;
    points.push([lat, lng]);
  }
  return points;
}
