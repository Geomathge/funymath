/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Volume2, VolumeX } from 'lucide-react';
import { ScreenType } from './types';
import ActivityNumbers from './components/ActivityNumbers';
import ActivityOperations from './components/ActivityOperations';
import ActivityNumberLine from './components/ActivityNumberLine';
import ActivityLogical from './components/ActivityLogical';
import { playPopSound, playSuccessSound } from './utils/audio';

export default function App() {
  const [screen, setScreen] = useState<ScreenType>('activity1'); // Default directly to the first activity!
  const [isMuted, setIsMuted] = useState<boolean>(false);

  const handleScreenChange = (target: ScreenType) => {
    if (!isMuted) {
      playPopSound();
    }
    setScreen(target);
  };

  const toggleMute = () => {
    setIsMuted(!isMuted);
    if (isMuted) {
      playSuccessSound();
    }
  };

  return (
    <div className="min-h-screen bg-[#F0F9FF] font-sans text-slate-800 pb-12 overflow-x-hidden relative select-none">
      
      {/* Decorative Floating Elements (Stars, balloons) */}
      <div className="absolute top-12 left-6 text-4xl opacity-20 select-none animate-float">🎈</div>
      <div className="absolute top-1/4 right-8 text-4xl opacity-20 select-none animate-bounce">🌟</div>
      <div className="absolute bottom-12 left-10 text-4xl opacity-15 select-none animate-pulse">🍭</div>
      <div className="absolute bottom-1/3 right-12 text-4xl opacity-15 select-none animate-float">🦖</div>

      {/* Main Container */}
      <div className="w-full max-w-5xl mx-auto px-4 py-6 flex flex-col gap-6">
        
        {/* TOP HEADER ROW - Matches First Screenshot perfectly */}
        <div className="flex items-center justify-between gap-4 bg-white/80 backdrop-blur-md px-6 py-4 rounded-3xl border-4 border-white/20 shadow-sm">
          
          {/* Sun Logo & App Title */}
          <div className="flex items-center gap-4">
            {/* Sun box as a Home button */}
            <button
              onClick={() => handleScreenChange('activity1')}
              className="bg-amber-50 rounded-2xl p-2.5 border-2 border-amber-300 shadow-md flex items-center justify-center hover:scale-110 active:scale-95 transition-all cursor-pointer animate-pulse-slow"
              title="მთავარი გვერდი"
            >
              <span className="text-4xl">☀️</span>
            </button>
            
            <div className="flex flex-col">
              <h1 className="text-xl md:text-3xl font-black text-[#0284c7] tracking-tight leading-tight">
                ელექტრონული დაფა - ვისწავლოთ ერთად მათემატიკა
              </h1>
              <p className="text-slate-500 font-bold text-xs md:text-sm">
                მათემატიკა I კლასი • სადა და მარტივი 🎒
              </p>
            </div>
          </div>

          {/* Sound Toggle Button - Green card style from screenshot */}
          <button
            onClick={toggleMute}
            className={`p-3.5 md:p-4 rounded-3xl border-b-4 transition-all active:translate-y-1 shadow-lg flex items-center justify-center cursor-pointer ${
              isMuted
                ? 'bg-rose-500 border-rose-700 text-white'
                : 'bg-emerald-400 hover:bg-emerald-500 border-emerald-700 text-white'
            }`}
            title={isMuted ? "ხმის ჩართვა" : "ხმის გამორთვა"}
          >
            {isMuted ? <VolumeX className="w-6 h-6" /> : <Volume2 className="w-6 h-6" />}
          </button>
        </div>

        {/* 4 MENU TABS NAVIGATION - Matches First Screenshot beautifully */}
        <div className="bg-white rounded-3xl border-4 border-slate-200/80 shadow-chunky-gray p-2 w-full grid grid-cols-2 md:grid-cols-4 gap-2">
          
          {/* Tab 1: 1-10 counting */}
          <button
            onClick={() => handleScreenChange('activity1')}
            className={`flex items-center justify-center gap-3 py-4 px-3 rounded-2xl font-black text-base md:text-lg transition-all cursor-pointer ${
              screen === 'activity1'
                ? 'bg-amber-50/70 border-4 border-amber-300 text-amber-600 shadow-sm'
                : 'bg-transparent border-4 border-transparent text-slate-500 hover:bg-slate-50'
            }`}
          >
            <span className="text-xl font-extrabold text-slate-400">1</span>
            <span className="text-2xl">🐱</span>
            <span>1-10 თვლა</span>
          </button>

          {/* Tab 2: Plus / Minus operations */}
          <button
            onClick={() => handleScreenChange('activity2')}
            className={`flex items-center justify-center gap-3 py-4 px-3 rounded-2xl font-black text-base md:text-lg transition-all cursor-pointer ${
              screen === 'activity2'
                ? 'bg-amber-50/70 border-4 border-amber-300 text-amber-600 shadow-sm'
                : 'bg-transparent border-4 border-transparent text-slate-500 hover:bg-slate-50'
            }`}
          >
            <span className="text-xl font-extrabold text-slate-400">2</span>
            <span className="text-2xl font-black text-slate-700">+ -</span>
          </button>

          {/* Tab 3: Number Line with illustration */}
          <button
            onClick={() => handleScreenChange('activity3')}
            className={`flex items-center justify-center gap-3 py-4 px-3 rounded-2xl font-black text-base md:text-lg transition-all cursor-pointer ${
              screen === 'activity3'
                ? 'bg-amber-50/70 border-4 border-amber-300 text-amber-600 shadow-sm'
                : 'bg-transparent border-4 border-transparent text-slate-500 hover:bg-slate-50'
            }`}
          >
            <span className="text-xl font-extrabold text-slate-400">3</span>
            {/* Number line drawing illustration */}
            <div className="flex items-center text-emerald-500 shrink-0">
              <svg className="w-12 h-6" viewBox="0 0 52 24" fill="none" stroke="currentColor" strokeWidth="3">
                <line x1="4" y1="12" x2="44" y2="12" strokeLinecap="round" />
                <path d="M38 6L44 12L38 18" strokeLinecap="round" strokeLinejoin="round" />
                <circle cx="10" cy="12" r="4.5" fill="currentColor" stroke="white" strokeWidth="1.5" />
                <circle cx="22" cy="12" r="4.5" fill="currentColor" stroke="white" strokeWidth="1.5" />
                <circle cx="34" cy="12" r="4.5" fill="currentColor" stroke="white" strokeWidth="1.5" />
              </svg>
            </div>
            <span>რიცხვითი ღერძი</span>
          </button>

          {/* Tab 4: Patterns / Sequence */}
          <button
            onClick={() => handleScreenChange('activity4')}
            className={`flex items-center justify-center gap-3 py-4 px-3 rounded-2xl font-black text-base md:text-lg transition-all cursor-pointer ${
              screen === 'activity4'
                ? 'bg-amber-50/70 border-4 border-amber-300 text-amber-600 shadow-sm'
                : 'bg-transparent border-4 border-transparent text-slate-500 hover:bg-slate-50'
            }`}
          >
            <span className="text-xl font-extrabold text-slate-400">4</span>
            <div className="flex items-center gap-1 shrink-0">
              <svg className="w-12 h-6" viewBox="0 0 54 24" fill="none">
                <circle cx="10" cy="12" r="5.5" fill="#f43f5e" />
                <path d="M18 12H21" stroke="#cbd5e1" strokeWidth="2" strokeLinecap="round" />
                <rect x="25" y="6.5" width="11" height="11" rx="2" fill="#3b82f6" />
                <path d="M39 12H42" stroke="#cbd5e1" strokeWidth="2" strokeLinecap="round" />
                <circle cx="48" cy="12" r="5.5" fill="#f43f5e" />
              </svg>
            </div>
            <span>მიმდევრობა</span>
          </button>

        </div>

        {/* ACTIVE ACTIVITY CONTENT CONTAINER */}
        <div className="w-full mt-2">
          <AnimatePresence mode="wait">
            {screen === 'activity1' && (
              <motion.div
                key="activity1-screen"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                transition={{ duration: 0.2 }}
              >
                <ActivityNumbers onBackToMenu={() => handleScreenChange('activity1')} />
              </motion.div>
            )}

            {screen === 'activity2' && (
              <motion.div
                key="activity2-screen"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                transition={{ duration: 0.2 }}
              >
                <ActivityOperations onBackToMenu={() => handleScreenChange('activity1')} />
              </motion.div>
            )}

            {screen === 'activity3' && (
              <motion.div
                key="activity3-screen"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                transition={{ duration: 0.2 }}
              >
                <ActivityNumberLine onBackToMenu={() => handleScreenChange('activity1')} />
              </motion.div>
            )}

            {screen === 'activity4' && (
              <motion.div
                key="activity4-screen"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                transition={{ duration: 0.2 }}
              >
                <ActivityLogical onBackToMenu={() => handleScreenChange('activity1')} />
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* CUTE TOYS PANEL IN THE FOOTER */}
        <div className="flex flex-col items-center gap-2 mt-6">
          <span className="text-slate-400 font-bold text-xs md:text-sm">დააწკაპუნე სათამაშოებს საუნდებისთვის:</span>
          <div className="flex gap-4 justify-center flex-wrap">
            {['🎈', '🧸', '🍭', '🍔', '🚗', '🐱'].map((emoji, idx) => (
              <motion.button
                key={idx}
                whileHover={{ scale: 1.25, rotate: 8 }}
                whileTap={{ scale: 0.85 }}
                onClick={() => { if (!isMuted) playSuccessSound(); }}
                className="text-3xl cursor-pointer p-2.5 bg-white rounded-full shadow-md border border-slate-200"
              >
                {emoji}
              </motion.button>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}
