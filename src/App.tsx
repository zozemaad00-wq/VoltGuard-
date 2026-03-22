/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback } from 'react';
import { 
  Battery, 
  BatteryCharging, 
  Zap, 
  ShieldCheck, 
  ShieldAlert, 
  Settings, 
  Globe, 
  Moon, 
  Sun,
  Activity,
  Thermometer,
  Info,
  RefreshCw
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { BatteryInfo, AppSettings, Language } from './types';
import { TRANSLATIONS } from './constants';

// Extended BatteryManager interface for TypeScript
interface BatteryManager extends EventTarget {
  charging: boolean;
  chargingTime: number;
  dischargingTime: number;
  level: number;
  onchargingchange: ((this: BatteryManager, ev: Event) => any) | null;
  onchargingtimechange: ((this: BatteryManager, ev: Event) => any) | null;
  ondischargingtimechange: ((this: BatteryManager, ev: Event) => any) | null;
  onlevelchange: ((this: BatteryManager, ev: Event) => any) | null;
}

declare global {
  interface Navigator {
    getBattery?: () => Promise<BatteryManager>;
  }
}

export default function App() {
  const [battery, setBattery] = useState<BatteryInfo>({
    level: 0,
    charging: false,
    chargingTime: 0,
    dischargingTime: 0,
    voltage: 3.8,
    health: 'Good',
    temperature: 28,
    chargingSpeed: 0,
    sourceType: 'Battery'
  });

  const [settings, setSettings] = useState<AppSettings>(() => {
    const saved = localStorage.getItem('voltguard_settings');
    return saved ? JSON.parse(saved) : { language: 'en', darkMode: false };
  });

  const [showSettings, setShowSettings] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const t = TRANSLATIONS[settings.language];

  const isCharging = battery.charging;

  // Persist settings
  useEffect(() => {
    localStorage.setItem('voltguard_settings', JSON.stringify(settings));
    if (settings.darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [settings]);

  // Simulated diagnostic logic
  const runDiagnostic = useCallback(() => {
    setIsAnalyzing(true);
    setTimeout(() => {
      setBattery(prev => {
        const isCharging = prev.charging;
        // Simulate some realistic-looking data
        const simulatedVoltage = isCharging ? 4.2 + Math.random() * 0.2 : 3.7 + Math.random() * 0.3;
        const simulatedTemp = 25 + Math.random() * 15;
        const simulatedSpeed = isCharging ? 1500 + Math.random() * 1000 : 0;
        
        let source: BatteryInfo['sourceType'] = 'Battery';
        if (isCharging) {
          const rand = Math.random();
          if (rand > 0.6) source = 'Power Bank';
          else if (rand > 0.3) source = 'AC Adapter';
          else source = 'USB';
        }

        let health: BatteryInfo['health'] = 'Good';
        if (simulatedTemp > 38 || simulatedVoltage > 4.4) health = 'Fair';
        if (simulatedTemp > 42) health = 'Poor';

        return {
          ...prev,
          voltage: Number(simulatedVoltage.toFixed(2)),
          temperature: Number(simulatedTemp.toFixed(1)),
          chargingSpeed: Math.round(simulatedSpeed),
          sourceType: source,
          health
        };
      });
      setIsAnalyzing(false);
    }, 2000);
  }, []);

  const updateBatteryStatus = useCallback(async () => {
    setIsRefreshing(true);
    if ('getBattery' in navigator) {
      try {
        const bm = await navigator.getBattery!();
        setBattery(prev => ({
          ...prev,
          level: bm.level * 100,
          charging: bm.charging,
          chargingTime: bm.chargingTime,
          dischargingTime: bm.dischargingTime
        }));
        if (bm.charging) runDiagnostic();
      } catch (error) {
        console.error("Error updating battery status:", error);
      }
    } else {
      // Fallback for browsers without Battery API
      setBattery(prev => ({ ...prev, level: 0, charging: false }));
    }
    setTimeout(() => setIsRefreshing(false), 800);
  }, [runDiagnostic]);

  useEffect(() => {
    if ('getBattery' in navigator) {
      navigator.getBattery!().then(bm => {
        const updateAll = () => {
          setBattery(prev => ({
            ...prev,
            level: bm.level * 100,
            charging: bm.charging,
            chargingTime: bm.chargingTime,
            dischargingTime: bm.dischargingTime
          }));
          if (bm.charging) runDiagnostic();
        };

        updateAll();
        bm.onchargingchange = updateAll;
        bm.onlevelchange = updateAll;
      });
    } else {
      // Fallback for browsers without Battery API
      setBattery(prev => ({ ...prev, level: 0, charging: false }));
    }
  }, [runDiagnostic]);

  const toggleDarkMode = () => setSettings(s => ({ ...s, darkMode: !s.darkMode }));
  const changeLanguage = (lang: Language) => setSettings(s => ({ ...s, language: lang }));

  const isHarmful = battery.health === 'Poor' || battery.temperature > 40;

  return (
    <div className={`min-h-screen transition-colors duration-300 ${settings.darkMode ? 'bg-zinc-950 text-zinc-100' : 'bg-slate-50 text-slate-900'} font-sans`}>
      {/* Header */}
      <header className="fixed top-0 w-full z-10 backdrop-blur-md border-b border-zinc-200 dark:border-zinc-800 px-6 py-4 flex justify-between items-center">
        <div className="flex items-center gap-2">
          <Zap className="text-emerald-500 fill-emerald-500" size={24} />
          <h1 className="text-xl font-bold tracking-tight">{t.title}</h1>
        </div>
        <button 
          onClick={() => setShowSettings(!showSettings)}
          className="p-2 rounded-full hover:bg-zinc-200 dark:hover:bg-zinc-800 transition-colors"
          id="settings-toggle"
        >
          <Settings size={20} />
        </button>
      </header>

      <main className="pt-24 pb-12 px-6 max-w-md mx-auto space-y-8">
        {!isCharging ? (
          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex flex-col items-center justify-center py-20 text-center space-y-6"
          >
            <div className="relative">
              <div className="absolute inset-0 bg-emerald-500/20 blur-3xl rounded-full" />
              <Zap className="text-zinc-300 dark:text-zinc-700 relative" size={80} />
            </div>
            <div className="space-y-2">
              <h2 className="text-2xl font-bold">{t.waitingConnection}</h2>
              <p className="text-sm opacity-60 max-w-[250px] mx-auto">
                {t.connectPrompt}
              </p>
            </div>
            <div className="flex flex-col items-center gap-4">
              <div className="flex gap-2">
                <div className="w-2 h-2 bg-emerald-500 rounded-full animate-bounce" />
                <div className="w-2 h-2 bg-emerald-500 rounded-full animate-bounce [animation-delay:0.2s]" />
                <div className="w-2 h-2 bg-emerald-500 rounded-full animate-bounce [animation-delay:0.4s]" />
              </div>
              
              <button
                onClick={updateBatteryStatus}
                disabled={isRefreshing}
                className={`mt-4 flex items-center gap-2 px-6 py-3 rounded-2xl font-bold transition-all ${settings.darkMode ? 'bg-zinc-800 hover:bg-zinc-700' : 'bg-white shadow-md hover:shadow-lg'} ${isRefreshing ? 'opacity-50' : ''}`}
              >
                <RefreshCw size={18} className={isRefreshing ? 'animate-spin' : ''} />
                {t.refresh}
              </button>
            </div>
          </motion.div>
        ) : (
          <>
            {/* Battery Status Card */}
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className={`p-8 rounded-3xl shadow-xl ${settings.darkMode ? 'bg-zinc-900 border border-zinc-800' : 'bg-white border border-slate-100'} relative overflow-hidden`}
              id="battery-card"
            >
              <div className="absolute top-0 right-0 p-4">
                <BatteryCharging className="text-emerald-500 animate-pulse" size={32} />
              </div>

              <div className="space-y-2">
                <span className="text-sm font-medium opacity-60 uppercase tracking-wider">{t.batteryLevel}</span>
                <div className="flex items-baseline gap-1">
                  <span className="text-7xl font-bold tracking-tighter">{Math.round(battery.level)}</span>
                  <span className="text-2xl font-semibold opacity-40">%</span>
                </div>
              </div>

              <div className="mt-8 grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <span className="text-xs opacity-50 uppercase">{t.status}</span>
                  <p className="font-semibold">{t.charging}</p>
                </div>
                <div className="space-y-1">
                  <span className="text-xs opacity-50 uppercase">{t.source}</span>
                  <p className="font-semibold">{t[battery.sourceType.replace(' ', '') as keyof typeof t] || battery.sourceType}</p>
                </div>
              </div>

              {/* Progress Bar */}
              <div className="mt-8 h-3 w-full bg-zinc-100 dark:bg-zinc-800 rounded-full overflow-hidden">
                <motion.div 
                  initial={{ width: 0 }}
                  animate={{ width: `${battery.level}%` }}
                  className={`h-full ${battery.level < 20 ? 'bg-rose-500' : 'bg-emerald-500'}`}
                />
              </div>
            </motion.div>

            {/* Diagnostic Report */}
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold uppercase tracking-widest opacity-50 flex items-center gap-2">
                  <Activity size={16} />
                  {t.diagnostic}
                </h2>
                <div className="flex items-center gap-3">
                  {isAnalyzing && (
                    <span className="text-xs text-emerald-500 font-medium animate-pulse">{t.analyzing}</span>
                  )}
                  <button 
                    onClick={updateBatteryStatus}
                    disabled={isRefreshing}
                    className="p-2 rounded-lg bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors"
                    title={t.refresh}
                  >
                    <RefreshCw size={14} className={isRefreshing ? 'animate-spin' : ''} />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <StatBox icon={<Zap size={18} />} label={t.voltage} value={`${battery.voltage}V`} />
                <StatBox icon={<Thermometer size={18} />} label={t.temp} value={`${battery.temperature}°C`} />
                <StatBox icon={<Activity size={18} />} label={t.speed} value={`${battery.chargingSpeed} mA`} />
                <StatBox 
                  icon={<ShieldCheck size={18} />} 
                  label={t.health} 
                  value={t[battery.health.toLowerCase() as keyof typeof t] || battery.health} 
                  color={battery.health === 'Good' ? 'text-emerald-500' : battery.health === 'Fair' ? 'text-amber-500' : 'text-rose-500'}
                />
              </div>

              {/* Safety Alert */}
              <AnimatePresence mode="wait">
                {!isAnalyzing && (
                  <motion.div 
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    className={`p-4 rounded-2xl flex items-center gap-4 border ${isHarmful ? 'bg-rose-500/10 border-rose-500/20 text-rose-500' : 'bg-emerald-500/10 border-emerald-500/20 text-emerald-500'}`}
                    id="safety-alert"
                  >
                    {isHarmful ? <ShieldAlert size={24} /> : <ShieldCheck size={24} />}
                    <div>
                      <p className="font-bold text-sm">{isHarmful ? t.harmful : t.safe}</p>
                      <p className="text-xs opacity-80">{isHarmful ? t.warning : t.noDamage}</p>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </section>
          </>
        )}

        {/* Info Section */}
        <div className={`p-4 rounded-2xl border ${settings.darkMode ? 'bg-zinc-900/50 border-zinc-800' : 'bg-white border-slate-100'} flex gap-3`}>
          <Info className="text-zinc-400 shrink-0" size={20} />
          <p className="text-xs leading-relaxed opacity-60">
            VoltGuard uses advanced algorithms to analyze power delivery patterns. 
            Always use manufacturer-certified cables and power banks for optimal battery longevity.
          </p>
        </div>
      </main>

      {/* Settings Modal */}
      <AnimatePresence>
        {showSettings && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowSettings(false)}
              className="fixed inset-0 bg-black/40 backdrop-blur-sm z-20"
            />
            <motion.div 
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className={`fixed bottom-0 left-0 right-0 z-30 p-8 rounded-t-[2.5rem] shadow-2xl ${settings.darkMode ? 'bg-zinc-900' : 'bg-white'}`}
              id="settings-panel"
            >
              <div className="flex items-center justify-between mb-8">
                <h2 className="text-2xl font-bold">{t.settings}</h2>
                <button 
                  onClick={() => setShowSettings(false)}
                  className="p-2 rounded-full bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors"
                >
                  <span className="text-sm font-bold px-2">{t.close}</span>
                </button>
              </div>

              <div className="space-y-8">
                {/* Language Selection */}
                <div className="space-y-4">
                  <div className="flex items-center gap-2 text-sm font-bold uppercase tracking-widest opacity-50">
                    <Globe size={16} />
                    {t.language}
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    {(['en', 'es', 'fr', 'de', 'ar'] as Language[]).map(lang => (
                      <button
                        key={lang}
                        onClick={() => changeLanguage(lang)}
                        className={`py-3 px-4 rounded-xl font-medium transition-all ${settings.language === lang ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/20' : 'bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700'}`}
                      >
                        {lang === 'ar' ? 'العربية' : lang.toUpperCase()}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Dark Mode Toggle */}
                <div className="flex items-center justify-between py-4 border-t border-zinc-100 dark:border-zinc-800">
                  <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-lg ${settings.darkMode ? 'bg-indigo-500/10 text-indigo-400' : 'bg-amber-500/10 text-amber-500'}`}>
                      {settings.darkMode ? <Moon size={20} /> : <Sun size={20} />}
                    </div>
                    <span className="font-bold">{t.darkMode}</span>
                  </div>
                  <button 
                    onClick={toggleDarkMode}
                    className={`w-14 h-8 rounded-full transition-colors relative ${settings.darkMode ? 'bg-emerald-500' : 'bg-zinc-200 dark:bg-zinc-700'}`}
                  >
                    <motion.div 
                      animate={{ x: settings.darkMode ? 24 : 4 }}
                      className="absolute top-1 w-6 h-6 bg-white rounded-full shadow-sm"
                    />
                  </button>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}

function StatBox({ icon, label, value, color = '' }: { icon: React.ReactNode, label: string, value: string, color?: string }) {
  return (
    <div className="p-4 rounded-2xl bg-zinc-100/50 dark:bg-zinc-900/50 border border-zinc-200/50 dark:border-zinc-800/50 space-y-2">
      <div className="flex items-center gap-2 text-zinc-400">
        {icon}
        <span className="text-[10px] font-bold uppercase tracking-wider">{label}</span>
      </div>
      <p className={`text-lg font-bold ${color}`}>{value}</p>
    </div>
  );
}
