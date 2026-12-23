import { Integration, LiveActivity, CaseStudy } from '../types';

export const INTEGRATIONS: Integration[] = [
  {
    id: 'shopify',
    name: 'Shopify & Shopify Plus',
    category: 'ecommerce',
    description: {
      es: 'Sincronización bidireccional automática: pedidos, stock unitario y números de tracking al instante.',
      en: 'Automated two-way sync: orders, unit-level inventory, and tracking numbers in real time.',
    },
    label: { es: 'App 1-Click', en: '1-Click App' },
    timeToSetup: { es: '5 min', en: '5 min' },
    popular: true,
  },
  {
    id: 'woocommerce',
    name: 'WooCommerce',
    category: 'ecommerce',
    description: {
      es: 'Integración nativa mediante API REST para WordPress con actualización de estado y albaranes.',
      en: 'Native REST API integration for WordPress stores with live status updates and packing slips.',
    },
    label: { es: 'Plugin oficial', en: 'Official plugin' },
    timeToSetup: { es: '10 min', en: '10 min' },
    popular: true,
  },
  {
    id: 'tiktok',
    name: 'TikTok Shop',
    category: 'social',
    description: {
      es: 'Fulfillment de alta velocidad para ventas en directo y video feed con etiquetas automáticas.',
      en: 'High-speed fulfillment for live shopping bursts and video feeds with automated carrier labels.',
    },
    label: { es: 'Verificado', en: 'Verified' },
    timeToSetup: { es: '15 min', en: '15 min' },
    popular: true,
  },
  {
    id: 'amazon',
    name: 'Amazon FBM & Seller Central',
    category: 'marketplace',
    description: {
      es: 'Cumplimiento estricto de los SLAs de entrega de Amazon para mantener tus métricas impecables.',
      en: 'Strict adherence to Amazon seller fulfillment SLAs to keep account performance metrics healthy.',
    },
    label: { es: 'SP-API certificado', en: 'SP-API certified' },
    timeToSetup: { es: '15 min', en: '15 min' },
    popular: true,
  },
  {
    id: 'miravia',
    name: 'Miravia',
    category: 'marketplace',
    description: {
      es: 'Conexión automatizada con el marketplace líder en España para moda, belleza y lifestyle.',
      en: 'Automated connection to Spain’s fast-growing marketplace for fashion, beauty, and lifestyle.',
    },
    label: { es: 'API directa', en: 'Direct API' },
    timeToSetup: { es: '15 min', en: '15 min' },
  },
  {
    id: 'prestashop',
    name: 'PrestaShop',
    category: 'ecommerce',
    description: {
      es: 'Módulo probado para tiendas PrestaShop 1.7 y 8.x con gestión multitienda y múltiples almacenes.',
      en: 'Proven module for PrestaShop 1.7 and 8.x supporting multi-store and multi-warehouse setups.',
    },
    label: { es: 'Módulo 8.x', en: '8.x module' },
    timeToSetup: { es: '15 min', en: '15 min' },
  },
  {
    id: 'magento',
    name: 'Adobe Commerce (Magento)',
    category: 'ecommerce',
    description: {
      es: 'Conector para grandes catálogos y arquitecturas headless / B2B con altos picos de tráfico.',
      en: 'Connector built for large catalogs and headless / B2B architectures handling peak traffic.',
    },
    label: { es: 'Enterprise', en: 'Enterprise' },
    timeToSetup: { es: '30 min', en: '30 min' },
  },
  {
    id: 'bigcommerce',
    name: 'BigCommerce',
    category: 'ecommerce',
    description: {
      es: 'Integración en la nube para marcas internacionales con reglas de enrutamiento avanzadas.',
      en: 'Cloud sync for cross-border brands leveraging intelligent multi-hub routing rules.',
    },
    label: { es: 'Cloud sync', en: 'Cloud sync' },
    timeToSetup: { es: '10 min', en: '10 min' },
  },
  {
    id: 'holded',
    name: 'Holded ERP',
    category: 'erp',
    description: {
      es: 'Sincronización contable de facturas, albaranes de salida e inventario valorado en España.',
      en: 'Accounting sync for invoices, dispatch notes, and valued inventory across Spain.',
    },
    label: { es: 'Conector ERP', en: 'ERP connector' },
    timeToSetup: { es: '20 min', en: '20 min' },
  },
  {
    id: 'instagram',
    name: 'Meta / Instagram Shopping',
    category: 'social',
    description: {
      es: 'Gestión unificada de pedidos nacidos en Reels, Stories y catálogos de Facebook.',
      en: 'Unified order capture for purchases triggered across Instagram Reels, Stories, and Meta catalogs.',
    },
    label: { es: 'Meta Graph', en: 'Meta Graph' },
    timeToSetup: { es: '10 min', en: '10 min' },
  },
];

export const INITIAL_LIVE_ACTIVITIES: LiveActivity[] = [
  {
    id: '1',
    channel: 'Shopify',
    orderNumber: '#HB-MAD-9812',
    itemCount: 2,
    statusKey: 'shipped',
    carrier: 'GLS Express 24h',
    minutesAgo: 1,
  },
  {
    id: '2',
    channel: 'WooCommerce',
    orderNumber: '#HB-BCN-4019',
    itemCount: 1,
    statusKey: 'synced',
    carrier: 'SEUR Standard',
    minutesAgo: 3,
  },
  {
    id: '3',
    channel: 'TikTok Shop',
    orderNumber: '#HB-MAD-8830',
    itemCount: 3,
    statusKey: 'outForDelivery',
    carrier: 'Correos Express',
    minutesAgo: 5,
  },
  {
    id: '4',
    channel: 'Amazon FBM',
    orderNumber: '#HB-BCN-7124',
    itemCount: 1,
    statusKey: 'packed',
    carrier: 'Paack Next-Day',
    minutesAgo: 8,
  },
];

export const CASE_STUDIES: CaseStudy[] = [
  {
    brand: 'Nórdic Essentials',
    category: {
      es: 'Cosmética y cuidado personal',
      en: 'Skincare & personal care',
    },
    metric: '4.8×',
    metricLabel: {
      es: 'Crecimiento de ventas en 6 meses',
      en: 'Sales growth within 6 months',
    },
    quote: {
      es: 'Pasamos de empaquetar cajas hasta las dos de la madrugada a delegar todo en el Hub de Huboo. Hoy despachamos más de 3.500 pedidos mensuales sin fallos de inventario.',
      en: 'We went from packing boxes at 2 a.m. to delegating our entire fulfillment flow to Huboo. We now ship 3,500+ monthly orders with accurate real-time inventory.',
    },
    author: 'Elena Vázquez',
    role: { es: 'Co-fundadora y COO', en: 'Co-founder & COO' },
    growth: { es: '+380% volumen', en: '+380% volume' },
  },
  {
    brand: 'Urban Apparel Club',
    category: {
      es: 'Moda y accesorios D2C',
      en: 'D2C apparel & accessories',
    },
    metric: '0.01%',
    metricLabel: {
      es: 'Tasa de incidencias de picking',
      en: 'Picking discrepancy rate',
    },
    quote: {
      es: 'La personalización del unboxing era innegociable: tarjetas firmadas y pegatinas propias. El equipo asignado de Huboo lo ejecutó con precisión desde el primer día.',
      en: 'Custom unboxing was non-negotiable for us: signed thank-you cards and branded seals. Our dedicated Huboo team executed it consistently from day one.',
    },
    author: 'Marc Serra',
    role: { es: 'Director de Operaciones', en: 'Head of Operations' },
    growth: { es: '18 h/sem ahorradas', en: '18 hrs/wk saved' },
  },
  {
    brand: 'FitSupps Nutrition',
    category: {
      es: 'Nutrición deportiva',
      en: 'Sports nutrition',
    },
    metric: '24 h',
    metricLabel: {
      es: 'Plazo medio en Península',
      en: 'Avg. Iberian delivery window',
    },
    quote: {
      es: 'Redujimos nuestros costes de envío un 26% gracias a las tarifas consolidadas de Huboo con SEUR y GLS. Nuestros clientes reciben antes y las reseñas crecieron.',
      en: 'We cut parcel shipping spend by 26% through Huboo’s consolidated SEUR and GLS carrier rates. Faster deliveries lifted post-purchase ratings immediately.',
    },
    author: 'Carlos Medina',
    role: { es: 'Fundador', en: 'Founder' },
    growth: { es: '-26% coste envío', en: '-26% parcel cost' },
  },
];
