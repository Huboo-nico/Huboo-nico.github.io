import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { ArrowUpRight, Globe2, Map as MapIcon, Navigation, Plane, Truck } from 'lucide-react';
import { Language, OriginHub, QuoteInitialData, ShippingDestination } from '../types';
import {
  ORIGIN_HUBS,
  SHIPPING_DESTINATIONS,
  buildCurvedArc,
  haversineDistanceKm,
} from '../data/shippingRoutes';

interface GlobalShippingMapProps {
  currentLang: Language;
  onRequestRouteQuote: (data: QuoteInitialData) => void;
}

type ServiceTier = 'standard' | 'express' | 'priority';
type MapStyleMode = 'dark' | 'light';
type ViewMode = 'routes' | 'osm-iframe';

const TILE_URLS: Record<
  MapStyleMode,
  { baseUrl: string; labelsUrl: string; attribution: string }
> = {
  dark: {
    baseUrl:
      'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}',
    labelsUrl:
      'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles &copy; Esri &mdash; Esri, DeLorme, NAVTEQ',
  },
  light: {
    baseUrl:
      'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}',
    labelsUrl:
      'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles &copy; Esri &mdash; Esri, DeLorme, NAVTEQ',
  },
};

export const GlobalShippingMap: React.FC<GlobalShippingMapProps> = ({
  currentLang,
  onRequestRouteQuote,
}) => {
  const [selectedHubId, setSelectedHubId] = useState<OriginHub['id']>('madrid');
  const [selectedDestId, setSelectedDestId] = useState<string>('newyork');
  const [weightKg, setWeightKg] = useState<number>(2);
  const [serviceTier, setServiceTier] = useState<ServiceTier>('express');
  const [mapStyle, setMapStyle] = useState<MapStyleMode>('dark');
  const [viewMode, setViewMode] = useState<ViewMode>('routes');

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const labelLayerRef = useRef<L.TileLayer | null>(null);
  const overlayLayerRef = useRef<L.LayerGroup | null>(null);
  const hasFramedInitialRef = useRef<boolean>(false);

  const originHub = useMemo(
    () => ORIGIN_HUBS.find((h) => h.id === selectedHubId) ?? ORIGIN_HUBS[0],
    [selectedHubId]
  );

  const selectedDest = useMemo<ShippingDestination>(
    () => SHIPPING_DESTINATIONS.find((d) => d.id === selectedDestId) ?? SHIPPING_DESTINATIONS[0],
    [selectedDestId]
  );

  const distanceKm = useMemo(
    () => haversineDistanceKm(originHub.coords, selectedDest.coords),
    [originHub, selectedDest]
  );

  const computedTariff = useMemo(() => {
    const tierMultiplier = serviceTier === 'standard' ? 1 : serviceTier === 'express' ? 1.55 : 2.35;
    const hubDiscount =
      originHub.id === 'bristol' && selectedDest.id === 'london'
        ? 0.58
        : originHub.id === 'barcelona' && (selectedDest.id === 'paris' || selectedDest.id === 'milan')
          ? 0.88
          : 1;

    const rawPrice =
      (selectedDest.baseRateEur + Math.max(0, weightKg - 0.5) * selectedDest.perKgRateEur) *
      tierMultiplier *
      hubDiscount;

    const transit =
      serviceTier === 'standard'
        ? selectedDest.standardDays
        : serviceTier === 'express'
          ? selectedDest.expressDays
          : selectedDest.priorityDays;

    const co2Kg = Number(((distanceKm * 0.00018 * Math.max(weightKg, 0.5)) * (serviceTier === 'standard' ? 0.65 : 1.1)).toFixed(2));

    return {
      priceEur: rawPrice.toFixed(2),
      transit,
      co2Kg: co2Kg.toFixed(2),
    };
  }, [originHub, selectedDest, serviceTier, weightKg, distanceKm]);

  // Initialize Leaflet map instance with ResizeObserver to prevent 0x0 NaN projections
  useEffect(() => {
    if (viewMode !== 'routes') return;
    const container = mapContainerRef.current;
    if (!container) return;

    hasFramedInitialRef.current = false;

    const map = L.map(container, {
      center: [28, -10],
      zoom: 2,
      minZoom: 2,
      maxZoom: 10,
      worldCopyJump: true,
      scrollWheelZoom: false,
      zoomAnimation: true,
    });

    overlayLayerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    const resizeObserver = new ResizeObserver(() => {
      if (mapRef.current && mapRef.current.getContainer()?.isConnected) {
        mapRef.current.invalidateSize({ animate: false });
      }
    });
    resizeObserver.observe(container);

    const rafId = window.requestAnimationFrame(() => {
      if (mapRef.current && mapRef.current.getContainer()?.isConnected) {
        mapRef.current.invalidateSize({ animate: false });
      }
    });

    return () => {
      window.cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      if (mapRef.current) {
        mapRef.current.stop();
        mapRef.current.remove();
        mapRef.current = null;
        tileLayerRef.current = null;
        labelLayerRef.current = null;
        overlayLayerRef.current = null;
      }
    };
  }, [viewMode]);

  // Update base + reference label tile layers dynamically (zero API key required)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || viewMode !== 'routes') return;
    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
      tileLayerRef.current = null;
    }
    if (labelLayerRef.current) {
      map.removeLayer(labelLayerRef.current);
      labelLayerRef.current = null;
    }
    const tileConfig = TILE_URLS[mapStyle];
    tileLayerRef.current = L.tileLayer(tileConfig.baseUrl, {
      attribution: tileConfig.attribution,
      maxZoom: 16,
    }).addTo(map);
    labelLayerRef.current = L.tileLayer(tileConfig.labelsUrl, {
      maxZoom: 16,
      pane: 'overlayPane',
      opacity: mapStyle === 'dark' ? 0.85 : 0.9,
    }).addTo(map);
  }, [mapStyle, viewMode]);

  // Draw curved routes & markers when selection changes
  useEffect(() => {
    const map = mapRef.current;
    const layer = overlayLayerRef.current;
    if (!map || !layer || viewMode !== 'routes') return;

    layer.clearLayers();

    // Draw inactive arcs first
    SHIPPING_DESTINATIONS.forEach((dest) => {
      const isSelected = dest.id === selectedDest.id;
      if (isSelected) return;

      const arc = buildCurvedArc(originHub.coords, dest.coords);
      L.polyline(arc, {
        color: mapStyle === 'dark' ? '#8A76D6' : '#6B4CBB',
        weight: 1.4,
        opacity: mapStyle === 'dark' ? 0.34 : 0.28,
        interactive: false,
      }).addTo(layer);
    });

    // Draw active glowing animated arc
    const activeArc = buildCurvedArc(originHub.coords, selectedDest.coords);
    L.polyline(activeArc, {
      color: mapStyle === 'dark' ? '#6CE5E8' : '#0B8C91',
      weight: 5,
      opacity: 0.22,
      interactive: false,
    }).addTo(layer);

    L.polyline(activeArc, {
      color: mapStyle === 'dark' ? '#6CE5E8' : '#0B8C91',
      weight: 2.5,
      opacity: 0.95,
      className: 'huboo-route-active',
      interactive: false,
    }).addTo(layer);

    // Origin Hub marker
    const hubIcon = L.divIcon({
      className: '',
      html: '<div class="huboo-hub-marker"></div>',
      iconSize: [18, 18],
      iconAnchor: [9, 9],
    });
    L.marker(originHub.coords, { icon: hubIcon, zIndexOffset: 500 })
      .bindTooltip(`${originHub.name} · Origin`, {
        direction: 'top',
        offset: [0, -10],
        className: 'huboo-map-tooltip',
      })
      .addTo(layer);

    // Destination markers
    SHIPPING_DESTINATIONS.forEach((dest) => {
      const isSelected = dest.id === selectedDest.id;
      const markerIcon = L.divIcon({
        className: '',
        html: `<div class="huboo-dest-marker ${isSelected ? 'is-selected' : ''}"></div>`,
        iconSize: [12, 12],
        iconAnchor: [6, 6],
      });

      const marker = L.marker(dest.coords, {
        icon: markerIcon,
        zIndexOffset: isSelected ? 400 : 100,
      })
        .bindTooltip(
          `${dest.city}, ${dest.country[currentLang]} · €${dest.baseRateEur.toFixed(2)}+`,
          {
            direction: 'top',
            offset: [0, -8],
            className: 'huboo-map-tooltip',
          }
        )
        .on('click', () => {
          setSelectedDestId(dest.id);
        });

      marker.addTo(layer);
    });

    // Safely frame origin and selected destination without triggering Leaflet NaN flyTo frames
    const [oLat, oLng] = originHub.coords;
    const [dLat, dLng] = selectedDest.coords;
    const coordsValid =
      Number.isFinite(oLat) &&
      Number.isFinite(oLng) &&
      Number.isFinite(dLat) &&
      Number.isFinite(dLng);

    if (!coordsValid || !map.getContainer()?.isConnected) return;

    const frameMap = () => {
      if (!mapRef.current || mapRef.current !== map || !map.getContainer()?.isConnected) return;
      map.invalidateSize({ animate: false });
      const size = map.getSize();
      if (!Number.isFinite(size.x) || !Number.isFinite(size.y) || size.x < 40 || size.y < 40) {
        return;
      }

      const bounds = L.latLngBounds([originHub.coords, selectedDest.coords]);
      if (!bounds.isValid()) return;

      const padX = Math.min(48, Math.floor(size.x / 6));
      const padY = Math.min(48, Math.floor(size.y / 6));
      const maxZoom = selectedDest.region === 'europe' ? 5 : 4;

      map.stop();
      map.fitBounds(bounds, {
        padding: [padY, padX],
        maxZoom,
        animate: hasFramedInitialRef.current,
        duration: 0.45,
      });
      hasFramedInitialRef.current = true;
    };

    const rafId = window.requestAnimationFrame(frameMap);
    return () => window.cancelAnimationFrame(rafId);
  }, [originHub, selectedDest, mapStyle, currentLang, viewMode]);

  const labels = currentLang === 'es'
    ? {
        kicker: 'Red global open-source',
        title: 'Enviamos a todo el mundo desde tus hubs europeos',
        subtitle:
          'Explora rutas reales sobre cartografía OpenStreetMap interactiva y estima tarifas orientativas de demostración según destino, peso y velocidad.',
        disclaimer: 'Tarifas ficticias de demostración · Sujetas a volumen real',
        tabRoutes: 'Mapa de rutas',
        tabOsm: 'Iframe OpenStreetMap',
        styleDark: 'Atlas oscuro',
        styleLight: 'Atlas claro',
        originLabel: 'Hub de salida',
        destLabel: 'Destino',
        weightLabel: 'Peso del paquete',
        serviceLabel: 'Modalidad',
        tiers: {
          standard: 'Estándar',
          express: 'Express aéreo',
          priority: 'Prioritario',
        },
        demoPrice: 'Tarifa ficticia estimada',
        transit: 'Tránsito estimado',
        distance: 'Distancia aérea',
        co2: 'Huella estimada',
        customs: 'Aduanas',
        carrier: 'Red partner',
        cta: 'Pedir tarifa real para esta ruta',
        osmHint: 'Vista embebida directa de OpenStreetMap centrada en las coordenadas del hub seleccionado.',
      }
    : {
        kicker: 'Open-source global network',
        title: 'We ship worldwide from your European hubs',
        subtitle:
          'Explore live shipping arcs on interactive OpenStreetMap cartography and preview illustrative demo rates by destination, parcel weight, and speed.',
        disclaimer: 'Fictional demo tariffs · Subject to actual volume',
        tabRoutes: 'Route atlas',
        tabOsm: 'OpenStreetMap iframe',
        styleDark: 'Dark atlas',
        styleLight: 'Light atlas',
        originLabel: 'Origin hub',
        destLabel: 'Destination',
        weightLabel: 'Parcel weight',
        serviceLabel: 'Service tier',
        tiers: {
          standard: 'Standard',
          express: 'Air Express',
          priority: 'Priority',
        },
        demoPrice: 'Fictional demo rate',
        transit: 'Est. transit',
        distance: 'Air distance',
        co2: 'Est. CO₂',
        customs: 'Customs',
        carrier: 'Partner carrier',
        cta: 'Request real quote for route',
        osmHint: 'Direct open-source OpenStreetMap iframe centered on the selected hub coordinates.',
      };

  const quickRegions = SHIPPING_DESTINATIONS;

  return (
    <section id="mapa-global" className="bg-[#0D0A1A] text-[#F5F3FA] py-20 lg:py-28">
      <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-8">
        {/* Section header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
          <div className="max-w-2xl space-y-3">
            <p className="text-xs font-medium text-[#6CE5E8] tracking-wide">
              {labels.kicker}
              <span aria-hidden="true"> · </span>
              <span>{labels.disclaimer}</span>
            </p>
            <h2 className="text-3xl sm:text-5xl font-bold tracking-tight leading-[1.08] text-balance text-white">
              {labels.title}
            </h2>
            <p className="text-base text-white/70 leading-relaxed max-w-xl">
              {labels.subtitle}
            </p>
          </div>

          {/* Interactive segmented mode switch */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="inline-flex p-1 rounded-xl bg-white/6 border border-white/10">
              <button
                type="button"
                onClick={() => setViewMode('routes')}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                  viewMode === 'routes'
                    ? 'bg-[#6B4CBB] text-white'
                    : 'text-white/70 hover:text-white'
                }`}
              >
                <Globe2 className="w-3.5 h-3.5" />
                <span>{labels.tabRoutes}</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('osm-iframe')}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                  viewMode === 'osm-iframe'
                    ? 'bg-[#6B4CBB] text-white'
                    : 'text-white/70 hover:text-white'
                }`}
              >
                <MapIcon className="w-3.5 h-3.5" />
                <span>{labels.tabOsm}</span>
              </button>
            </div>

            {viewMode === 'routes' && (
              <div className="inline-flex p-1 rounded-xl bg-white/6 border border-white/10">
                <button
                  type="button"
                  onClick={() => setMapStyle('dark')}
                  className={`px-3 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    mapStyle === 'dark' ? 'bg-white/15 text-white' : 'text-white/60 hover:text-white'
                  }`}
                >
                  {labels.styleDark}
                </button>
                <button
                  type="button"
                  onClick={() => setMapStyle('light')}
                  className={`px-3 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    mapStyle === 'light' ? 'bg-white/15 text-white' : 'text-white/60 hover:text-white'
                  }`}
                >
                  {labels.styleLight}
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Origin Hub selector row */}
        <div className="flex flex-wrap items-center gap-2 pb-5 mb-6 border-b border-white/10">
          <span className="text-xs font-medium text-white/55 mr-2">{labels.originLabel}:</span>
          {ORIGIN_HUBS.map((hub) => {
            const active = hub.id === selectedHubId;
            return (
              <button
                key={hub.id}
                type="button"
                onClick={() => setSelectedHubId(hub.id)}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 border ${
                  active
                    ? 'bg-white text-[#0D0A1A] border-white'
                    : 'bg-transparent text-white/75 border-white/15 hover:border-white/40 hover:text-white'
                }`}
              >
                {hub.city} ({hub.countryCode}) · {hub.cutoff}
              </button>
            );
          })}
        </div>

        {/* Main 2-column grid: Map Viewport + Rate Inspector */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Left: Open-source interactive map or direct OpenStreetMap iframe */}
          <div className="lg:col-span-8 flex flex-col">
            <div className="relative rounded-2xl overflow-hidden border border-white/12 bg-[#140F28] h-[440px] sm:h-[520px] lg:h-full lg:min-h-[540px]">
              {viewMode === 'routes' ? (
                <div ref={mapContainerRef} className="w-full h-full" />
              ) : (
                <div className="w-full h-full flex flex-col">
                  <iframe
                    title={`${originHub.name} OpenStreetMap`}
                    src={originHub.osmEmbedUrl}
                    className="w-full flex-1 border-0"
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                  />
                  <div className="px-4 py-3 bg-[#140F28] border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs text-white/70">
                    <span>{labels.osmHint}</span>
                    <span className="font-mono text-[#6CE5E8]">
                      {originHub.coords[0].toFixed(4)}, {originHub.coords[1].toFixed(4)}
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right: Live fictional shipping tariff card */}
          <div className="lg:col-span-4 rounded-2xl bg-[#16112B] border border-white/10 p-6 flex flex-col justify-between gap-6">
            <div className="space-y-5">
              {/* Destination picker */}
              <div>
                <label
                  htmlFor="dest-select"
                  className="text-xs font-medium text-white/60 block mb-2"
                >
                  {labels.destLabel}
                </label>
                <select
                  id="dest-select"
                  value={selectedDestId}
                  onChange={(e) => setSelectedDestId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#0D0A1A] border border-white/15 text-sm font-semibold text-white focus:border-[#6CE5E8] focus:outline-none"
                >
                  {quickRegions.map((dest) => (
                    <option key={dest.id} value={dest.id}>
                      {dest.city}, {dest.country[currentLang]}
                    </option>
                  ))}
                </select>
              </div>

              {/* Weight slider */}
              <div>
                <div className="flex items-center justify-between text-xs mb-2">
                  <label htmlFor="weight-range" className="font-medium text-white/60">
                    {labels.weightLabel}
                  </label>
                  <span className="font-mono tabular text-white font-semibold">
                    {weightKg.toFixed(1)} kg
                  </span>
                </div>
                <input
                  id="weight-range"
                  type="range"
                  min={0.5}
                  max={25}
                  step={0.5}
                  value={weightKg}
                  onChange={(e) => setWeightKg(Number(e.target.value))}
                  className="w-full huboo-range"
                />
                <div className="flex justify-between text-[11px] font-mono text-white/40 mt-1.5">
                  <span>0.5 kg</span>
                  <span>12 kg</span>
                  <span>25 kg</span>
                </div>
              </div>

              {/* Service tier segmented buttons */}
              <div>
                <span className="text-xs font-medium text-white/60 block mb-2">
                  {labels.serviceLabel}
                </span>
                <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#0D0A1A] border border-white/10">
                  {(['standard', 'express', 'priority'] as ServiceTier[]).map((tier) => (
                    <button
                      key={tier}
                      type="button"
                      onClick={() => setServiceTier(tier)}
                      className={`py-2 px-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap truncate ${
                        serviceTier === tier
                          ? 'bg-[#6B4CBB] text-white'
                          : 'text-white/60 hover:text-white'
                      }`}
                    >
                      {labels.tiers[tier]}
                    </button>
                  ))}
                </div>
              </div>

              {/* Price readout */}
              <div className="pt-5 border-t border-white/10">
                <div className="flex items-center justify-between text-xs text-white/60 mb-1">
                  <span>{labels.demoPrice}</span>
                  <span className="text-[#6CE5E8] flex items-center gap-1 font-medium">
                    {serviceTier === 'standard' ? (
                      <Truck className="w-3.5 h-3.5" />
                    ) : (
                      <Plane className="w-3.5 h-3.5" />
                    )}
                    {originHub.city} → {selectedDest.city}
                  </span>
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="text-4xl font-display font-bold font-mono tabular text-white tracking-tight">
                    €{computedTariff.priceEur}
                  </span>
                  <span className="text-xs text-white/50">
                    / {weightKg.toFixed(1)} kg
                  </span>
                </div>
              </div>

              {/* Spec rows separated by clean hairlines */}
              <dl className="divide-y divide-white/8 text-xs">
                <div className="py-2.5 flex items-center justify-between gap-3">
                  <dt className="text-white/55">{labels.transit}</dt>
                  <dd className="font-mono tabular text-white font-medium">{computedTariff.transit}</dd>
                </div>
                <div className="py-2.5 flex items-center justify-between gap-3">
                  <dt className="text-white/55">{labels.distance}</dt>
                  <dd className="font-mono tabular text-white font-medium">
                    {distanceKm.toLocaleString(currentLang === 'es' ? 'es-ES' : 'en-US')} km
                  </dd>
                </div>
                <div className="py-2.5 flex items-center justify-between gap-3">
                  <dt className="text-white/55">{labels.carrier}</dt>
                  <dd className="text-white font-medium">{selectedDest.carrierLabel}</dd>
                </div>
                <div className="py-2.5 flex items-center justify-between gap-3">
                  <dt className="text-white/55">{labels.customs}</dt>
                  <dd className="text-white/85">{selectedDest.customsNote[currentLang]}</dd>
                </div>
                <div className="py-2.5 flex items-center justify-between gap-3">
                  <dt className="text-white/55">{labels.co2}</dt>
                  <dd className="font-mono tabular text-[#6CE5E8]">{computedTariff.co2Kg} kg CO₂e</dd>
                </div>
              </dl>
            </div>

            <button
              type="button"
              onClick={() =>
                onRequestRouteQuote({
                  dest: `${selectedDest.city}, ${selectedDest.country[currentLang]}`,
                  routeNote: `${originHub.city} → ${selectedDest.city} · ${weightKg.toFixed(1)} kg · ${labels.tiers[serviceTier]} (ref. demo €${computedTariff.priceEur})`,
                })
              }
              className="w-full py-3.5 px-5 rounded-xl bg-[#6CE5E8] hover:bg-white text-[#0D0A1A] font-semibold text-sm transition-colors flex items-center justify-center gap-2 whitespace-nowrap"
            >
              <Navigation className="w-4 h-4" />
              <span>{labels.cta}</span>
              <ArrowUpRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Quiet destination jump bar */}
        <div className="mt-6 flex flex-wrap gap-2">
          {SHIPPING_DESTINATIONS.map((dest) => {
            const active = dest.id === selectedDest.id;
            return (
              <button
                key={dest.id}
                type="button"
                onClick={() => {
                  setSelectedDestId(dest.id);
                  if (viewMode !== 'routes') setViewMode('routes');
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#6B4CBB] text-white'
                    : 'text-white/60 hover:text-white hover:bg-white/8'
                }`}
              >
                {dest.city}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};
