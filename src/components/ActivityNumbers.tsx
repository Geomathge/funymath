/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { RotateCcw, ArrowRight, Download } from 'lucide-react';
import { Activity1Mode } from '../types';
import { playPopSound, playSuccessSound, playFailSound, playSlideSound } from '../utils/audio';
import { toJpeg } from 'html-to-image';

interface DecompStepperProps {
  value: number;
  onChange: (val: number) => void;
  max: number;
  colorClass: string;
  borderColorClass: string;
  textColorClass: string;
}

const DecompStepper = ({ value, onChange, max, colorClass, borderColorClass, textColorClass }: DecompStepperProps) => {
  const increment = () => {
    if (value < max) {
      onChange(value + 1);
    }
  };
  const decrement = () => {
    if (value > 0) {
      onChange(value - 1);
    }
  };

  return (
    <div className={`flex items-center bg-white border-4 ${borderColorClass} rounded-2xl h-14 px-3 shadow-inner relative overflow-hidden min-w-[95px]`}>
      <input
        type="text"
        inputMode="numeric"
        pattern="[0-9]*"
        value={value}
        onChange={(e) => {
          const val = parseInt(e.target.value.replace(/[^0-9]/g, ''), 10);
          if (!isNaN(val)) {
            onChange(Math.max(0, Math.min(max, val)));
          } else if (e.target.value === '') {
            onChange(0);
          }
        }}
        className={`w-10 text-center font-black text-2xl ${textColorClass} focus:outline-none bg-transparent select-all`}
      />
      <div className="flex flex-col border-l border-slate-200 pl-1.5 ml-1.5 h-full justify-center">
        <button 
          onClick={increment}
          disabled={value >= max}
          className="text-slate-400 hover:text-slate-600 active:scale-90 transition-all p-0.5 cursor-pointer disabled:opacity-30 text-xs font-bold leading-none"
          type="button"
        >
          ▲
        </button>
        <button 
          onClick={decrement}
          disabled={value <= 0}
          className="text-slate-400 hover:text-slate-600 active:scale-90 transition-all p-0.5 cursor-pointer disabled:opacity-30 text-xs font-bold leading-none"
          type="button"
        >
          ▼
        </button>
      </div>
    </div>
  );
};

interface ActivityNumbersProps {
  onBackToMenu: () => void;
}

export default function ActivityNumbers({ onBackToMenu }: ActivityNumbersProps) {
  const [activeMode, setActiveMode] = useState<Activity1Mode>('counting');

  const handleDownloadJpg = async () => {
    const element = document.getElementById('numbers-board-card');
    if (!element) return;
    try {
      playSuccessSound();
      const dataUrl = await toJpeg(element, {
        backgroundColor: '#ffffff',
        quality: 0.95,
      });
      const link = document.createElement('a');
      link.download = `თვლა-და-რიცხვები-${Date.now()}.jpg`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error('Error generating image:', err);
    }
  };

  // --- Grid Counting State ---
  const [filledCells, setFilledCells] = useState<boolean[]>(() => Array(20).fill(false));
  const gridCount = filledCells.filter(Boolean).length;
  const [activeItem, setActiveItem] = useState<'cat' | 'panda' | 'ball' | 'blue_circle' | 'purple_square'>('cat');
  const [countingMode, setCountingMode] = useState<'sequential' | 'group'>('sequential');
  const [groupSize, setGroupSize] = useState<number>(2);
  const [countingTarget, setCountingTarget] = useState<number>(() => Math.floor(Math.random() * 20) + 1);
  const [countingSolved, setCountingSolved] = useState<boolean>(false);
  const [showSample, setShowSample] = useState<boolean>(false);

  // --- Decomposition Mode State ---
  const [decompTarget, setDecompTarget] = useState<number>(10);
  const [decompSolved, setDecompSolved] = useState<boolean>(false);
  const [row1Beads, setRow1Beads] = useState<number>(5); // start with 5 and 5
  const [row2Beads, setRow2Beads] = useState<number>(5);
  const [row2LeftBeads, setRow2LeftBeads] = useState<number>(5);
  const [row2RightBeads, setRow2RightBeads] = useState<number>(5);
  const [abacusRowsCount, setAbacusRowsCount] = useState<number>(1);
  const [showDecompHint, setShowDecompHint] = useState<boolean>(false);
  const [isDragging, setIsDragging] = useState<boolean>(false);

  // --- Number Line State ---
  const [numLineTarget, setNumLineTarget] = useState<number>(12);
  const [numLineSelected, setNumLineSelected] = useState<number | null>(null);
  const [numLineSolved, setNumLineSolved] = useState<boolean>(false);

  // Sparkles/effects state
  const [showConfetti, setShowConfetti] = useState(false);
  const [celebrationEmoji, setCelebrationEmoji] = useState<string>('⭐');

  const getEmoji = (item: string) => {
    switch (item) {
      case 'cat': return '🐱';
      case 'panda': return '🐼';
      case 'ball': return '🏀';
      case 'blue_circle': return '🔵';
      case 'purple_square': return '🟪';
      default: return '🐱';
    }
  };

  const getItemName = (item: string) => {
    switch (item) {
      case 'cat': return 'კატა';
      case 'panda': return 'პანდა';
      case 'ball': return 'ბურთი';
      case 'blue_circle': return 'ლურჯი წრე';
      case 'purple_square': return 'იასამნისფერი კვადრატი';
      default: return 'კატა';
    }
  };

  const RenderItemWithCount = ({ item, className = "text-2xl md:text-3xl" }: { item: string, className?: string }) => {
    const emoji = getEmoji(item);
    return <span className={`${className} select-none`}>{emoji}</span>;
  };

  // Reset states when mode changes
  useEffect(() => {
    resetAll();
  }, [activeMode, countingMode]);

  // Auto-advance to next question after 2 seconds for counting
  useEffect(() => {
    if (countingSolved) {
      const timer = setTimeout(() => {
        nextCountingQuestion();
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [countingSolved]);

  // Auto-advance to next question after 2 seconds for numberline
  useEffect(() => {
    if (numLineSolved) {
      const timer = setTimeout(() => {
        nextNumLineQuestion();
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [numLineSolved]);

  const getRandomTargetForMode = (mode: 'sequential' | 'group', size: number) => {
    if (mode === 'sequential') {
      return Math.floor(Math.random() * 20) + 1;
    } else {
      const maxMultiple = Math.floor(20 / size);
      const randomMult = Math.floor(Math.random() * maxMultiple) + 1;
      return randomMult * size;
    }
  };

  const resetAll = () => {
    setFilledCells(Array(20).fill(false));
    setDecompSolved(false);
    setNumLineSolved(false);
    setNumLineSelected(null);
    setCountingSolved(false);
    setShowConfetti(false);
    setShowSample(false);

    if (activeMode === 'counting') {
      const target = getRandomTargetForMode(countingMode, groupSize);
      setCountingTarget(target);
    } else if (activeMode === 'partitioning') {
      const target = 10; // Default to 10 for Georgian primary school curriculum
      setDecompTarget(target);
      setRow1Beads(5);
      setRow2Beads(5);
      setRow2LeftBeads(5);
      setRow2RightBeads(5);
      setAbacusRowsCount(1);
    } else if (activeMode === 'numberline') {
      const target = Math.floor(Math.random() * 16) + 3; // 3 to 18
      setNumLineTarget(target);
    }
  };

  // Helper to trigger random target for counting
  const nextCountingQuestion = () => {
    playPopSound();
    const target = getRandomTargetForMode(countingMode, groupSize);
    setCountingTarget(target);
    setFilledCells(Array(20).fill(false));
    setCountingSolved(false);
    setShowConfetti(false);
  };

  // Helper to trigger random target for decomposition
  const nextDecompQuestion = () => {
    playPopSound();
    const target = Math.floor(Math.random() * 6) + 5; // random 5 to 10
    setDecompTarget(target);
    const split = Math.floor(target / 2);
    setRow1Beads(split);
    setRow2Beads(target - split);
    setRow2LeftBeads(split);
    setRow2RightBeads(target - split);
    setAbacusRowsCount(1); // start with 1 row by default on new target
    setDecompSolved(false);
    setShowConfetti(false);
  };

  // Helper to trigger random target for number line
  const nextNumLineQuestion = () => {
    playPopSound();
    const target = Math.floor(Math.random() * 16) + 3;
    setNumLineTarget(target);
    setNumLineSelected(null);
    setNumLineSolved(false);
    setShowConfetti(false);
  };

  // Handle Abacus bead click (works for decomposition)
  const handleBeadInteraction = (rowNum: 1 | 2, index: number) => {
    playSlideSound();
    const beadIndex = index; // 0-based index
    if (rowNum === 1) {
      if (beadIndex < row1Beads) {
        if (beadIndex === row1Beads - 1) {
          const newL = row1Beads - 1;
          setRow1Beads(newL);
          setRow2Beads(decompTarget - newL);
        } else {
          const newL = beadIndex + 1;
          setRow1Beads(newL);
          setRow2Beads(decompTarget - newL);
        }
      } else {
        if (beadIndex === row1Beads) {
          const newL = row1Beads + 1;
          setRow1Beads(newL);
          setRow2Beads(decompTarget - newL);
        } else {
          const newL = beadIndex + 1;
          setRow1Beads(newL);
          setRow2Beads(decompTarget - newL);
        }
      }
    } else {
      if (beadIndex < row2LeftBeads) {
        if (beadIndex === row2LeftBeads - 1) {
          const newL = row2LeftBeads - 1;
          setRow2LeftBeads(newL);
          setRow2RightBeads(decompTarget - newL);
        } else {
          const newL = beadIndex + 1;
          setRow2LeftBeads(newL);
          setRow2RightBeads(decompTarget - newL);
        }
      } else {
        if (beadIndex === row2LeftBeads) {
          const newL = row2LeftBeads + 1;
          setRow2LeftBeads(newL);
          setRow2RightBeads(decompTarget - newL);
        } else {
          const newL = beadIndex + 1;
          setRow2LeftBeads(newL);
          setRow2RightBeads(decompTarget - newL);
        }
      }
    }
  };

  // Check partitioning solution (kept simplified without blocking UI)
  const currentSum = row1Beads + row2Beads;
  useEffect(() => {
    if (activeMode === 'partitioning') {
      // Keep decompSolved as false so the giant screen-blocking star does not appear.
      setDecompSolved(false);
    }
  }, [currentSum, decompTarget, activeMode, row1Beads, row2Beads, row2LeftBeads, row2RightBeads]);

  // Handle Number Line selection
  const handleNumLineTickClick = (num: number) => {
    if (numLineSolved) return;
    setNumLineSelected(num);
    if (num === numLineTarget) {
      setNumLineSolved(true);
      const emojis = ['⭐', '🌟', '✨', '💫'];
      setCelebrationEmoji(emojis[Math.floor(Math.random() * emojis.length)]);
      setShowConfetti(true);
      playSuccessSound();
    } else {
      playFailSound();
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto px-2 py-4 flex flex-col gap-5 select-none" id="activity1-container">
      
      {/* Submode Selection Menu Bar */}
      <div className="flex flex-col md:flex-row items-center justify-between gap-4 bg-white px-5 py-3 rounded-3xl border border-slate-100 shadow-sm">
        <span className="font-black text-slate-700 text-lg">🔢 რიცხვები და თვლა</span>

        {/* 4 Sub-Modes Toggle Buttons */}
        <div className="flex flex-wrap items-center gap-1.5 bg-slate-100 p-1.5 rounded-2xl border border-slate-200 justify-center">
          <button
            onClick={() => {
              playPopSound();
              setActiveMode('counting');
              setCountingMode('sequential');
            }}
            className={`px-4 py-2 rounded-xl flex items-center gap-1.5 font-bold text-sm transition-all cursor-pointer ${
              activeMode === 'counting' && countingMode === 'sequential'
                ? 'bg-sky-400 text-white border-b-4 border-sky-600 shadow-sm scale-105'
                : 'text-slate-600 hover:bg-slate-200'
            }`}
            id="btn-mode-counting-seq"
            title="დათვლა"
          >
            🔢 <span>დათვლა</span>
          </button>

          <button
            onClick={() => {
              playPopSound();
              setActiveMode('counting');
              setCountingMode('group');
            }}
            className={`px-4 py-2 rounded-xl flex items-center gap-1.5 font-bold text-sm transition-all cursor-pointer ${
              activeMode === 'counting' && countingMode === 'group'
                ? 'bg-emerald-400 text-white border-b-4 border-emerald-600 shadow-sm scale-105'
                : 'text-slate-600 hover:bg-slate-200'
            }`}
            id="btn-mode-counting-grp"
            title="ბიჯით თვლა"
          >
            👣 <span>ბიჯით თვლა</span>
          </button>
          
          <button
            onClick={() => { playPopSound(); setActiveMode('partitioning'); }}
            className={`px-4 py-2 rounded-xl flex items-center gap-1.5 font-bold text-sm transition-all cursor-pointer ${
              activeMode === 'partitioning'
                ? 'bg-purple-400 text-white border-b-4 border-purple-600 shadow-sm scale-105'
                : 'text-slate-600 hover:bg-slate-200'
            }`}
            id="btn-mode-partitioning"
            title="დაშლა"
          >
            🧮 <span>დაშლა</span>
          </button>

          <button
            onClick={() => { playPopSound(); setActiveMode('numberline'); }}
            className={`px-4 py-2 rounded-xl flex items-center gap-1.5 font-bold text-sm transition-all cursor-pointer ${
              activeMode === 'numberline'
                ? 'bg-indigo-400 text-white border-b-4 border-indigo-600 shadow-sm scale-105'
                : 'text-slate-600 hover:bg-slate-200'
            }`}
            id="btn-mode-numberline"
            title="რიცხვითი ღერძი"
          >
            📏 <span>რიცხვითი ღერძი</span>
          </button>
        </div>
      </div>

      {/* Main Content Card */}
      <div 
        id="numbers-board-card"
        className="bg-white rounded-[32px] shadow-chunky-gray p-6 md:p-8 border-4 border-slate-200/80 relative min-h-[460px] flex flex-col justify-between overflow-hidden"
      >
        
        {/* Playful Confetti Overlay */}
        <AnimatePresence>
          {showConfetti && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 pointer-events-none z-10 bg-white/40 flex items-center justify-center"
            >
              <div className="text-center">
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: [0, 1.2, 1] }}
                  transition={{ type: "tween", ease: "backOut", duration: 0.6 }}
                  className="text-8xl md:text-9xl filter drop-shadow-lg mb-4 animate-bounce"
                >
                  {celebrationEmoji}
                </motion.div>
                <motion.p
                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  className="text-3xl font-bold text-amber-500 animate-pulse"
                >
                  ძალიან კარგია! 🌟
                </motion.p>
              </div>
              {/* Rain emoji elements */}
              {Array.from({ length: 20 }).map((_, i) => (
                <motion.div
                  key={i}
                  initial={{
                    x: Math.random() * 800 - 400 + 400,
                    y: -50,
                    scale: Math.random() * 0.5 + 0.5,
                    rotate: 0,
                  }}
                  animate={{
                    y: 600,
                    rotate: Math.random() * 360,
                  }}
                  transition={{
                    duration: Math.random() * 2 + 1.5,
                    repeat: Infinity,
                    ease: 'linear',
                  }}
                  className="absolute text-2xl"
                  style={{ left: `${Math.random() * 100}%` }}
                >
                  {['✨', '🌟'][Math.floor(Math.random() * 2)]}
                </motion.div>
              ))}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Mode A: Counting Mode (Replicating Simple Grid Layout) */}
        {activeMode === 'counting' && (
          <div className="flex flex-col items-center gap-6 w-full" id="counting-mode">
            
            {/* Grouping Selector Panel (Yellow) - Only visible in Group Counting Mode */}
            {countingMode === 'group' && (
              <div className="bg-[#FFF8E7] border-2 border-[#FFE8A3] rounded-3xl px-5 py-3 flex items-center justify-center gap-4 md:gap-6 w-full max-w-xl shadow-sm animate-fade-in">
                <span className="text-[#D97706] font-black text-base md:text-lg whitespace-nowrap">
                  დააჯგუფე:
                </span>
                <div className="flex items-center gap-2 md:gap-3">
                  {([1, 2, 3, 4, 5] as const).map((size) => {
                    const isActive = groupSize === size;
                    return (
                      <button
                        key={size}
                        onClick={() => {
                          playPopSound();
                          setGroupSize(size);
                          // Update target to be a multiple of the group size to make group counting work beautifully
                          const maxMultiple = Math.floor(20 / size);
                          const randomMult = Math.floor(Math.random() * maxMultiple) + 1;
                          const newTarget = randomMult * size;
                          setCountingTarget(newTarget);
                          setFilledCells(Array(20).fill(false));
                          setCountingSolved(false);
                          setShowSample(false);
                        }}
                        className={`px-3.5 py-1.5 text-sm md:text-base font-black transition-all rounded-full cursor-pointer ${
                          isActive
                            ? 'bg-[#FF8F00] text-white border-2 border-[#0051FF] shadow-sm scale-110'
                            : 'text-[#D97706] hover:bg-[#FFF2CC] rounded-full'
                        }`}
                      >
                        {size}-{size}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Instruction Area / Target Bubble */}
            <div className="text-center flex flex-col items-center gap-2">
              <div className="mt-2 bg-amber-50 border-2 border-[#FFE8A3] px-6 py-3 rounded-3xl text-center shadow-sm flex items-center justify-center gap-3">
                <span className="text-lg md:text-xl font-black text-amber-800">
                  დათვალე:
                </span>
                <input
                  type="number"
                  min="1"
                  max="20"
                  value={countingTarget || ''}
                  onChange={(e) => {
                    const val = parseInt(e.target.value, 10);
                    if (!isNaN(val)) {
                      const clamped = Math.max(1, Math.min(20, val));
                      setCountingTarget(clamped);
                      setFilledCells(Array(20).fill(false));
                      setCountingSolved(false);
                      setShowConfetti(false);
                    } else {
                      setCountingTarget(0);
                    }
                  }}
                  className="w-16 h-11 text-center font-black text-xl text-amber-800 bg-white border-2 border-amber-300 rounded-2xl focus:outline-none focus:border-amber-500 shadow-inner"
                />
                <button
                  onClick={() => {
                    playPopSound();
                    const target = getRandomTargetForMode(countingMode, groupSize);
                    setCountingTarget(target);
                    setFilledCells(Array(20).fill(false));
                    setCountingSolved(false);
                    setShowConfetti(false);
                  }}
                  className="w-11 h-11 bg-amber-500 hover:bg-amber-600 text-white rounded-full flex items-center justify-center text-xl transition-all shadow-md active:scale-95 cursor-pointer"
                  title="შემთხვევითი რიცხვი"
                >
                  🔄
                </button>
                <div className="w-11 h-11 bg-white border-2 border-amber-200 rounded-2xl flex items-center justify-center text-2xl shadow-sm">
                  <RenderItemWithCount item={activeItem} className="text-xl" />
                </div>
              </div>
            </div>

            {/* Center: Large Counter Circle */}
            <div className="relative">
              <motion.div
                key={gridCount}
                initial={{ scale: 0.8 }}
                animate={{ scale: [0.8, 1.15, 1] }}
                transition={{ type: "tween", ease: "backOut", duration: 0.5 }}
                className={`w-24 h-24 md:w-28 md:h-28 rounded-full flex items-center justify-center shadow-md border-4 transition-colors ${
                  countingSolved 
                    ? 'bg-amber-400 border-amber-300 text-white shadow-chunky-yellow' 
                    : 'bg-white border-slate-100 text-slate-800'
                }`}
              >
                <span className="text-5xl font-black">{gridCount}</span>
              </motion.div>
              
              {/* JUMPING STAR FOR CORRECT ANSWER */}
              {countingSolved && (
                <motion.div
                  initial={{ scale: 0, y: 15 }}
                  animate={{ scale: [0, 1.3, 1], y: [15, -45, -30, -45] }}
                  transition={{
                    scale: { duration: 0.4, type: "spring" },
                    y: {
                      repeat: Infinity,
                      repeatType: "reverse",
                      duration: 0.6,
                      ease: "easeOut"
                    }
                  }}
                  className="absolute -top-1 left-1/2 -translate-x-1/2 text-4xl select-none filter drop-shadow-md z-10"
                >
                  ⭐
                </motion.div>
              )}
            </div>

            {/* Two Columns Side by Side */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full max-w-4xl">
              
              {/* Left Column */}
              {countingMode === 'sequential' ? (
                /* Sequential Left Column: Blue Grid Container (expanded to 20 slots) */
                <div className="bg-[#EBF7FF] border-4 border-[#CBE7FF] rounded-[32px] p-6 flex flex-col items-center justify-center min-h-[220px] shadow-none relative">
                  <div className="grid grid-cols-5 gap-3 w-full max-w-sm">
                    {Array.from({ length: 20 }).map((_, i) => {
                      const isFilled = filledCells[i];
                      return (
                        <motion.button
                          key={i}
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.95 }}
                          onClick={() => {
                            if (countingSolved) return;
                            playPopSound();
                            const newFilled = [...filledCells];
                            newFilled[i] = !newFilled[i];
                            setFilledCells(newFilled);
                            const newCount = newFilled.filter(Boolean).length;
                            if (newCount === countingTarget) {
                              setCountingSolved(true);
                              const emojis = ['⭐', '🌟', '✨', '💫'];
                              setCelebrationEmoji(emojis[Math.floor(Math.random() * emojis.length)]);
                              setShowConfetti(true);
                              playSuccessSound();
                            }
                          }}
                          className={`aspect-square rounded-2xl border-2 flex items-center justify-center transition-all relative ${
                            isFilled 
                              ? 'bg-white border-sky-300 shadow-none' 
                              : 'bg-white/40 border-sky-200/50 hover:bg-white/60'
                          }`}
                        >
                          {isFilled && (
                            <motion.span
                              initial={{ scale: 0 }}
                              animate={{ scale: 1 }}
                              className="text-2xl md:text-3xl"
                            >
                              <RenderItemWithCount item={activeItem} className="text-2xl md:text-3xl" />
                            </motion.span>
                          )}
                        </motion.button>
                      );
                    })}
                  </div>
                </div>
              ) : (
                /* Group Left Column: Objects Grouped */
                <div className="bg-[#EBF7FF] border-4 border-[#CBE7FF] rounded-[32px] p-6 flex flex-col items-center justify-center min-h-[220px] shadow-none relative">
                  <div className="text-center mb-4">
                    <span className="text-xs font-black text-sky-600 uppercase tracking-widest block mb-1">დააჭირე ჯგუფებს დასათვლელად</span>
                  </div>
                  {(() => {
                    const totalTargetGroups = Math.floor(countingTarget / groupSize);
                    const filledGroupsCount = Math.floor(gridCount / groupSize);
                    const gridColsClass = totalTargetGroups >= 2 ? 'grid grid-cols-2 gap-4 w-full max-w-md' : 'flex flex-col gap-4 items-center w-full max-w-md';
                    
                    return (
                      <div className={gridColsClass}>
                        {Array.from({ length: totalTargetGroups }).map((_, i) => {
                          const isFilled = i < filledGroupsCount;
                          return (
                            <motion.button
                              key={i}
                              whileHover={{ scale: 1.05 }}
                              whileTap={{ scale: 0.95 }}
                              onClick={() => {
                                if (countingSolved && i >= filledGroupsCount) return;
                                playPopSound();
                                const targetFillCount = (filledGroupsCount === i + 1) ? i * groupSize : (i + 1) * groupSize;
                                const newFilled = Array(20).fill(false);
                                for (let j = 0; j < targetFillCount; j++) {
                                  newFilled[j] = true;
                                }
                                setFilledCells(newFilled);

                                if (targetFillCount === countingTarget) {
                                  setCountingSolved(true);
                                  const emojis = ['⭐', '🌟', '✨', '💫'];
                                  setCelebrationEmoji(emojis[Math.floor(Math.random() * emojis.length)]);
                                  setShowConfetti(true);
                                  playSuccessSound();
                                } else {
                                  setCountingSolved(false);
                                }
                              }}
                              className={`relative py-3 px-4 rounded-2xl border-2 border-dashed flex items-center justify-center transition-all cursor-pointer ${
                                groupSize === 5 
                                  ? 'min-w-[180px] md:min-w-[210px] gap-1' 
                                  : groupSize === 4 
                                    ? 'min-w-[150px] md:min-w-[170px] gap-1' 
                                    : groupSize === 3 
                                      ? 'min-w-[130px] md:min-w-[140px] gap-1.5' 
                                      : 'min-w-[120px] gap-1.5'
                              } min-h-[80px] ${
                                isFilled
                                  ? 'bg-white border-sky-400 shadow-md'
                                  : 'bg-white/40 border-sky-200 hover:bg-white/60'
                              }`}
                            >
                              {isFilled ? (
                                Array.from({ length: groupSize }).map((_, itemIdx) => (
                                  <motion.span 
                                    key={itemIdx} 
                                    initial={{ scale: 0, opacity: 0 }}
                                    animate={{ scale: 1, opacity: 1 }}
                                    transition={{ type: "spring", stiffness: 150, damping: 10, delay: itemIdx * 0.05 }}
                                    className="text-2xl md:text-3xl select-none"
                                  >
                                    <RenderItemWithCount item={activeItem} className="text-2xl md:text-3xl" />
                                  </motion.span>
                                ))
                              ) : (
                                <div className="h-8 w-8 flex items-center justify-center">
                                  {/* Empty, clean, no text, no shapes */}
                                </div>
                              )}
                            </motion.button>
                          );
                        })}
                      </div>
                    );
                  })()}
                </div>
              )}

              {/* Right Column */}
              {countingMode === 'sequential' ? (
                /* Sequential Right Column: Numbers */
                <div className="bg-slate-50 border-4 border-slate-200/80 rounded-[32px] p-6 flex items-center justify-center min-h-[220px] shadow-none relative overflow-hidden">
                  {gridCount === 0 ? (
                    <div className="text-slate-400 font-bold text-center select-none text-sm md:text-base">
                      დაფა ცარიელია
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-3 md:gap-4 justify-center items-center w-full max-w-md">
                      {Array.from({ length: gridCount }).map((_, i) => (
                        <motion.div
                          key={i}
                          initial={{ scale: 0, y: 15 }}
                          animate={{ scale: 1, y: 0 }}
                          transition={{ delay: i * 0.03, type: "spring", stiffness: 150, damping: 10 }}
                          className="bg-white border-4 border-slate-300 text-slate-700 w-14 h-14 rounded-full flex items-center justify-center font-black text-xl md:text-2xl shadow-sm select-none"
                        >
                          {i + 1}
                        </motion.div>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                /* Group Right Column: Tally Marks (Yellow) */
                <div className="bg-[#FFFDF6] border-4 border-[#FFEFA8] rounded-[32px] p-6 flex flex-col items-center justify-center min-h-[220px] shadow-none relative">
                  <div className="text-center mb-4">
                    <span className="text-xs font-black text-amber-600 uppercase tracking-widest block mb-1">შესაბამისი ჯოხები</span>
                  </div>
                  {(() => {
                    const totalTargetGroups = Math.floor(countingTarget / groupSize);
                    const filledGroupsCount = Math.floor(gridCount / groupSize);
                    const gridColsClass = totalTargetGroups >= 2 ? 'grid grid-cols-2 gap-4 w-full max-w-md pt-2' : 'flex flex-col gap-4 items-center w-full max-w-md pt-2';

                    return (
                      <div className={gridColsClass}>
                        {Array.from({ length: totalTargetGroups }).map((_, i) => {
                          const isFilled = i < filledGroupsCount;
                          return (
                            <div 
                              key={i} 
                              className={`relative py-3 px-4 rounded-2xl border-2 border-dashed flex items-center justify-center transition-all ${
                                groupSize === 5 
                                  ? 'min-w-[180px] md:min-w-[210px] gap-1' 
                                  : groupSize === 4 
                                    ? 'min-w-[150px] md:min-w-[170px] gap-1' 
                                    : groupSize === 3 
                                      ? 'min-w-[130px] md:min-w-[140px] gap-1.5' 
                                      : 'min-w-[120px] gap-1.5'
                              } min-h-[80px] ${
                                isFilled
                                  ? 'bg-white border-amber-400 shadow-md'
                                  : 'bg-slate-50/30 border-slate-200'
                              }`}
                            >
                              {/* Tally Marks */}
                              <div className="flex items-center justify-center gap-1 mt-1.5">
                                {Array.from({ length: groupSize }).map((_, idx) => (
                                  <motion.div
                                    key={idx}
                                    initial={{ scaleY: 0 }}
                                    animate={{ scaleY: isFilled ? 1 : 0 }}
                                    transition={{ type: "spring", stiffness: 150, damping: 10 }}
                                    className="w-1.5 h-10 bg-gradient-to-b from-amber-400 to-amber-500 rounded-full mx-0.5 origin-bottom shadow-sm"
                                  ></motion.div>
                                ))}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    );
                  })()}
                </div>
              )}

            </div>

            {/* Collapsible Sample Section */}
            {countingMode === 'group' && (
              <div className="w-full flex flex-col items-center mt-2 mb-4">
                <button
                  type="button"
                  onClick={() => {
                    playPopSound();
                    setShowSample(!showSample);
                  }}
                  className="px-5 py-2.5 bg-amber-500 hover:bg-amber-600 text-white font-extrabold text-sm rounded-2xl shadow-md transition-all active:scale-95 flex items-center gap-2 cursor-pointer border-2 border-amber-400"
                >
                  <span>{showSample ? '▲ დახურე ნიმუში' : '🔍 აჩვენე ნიმუში (რამდენია ჯგუფში?)'}</span>
                </button>
                
                <AnimatePresence>
                  {showSample && (
                    <motion.div
                      initial={{ height: 0, opacity: 0, marginTop: 0 }}
                      animate={{ height: 'auto', opacity: 1, marginTop: 12 }}
                      exit={{ height: 0, opacity: 0, marginTop: 0 }}
                      transition={{ type: "spring", stiffness: 150, damping: 20 }}
                      className="overflow-hidden w-full max-w-sm"
                    >
                      <div className="bg-white border-4 border-amber-100 rounded-[24px] p-4 flex flex-col items-center justify-center shadow-inner gap-2">
                        <span className="text-xs font-black text-amber-600 uppercase tracking-wider">
                          თითო ჯგუფში არის:
                        </span>
                        <div className={`relative py-3 px-4 rounded-2xl border-2 border-dashed bg-white border-sky-300 shadow-md flex items-center justify-center ${
                          groupSize === 5 
                            ? 'min-w-[180px] md:min-w-[210px] gap-1' 
                            : groupSize === 4 
                              ? 'min-w-[150px] md:min-w-[170px] gap-1' 
                              : groupSize === 3 
                                ? 'min-w-[130px] md:min-w-[140px] gap-1.5' 
                                : 'min-w-[120px] gap-1.5'
                        } min-h-[80px]`}>
                          {Array.from({ length: groupSize }).map((_, itemIdx) => (
                            <span 
                              key={itemIdx} 
                              className="text-2xl md:text-3xl select-none animate-bounce"
                              style={{ animationDelay: `${itemIdx * 0.1}s` }}
                            >
                              <RenderItemWithCount item={activeItem} className="text-2xl md:text-3xl" />
                            </span>
                          ))}
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )}

            {/* Bottom White Panel Controls - Matches mockup layout exactly */}
            <div className="bg-white rounded-3xl border-4 border-slate-200 shadow-none px-6 py-4 flex items-center justify-between flex-wrap gap-4 w-full">
              
              {/* Left controls: Arrows, item selectors, reset */}
              <div className="flex items-center gap-3 flex-wrap">
                
                {/* Up Arrow */}
                <button
                  onClick={() => {
                    if (countingSolved) return;
                    playPopSound();
                    if (countingMode === 'sequential') {
                      if (gridCount < 20) {
                        const firstEmptyIdx = filledCells.findIndex(val => !val);
                        if (firstEmptyIdx !== -1) {
                          const newFilled = [...filledCells];
                          newFilled[firstEmptyIdx] = true;
                          setFilledCells(newFilled);
                          const newCount = newFilled.filter(Boolean).length;
                          if (newCount === countingTarget) {
                            setCountingSolved(true);
                            const emojis = ['⭐', '🌟', '✨', '💫'];
                            setCelebrationEmoji(emojis[Math.floor(Math.random() * emojis.length)]);
                            setShowConfetti(true);
                            playSuccessSound();
                          }
                        }
                      }
                    } else {
                      // Group mode - increment by a whole group
                      const currentGroups = Math.floor(gridCount / groupSize);
                      const totalTargetGroups = Math.floor(countingTarget / groupSize);
                      if (currentGroups < totalTargetGroups) {
                        const newGroups = currentGroups + 1;
                        const targetFillCount = newGroups * groupSize;
                        const newFilled = Array(20).fill(false);
                        for (let j = 0; j < targetFillCount; j++) {
                          newFilled[j] = true;
                        }
                        setFilledCells(newFilled);
                        if (targetFillCount === countingTarget) {
                          setCountingSolved(true);
                          const emojis = ['⭐', '🌟', '✨', '💫'];
                          setCelebrationEmoji(emojis[Math.floor(Math.random() * emojis.length)]);
                          setShowConfetti(true);
                          playSuccessSound();
                        }
                      }
                    }
                  }}
                  disabled={gridCount >= countingTarget || countingSolved}
                  className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-extrabold w-12 h-12 rounded-2xl flex items-center justify-center border border-slate-200 active:scale-95 transition-all disabled:opacity-40 cursor-pointer shadow-none"
                >
                  ↑
                </button>

                {/* Down Arrow */}
                <button
                  onClick={() => {
                    if (gridCount > 0 && !countingSolved) {
                      playPopSound();
                      if (countingMode === 'sequential') {
                        let lastFilledIdx = -1;
                        for (let i = filledCells.length - 1; i >= 0; i--) {
                          if (filledCells[i]) {
                            lastFilledIdx = i;
                            break;
                          }
                        }
                        if (lastFilledIdx !== -1) {
                          const newFilled = [...filledCells];
                          newFilled[lastFilledIdx] = false;
                          setFilledCells(newFilled);
                        }
                      } else {
                        // Group mode - decrement by a whole group
                        const currentGroups = Math.floor(gridCount / groupSize);
                        if (currentGroups > 0) {
                          const newGroups = currentGroups - 1;
                          const targetFillCount = newGroups * groupSize;
                          const newFilled = Array(20).fill(false);
                          for (let j = 0; j < targetFillCount; j++) {
                            newFilled[j] = true;
                          }
                          setFilledCells(newFilled);
                        }
                      }
                    }
                  }}
                  disabled={gridCount <= 0 || countingSolved}
                  className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-extrabold w-12 h-12 rounded-2xl flex items-center justify-center border border-slate-200 active:scale-95 transition-all disabled:opacity-40 cursor-pointer shadow-none"
                >
                  ↓
                </button>

                {/* Active Items Selectors */}
                {(['cat', 'panda', 'ball', 'blue_circle', 'purple_square'] as const).map((item) => (
                  <button
                    key={item}
                    onClick={() => {
                      playPopSound();
                      setActiveItem(item);
                    }}
                    className={`w-12 h-12 rounded-full border-2 flex items-center justify-center transition-all text-2xl cursor-pointer ${
                      activeItem === item
                        ? 'bg-sky-100 border-sky-400 scale-110 shadow-none'
                        : 'bg-white border-slate-200 hover:bg-slate-50 shadow-none'
                    }`}
                    title={getItemName(item)}
                  >
                    <RenderItemWithCount item={item} className="text-xl" />
                  </button>
                ))}

                {/* Reset button */}
                <button
                  onClick={() => {
                    if (countingSolved) return;
                    playPopSound();
                    setFilledCells(Array(20).fill(false));
                  }}
                  disabled={countingSolved}
                  className="bg-slate-100 hover:bg-slate-200 text-slate-700 w-12 h-12 rounded-2xl flex items-center justify-center border border-slate-200 active:scale-95 transition-all cursor-pointer disabled:opacity-40 shadow-none"
                  title="გასუფთავება"
                >
                  ↺
                </button>

              </div>

              {/* Right control: Download JPG button */}


            </div>

            {/* Visual Sample Card (bulb) */}
            <div className="bg-[#FEFCE8] border-2 border-[#FEF08A] rounded-3xl p-4 flex items-center justify-center gap-3 w-full max-w-xl shadow-sm mt-2">
              <span className="text-2xl animate-pulse">💡</span>
              <div className="flex flex-wrap items-center justify-center gap-2 text-[#854D0E] font-black text-sm">
                <span>აირჩიე პანელიდან</span>
                <span className="text-amber-500">➔</span>
                <span>ჩაწერე რიცხვი</span>
                <span className="text-amber-500">➔</span>
                <span>დაითვალე ბიჯებით</span>
              </div>
            </div>

          </div>
        )}

        {/* Mode B: Partitioning Mode (Number Decomposition) */}
        {activeMode === 'partitioning' && (
          <div className="flex flex-col items-center justify-center gap-6 w-full" id="partitioning-mode">
            
            {/* Instruction Banner */}
            <div className="text-center">
              <span className="text-4xl">🧮 ➔ 🧮 + 🧮</span>
              <p className="text-slate-500 font-bold mt-1 text-sm md:text-base">დაშალე რიცხვი ორ ნაწილად!</p>
            </div>

            {/* Target Display */}
            <div className="flex items-center gap-6">
              <div className="bg-sky-50 border-4 border-sky-300 px-8 py-3 rounded-3xl text-center shadow-sm relative">
                <span className="text-xs text-sky-500 font-black block uppercase tracking-wider">მიზანი 🎯</span>
                <span className="text-4xl font-black text-sky-600">{decompTarget}</span>
              </div>
              <button
                onClick={nextDecompQuestion}
                className="bg-sky-500 hover:bg-sky-600 text-white font-black px-6 py-3 rounded-2xl flex items-center gap-2 shadow-md active:scale-95 transition-all cursor-pointer"
              >
                <span>სხვა რიცხვი</span> <span>➔</span>
              </button>
            </div>

            {/* Clean Abacus (ჩოთქი) */}
            <div className="w-full max-w-md bg-slate-50 border-4 border-slate-200 p-5 rounded-[32px] shadow-sm relative select-none">
              <span className="text-xs font-black text-slate-500 block text-center mb-3 uppercase tracking-widest">
                გაასრიალე ბურთები ჩოთქზე
              </span>
              
              {Array.from({ length: abacusRowsCount }).map((_, rowIndex) => {
                const rowNum = (rowIndex + 1) as 1 | 2;
                const leftBeadCount = rowNum === 1 ? row1Beads : row2LeftBeads;
                
                return (
                  <div key={rowNum} className="relative mb-4 last:mb-0">
                    <div className="h-24 flex items-center relative px-6 bg-white border-2 border-slate-100 rounded-2xl shadow-inner">
                      {/* Silver wire */}
                      <div className="absolute left-6 right-6 h-1.5 bg-gradient-to-b from-slate-300 to-slate-200 rounded-full shadow-sm"></div>
                      
                      {/* Beads container */}
                      <div 
                        className="w-full h-full relative flex items-center"
                        onPointerLeave={() => setIsDragging(false)}
                        onPointerUp={() => setIsDragging(false)}
                      >
                        {Array.from({ length: decompTarget }).map((_, i) => {
                          const beadIndex = i;
                          const isLeft = beadIndex < leftBeadCount;
                          
                          const beadWidth = 38;
                          const spacing = 2;
                          const leftPosition = isLeft
                            ? beadIndex * (beadWidth + spacing)
                            : `calc(100% - ${(decompTarget - beadIndex) * (beadWidth + spacing)}px)`;

                          return (
                            <motion.div
                              key={`bead-${rowNum}-${i}`}
                              layout
                              onPointerDown={(e) => {
                                e.preventDefault();
                                setIsDragging(true);
                                handleBeadInteraction(rowNum, beadIndex);
                              }}
                              onPointerEnter={() => {
                                if (isDragging) {
                                  handleBeadInteraction(rowNum, beadIndex);
                                }
                              }}
                              className={`w-10 h-10 rounded-full border-2 ${
                                isLeft 
                                  ? 'border-sky-500 bg-gradient-to-br from-sky-400 to-sky-600' 
                                  : 'border-amber-300/60 bg-gradient-to-br from-amber-100 to-amber-200/85 text-amber-500/80 opacity-75'
                              } shadow-md cursor-pointer absolute z-10 select-none flex items-center justify-center`}
                              animate={{ left: leftPosition }}
                              transition={{ type: "spring", stiffness: 220, damping: 20 }}
                              style={{
                                touchAction: 'none'
                              }}
                            >
                              <RenderItemWithCount item={activeItem} className="text-xl filter drop-shadow-sm" />
                              {/* Shimmer reflection */}
                              <div className="w-1.5 h-1.5 rounded-full bg-white/60 absolute top-1 left-1"></div>
                            </motion.div>
                          );
                        })}
                      </div>
                    </div>
                    
                    {/* Addition sign directly on the first row's rectangle */}
                    {abacusRowsCount === 1 && rowNum === 1 && (
                      <motion.button
                        whileHover={{ scale: 1.1 }}
                        whileTap={{ scale: 0.9 }}
                        onClick={() => {
                          playPopSound();
                          setAbacusRowsCount(2);
                        }}
                        className="absolute -right-3 top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full bg-sky-500 hover:bg-sky-600 text-white flex items-center justify-center font-black shadow-md border-2 border-sky-300 cursor-pointer text-xs"
                        title="მეორე ზოლის დამატება"
                      >
                        ➕
                      </motion.button>
                    )}

                    {/* Removal sign directly on the second row's rectangle */}
                    {abacusRowsCount === 2 && rowNum === 2 && (
                      <motion.button
                        whileHover={{ scale: 1.1 }}
                        whileTap={{ scale: 0.9 }}
                        onClick={() => {
                          playPopSound();
                          setAbacusRowsCount(1);
                        }}
                        className="absolute -right-3 top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full bg-rose-500 hover:bg-rose-600 text-white flex items-center justify-center font-black shadow-md border-2 border-rose-300 cursor-pointer text-xs"
                        title="მეორე ზოლის წაშლა"
                      >
                        ❌
                      </motion.button>
                    )}
                  </div>
                );
              })}
            </div>

            {/* 10-Frame (ათიანი ჩარჩო) below the abacus */}
            <div className="bg-white border-4 border-sky-100 rounded-[32px] p-5 shadow-sm max-w-md w-full mx-auto flex flex-col gap-4">
              <span className="text-xs font-black text-sky-500 block text-center uppercase tracking-widest">
                ათიანი ჩარჩო
              </span>
              
              {Array.from({ length: abacusRowsCount }).map((_, rowIndex) => {
                const rowNum = (rowIndex + 1) as 1 | 2;
                const leftBeadCount = rowNum === 1 ? row1Beads : row2LeftBeads;
                
                return (
                  <div key={rowNum} className="flex flex-col gap-1">
                    {abacusRowsCount === 2 && (
                      <span className="text-[10px] font-bold text-slate-400 ml-1">
                        {rowNum === 1 ? "რიგი 1" : "რიგი 2"}
                      </span>
                    )}
                    <div className="grid grid-cols-5 grid-rows-2 gap-3 border-2 border-slate-100 p-3 rounded-2xl bg-slate-50/50">
                      {Array.from({ length: 10 }).map((_, index) => {
                        const isFilled = index < decompTarget;
                        const isFirstGroup = index < leftBeadCount;
                        
                        return (
                          <div 
                            key={index} 
                            className="aspect-square bg-white border-2 border-dashed border-slate-200 rounded-2xl flex items-center justify-center relative shadow-inner"
                          >
                            {isFilled && (
                              <motion.div
                                initial={{ scale: 0 }}
                                animate={{ scale: 1 }}
                                transition={{ type: "spring", stiffness: 200, damping: 15 }}
                                className={`w-10 h-10 rounded-full shadow-md relative flex items-center justify-center ${
                                  isFirstGroup 
                                    ? 'bg-gradient-to-br from-sky-400 to-sky-600 border-2 border-sky-500' 
                                    : 'border-amber-300/60 bg-gradient-to-br from-amber-100 to-amber-200/85 text-amber-500/80'
                                }`}
                              >
                                <RenderItemWithCount item={activeItem} className="text-xl filter drop-shadow-sm" />
                                {/* Shimmer reflection */}
                                <div className="w-1.5 h-1.5 rounded-full bg-white/60 absolute top-1 left-1"></div>
                              </motion.div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Interactive Inputs - georgian text: "{decompTarget} არის [L] და [R]" */}
            <div className="flex flex-col gap-3 w-full max-w-md">
              {Array.from({ length: abacusRowsCount }).map((_, rowIndex) => {
                const rowNum = (rowIndex + 1) as 1 | 2;
                const leftBeads = rowNum === 1 ? row1Beads : row2LeftBeads;
                const rightBeads = rowNum === 1 ? row2Beads : row2RightBeads;
                
                return (
                  <div key={rowNum} className="flex items-center justify-center gap-3 bg-slate-50 border-2 border-slate-200/60 px-5 py-4 rounded-[24px] w-full">
                    <div className="flex items-center justify-center gap-2.5 md:gap-3.5 text-lg md:text-xl font-black text-slate-700">
                      {abacusRowsCount === 2 && (
                        <span className="text-xs bg-slate-200 text-slate-600 px-2 py-1 rounded-lg mr-1 font-black">
                          {rowNum === 1 ? "1" : "2"}
                        </span>
                      )}
                      <span className="text-2xl md:text-3xl font-extrabold text-sky-600 bg-sky-50 border-4 border-sky-200 w-14 h-14 rounded-2xl flex items-center justify-center shadow-inner">
                        {decompTarget}
                      </span>
                      <span className="text-slate-500 font-bold text-sm md:text-base">არის</span>
                      
                      <DecompStepper 
                        value={leftBeads}
                        onChange={(val) => {
                          if (rowNum === 1) {
                            setRow1Beads(val);
                            setRow2Beads(decompTarget - val);
                          } else {
                            setRow2LeftBeads(val);
                            setRow2RightBeads(decompTarget - val);
                          }
                        }}
                        max={decompTarget}
                        colorClass="rose"
                        borderColorClass="border-rose-300"
                        textColorClass="text-rose-600"
                      />
                      
                      <span className="text-slate-500 font-bold text-sm md:text-base">და</span>
                      
                      <DecompStepper 
                        value={rightBeads}
                        onChange={(val) => {
                          if (rowNum === 1) {
                            setRow2Beads(val);
                            setRow1Beads(decompTarget - val);
                          } else {
                            setRow2RightBeads(val);
                            setRow2LeftBeads(decompTarget - val);
                          }
                        }}
                        max={decompTarget}
                        colorClass="amber"
                        borderColorClass="border-amber-300"
                        textColorClass="text-amber-600"
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Collapsible Hint Block exactly under inputs */}
            <div className="flex flex-col items-center w-full max-w-md gap-3">
              <button
                onClick={() => {
                  playPopSound();
                  setShowDecompHint(!showDecompHint);
                }}
                className="flex items-center gap-2 bg-[#FFF8E7] border-2 border-[#FFE8A3] px-6 py-2.5 rounded-2xl text-xs md:text-sm font-black text-[#D97706] shadow-sm hover:bg-[#FFF3D1] transition-all cursor-pointer active:scale-95"
              >
                <span>💡 მინიშნება</span>
                <span>{showDecompHint ? '▲' : '▼'}</span>
              </button>
              
              <AnimatePresence>
                {showDecompHint && (
                  <motion.div
                    initial={{ opacity: 0, height: 0, marginTop: 0 }}
                    animate={{ opacity: 1, height: 'auto', marginTop: 4 }}
                    exit={{ opacity: 0, height: 0, marginTop: 0 }}
                    className="overflow-hidden w-full flex flex-col gap-2 items-center"
                  >
                    {Array.from({ length: abacusRowsCount }).map((_, rowIndex) => {
                      const rowNum = (rowIndex + 1) as 1 | 2;
                      const leftBeads = rowNum === 1 ? row1Beads : row2LeftBeads;
                      const rightBeads = rowNum === 1 ? row2Beads : row2RightBeads;
                      
                      return (
                        <div key={rowNum} className="bg-[#FEFCE8] border-2 border-amber-200 px-8 py-3.5 rounded-2xl font-black text-2xl text-amber-700 shadow-inner flex items-center gap-3 tracking-wider">
                          {abacusRowsCount === 2 && (
                            <span className="text-xs bg-amber-100 text-amber-600 px-2.5 py-1 rounded-lg font-black">
                              {rowNum === 1 ? "რიგი 1" : "რიგი 2"}
                            </span>
                          )}
                          <span>{leftBeads}</span>
                          <span className="text-amber-500 font-extrabold">+</span>
                          <span>{rightBeads}</span>
                          <span className="text-amber-500 font-extrabold">=</span>
                          <span className="text-amber-600 font-black">{decompTarget}</span>
                        </div>
                      );
                    })}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Action control bar */}
            <div className="flex gap-4">
              <button
                onClick={() => {
                  playPopSound();
                  const half = Math.floor(decompTarget / 2);
                  setRow1Beads(half);
                  setRow2Beads(decompTarget - half);
                  setRow2LeftBeads(half);
                  setRow2RightBeads(decompTarget - half);
                }}
                className="bg-slate-100 hover:bg-slate-200 text-slate-600 px-6 py-3 rounded-2xl flex items-center gap-2 border-b-4 border-slate-300 active:border-b-0 font-bold text-sm transition-all cursor-pointer shadow-sm"
              >
                <RotateCcw className="w-4 h-4" /> <span>თავიდან</span>
              </button>
            </div>

          </div>
        )}

        {/* Mode C: Representation on a Number Line */}
        {activeMode === 'numberline' && (
          <div className="flex flex-col items-center justify-center gap-8 w-full" id="numberline-mode">
            
            {/* Instruction Area */}
            <div className="text-center">
              <span className="text-4xl">📏 ➔ ⭐</span>
              <p className="text-slate-500 font-bold mt-1 text-sm md:text-base">დასვი ვარსკვლავი სწორ რიცხვზე!</p>
            </div>

            {/* Target Card with cute details */}
            <div className="flex flex-col items-center">
              <motion.div
                key={numLineTarget}
                initial={{ scale: 0.5 }}
                animate={{ scale: [0.5, 1.1, 1] }}
                transition={{ type: "tween", ease: "backOut", duration: 0.5 }}
                className="bg-purple-50 border-4 border-purple-400 px-10 py-6 rounded-3xl shadow-chunky-indigo flex flex-col items-center gap-2 relative"
              >
                {/* Floating cute balloon look */}
                <div className="absolute -top-4 bg-purple-500 text-white font-bold text-xs px-3 py-1 rounded-full uppercase tracking-widest shadow-md">
                  იპოვე რიცხვი 🎈
                </div>
                <span className="text-6xl font-black text-purple-700">{numLineTarget}</span>
                <span className="text-2xl animate-bounce">👇</span>
              </motion.div>
            </div>

            {/* Number Line Board */}
            <div className="w-full max-w-3xl bg-white border-4 border-slate-300 p-6 md:p-8 rounded-[32px] shadow-chunky-gray relative mt-4 overflow-x-auto">
              
              {/* Horizontal Line and Arrow */}
              <div className="relative h-12 flex items-center min-w-[640px]">
                <div className="absolute left-0 right-4 h-1.5 bg-slate-400 rounded-full"></div>
                {/* Right Arrow pointer */}
                <div className="absolute right-1 w-0 h-0 border-t-8 border-t-transparent border-b-8 border-b-transparent border-l-[16px] border-l-slate-400"></div>

                {/* Ticks and Interactive Circles */}
                <div className="absolute left-0 right-8 flex justify-between select-none w-full">
                  {Array.from({ length: 21 }).map((_, i) => {
                    const isCorrect = i === numLineTarget;
                    const isSelected = numLineSelected === i;

                    return (
                      <div key={i} className="flex flex-col items-center relative">
                        {/* Little Tick mark */}
                        <div className="w-1 h-3 bg-slate-500 rounded-full mb-1"></div>

                        {/* Interactive Click circle */}
                        <button
                          onClick={() => handleNumLineTickClick(i)}
                          className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs transition-all relative ${
                            isSelected
                              ? isCorrect
                                ? 'bg-emerald-500 text-white scale-125 shadow-lg border-2 border-white'
                                : 'bg-rose-500 text-white scale-110 shadow border-2 border-white'
                              : 'bg-white text-slate-700 hover:bg-purple-50 border border-slate-300 shadow-sm'
                          }`}
                          style={{
                            transform: isSelected ? 'scale(1.2)' : 'none',
                          }}
                        >
                          {i}

                          {/* Glowing Star placement */}
                          {isSelected && isCorrect && (
                            <motion.div
                              layoutId="glowing-star"
                              className="absolute -top-10 text-yellow-400 filter drop-shadow animate-bounce text-2xl"
                            >
                              ⭐
                            </motion.div>
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>



          </div>
        )}

      </div>

      {/* EXTERNAL BOTTOM PANEL: "Download" and "Next" Buttons Placed Outside the Card Boundary */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mt-2">
        {/* Left Control: High-Quality JPG Downloader */}
        <button
          onClick={handleDownloadJpg}
          className="bg-white hover:bg-slate-100 text-slate-700 font-black px-6 py-3.5 rounded-2xl flex items-center gap-2.5 border-2 border-slate-200 shadow-sm transition-all cursor-pointer text-sm"
          id="btn-download-numbers-jpg-outside"
        >
          <Download className="w-5 h-5 text-sky-500" />
          <span>📥 დიაგრამის ჩამოტვირთვა (JPG)</span>
        </button>

        {/* Right Control: Next Question Button */}
        {activeMode === 'counting' && countingSolved && (
          <button
            onClick={nextCountingQuestion}
            className="bg-emerald-500 hover:bg-emerald-600 text-white px-8 py-3.5 rounded-2xl flex items-center gap-2 border-4 border-emerald-700 shadow-md animate-bounce font-black text-lg transition-all select-none cursor-pointer"
            id="btn-next-counting-outside"
          >
            <span>შემდეგი</span> <ArrowRight className="w-5 h-5" />
          </button>
        )}

        {activeMode === 'partitioning' && decompSolved && (
          <button
            onClick={nextDecompQuestion}
            className="bg-emerald-500 hover:bg-emerald-600 text-white px-8 py-3.5 rounded-2xl flex items-center gap-2 border-4 border-emerald-700 shadow-md animate-bounce font-black text-lg transition-all select-none cursor-pointer"
            id="btn-next-decomp-outside"
          >
            <span>შემდეგი</span> <ArrowRight className="w-5 h-5" />
          </button>
        )}

        {activeMode === 'numberline' && numLineSolved && (
          <button
            onClick={nextNumLineQuestion}
            className="bg-emerald-500 hover:bg-emerald-600 text-white px-8 py-3.5 rounded-2xl flex items-center gap-2 border-4 border-emerald-700 shadow-md animate-bounce font-black text-lg transition-all select-none cursor-pointer"
            id="btn-next-numline-outside"
          >
            <span>შემდეგი</span> <ArrowRight className="w-5 h-5" />
          </button>
        )}
      </div>
    </div>
  );
}
