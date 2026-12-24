import React, { useEffect, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { copy } from './data/i18n';
import { auth, isFirebaseConfigured } from './services/firebase';
import {
  DEFAULT_STORE_SETTINGS,
  subscribeStoreSettings,
  subscribeUserEnquiries,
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
import {
  BrandsSection,
  ServicesSection,
  AboutSection,
  FaqSection,
} from './components/BrandsSolutionsAbout';
import { EnquirySection, ContactSection } from './components/EnquiryAndContact';
import { AdminPage } from './components/AdminPage';
import { AccountPage } from './components/AccountPage';
import {
  QuoteBasketSheet,
  ProductSpecModal,
  LegalModal,
  Footer,
  MobileActionBar,
} from './components/Overlays';

const VALID_PAGES = new Set([
  'home',
  'products',
  'planner',
  'brands',
  'services',
  'enquiry',
  'account',
  'admin',
]);

function resolveRoute() {
  const raw = window.location.hash.replace(/^#/, '').trim().toLowerCase();
  if (!raw || raw === 'about' || raw === 'faq' || raw === 'contact') return 'home';
  if (raw === 'catalogue') return 'products';
  return VALID_PAGES.has(raw) ? raw : 'home';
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
  const [myEnquiries, setMyEnquiries] = useState([]);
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

  useEffect(() => {
    if (!currentUser || !isFirebaseConfigured) {
      setMyEnquiries([]);
      return undefined;
    }
    return subscribeUserEnquiries(
      currentUser.uid,
      (rows) => setMyEnquiries(rows),
      () => setMyEnquiries([])
    );
  }, [currentUser]);

  const navigate = (target) => {
    if (target === 'contact' || target === 'about' || target === 'faq') {
      window.location.hash = target;
      setRoute('home');
      window.setTimeout(() => {
        const el = document.getElementById(target);
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }, 60);
      return;
    }
    if (target === 'home') {
      window.location.hash = '';
      setRoute('home');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    window.location.hash = target;
    setRoute(target);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  if (route === 'admin') {
    return (
      <AdminPage
        storeSettings={storeSettings}
        catalog={catalog}
        onBack={() => navigate('home')}
      />
    );
  }

  if (route === 'account') {
    return (
      <AccountPage
        user={currentUser}
        userProfile={userProfile}
        isAdminUser={isAdminUser}
        onOpenAdmin={() => navigate('admin')}
        onProfileUpdated={setUserProfile}
        onBack={() => navigate('home')}
        onStartEnquiry={() => navigate('enquiry')}
      />
    );
  }

  const t = copy[lang];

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
        basketCount={basket.length + myEnquiries.length}
        onOpenBasket={() => setBasketOpen(true)}
        activeRoute={route}
        onNavigate={navigate}
        currentUser={currentUser}
        isAdminUser={isAdminUser}
        onOpenAccount={() => navigate('account')}
        onOpenAdmin={() => navigate('admin')}
      />

      <main id="main-content">
        {route === 'home' && (
          <>
            <Hero t={t} storeSettings={storeSettings} onNavigate={navigate} />
            <AboutSection t={t} storeSettings={storeSettings} onNavigate={navigate} />
            <FaqSection t={t} />
            <ContactSection t={t} storeSettings={storeSettings} />
          </>
        )}

        {route === 'products' && (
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
        )}

        {route === 'planner' && (
          <ChecklistPlanner t={t} onLoadChecklist={loadIntoEnquiry} />
        )}

        {route === 'brands' && <BrandsSection t={t} brands={catalog.brands} />}

        {route === 'services' && <ServicesSection t={t} />}

        {route === 'enquiry' && (
          <EnquirySection
            t={t}
            brands={catalog.brands}
            prefill={prefill}
            storeSettings={storeSettings}
            currentUser={currentUser}
            userProfile={userProfile}
          />
        )}
      </main>

      <Footer t={t} onNavigate={navigate} onOpenLegal={setLegalType} />

      <MobileActionBar t={t} onNavigate={navigate} storeSettings={storeSettings} />

      <QuoteBasketSheet
        open={basketOpen}
        onClose={() => setBasketOpen(false)}
        basket={basket}
        submittedQuotes={myEnquiries}
        onRemove={(id) => setBasket((prev) => prev.filter((i) => i.id !== id))}
        onProceed={proceedFromBasket}
        onOpenAccount={() => {
          setBasketOpen(false);
          navigate('account');
        }}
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

      <LegalModal
        type={legalType}
        storeSettings={storeSettings}
        onClose={() => setLegalType(null)}
      />
    </div>
  );
}
