/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export enum Realm {
  Mortal = 'Mortal',
  QiCondensation = 'Qi Condensation',
  FoundationEstablishment = 'Foundation Establishment',
  GoldenCore = 'Golden Core',
  NascentSoul = 'Nascent Soul',
  SpiritSevering = 'Spirit Severing',
  DaoSeeking = 'Dao Seeking',
  ImmortalAscension = 'Immortal Ascension',
  Godhood = 'Godhood',
}

export const RealmHierarchy = [
  Realm.Mortal,
  Realm.QiCondensation,
  Realm.FoundationEstablishment,
  Realm.GoldenCore,
  Realm.NascentSoul,
  Realm.SpiritSevering,
  Realm.DaoSeeking,
  Realm.ImmortalAscension,
  Realm.Godhood,
];

export interface Relationship {
  targetId: string;
  type: 'Friend' | 'Rival' | 'Master' | 'Disciple' | 'Nemesis' | 'Acquaintance';
  favor: number; // -100 to 100
}

export interface Coordinates {
  x: number;
  y: number;
}

export type Biome = 'Grassland' | 'Mountain' | 'Desert' | 'Snow' | 'Volcano' | 'Forest' | 'Water';

export interface Region {
  id: string;
  name: string;
  biome: Biome;
  coords: Coordinates;
  qiDensity: number;
  resources: string[];
}

export interface GlobalPhenomenon {
  id: string;
  name: string;
  description: string;
  qiMultiplier: number;
  deathRateOffset: number;
  breakthroughBonus: number;
  duration: number; // years left
}

export interface Quest {
  id: string;
  type: 'FindItem' | 'DefeatRival' | 'ReachRealm' | 'SlayBeast';
  description: string;
  target?: string;
  status: 'Active' | 'Completed' | 'Failed';
  rewardRenown: number;
}

export interface Character {
  id: string;
  name: string;
  race: string;
  realm: Realm;
  power: number; // 0-100 within a realm
  talent: number; // 1-10 multiplier for gain
  luck: number; // 1-10 affected events
  karma: number; // -100 to 100
  renown: number;
  age: number;
  maxAge: number;
  status: 'Alive' | 'Dead' | 'Ascended';
  factionId?: string;
  history: string[];
  deathCause?: string;
  relationships: Relationship[];
  traits: string[];
  quests: Quest[];
  currentQuest?: Quest;
  pos: Coordinates;
  targetPos?: Coordinates;
  currentTask?: string;
}

export type DiplomaticStatus = 'Allied' | 'Neutral' | 'Hostile';

export interface FactionRelation {
  targetFactionId: string;
  status: DiplomaticStatus;
  reputation: number; // -100 to 100
}

export interface Faction {
  id: string;
  name: string;
  leaderId: string;
  territory: string;
  hqPos: Coordinates;
  color: string;
  strength: number;
  prestige: number;
  ideology: 'Righteous' | 'Demonic' | 'Neutral';
  membersCount: number;
  atWarWith: string | null;
  warGoal?: 'KillLeader' | 'OccupyTiles' | 'ReducePower' | 'ReducePopulation';
  warScore: number; // Progress towards war goals
  isSieged: boolean;
  resourceDenial: boolean;
  diplomaticRelations: FactionRelation[];
}

export type EventScale = 'Micro' | 'Meso' | 'Macro';
export type EventPhase = 'Trigger' | 'Build-up' | 'Execution' | 'Aftermath';

export interface EventConsequence {
  description: string;
  targetId: string;
  effectType: 'Stat' | 'Relation' | 'Position' | 'Status';
  value: any;
}

export interface WorldEvent {
  id: string;
  year: number;
  scale: EventScale;
  phase: EventPhase;
  type: 'Duel' | 'Discovery' | 'Conflict' | 'Alliance' | 'War' | 'Catastrophe' | 'EraShift' | 'Tribulation' | 'Other' | 'Breakthrough' | 'Death' | 'Founding' | 'Collapse' | 'Diplomacy';
  description: string;
  importance: number; // 1-10
  involvedEntities: string[]; // IDs
  location?: Coordinates;
  triggerCause?: string;
  outcome?: string;
  consequences: EventConsequence[];
  tags: string[];
  nextEventId?: string; // For chaining
}

export interface Legacy {
  id: string;
  sourceCharacterId: string;
  sourceCharacterName: string;
  type: 'Martial Art' | 'Artifact' | 'Inheritance' | 'Legend';
  power: number; // Quality/strength of the legacy
  description: string;
  location?: Coordinates; // Where it can be found, if applicable
  claimedById?: string; // Who claimed it later
}

export interface WorldState {
  year: number;
  era: string;
  characters: Character[];
  factions: Faction[];
  events: WorldEvent[];
  legacies: Legacy[];
  spiritQi: number; // 0-100
  grid: Biome[][];
  regions: Region[];
  tileInfluences: Record<string, string>; // "x,y" -> factionId
  activePhenomenon: GlobalPhenomenon | null;
}
