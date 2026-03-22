export type Language = 'en' | 'es' | 'fr' | 'de' | 'ar';

export interface BatteryInfo {
  level: number;
  charging: boolean;
  chargingTime: number;
  dischargingTime: number;
  voltage: number; // Simulated
  health: 'Good' | 'Fair' | 'Poor'; // Simulated
  temperature: number; // Simulated
  chargingSpeed: number; // Simulated mA
  sourceType: 'Battery' | 'Power Bank' | 'AC Adapter' | 'USB'; // Simulated
}

export interface AppSettings {
  language: Language;
  darkMode: boolean;
}
