// Brand identity in one place. AERFORM is a working name: change it here and it changes everywhere.
export const BRAND = {
  name: 'AERFORM',
  tagline: 'The future in motion.',
  shortDescription: 'Premium performance and lifestyle footwear. A concept brand experience.',
  // This is a concept site: nothing is for sale. Shown in the footer, bag and checkout.
  conceptNotice: 'Concept brand experience by ActoElevate. Products, prices and orders are illustrative.',
  studio: 'ActoElevate',
  social: [
    // No real accounts exist for the concept brand: links point nowhere until real handles exist.
    { label: 'Instagram', href: null },
    { label: 'YouTube', href: null },
    { label: 'Pinterest', href: null },
  ],
}

// Active state: components/navigation/active.js (the shop links compare the ?for= audience too).
export const NAV = {
  primary: [
    { label: 'Collections', to: '/collections' },
    { label: 'Shop all', to: '/shop' },
    { label: 'Men', to: '/shop?for=men' },
    { label: 'Women', to: '/shop?for=women' },
    { label: 'Innovation', to: '/innovation' },
    { label: 'Our Story', to: '/our-story' },
  ],
}
