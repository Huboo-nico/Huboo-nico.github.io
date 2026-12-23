import React, { useEffect, useState } from 'react';
import { Language, QuoteInitialData } from './types';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { PhasesFlow } from './components/PhasesFlow';
import { GlobalShippingMap } from './components/GlobalShippingMap';
import { IntegrationsSection } from './components/IntegrationsSection';
import { Calculator } from './components/Calculator';
import { TrackingDemo } from './components/TrackingDemo';
import { LogisticsNews } from './components/LogisticsNews';
import { PartnerProfile } from './components/PartnerProfile';
import { CaseStudies } from './components/CaseStudies';
import { CtaBanner } from './components/CtaBanner';
import { Footer } from './components/Footer';
import { WhatsAppWidget } from './components/WhatsAppWidget';
import { QuoteModal } from './components/QuoteModal';

export function App() {
  const [currentLang, setCurrentLang] = useState<Language>('es');
  const [isQuoteModalOpen, setIsQuoteModalOpen] = useState(false);
  const [quoteInitialData, setQuoteInitialData] = useState<QuoteInitialData | undefined>(undefined);

  useEffect(() => {
    document.documentElement.lang = currentLang;
    document.title =
      currentLang === 'es' ? 'Huboo - Logística' : 'Huboo - Logistics';
  }, [currentLang]);

  const handleToggleLang = () => {
    setCurrentLang((prev) => (prev === 'es' ? 'en' : 'es'));
  };

  const handleOpenQuoteModal = () => {
    setQuoteInitialData(undefined);
    setIsQuoteModalOpen(true);
  };

  const handleOpenQuoteWithData = (data: QuoteInitialData) => {
    setQuoteInitialData(data);
    setIsQuoteModalOpen(true);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9FC] text-[#14111F]">
      <Header currentLang={currentLang} onToggleLang={handleToggleLang} />

      <main className="flex-1">
        <Hero currentLang={currentLang} onOpenQuoteModal={handleOpenQuoteModal} />
        <PhasesFlow currentLang={currentLang} />
        <GlobalShippingMap
          currentLang={currentLang}
          onRequestRouteQuote={handleOpenQuoteWithData}
        />
        <IntegrationsSection
          currentLang={currentLang}
          onOpenQuoteModal={handleOpenQuoteModal}
        />
        <Calculator
          currentLang={currentLang}
          onOpenQuoteWithData={handleOpenQuoteWithData}
        />
        <TrackingDemo currentLang={currentLang} />
        <LogisticsNews currentLang={currentLang} />
        <PartnerProfile currentLang={currentLang} />
        <CaseStudies currentLang={currentLang} />
        <CtaBanner currentLang={currentLang} />
      </main>

      <Footer currentLang={currentLang} />
      <WhatsAppWidget currentLang={currentLang} />

      <QuoteModal
        isOpen={isQuoteModalOpen}
        onClose={() => setIsQuoteModalOpen(false)}
        currentLang={currentLang}
        initialData={quoteInitialData}
      />
    </div>
  );
}

export default App;
