import { useEffect } from 'react';
import { siteConfig } from '../data/siteConfig';
import { faqs } from '../data/catalog';

export function SeoSchema({ storeSettings }) {
  useEffect(() => {
    const schemaGraph = [
      {
        '@type': 'Organization',
        name: siteConfig.businessName,
        url: siteConfig.siteUrl,
        description:
          'Multi-brand electrical products supplier offering wires, cables, modular switches, LED lighting, circuit protection gear, and installation fittings.',
      },
      {
        '@type': 'WebSite',
        name: siteConfig.businessName,
        url: siteConfig.siteUrl,
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'Home',
            item: siteConfig.siteUrl,
          },
        ],
      },
      {
        '@type': 'FAQPage',
        mainEntity: faqs.map((item) => ({
          '@type': 'Question',
          name: item.q,
          acceptedAnswer: {
            '@type': 'Answer',
            text: item.a,
          },
        })),
      },
    ];

    // Add LocalBusiness only when real phone & address are saved via Admin Dashboard / siteConfig.
    if (storeSettings?.phoneRaw && storeSettings?.address && !storeSettings.address.startsWith('[')) {
      schemaGraph.push({
        '@type': 'LocalBusiness',
        name: siteConfig.businessName,
        url: siteConfig.siteUrl,
        telephone: storeSettings.phoneRaw,
        email:
          storeSettings.publicEmail && !storeSettings.publicEmail.startsWith('[')
            ? storeSettings.publicEmail
            : undefined,
        address: {
          '@type': 'PostalAddress',
          streetAddress: storeSettings.address,
          addressCountry: 'IN',
        },
        openingHours:
          storeSettings.hours && !storeSettings.hours.startsWith('[')
            ? storeSettings.hours
            : undefined,
      });
    }

    const scriptId = 'samu-jsonld-schema';
    let el = document.getElementById(scriptId);
    if (!el) {
      el = document.createElement('script');
      el.id = scriptId;
      el.type = 'application/ld+json';
      document.head.appendChild(el);
    }
    el.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@graph': schemaGraph,
    });
  }, [storeSettings]);

  return null;
}
