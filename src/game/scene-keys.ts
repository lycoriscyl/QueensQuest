export const SCENE_KEYS = {
  Boot: 'Boot',
  MainMenu: 'MainMenu',
  RunSetup: 'RunSetup',
  Overworld: 'Overworld',
  Encounter: 'Encounter',
  Shop: 'Shop',
  EncounterReport: 'EncounterReport',
  CheckoutReflex: 'CheckoutReflex',
  RunSummary: 'RunSummary',
} as const;

export type SceneKey = (typeof SCENE_KEYS)[keyof typeof SCENE_KEYS];