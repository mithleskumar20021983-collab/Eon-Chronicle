import { Character, Faction, Realm, RealmHierarchy, WorldEvent, WorldState, Biome, Region, Coordinates, GlobalPhenomenon, EventScale, EventPhase, Legacy } from '../types';

const RACES = ['Human', 'Spirit Beast', 'Demon', 'Ancient Celestial', 'Stone Golem'];
const FACTION_NAMES = ['Cloud Mist Sect', 'Azure Dragon Empire', 'Nine Heavens Pavilion', 'Infernal Void Palace', 'Blood Moon Cult'];
const NAMES_SURNAMES = ['Ye', 'Lin', 'Chen', 'Xiao', 'Zhang', 'Wang', 'Lu', 'Han'];
const NAMES_GIVEN = ['Fan', 'Chen', 'Feng', 'Yue', 'Xi', 'Tian', 'Mo', 'Lei'];

const BIOME_TYPES: Biome[] = ['Grassland', 'Mountain', 'Desert', 'Snow', 'Volcano', 'Forest', 'Water'];
const TRAITS = ['Brave', 'Greedy', 'Calm', 'Arrogant', 'Kind', 'Cunning', 'Honorable', 'Ruthless', 'Lazy', 'Persistent', 'Paranoid', 'Ambitious', 'Aloof', 'Vindictive', 'Stoic'];
const BIOME_NAMES: Record<Biome, string[]> = {
  Grassland: ['Misty Plains', 'Green Forest', 'Azure Meadow', 'Windswept Steppe'],
  Mountain: ['Thousand Grave Peak', 'Immortal Sword Ridge', 'Cloud Piercing Summit', 'Taibai Mountains'],
  Desert: ['Western Quicksand', 'Shattered Star Gobi', 'Burning Sun Sea', 'Yellow Sand Ridge'],
  Snow: ['Freezing Frost Wasteland', 'Silent Snow Valley', 'Ethereal Ice Lake', 'Glacier Ridge'],
  Volcano: ['Lava Volcano', 'Nine Heavens Fire Cave', 'Abyssal Flame Crater', 'Molten Core'],
  Forest: ['Distant Forest Sea', 'Emerald Bamboo Forest', 'Ghost Shadow Woods', 'Verdant Jungle'],
  Water: ['Boundless Ocean', 'Blue Ripple Lake', 'Jade Dragon River', 'Vast Sea']
};

const PHENOMENA: Omit<GlobalPhenomenon, 'id' | 'duration'>[] = [
  { name: 'Purple Qi from the East', description: 'Spirit Qi density increases everywhere. Cultivation speed tripled.', qiMultiplier: 3, deathRateOffset: 0, breakthroughBonus: 0.2 },
  { name: 'Era of Fire Calamity', description: 'Intense heat plagues the world. Death rates increase.', qiMultiplier: 1, deathRateOffset: 0.05, breakthroughBonus: 0 },
  { name: 'World of Thick Earth', description: 'Breakthrough chances are significantly higher.', qiMultiplier: 1, deathRateOffset: -0.01, breakthroughBonus: 0.4 },
  { name: 'Five Elements Chaos', description: 'Qi is unstable. Breakthroughs are dangerous.', qiMultiplier: 0.5, deathRateOffset: 0.02, breakthroughBonus: -0.2 },
  { name: 'Era of Wood Spirit', description: 'Vitality overflows. Life expectancy increases.', qiMultiplier: 1.5, deathRateOffset: -0.05, breakthroughBonus: 0.1 }
];

function generateName() {
  const s = NAMES_SURNAMES[Math.floor(Math.random() * NAMES_SURNAMES.length)];
  const g = NAMES_GIVEN[Math.floor(Math.random() * NAMES_GIVEN.length)];
  return `${s} ${g}`;
}

export class SimulationEngine {
  state: WorldState;

  constructor() {
    this.state = {
      year: 0,
      era: 'Era of Awakening',
      characters: [],
      factions: [],
      events: [],
      legacies: [],
      spiritQi: 100,
      grid: [],
      regions: [],
      tileInfluences: {},
      activePhenomenon: null,
    };
    this.init();
  }

  gridSize = 24;

  init() {
    // Generate Grid
    for (let y = 0; y < this.gridSize; y++) {
      this.state.grid[y] = [];
      for (let x = 0; x < this.gridSize; x++) {
        // Simple noise-like biome distribution
        const val = (Math.sin(x * 0.3) + Math.cos(y * 0.3) + 2) / 4;
        const biomeIdx = Math.floor(val * BIOME_TYPES.length);
        this.state.grid[y][x] = BIOME_TYPES[biomeIdx % BIOME_TYPES.length];
      }
    }

    // Generate Regions
    for (let i = 0; i < 40; i++) {
        const x = Math.floor(Math.random() * this.gridSize);
        const y = Math.floor(Math.random() * this.gridSize);
        const biome = this.state.grid[y][x];
        const names = BIOME_NAMES[biome];
        this.state.regions.push({
            id: `region-${i}`,
            name: names[Math.floor(Math.random() * names.length)],
            biome,
            coords: { x, y },
            qiDensity: Math.random() * 2.5,
            resources: ['Spirit Herbs', 'Qi Stone']
        });
    }

    // Generate initial factions
    for (let i = 0; i < 8; i++) {
        const hqX = Math.floor(Math.random() * this.gridSize);
        const hqY = Math.floor(Math.random() * this.gridSize);
        const faction: Faction = {
            id: `faction-${i}`,
            name: FACTION_NAMES[i % FACTION_NAMES.length] + (i >= FACTION_NAMES.length ? ` ${Math.floor(i / FACTION_NAMES.length) + 1}` : ""),
            leaderId: '',
            territory: 'Floating Island',
            hqPos: { x: hqX, y: hqY },
            color: '#' + Math.floor(Math.random()*16777215).toString(16).padStart(6, '0'),
            strength: 500,
            prestige: 100,
            ideology: i % 2 === 0 ? 'Righteous' : 'Demonic',
            membersCount: 0,
            atWarWith: null,
            warScore: 0,
            isSieged: false,
            resourceDenial: false,
            diplomaticRelations: [],
        };
        this.state.factions.push(faction);
        
        // Ensure starting faction has influence on their HQ
        this.state.tileInfluences[`${hqX},${hqY}`] = faction.id;
    }

    // Generate initial characters
    for (let i = 0; i < 80; i++) {
      this.spawnCharacter();
    }
  }

  spawnCharacter(overrides?: Partial<Character>) {
    const talent = Math.floor(Math.random() * 10) + 1;
    const luck = Math.floor(Math.random() * 10) + 1;
    const race = RACES[Math.floor(Math.random() * RACES.length)];
    const realm = Realm.Mortal;
    
    // Pick 2-3 unique traits
    const traits: string[] = [];
    const traitsCount = 2 + Math.floor(Math.random() * 2);
    while (traits.length < traitsCount) {
      const trait = TRAITS[Math.floor(Math.random() * TRAITS.length)];
      if (!traits.includes(trait)) traits.push(trait);
    }
    
    const posX = Math.floor(Math.random() * this.gridSize);
    const posY = Math.floor(Math.random() * this.gridSize);

    const char: Character = {
      id: `char-${Math.random().toString(36).substr(2, 9)}`,
      name: generateName(),
      race,
      realm,
      power: 10,
      talent,
      luck,
      karma: 0,
      renown: 0,
      age: 15,
      maxAge: 80 + (talent * 5),
      status: 'Alive',
      history: [`Born in the ${this.state.era}`],
      relationships: [],
      traits,
      quests: [],
      pos: { x: posX, y: posY },
      ...overrides
    };

    // Assign to faction randomly (more selective)
    if (Math.random() > 0.4 && this.state.factions.length > 0) {
      const f = this.state.factions[Math.floor(Math.random() * this.state.factions.length)];
      char.factionId = f.id;
      f.membersCount++;
      char.history.push(`Joined ${f.name}`);
      char.pos = { ...f.hqPos };
      if (!f.leaderId) f.leaderId = char.id;
    }

    this.state.characters.push(char);
    return char;
  }

  tick() {
    this.state.year++;
    
    // Phenomena management
    if (this.state.activePhenomenon) {
        this.state.activePhenomenon.duration--;
        if (this.state.activePhenomenon.duration <= 0) {
            this.logEvent('Discovery', `The phenomenon "${this.state.activePhenomenon.name}" has faded from the world.`, [], 5);
            this.state.activePhenomenon = null;
        }
    } else if (Math.random() < 0.02) {
        const p = PHENOMENA[Math.floor(Math.random() * PHENOMENA.length)];
        this.state.activePhenomenon = {
            ...p,
            id: `phenom-${Date.now()}`,
            duration: 5 + Math.floor(Math.random() * 15)
        };
        this.logEvent('Discovery', `The World Phenomena "${p.name}" has manifested! ${p.description}`, [], 8);
    }

    // Fluctuating Spirit Qi
    let baseQiChange = (Math.random() - 0.5) * 5;
    if (this.state.activePhenomenon) baseQiChange *= this.state.activePhenomenon.qiMultiplier;
    this.state.spiritQi += baseQiChange;
    this.state.spiritQi = Math.max(10, Math.min(200, this.state.spiritQi));

    // Update existing characters
    this.state.characters.forEach(char => {
      if (char.status !== 'Alive') return;

      char.age++;

      // Power gain influenced by World Qi
      let qiMultiplier = this.state.spiritQi / 100;
      if (this.state.activePhenomenon) qiMultiplier *= this.state.activePhenomenon.qiMultiplier;
      
      const gain = ((char.talent * 0.5) + (char.luck * 0.1)) * qiMultiplier;
      char.power += gain;

      // Breakthrough check
      if (char.power >= 100) {
        this.attemptBreakthrough(char);
      }

      // Movement Logic
      this.updateMovement(char);
    });

    // Resolve Tile-based Combat
    this.processTileCombat();

    // Death check (Moved after combat)
    this.state.characters.forEach(char => {
      if (char.status !== 'Alive') return;
      
      let deathChanceOffset = 0;
      if (this.state.activePhenomenon) deathChanceOffset = this.state.activePhenomenon.deathRateOffset;

      if (char.age >= char.maxAge) {
        this.die(char, 'Old Age');
      } else if (Math.random() < (0.001 + deathChanceOffset)) {
         this.die(char, 'Qi Deviation');
      }
    });

    // Process Faction Dynamics
    this.processFactions();

    // Process Diplomacy
    this.processDiplomacy();

    // Process Relationships
    this.processRelationships();

    // --- PROACTIVE EVENT SYSTEM ---
    this.processEvents();

    // Process Quests
    this.processQuests();

    // Populate world
    const aliveCount = this.state.characters.filter(c => c.status === 'Alive').length;
    if (aliveCount < 80) {
        for (let i = 0; i < (80 - aliveCount); i++) {
            this.spawnCharacter();
        }
    }

    // --- OPTIMIZATIONS ---
    
    // 1. Keep event log manageable (already have a small limit, but double check)
    if (this.state.events.length > 100) {
        this.state.events = this.state.events.slice(0, 100);
    }

    // 2. Prune Dead Characters (Keep only recent ones or important ones for the "Archive")
    // If we have too many total characters, start removing the oldest dead ones
    if (this.state.characters.length > 200) {
        const deadChars = this.state.characters
            .filter(c => c.status === 'Dead')
            .sort((a, b) => (a.age || 0) - (b.age || 0)); // Not ideal, but let's just take the first few
        
        if (deadChars.length > 50) {
            const idsToRemove = new Set(deadChars.slice(0, deadChars.length - 50).map(c => c.id));
            this.state.characters = this.state.characters.filter(c => !idsToRemove.has(c.id));
            
            // 3. Cleanup Relationships involving removed characters
            this.state.characters.forEach(c => {
                c.relationships = c.relationships.filter(r => !idsToRemove.has(r.targetId));
            });
        }
    }

    // 4. Manage Character History (limit history entries)
    this.state.characters.forEach(c => {
        if (c.history.length > 10) {
            c.history = c.history.slice(-10);
        }
        if (c.relationships.length > 20) {
            c.relationships = c.relationships.slice(0, 20);
        }
    });
  }

  isSpecialTile(x: number, y: number): boolean {
    const isRegion = this.state.regions.some(r => r.coords.x === x && r.coords.y === y);
    const isHQ = this.state.factions.some(f => f.hqPos.x === x && f.hqPos.y === y);
    return isRegion || isHQ;
  }

  updateMovement(char: Character) {
      if (!char.targetPos || (char.pos.x === char.targetPos.x && char.pos.y === char.targetPos.y)) {
          // Select new target
          const f = char.factionId ? this.state.factions.find(fac => fac.id === char.factionId) : null;
          
          if (f?.atWarWith) {
              // Priority: Attack enemy HQ if at war
              const enemy = this.state.factions.find(target => target.id === f.atWarWith);
              if (enemy && Math.random() < 0.7) {
                  char.targetPos = { ...enemy.hqPos };
                  char.currentTask = `Infiltrating ${enemy.name}`;
              }
          } else if (Math.random() < 0.1 && this.state.regions.length > 0) {
              const targetRegion = this.state.regions[Math.floor(Math.random() * this.state.regions.length)];
              char.targetPos = { ...targetRegion.coords };
              char.currentTask = `Traveling to ${targetRegion.name}`;
          } else if (char.factionId && Math.random() < 0.05) {
              const fac = this.state.factions.find(fac => fac.id === char.factionId);
              if (fac) {
                  char.targetPos = { ...fac.hqPos };
                  char.currentTask = `Heading to ${fac.name} HQ`;
              }
          }
      }

      if (char.targetPos) {
          // Move towards target
          const dx = char.targetPos.x - char.pos.x;
          const dy = char.targetPos.y - char.pos.y;
          
          if (dx === 0 && dy === 0) return;

          const nextX = char.pos.x + (dx !== 0 ? Math.sign(dx) : 0);
          const nextY = char.pos.y + (dy !== 0 ? Math.sign(dy) : 0);

          // Check Crowding
          if (!this.isSpecialTile(nextX, nextY)) {
              const occupants = this.state.characters.filter(c => 
                  c.status === 'Alive' && c.id !== char.id && c.pos.x === nextX && c.pos.y === nextY
              ).length;

              if (occupants >= 5) {
                  // Tile is full, wait
                  char.currentTask = 'Waiting for path to clear';
                  return; 
              }
          }

          char.pos.x = nextX;
          char.pos.y = nextY;

          if (char.pos.x === char.targetPos.x && char.pos.y === char.targetPos.y) {
              char.currentTask = 'Cultivating';
              char.targetPos = undefined;
          }
      }
  }

  processTileCombat() {
    const tileMap: Record<string, Character[]> = {};
    this.state.characters.forEach(c => {
        if (c.status !== 'Alive') return;
        const key = `${c.pos.x},${c.pos.y}`;
        if (!tileMap[key]) tileMap[key] = [];
        tileMap[key].push(c);
    });

    Object.values(tileMap).forEach(chars => {
        if (chars.length < 2) return;

        // check for hostile pairs
        for (let i = 0; i < chars.length; i++) {
            for (let j = i + 1; j < chars.length; j++) {
                const c1 = chars[i];
                const c2 = chars[j];
                
                if (c1.status !== 'Alive' || c2.status !== 'Alive') continue;

                let isHostile = false;

                // Faction level hostility
                if (c1.factionId && c2.factionId && c1.factionId !== c2.factionId) {
                    const f1 = this.state.factions.find(f => f.id === c1.factionId);
                    if (f1?.atWarWith === c2.factionId) isHostile = true;
                }

                // Individual level hostility
                const rel = c1.relationships.find(r => r.targetId === c2.id);
                if (rel?.type === 'Nemesis' || rel?.type === 'Rival') isHostile = true;

                if (isHostile) {
                    const p1 = this.getCharacterTotalPower(c1);
                    const p2 = this.getCharacterTotalPower(c2);

                    // Survival Instinct: Weaker characters avoid "suicide" fights
                    const powerRatio = p1 > p2 ? p1 / p2 : p2 / p1;
                    const weaker = p1 > p2 ? c2 : c1;
                    const stronger = p1 > p2 ? c1 : c2;

                    let engage = true;
                    if (powerRatio > 1.5) {
                        const weakerRel = weaker.relationships.find(r => r.targetId === stronger.id);
                        const isNemesis = weakerRel?.type === 'Nemesis';
                        
                        if (!isNemesis && Math.random() < 0.8) {
                            engage = false;
                            this.fleeFrom(weaker, stronger);
                        }
                    }

                    if (engage) {
                        this.resolveDuel(c1, c2);
                    }
                }
            }
        }
    });
  }

  getCharacterTotalPower(char: Character): number {
    return (RealmHierarchy.indexOf(char.realm) + 1) * 100 + char.power;
  }

  fleeFrom(char: Character, threat: Character) {
    const dx = char.pos.x - threat.pos.x;
    const dy = char.pos.y - threat.pos.y;
    const newX = char.pos.x + (dx !== 0 ? Math.sign(dx) : (Math.random() > 0.5 ? 1 : -1));
    const newY = char.pos.y + (dy !== 0 ? Math.sign(dy) : (Math.random() > 0.5 ? 1 : -1));
    char.pos.x = Math.max(0, Math.min(this.gridSize - 1, newX));
    char.pos.y = Math.max(0, Math.min(this.gridSize - 1, newY));
    char.targetPos = undefined;
    char.currentTask = 'Fleeing';
    char.history.push(`Fled from a superior foe: ${threat.name}`);
  }

  resolveDuel(c1: Character, c2: Character) {
      const p1 = this.getCharacterTotalPower(c1);
      const p2 = this.getCharacterTotalPower(c2);
      
      const total = p1 + p2;
      const roll = Math.random() * total;
      
      // Determine winner and consequences
      if (roll < p1) {
          // c1 wins
          if (p1 > p2 * 1.5) {
              const escapeChance = (c2.luck * 0.7 + c2.talent * 0.3) / 100;
              if (Math.random() < 0.3) {
                  if (Math.random() < escapeChance) {
                      this.fleeFrom(c2, c1);
                      c2.history.push(`Narrowly escaped death at the hands of ${c1.name} due to sheer luck!`);
                  } else {
                      this.die(c2, `Slain by ${c1.name} in a desperate battle`);
                  }
              } else {
                  c2.power -= 20;
              }
          }
          c1.power += 5;
          c1.renown += 20;
          c2.renown -= 10;
          c1.karma -= 1; // Killing/fighting has karma cost
      } else {
          // c2 wins
          if (p2 > p1 * 1.5) {
              const escapeChance = (c1.luck * 0.7 + c1.talent * 0.3) / 100;
              if (Math.random() < 0.3) {
                  if (Math.random() < escapeChance) {
                      this.fleeFrom(c1, c2);
                      c1.history.push(`Narrowly escaped death at the hands of ${c2.name} due to sheer luck!`);
                  } else {
                      this.die(c1, `Slain by ${c2.name} in a desperate battle`);
                  }
              } else {
                  c1.power -= 20;
              }
          }
          c2.power += 5;
          c2.renown += 20;
          c1.renown -= 10;
          c2.karma -= 1;
      }
  }

  createLegacy(char: Character, cause: string) {
    const realmIdx = RealmHierarchy.indexOf(char.realm);
    // Only those who are above the Dao Seeking realm leave legacies
    if (realmIdx <= RealmHierarchy.indexOf(Realm.DaoSeeking)) return;

    const types: Legacy['type'][] = ['Martial Art', 'Artifact', 'Inheritance', 'Legend'];
    const type = types[Math.floor(Math.random() * types.length)];

    const legacy: Legacy = {
        id: `legacy-${char.id}-${Date.now()}`,
        sourceCharacterId: char.id,
        sourceCharacterName: char.name,
        type,
        power: (realmIdx + 1) * 20 + char.power * 0.1,
        description: `The ${type} left behind by the ${char.realm} cultivator ${char.name}.`,
        location: type !== 'Legend' ? { ...char.pos } : undefined,
    };
    
    this.state.legacies.push(legacy);
    
    // Sometimes it's immediately known, sometimes it's lost and triggers an event later
    if (Math.random() < 0.5) {
      this.logEvent('Discovery', `The legacy of ${char.name} has manifested at X:${char.pos.x} Y:${char.pos.y}!`, [char.id], 5, 'Meso', 'Execution', { tags: ['Legacy'] });
    }
  }

  die(char: Character, cause: string) {
    char.status = 'Dead';
    char.deathCause = cause;
    if (char.factionId) {
        const f = this.state.factions.find(f => f.id === char.factionId);
        if (f) {
            f.membersCount--;
            if (f.leaderId === char.id) {
                f.leaderId = '';
                f.prestige -= 20;
                this.logEvent('Death', `The leader of ${f.name}, ${char.name}, has perished from ${cause}.`, [char.id, f.id], 6);
            }
        }
    }
    this.logEvent('Death', `${char.name} passed away due to ${cause} at age ${char.age}.`, [char.id], 3);
    this.createLegacy(char, cause);
  }

  processFactions() {
    this.state.factions.forEach(f => {
      const fPower = this.calculateFactionCombatStrength(f);
      
      // Update actual members count from state
      const members = this.state.characters.filter(c => c.factionId === f.id && c.status === 'Alive');
      f.membersCount = members.length;

      // 0. HQ Integrity: Ensure HQ is on an influence tile
      const currentHqKey = `${f.hqPos.x},${f.hqPos.y}`;
      if (this.state.tileInfluences[currentHqKey] !== f.id) {
        const myInfluenceTiles = Object.keys(this.state.tileInfluences).filter(k => this.state.tileInfluences[k] === f.id);
        if (myInfluenceTiles.length > 0) {
          const newHqKey = myInfluenceTiles[0]; // Take first available tile
          const [nx, ny] = newHqKey.split(',').map(Number);
          f.hqPos = { x: nx, y: ny };
          this.logEvent('Diplomacy', `${f.name} has consolidated its leadership at a new location: ${nx},${ny}.`, [f.id], 5);
        } else {
          // If they have no tiles at all, we give them their HQ back as their last stand unless they are really weak
          if (f.strength > 0) {
            this.state.tileInfluences[currentHqKey] = f.id;
          }
        }
      }

      // Foundation Strength moves towards target based on members
      // A sect with strong members builds a stronger foundation over time
      const targetFoundation = fPower * 0.2; 
      f.strength = f.strength * 0.98 + targetFoundation * 0.02;

      // 1. Resource Interdependence: Strength tied to Region Qi
      const hqRegion = this.state.regions.find(r => r.coords.x === f.hqPos.x && r.coords.y === f.hqPos.y);
      const qiBonus = hqRegion ? hqRegion.qiDensity * 5 : 1;
      f.strength += qiBonus;

      // 2. Organic Growth: Attraction of talent
      if (Math.random() < 0.1) {
        const potentialRecruit = this.state.characters.find(c => !c.factionId && c.status === 'Alive');
        if (potentialRecruit) {
          potentialRecruit.factionId = f.id;
          potentialRecruit.history.push(`Entered the ${f.name} seeking enlightenment.`);
          f.membersCount++;
        }
      }

      // 3. War Mechanics: Strategic Conflict
      if (f.atWarWith) {
        const target = this.state.factions.find(tf => tf.id === f.atWarWith);
        if (!target) {
          f.atWarWith = null;
          f.warScore = 0;
          f.isSieged = false;
          f.resourceDenial = false;
          return;
        }

        // To avoid double processing (as target will also run this loop), 
        // we only process the war from the perspective of the faction with the lower ID string
        if (f.id > target.id) return;

        const tPower = this.calculateFactionCombatStrength(target);
        const powerRatio = fPower / (tPower + 1);

        // Attrition scales with enemy presence
        const fLoss = (10 + (tPower / 200)) * (target.resourceDenial ? 0.5 : 1);
        const tLoss = (10 + (fPower / 200)) * (f.resourceDenial ? 0.5 : 1);
        
        f.strength -= fLoss;
        target.strength -= tLoss;

        // War Score adjustment
        const deltaScore = (powerRatio - 1) * 2 + (Math.random() - 0.5) * 5;
        f.warScore += deltaScore;
        target.warScore -= deltaScore;

        // Constraint War Score to [-100, 100]
        f.warScore = Math.max(-100, Math.min(100, f.warScore));
        target.warScore = -f.warScore;

        // Sieges: A side with very low strength relative to opponent and negative war score is sieged
        f.isSieged = f.strength < 100 && f.warScore < -30;
        target.isSieged = target.strength < 100 && target.warScore < -30;

        // Resource Denial: Prevents the loser from gaining power effectively
        f.resourceDenial = f.warScore < -60 || f.isSieged;
        target.resourceDenial = target.warScore < -60 || target.isSieged;

        // Process casualties (only once per tick now)
        this.processWarCasualties(f, target);
        this.processWarCasualties(target, f);

        // Outcomes
        const roll = Math.random();
        
        // 1. Peace Treaty (White Peace or negotiated end)
        if (roll < 0.03 && Math.abs(f.warScore) < 40) {
            this.logEvent('Diplomacy', `The war between ${f.name} and ${target.name} ends in a negotiated peace. Neither side could achieve total dominance.`, [f.id, target.id], 6);
            this.endWar(f, target);
        } 
        // 2. Decisive Victory
        else if (f.warScore >= 100 || target.strength <= -50) {
            this.resolveVictory(f, target);
        } 
        else if (target.warScore >= 100 || f.strength <= -50) {
            this.resolveVictory(target, f);
        }
        // 3. Forced Surrender (High War Score difference)
        else if (roll < 0.05 && Math.abs(f.warScore) > 80) {
            if (f.warScore > 80) this.resolveVictory(f, target);
            else this.resolveVictory(target, f);
        }
      } else {
        // Organic war starting
        if (Math.random() < 0.008) {
          const targets = this.state.factions.filter(t => t.id !== f.id && !t.atWarWith);
          if (targets.length > 0) {
            // Prioritize opposing ideologies
            const hostileTargets = targets.filter(t => t.ideology !== f.ideology && t.ideology !== 'Neutral' && f.ideology !== 'Neutral');
            const target = hostileTargets.length > 0 && Math.random() < 0.8
                ? hostileTargets[Math.floor(Math.random() * hostileTargets.length)]
                : targets[Math.floor(Math.random() * targets.length)];

            // Check if allied
            const rel = f.diplomaticRelations.find(r => r.targetFactionId === target.id);
            if (rel?.status === 'Allied' && Math.random() < 0.95) return; // Very unlikely to attack ally
            
            // Righteous factions are very unlikely to attack each other
            if (f.ideology === 'Righteous' && target.ideology === 'Righteous' && Math.random() < 0.9) return;

            f.atWarWith = target.id;
            target.atWarWith = f.id;
            
            const goals: ('KillLeader' | 'OccupyTiles' | 'ReducePower' | 'ReducePopulation')[] = ['KillLeader', 'OccupyTiles', 'ReducePower', 'ReducePopulation'];
            f.warGoal = goals[Math.floor(Math.random() * goals.length)];
            target.warGoal = goals[Math.floor(Math.random() * goals.length)];

            this.logEvent('War', `${f.name} and ${target.name} have declared a life-and-death struggle! Sect forces marshal for conflict.`, [f.id, target.id], 9);
          }
        }
      }

      // Faction Collapse: Rise and Fall cycles
      if (f.strength < -100 || f.membersCount === 0 || f.prestige <= 0) {
        this.dissolveFaction(f);
      }

      // Leadership Succession: If leaderless, promote strongest member
      if (f.leaderId) {
          const leader = this.state.characters.find(c => c.id === f.leaderId);
          if (!leader || (leader.status !== 'Alive' && leader.status !== 'Ascended')) {
              f.leaderId = '';
          }
      }

      if (!f.leaderId || f.leaderId === '') {
          const members = this.state.characters.filter(c => c.factionId === f.id && c.status === 'Alive');
          if (members.length > 0) {
              const strongest = members.sort((a, b) => {
                  const powerA = (RealmHierarchy.indexOf(a.realm) + 1) * 100 + a.power;
                  const powerB = (RealmHierarchy.indexOf(b.realm) + 1) * 100 + b.power;
                  return powerB - powerA;
              })[0];
              f.leaderId = strongest.id;
              strongest.renown += 100;
              this.logEvent('Diplomacy', `${strongest.name} has been chosen as the new leader of ${f.name}!`, [strongest.id, f.id], 5);
              strongest.history.push(`Became leader of ${f.name}`);
          }
      }
    });

    // Spontaneous Founding & Sect Splintering
    if (this.state.factions.length < 15 && Math.random() < 0.05) {
      // Golden Core (or Foundation Establishment) cultivators can start a sect.
      // If we use Realm index >= 2, we get more factions faster.
      const candidates = this.state.characters.filter(c => c.status === 'Alive' && RealmHierarchy.indexOf(c.realm) >= 2);
      if (candidates.length > 0) {
        const founder = candidates[Math.floor(Math.random() * candidates.length)];
        // Ensure they are not already a leader
        const isLeader = this.state.factions.some(fac => fac.leaderId === founder.id);
        if (!isLeader) {
            // Optional: log if they left a faction
            const oldFaction = this.state.factions.find(fac => fac.id === founder.factionId);
            if (oldFaction) {
                oldFaction.membersCount = Math.max(0, oldFaction.membersCount - 1);
                this.logEvent('Other', `${founder.name} has splintered from ${oldFaction.name} to establish their own path!`, [founder.id, oldFaction.id], 6, 'Meso', 'Execution');
            }
            this.foundFaction(founder);
        }
      }
    }

    // Handle Influence Expansion
    this.state.factions.forEach(f => {
      this.expandInfluence(f);
    });
  }

  expandInfluence(f: Faction) {
    const myTilesStr = Object.keys(this.state.tileInfluences).filter(k => this.state.tileInfluences[k] === f.id);
    const expansionChance = 0.05 * (Math.max(100, f.strength) / 500) / (myTilesStr.length || 1);
    
    if (Math.random() < expansionChance && myTilesStr.length > 0) {
      const adjacentTiles: string[] = [];
      const otherFactionsHQs = new Set(this.state.factions.map(other => `${other.hqPos.x},${other.hqPos.y}`));
      
      myTilesStr.forEach(tileStr => {
        const [x, y] = tileStr.split(',').map(Number);
        const neighbors = this.getGridNeighbors(x, y);
        neighbors.forEach(n => {
           const nKey = `${n.x},${n.y}`;
           // Cannot expand into another sect's HQ naturally
           if (!this.state.tileInfluences[nKey] && !otherFactionsHQs.has(nKey)) {
             adjacentTiles.push(nKey);
           }
        });
      });
      if (adjacentTiles.length > 0) {
        const chosenTile = adjacentTiles[Math.floor(Math.random() * adjacentTiles.length)];
        this.state.tileInfluences[chosenTile] = f.id;
      }
    }
  }

  getGridNeighbors(x: number, y: number): {x: number, y: number}[] {
     const neighbors = [];
     if (x > 0) neighbors.push({x: x - 1, y: y});
     if (x < this.gridSize - 1) neighbors.push({x: x + 1, y: y});
     if (y > 0) neighbors.push({x: x, y: y - 1});
     if (y < this.gridSize - 1) neighbors.push({x: x, y: y + 1});
     return neighbors;
  }

  calculateFactionCombatStrength(f: Faction) {
    const members = this.state.characters.filter(c => c.factionId === f.id && c.status === 'Alive');
    return members.reduce((sum, c) => {
      const realmIdx = RealmHierarchy.indexOf(c.realm);
      // Exponential scaling: each realm is significantly stronger
      // Mortal: 100, Qi: 200, Foundation: 400, Golden Core: 800...
      const realmPower = Math.pow(2, realmIdx) * 100;
      return sum + realmPower + (c.power * (realmIdx + 1));
    }, 0);
  }

  processWarCasualties(f: Faction, enemy: Faction) {
    const fMembers = this.state.characters.filter(c => c.factionId === f.id && c.status === 'Alive');
    fMembers.forEach(m => {
      // Survival chance based on realm
      const survivalChance = 0.94 + (RealmHierarchy.indexOf(m.realm) * 0.01);
      if (Math.random() > survivalChance) {
        this.die(m, `Killed during conflict with ${enemy.name}`);
      }
    });
  }

  foundFaction(leader: Character) {
    const name = `${generateName()} Sect`;
    
    // Generate a random bright hex color
    const randomColor = '#' + Math.floor(Math.random()*16777215).toString(16).padStart(6, '0');

    const f: Faction = {
      id: `faction-${Date.now()}`,
      name,
      leaderId: leader.id,
      territory: 'Ancestral Peaks',
      hqPos: { ...leader.pos },
      color: randomColor,
      strength: 200, // Placeholder
      prestige: 50,
      ideology: Math.random() > 0.5 ? 'Righteous' : 'Demonic',
      membersCount: 1,
      atWarWith: null,
      warScore: 0,
      isSieged: false,
      resourceDenial: false,
      diplomaticRelations: [],
    };
    leader.factionId = f.id;
    // Now that leader is assigned, we can calculate real strength
    const initialPower = this.calculateFactionCombatStrength(f);
    f.strength = Math.max(200, initialPower * 0.5);
    
    leader.renown += 200;
    leader.history.push(`Founded the ${name}`);
    this.state.factions.push(f);
    
    // Set influence on HQ tile
    this.state.tileInfluences[`${f.hqPos.x},${f.hqPos.y}`] = f.id;

    this.logEvent('Founding', `${leader.name} has risen to found a new path: ${name}!`, [leader.id, f.id], 7, 'Meso', 'Execution');
  }

  dissolveFaction(f: Faction) {
    this.logEvent('Collapse', `The ancient legacy of ${f.name} has vanished from the world.`, [f.id], 8, 'Meso', 'Aftermath');
    this.state.characters.forEach(c => {
      if (c.factionId === f.id) {
        c.factionId = undefined;
        if (c.status === 'Alive') c.history.push(`${f.name} dissolved. Returning to the path of a rogue cultivator.`);
      }
    });

    // Clear influence
    Object.keys(this.state.tileInfluences).forEach(key => {
       if (this.state.tileInfluences[key] === f.id) {
          delete this.state.tileInfluences[key];
       }
    });

    // Cleanup relationships
    this.state.factions.forEach(other => {
      if (other.atWarWith === f.id) other.atWarWith = null;
      other.diplomaticRelations = other.diplomaticRelations.filter(r => r.targetFactionId !== f.id);
    });

    this.state.factions = this.state.factions.filter(fac => fac.id !== f.id);
  }

  endWar(f1: Faction, f2: Faction) {
    f1.atWarWith = null;
    f2.atWarWith = null;
    f1.warScore = 0;
    f2.warScore = 0;
    f1.isSieged = false;
    f2.isSieged = false;
    f1.resourceDenial = false;
    f2.resourceDenial = false;
  }

  resolveVictory(winner: Faction, loser: Faction) {
    this.logEvent('War', `${winner.name} achieved a total victory over ${loser.name}! They enforced their goal: ${winner.warGoal}.`, [winner.id, loser.id], 9);
    winner.prestige += 50;
    winner.strength += 300;
    loser.prestige -= 40;
    loser.strength -= 200;
    
    // Process War Goal
    if (winner.warGoal === 'OccupyTiles') {
        let occupied = 0;
        const loserTiles = Object.keys(this.state.tileInfluences).filter(k => this.state.tileInfluences[k] === loser.id);
        
        // At most 4 tiles can be taken
        const tilesToOccupy = loserTiles.sort(() => Math.random() - 0.5).slice(0, 4);
        tilesToOccupy.forEach(t => {
            this.state.tileInfluences[t] = winner.id;
            occupied++;
        });
        this.logEvent('Diplomacy', `${winner.name} occupied ${occupied} territories from ${loser.name}.`, [winner.id], 6);

        // Check if HQ was lost
        const hqKey = `${loser.hqPos.x},${loser.hqPos.y}`;
        if (this.state.tileInfluences[hqKey] === winner.id) {
            // Relocate HQ
            const remainingTiles = Object.keys(this.state.tileInfluences).filter(k => this.state.tileInfluences[k] === loser.id);
            if (remainingTiles.length > 0) {
                const newHqKey = remainingTiles[Math.floor(Math.random() * remainingTiles.length)];
                const [nx, ny] = newHqKey.split(',').map(Number);
                loser.hqPos = { x: nx, y: ny };
                this.logEvent('Diplomacy', `${loser.name} has moved its headquarters to ${nx},${ny} after losing their ancestral grounds.`, [loser.id], 7);
            } else {
                this.logEvent('Diplomacy', `${loser.name} has lost its home and has no territory left to retreat to!`, [loser.id], 3);
            }
        }
    } else if (winner.warGoal === 'KillLeader') {
        const lLeader = this.state.characters.find(c => c.id === loser.leaderId && c.status === 'Alive');
        if (lLeader) {
           this.die(lLeader, `Executed by ${winner.name} after losing the sect war.`);
        }
    } else if (winner.warGoal === 'ReducePower') {
        loser.strength -= 500;
        this.logEvent('Diplomacy', `${winner.name} crippled the spiritual foundations of ${loser.name}, devastating their strength.`, [loser.id], 6);
    } else if (winner.warGoal === 'ReducePopulation') {
        const loserMembers = this.state.characters.filter(c => c.factionId === loser.id && c.status === 'Alive');
        loserMembers.forEach(m => {
           if (Math.random() < 0.4 && m.id !== loser.leaderId) {
               this.die(m, `Massacred during the purge by ${winner.name}`);
           }
        });
    }

    // Adjust leader renown
    const wLeader = this.state.characters.find(c => c.id === winner.leaderId);
    if (wLeader) wLeader.renown += 200;
    
    const lLeader = this.state.characters.find(c => c.id === loser.leaderId);
    if (lLeader) lLeader.renown -= 100;
    
    // Occasional forced conversion of members
    const remainingLoserMembers = this.state.characters.filter(c => c.factionId === loser.id && c.status === 'Alive');
    remainingLoserMembers.forEach(m => {
        if (Math.random() < 0.25) {
            m.factionId = winner.id;
            m.history.push(`Absorbed into ${winner.name} following the great sect war.`);
        }
    });

    this.endWar(winner, loser);
    
    if (loser.strength < -100 || loser.prestige < -20 || (loser.membersCount <= 1 && Math.random() < 0.5)) {
        // Survival Relocation chance instead of dissolution
        if (Math.random() < 0.2) {
            this.relocateFaction(loser);
        } else {
            this.dissolveFaction(loser);
        }
    }
  }

  relocateFaction(f: Faction) {
    // Find a random unoccupied spot
    let attempts = 0;
    while (attempts < 50) {
      const rx = Math.floor(Math.random() * this.gridSize);
      const ry = Math.floor(Math.random() * this.gridSize);
      const key = `${rx},${ry}`;
      if (!this.state.tileInfluences[key]) {
        // Clear old influence
        Object.keys(this.state.tileInfluences).forEach(k => {
          if (this.state.tileInfluences[k] === f.id) delete this.state.tileInfluences[k];
        });
        // Move HQ and give starting tile
        f.hqPos = { x: rx, y: ry };
        this.state.tileInfluences[key] = f.id;
        f.strength = 150; // Survival boost
        f.prestige = 20;
        this.logEvent('Founding', `${f.name} has migrated to a distant land to rebuild its power!`, [f.id], 6);
        return;
      }
      attempts++;
    }
    // If no spot found, dissolution
    this.dissolveFaction(f);
  }

  getRelation(f1Id: string, f2Id: string) {
    const f1 = this.state.factions.find(f => f.id === f1Id);
    if (!f1) return null;
    let rel = f1.diplomaticRelations.find(r => r.targetFactionId === f2Id);
    if (!rel) {
        rel = { targetFactionId: f2Id, status: 'Neutral', reputation: 0 };
        f1.diplomaticRelations.push(rel);
    }
    return rel;
  }

  processDiplomacy() {
    this.state.factions.forEach(f => {
        const others = this.state.factions.filter(o => o.id !== f.id);
        if (others.length === 0) return;

        others.forEach(target => {
            const rel = this.getRelation(f.id, target.id);
            const targetRel = this.getRelation(target.id, f.id);
            if (!rel || !targetRel) return;

            // Natural drift towards 0
            rel.reputation *= 0.99;

            // Faction-wide karma impact on reputation
            const fLeader = this.state.characters.find(c => c.id === f.leaderId);
            const tLeader = this.state.characters.find(c => c.id === target.leaderId);
            
            // Ideology based friction
            if (f.ideology !== target.ideology && f.ideology !== 'Neutral' && target.ideology !== 'Neutral') {
                rel.reputation -= 1.0; // Even stronger ideological decay
                if (rel.status === 'Allied' && rel.reputation < -20) {
                    rel.status = 'Neutral'; // Alliances break under ideological pressure
                    targetRel.status = 'Neutral';
                    this.logEvent('Diplomacy', `The alliance between ${f.name} and ${target.name} has collapsed due to irreconcilable ideological differences.`, [f.id, target.id], 6);
                }
            } else if (f.ideology === target.ideology && f.ideology !== 'Neutral') {
                rel.reputation += 0.2; // Stronger ideological affinity
            }

            // Sync statuses for mutual relations
            if (rel.status === 'Allied') targetRel.status = 'Allied';
            if (rel.status === 'Hostile') targetRel.status = 'Hostile';

            // Forced status by war
            if (f.atWarWith === target.id) {
                rel.reputation -= 2;
                rel.status = 'Hostile';
                targetRel.status = 'Hostile';
            }

            // Random diplomatic attempts
            if (Math.random() < 0.05) {
                this.performDiplomaticAction(f, target, rel, targetRel);
            }
        });
    });
  }

  performDiplomaticAction(f: Faction, target: Faction, rel: any, targetRel: any) {
    const roll = Math.random();
    
    // Ideology alignment check
    const ideologiesMatch = f.ideology === target.ideology && f.ideology !== 'Neutral';
    const ideologiesClash = f.ideology !== target.ideology && f.ideology !== 'Neutral' && target.ideology !== 'Neutral';

    if (roll < 0.2 && rel.status !== 'Allied' && f.atWarWith !== target.id) {
        // Propose Alliance
        const allianceThreshold = ideologiesMatch ? 35 : 75; // Harder to ally
        const baseChance = ideologiesMatch ? 0.35 : ideologiesClash ? 0.005 : 0.08; // Much lower base chance

        if (rel.reputation > allianceThreshold && Math.random() < baseChance) {
            rel.status = 'Allied';
            targetRel.status = 'Allied';
            rel.reputation += 25;
            targetRel.reputation += 25;
            this.logEvent('Diplomacy', `${f.name} and ${target.name} have formed a Grand Alliance! Their shared path of ${f.ideology} cultivation binds them.`, [f.id, target.id], 7);
        }
    } else if (roll < 0.4) {
        // Offer Tribute
        if (f.strength > 300 && rel.reputation < 60) {
            const amt = 50 + Math.floor(Math.random() * 50);
            f.strength -= amt;
            target.strength += amt * 0.8;
            rel.reputation += ideologiesMatch ? 25 : 15;
            this.logEvent('Diplomacy', `${f.name} sent a caravan of treasures to ${target.name} as tribute, seeking to soothe relations.`, [f.id, target.id], 4);
        }
    } else if (roll < 0.7 && rel.status !== 'Hostile') {
        // Declare Rivalry
        const rivalryThreshold = ideologiesClash ? 10 : -30;
        const rivalryChance = ideologiesClash ? 0.6 : 0.2;

        if (rel.reputation < rivalryThreshold && Math.random() < rivalryChance) {
            rel.status = 'Hostile';
            targetRel.status = 'Hostile';
            rel.reputation -= 20;
            targetRel.reputation -= 20;
            this.logEvent('Diplomacy', `${f.name} has declared ${target.name} as their mortal enemy! The clash between ${f.ideology} and ${target.ideology} ways is irreconcilable.`, [f.id, target.id], 6);
        }
    } else if (roll < 0.8 && rel.status === 'Allied') {
        // Betrayal / Break Alliance
        const betrayalChance = ideologiesClash ? 0.3 : 0.05;
        if (rel.reputation < 0 || Math.random() < betrayalChance) {
            rel.status = 'Neutral';
            targetRel.status = 'Neutral';
            rel.reputation -= 40;
            this.logEvent('Diplomacy', `${f.name} has broken their alliance with ${target.name}! The heavens weep at such perfidy.`, [f.id, target.id], 7);
        }
    }
  }

  processRelationships() {
    const alive = this.state.characters.filter(c => c.status === 'Alive');
    alive.forEach(char => {
      // Small chance to form/update relationship
      if (Math.random() < 0.05) {
        const potential = alive.filter(p => p.id !== char.id);
        if (potential.length === 0) return;
        const target = potential[Math.floor(Math.random() * potential.length)];
        
        let existingRel = char.relationships.find(r => r.targetId === target.id);
        if (existingRel) {
            // Update favor
            if (char.factionId === target.factionId && char.factionId) {
                existingRel.favor += 5;
            } else if (char.factionId && target.factionId && this.state.factions.find(f => f.id === char.factionId)?.atWarWith === target.factionId) {
                existingRel.favor -= 15;
            } else {
                existingRel.favor += (Math.random() - 0.5) * 10;
            }
            
            // Type evolution
            if (existingRel.favor > 70) existingRel.type = 'Friend';
            else if (existingRel.favor < -70) existingRel.type = 'Nemesis';
            else if (existingRel.favor < -30) existingRel.type = 'Rival';
            else existingRel.type = 'Acquaintance'; 
        } else {
            // New relationship
            let type: any = 'Acquaintance';
            let favor = (Math.random() - 0.5) * 15;

            if (char.factionId === target.factionId && char.factionId) {
                favor += 15; // Lower faction bonus
                const charIdx = RealmHierarchy.indexOf(char.realm);
                const targetIdx = RealmHierarchy.indexOf(target.realm);
                if (charIdx > targetIdx + 1 && Math.random() < 0.15) {
                     type = 'Master';
                     this.addRelationship(target, char.id, 'Disciple', favor + 30);
                } else if (favor > 20) {
                    type = 'Friend';
                }
            } else if (char.factionId && target.factionId) {
                const f1 = this.state.factions.find(f => f.id === char.factionId);
                const f2 = this.state.factions.find(f => f.id === target.factionId);
                if (f1 && f2) {
                    if (f1.atWarWith === f2.id) {
                        favor -= 50;
                        type = 'Rival';
                    } else if (f1.ideology !== f2.ideology && f1.ideology !== 'Neutral' && f2.ideology !== 'Neutral') {
                        favor -= 15; // Ideological friction for characters too
                    }
                }
            }

            this.addRelationship(char, target.id, type, favor);
            // Mutual discovery
            this.addRelationship(target, char.id, type === 'Master' ? 'Disciple' : type === 'Disciple' ? 'Master' : type, favor);
        }
      }
    });

    // Cleanup dead relationships from active view? Or keep for history.
    // We'll keep them but UI will handle filtering based on 'Alive' status if needed.
  }

  addRelationship(char: Character, targetId: string, type: any, favor: number) {
    if (!char.relationships.find(r => r.targetId === targetId)) {
        char.relationships.push({ targetId, type, favor });
    }
  }

  attemptBreakthrough(char: Character) {
    const currentIdx = RealmHierarchy.indexOf(char.realm);
    if (currentIdx === RealmHierarchy.length - 1) {
        // They are already in the final realm, they should have ascended but if they didn't, do it now.
        this.ascend(char);
        return;
    }

    const nextRealm = RealmHierarchy[currentIdx + 1];
    
    // Success chance based on talent, luck, and some randomness
    const successChance = 0.3 + (char.talent * 0.04) + (char.luck * 0.02);
    
    if (Math.random() < successChance) {
      char.realm = nextRealm;
      char.power = Math.max(10, char.power - 100); // Preserve overflow power
      
      // If this was the final breakthrough, ascend!
      if (currentIdx + 1 === RealmHierarchy.length - 1) {
          this.ascend(char);
          return;
      }

      // Life extension
      char.maxAge += (currentIdx + 1) * 100;
      char.history.push(`Broke through to ${nextRealm}`);
      this.logEvent('Breakthrough', `${char.name} broke through to ${nextRealm}!`, [char.id], 5);
    } else {
      // Failure penalties
      char.power = 70; // Set back
      char.karma -= 2;
      this.logEvent('Tribulation', `${char.name} failed to reach ${nextRealm}, suffering Qi deviation.`, [char.id], 4);
      
      // Critical failure
      if (Math.random() < 0.1) {
        this.die(char, 'Failed Tribulation');
      }
    }
  }

  ascend(char: Character) {
    char.status = 'Ascended';
    char.renown += 1000;
    this.logEvent('Breakthrough', `${char.name} has ascended to Godhood!`, [char.id], 10);
    
    // Vacate leadership upon ascension
    if (char.factionId) {
        const f = this.state.factions.find(fac => fac.id === char.factionId);
        if (f && f.leaderId === char.id) {
            f.leaderId = '';
            this.logEvent('Other', `${char.name} has left their position as leader of ${f.name} after ascending.`, [char.id, f.id], 7);
        }
    }

    this.createLegacy(char, "Ascension");
  }

  generateRandomWorldEvent() {
    const types: WorldEvent['type'][] = ['War', 'Discovery', 'Founding'];
    const type = types[Math.floor(Math.random() * types.length)];
    
    let description = '';
    let importance = 5;
    const involved: string[] = [];

    if (type === 'War') {
        const f1 = this.state.factions[0];
        const f2 = this.state.factions[1];
        description = `${f1.name} and ${f2.name} have declared war over a spirit vein!`;
        importance = 8;
        involved.push(f1.id, f2.id);
    } else if (type === 'Discovery') {
        description = `An ancient immortal cave has been unearthed in the Misty Mountains.`;
        importance = 6;
    } else if (type === 'Founding') {
        const name = 'New Wandering Sect';
        description = `A group of rogue cultivators founded the ${name}.`;
        importance = 4;
    }

    this.logEvent(type, description, involved, importance);
  }

  logEvent(
    type: WorldEvent['type'], 
    description: string, 
    involved: string[], 
    importance: number, 
    scale: EventScale = 'Micro',
    phase: EventPhase = 'Execution',
    overrides?: Partial<WorldEvent>
  ) {
    const event: WorldEvent = {
        id: `evt-${Date.now()}-${Math.random()}`,
        year: this.state.year,
        scale,
        phase,
        type,
        description,
        importance,
        involvedEntities: involved,
        consequences: [],
        tags: [],
        ...overrides
    };
    this.state.events.unshift(event);
    
    // Add to character histories
    involved.forEach(id => {
      const char = this.state.characters.find(c => c.id === id);
      if (char) {
        char.history.push(`${type}: ${description.substring(0, 50)}...`);
      }
    });

    return event;
  }

  // Get current state snapshot
  teleport(charId: string, x: number, y: number) {
    const char = this.state.characters.find(c => c.id === charId);
    if (char && char.status === 'Alive') {
      char.pos = { x, y };
      char.targetPos = { x, y };
      char.history.push("Touched by the Hand of Fate, they were plucked from one land and dropped into another.");
      this.logEvent('Discovery', `${char.name} has vanished and reappeared elsewhere in the realm!`, [char.id], 5);
    }
  }

  bestowQi(charId: string) {
    const char = this.state.characters.find(c => c.id === charId);
    if (char && char.status === 'Alive') {
      char.power += 100;
      char.history.push("A mysterious infusion of primordial Qi has surged through their meridians.");
      this.logEvent('Breakthrough', `A divine light descended upon ${char.name}, granting them immense power!`, [char.id], 7);
    }
  }

  heal(charId: string) {
    const char = this.state.characters.find(c => c.id === charId);
    if (char && char.status === 'Alive') {
      char.age = Math.max(1, char.age - 50);
      char.maxAge += 100;
      char.history.push("Consumed a legendary Life-Extending Pill, restoring their vitality.");
      this.logEvent('Breakthrough', `${char.name} has undergone a physical rebirth, extending their longevity significantly.`, [char.id], 6);
    }
  }

  curse(charId: string) {
    const char = this.state.characters.find(c => c.id === charId);
    if (char && char.status === 'Alive') {
      char.luck = Math.max(-100, char.luck - 50);
      char.karma -= 20;
      char.history.push("Cursed by an ancient baleful spirit, their fortune has withered.");
      this.logEvent('Tribulation', `A dark cloud looms over ${char.name}... misfortune followed them like a shadow.`, [char.id], 6);
    }
  }

  renameCharacter(charId: string, newName: string) {
    const char = this.state.characters.find(c => c.id === charId);
    if (char && newName.trim()) {
      char.name = newName.trim();
    }
  }

  renameFaction(factionId: string, newName: string) {
    const faction = this.state.factions.find(f => f.id === factionId);
    if (faction && newName.trim()) {
      faction.name = newName.trim();
    }
  }

  renameRegion(regionId: string, newName: string) {
    const region = this.state.regions.find(r => r.id === regionId);
    if (region && newName.trim()) {
      region.name = newName.trim();
    }
  }

  updateCharacterTraits(charId: string, traits: string[]) {
    const char = this.state.characters.find(c => c.id === charId);
    if (char) {
      char.traits = traits;
    }
  }

  pendingEvents: { year: number, evt: Partial<WorldEvent> }[] = [];

  processEvents() {
    // 0. PROCESS PENDING QUEUED EVENTS
    this.pendingEvents = this.pendingEvents.filter(p => {
      if (p.year <= this.state.year) {
        this.logEvent(
          p.evt.type || 'Other', 
          p.evt.description || '', 
          p.evt.involvedEntities || [], 
          p.evt.importance || 5, 
          p.evt.scale, 
          p.evt.phase, 
          p.evt
        );
        return false;
      }
      return true;
    });

    // 1. RANDOM CHANCE TRIGGERS
    if (Math.random() < 0.05) {
      this.triggerRandomEvent();
    }

    // 2. STATE-BASED TRIGGERS
    this.checkStateTriggers();

    // 3. EVENT CHAINING
    // (Handled within individual trigger methods by calling them sequentially or setting nextEventId)
  }

  triggerRandomEvent() {
    const roll = Math.random();

    if (roll < 0.7) {
      this.triggerMicroEvent();
    } else if (roll < 0.95) {
      this.triggerMesoEvent();
    } else {
      this.triggerMacroEvent();
    }
  }

  triggerMicroEvent() {
    const alive = this.state.characters.filter(c => c.status === 'Alive');
    if (alive.length === 0) return;
    const char = alive[Math.floor(Math.random() * alive.length)];

    const microTypes = ['Discovery', 'Duel', 'Insight'];
    const type = microTypes[Math.floor(Math.random() * microTypes.length)] as any;

    if (type === 'Discovery') {
      // Check for unclaimed legacies at current pos
      const availableLegacies = this.state.legacies.filter(l => !l.claimedById && l.location && Math.abs(l.location.x - char.pos.x) <= 1 && Math.abs(l.location.y - char.pos.y) <= 1);
      
      if (availableLegacies.length > 0 && Math.random() < 0.5) {
          const l = availableLegacies[0];
          l.claimedById = char.id;
          
          let additionalEffect = '';
          if (l.type === 'Martial Art') {
              additionalEffect = ' Their combat power surges significantly!';
              char.power += l.power * 2;
          } else if (l.type === 'Artifact') {
              additionalEffect = ' Their luck and lifespan drastically increase!';
              char.luck += 5;
              char.maxAge += 50;
              char.power += l.power;
          } else if (l.type === 'Inheritance') {
              const newTraits = ['Ambitious', 'Brave', 'Cunning', 'Persistent'];
              const potentialTrait = newTraits[Math.floor(Math.random() * newTraits.length)];
              if (!char.traits.includes(potentialTrait)) {
                  char.traits.push(potentialTrait);
                  additionalEffect = ` They gained the [${potentialTrait}] trait!`;
              } else {
                  char.talent += 3;
                  additionalEffect = ' Their talent has been fundamentally refined!';
              }
              char.power += l.power;
          } else {
              additionalEffect = ' Their foundation solidifies!';
              char.power += l.power;
          }

          this.logEvent('Discovery', `${char.name} has inherited the ${l.type} of ${l.sourceCharacterName}!${additionalEffect}`, [char.id, l.sourceCharacterId], 6, 'Micro', 'Execution', { tags: ['Legacy'] });
          char.history.push(`Inherited the legacy of ${l.sourceCharacterName}.`);
          return;
      }

      const items = ['Ancient Script', 'Spirit Herb', 'Damaged Artifact', 'Mysterious Pill'];
      const item = items[Math.floor(Math.random() * items.length)];
      this.logEvent('Discovery', `${char.name} discovered a ${item} while exploring.`, [char.id], 3, 'Micro');
      char.power += 5;

      // Delayed Chain: Multiple factions detect it -> Conflict
      if (Math.random() < 0.3 && char.factionId) {
        this.pendingEvents.push({
          year: this.state.year + 2,
          evt: {
            type: 'Conflict',
            scale: 'Meso',
            phase: 'Trigger',
            description: `Rumors of the ${item} found by ${char.name} have reached rival ears.`,
            involvedEntities: [char.id, char.factionId],
            importance: 6
          }
        });
      }
    } else if (type === 'Duel') {
      const others = alive.filter(o => o.id !== char.id && o.pos.x === char.pos.x && o.pos.y === char.pos.y);
      if (others.length > 0) {
        const opponent = others[0];
        this.logEvent('Duel', `${char.name} and ${opponent.name} engaged in a friendly spar.`, [char.id, opponent.id], 2, 'Micro');
        this.resolveDuel(char, opponent);
      }
    } else if (type === 'Insight') {
      this.logEvent('Other', `${char.name} had a sudden moment of Zen, gaining deep insight into the Dao.`, [char.id], 4, 'Micro');
      char.talent += 0.2;
    }
  }

  triggerMesoEvent() {
    if (this.state.factions.length < 2) return;
    const f1 = this.state.factions[Math.floor(Math.random() * this.state.factions.length)];
    const availableF2 = this.state.factions.filter(f => f.id !== f1.id);
    const f2 = availableF2[Math.floor(Math.random() * availableF2.length)];

    const mesoTypes = ['Conflict', 'Alliance', 'Border Dispute'];
    const type = mesoTypes[Math.floor(Math.random() * mesoTypes.length)] as any;

    if (type === 'Conflict') {
      this.logEvent('Conflict', `Tensions flare between ${f1.name} and ${f2.name} over spirit mineral rights.`, [f1.id, f2.id], 6, 'Meso', 'Trigger');
      const rel = this.getRelation(f1.id, f2.id);
      if (rel) rel.reputation -= 15;
    } else if (type === 'Alliance') {
      this.logEvent('Alliance', `${f1.name} and ${f2.name} hold a joint cultivation ceremony.`, [f1.id, f2.id], 5, 'Meso', 'Execution');
      const rel = this.getRelation(f1.id, f2.id);
      if (rel) rel.reputation += 10;
    }
  }

  triggerMacroEvent() {
    const macroTypes = ['Catastrophe', 'EraShift', 'GreatWar'];
    const type = macroTypes[Math.floor(Math.random() * macroTypes.length)] as any;

    if (type === 'EraShift') {
      const eras = ['Era of Rebirth', 'Era of Chaos', 'Eternal Night', 'Golden Age of Immortals'];
      const nextEra = eras[Math.floor(Math.random() * eras.length)];
      if (nextEra !== this.state.era) {
        this.state.era = nextEra;
        this.logEvent('EraShift', `A massive shift in the world's Qi signals the start of the ${nextEra}.`, [], 10, 'Macro');
      }
    } else if (type === 'Catastrophe') {
      this.logEvent('Catastrophe', `A spatial crack appeared, leaking chaotic energy into the world!`, [], 9, 'Macro');
      this.state.spiritQi *= 0.5;
    }
  }

  checkStateTriggers() {
    // Stat thresholds
    this.state.characters.forEach(char => {
      if (char.status !== 'Alive') return;

      // Greed trigger for traits
      if (char.traits.includes('Greedy') && Math.random() < 0.005) {
        this.logEvent('Discovery', `${char.name}'s greed led them to a hidden treasure... but at a cost.`, [char.id], 4, 'Micro');
        char.luck -= 1;
        char.power += 15;
      }

      // Revenge/Relation trigger
      char.relationships.forEach(rel => {
        if (rel.type === 'Nemesis' && Math.random() < 0.001) {
           const target = this.state.characters.find(c => c.id === rel.targetId);
           if (target && target.status === 'Alive') {
              this.logEvent('Conflict', `${char.name} has launched a surprise ambush on their nemesis, ${target.name}!`, [char.id, target.id], 7, 'Meso', 'Trigger');
              // Chain to immediate dual
              this.resolveDuel(char, target);
           }
        }
      });
    });

    // Faction triggers
    this.state.factions.forEach(f => {
      if (f.strength > 1000 && Math.random() < 0.01) {
        this.logEvent('Other', `${f.name} has reached a peak of influence, attracting many new disciples.`, [f.id], 7, 'Meso');
        f.prestige += 50;
      }
    });
  }

  processQuests() {
    this.state.characters.forEach(char => {
      if (char.status !== 'Alive') return;

      if (!char.currentQuest) {
        if (Math.random() < 0.02) {
          const types: ('FindItem' | 'DefeatRival' | 'ReachRealm' | 'SlayBeast')[] = ['FindItem', 'DefeatRival', 'ReachRealm', 'SlayBeast'];
          const type = types[Math.floor(Math.random() * types.length)];
          const id = `quest-${Date.now()}-${Math.floor(Math.random()*1000)}`;
          let description = '';
          let target = '';
          let rewardRenown = 10;
          
          if (type === 'FindItem') {
            const items = ['Blood Lotus', 'Heavenly Crystal', 'Ancient Scroll', 'Demon Core'];
            target = items[Math.floor(Math.random() * items.length)];
            description = `Find the mystical ${target}`;
            rewardRenown = 15;
          } else if (type === 'DefeatRival') {
            const rivalIds = char.relationships
              .filter(r => r.type === 'Rival' || r.type === 'Nemesis')
              .map(r => r.targetId);
            const potentialRivals = this.state.characters.filter(c => c.status === 'Alive' && rivalIds.includes(c.id));
            
            if (potentialRivals.length > 0) {
              const rival = potentialRivals[Math.floor(Math.random() * potentialRivals.length)];
              target = rival.id;
              description = `Defeat ${rival.name} to prove your strength`;
              rewardRenown = 25;
            } else {
               return; 
            }
          } else if (type === 'ReachRealm') {
            const currentIdx = RealmHierarchy.indexOf(char.realm);
            if (currentIdx < RealmHierarchy.length - 1) {
              const targetRealm = RealmHierarchy[currentIdx + 1];
              target = targetRealm;
              description = `Break through to the ${targetRealm} realm`;
              rewardRenown = 50;
            } else {
               return; 
            }
          } else if (type === 'SlayBeast') {
            target = 'Spirit Beast';
            description = `Slay a ravaging Spirit Beast in the wilderness`;
            rewardRenown = 20;
          }

          char.currentQuest = { id, type, description, target, status: 'Active', rewardRenown };
        }
      } else {
         const q = char.currentQuest;
         let complete = false;
         
         if (q.type === 'FindItem') {
           if (Math.random() < 0.02) complete = true;
         } else if (q.type === 'DefeatRival') {
           const rival = this.state.characters.find(c => c.id === q.target);
           if (!rival || rival.status !== 'Alive') {
             complete = true; 
           } else if (char.pos.x === rival.pos.x && char.pos.y === rival.pos.y) {
             if (char.power > rival.power * 0.8 && Math.random() < 0.1) {
                complete = true;
                this.logEvent('Duel', `${char.name} defeated their rival ${rival.name} to complete a quest!`, [char.id, rival.id], 4);
             }
           }
         } else if (q.type === 'ReachRealm') {
            if (RealmHierarchy.indexOf(char.realm) >= RealmHierarchy.indexOf(q.target as Realm)) {
              complete = true;
            }
         } else if (q.type === 'SlayBeast') {
            if (Math.random() < 0.01 + (char.power / 1000)) complete = true;
         }

         if (complete) {
            q.status = 'Completed';
            char.renown += q.rewardRenown;
            char.history.push(`Completed Quest: ${q.description}`);
            if (!char.quests) char.quests = [];
            char.quests.push({...q});
            char.currentQuest = undefined;
         } else {
            if (Math.random() < 0.005) {
               q.status = 'Failed';
               char.renown -= Math.floor(q.rewardRenown / 2); // Failing decreases renown
               char.history.push(`Failed Quest: ${q.description}`);
               if (!char.quests) char.quests = [];
               char.quests.push({...q});
               char.currentQuest = undefined;
            }
         }
      }
    });
  }

  getState() {
    // Optimization: Return a shallow clone of the state object
    // React's setState only checks the top-level reference if we are careful,
    // but here we want to ensure we don't do expensive deep clones.
    return { 
        ...this.state,
        characters: [...this.state.characters],
        factions: [...this.state.factions],
        events: [...this.state.events],
        legacies: [...this.state.legacies],
        regions: [...this.state.regions],
        tileInfluences: { ...this.state.tileInfluences }
    } as WorldState;
  }
}
