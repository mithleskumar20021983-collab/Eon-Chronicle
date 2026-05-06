/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import { SimulationEngine } from './engine/logic';
import { WorldState, Biome, RealmHierarchy } from './types';
import { generateNarrativeChronicle } from './services/ai';
import { cn } from './utils';
import { 
  Trophy, 
  Users, 
  History, 
  Zap, 
  Skull, 
  Star, 
  ScrollText, 
  Play, 
  Pause, 
  FastForward,
  FastForward as FasterForward,
  Eye,
  EyeOff,
  Wand2,
  Tornado,
  Medal,
  Sword,
  Swords,
  Mountain,
  Flame,
  Wind,
  Heart,
  Network,
  ShieldAlert,
  Crown,
  Pencil,
  Check,
  X,
  Sparkles,
  Video,
  VideoOff,
  PenTool,
  Map,
  Globe
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { NetworkGraph } from './components/NetworkGraph';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from 'recharts';
const biomeColors: Record<Biome, string> = {
  Grassland: 'bg-emerald-900/40',
  Mountain: 'bg-slate-800/60',
  Desert: 'bg-orange-900/40',
  Snow: 'bg-cyan-900/30',
  Volcano: 'bg-red-950/60',
  Forest: 'bg-green-950/60',
  Water: 'bg-blue-900/40'
};

const GridTile = React.memo<{
  tile: { x: number, y: number, biome: Biome, data: any },
  isSelected: boolean,
  focusedCharId: string | null,
  isMotionEnabled: boolean,
  mapMode: 'Terrain' | 'Influence',
  factionColors: Record<string, string>,
  onSelectRegion: (x: number, y: number) => void,
  onSelectFaction: (id: string) => void,
  onSelectChar: (id: string) => void
}>(({ tile, isSelected, focusedCharId, isMotionEnabled, mapMode, factionColors, onSelectRegion, onSelectFaction, onSelectChar }) => {
  const { x, y, biome, data } = tile;
  const { chars, factions, region, influenceFactionId } = data;

  const bgClass = mapMode === 'Terrain' ? biomeColors[biome] : "bg-slate-900";
  const influenceColor = mapMode === 'Influence' && influenceFactionId ? factionColors[influenceFactionId] : undefined;

  const handleInteraction = (e: any) => {
    e.stopPropagation();
    if (mapMode === 'Influence' && influenceFactionId) {
        onSelectFaction(influenceFactionId);
    } else {
        onSelectRegion(x, y);
    }
  };

  return (
    <div 
      onClick={handleInteraction}
      style={influenceColor ? { backgroundColor: influenceColor, opacity: 0.8 } : undefined}
      className={cn(
        "w-8 h-8 relative flex items-center justify-center transition-all cursor-pointer group",
        bgClass,
        isSelected && "ring-2 ring-emerald-400 z-20 scale-105 shadow-xl shadow-emerald-500/40"
      )}
    >
      {region && (
        <div className="absolute -top-6 left-1/2 -translate-x-1/2 whitespace-nowrap bg-black/80 text-[8px] font-black uppercase text-emerald-400 px-1 py-0.5 rounded opacity-0 group-hover:opacity-100 transition-opacity z-30 border border-emerald-400/20 pointer-events-none">
          {region.name}
        </div>
      )}

      {region && <Mountain size={16} className="text-white/20 absolute" />}
      
      <div className="z-10 flex flex-wrap gap-0.5 items-center justify-center p-1">
        {factions.map((f: any) => {
          const btnProps = {
            onClick: (e: any) => { e.stopPropagation(); onSelectFaction(f.id); },
            className: "w-3.5 h-3.5 rounded-sm bg-white text-black flex items-center justify-center text-[6px] font-black shadow-lg border border-black/20",
            children: f.name[0]
          };
          return isMotionEnabled ? (
            <motion.button key={f.id} layoutId={`faction-${f.id}`} {...btnProps} />
          ) : (
            <button key={f.id} {...btnProps} />
          );
        })}
        {chars.map((c: any) => {
          const btnProps = {
            onClick: (e: any) => { e.stopPropagation(); onSelectChar(c.id); },
            className: cn(
              "w-2.5 h-2.5 rounded-full flex items-center justify-center text-[5px] font-black shadow-lg border border-white/20",
              c.factionId ? "bg-blue-500 text-white" : "bg-orange-500 text-white",
              focusedCharId === c.id && "ring-2 ring-white ring-offset-1 ring-offset-black scale-125 z-30 animate-pulse"
            ),
            children: c.name[0]
          };
          return isMotionEnabled ? (
            <motion.button key={c.id} layoutId={`char-${c.id}`} {...btnProps} />
          ) : (
            <button key={c.id} {...btnProps} />
          );
        })}
      </div>
    </div>
  );
});

const AVAILABLE_TRAITS = ['Brave', 'Greedy', 'Calm', 'Arrogant', 'Kind', 'Cunning', 'Honorable', 'Ruthless', 'Lazy', 'Persistent', 'Paranoid', 'Ambitious', 'Aloof', 'Vindictive', 'Stoic'];

const TRAIT_DESCRIPTIONS: Record<string, string> = {
  Brave: 'Increases combat effectiveness and reduces fear.',
  Greedy: 'Gains more resources but may suffer from overreaching.',
  Calm: 'Higher mental stability and improved meditation results.',
  Arrogant: 'High confidence but prone to underestimating enemies.',
  Kind: 'Better relationship building and higher social standing.',
  Cunning: 'Higher chance to evade danger and better scheming.',
  Honorable: 'Respected by righteous sects, gains trust easily.',
  Ruthless: 'Effective in decisive actions, but hated by many.',
  Lazy: 'Rarely takes initiative, but saves energy for big moments.',
  Persistent: 'Unwavering focus, high breakthrough success rate.',
  Paranoid: 'Extremely careful, hard to ambush but lacks allies.',
  Ambitious: 'Driven to reach the peak, constant growth quest.',
  Aloof: 'Distant and mysterious, hard to read or influence.',
  Vindictive: 'Never forgets a slight, relentless in pursuit of revenge.',
  Stoic: 'Resilient to pain and loss, unwavering during crises.'
};

const TRAIT_STAT_INFLUENCE: Record<string, string[]> = {
  Brave: ['Power'],
  Greedy: ['Luck'],
  Calm: ['Talent'],
  Arrogant: ['Power'],
  Persistent: ['Talent'],
  Ambitious: ['Power', 'Talent'],
  Stoic: ['Power'],
  Cunning: ['Luck'],
  Lazy: ['Luck'],
  Paranoid: ['Luck']
};

export default function App() {
  const engineRef = useRef<SimulationEngine | null>(null);
  const [worldState, setWorldState] = useState<WorldState | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [speed, setSpeed] = useState(500); // ms per tick
  const [chronicle, setChronicle] = useState<string>("");
  const [isGeneratingChronicle, setIsGeneratingChronicle] = useState(false);
  const [showTable, setShowTable] = useState(false);
  const [showWeb, setShowWeb] = useState(false);
  const [showFactionInterface, setShowFactionInterface] = useState(false);
  const [showChronicle, setShowChronicle] = useState(false);
  const [archiveSearchQuery, setArchiveSearchQuery] = useState("");
  const [mapMode, setMapMode] = useState<'Terrain' | 'Influence'>('Terrain');
  const [selectedCharId, setSelectedCharId] = useState<string | null>(null);
  const [focusedCharId, setFocusedCharId] = useState<string | null>(null);

  useEffect(() => {
    engineRef.current = new SimulationEngine();
    setWorldState(engineRef.current.getState());
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        const target = e.target as HTMLElement;
        const isInput = target.tagName === 'INPUT' || 
                        target.tagName === 'TEXTAREA' || 
                        target.isContentEditable;
        
        if (!isInput) {
          e.preventDefault();
          setIsRunning(prev => !prev);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    let interval: any;
    if (isRunning) {
      interval = setInterval(() => {
        engineRef.current?.tick();
        setWorldState(engineRef.current?.getState() || null);
      }, speed);
    }
    return () => clearInterval(interval);
  }, [isRunning, speed]);

  const handleStep = () => {
    engineRef.current?.tick();
    setWorldState(engineRef.current?.getState() || null);
  };

  const handleGenerateChronicle = async () => {
    if (!worldState) return;
    setIsGeneratingChronicle(true);
    const text = await generateNarrativeChronicle(worldState);
    setChronicle(text);
    setIsGeneratingChronicle(false);
  };

  const [selectedEntity, setSelectedEntity] = useState<{ type: 'char' | 'faction' | 'region', id: string } | null>(null);
  const [editingName, setEditingName] = useState<{ type: string, id: string, name: string } | null>(null);
  const [editingTraitsId, setEditingTraitsId] = useState<string | null>(null);
  const [isMotionEnabled, setIsMotionEnabled] = useState(true);

  const handleRename = () => {
    if (!editingName) return;
    if (editingName.type === 'char') {
      engineRef.current?.renameCharacter(editingName.id, editingName.name);
    } else if (editingName.type === 'faction') {
      engineRef.current?.renameFaction(editingName.id, editingName.name);
    } else if (editingName.type === 'region') {
      engineRef.current?.renameRegion(editingName.id, editingName.name);
    }
    setWorldState(engineRef.current?.getState() || null);
    setEditingName(null);
  };

  const handleToggleTrait = (charId: string, trait: string, currentTraits: string[]) => {
    const newTraits = currentTraits.includes(trait)
      ? currentTraits.filter(t => t !== trait)
      : [...currentTraits, trait];
    
    engineRef.current?.updateCharacterTraits(charId, newTraits);
    setWorldState(engineRef.current?.getState() || null);
  };

  const aliveCharacters = React.useMemo(() => {
    if (!worldState) return [];
    return worldState.characters.filter(c => c.status === 'Alive');
  }, [worldState?.characters]);

  // Pre-calculate entity maps for optimized grid rendering
  const entityMap = React.useMemo(() => {
    if (!worldState) return {};
    const map: Record<string, { chars: typeof aliveCharacters, factions: typeof worldState.factions, region?: (typeof worldState.regions)[0] }> = {};
    
    aliveCharacters.forEach(c => {
        const key = `${c.pos.x}-${c.pos.y}`;
        if (!map[key]) map[key] = { chars: [], factions: [] };
        map[key].chars.push(c);
    });
    
    worldState.factions.forEach(f => {
        if (!f.hqPos) return; // Guard against missing hqPos
        const key = `${f.hqPos.x}-${f.hqPos.y}`;
        if (!map[key]) map[key] = { chars: [], factions: [] };
        map[key].factions.push(f);
    });
    
    worldState.regions.forEach(r => {
        const key = `${r.coords.x}-${r.coords.y}`;
        if (!map[key]) map[key] = { chars: [], factions: [] };
        map[key].region = r;
    });
    
    return map;
  }, [aliveCharacters, worldState?.factions, worldState?.regions]);

  const gridData = React.useMemo(() => {
    if (!worldState) return [];
    return worldState.grid.map((row, y) => 
      row.map((biome, x) => ({
        x, y, biome,
        data: {
            ...(entityMap[`${x}-${y}`] || { chars: [], factions: [] }),
            influenceFactionId: worldState.tileInfluences[`${x},${y}`]
        }
      }))
    );
  }, [worldState?.grid, worldState?.tileInfluences, entityMap]);

  const factionColors = React.useMemo(() => {
    const colors: Record<string, string> = {};
    worldState?.factions.forEach(f => {
      colors[f.id] = f.color;
    });
    return colors;
  }, [worldState?.factions]);

  if (!worldState) return <div className="bg-[#07090d] min-h-screen flex items-center justify-center text-emerald-400 font-mono">Initializing World Instance...</div>;

  return (
    <div className="bg-[#0b0e14] min-h-screen text-slate-200 font-sans p-4 overflow-hidden relative flex flex-col">
      {/* Phenomena Bar */}
      <AnimatePresence>
        {worldState.activePhenomenon && (
          <motion.div 
            initial={{ y: -50, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -50, opacity: 0 }}
            className="w-full bg-purple-500/10 border-b border-purple-500/30 p-2 flex items-center justify-center gap-4 z-50 shrink-0"
          >
            <ShieldAlert className="text-purple-400 animate-pulse" size={16} />
            <div className="flex gap-2 items-baseline">
                <span className="text-xs font-black uppercase text-purple-400 tracking-widest">{worldState.activePhenomenon.name}:</span>
                <span className="text-[11px] text-slate-300 font-medium italic">{worldState.activePhenomenon.description} ({worldState.activePhenomenon.duration}y)</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="max-w-[1700px] mx-auto w-full flex-1 flex flex-col min-h-0 bg-black/20 border border-white/5 rounded-3xl overflow-hidden mt-2">
        
        {/* Top Navigation / Controls */}
        <header className="flex justify-between items-center p-4 bg-white/5 border-b border-white/5 shrink-0">
          <div className="flex items-center gap-4">
            <div className="flex flex-col">
                <h1 className="text-lg font-black tracking-tight text-white uppercase flex items-center gap-2">
                  AI Cultivation World Simulator
                </h1>
                <p className="text-[9px] text-slate-500 uppercase tracking-[0.3em] font-bold">Cycle {worldState.year} • {worldState.era} • Spirit Qi {worldState.spiritQi.toFixed(0)}%</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
              <button 
                onClick={() => setShowFactionInterface(!showFactionInterface)}
                className={cn(
                  "p-2 rounded-xl border transition-all flex items-center gap-2 text-[10px] font-bold uppercase",
                  showFactionInterface ? "bg-purple-500 text-white border-purple-500 shadow-lg shadow-purple-500/20" : "bg-white/5 text-white hover:bg-white/10 border-white/5"
                )}
                title="Grand Sects Overview"
              >
                <Medal size={14} /> Sects
              </button>
              <button 
                onClick={() => setShowWeb(!showWeb)}
                className={cn(
                  "p-2 rounded-xl border transition-all flex items-center gap-2 text-[10px] font-bold uppercase",
                  showWeb ? "bg-emerald-500 text-black border-emerald-500 shadow-lg shadow-emerald-500/20" : "bg-white/5 text-white hover:bg-white/10 border-white/5"
                )}
                title="Karmic Relationship Web"
              >
                <Network size={14} /> Fates
              </button>
              <button 
                onClick={() => setShowChronicle(!showChronicle)}
                className={cn(
                  "p-2 rounded-xl border transition-all flex items-center gap-2 text-[10px] font-bold uppercase",
                  showChronicle ? "bg-amber-500 text-black border-amber-500 shadow-lg shadow-amber-500/20" : "bg-white/5 text-white hover:bg-white/10 border-white/5"
                )}
                title="AI World Chronicle"
              >
                <ScrollText size={14} /> Chronicle
              </button>
              <button 
                onClick={() => setShowTable(!showTable)}
                className="p-2 bg-white/5 text-white hover:bg-white/10 rounded-xl border border-white/5 transition-all text-[10px] font-bold uppercase flex items-center gap-2"
              >
                <Users size={14} /> Archive
              </button>
              
              <div className="w-px h-6 bg-white/10 mx-2" />
              
              <button 
                onClick={() => setMapMode(mapMode === 'Terrain' ? 'Influence' : 'Terrain')}
                className={cn(
                  "p-2 rounded-xl border transition-all flex items-center gap-2 text-[10px] font-bold uppercase",
                  mapMode === 'Influence' ? "bg-purple-500 text-white border-purple-500 shadow-lg shadow-purple-500/20" : "bg-white/5 text-white hover:bg-white/10 border-white/5"
                )}
                title="Toggle Sect Influence Map"
              >
                <Map size={14} /> {mapMode}
              </button>

              <div className="w-px h-6 bg-white/10 mx-2" />
              
              <div className="flex items-center gap-1 bg-black/20 rounded-xl p-1 border border-white/5 mr-2">
                <button
                    onClick={() => setIsMotionEnabled(!isMotionEnabled)}
                    className={cn(
                      "p-2 rounded-lg transition-all flex items-center gap-1.5 text-[9px] font-black uppercase mr-1",
                      isMotionEnabled ? "bg-emerald-500/20 text-emerald-400" : "text-slate-500 hover:text-slate-300 bg-white/5"
                    )}
                    title={isMotionEnabled ? "Disable UI Animations" : "Enable UI Animations"}
                >
                    {isMotionEnabled ? <Video size={12} /> : <VideoOff size={12} />} FX
                </button>
                <div className="w-px h-4 bg-white/10 mx-1" />
                {[
                  { label: 'Normal', ms: 1000, icon: Play },
                  { label: 'Fast', ms: 500, icon: FastForward },
                  { label: 'Hyper', ms: 100, icon: Zap }
                ].map((s) => (
                  <button
                    key={s.label}
                    onClick={() => setSpeed(s.ms)}
                    className={cn(
                      "p-2 rounded-lg transition-all flex items-center gap-1.5 text-[9px] font-black uppercase",
                      speed === s.ms ? "bg-white/10 text-white" : "text-slate-500 hover:text-slate-300"
                    )}
                    title={s.label}
                  >
                    <s.icon size={12} />
                  </button>
                ))}
              </div>

              <button 
                onClick={() => setIsRunning(!isRunning)}
                className={cn(
                  "p-2 rounded-xl transition-all border border-white/10",
                  isRunning ? "bg-red-500/20 text-red-400" : "bg-emerald-500/20 text-emerald-400"
                )}
                title={isRunning ? "Pause (Space)" : "Play (Space)"}
              >
                {isRunning ? <Pause size={14} /> : <Play size={14} />}
              </button>
              <button 
                onClick={handleStep}
                className="p-2 bg-white/5 text-white hover:bg-white/10 rounded-xl border border-white/10 transition-all font-bold text-[10px] uppercase"
                disabled={isRunning}
              >
                Next Year
              </button>
          </div>
        </header>

        <div className="flex flex-1 min-h-0 overflow-hidden">
          {/* Main Map View */}
          <main className="flex-1 overflow-auto custom-scrollbar p-6 bg-black/40 flex items-center justify-center">
             <div 
                className="grid gap-0.5 border border-white/10 p-1 bg-white/10 rounded shadow-2xl"
                style={{ 
                    gridTemplateColumns: `repeat(${worldState.grid.length}, minmax(0, 1fr))`,
                    width: 'fit-content'
                }}
             >
                {gridData.map((row, y) => (
                    row.map((tile) => (
                        <GridTile 
                            key={`${tile.x}-${tile.y}`}
                            tile={tile}
                            isSelected={selectedEntity?.type === 'region' && selectedEntity.id === `pos-${tile.x}-${tile.y}`}
                            focusedCharId={focusedCharId}
                            onSelectRegion={(x, y) => setSelectedEntity({ type: 'region', id: `pos-${x}-${y}` })}
                            onSelectFaction={(id) => setSelectedEntity({ type: 'faction', id })}
                            onSelectChar={(id) => setSelectedEntity({ type: 'char', id })}
                            isMotionEnabled={isMotionEnabled}
                            mapMode={mapMode}
                            factionColors={factionColors}
                        />
                    ))
                ))}
             </div>
          </main>

          {/* Right Sidebar - Detail View */}
          <aside className="w-[360px] bg-white/5 border-l border-white/5 flex flex-col min-h-0 backdrop-blur-md">
            <div className="flex-1 overflow-y-auto custom-scrollbar p-6">
                <AnimatePresence mode="wait">
                    {selectedEntity ? (
                        <motion.div 
                            key={selectedEntity.id}
                            initial={{ x: 20, opacity: 0 }}
                            animate={{ x: 0, opacity: 1 }}
                            exit={{ x: -20, opacity: 0 }}
                            className="space-y-6"
                        >
                            {(() => {
                                if (selectedEntity.type === 'char') {
                                    const char = worldState.characters.find(c => c.id === selectedEntity.id);
                                    if (!char) return null;
                                    const faction = worldState.factions.find(f => f.id === char.factionId);
                                    const isFocused = focusedCharId === char.id;

                                    return (
                                        <div className="space-y-6">
                                            <div className="flex items-center gap-4">
                                                <div className="relative">
                                                  <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-emerald-500 to-cyan-500 flex items-center justify-center text-2xl shadow-xl">
                                                      {char.name[0]}
                                                  </div>
                                                  <button
                                                      onClick={() => setFocusedCharId(isFocused ? null : char.id)}
                                                      className={cn(
                                                        "absolute -bottom-2 -right-2 p-1.5 rounded-lg border shadow-lg transition-all",
                                                        isFocused ? "bg-blue-500 text-white border-blue-400" : "bg-white/10 text-slate-400 border-white/10 hover:bg-white/20"
                                                      )}
                                                      title="Follow Character"
                                                  >
                                                      {isFocused ? <EyeOff size={12} /> : <Eye size={12} />}
                                                  </button>
                                                </div>
                                                <div className="flex-1">
                                                    <div className="flex items-center gap-2 group/title text-white">
                                                      {editingName?.id === char.id ? (
                                                        <div className="flex items-center gap-1 w-full">
                                                          <input 
                                                            autoFocus
                                                            className="bg-white/10 border border-emerald-500/50 rounded px-2 py-1 text-sm font-black uppercase text-white w-full outline-hidden"
                                                            value={editingName.name}
                                                            onChange={(e) => setEditingName({ ...editingName, name: e.target.value })}
                                                            onKeyDown={(e) => e.key === 'Enter' && handleRename()}
                                                          />
                                                          <button onClick={handleRename} className="p-1 hover:text-emerald-400 text-slate-400">
                                                            <Check size={14} />
                                                          </button>
                                                          <button onClick={() => setEditingName(null)} className="p-1 hover:text-red-400 text-slate-400">
                                                            <X size={14} />
                                                          </button>
                                                        </div>
                                                      ) : (
                                                        <>
                                                          <h3 className="text-xl font-black uppercase">{char.name}</h3>
                                                          <button 
                                                            onClick={() => setEditingName({ type: 'char', id: char.id, name: char.name })}
                                                            className="p-1 opacity-0 group-hover/title:opacity-100 hover:text-emerald-400 transition-all text-slate-500"
                                                          >
                                                            <Pencil size={12} />
                                                          </button>
                                                        </>
                                                      )}
                                                    </div>
                                                    <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest leading-tight">
                                                        {char.race} • {char.status}
                                                    </p>
                                                    <p className="text-xs font-black text-emerald-400 uppercase mt-0.5">{char.realm}</p>
                                                    <div className="flex flex-wrap gap-1 mt-1.5 items-center">
                                                      {char.traits?.map(trait => (
                                                        <div key={trait} className="relative group/trait">
                                                          <span className="text-[7px] font-black uppercase bg-white/10 text-slate-300 px-1 py-0.5 rounded border border-white/5 tracking-wider cursor-help">
                                                            {trait}
                                                          </span>
                                                          <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 hidden group-hover/trait:block bg-[#0f172a] text-[8px] p-2 rounded-lg shadow-2xl border border-emerald-500/30 z-[100] w-32 text-center pointer-events-none">
                                                            <p className="text-emerald-400 font-black mb-1 italic">{trait}</p>
                                                            <p className="text-slate-300 font-medium leading-tight">{TRAIT_DESCRIPTIONS[trait]}</p>
                                                          </div>
                                                        </div>
                                                      ))}
                                                      <button 
                                                        onClick={() => setEditingTraitsId(editingTraitsId === char.id ? null : char.id)}
                                                        className="p-1 hover:text-emerald-400 transition-all text-slate-500"
                                                        title="Edit Traits"
                                                      >
                                                        {editingTraitsId === char.id ? <Check size={10} /> : <Pencil size={10} />}
                                                      </button>
                                                    </div>

                                                    {editingTraitsId === char.id && (
                                                      <div className="mt-3 p-3 bg-white/5 rounded-xl border border-white/10 grid grid-cols-3 gap-1">
                                                        {AVAILABLE_TRAITS.map(trait => {
                                                          const isSelected = char.traits?.includes(trait);
                                                          return (
                                                            <div key={trait} className="relative group/trait-edit min-w-0">
                                                              <button
                                                                onClick={() => handleToggleTrait(char.id, trait, char.traits || [])}
                                                                className={cn(
                                                                  "w-full text-[8px] font-black uppercase py-1 px-1.5 rounded border transition-all truncate",
                                                                  isSelected 
                                                                    ? "bg-emerald-500/20 border-emerald-500/40 text-emerald-400" 
                                                                    : "bg-white/5 border-white/5 text-slate-500 hover:bg-white/10"
                                                                )}
                                                              >
                                                                {trait}
                                                              </button>
                                                              <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 hidden group-hover/trait-edit:block bg-[#0f172a] text-[8px] p-2 rounded-lg shadow-2xl border border-emerald-500/30 z-[100] w-32 text-center pointer-events-none">
                                                                <p className="text-emerald-400 font-black mb-1 italic">{trait}</p>
                                                                <p className="text-slate-300 font-medium leading-tight">{TRAIT_DESCRIPTIONS[trait]}</p>
                                                              </div>
                                                            </div>
                                                          );
                                                        })}
                                                      </div>
                                                    )}
                                                </div>
                                            </div>

                                            {/* Interventions */}
                                            {char.status === 'Alive' && (
                                              <div className="p-4 bg-white/5 border border-white/5 rounded-2xl">
                                                  <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] mb-3 flex items-center gap-2">
                                                      <Wand2 size={12} /> Divine Intervention
                                                  </h4>
                                                  <div className="grid grid-cols-3 gap-2">
                                                      <button 
                                                        onClick={() => { engineRef.current?.bestowQi(char.id); setWorldState(engineRef.current?.getState() || null); }}
                                                        className="flex flex-col items-center gap-1 p-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20 hover:bg-emerald-500/20 transition-all text-emerald-400"
                                                        title="Bestow 100 Power"
                                                      >
                                                          <Zap size={14} />
                                                          <span className="text-[8px] font-black uppercase">Qi</span>
                                                      </button>
                                                      <button 
                                                        onClick={() => { engineRef.current?.heal(char.id); setWorldState(engineRef.current?.getState() || null); }}
                                                        className="flex flex-col items-center gap-1 p-2 rounded-xl bg-blue-500/10 border border-blue-500/20 hover:bg-blue-500/20 transition-all text-blue-400"
                                                        title="Restore Vitality"
                                                      >
                                                          <Heart size={14} />
                                                          <span className="text-[8px] font-black uppercase">Heal</span>
                                                      </button>
                                                      <button 
                                                        onClick={() => { engineRef.current?.curse(char.id); setWorldState(engineRef.current?.getState() || null); }}
                                                        className="flex flex-col items-center gap-1 p-2 rounded-xl bg-red-500/10 border border-red-500/20 hover:bg-red-500/20 transition-all text-red-400"
                                                        title="Inflict Misfortune"
                                                      >
                                                          <Skull size={14} />
                                                          <span className="text-[8px] font-black uppercase">Curse</span>
                                                      </button>
                                                  </div>
                                              </div>
                                            )}

                                            <div className="grid grid-cols-2 gap-2">
                                                {[
                                                    { label: 'Talent', val: char.talent, icon: Star, color: 'text-yellow-500' },
                                                    { label: 'Luck', val: char.luck, icon: Zap, color: 'text-blue-500' },
                                                    { label: 'Power', val: ((RealmHierarchy.indexOf(char.realm) + 1) * 100 + char.power).toFixed(0), icon: Sword, color: 'text-red-500' },
                                                    { label: 'Renown', val: char.renown || 0, icon: Medal, color: 'text-amber-400' },
                                                    { label: 'Age', val: `${char.age}/${char.maxAge}`, icon: History, color: 'text-slate-500' },
                                                ].map(stat => {
                                                    const influencingTraits = char.traits?.filter(t => 
                                                      TRAIT_STAT_INFLUENCE[t]?.includes(stat.label)
                                                    ) || [];
                                                    const hasInfluence = influencingTraits.length > 0;

                                                    return (
                                                      <div key={stat.label} className={cn(
                                                        "p-3 bg-white/5 border border-white/5 rounded-xl relative group/stat transition-all",
                                                        hasInfluence && "border-emerald-500/20 bg-emerald-500/5"
                                                      )}>
                                                          <div className="flex items-center justify-between mb-1">
                                                              <div className="flex items-center gap-2 opacity-50">
                                                                  <stat.icon size={10} />
                                                                  <span className="text-[9px] font-black uppercase tracking-widest">{stat.label}</span>
                                                              </div>
                                                              {hasInfluence && (
                                                                <motion.div 
                                                                  animate={{ scale: [1, 1.2, 1] }} 
                                                                  transition={{ repeat: Infinity, duration: 2 }}
                                                                  className="text-emerald-400"
                                                                >
                                                                  <Sparkles size={10} />
                                                                </motion.div>
                                                              )}
                                                          </div>
                                                          <p className={cn("text-sm font-black uppercase", stat.color)}>{stat.val}</p>
                                                          
                                                          {hasInfluence && (
                                                            <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 hidden group-hover/stat:block bg-[#0f172a] text-[8px] p-2 rounded-lg shadow-2xl border border-emerald-500/30 z-[100] w-32 text-center pointer-events-none">
                                                              <p className="text-emerald-400 font-black mb-1 uppercase tracking-tighter">Trait Influences:</p>
                                                              {influencingTraits.map(t => (
                                                                <p key={t} className="text-slate-300 font-medium">✨ {t}</p>
                                                              ))}
                                                            </div>
                                                          )}
                                                      </div>
                                                    );
                                                })}
                                            </div>

                                            <div className="space-y-4">
                                                <div className="p-4 bg-white/5 border border-white/5 rounded-2xl">
                                                    <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] mb-2 flex items-center gap-2">
                                                        <Network size={12} /> Current Affinity
                                                    </h4>
                                                    <p className="text-sm font-bold text-white uppercase truncate">
                                                        {faction ? faction.name : "Rogue Cultivator"}
                                                    </p>
                                                    <p className="text-[10px] text-slate-500 mt-1 italic uppercase tracking-tighter">
                                                        Status: {char.currentTask || "Idle Cultivation"}
                                                    </p>
                                                </div>

                                                <div className="p-4 bg-white/5 border border-white/5 rounded-2xl">
                                                    <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] mb-2">Character Origin</h4>
                                                    <div className="space-y-2">
                                                        {char.history.slice(-3).map((h, i) => (
                                                            <p key={i} className="text-[11px] text-slate-400 font-serif border-l border-emerald-500/30 pl-3">
                                                                {h}
                                                            </p>
                                                        ))}
                                                    </div>
                                                </div>

                                                {((char.quests && char.quests.length > 0) || char.currentQuest) && (
                                                    <div className="p-4 bg-purple-500/5 border border-purple-500/10 rounded-2xl">
                                                        <h4 className="text-[10px] font-black text-purple-400 uppercase tracking-[0.2em] mb-2">Quests & Path</h4>
                                                        <div className="space-y-2 max-h-40 overflow-y-auto custom-scrollbar">
                                                          {char.currentQuest && (
                                                              <div className="p-2 border border-blue-500/30 bg-blue-500/10 rounded-lg">
                                                                 <div className="flex justify-between items-start mb-1">
                                                                     <span className="text-[10px] font-bold text-blue-400 uppercase tracking-widest leading-none block">Active: {char.currentQuest.type}</span>
                                                                     <span className="text-[9px] text-blue-300 font-mono flex items-center gap-1"><Medal size={10}/>+{char.currentQuest.rewardRenown}</span>
                                                                 </div>
                                                                 <p className="text-[11px] text-blue-200/80">{char.currentQuest.description}</p>
                                                              </div>
                                                          )}
                                                          {char.quests && char.quests.slice().reverse().map(q => (
                                                              <div key={q.id} className={cn("p-2 border rounded-lg", q.status === 'Completed' ? "border-emerald-500/20 bg-emerald-500/10" : "border-red-500/20 bg-red-500/10")}>
                                                                 <div className="flex justify-between items-start mb-1">
                                                                     <span className={cn("text-[10px] font-bold uppercase tracking-widest leading-none block", q.status === 'Completed' ? "text-emerald-400" : "text-red-400")}>{q.status}: {q.type}</span>
                                                                     {q.status === 'Completed' && <span className="text-[9px] text-emerald-300 font-mono flex items-center gap-1"><Medal size={10}/>+{q.rewardRenown}</span>}
                                                                     {q.status === 'Failed' && <span className="text-[9px] text-red-400 font-mono flex items-center gap-1"><Medal size={10}/>-{Math.floor(q.rewardRenown / 2)}</span>}
                                                                 </div>
                                                                 <p className={cn("text-[11px]", q.status === 'Completed' ? "text-emerald-200/80" : "text-red-200/80")}>{q.description}</p>
                                                              </div>
                                                          ))}
                                                        </div>
                                                    </div>
                                                )}

                                                {(worldState.legacies.filter(l => l.sourceCharacterId === char.id).length > 0 || worldState.legacies.filter(l => l.claimedById === char.id).length > 0) && (
                                                  <div className="p-4 bg-amber-500/5 border border-amber-500/10 rounded-2xl">
                                                    <h4 className="text-[10px] font-black text-amber-500/70 uppercase tracking-[0.2em] mb-2">Legacies & Artifacts</h4>
                                                    <div className="space-y-3 mt-3">
                                                        {worldState.legacies.filter(l => l.sourceCharacterId === char.id).map(l => (
                                                            <div key={l.id} className="text-[10px] border border-amber-500/20 bg-amber-500/10 p-2 rounded-lg">
                                                                <span className="text-amber-400 font-bold uppercase tracking-widest block mb-1">Left Behind: {l.type}</span>
                                                                <span className="text-amber-200/70">{l.description}</span>
                                                                {l.claimedById && <span className="block mt-1 text-emerald-400 italic">Claimed by a junior.</span>}
                                                            </div>
                                                        ))}
                                                        {worldState.legacies.filter(l => l.claimedById === char.id).map(l => (
                                                            <div key={l.id} className="text-[10px] border border-cyan-500/20 bg-cyan-500/10 p-2 rounded-lg">
                                                                <span className="text-cyan-400 font-bold uppercase tracking-widest block mb-1">Inherited: {l.type}</span>
                                                                <span className="text-cyan-200/70">From the venerable {l.sourceCharacterName}.</span>
                                                            </div>
                                                        ))}
                                                    </div>
                                                  </div>
                                                )}
                                            </div>
                                        </div>
                                    );
                                } else if (selectedEntity.type === 'faction') {
                                    const f = worldState.factions.find(fac => fac.id === selectedEntity.id);
                                    if (!f) return null;
                                    const leader = worldState.characters.find(c => c.id === f.leaderId);
                                    return (
                                        <div className="space-y-6">
                                            <div className="flex items-center gap-4">
                                                <div className="w-16 h-16 rounded-2xl bg-white text-black flex items-center justify-center text-2xl font-black shadow-xl">
                                                    {f.name[0]}
                                                </div>
                                                <div className="flex-1">
                                                    <div className="flex items-center gap-2 group/title text-white">
                                                      {editingName?.id === f.id ? (
                                                        <div className="flex items-center gap-1 w-full">
                                                          <input 
                                                            autoFocus
                                                            className="bg-white/10 border border-emerald-500/50 rounded px-2 py-1 text-sm font-black uppercase text-white w-full outline-hidden"
                                                            value={editingName.name}
                                                            onChange={(e) => setEditingName({ ...editingName, name: e.target.value })}
                                                            onKeyDown={(e) => e.key === 'Enter' && handleRename()}
                                                          />
                                                          <button onClick={handleRename} className="p-1 hover:text-emerald-400 text-slate-400">
                                                            <Check size={14} />
                                                          </button>
                                                          <button onClick={() => setEditingName(null)} className="p-1 hover:text-red-400 text-slate-400">
                                                            <X size={14} />
                                                          </button>
                                                        </div>
                                                      ) : (
                                                        <>
                                                          <h3 className="text-xl font-black uppercase">{f.name}</h3>
                                                          <button 
                                                            onClick={() => setEditingName({ type: 'faction', id: f.id, name: f.name })}
                                                            className="p-1 opacity-0 group-hover/title:opacity-100 hover:text-emerald-400 transition-all text-slate-500"
                                                          >
                                                            <Pencil size={12} />
                                                          </button>
                                                        </>
                                                      )}
                                                    </div>
                                                    <span className={cn(
                                                        "text-[9px] px-2 py-0.5 rounded font-black uppercase tracking-widest inline-block mt-1",
                                                        f.ideology === 'Righteous' ? "bg-emerald-500/20 text-emerald-400 shadow-[0_0_10px_rgba(16,185,129,0.2)]" : "bg-purple-500/20 text-purple-400"
                                                    )}>
                                                        {f.ideology} Sect
                                                    </span>
                                                </div>
                                            </div>

                                            <div className="grid grid-cols-2 gap-2">
                                                <div className="p-3 bg-white/5 border border-white/5 rounded-xl">
                                                    <p className="text-[9px] font-black uppercase tracking-widest text-slate-500 mb-1">Prestige</p>
                                                    <p className="text-sm font-black text-white">{f.prestige}</p>
                                                </div>
                                                <div className="p-3 bg-white/5 border border-white/5 rounded-xl">
                                                    <p className="text-[9px] font-black uppercase tracking-widest text-slate-500 mb-1">Members</p>
                                                    <p className="text-sm font-black text-white">{f.membersCount}</p>
                                                </div>
                                            </div>

                                            <div className="p-4 bg-white/5 border border-white/5 rounded-2xl">
                                                <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] mb-2 flex items-center gap-2">
                                                    <Crown size={12} /> Current Leader
                                                </h4>
                                                <div 
                                                    className="flex items-center gap-3 cursor-pointer hover:bg-white/5 p-1 -m-1 rounded-lg transition-colors"
                                                    onClick={() => leader && setSelectedEntity({ type: 'char', id: leader.id })}
                                                >
                                                    <div className="w-8 h-8 rounded-full bg-emerald-500/20 flex items-center justify-center font-bold text-emerald-400 text-xs">
                                                        {leader?.name[0] || "?"}
                                                    </div>
                                                    <p className="text-xs font-bold text-white uppercase hover:text-emerald-300 transition-colors">{leader?.name || "Vacant"}</p>
                                                </div>
                                            </div>

                                            <div className="p-4 bg-white/5 border border-white/5 rounded-2xl">
                                                <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] mb-2 flex items-center gap-2">
                                                    <Users size={12} /> Members
                                                </h4>
                                                <div className="space-y-2 max-h-40 overflow-y-auto custom-scrollbar pr-2">
                                                    {worldState.characters.filter(c => c.factionId === f.id && c.status === 'Alive').map(member => (
                                                        <div 
                                                            key={member.id} 
                                                            className="flex items-center justify-between group cursor-pointer hover:bg-white/10 p-1.5 rounded-lg transition-colors"
                                                            onClick={() => setSelectedEntity({ type: 'char', id: member.id })}
                                                        >
                                                            <div className="flex items-center gap-2 overflow-hidden">
                                                                <div className="w-6 h-6 rounded-md bg-slate-500/20 flex items-center justify-center font-bold text-slate-300 text-[10px]">
                                                                    {member.name[0]}
                                                                </div>
                                                                <span className="text-[11px] font-bold text-white uppercase truncate group-hover:text-cyan-400 transition-colors">{member.name}</span>
                                                            </div>
                                                            <div className="flex flex-col items-end">
                                                                <span className="text-[9px] font-black uppercase tracking-widest text-slate-500">
                                                                    {member.realm}
                                                                </span>
                                                                {member.id === f.leaderId && (
                                                                    <span className="text-[8px] font-black uppercase text-emerald-500">Leader</span>
                                                                )}
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>

                                            {f.atWarWith && (
                                                <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-2xl">
                                                    <h4 className="text-[10px] font-black text-red-400 uppercase tracking-[0.2em] mb-1 flex items-center gap-2">
                                                        <Sword size={12} /> Sect War
                                                    </h4>
                                                    <p className="text-xs text-white/80 font-bold uppercase">
                                                        Conflict with {worldState.factions.find(fac => fac.id === f.atWarWith)?.name}
                                                    </p>
                                                    <p className="text-[10px] text-red-300 font-bold uppercase mt-1">
                                                        Goal: {f.warGoal}
                                                    </p>
                                                </div>
                                            )}

                                            {f.diplomaticRelations && f.diplomaticRelations.length > 0 && (
                                                <div className="p-4 bg-white/5 border border-white/5 rounded-2xl">
                                                    <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] mb-3 flex items-center gap-2">
                                                        <Network size={12} /> Diplomacy
                                                    </h4>
                                                    <div className="space-y-2">
                                                        {f.diplomaticRelations.map(rel => {
                                                            const targetFac = worldState.factions.find(tf => tf.id === rel.targetFactionId);
                                                            if (!targetFac) return null;
                                                            return (
                                                                <div key={rel.targetFactionId} className="flex items-center justify-between group">
                                                                    <div className="flex items-center gap-2 overflow-hidden">
                                                                        <div className="w-5 h-5 rounded bg-white text-black text-[8px] flex items-center justify-center font-black shrink-0">
                                                                            {targetFac.name[0]}
                                                                        </div>
                                                                        <span className="text-[10px] font-bold text-white uppercase truncate">{targetFac.name}</span>
                                                                    </div>
                                                                    <div className="flex items-center gap-2">
                                                                        <span className={cn(
                                                                            "text-[8px] px-1.5 py-0.5 rounded font-black uppercase tracking-tighter",
                                                                            rel.status === 'Allied' ? "bg-emerald-500/20 text-emerald-400" : 
                                                                            rel.status === 'Hostile' ? "bg-red-500/20 text-red-500" : 
                                                                            "bg-slate-500/20 text-slate-400"
                                                                        )}>
                                                                            {rel.status}
                                                                        </span>
                                                                    </div>
                                                                </div>
                                                            );
                                                        })}
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    );
                                } else {
                                    // Region selected
                                    const coords = selectedEntity.id.split('-').slice(1).map(Number);
                                    const region = worldState.regions.find(r => r.coords.x === coords[0] && r.coords.y === coords[1]);
                                    const biome = worldState.grid[coords[1]][coords[0]];
                                    return (
                                        <div className="space-y-6">
                                            <div className="flex items-center gap-4">
                                                <div className={cn("w-16 h-16 rounded-2xl flex items-center justify-center text-white shadow-xl", biomeColors[biome])}>
                                                    <Mountain size={32} className="opacity-50" />
                                                </div>
                                                <div className="flex-1">
                                                    <div className="flex items-center gap-2 group/title text-white">
                                                      {editingName?.id === (region?.id || `pos-${coords[0]}-${coords[1]}`) ? (
                                                        <div className="flex items-center gap-1 w-full">
                                                          <input 
                                                            autoFocus
                                                            className="bg-white/10 border border-emerald-500/50 rounded px-2 py-1 text-sm font-black uppercase text-white w-full outline-hidden"
                                                            value={editingName.name}
                                                            onChange={(e) => setEditingName({ ...editingName, name: e.target.value })}
                                                            onKeyDown={(e) => e.key === 'Enter' && handleRename()}
                                                          />
                                                          <button onClick={handleRename} className="p-1 hover:text-emerald-400 text-slate-400">
                                                            <Check size={14} />
                                                          </button>
                                                          <button onClick={() => setEditingName(null)} className="p-1 hover:text-red-400 text-slate-400">
                                                            <X size={14} />
                                                          </button>
                                                        </div>
                                                      ) : (
                                                        <>
                                                          <h3 className="text-xl font-black uppercase">{region?.name || "Silent Wilderness"}</h3>
                                                          {region && (
                                                            <button 
                                                              onClick={() => setEditingName({ type: 'region', id: region.id, name: region.name })}
                                                              className="p-1 opacity-0 group-hover/title:opacity-100 hover:text-emerald-400 transition-all text-slate-500"
                                                            >
                                                              <Pencil size={12} />
                                                            </button>
                                                          )}
                                                        </>
                                                      )}
                                                    </div>
                                                    <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">{biome} Biome</p>
                                                    <p className="text-xs font-black text-emerald-400 uppercase mt-0.5">X:{coords[0]} Y:{coords[1]}</p>
                                                </div>
                                            </div>

                                            <div className="space-y-4">
                                                <div className="p-4 bg-white/5 border border-white/5 rounded-2xl">
                                                    <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] mb-3">Qi Resonance</h4>
                                                    <div className="flex justify-between items-center text-xs font-mono mb-2">
                                                        <span className="text-slate-400 uppercase">Ambient Qi</span>
                                                        <span className="text-emerald-400">{(region?.qiDensity || 0.5).toFixed(2)} density</span>
                                                    </div>
                                                    <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden">
                                                        <motion.div className="h-full bg-emerald-500" animate={{ width: `${(region?.qiDensity || 0.5) * 50}%` }} />
                                                    </div>
                                                </div>

                                                <div className="p-4 bg-white/5 border border-white/5 rounded-2xl">
                                                    <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] mb-3 leading-none">Resources</h4>
                                                    <div className="flex flex-wrap gap-2">
                                                        {(region?.resources || ['Common Minerals']).map(res => (
                                                            <span key={res} className="text-[9px] px-2 py-0.5 bg-white/5 border border-white/10 rounded uppercase font-bold text-slate-400">{res}</span>
                                                        ))}
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    );
                                }
                            })()}
                        </motion.div>
                    ) : (
                        <div className="flex flex-col items-center justify-center h-full opacity-20 text-center space-y-4">
                            <ScrollText size={64} className="mx-auto" />
                            <div>
                                <p className="text-sm font-black uppercase tracking-[0.2em]">Void of Observation</p>
                                <p className="text-[10px] italic font-serif">Select an entity on the grid map to witness its karma.</p>
                            </div>
                        </div>
                    )}
                </AnimatePresence>
            </div>

            {/* Mini Event Log */}
            <div className="h-64 border-t border-white/10 bg-black/40 p-4 font-mono flex flex-col">
                <h4 className="text-[8px] font-black text-slate-500 uppercase tracking-widest mb-3 flex items-center justify-between shrink-0">
                    Temporal Stream
                    <span className="animate-pulse">● LIVE</span>
                </h4>
                <div className="overflow-y-auto flex-grow custom-scrollbar space-y-2 pr-1">
                    {worldState.events.slice(0, 15).map(evt => (
                        <div key={evt.id} className="group border-l-2 border-white/5 pl-2 py-1 hover:border-emerald-500/30 transition-all">
                            <div className="flex items-center gap-2 mb-0.5">
                                <span className="text-[9px] text-slate-600">[{evt.year}]</span>
                                <span className={cn(
                                    "text-[7px] px-1 rounded font-black uppercase tracking-tighter",
                                    evt.scale === 'Macro' ? "bg-red-500/20 text-red-400" :
                                    evt.scale === 'Meso' ? "bg-amber-500/20 text-amber-400" :
                                    "bg-blue-500/20 text-blue-400"
                                )}>
                                    {evt.scale}
                                </span>
                                <span className={cn(
                                    "text-[7px] px-1 rounded font-black uppercase tracking-tighter border border-white/10 text-slate-500",
                                    evt.phase === 'Trigger' && "border-white/20 text-white"
                                )}>
                                    {evt.phase}
                                </span>
                                <span className={cn(
                                    "text-[8px] font-bold uppercase ml-auto",
                                    evt.type === 'War' ? "text-red-400" : 
                                    evt.type === 'Alliance' ? "text-emerald-400" : 
                                    evt.type === 'Discovery' ? "text-cyan-400" : 
                                    "text-slate-400"
                                )}>{evt.type}</span>
                            </div>
                            <p className="text-[10px] text-slate-300 leading-tight">
                                {evt.description}
                                {evt.involvedEntities.length > 0 && (
                                    <span className="text-[8px] text-slate-500 block mt-1 italic">
                                        Entities: {evt.involvedEntities.length} involved
                                    </span>
                                )}
                            </p>
                        </div>
                    ))}
                </div>
            </div>
          </aside>
        </div>
      </div>

      {/* Faction Interface Overlay */}
      <AnimatePresence>
        {showFactionInterface && (
          <motion.div 
            initial={{ opacity: 0, backdropFilter: "blur(0px)" }}
            animate={{ opacity: 1, backdropFilter: "blur(24px)" }}
            exit={{ opacity: 0, backdropFilter: "blur(0px)" }}
            className="fixed inset-0 z-[100] bg-black/60 p-8 flex flex-col"
          >
            <div className="max-w-6xl mx-auto w-full flex flex-col h-full bg-[#0b0e14] border border-white/10 rounded-3xl overflow-hidden shadow-2xl">
              <div className="flex justify-between items-center p-6 border-b border-white/5 bg-white/5">
                <div className="flex items-center gap-3">
                  <Medal className="text-purple-400" />
                  <h2 className="text-2xl font-black text-white uppercase tracking-[0.2em]">Grand Sects & Factions</h2>
                </div>
                <button onClick={() => setShowFactionInterface(false)} className="p-3 hover:bg-white/10 bg-white/5 rounded-full border border-white/10 transition-all">
                  <Skull size={20} className="text-slate-400" />
                </button>
              </div>
              <div className="flex-grow overflow-auto custom-scrollbar p-6">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {worldState.factions.map((f) => {
                    const leader = worldState.characters.find(c => c.id === f.leaderId);
                    const members = worldState.characters.filter(c => c.factionId === f.id && c.status === 'Alive');
                    
                    return (
                      <div 
                        key={f.id} 
                        className="bg-white/5 border border-white/10 rounded-2xl p-6 space-y-4 hover:border-purple-500/30 hover:bg-white/10 cursor-pointer transition-colors group"
                        onClick={() => {
                          setShowFactionInterface(false);
                          setSelectedEntity({ type: 'faction', id: f.id });
                        }}
                      >
                         <div className="flex items-center justify-between">
                            <div className="flex items-center gap-4">
                              <div className="w-12 h-12 rounded-xl bg-white text-black flex items-center justify-center text-xl font-black shadow-lg group-hover:scale-110 transition-transform">
                                {f.name[0]}
                              </div>
                              <div>
                                <div className="flex items-center gap-2 group/title" onClick={(e) => e.stopPropagation()}>
                                  {editingName?.id === f.id ? (
                                    <div className="flex items-center gap-1">
                                      <input 
                                        autoFocus
                                        className="bg-white/10 border border-emerald-500/50 rounded px-2 py-0.5 text-xs font-black uppercase text-white w-32 outline-hidden"
                                        value={editingName.name}
                                        onChange={(e) => setEditingName({ ...editingName, name: e.target.value })}
                                        onKeyDown={(e) => {
                                            if (e.key === 'Enter') handleRename();
                                        }}
                                      />
                                      <button onClick={(e) => { e.stopPropagation(); handleRename(); }} className="p-1 hover:text-emerald-400 text-slate-400">
                                        <Check size={12} />
                                      </button>
                                      <button onClick={(e) => { e.stopPropagation(); setEditingName(null); }} className="p-1 hover:text-red-400 text-slate-400">
                                        <X size={12} />
                                      </button>
                                    </div>
                                  ) : (
                                    <>
                                      <h3 className="text-lg font-black text-white uppercase leading-none">{f.name}</h3>
                                      <button 
                                        onClick={(e) => { e.stopPropagation(); setEditingName({ type: 'faction', id: f.id, name: f.name }); }}
                                        className="p-1 opacity-0 group-hover/title:opacity-100 hover:text-emerald-400 transition-all text-slate-500"
                                      >
                                        <Pencil size={12} />
                                      </button>
                                    </>
                                  )}
                                </div>
                                <span className={cn(
                                  "text-[8px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded mt-2 inline-block",
                                  f.ideology === 'Righteous' ? "bg-emerald-500/10 text-emerald-400" : 
                                  f.ideology === 'Demonic' ? "bg-purple-500/10 text-purple-400" :
                                  "bg-slate-500/10 text-slate-400"
                                )}>
                                  {f.ideology} Path
                                </span>
                              </div>
                            </div>
                            <div className="text-right">
                              <p className="text-[9px] font-black text-slate-500 uppercase tracking-widest">Strength</p>
                              <p className="text-lg font-black text-white font-mono">{f.strength.toFixed(0)}</p>
                            </div>
                         </div>

                          {f.atWarWith && (
                            <div className={cn(
                              "p-3 rounded-2xl mb-4 border transition-all",
                              f.warScore > 30 ? "bg-emerald-500/5 border-emerald-500/20" : 
                              f.warScore < -30 ? "bg-red-500/5 border-red-500/20" : 
                              "bg-amber-500/5 border-amber-500/20"
                            )}>
                              <div className="flex justify-between items-center mb-2">
                                <div className="flex items-center gap-2">
                                  <Swords size={12} className={f.warScore >= 0 ? "text-emerald-400" : "text-red-400"} />
                                  <p className="text-[9px] font-black text-white uppercase tracking-[0.15em]">Sect Conflict</p>
                                </div>
                                <div className="flex gap-1">
                                  {f.isSieged && <span className="bg-red-500 text-white text-[7px] px-1 rounded-sm font-black uppercase">Sieged</span>}
                                  {f.resourceDenial && <span className="bg-orange-600 text-white text-[7px] px-1 rounded-sm font-black uppercase">Blockaded</span>}
                                </div>
                              </div>
                              <div className="flex items-center gap-3 mb-1">
                                <div className="flex-grow bg-white/10 h-1.5 rounded-full overflow-hidden relative">
                                  <div className="absolute left-1/2 top-0 bottom-0 border-r border-white/20 z-10" />
                                  <div 
                                    className={cn(
                                       "h-full transition-all duration-700 relative",
                                       f.warScore >= 0 ? "bg-emerald-500" : "bg-red-500"
                                    )}
                                    style={{ 
                                      width: `${Math.abs(f.warScore) / 2}%`,
                                      marginLeft: f.warScore >= 0 ? '50%' : `${50 - Math.abs(f.warScore) / 2}%`
                                    }}
                                  />
                                </div>
                                <span className={cn(
                                  "text-[10px] font-black font-mono w-8 text-right",
                                  f.warScore > 0 ? "text-emerald-400" : f.warScore < 0 ? "text-red-400" : "text-slate-400"
                                )}>
                                  {f.warScore > 0 ? '+' : ''}{f.warScore.toFixed(0)}
                                </span>
                              </div>
                              <div className="flex justify-between items-center text-[9px] font-black uppercase text-slate-400">
                                  <span>vs {worldState.factions.find(fac => fac.id === f.atWarWith)?.name}</span>
                                  <span className="text-red-400">Goal: {f.warGoal}</span>
                              </div>
                            </div>
                          )}

                         <div className="grid grid-cols-2 gap-4 border-y border-white/5 py-4">
                            <div>
                              <p className="text-[9px] font-black text-slate-500 uppercase tracking-widest mb-1">Prestige</p>
                              <p className="text-sm font-bold text-white leading-none">{f.prestige}</p>
                            </div>
                            <div>
                              <p className="text-[9px] font-black text-slate-500 uppercase tracking-widest mb-1">Members</p>
                              <p className="text-sm font-bold text-white leading-none">{members.length}</p>
                            </div>
                         </div>

                         <div>
                            <p className="text-[9px] font-black text-slate-500 uppercase tracking-widest mb-2 flex items-center gap-2">
                              <Crown size={10} /> Grandmaster
                            </p>
                            <div className="flex items-center gap-2 p-2 bg-white/5 rounded-lg border border-white/5">
                               <div className="w-6 h-6 rounded-full bg-emerald-500/20 flex items-center justify-center text-[10px] font-black text-emerald-400">
                                  {leader?.name[0] || "?"}
                               </div>
                               <span className="text-xs font-bold text-slate-200 uppercase truncate">
                                  {leader?.name || "Vacant Throne"}
                               </span>
                            </div>
                         </div>

                         <div>
                            <p className="text-[9px] font-black text-slate-500 uppercase tracking-widest mb-2 flex items-center gap-2">
                              <Network size={10} /> Diplomacy
                            </p>
                            <div className="flex flex-wrap gap-2">
                              {f.diplomaticRelations.map(rel => {
                                const targetFac = worldState.factions.find(tf => tf.id === rel.targetFactionId);
                                if (!targetFac) return null;
                                return (
                                  <div key={rel.targetFactionId} className="flex items-center gap-1.5 px-2 py-1 bg-white/5 border border-white/5 rounded-md">
                                    <div className="w-4 h-4 rounded-sm bg-white text-black text-[7px] flex items-center justify-center font-black">
                                      {targetFac.name[0]}
                                    </div>
                                    <span className={cn(
                                      "text-[9px] font-black uppercase",
                                      rel.status === 'Allied' ? "text-emerald-400" :
                                      rel.status === 'Hostile' ? "text-red-400" :
                                      "text-slate-400"
                                    )}>
                                      {rel.status}
                                    </span>
                                  </div>
                                );
                              })}
                            </div>
                         </div>

                         {f.atWarWith && (
                           <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-xl animate-pulse">
                             <p className="text-[9px] font-black text-red-500 uppercase tracking-widest mb-1 flex items-center gap-2">
                                <Sword size={10} /> Total War
                             </p>
                             <p className="text-[10px] font-bold text-white uppercase">
                               Engaged with {worldState.factions.find(fac => fac.id === f.atWarWith)?.name}
                             </p>
                             <p className="text-[9px] text-red-300 font-bold uppercase mt-1">
                                Goal: {f.warGoal}
                             </p>
                           </div>
                         )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Full-Screen Table Overlay - Archive of Transience */}
      <AnimatePresence>
          {showTable && (
            <motion.div 
              initial={{ opacity: 0, backdropFilter: "blur(0px)" }}
              animate={{ opacity: 1, backdropFilter: "blur(24px)" }}
              exit={{ opacity: 0, backdropFilter: "blur(0px)" }}
              className="fixed inset-0 z-[100] bg-black/60 p-8 flex flex-col"
            >
              <div className="max-w-6xl mx-auto w-full flex flex-col h-full bg-[#0b0e14] border border-white/10 rounded-3xl overflow-hidden shadow-2xl">
                <div className="flex justify-between items-center p-6 border-b border-white/5 bg-white/5">
                  <div className="flex items-center gap-3">
                    <History className="text-emerald-400" />
                    <h2 className="text-2xl font-black text-white uppercase tracking-[0.2em]">Archive of Transience</h2>
                  </div>
                  <div className="flex items-center gap-4">
                    <input
                      type="text"
                      placeholder="SEARCH CULTIVATORS..."
                      value={archiveSearchQuery}
                      onChange={(e) => setArchiveSearchQuery(e.target.value)}
                      className="bg-white/5 border border-white/10 rounded-lg px-3 py-1.5 text-xs text-white uppercase tracking-widest outline-none focus:border-emerald-500/50"
                    />
                    <button onClick={() => { setShowTable(false); setArchiveSearchQuery(""); }} className="p-3 hover:bg-white/10 bg-white/5 rounded-full border border-white/10 transition-all">
                      <Skull size={20} className="text-slate-400" />
                    </button>
                  </div>
                </div>
                <div className="flex-grow overflow-auto custom-scrollbar">
                  <table className="w-full text-left border-collapse">
                    <thead className="sticky top-0 bg-[#0d0d0d] z-10">
                      <tr className="text-[10px] uppercase font-black text-slate-500 tracking-widest border-b border-white/10">
                        <th className="p-5">Character</th>
                        <th className="p-5">Faction</th>
                        <th className="p-5">Realm</th>
                        <th className="p-5">Status</th>
                        <th className="p-5 text-right">Age</th>
                      </tr>
                    </thead>
                    <tbody>
                      {worldState.characters
                        .filter(char => char.name.toLowerCase().includes(archiveSearchQuery.toLowerCase()))
                        .map((char) => (
                        <tr 
                          key={char.id} 
                          onClick={() => { setSelectedEntity({ type: 'char', id: char.id }); setShowTable(false); }}
                          className="hover:bg-white/5 transition-colors border-b border-white/5 font-mono text-xs cursor-pointer"
                        >
                          <td className="p-5">
                            <div className="flex flex-col">
                                <span className="font-sans font-black text-white uppercase tracking-tight">{char.name}</span>
                                <span className="text-[9px] text-slate-500 uppercase">{char.race}</span>
                            </div>
                          </td>
                          <td className="p-5">
                            {char.factionId ? (
                                <span className="text-xs text-blue-400 font-black uppercase">
                                    {worldState.factions.find(f => f.id === char.factionId)?.name}
                                </span>
                            ) : (
                                <span className="text-[10px] text-orange-400/60 font-black uppercase tracking-widest border border-orange-400/20 px-1.5 py-0.5 rounded">Rogue</span>
                            )}
                          </td>
                          <td className="p-5 text-emerald-400 font-black uppercase">{char.realm}</td>
                          <td className="p-5">
                             <span className={cn(
                               "px-2 py-0.5 rounded-[4px] text-[10px] font-black uppercase",
                               char.status === 'Alive' ? "bg-emerald-500/10 text-emerald-400" : "bg-red-500/10 text-red-500"
                             )}>{char.status}</span>
                          </td>
                          <td className="p-5 text-right text-slate-500">{char.age} / {char.maxAge}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

      {/* Narrative Chronicle Overlay */}
      <AnimatePresence>
        {showChronicle && (
          <motion.div 
            initial={{ opacity: 0, backdropFilter: "blur(0px)" }}
            animate={{ opacity: 1, backdropFilter: "blur(24px)" }}
            exit={{ opacity: 0, backdropFilter: "blur(0px)" }}
            className="fixed inset-0 z-[100] bg-black/60 p-8 flex flex-col"
          >
            <div className="max-w-4xl mx-auto w-full flex flex-col h-full bg-[#0b0e14] border border-white/10 rounded-3xl overflow-hidden shadow-2xl">
              <div className="flex justify-between items-center p-6 border-b border-white/5 bg-white/5">
                <div className="flex items-center gap-3">
                  <ScrollText className="text-amber-400" />
                  <h2 className="text-2xl font-black text-white uppercase tracking-[0.2em]">World Chronicle</h2>
                </div>
                <div className="flex items-center gap-4">
                  <button 
                    onClick={handleGenerateChronicle}
                    disabled={isGeneratingChronicle}
                    className="px-4 py-2 bg-amber-500/20 text-amber-400 hover:bg-amber-500/30 rounded-xl border border-amber-500/50 uppercase text-xs font-black tracking-widest transition-all disabled:opacity-50 flex items-center gap-2"
                  >
                    {isGeneratingChronicle ? (
                        <>
                            <Sparkles className="animate-spin" size={14} /> Tracing Karma...
                        </>
                    ) : (
                        <>
                            <PenTool size={14} /> Scribe Chronicle
                        </>
                    )}
                  </button>
                  <button onClick={() => setShowChronicle(false)} className="p-3 hover:bg-white/10 bg-white/5 rounded-full border border-white/10 transition-all">
                    <X size={20} className="text-slate-400" />
                  </button>
                </div>
              </div>
              <div className="flex-grow overflow-auto custom-scrollbar p-8">
                 {chronicle ? (
                     <div className="max-w-none text-slate-300 whitespace-pre-wrap leading-relaxed font-serif text-lg">
                         {chronicle}
                     </div>
                 ) : (
                     <div className="h-full flex flex-col items-center justify-center text-white/20">
                         <ScrollText size={64} className="mb-4 text-white/10" />
                         <p className="tracking-widest uppercase font-black text-sm text-center">The scroll is blank<br /><span className="text-xs font-medium opacity-50 mt-2 block">Click Scribe Chronicle to generate the history.</span></p>
                     </div>
                 )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

        {/* Relationship Web Overlay - The Karmic Nexus */}
        <AnimatePresence>
          {showWeb && (
            <motion.div 
              initial={{ opacity: 0, backdropFilter: "blur(0px)" }}
              animate={{ opacity: 1, backdropFilter: "blur(24px)" }}
              exit={{ opacity: 0, backdropFilter: "blur(0px)" }}
              className="fixed inset-0 z-[100] bg-black/80 p-8 flex flex-col items-center justify-center"
            >
              <div className="max-w-6xl w-full h-full bg-[#0b0e14] border border-white/10 rounded-[32px] p-8 flex flex-col backdrop-blur-2xl overflow-hidden shadow-2xl">
                <div className="flex justify-between items-center mb-8 shrink-0">
                  <div>
                    <h2 className="text-3xl font-black text-white uppercase tracking-tighter flex items-center gap-3">
                      <Network className="text-emerald-400 shrink-0" size={32} />
                      The Karmic Nexus
                    </h2>
                    <p className="text-[10px] text-slate-500 uppercase font-black tracking-[0.3em] mt-1">Intertwined Fates of the {worldState.era}</p>
                  </div>
                  <button onClick={() => setShowWeb(false)} className="p-4 bg-white/5 hover:bg-white/10 rounded-full border border-white/10 transition-all active:scale-90 group">
                    <Skull className="text-slate-400 group-hover:text-red-400 transition-colors" />
                  </button>
                </div>

                <div className="flex-1 grid grid-cols-12 gap-8 min-h-0">
                    <div className="col-span-4 flex flex-col min-h-0 border-r border-white/5 pr-4">
                        <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">Select Soul Entry</h3>
                        <div className="flex-1 overflow-y-auto custom-scrollbar space-y-2 pr-2">
                            {aliveCharacters.map(char => (
                                <button
                                    key={char.id}
                                    onClick={() => setSelectedCharId(char.id)}
                                    className={cn(
                                        "w-full p-4 rounded-2xl border transition-all text-left flex items-center gap-4 group",
                                        selectedCharId === char.id 
                                            ? "bg-emerald-500/20 border-emerald-500/50" 
                                            : "bg-white/5 border-white/5 hover:bg-white/10"
                                    )}
                                >
                                    <div className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center font-black text-xs">
                                        {char.name[0]}
                                    </div>
                                    <div className="flex-1 min-w-0 font-sans">
                                        <p className="text-sm font-black text-white uppercase truncate">{char.name}</p>
                                        <p className="text-[9px] text-slate-500 font-mono uppercase">
                                            {char.factionId ? worldState.factions.find(f=>f.id === char.factionId)?.name : "Rogue Cultivator"}
                                        </p>
                                    </div>
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="col-span-8 bg-black/40 rounded-3xl border border-white/5 relative flex flex-col min-h-0 overflow-hidden">
                        <NetworkGraph 
                            characters={aliveCharacters} 
                            factions={worldState.factions}
                            onSelectCharacter={(c) => setSelectedCharId(c.id)}
                        />
                        
                        {/* Summary Detail Overlay */}
                        <AnimatePresence>
                            {selectedCharId && (
                                <motion.div 
                                    initial={{ y: 50, opacity: 0 }}
                                    animate={{ y: 0, opacity: 1 }}
                                    exit={{ y: 50, opacity: 0 }}
                                    className="absolute bottom-4 left-4 right-4 bg-[#0b0e14]/90 backdrop-blur-xl border border-white/10 rounded-2xl p-4 flex items-center gap-6 shadow-2xl overflow-hidden"
                                >
                                    {(() => {
                                        const char = worldState.characters.find(c => c.id === selectedCharId);
                                        if (!char) return null;
                                        return (
                                            <>
                                                <div className="w-16 h-16 rounded-xl bg-gradient-to-tr from-emerald-500 to-cyan-500 flex items-center justify-center text-2xl font-black text-white shadow-lg shrink-0">
                                                    {char.name[0]}
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <h4 className="text-lg font-black text-white uppercase tracking-tight truncate">{char.name}</h4>
                                                    <div className="flex gap-3 items-center">
                                                        <p className="text-emerald-400 text-[10px] font-black uppercase font-mono">{char.realm}</p>
                                                        <div className="w-1 h-1 rounded-full bg-slate-700" />
                                                        <p className="text-slate-400 text-[10px] font-black uppercase tracking-widest">
                                                            {char.factionId ? worldState.factions.find(f => f.id === char.factionId)?.name : "Rogue"}
                                                        </p>
                                                    </div>
                                                </div>
                                                <div className="flex gap-2">
                                                    <div className="text-center px-3 border-r border-white/10">
                                                        <p className="text-[10px] font-black text-slate-500 uppercase tracking-tighter">Favor</p>
                                                        <p className="text-xs font-mono text-white">
                                                            {char.relationships.length} Ties
                                                        </p>
                                                    </div>
                                                    <button 
                                                        onClick={() => setSelectedCharId(null)}
                                                        className="p-2 hover:bg-white/5 rounded-lg transition-colors text-slate-500 hover:text-white"
                                                    >
                                                        <Skull size={16} />
                                                    </button>
                                                </div>
                                            </>
                                        );
                                    })()}
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

      <style>{`
        @keyframes spin-slow {
          from { transform: translate(-50%, -50%) rotate(0deg); }
          to { transform: translate(-50%, -50%) rotate(360deg); }
        }
        .animate-spin-slow {
          animation: spin-slow 20s linear infinite;
        }
        .custom-scrollbar::-webkit-scrollbar {
          width: 2px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: rgba(255, 255, 255, 0.01);
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(16, 185, 129, 0.2);
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: rgba(16, 185, 129, 0.4);
        }
      `}</style>
    </div>
  );
}
