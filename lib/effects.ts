// The keys and ids of ElevenLabs' `audio_effects`, from GET /v1/audio-effects/catalog.
export type EffectKind = "filter_preset_id" | "environment_id" | "background_noise_id";

export type AudioEffects = Partial<Record<EffectKind, string>>;

export const EFFECTS: { kind: EffectKind; label: string; options: { id: string; name: string }[] }[] = [
  {
    kind: "filter_preset_id",
    label: "Filter",
    options: [
      { id: "old_radio", name: "Old Radio" },
      { id: "robot", name: "Robot" },
      { id: "cheap_microphone", name: "Cheap Microphone" },
      { id: "phone", name: "Phone" },
      { id: "low_quality_phone", name: "Low Quality Phone" },
      { id: "bright_phone", name: "Bright Phone" },
    ],
  },
  {
    kind: "environment_id",
    label: "Space",
    options: [
      { id: "small_room", name: "Small Room" },
      { id: "big_room", name: "Big Room" },
      { id: "hall", name: "Hall" },
      { id: "tunnel", name: "Tunnel" },
      { id: "street", name: "Street" },
      { id: "valley", name: "Valley" },
      { id: "forest", name: "Forest" },
    ],
  },
  {
    kind: "background_noise_id",
    label: "Background",
    options: [
      { id: "call_center", name: "Call center" },
      { id: "cafe", name: "Café" },
      { id: "city", name: "City" },
      { id: "keyboard", name: "Keyboard" },
    ],
  },
];

export const EFFECT_KINDS = EFFECTS.map(({ kind }) => kind);

// TODO: each effect was checked alone with eleven_v4; the scenes that combine two or three were never generated.
export const SCENES: { name: string; effects: AudioEffects }[] = [
  { name: "None", effects: {} },
  { name: "Phone call", effects: { filter_preset_id: "phone", background_noise_id: "call_center" } },
  { name: "Old radio", effects: { filter_preset_id: "old_radio", environment_id: "small_room" } },
  { name: "Coffee shop", effects: { environment_id: "small_room", background_noise_id: "cafe" } },
  { name: "Concert hall", effects: { environment_id: "hall" } },
  { name: "Interview", effects: { filter_preset_id: "cheap_microphone", environment_id: "street", background_noise_id: "city" } },
  { name: "Forest walk", effects: { environment_id: "forest" } },
  { name: "Robot", effects: { filter_preset_id: "robot", environment_id: "tunnel" } },
];

export function effectNames(effects: AudioEffects) {
  return EFFECTS.flatMap(({ kind, options }) => options.find(({ id }) => id === effects[kind])?.name ?? []);
}

export function effectsLabel(effects: AudioEffects) {
  return effectNames(effects).join(" + ").toLowerCase();
}

export function sameEffects(a: AudioEffects, b: AudioEffects) {
  return EFFECT_KINDS.every((kind) => a[kind] === b[kind]);
}
