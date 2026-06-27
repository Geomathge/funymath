/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowRight, RotateCcw, HelpCircle, Star, Sparkles, Download, MousePointer } from 'lucide-react';
import { Activity2Range, Activity2Model } from '../types';
import { playPopSound, playSuccessSound, playFailSound } from '../utils/audio';
import { toJpeg } from 'html-to-image';

interface ActivityOperationsProps {
  onBackToMenu: () => void;
}

interface Equation {
  num1: number;
  num2: number;
  operation: '+' | '-';
  result: number;
}

export default function ActivityOperations({ onBackToMenu }: ActivityOperationsProps) {
  const [range, setRange] = useState<Activity2Range>('range10');
  const [model, setModel] = useState<Activity2Model>('fiveframes');
  const [opType, setOpType] = useState<'+' | '-' | 'test'>('test');
  const [isInputMode, setIsInputMode] = useState<boolean>(false);
  const [inputAnswer, setInputAnswer] = useState<string>('');
  
  const [equation, setEquation] = useState<Equation>({ num1: 4, num2: 3, operation: '+', result: 7 });
  const [options, setOptions] = useState<number[]>([]);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [isSolved, setIsSolved] = useState<boolean>(false);
  const [wrongAnswers, setWrongAnswers] = useState<number[]>([]);
  const [celebrationEmoji, setCelebrationEmoji] = useState<string>('🏆');
  const [secondColor, setSecondColor] = useState<'blue' | 'green' | 'purple'>('blue');
  const [selectedField, setSelectedField] = useState<'num1' | 'num2' | 'result'>('result');
  const [isKeypadCollapsed, setIsKeypadCollapsed] = useState<boolean>(false);
  const [isDownloading, setIsDownloading] = useState<boolean>(false);

  const updateEquationField = (field: 'num1' | 'num2' | 'operation', value: any) => {
    setEquation(prev => {
      let num1 = field === 'num1' ? value : prev.num1;
      let num2 = field === 'num2' ? value : prev.num2;
      let operation = field === 'operation' ? value : prev.operation;

      // Ensure sanity depending on operation
      if (operation === '-') {
        if (num1 < num2) {
          num2 = num1;
        }
      } else {
        const maxLimit = range === 'range10' ? 10 : 20;
        if (num1 + num2 > maxLimit) {
          num2 = maxLimit - num1;
        }
      }

      const result = operation === '+' ? num1 + num2 : num1 - num2;

      // Regenerate options for multiple choice so it always matches the new result
      const maxResult = range === 'range10' ? 10 : 20;
      const opts = [result];
      while (opts.length < 3) {
        const dev = Math.floor(Math.random() * 5) - 2;
        const candidate = result + dev;
        if (candidate >= 0 && candidate <= maxResult && !opts.includes(candidate)) {
          opts.push(candidate);
        } else {
          const fallback = Math.floor(Math.random() * (maxResult + 1));
          if (!opts.includes(fallback)) {
            opts.push(fallback);
          }
        }
      }
      setOptions(opts.sort(() => Math.random() - 0.5));
      setSelectedAnswer(null);
      setIsSolved(false);
      setWrongAnswers([]);
      setInputAnswer('');

      return { num1, num2, operation, result };
    });
  };

  const handleDigitInput = (digit: number) => {
    playPopSound();
    if (isSolved) return;

    if (selectedField === 'num1') {
      const newVal = parseInt(String(equation.num1) + digit, 10);
      const limit = range === 'range10' ? 10 : 20;
      if (newVal <= limit) {
        updateEquationField('num1', newVal);
      } else {
        updateEquationField('num1', digit);
      }
    } else if (selectedField === 'num2') {
      const newVal = parseInt(String(equation.num2) + digit, 10);
      const limit = range === 'range10' ? 10 : 20;
      if (newVal <= limit) {
        updateEquationField('num2', newVal);
      } else {
        updateEquationField('num2', digit);
      }
    } else {
      if (inputAnswer.length < 3) {
        setInputAnswer(prev => prev + digit);
      }
    }
  };

  const handleBackspace = () => {
    playPopSound();
    if (isSolved) return;

    if (selectedField === 'num1') {
      const s = String(equation.num1);
      const newVal = s.length > 1 ? parseInt(s.slice(0, -1), 10) : 0;
      updateEquationField('num1', newVal);
    } else if (selectedField === 'num2') {
      const s = String(equation.num2);
      const newVal = s.length > 1 ? parseInt(s.slice(0, -1), 10) : 0;
      updateEquationField('num2', newVal);
    } else {
      setInputAnswer(prev => prev.slice(0, -1));
    }
  };

  const handleClear = () => {
    playPopSound();
    if (isSolved) return;

    if (selectedField === 'num1') {
      updateEquationField('num1', 0);
    } else if (selectedField === 'num2') {
      updateEquationField('num2', 0);
    } else {
      setInputAnswer('');
    }
  };

  // Auto-advance after 2 seconds
  useEffect(() => {
    if (isSolved) {
      const timer = setTimeout(() => {
        generateEquation(range, opType);
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [isSolved, range, opType]);

  const handleDownloadJpg = async () => {
    const element = document.getElementById('operations-board-card');
    if (!element) return;
    try {
      playSuccessSound();
      setIsDownloading(true);
      // Wait for a render frame so UI updates to hide keypad & shadows
      await new Promise(resolve => setTimeout(resolve, 150));
      const dataUrl = await toJpeg(element, {
        backgroundColor: '#ffffff',
        quality: 1.0,
        pixelRatio: 3,
      });
      const link = document.createElement('a');
      link.download = `მიმატება-გამოკლება-${Date.now()}.jpg`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error('Error generating image:', err);
    } finally {
      setIsDownloading(false);
    }
  };

  // Generate a random equation based on range and opType
  const generateEquation = (currentRange: Activity2Range, currentOp: '+' | '-' | 'test' = opType) => {
    playPopSound();
    setSelectedAnswer(null);
    setIsSolved(false);
    setWrongAnswers([]);
    setInputAnswer('');

    const maxResult = currentRange === 'range10' ? 10 : 20;
    
    // Determine whether to do addition or subtraction
    const isAddition = currentOp === '+' 
      ? true 
      : currentOp === '-' 
        ? false 
        : Math.random() > 0.5;

    let num1 = 0;
    let num2 = 0;
    let result = 0;

    if (isAddition) {
      // a + b <= maxResult
      result = Math.floor(Math.random() * (maxResult - 1)) + 2; // result between 2 and maxResult
      num1 = Math.floor(Math.random() * (result - 1)) + 1;     // num1 between 1 and result-1
      num2 = result - num1;
    } else {
      // a - b >= 0
      num1 = Math.floor(Math.random() * (maxResult - 1)) + 2; // num1 between 2 and maxResult
      num2 = Math.floor(Math.random() * (num1 - 1)) + 1;     // num2 between 1 and num1-1
      result = num1 - num2;
    }

    const eq: Equation = {
      num1,
      num2,
      operation: isAddition ? '+' : '-',
      result
    };

    setEquation(eq);
    setSelectedField('result');

    // Generate 3 unique options
    const opts = [result];
    while (opts.length < 3) {
      const dev = Math.floor(Math.random() * 5) - 2; // deviation -2 to +2
      const candidate = result + dev;
      if (candidate >= 0 && candidate <= maxResult && !opts.includes(candidate)) {
        opts.push(candidate);
      } else {
        const fallback = Math.floor(Math.random() * (maxResult + 1));
        if (!opts.includes(fallback)) {
          opts.push(fallback);
        }
      }
    }

    // Shuffle options
    setOptions(opts.sort(() => Math.random() - 0.5));
  };

  // Regenerate equation when range or opType changes
  useEffect(() => {
    generateEquation(range, opType);
  }, [range, opType]);

  const handleAnswerSelect = (ans: number) => {
    if (isSolved) return;
    
    if (ans === equation.result) {
      setSelectedAnswer(ans);
      const emojis = ['⭐', '🌟', '✨', '💫'];
      setCelebrationEmoji(emojis[Math.floor(Math.random() * emojis.length)]);
      setIsSolved(true);
      playSuccessSound();
    } else {
      if (!wrongAnswers.includes(ans)) {
        setWrongAnswers(prev => [...prev, ans]);
      }
      playFailSound();
    }
  };

  const handleInputCheck = () => {
    if (isSolved) return;
    const parsed = parseInt(inputAnswer.trim(), 10);
    if (isNaN(parsed)) return;

    if (parsed === equation.result) {
      setSelectedAnswer(parsed);
      const emojis = ['⭐', '🌟', '✨', '💫'];
      setCelebrationEmoji(emojis[Math.floor(Math.random() * emojis.length)]);
      setIsSolved(true);
      playSuccessSound();
    } else {
      playFailSound();
      setInputAnswer('');
    }
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isSolved) return;
      if (e.key >= '0' && e.key <= '9') {
        const digit = parseInt(e.key, 10);
        handleDigitInput(digit);
      } else if (e.key === 'Backspace') {
        handleBackspace();
      } else if (e.key === 'Enter') {
        if (selectedField === 'result') {
          handleInputCheck();
        } else {
          setSelectedField('result');
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isSolved, selectedField, inputAnswer, equation.num1, equation.num2, range]);

  // --- Rendering Helpers for Models ---

  // 1. Five-Frames rendering (5-5 s_charcho)
  const renderFiveFrames = () => {
    const totalSlots = range === 'range10' ? 10 : 20;
    const numFrames = range === 'range10' ? 2 : 4;
    
    // Create grids
    return (
      <div className="grid grid-cols-2 gap-4 w-full max-w-lg mx-auto" id="five-frames-model">
        {Array.from({ length: numFrames }).map((_, frameIdx) => {
          return (
            <div 
              key={frameIdx} 
              className="bg-white border-2 border-slate-300 p-2.5 rounded-2xl flex flex-col justify-between shadow-none"
            >
              {/* 5 horizontal slots */}
              <div className="grid grid-cols-5 gap-1.5 h-12">
                {Array.from({ length: 5 }).map((_, slotIdx) => {
                  const absoluteIdx = frameIdx * 5 + slotIdx; // 0 to 9 or 19
                  
                  let beadType: 'blue' | 'grey' | 'added' | null = null;
                  let isCrossed = false;

                  if (equation.operation === '+') {
                    if (absoluteIdx < equation.num1) {
                      beadType = 'blue';
                    } else if (absoluteIdx < equation.num1 + equation.num2) {
                      beadType = 'added';
                    }
                  } else {
                    // Subtraction
                    if (absoluteIdx < equation.num1) {
                      beadType = 'blue';
                      if (absoluteIdx >= equation.num1 - equation.num2) {
                        isCrossed = true;
                      }
                    }
                  }

                  return (
                    <div 
                      key={slotIdx} 
                      className="aspect-square bg-white border border-slate-300 rounded-lg flex items-center justify-center relative overflow-hidden shadow-none"
                    >
                      {/* Empty cell indicator */}
                      {!beadType && (
                        <div className="absolute w-1.5 h-1.5 rounded-full bg-slate-200" />
                      )}

                      {beadType && (
                        <motion.div 
                          initial={{ scale: 0 }}
                          animate={{ scale: 1 }}
                          className={`w-[80%] h-[80%] rounded-full relative z-10 border-2 ${
                            beadType === 'blue'
                              ? 'bg-blue-500 border-blue-600'
                              : secondColor === 'purple'
                                ? 'bg-purple-500 border-purple-600'
                                : secondColor === 'green'
                                  ? 'bg-green-500 border-green-600'
                                  : 'bg-sky-400 border-sky-500'
                          }`}
                        />
                      )}

                      {/* Subtraction Cross overlay (black color) */}
                      {isCrossed && (
                        <div className="absolute inset-0 flex items-center justify-center z-20 pointer-events-none p-2">
                          <svg className="w-full h-full text-black stroke-[4]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round">
                            <line x1="4" y1="4" x2="20" y2="20" />
                            <line x1="20" y1="4" x2="4" y2="20" />
                          </svg>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  // 2. Ten-Frames rendering (10-10 s_charcho)
  const renderTenFrames = () => {
    const numFrames = range === 'range10' ? 1 : 2;
    
    return (
      <div className="flex flex-col md:flex-row gap-6 justify-center items-center w-full max-w-xl mx-auto" id="ten-frames-model">
        {Array.from({ length: numFrames }).map((_, frameIdx) => {
          return (
            <div 
              key={frameIdx} 
              className="bg-white border-2 border-slate-300 p-3 rounded-2xl flex flex-col gap-1 w-full max-w-[240px] shadow-none"
            >
              {/* 10 slots arranged in 2x5 grid */}
              <div className="grid grid-cols-5 gap-2">
                {Array.from({ length: 10 }).map((_, slotIdx) => {
                  const absoluteIdx = frameIdx * 10 + slotIdx;

                  let beadType: 'blue' | 'grey' | 'added' | null = null;
                  let isCrossed = false;

                  if (equation.operation === '+') {
                    if (absoluteIdx < equation.num1) {
                      beadType = 'blue';
                    } else if (absoluteIdx < equation.num1 + equation.num2) {
                      beadType = 'added';
                    }
                  } else {
                    // Subtraction
                    if (absoluteIdx < equation.num1) {
                      beadType = 'blue';
                      if (absoluteIdx >= equation.num1 - equation.num2) {
                        isCrossed = true;
                      }
                    }
                  }

                  return (
                    <div 
                      key={slotIdx} 
                      className="aspect-square bg-white border border-slate-300 rounded-lg flex items-center justify-center relative overflow-hidden shadow-none"
                    >
                      {/* Empty cell indicator */}
                      {!beadType && (
                        <div className="absolute w-1.5 h-1.5 rounded-full bg-slate-200" />
                      )}

                      {beadType && (
                        <motion.div 
                          initial={{ scale: 0 }}
                          animate={{ scale: 1 }}
                          className={`w-[80%] h-[80%] rounded-full relative z-10 border-2 ${
                            beadType === 'blue'
                              ? 'bg-blue-500 border-blue-600'
                              : secondColor === 'purple'
                                ? 'bg-purple-500 border-purple-600'
                                : secondColor === 'green'
                                  ? 'bg-green-500 border-green-600'
                                  : 'bg-sky-400 border-sky-500'
                          }`}
                        />
                      )}

                      {/* Subtraction Cross overlay (black color) */}
                      {isCrossed && (
                        <div className="absolute inset-0 flex items-center justify-center z-20 pointer-events-none p-2.5">
                          <svg className="w-full h-full text-black stroke-[4]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round">
                            <line x1="4" y1="4" x2="20" y2="20" />
                            <line x1="20" y1="4" x2="4" y2="20" />
                          </svg>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  // 3. Abacus rendering
  const renderAbacus = () => {
    // Show a simplified 2-row abacus representing the active numbers
    // In addition (a + b): row 1 gets active first, if it exceeds 10, row 2 gets active
    // Subtraction starts at a, moves b back.
    const activeResult = isSolved ? equation.result : equation.num1;
    const row1Active = Math.min(10, activeResult);
    const row2Active = Math.max(0, activeResult - 10);

    return (
      <div className={`w-full max-w-md mx-auto bg-amber-900/15 p-4 rounded-3xl border-4 border-amber-800 ${isDownloading ? 'shadow-none' : 'shadow-lg'} relative`} id="abacus-model">
        <div className="absolute left-0 top-0 bottom-0 w-3 bg-amber-800 rounded-l-md"></div>
        <div className="absolute right-0 top-0 bottom-0 w-3 bg-amber-800 rounded-r-md"></div>

        {/* Row 1 */}
        <div className="h-14 flex items-center relative border-b border-amber-900/10 px-4">
          <div className="absolute left-3 right-3 h-1 bg-gradient-to-b from-slate-400 to-slate-300"></div>
          <div className="w-full h-full flex justify-between relative items-center">
            {Array.from({ length: 10 }).map((_, i) => {
              const beadIdx = i + 1;
              const isActive = row1Active >= beadIdx;
              return (
                <motion.div
                  key={`ab-row1-${i}`}
                  layout
                  className={`w-7 h-7 rounded-full border-b-2 border-black/20 ${isDownloading ? 'shadow-none' : 'shadow-md'} absolute z-10`}
                  animate={{
                    left: isActive 
                      ? `calc(100% - ${(10 - beadIdx + 1) * 32}px)` 
                      : `${(beadIdx - 1) * 32}px`
                  }}
                  transition={{ type: "spring", stiffness: 150, damping: 15 }}
                  style={{
                    backgroundImage: beadIdx <= 5 
                      ? 'radial-gradient(circle at 30% 30%, #ec4899, #be185d)' 
                      : 'radial-gradient(circle at 30% 30%, #facc15, #ca8a04)'
                  }}
                />
              );
            })}
          </div>
        </div>

        {/* Row 2 */}
        <div className="h-14 flex items-center relative px-4 mt-2">
          <div className="absolute left-3 right-3 h-1 bg-gradient-to-b from-slate-400 to-slate-300"></div>
          <div className="w-full h-full flex justify-between relative items-center">
            {Array.from({ length: 10 }).map((_, i) => {
              const beadIdx = i + 1;
              const isActive = row2Active >= beadIdx;
              return (
                <motion.div
                  key={`ab-row2-${i}`}
                  layout
                  className={`w-7 h-7 rounded-full border-b-2 border-black/20 ${isDownloading ? 'shadow-none' : 'shadow-md'} absolute z-10`}
                  animate={{
                    left: isActive 
                      ? `calc(100% - ${(10 - beadIdx + 1) * 32}px)` 
                      : `${(beadIdx - 1) * 32}px`
                  }}
                  transition={{ type: "spring", stiffness: 150, damping: 15 }}
                  style={{
                    backgroundImage: beadIdx <= 5 
                      ? 'radial-gradient(circle at 30% 30%, #38bdf8, #0284c7)' 
                      : 'radial-gradient(circle at 30% 30%, #34d399, #059669)'
                  }}
                />
              );
            })}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="w-full max-w-4xl mx-auto px-4 py-6 flex flex-col gap-5 select-none" id="activity2-container">

      {/* Top Header Panel - Compact & Responsive Wrap */}
      <div className="flex flex-row flex-wrap gap-3 items-center justify-center sm:justify-between bg-white px-4 py-3 rounded-3xl shadow-none border-2 border-slate-200">
        
        {/* Range Selector */}
        <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-2xl border border-slate-200">
          <button
            onClick={() => { playPopSound(); setRange('range10'); }}
            className={`px-4 py-2 rounded-xl font-black text-sm flex items-center gap-1.5 transition-all cursor-pointer ${
              range === 'range10'
                ? 'bg-emerald-500 text-white border-b-4 border-emerald-700'
                : 'text-slate-600 hover:bg-slate-200'
            }`}
            id="btn-range-10"
          >
            🍎 <span>1-10</span>
          </button>
          <button
            onClick={() => { playPopSound(); setRange('range20'); }}
            className={`px-4 py-2 rounded-xl font-black text-sm flex items-center gap-1.5 transition-all cursor-pointer ${
              range === 'range20'
                ? 'bg-green-500 text-white border-b-4 border-green-700'
                : 'text-slate-600 hover:bg-slate-200'
            }`}
            id="btn-range-20"
          >
            🍊 <span>1-20</span>
          </button>
        </div>

        {/* Operation Selector */}
        <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-2xl border border-slate-200">
          <button
            onClick={() => { playPopSound(); setOpType('+'); }}
            className={`px-3 py-2 rounded-xl font-black text-xs sm:text-sm flex items-center gap-1 transition-all cursor-pointer ${
              opType === '+'
                ? 'bg-blue-500 text-white shadow-none'
                : 'text-slate-600 hover:bg-slate-200'
            }`}
            title="მიმატება"
          >
            ➕ <span className="text-xs">მიმატება</span>
          </button>
          <button
            onClick={() => { playPopSound(); setOpType('-'); }}
            className={`px-3 py-2 rounded-xl font-black text-xs sm:text-sm flex items-center gap-1 transition-all cursor-pointer ${
              opType === '-'
                ? 'bg-slate-500 text-white shadow-none'
                : 'text-slate-600 hover:bg-slate-200'
            }`}
            title="გამოკლება"
          >
            ➖ <span className="text-xs">გამოკლება</span>
          </button>
          <button
            onClick={() => { playPopSound(); setOpType('test'); }}
            className={`px-3 py-2 rounded-xl font-black text-xs sm:text-sm flex items-center gap-1 transition-all cursor-pointer ${
              opType === 'test'
                ? 'bg-indigo-400 border-b-4 border-indigo-600 text-white shadow-none'
                : 'text-slate-600 hover:bg-slate-200'
            }`}
            title="ტესტი"
          >
            📝 <span className="text-xs">ტესტი</span>
          </button>
        </div>

        {/* 3 Models Icon Panel */}
        <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-2xl border border-slate-200">
          <button
            onClick={() => { playPopSound(); setModel('fiveframes'); }}
            className={`p-2 rounded-xl flex items-center gap-1 font-black transition-all cursor-pointer ${
              model === 'fiveframes'
                ? 'bg-sky-400 text-white border-b-4 border-sky-600'
                : 'text-slate-600 hover:bg-slate-200'
            }`}
            id="btn-model-five"
            title="5-5 ჩარჩოები"
          >
            ✋ <span className="text-[10px] sm:text-xs">5-5 ჩარჩო</span>
          </button>
          
          <button
            onClick={() => { playPopSound(); setModel('tenframes'); }}
            className={`p-2 rounded-xl flex items-center gap-1 font-black transition-all cursor-pointer ${
              model === 'tenframes'
                ? 'bg-emerald-400 text-white border-b-4 border-emerald-600'
                : 'text-slate-600 hover:bg-slate-200'
            }`}
            id="btn-model-ten"
            title="10-10 ჩარჩოები"
          >
            👐 <span className="text-[10px] sm:text-xs">10-10 ჩარჩო</span>
          </button>

          <button
            onClick={() => { playPopSound(); setModel('abacus'); }}
            className={`p-2 rounded-xl flex items-center gap-1 font-black transition-all cursor-pointer ${
              model === 'abacus'
                ? 'bg-purple-400 text-white border-b-4 border-purple-600'
                : 'text-slate-600 hover:bg-slate-200'
            }`}
            id="btn-model-abacus"
            title="აბაკუსი"
          >
            🧮 <span className="text-[10px] sm:text-xs">აბაკუსი</span>
          </button>
        </div>

        {/* Color Choice Panel */}
        <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-2xl border border-slate-200" id="color-choice-panel">
          <span className="text-slate-500 font-extrabold text-xs px-2 select-none">
            🎨 აირჩიე ფერი:
          </span>
          <div className="flex gap-1">
            <button
              onClick={() => { playPopSound(); setSecondColor('blue'); }}
              className={`px-3 py-1.5 rounded-xl font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer ${
                secondColor === 'blue'
                  ? 'bg-blue-500 text-white shadow-none'
                  : 'bg-white hover:bg-slate-50 text-slate-600 border border-slate-200'
              }`}
              id="btn-second-color-blue"
            >
              <span className="w-3.5 h-3.5 rounded-full bg-sky-400 border border-white inline-block"></span>
              <span>ლურჯი</span>
            </button>
            <button
              onClick={() => { playPopSound(); setSecondColor('green'); }}
              className={`px-3 py-1.5 rounded-xl font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer ${
                secondColor === 'green'
                  ? 'bg-emerald-500 text-white shadow-none'
                  : 'bg-white hover:bg-slate-50 text-slate-600 border border-slate-200'
              }`}
              id="btn-second-color-green"
            >
              <span className="w-3.5 h-3.5 rounded-full bg-emerald-500 border border-white inline-block"></span>
              <span>მწვანე</span>
            </button>
            <button
              onClick={() => { playPopSound(); setSecondColor('purple'); }}
              className={`px-3 py-1.5 rounded-xl font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer ${
                secondColor === 'purple'
                  ? 'bg-purple-500 text-white shadow-none'
                  : 'bg-white hover:bg-slate-50 text-slate-600 border border-slate-200'
              }`}
              id="btn-second-color-purple"
            >
              <span className="w-3.5 h-3.5 rounded-full bg-purple-500 border border-white inline-block"></span>
              <span>იასამნისფერი</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Board */}
      <div 
        id="operations-board-card"
        className="bg-white rounded-[32px] shadow-none p-6 md:p-8 border-4 border-slate-300 relative min-h-[460px] flex flex-col justify-between overflow-hidden"
      >
        
        {/* Celebration sparkles overlay */}
        <AnimatePresence>
          {isSolved && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 pointer-events-none z-10 bg-white/20 flex items-center justify-center"
            >
              <div className="text-center">
                <span className="text-8xl md:text-9xl animate-bounce block">{celebrationEmoji}</span>
                <span className="text-3xl font-black text-emerald-600 mt-2 block animate-pulse">ძალიან კარგია!</span>
              </div>
              {Array.from({ length: 15 }).map((_, i) => (
                <motion.div
                  key={i}
                  initial={{
                    x: Math.random() * 600 - 300 + 300,
                    y: -50,
                    scale: Math.random() * 0.4 + 0.6,
                    rotate: 0,
                  }}
                  animate={{
                    y: 500,
                    rotate: Math.random() * 360,
                  }}
                  transition={{
                    duration: Math.random() * 2 + 1,
                    repeat: Infinity,
                    ease: 'linear',
                  }}
                  className="absolute text-3xl"
                  style={{ left: `${Math.random() * 100}%` }}
                >
                  {['✨', '🌟'][Math.floor(Math.random() * 2)]}
                </motion.div>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
 
        {/* Display Equation */}
        <div className="flex flex-col items-center gap-4">
          <div className="flex items-center gap-3 md:gap-5 justify-center">
            
            {/* Num 1 */}
            <motion.div 
              initial={{ scale: 0.8 }}
              animate={{ scale: 1 }}
              onClick={() => {
                if (isSolved) return;
                playPopSound();
                setSelectedField('num1');
              }}
              className={`w-16 h-16 md:w-20 md:h-20 rounded-2xl flex items-center justify-center text-3xl md:text-4xl font-extrabold cursor-pointer transition-all ${
                selectedField === 'num1'
                  ? 'bg-blue-50 border-4 border-amber-400 ring-4 ring-amber-200/50 text-blue-600'
                  : 'bg-blue-50/70 border-4 border-blue-400 text-blue-600 hover:border-blue-500'
              }`}
              title="პირველი რიცხვი (დააწკაპუნე შესაცვლელად)"
            >
              {equation.num1}
            </motion.div>
 
            {/* Operation Symbol (Editable) */}
            <button
              onClick={() => {
                if (isSolved) return;
                playPopSound();
                const newOp = equation.operation === '+' ? '-' : '+';
                updateEquationField('operation', newOp);
              }}
              className="w-12 h-12 md:w-16 md:h-16 rounded-xl hover:bg-slate-100 flex items-center justify-center text-2xl md:text-3xl font-black text-slate-500 cursor-pointer transition-all border border-slate-200 active:scale-95"
              title="შეცვალე მოქმედება (+ / -)"
            >
              {equation.operation === '+' ? '➕' : '➖'}
            </button>
 
            {/* Num 2 */}
            <motion.div 
              initial={{ scale: 0.8 }}
              animate={{ scale: 1 }}
              onClick={() => {
                if (isSolved) return;
                playPopSound();
                setSelectedField('num2');
              }}
              className={`w-16 h-16 md:w-20 md:h-20 rounded-2xl flex items-center justify-center text-3xl md:text-4xl font-extrabold cursor-pointer transition-all ${
                selectedField === 'num2'
                  ? 'bg-slate-50 border-4 border-amber-400 ring-4 ring-amber-200/50 text-slate-700'
                  : 'bg-slate-100 border-4 border-slate-300 text-slate-500 hover:border-slate-400'
              }`}
              title="მეორე რიცხვი (დააწკაპუნე შესაცვლელად)"
            >
              {equation.num2}
            </motion.div>
 
            {/* Equals Symbol */}
            <div className="text-3xl md:text-4xl font-black text-slate-400">
              🟰
            </div>
 
            {/* Question Mark or Answer */}
            <AnimatePresence mode="wait">
              {isSolved ? (
                <motion.div 
                   key="result"
                   initial={{ scale: 0, rotate: -15 }}
                   animate={{ scale: 1.1, rotate: 0 }}
                   onClick={() => {
                     playPopSound();
                     setSelectedField('result');
                   }}
                   className="w-16 h-16 md:w-20 md:h-20 rounded-2xl bg-emerald-50 border-4 border-emerald-400 flex items-center justify-center text-3xl md:text-4xl font-black text-emerald-600 cursor-pointer transition-all shadow-none"
                >
                  {equation.result}
                </motion.div>
              ) : (
                <motion.div 
                   key="question"
                   onClick={() => {
                     playPopSound();
                     setSelectedField('result');
                   }}
                   className={`w-16 h-16 md:w-20 md:h-20 rounded-2xl flex items-center justify-center text-3xl md:text-4xl font-black cursor-pointer transition-all ${
                     selectedField === 'result'
                       ? 'bg-amber-50 border-4 border-amber-400 ring-4 ring-amber-200/50 text-amber-500'
                       : 'bg-slate-50 border-4 border-slate-300 text-slate-400 hover:border-slate-400 shadow-none'
                   }`}
                   title="პასუხი (აკრიფე ან აირჩიე)"
                >
                  {inputAnswer || '❓'}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Educational Interactive Model Section (Simple transparent box without outer gray wrapper or shadow) */}
        <div className="my-6 py-2 shadow-none bg-transparent">
          {model === 'fiveframes' && renderFiveFrames()}
          {model === 'tenframes' && renderTenFrames()}
          {model === 'abacus' && renderAbacus()}
        </div>

        {/* Unified Input Panel: Options + Keypad */}
        <div className="flex flex-col items-center gap-6 w-full max-w-md mx-auto mt-4">
          
          {/* Multiple choice quick options */}
          <div className="flex flex-col items-center gap-2.5 w-full">
            <span className="text-base sm:text-lg text-slate-700 font-extrabold flex items-center gap-2 justify-center select-none">
              ✔️ მონიშნე სწორი პასუხი <MousePointer className="w-5 h-5 inline-block text-slate-700 fill-white" strokeWidth={2.5} />
            </span>
            <div className="flex gap-3 md:gap-4 justify-center items-center w-full">
              {options.map((option, idx) => {
                const isWrong = wrongAnswers.includes(option);
                const isCorrect = option === equation.result;
   
                return (
                  <motion.button
                    key={idx}
                    whileHover={{ scale: isSolved ? 1 : 1.08 }}
                    whileTap={{ scale: isSolved ? 1 : 0.92 }}
                    onClick={() => {
                      if (selectedField === 'result') {
                        handleAnswerSelect(option);
                      } else {
                        updateEquationField(selectedField, option);
                      }
                    }}
                    disabled={isSolved || isWrong}
                    className={`w-14 h-14 md:w-16 md:h-16 rounded-2xl font-black text-xl md:text-2xl flex items-center justify-center border-2 transition-all cursor-pointer relative overflow-hidden ${
                      isSolved && isCorrect
                        ? 'bg-emerald-50 text-emerald-600 border-emerald-400 shadow-none'
                        : isWrong
                          ? 'bg-rose-50 text-rose-300 border-rose-200 scale-90 pointer-events-none shadow-none'
                          : `bg-white hover:bg-slate-50 text-slate-700 border-slate-300 ${isDownloading ? 'shadow-none' : 'shadow-sm'} hover:border-slate-400`
                    }`}
                    animate={isWrong ? { x: [-5, 5, -5, 5, 0] } : {}}
                    transition={{ type: "tween", duration: 0.25 }}
                  >
                    <span>{option}</span>
                    {isWrong && (
                      <div className="absolute inset-0 flex items-center justify-center z-20 pointer-events-none p-3">
                        <svg className="w-full h-full text-rose-300 stroke-[3.5] opacity-65" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round">
                          <line x1="4" y1="4" x2="20" y2="20" />
                          <line x1="20" y1="4" x2="4" y2="20" />
                        </svg>
                      </div>
                    )}
                    {isSolved && isCorrect && (
                      <span className="absolute -top-1 -right-1 text-xs bg-white rounded-full p-0.5 shadow-md border border-slate-200 z-10 animate-pulse">🖱️</span>
                    )}
                  </motion.button>
                );
              })}
            </div>
          </div>

          {/* Keypad for manual entry */}
          {!isDownloading && (
            <div className="flex flex-col items-center gap-3 w-full border-t border-slate-100 pt-5">
            <button
              onClick={() => {
                playPopSound();
                setIsKeypadCollapsed(!isKeypadCollapsed);
              }}
              className="text-xs text-slate-500 hover:text-slate-700 font-extrabold uppercase tracking-widest flex items-center gap-1.5 cursor-pointer select-none py-1.5 px-3.5 bg-slate-50 hover:bg-slate-100 rounded-full transition-all border border-slate-200/60 active:scale-95"
              title={isKeypadCollapsed ? 'კლავიატურის გახსნა' : 'კლავიატურის ჩაკეცვა'}
            >
              <span>{isKeypadCollapsed ? '⌨️ ჩაწერე თავად (გახსნა 🔽)' : '⌨️ ჩაწერე თავად (ჩაკეცვა 🔼)'}</span>
            </button>
            
            <AnimatePresence>
              {!isKeypadCollapsed && (
                <motion.div 
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="flex flex-col items-center gap-3 w-full overflow-hidden"
                >
                  <div className="flex gap-2 w-full justify-center max-w-[280px] mt-2">
                    <input
                      type="text"
                      readOnly
                      value={selectedField === 'result' ? inputAnswer : (selectedField === 'num1' ? equation.num1 : equation.num2)}
                      placeholder="პასუხი"
                      className="w-24 h-12 rounded-xl border-2 border-slate-300 text-center font-extrabold text-xl text-slate-800 bg-white focus:outline-none focus:border-amber-400 shadow-sm"
                    />
                    <button
                      onClick={() => {
                        if (selectedField === 'result') {
                          handleInputCheck();
                        } else {
                          playPopSound();
                          setSelectedField('result');
                        }
                      }}
                      disabled={isSolved || (selectedField === 'result' && !inputAnswer)}
                      className={`px-4 h-12 rounded-xl font-black text-sm transition-all border-b-4 flex items-center justify-center cursor-pointer ${
                        selectedField === 'result' && !inputAnswer
                          ? 'bg-slate-200 text-slate-400 border-slate-300 cursor-not-allowed'
                          : 'bg-blue-500 hover:bg-blue-600 text-white border-blue-700 active:translate-y-0.5 shadow-sm'
                      }`}
                    >
                      {selectedField === 'result' ? 'შემოწმება' : 'დასტური'}
                    </button>
                  </div>

                  {!isSolved && (
                    <div className="grid grid-cols-5 gap-1.5 w-full max-w-[280px]">
                      {[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((num) => (
                        <button
                          key={num}
                          onClick={() => handleDigitInput(num)}
                          className="h-9 rounded-lg bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 font-extrabold text-sm flex items-center justify-center active:bg-slate-200 select-none cursor-pointer shadow-sm"
                        >
                          {num}
                        </button>
                      ))}
                      <button
                        onClick={handleBackspace}
                        className="col-span-2 h-9 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 font-extrabold text-xs flex items-center justify-center active:bg-rose-200 select-none cursor-pointer shadow-sm"
                      >
                        ⌫ წაშლა
                      </button>
                      <button
                        onClick={handleClear}
                        className="col-span-3 h-9 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 border border-slate-300 font-extrabold text-xs flex items-center justify-center active:bg-slate-300 select-none cursor-pointer shadow-sm"
                      >
                        გასუფთავება
                      </button>
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          )}
        </div>

      </div>

      {/* EXTERNAL BOTTOM PANEL: "Download" and "Next" Buttons Placed Outside the Card Boundary */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mt-2">
        {/* Left Control: High-Quality JPG Downloader */}
        <button
          onClick={handleDownloadJpg}
          className="bg-white hover:bg-slate-100 text-slate-700 font-black px-6 py-3.5 rounded-2xl flex items-center gap-2.5 border-2 border-slate-200 shadow-sm transition-all cursor-pointer text-sm"
          id="btn-download-operations-jpg-outside"
        >
          <Download className="w-5 h-5 text-sky-500" />
          <span>📥 დიაგრამის ჩამოტვირთვა (JPG)</span>
        </button>

        {/* Right Control: Next Question Button */}
        {isSolved && (
          <button
            onClick={() => generateEquation(range)}
            className="bg-emerald-500 hover:bg-emerald-600 text-white px-8 py-3.5 rounded-2xl flex items-center gap-2 border-4 border-emerald-700 shadow-md animate-bounce font-black text-lg transition-all select-none cursor-pointer"
            id="btn-next-ops-outside"
          >
            <span>შემდეგი</span> <ArrowRight className="w-5 h-5" />
          </button>
        )}
      </div>
    </div>
  );
}
