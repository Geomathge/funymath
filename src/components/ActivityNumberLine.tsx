/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowRight, RotateCcw, Download, Eye, EyeOff, MousePointer } from 'lucide-react';
import { playPopSound, playSuccessSound, playFailSound, playSlideSound } from '../utils/audio';
import { toJpeg } from 'html-to-image';

interface ActivityNumberLineProps {
  onBackToMenu: () => void;
}

interface JumpArc {
  from: number;
  to: number;
  isBig?: boolean;
}

export default function ActivityNumberLine({ onBackToMenu }: ActivityNumberLineProps) {
  // Mode: rabbit (კურდღელი) or frog (ბაყაყი)
  const [activeCharacter, setActiveCharacter] = useState<'rabbit' | 'frog'>('rabbit');
  const [isDownloading, setIsDownloading] = useState<boolean>(false);
  
  // Operation: + or -
  const [operation, setOperation] = useState<'+' | '-'>('+');
  
  // Game states
  const [num1, setNum1] = useState<number>(4);
  const [num2, setNum2] = useState<number>(6);
  const [currentPosition, setCurrentPosition] = useState<number>(0);
  
  // State tracking the jumping sequence
  // 'start' -> position is 0
  // 'first_jump' -> position is num1. Arc from 0 to num1 is drawn.
  // 'second_jump' -> position is correctResult. Arc from num1 to correctResult is drawn.
  const [jumpState, setJumpState] = useState<'start' | 'first_jump' | 'second_jump'>('start');
  
  const [arcs, setArcs] = useState<JumpArc[]>([]);
  const [options, setOptions] = useState<number[]>([]);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [wrongAnswers, setWrongAnswers] = useState<number[]>([]);
  const [isSolved, setIsSolved] = useState<boolean>(false);
  const [frogJumpKey, setFrogJumpKey] = useState<number>(0);
  const [celebrationEmoji, setCelebrationEmoji] = useState<string>('🏆');
  
  // Ten Frame visibility toggle (Collapsible)
  const [isTenFrameVisible, setIsTenFrameVisible] = useState<boolean>(true);

  // Auto-advance after 2 seconds on success
  useEffect(() => {
    if (isSolved) {
      const timer = setTimeout(() => {
        generateProblem(operation);
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [isSolved]);

  const handleDownloadJpg = async () => {
    const element = document.getElementById('numberline-board-card');
    if (!element) return;
    try {
      playSuccessSound();
      setIsDownloading(true);
      await new Promise(resolve => setTimeout(resolve, 100));
      const dataUrl = await toJpeg(element, {
        backgroundColor: '#ffffff',
        quality: 0.95,
      });
      const link = document.createElement('a');
      link.download = `${activeCharacter === 'rabbit' ? 'rabbit' : 'frog'}-axis-${Date.now()}.jpg`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error('Error generating image:', err);
    } finally {
      setIsDownloading(false);
    }
  };

  const generateProblem = (opOverride?: '+' | '-') => {
    playPopSound();
    const activeOp = opOverride || operation;
    let n1 = 0;
    let n2 = 0;
    let ans = 0;

    if (activeOp === '+') {
      // Result <= 20
      ans = Math.floor(Math.random() * 11) + 8;  // 8 to 18
      n2 = Math.floor(Math.random() * 5) + 2;   // 2 to 6
      n1 = ans - n2;
    } else {
      // Subtraction: start from 10 to 20, subtract 2 to 6
      n1 = Math.floor(Math.random() * 11) + 10; // 10 to 20
      n2 = Math.floor(Math.random() * 6) + 2;   // 2 to 7
      ans = n1 - n2;
    }

    setNum1(n1);
    setNum2(n2);
    setCurrentPosition(0);
    setJumpState('start');
    setArcs([]);
    setSelectedAnswer(null);
    setWrongAnswers([]);
    setIsSolved(false);

    // Generate 3 unique choices
    const opts = [ans];
    while (opts.length < 3) {
      const dev = Math.floor(Math.random() * 5) - 2;
      const candidate = ans + dev;
      if (candidate >= 0 && candidate <= 20 && !opts.includes(candidate)) {
        opts.push(candidate);
      } else {
        const fallback = Math.floor(Math.random() * 21);
        if (!opts.includes(fallback)) {
          opts.push(fallback);
        }
      }
    }
    setOptions(opts.sort(() => Math.random() - 0.5));
  };

  // Run on mount
  useEffect(() => {
    generateProblem(operation);
  }, [activeCharacter]);

  const handleOperationChange = (op: '+' | '-') => {
    if (op === operation) return;
    setOperation(op);
    generateProblem(op);
  };

  const handleJumpPress = () => {
    if (isSolved) return;

    if (jumpState === 'start') {
      playSlideSound();
      const nextPos = num1;
      setArcs([{ from: 0, to: nextPos, isBig: true }]);
      setCurrentPosition(nextPos);
      setJumpState('first_jump');
      setFrogJumpKey(prev => prev + 1);
    } else if (jumpState === 'first_jump') {
      playSlideSound();
      const nextPos = operation === '+' ? num1 + num2 : num1 - num2;
      setArcs(prev => [...prev, { from: num1, to: nextPos, isBig: false }]);
      setCurrentPosition(nextPos);
      setJumpState('second_jump');
      setFrogJumpKey(prev => prev + 1);
    }
  };

  const handleAnswerSelect = (ans: number) => {
    if (isSolved) return;
    
    const correctResult = operation === '+' ? num1 + num2 : num1 - num2;
    if (ans === correctResult) {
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

  const handleReset = () => {
    playPopSound();
    setCurrentPosition(0);
    setJumpState('start');
    setArcs([]);
    setSelectedAnswer(null);
    setWrongAnswers([]);
    setIsSolved(false);
  };

  const correctResult = operation === '+' ? num1 + num2 : num1 - num2;
  const isJumpingComplete = jumpState === 'second_jump';

  // Render Ten Frames for the active view - redesigned to look exactly like the five-frame rows in the second screenshot
  const renderTenFrames = () => {
    const getCellState = (cellIndex: number) => {
      if (jumpState === 'start') return { type: 'empty' };

      if (operation === '-') {
        // First jump: fill num1 blue balls
        if (jumpState === 'first_jump') {
          if (cellIndex <= num1) return { type: 'blue' };
          return { type: 'empty' };
        }
        // Second jump: cross out num2 balls from the end
        if (jumpState === 'second_jump') {
          if (cellIndex <= num1 - num2) return { type: 'blue' };
          if (cellIndex > num1 - num2 && cellIndex <= num1) return { type: 'crossed' };
          return { type: 'empty' };
        }
      } else { // operation === '+'
        // First jump: fill num1 blue balls
        if (jumpState === 'first_jump') {
          if (cellIndex <= num1) return { type: 'blue' };
          return { type: 'empty' };
        }
        // Second jump: add num2 red balls
        if (jumpState === 'second_jump') {
          if (cellIndex <= num1) return { type: 'blue' };
          if (cellIndex > num1 && cellIndex <= num1 + num2) return { type: 'red' };
          return { type: 'empty' };
        }
      }
      return { type: 'empty' };
    };

    const renderFrame = (startIdx: number) => {
      return (
        <div className="bg-white border-2 border-slate-200 p-1.5 rounded-[18px] flex gap-1.5 shadow-none">
          {Array.from({ length: 5 }).map((_, slotIdx) => {
            const cellIdx = startIdx + slotIdx;
            const state = getCellState(cellIdx);

            return (
              <div
                key={cellIdx}
                className="w-8 h-8 xs:w-9 xs:h-9 sm:w-11 sm:h-11 bg-white border border-slate-200/95 rounded-[12px] flex items-center justify-center relative overflow-hidden shadow-none"
              >
                {/* Empty cell indicator (gray dot) */}
                {state.type === 'empty' && (
                  <div className="absolute w-2.5 h-2.5 rounded-full bg-slate-200/90" />
                )}
                
                {/* Blue ball */}
                {state.type === 'blue' && (
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    className="w-[82%] h-[82%] rounded-full bg-blue-500 border-2 border-blue-600 relative z-10 shadow-sm"
                  />
                )}

                {/* Red ball ("სადა წითელი") */}
                {state.type === 'red' && (
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    className="w-[82%] h-[82%] rounded-full bg-red-400 border-2 border-red-500 relative z-10 shadow-sm"
                  />
                )}

                {/* Crossed ball for subtraction */}
                {state.type === 'crossed' && (
                  <div className="w-full h-full relative z-10 flex items-center justify-center">
                    <div className="w-[82%] h-[82%] rounded-full bg-blue-500 border-2 border-blue-600 opacity-30 absolute" />
                    <svg className="w-full h-full text-rose-500 stroke-[3.5] z-20 pointer-events-none p-2 sm:p-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round">
                      <line x1="4" y1="4" x2="20" y2="20" />
                      <line x1="20" y1="4" x2="4" y2="20" />
                    </svg>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      );
    };

    return (
      <div className="flex flex-col gap-4 items-center justify-center w-full" id="frog-ten-frames">
        {/* First Ten (1-10) */}
        <div className="flex flex-col sm:flex-row gap-4 items-center justify-center w-full">
          <div className="flex flex-col items-center">
            <span className="text-[10px] font-black text-slate-400 mb-1.5 uppercase tracking-wider">ჩარჩო 1-5</span>
            {renderFrame(1)}
          </div>
          <div className="flex flex-col items-center">
            <span className="text-[10px] font-black text-slate-400 mb-1.5 uppercase tracking-wider">ჩარჩო 6-10</span>
            {renderFrame(6)}
          </div>
        </div>
        {/* Second Ten (11-20) */}
        <div className="flex flex-col sm:flex-row gap-4 items-center justify-center w-full">
          <div className="flex flex-col items-center">
            <span className="text-[10px] font-black text-slate-400 mb-1.5 uppercase tracking-wider">ჩარჩო 11-15</span>
            {renderFrame(11)}
          </div>
          <div className="flex flex-col items-center">
            <span className="text-[10px] font-black text-slate-400 mb-1.5 uppercase tracking-wider">ჩარჩო 16-20</span>
            {renderFrame(16)}
          </div>
        </div>
      </div>
    );
  };

  // Render Lily Pads for the Frog mode (Single row of 21 side-by-side)
  const renderLilyPads = () => {
    return (
      <div className="relative w-full h-11 px-1 mb-2">
        {/* Render 21 lily pads, each at its exact percentage */}
        {Array.from({ length: 21 }).map((_, i) => {
          const isCurrent = currentPosition === i;
          const isStart = i === num1;
          return (
            <div
              key={i}
              className="absolute -translate-x-1/2 flex flex-col items-center justify-center pointer-events-none"
              style={{ left: `${(i / 20) * 100}%`, width: '40px' }}
            >
              <div 
                className={`w-7 h-7 sm:w-9 sm:h-9 flex items-center justify-center transition-all border-2 ${
                  isCurrent
                    ? 'bg-emerald-300 border-emerald-600 shadow-md scale-105 font-black'
                    : isStart && jumpState === 'start'
                      ? 'bg-amber-100 border-amber-400 animate-pulse'
                      : 'bg-emerald-50/90 border-emerald-300 hover:bg-emerald-100/50'
                }`}
                style={{ borderRadius: '60% 40% 60% 40% / 40% 60% 40% 60%' }} // beautiful organic leaf shape
              >
                <span className={`text-[10px] sm:text-xs font-black ${isCurrent ? 'text-emerald-900' : 'text-emerald-700/85'}`}>
                  {i}
                </span>
              </div>
              
              {/* Flower marker on target pads */}
              {isStart && jumpState === 'start' && !isCurrent && (
                <span className="text-xs absolute -top-4 z-10 animate-bounce">
                  🌸
                </span>
              )}
            </div>
          );
        })}

        {/* Frog overlay moving along the leaves */}
        <div className="absolute left-0 right-0 top-0 bottom-0 pointer-events-none">
          <motion.div
            key="frog-mover"
            animate={{
              left: `${(currentPosition / 20) * 100}%`,
              y: [0, -25, 0],
            }}
            transition={{
              left: { type: "spring", stiffness: 100, damping: 15 },
              y: { type: "easeOut", duration: 0.35 }
            }}
            className="absolute -translate-x-1/2 text-2xl sm:text-3xl z-20"
            style={{ top: '-18px' }} // Positioned exactly on top of the leaves
          >
            <span>🐸</span>
          </motion.div>
        </div>
      </div>
    );
  };

  return (
    <div className="w-full max-w-4xl mx-auto px-4 py-6 flex flex-col gap-6 select-none" id="activity3-container">
      {/* Top Navigation */}
      <div className="flex flex-col sm:flex-row items-center justify-center gap-4 bg-white px-6 py-4 rounded-3xl shadow-sm border-2 border-slate-200">

        {/* Mode Selector (Rabbit vs Frog) */}
        <div className="flex gap-2">
          <button
            onClick={() => { playPopSound(); setActiveCharacter('rabbit'); }}
            className={`px-5 py-2.5 rounded-2xl font-black text-sm flex items-center gap-1.5 border-2 transition-all cursor-pointer ${
              activeCharacter === 'rabbit'
                ? 'bg-sky-500 text-white border-sky-600 shadow-sm'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            }`}
          >
            🐰 კურდღელი
          </button>
          <button
            onClick={() => { playPopSound(); setActiveCharacter('frog'); }}
            className={`px-5 py-2.5 rounded-2xl font-black text-sm flex items-center gap-1.5 border-2 transition-all cursor-pointer ${
              activeCharacter === 'frog'
                ? 'bg-emerald-500 text-white border-emerald-600 shadow-sm'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            }`}
          >
            🐸 ბაყაყი
          </button>
        </div>
      </div>

      {/* Main Activity Board Card */}
      <div 
        id="numberline-board-card"
        className={`bg-white rounded-[32px] p-6 md:p-8 border-4 border-slate-200 relative min-h-[580px] flex flex-col justify-between overflow-hidden ${
          isDownloading ? 'shadow-none' : 'shadow-lg'
        }`}
      >
        
        {/* Celebration Overlay */}
        <AnimatePresence>
          {isSolved && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 pointer-events-none z-30 bg-white/80 flex items-center justify-center"
            >
              <div className="text-center">
                <span className="text-8xl md:text-9xl animate-bounce block">{celebrationEmoji}</span>
                <span className="text-3xl font-black text-emerald-600 mt-2 block animate-pulse">ძალიან კარგია!</span>
              </div>
              {Array.from({ length: 12 }).map((_, i) => (
                <motion.div
                  key={i}
                  initial={{
                    x: Math.random() * 400 - 200,
                    y: -50,
                    scale: Math.random() * 0.4 + 0.6,
                    rotate: 0,
                  }}
                  animate={{
                    y: 600,
                    rotate: Math.random() * 360,
                  }}
                  transition={{
                    duration: Math.random() * 2 + 1,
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

        {/* Top: Mode Name & Operation Controls */}
        <div className="flex flex-col items-center gap-3">
          <span className="text-xs font-black text-slate-400 uppercase tracking-widest">
            {activeCharacter === 'rabbit' ? '🐰 კურდღლის რეჟიმი' : '🐸 ბაყაყის რეჟიმი'}
          </span>

          {/* Operation selector (+ / -) as requested below the character mode */}
          <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200/60 w-fit">
            <button
              onClick={() => handleOperationChange('+')}
              className={`px-4 py-1.5 rounded-lg font-black text-xs transition-all flex items-center gap-1 ${
                operation === '+'
                  ? 'bg-white text-emerald-600 shadow-sm'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              ➕ მიმატება
            </button>
            <button
              onClick={() => handleOperationChange('-')}
              className={`px-4 py-1.5 rounded-lg font-black text-xs transition-all flex items-center gap-1 ${
                operation === '-'
                  ? 'bg-white text-rose-500 shadow-sm'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              ➖ გამოკლება
            </button>
          </div>
        </div>

        {/* Center: Equation Block */}
        <div className="flex flex-col items-center justify-center my-4">
          <div className="flex items-center gap-3 justify-center">
            
            {/* Box for Num1 */}
            <div className="w-16 h-16 md:w-18 md:h-18 rounded-2xl bg-sky-50 border-4 border-sky-400 flex items-center justify-center text-3xl font-black text-sky-600 shadow-sm">
              {num1}
            </div>

            {/* Operator Symbol */}
            <div className="text-2xl font-black text-slate-400">
              {operation === '+' ? '➕' : '➖'}
            </div>

            {/* Box for Num2 */}
            <div className="w-16 h-16 md:w-18 md:h-18 rounded-2xl bg-emerald-50 border-4 border-emerald-400 flex items-center justify-center text-3xl font-black text-emerald-600 shadow-sm">
              {num2}
            </div>

            {/* Equals Sign */}
            <div className="text-2xl font-black text-slate-400">
              🟰
            </div>

            {/* Question Mark or Correct Answer */}
            {isSolved ? (
              <motion.div 
                initial={{ scale: 0 }}
                animate={{ scale: 1.1 }}
                className="w-16 h-16 md:w-18 md:h-18 rounded-2xl bg-amber-50 border-4 border-amber-400 flex items-center justify-center text-3xl font-black text-amber-600 shadow-md"
              >
                {correctResult}
              </motion.div>
            ) : (
              <div className="w-16 h-16 md:w-18 md:h-18 rounded-2xl bg-slate-50 border-4 border-slate-300 flex items-center justify-center text-3xl font-black text-slate-400 shadow-sm animate-pulse">
                ❓
              </div>
            )}

          </div>
        </div>

        {/* Unified Jumping Board (Leaves row and Number line axis) */}
        <div className="my-4 bg-slate-50/60 border-2 border-slate-200/80 rounded-3xl p-4 sm:p-6 shadow-inner flex flex-col justify-end relative">
          
          <span className="absolute top-3 left-4 text-[10px] font-black text-slate-400 uppercase tracking-wider">
            📍 {activeCharacter === 'rabbit' ? 'რიცხვითი ღერძი' : 'ფოთლები და რიცხვითი ღერძი'}
          </span>

          {/* If frog, render the lily pads first */}
          {activeCharacter === 'frog' && (
            <div className="mt-6 mb-2">
              {renderLilyPads()}
            </div>
          )}

          {/* The Number Line SVG area */}
          <div className="relative h-[115px] mt-2">
            <svg className="w-full h-full overflow-visible absolute top-0 left-0">
              <defs>
                <marker
                  id="arrow-rabbit"
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto"
                >
                  <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="#f97316" />
                </marker>
                <marker
                  id="arrow-frog"
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto"
                >
                  <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="#0d9488" />
                </marker>
              </defs>

              {/* Horizontal axis line (Black, thick, matching second image) */}
              <line
                x1="0%"
                y1={activeCharacter === 'rabbit' ? "40" : "20"}
                x2="100%"
                y2={activeCharacter === 'rabbit' ? "40" : "20"}
                stroke="#1e293b"
                strokeWidth="3.5"
                strokeLinecap="round"
              />

              {/* Ticks & Labels */}
              {Array.from({ length: 21 }).map((_, i) => {
                const xPct = `${(i / 20) * 100}%`;
                const isCurrent = i === currentPosition;
                const isStart = i === num1;
                const yLine = activeCharacter === 'rabbit' ? 40 : 20;

                return (
                  <g key={i}>
                    {/* Tick mark (crossing the line) */}
                    <line
                      x1={xPct}
                      y1={yLine - 10}
                      x2={xPct}
                      y2={yLine + 10}
                      stroke={isCurrent ? (activeCharacter === 'rabbit' ? "#f97316" : "#0d9488") : "#1e293b"}
                      strokeWidth={isCurrent ? "4.5" : "2.5"}
                    />
                    
                    {/* Number label below the tick */}
                    <text
                      x={xPct}
                      y={yLine + 28}
                      textAnchor="middle"
                      className={`font-black select-none ${
                        isCurrent
                          ? activeCharacter === 'rabbit' ? "fill-orange-600 text-[14px] font-black" : "fill-teal-700 text-[14px] font-black"
                          : isStart && jumpState === 'start'
                            ? "fill-pink-500 text-[13px] font-black"
                            : "fill-slate-600 text-[11px] font-extrabold"
                      }`}
                    >
                      {i}
                    </text>

                    {/* Flag on starting point (only for rabbit, since frog has flower on leaves) */}
                    {activeCharacter === 'rabbit' && isStart && jumpState === 'start' && (
                      <text
                        x={xPct}
                        y={yLine - 22}
                        textAnchor="middle"
                        className="text-sm animate-bounce"
                      >
                        🚩
                      </text>
                    )}
                  </g>
                );
              })}

              {/* Downward curves representing jumps */}
              {arcs.map((arc, idx) => {
                const x1 = (arc.from / 20) * 100;
                const x2 = (arc.to / 20) * 100;
                const xc = (x1 + x2) / 2;
                const yLine = activeCharacter === 'rabbit' ? 40 : 20;
                
                // Curve height based on distance
                const distance = Math.abs(arc.to - arc.from);
                const curveHeight = 15 + distance * 2.2;
                const controlY = yLine + curveHeight; // Curves downwards (below the line!)
                const pathD = `M ${x1}% ${yLine} Q ${xc}% ${controlY} ${x2}% ${yLine}`;

                const arcColor = activeCharacter === 'rabbit' ? '#f97316' : '#0d9488';
                const markerUrl = activeCharacter === 'rabbit' ? 'url(#arrow-rabbit)' : 'url(#arrow-frog)';

                return (
                  <g key={idx}>
                    {/* The downward arc path */}
                    <motion.path
                      initial={{ pathLength: 0 }}
                      animate={{ pathLength: 1 }}
                      transition={{ duration: 0.5, ease: "easeOut" }}
                      d={pathD}
                      fill="none"
                      stroke={arcColor}
                      strokeWidth="3.5"
                      strokeLinecap="round"
                      markerEnd={markerUrl}
                    />

                    {/* Small start circle at the beginning of the jump */}
                    <circle
                      cx={`${x1}%`}
                      cy={yLine}
                      r="4.5"
                      fill={arcColor}
                    />
                  </g>
                );
              })}
            </svg>

            {/* Character icon moving along the line (only for rabbit, since frog is on lily pads!) */}
            {activeCharacter === 'rabbit' && (
              <div className="absolute left-0 right-0 top-0 bottom-0 pointer-events-none">
                <motion.div
                  key="rabbit-mover"
                  animate={{
                    left: `${(currentPosition / 20) * 100}%`,
                    y: [0, -32, 0],
                  }}
                  transition={{
                    left: { type: "spring", stiffness: 100, damping: 15 },
                    y: { type: "easeOut", duration: 0.35 }
                  }}
                  className="absolute -translate-x-1/2 text-4xl filter drop-shadow-sm z-10"
                  style={{ top: '3px' }} // sitting right on top of the line (yLine is 40)
                >
                  <span>🐰</span>
                </motion.div>
              </div>
            )}
          </div>
        </div>

        {/* Jump Control Actions */}
        <div className="flex flex-col items-center gap-4 mt-2">
          <div className="flex gap-4 items-center">
            
            {/* Jump Button */}
            <button
              onClick={handleJumpPress}
              disabled={isJumpingComplete || isSolved}
              className={`px-6 py-3 rounded-2xl font-black text-base flex items-center gap-2 border-b-4 transition-all cursor-pointer ${
                isJumpingComplete
                  ? 'bg-slate-200 text-slate-400 border-slate-300 cursor-not-allowed scale-95 border-b-0'
                  : 'bg-gradient-to-r from-emerald-500 to-teal-600 text-white border-emerald-700 shadow-md active:translate-y-0.5 active:border-b-2 hover:opacity-95'
              }`}
            >
              {jumpState === 'start' ? (
                <>
                  <span>🚀 ნახტომი ({num1}-ზე)</span>
                </>
              ) : (
                <>
                  <span>👟 ხტომა ({num2} ერთეულით {operation === '+' ? 'წინ ➡️' : 'უკან ⬅️'})</span>
                </>
              )}
            </button>

            {/* Reset current steps */}
            <button
              onClick={handleReset}
              className="bg-white hover:bg-slate-50 text-slate-600 p-3 rounded-2xl border-2 border-slate-200 shadow-sm active:translate-y-0.5 transition-all cursor-pointer"
              title="თავიდან დაწყება"
            >
              <RotateCcw className="w-5 h-5" />
            </button>
          </div>

          {/* Multiple Choices (shown ONLY when jumping is complete) */}
          <div className="h-20 flex flex-col items-center justify-center">
            <AnimatePresence>
              {isJumpingComplete && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="flex flex-col items-center gap-2"
                >
                  <span className="text-xs font-black text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                    ✔️ მონიშნე სწორი პასუხი <MousePointer className="w-5 h-5 inline-block text-slate-700 fill-white" strokeWidth={2.5} />
                  </span>
                  
                  <div className="flex gap-3">
                    {options.map((option, idx) => {
                      const isWrong = wrongAnswers.includes(option);
                      const isCorrect = option === correctResult;

                      return (
                        <motion.button
                          key={idx}
                          whileHover={{ scale: isSolved ? 1 : 1.08 }}
                          whileTap={{ scale: isSolved ? 1 : 0.92 }}
                          onClick={() => handleAnswerSelect(option)}
                          disabled={isSolved || isWrong}
                          className={`w-12 h-12 rounded-xl font-black text-base flex items-center justify-center border-2 transition-all cursor-pointer relative ${
                            isDownloading ? 'shadow-none' : 'shadow-sm'
                          } ${
                            isSolved && isCorrect
                              ? 'bg-emerald-50 text-emerald-600 border-emerald-400'
                              : isWrong
                                ? 'bg-rose-50 text-rose-400 border-rose-200 opacity-40 scale-90'
                                : 'bg-sky-50 hover:bg-sky-100 text-sky-600 border-sky-300'
                          }`}
                        >
                          <span>{option}</span>

                          {/* Soft crossed-out indicator */}
                          {isWrong && (
                            <div className="absolute inset-0 flex items-center justify-center pointer-events-none p-2">
                              <svg className="w-full h-full text-rose-400 stroke-[3.5]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round">
                                <line x1="4" y1="4" x2="20" y2="20" />
                                <line x1="20" y1="4" x2="4" y2="20" />
                              </svg>
                            </div>
                          )}

                          {/* Mouse indicator for solved correct answer */}
                          {isSolved && isCorrect && (
                            <span className="absolute -top-1 -right-1 text-xs bg-white rounded-full p-0.5 shadow-md border border-slate-200 z-10 animate-pulse">🖱️</span>
                          )}
                        </motion.button>
                      );
                    })}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

        </div>

        {/* Tens Frame Block (ONLY for Frog, placed BELOW the jump controls as requested) */}
        {activeCharacter === 'frog' && (
          <div className="my-2 p-2.5 bg-slate-50 border border-slate-200/80 rounded-[20px] max-w-md mx-auto w-full">
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1 block text-center">
              🔵 ათეულის მოდელი
            </span>
            {renderTenFrames()}
          </div>
        )}

      </div>

      {/* EXTERNAL BOTTOM PANEL: Download and Next buttons outside the Card */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mt-2">
        {/* JPG Downloader */}
        <button
          onClick={handleDownloadJpg}
          className="bg-white hover:bg-slate-50 text-slate-700 font-black px-5 py-3.5 rounded-2xl flex items-center gap-2 border-2 border-slate-200 shadow-sm transition-all cursor-pointer text-sm"
          id="btn-download-numberline-jpg-outside"
        >
          <Download className="w-4 h-4 text-emerald-500" />
          <span>📥 ჩამოტვირთვა (JPG)</span>
        </button>

        {/* Next Question */}
        {isSolved && (
          <button
            onClick={() => generateProblem(operation)}
            className="bg-emerald-500 hover:bg-emerald-600 text-white px-7 py-3.5 rounded-2xl flex items-center gap-1.5 border-4 border-emerald-700 shadow-sm animate-bounce font-black text-base transition-all cursor-pointer"
            id="btn-next-line-outside"
          >
            <span>შემდეგი</span> <ArrowRight className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
}
