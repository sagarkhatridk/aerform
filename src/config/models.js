// 3D model registry. To replace the shoe: add an entry, point `url` at the new GLB and map its
// mesh/material names to canonical parts (src/config/parts.js). Nothing else needs to change.
//
// Every model is normalised to: length 1 along +X (toe at +X), up +Y, centred on its bounding box.
// `transform` corrects a model that is not.
export const MODELS = {
  'aerform-01': {
    id: 'aerform-01',
    name: 'AERFORM 01',
    url: 'models/aerform-01.glb',
    // Prototype asset. Do not present it as the final brand asset (see CREDITS.md).
    prototype: true,
    credit: {
      text: 'Prototype 3D model adapted from "Materials Variants Shoe" © 2021 Shopify, CC BY 4.0',
      licence: 'https://creativecommons.org/licenses/by/4.0/',
      source: 'https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/MaterialsVariantsShoe',
    },
    transform: { position: [0, 0, 0], rotation: [0, 0, 0], scale: 1 },
    // mesh (material) name in the GLB -> canonical part
    parts: {
      upper: 'upper',
      lining: 'lining',
      tongue: 'tongue',
      tongueTrim: 'tongueTrim',
      heelCounter: 'heelCounter',
      heelTab: 'heelTab',
      accents: 'accents',
      eyelets: 'eyelets',
      laces: 'laces',
      midsole: 'midsole',
      outsole: 'outsole',
    },
    // How the parts are grouped in the Customisation Studio. Each part was rendered alone to confirm it
    // is separate geometry (docs/phase5). Parts share a region only when every edition colours them
    // closely alike (the tongue is a slightly different shade from the upper in each edition).
    customise: [
      { id: 'upper', label: 'Upper and tongue', parts: ['upper', 'tongue'] },
      { id: 'accents', label: 'Overlay panels', parts: ['accents'] },
      { id: 'tongueTrim', label: 'Tongue binding and loop', parts: ['tongueTrim'] },
      { id: 'laces', label: 'Laces', parts: ['laces'] },
      { id: 'eyelets', label: 'Eyelets', parts: ['eyelets'] },
      { id: 'heelCounter', label: 'Heel patch', parts: ['heelCounter'] },
      { id: 'heelTab', label: 'Heel loop', parts: ['heelTab'] },
      { id: 'lining', label: 'Lining', parts: ['lining'] },
      { id: 'midsole', label: 'Midsole', parts: ['midsole'] },
      { id: 'outsole', label: 'Outsole', parts: ['outsole'] },
    ],
    // Fabric-like sheen on textile parts (MeshPhysicalMaterial.sheen).
    textile: ['upper', 'lining', 'tongue', 'tongueTrim', 'heelTab', 'laces'],
  },
}

export const DEFAULT_MODEL = 'aerform-01'
