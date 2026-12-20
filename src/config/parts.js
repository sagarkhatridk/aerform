// Canonical shoe parts. Colourways and editions are written against these names, never against a
// model's mesh names, so a new GLB only needs a mapping in models.js.
export const PARTS = {
  upper: { label: 'Upper', note: 'Knit-textured shell' },
  lining: { label: 'Lining', note: 'Inside the collar' },
  tongue: { label: 'Tongue', note: 'Separate tongue piece' },
  tongueTrim: { label: 'Tongue trim', note: 'Binding and pull loop' },
  heelCounter: { label: 'Heel counter', note: 'Heel overlay' },
  heelTab: { label: 'Heel tab', note: 'Pull tab' },
  accents: { label: 'Accent panels', note: 'Side overlays' },
  eyelets: { label: 'Eyelets', note: 'Lace eyelets' },
  laces: { label: 'Laces', note: 'Seven lace segments' },
  midsole: { label: 'Midsole', note: 'Continuous sole band' },
  outsole: { label: 'Outsole', note: 'Underside of the sole' },
}

export const PART_IDS = Object.keys(PARTS)
