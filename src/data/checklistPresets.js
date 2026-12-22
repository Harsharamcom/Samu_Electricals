export const propertyOptions = [
  { id: '1bhk', label: '1 BHK Home' },
  { id: '2bhk', label: '2 BHK Home' },
  { id: '3bhk', label: '3 BHK Home' },
  { id: 'shop', label: 'Retail Shop' },
  { id: 'office', label: 'Office Space' },
  { id: 'renovation', label: 'Rewiring / Upgrade' },
];

export const stageOptions = [
  { id: 'full', label: 'Full Electrical Package' },
  { id: 'concealed', label: 'Concealed Wiring' },
  { id: 'finishing', label: 'Switches & Lighting' },
];

const concealedItems = {
  '1bhk': [
    'Rigid PVC conduit pipes, bends & round junction boxes',
    'Galvanized flush metal gang boxes (matching modular sizes)',
    'FR copper house wires — 1.0, 1.5, 2.5 & 4.0 sq mm',
    'PVC insulation tapes, wire clips & pulling accessories',
    'Single-phase DB enclosure (flush mount)',
  ],
  '2bhk': [
    'Heavy-gauge PVC conduits, elbows, tees & deep junction boxes',
    'Metal gang boxes (2M / 3M / 4M / 6M / 8M / 12M)',
    'FR copper wires — lighting, socket & dedicated AC lines',
    'Insulation tapes, saddles, cable ties & brass glands',
    '8–12 way distribution board enclosure',
  ],
  '3bhk': [
    'PVC conduit layout set with fan & deep ceiling boxes',
    'Flush metal boxes across all rooms, kitchen & outdoor points',
    'FR / FRLS copper house wires for 3-phase residential load',
    'Earthing wire, glands, lugs, saddles & marking tapes',
    'TPN metal distribution board enclosure (double door)',
  ],
  shop: [
    'Heavy-duty PVC conduit or surface casing-capping',
    'Junction boxes & power socket back boxes',
    'Multi-core & single-core copper wiring for lighting & AC',
    '3-phase DB enclosure for split circuits',
    'Cable glands, ties & mounting fasteners',
  ],
  office: [
    'Power + data/LAN separate conduit runs',
    'Wall & workstation modular back boxes',
    'Circuit wires split for lighting, AC & UPS sockets',
    'Distribution board enclosure with earth bar',
    'Surface trunking, grommets & installation tapes',
  ],
  renovation: [
    'Replacement copper wire coils (confirm damaged circuits)',
    'New flush / surface modular back boxes where upgrading',
    'Updated DB enclosure if replacing fuse box',
    'PVC insulation tape, connectors & wire clips',
  ],
};

const finishingItems = {
  '1bhk': [
    'Modular switches, sockets & cover plates (5–6 boards approx.)',
    'Step fan regulators & bell push switch',
    'LED panel lights & battens for living, bedroom & kitchen',
    'MCBs & RCCB protection units for DB box',
    '16A/25A power sockets for geyser & heavy appliances',
  ],
  '2bhk': [
    'Modular switches, sockets & cover plates (8–10 boards approx.)',
    'USB wall charging module (bedroom / study)',
    'Recessed LED panels, warm spotlights & utility battens',
    'Single-pole MCBs, double-pole RCCB & main isolator',
    '16A/25A AC, fridge & geyser power sockets',
  ],
  '3bhk': [
    'Full modular switchboard suite across rooms, hall & kitchen',
    '2-way corridor / staircase switches & USB charger modules',
    'Slim LED panels, COB accent spots & outdoor gate lights',
    'TPN isolator, MCB set & 30mA/100mA RCCB protection',
    'Heavy-duty appliance sockets & bell/buzzer units',
  ],
  shop: [
    'Commercial LED panels, track lights & display spotlights',
    'Outdoor signboard / entrance LED floodlights',
    'Heavy-duty counter & AC power sockets',
    '3-phase MCBs, RCCB & main isolator switch',
    'Modular switches & indicator sockets',
  ],
  office: [
    'Glare-free LED ceiling panel lights for workstations',
    'Desk & wall modular power sockets (normal + UPS lines)',
    'Data/RJ45 modular wall outlets',
    'Labelled MCBs & RCCB circuit protection',
    'Reception accent lighting & corridor battens',
  ],
  renovation: [
    'Matching modular switch & cover plate replacement set',
    'Energy-efficient LED bulbs, battens or slim panels',
    'Replacement MCBs / RCCB safety upgrade',
    'Heavy-duty power sockets for new appliances',
  ],
};

export function getChecklistItems(propertyId, stageId) {
  if (stageId === 'concealed') return concealedItems[propertyId] || [];
  if (stageId === 'finishing') return finishingItems[propertyId] || [];
  return [...(concealedItems[propertyId] || []), ...(finishingItems[propertyId] || [])];
}
