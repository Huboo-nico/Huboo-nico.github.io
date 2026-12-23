import React, { useEffect, useState } from 'react';
import { Check, Truck } from 'lucide-react';
import { INITIAL_LIVE_ACTIVITIES } from '../data/integrations';
import { Language, LiveActivity } from '../types';
import { translations } from '../data/translations';

interface LiveHubPreviewProps {
  currentLang: Language;
}

export const LiveHubPreview: React.FC<LiveHubPreviewProps> = ({ currentLang }) => {
  const t = translations[currentLang].livePreview;
  const [activities, setActivities] = useState<LiveActivity[]>(INITIAL_LIVE_ACTIVITIES);
  const [ordersToday, setOrdersToday] = useState(1482);
  const [flash, setFlash] = useState(false);

  useEffect(() => {
    let flashTimeout: number | undefined;
    const interval = window.setInterval(() => {
      setOrdersToday((prev) => prev + 1);
      setFlash(true);

      const carriers = ['GLS Express', 'SEUR 24h', 'Correos Express', 'Paack Next-Day', 'DHL Parcel'];
      const channels = ['Shopify', 'WooCommerce', 'TikTok Shop', 'Amazon FBM', 'Miravia'];
      const statuses: LiveActivity['statusKey'][] = ['shipped', 'packed', 'outForDelivery', 'synced'];
      const hubCode = Math.random() > 0.45 ? 'MAD' : 'BCN';

      const next: LiveActivity = {
        id: String(Date.now()),
        channel: channels[Math.floor(Math.random() * channels.length)],
        orderNumber: `#HB-${hubCode}-${Math.floor(1000 + Math.random() * 9000)}`,
        itemCount: Math.floor(1 + Math.random() * 3),
        statusKey: statuses[Math.floor(Math.random() * statuses.length)],
        carrier: carriers[Math.floor(Math.random() * carriers.length)],
        minutesAgo: 0,
      };

      setActivities((prev) => [next, ...prev.slice(0, 3)]);
      window.clearTimeout(flashTimeout);
      flashTimeout = window.setTimeout(() => setFlash(false), 600);
    }, 9500);

    return () => {
      window.clearInterval(interval);
      window.clearTimeout(flashTimeout);
    };
  }, []);

  return (
    <div className="rounded-2xl bg-[#130E26]/88 backdrop-blur-xl border border-white/12 p-6 text-white h-full flex flex-col justify-between gap-6">
      <div className="space-y-5">
        {/* Top quiet metadata header */}
        <div className="flex items-center justify-between gap-3 pb-4 border-b border-white/10 text-xs text-white/65">
          <span className="font-medium truncate">{t.hubTitle}</span>
          <span className="font-mono text-[#6CE5E8] whitespace-nowrap shrink-0">
            {t.cutoffLabel}
          </span>
        </div>

        {/* Main figure */}
        <div>
          <p className="text-xs text-white/60 mb-1">{t.ordersToday}</p>
          <div className="flex items-baseline justify-between gap-4">
            <span
              className={`font-display font-mono tabular text-4xl sm:text-5xl font-bold tracking-tight transition-colors duration-200 ${
                flash ? 'text-[#6CE5E8]' : 'text-white'
              }`}
            >
              {ordersToday.toLocaleString(currentLang === 'es' ? 'es-ES' : 'en-US')}
            </span>
            <span className="text-xs font-medium text-[#6CE5E8] whitespace-nowrap">
              {t.throughputNote}
            </span>
          </div>

          {/* Crisp minimal sparkline */}
          <svg
            className="w-full h-10 mt-4 text-[#6CE5E8]"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            viewBox="0 0 280 40"
            aria-hidden="true"
          >
            <polyline
              points="0,33 34,27 68,31 102,18 136,22 170,11 204,16 238,7 274,10"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle className="fill-[#6CE5E8]" cx="274" cy="10" r="3" />
          </svg>
        </div>

        {/* Dispatch feed */}
        <div className="space-y-1">
          <p className="text-xs text-white/50 pb-2">{t.feedTitle}</p>
          <div className="divide-y divide-white/8">
            {activities.map((item) => (
              <div
                key={item.id}
                className="py-3 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Truck className="w-4 h-4 text-[#A993EA] shrink-0" />
                  <div className="min-w-0">
                    <div className="text-xs text-white font-medium flex items-center gap-1.5 truncate">
                      <span className="font-mono">{item.orderNumber}</span>
                      <span className="text-white/35" aria-hidden="true">·</span>
                      <span className="text-white/75">{item.channel}</span>
                    </div>
                    <p className="text-[11px] text-white/50 truncate">
                      {item.carrier} ·{' '}
                      {item.minutesAgo === 0 ? t.justNow : `${item.minutesAgo} ${t.minAgo}`}
                    </p>
                  </div>
                </div>

                <span className="inline-flex items-center gap-1 text-xs font-medium text-[#6CE5E8] whitespace-nowrap shrink-0">
                  <Check className="w-3.5 h-3.5" />
                  <span>{t.statuses[item.statusKey]}</span>
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="pt-4 border-t border-white/10 flex items-center justify-between text-xs text-white/60">
        <span>{t.deliveryLabel}</span>
        <span className="font-mono text-white/80">MAD · BCN · BRS</span>
      </div>
    </div>
  );
};
