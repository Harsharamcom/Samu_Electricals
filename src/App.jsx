import React, { useEffect, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { copy } from './data/i18n';
import { auth, isFirebaseConfigured } from './services/firebase';
import {
  DEFAULT_STORE_SETTINGS,
  subscribeStoreSettings,
  getUserProfile,
  checkAdminAccess,
} from './services/storeService';
import { subscribeCatalog } from './services/catalogService';
import {
  categories as defaultCategories,
  products as defaultProducts,
  brands as defaultBrands,
} from './data/catalog';
import { SeoSchema } from './components/SeoSchema';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { CatalogSection } from './components/CatalogSection';
import { ChecklistPlanner } from './components/ChecklistPlanner';
import { BrandsSolutionsAbout } from './components/BrandsSolutionsAbout';
import { EnquiryAndContact } from './components/EnquiryAndContact';
import { AdminPage } from './components/AdminPage';
import { AccountPage } from './components/AccountPage';
import {
  QuoteBasketSheet,
  ProductSpecModal,
  LegalModal,
  Footer,
  MobileActionBar,
} from './components/Overlays';

function resolveRoute() {
  const h = window.location.hash;
  if (h === '#admin') return 'admin';
  if (h === '#account') return 'account';
  return 'site';
}

export default function App() {
  const [route, setRoute] = useState(resolveRoute);
  const [storeSettings, setStoreSettings] = useState(DEFAULT_STORE_SETTINGS);
  const [catalog, setCatalog] = useState({
    categories: defaultCategories,
    products: defaultProducts,
    brands: defaultBrands,
    categoriesSeeded: false,
    productsSeeded: false,
    brandsSeeded: false,
  });
  const [currentUser, setCurrentUser] = useState(null);
  const [userProfile, setUserProfile] = useState(null);
  const [isAdminUser, setIsAdminUser] = useState(false);
  const [lang, setLang] = useState('en');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [basket, setBasket] = useState([]);
  const [basketOpen, setBasketOpen] = useState(false);
  const [viewingProduct, setViewingProduct] = useState(null);
  const [legalType, setLegalType] = useState(null);
  const [prefill, setPrefill] = useState(null);

  useEffect(() => {
    const syncHash = () => setRoute(resolveRoute());
    window.addEventListener('hashchange', syncHash);
    return () => window.removeEventListener('hashchange', syncHash);
  }, []);

  useEffect(() => subscribeStoreSettings(setStoreSettings), []);
  useEffect(() => subscribeCatalog(setCatalog), []);

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) return undefined;
    return onAuthStateChanged(auth, async (u) => {
      setCurrentUser(u);
      if (u) {
        const [prof, adminOk] = await Promise.all([
          getUserProfile(u.uid),
          checkAdminAccess(u.uid),
        ]);
        setUserProfile(prof);
        setIsAdminUser(adminOk);
      } else {
        setUserProfile(null);
        setIsAdminUser(false);
      }
    });
  }, []);

  const openAdmin = () => {
    window.location.hash = 'admin';
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const openAccount = () => {
    window.location.hash = 'account';
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const backToSite = () => {
    window.location.hash = '';
    setRoute('site');
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  if (route === 'admin') {
    return <AdminPage storeSettings={storeSettings} catalog={catalog} onBack={backToSite} />;
  }

  if (route === 'account') {
    return (
      <AccountPage
        user={currentUser}
        userProfile={userProfile}
        isAdminUser={isAdminUser}
        onOpenAdmin={openAdmin}
        onProfileUpdated={setUserProfile}
        onBack={backToSite}
        onStartEnquiry={() => {
          window.location.hash = '';
          setRoute('site');
          window.setTimeout(() => {
            const el = document.getElementById('enquiry');
            if (el) el.scrollIntoView({ behavior: 'smooth' });
          }, 50);
        }}
      />
    );
  }

  const t = copy[lang];

  const navigate = (id) => {
    if (id === 'home') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  const toggleBasket = (product) => {
    setBasket((prev) =>
      prev.some((i) => i.id === product.id)
        ? prev.filter((i) => i.id !== product.id)
        : [...prev, product]
    );
  };

  const loadIntoEnquiry = (payload) => {
    setPrefill({ ...payload, nonce: Date.now() });
    navigate('enquiry');
  };

  const proceedFromBasket = () => {
    const lines = basket.map((i, idx) => `${idx + 1}. ${i.name} (${i.brand})`);
    loadIntoEnquiry({
      requirement: `Multiple items (${basket.length})`,
      message: lines.join('\n'),
    });
  };

  return (
    <div lang={lang}>
      <SeoSchema storeSettings={storeSettings} />

      <Header
        t={t}
        lang={lang}
        onToggleLang={setLang}
        basketCount={basket.length}
        onOpenBasket={() => setBasketOpen(true)}
        onNavigate={navigate}
        currentUser={currentUser}
        isAdminUser={isAdminUser}
        onOpenAccount={openAccount}
        onOpenAdmin={openAdmin}
      />

      <main id="main-content">
        <Hero t={t} onNavigate={navigate} />

        <CatalogSection
          t={t}
          categories={catalog.categories}
          brands={catalog.brands}
          products={catalog.products}
          selectedCategory={selectedCategory}
          onSelectCategory={setSelectedCategory}
          basket={basket}
          onToggleBasket={toggleBasket}
          onViewProduct={setViewingProduct}
        />

        <ChecklistPlanner t={t} onLoadChecklist={loadIntoEnquiry} />

        <BrandsSolutionsAbout t={t} brands={catalog.brands} onNavigate={navigate} />

        <EnquiryAndContact
          t={t}
          brands={catalog.brands}
          prefill={prefill}
          storeSettings={storeSettings}
          currentUser={currentUser}
          userProfile={userProfile}
        />
      </main>

      <Footer
        t={t}
        onNavigate={navigate}
        onOpenLegal={setLegalType}
      />

      <MobileActionBar t={t} onNavigate={navigate} storeSettings={storeSettings} />

      <QuoteBasketSheet
        open={basketOpen}
        onClose={() => setBasketOpen(false)}
        basket={basket}
        onRemove={(id) => setBasket((prev) => prev.filter((i) => i.id !== id))}
        onProceed={proceedFromBasket}
      />

      <ProductSpecModal
        product={viewingProduct}
        onClose={() => setViewingProduct(null)}
        onEnquire={(product) =>
          loadIntoEnquiry({
            requirement: product.name,
            brand: product.brand,
            message: `Please share current availability and quotation for ${product.name} (${product.category}).`,
          })
        }
      />

      <LegalModal type={legalType} onClose={() => setLegalType(null)} />
    </div>
  );
}
