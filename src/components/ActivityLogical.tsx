/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowRight, Download, MousePointer } from 'lucide-react';
import { SequenceItem } from '../types';
import { playPopSound, playSuccessSound, playFailSound } from '../utils/audio';
import { toJpeg } from 'html-to-image';

interface ActivityLogicalProps {
  onBackToMenu: () => void;
}

// Types for new logical patterns
export interface GeometricShapeSpec {
  shape: 'circle' | 'square' | 'triangle' | 'rectangle' | 'rectangle_rotated' | 'parallelogram' | 'hexagon' | 'pentagon' | 'line_segment';
  color: 'red' | 'blue' | 'green' | 'yellow' | 'purple' | 'orange';
}

export interface DynamicPatternItem {
  id: string;
  type: 'emoji' | 'geometric';
  sequence: (string | GeometricShapeSpec | null)[];
  options: (string | GeometricShapeSpec)[];
  correctIndex: number;
  missingIndex: number;
}

export interface MatrixCellSpec {
  type: 'emoji' | 'shape';
  emoji?: string;
  shape?: GeometricShapeSpec;
  count: number;
  size?: 'small' | 'medium' | 'large';
  rotationAngle?: number;
  alignment?: 'left' | 'center' | 'right' | 'top' | 'bottom' | 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';
}

export interface MatrixQuestion {
  id: string;
  type: 'count' | 'sudoku' | 'property' | 'rotation' | 'size_growth' | 'position_shift';
  grid: (MatrixCellSpec | null)[][]; // 3x3 grid
  correctAnswer: MatrixCellSpec;
  options: MatrixCellSpec[];
  correctIndex: number;
  direction?: 'horizontal' | 'vertical';
}

// Pools for dynamic sequence generation
const EMOJI_POOL = ['🍎', '🍏', '🍓', '🍋', '🍇', '🍉', '🍌', '🍒', '🐼', '🦊', '🦁', '🐯', '🐸', '🐨', '🦄', '🐰', '🎈', '🎁', '🚗', '🚀', '✈️', '🛸', '🍭', '🍪', '🍩'];
const SHAPE_NAMES: ('circle' | 'square' | 'triangle' | 'rectangle' | 'rectangle_rotated' | 'parallelogram' | 'hexagon' | 'pentagon' | 'line_segment')[] = [
  'circle', 'square', 'triangle', 'rectangle', 'rectangle_rotated', 'parallelogram', 'hexagon', 'pentagon', 'line_segment'
];
const COLOR_NAMES: ('red' | 'blue' | 'green' | 'yellow' | 'purple' | 'orange')[] = ['red', 'blue', 'green', 'yellow', 'purple', 'orange'];

// Render SVG shape
const renderShapeSvgPath = (shape: string, color: string) => {
  const colors = {
    red: { fill: '#ef4444', stroke: '#7f1d1d' },
    blue: { fill: '#3b82f6', stroke: '#1e3a8a' },
    green: { fill: '#10b981', stroke: '#064e3b' },
    yellow: { fill: '#fbbf24', stroke: '#78350f' },
    purple: { fill: '#8b5cf6', stroke: '#4c1d95' },
    orange: { fill: '#f97316', stroke: '#7c2d12' }
  };
  const c = colors[color as keyof typeof colors] || colors.blue;

  switch (shape) {
    case 'circle':
      return <circle cx="12" cy="12" r="9" fill={c.fill} stroke={c.stroke} strokeWidth="0.6" />;
    case 'square':
      return <rect x="3.5" y="3.5" width="17" height="17" fill={c.fill} stroke={c.stroke} strokeWidth="0.6" />;
    case 'triangle':
      return <polygon points="12,2.5 2,21.5 22,21.5" fill={c.fill} stroke={c.stroke} strokeWidth="0.6" />;
    case 'rectangle':
      return <rect x="2" y="6" width="20" height="12" fill={c.fill} stroke={c.stroke} strokeWidth="0.6" />;
    case 'rectangle_rotated':
      return <rect x="5" y="8" width="14" height="8" transform="rotate(30 12 12)" fill={c.fill} stroke={c.stroke} strokeWidth="0.6" />;
    case 'parallelogram':
      return <polygon points="6,6 20,6 18,18 4,18" fill={c.fill} stroke={c.stroke} strokeWidth="0.6" />;
    case 'hexagon':
      return <polygon points="12,3 20,7.5 20,16.5 12,21 4,16.5 4,7.5" fill={c.fill} stroke={c.stroke} strokeWidth="0.6" />;
    case 'pentagon':
      return <polygon points="12,2.5 21,9 17.5,19.5 6.5,19.5 3,9" fill={c.fill} stroke={c.stroke} strokeWidth="0.6" />;
    case 'line_segment':
      return (
        <g>
          <line x1="4" y1="12" x2="20" y2="12" stroke={c.stroke} strokeWidth="0.75" />
          <circle cx="4" cy="12" r="1.2" fill={c.stroke} />
          <circle cx="20" cy="12" r="1.2" fill={c.stroke} />
        </g>
      );
    default:
      return <circle cx="12" cy="12" r="9" fill={c.fill} stroke={c.stroke} strokeWidth="0.6" />;
  }
};

const RenderShapeOrEmoji = ({ item, className = "w-10 h-10" }: { item: string | GeometricShapeSpec | null, className?: string }) => {
  if (!item) return null;
  if (typeof item === 'string') {
    return <span className="text-3xl md:text-5.5xl leading-none select-none">{item}</span>;
  }
  
  return (
    <svg className={`${className} overflow-visible`} viewBox="0 0 24 24" fill="none">
      {renderShapeSvgPath(item.shape, item.color)}
    </svg>
  );
};

const RenderMatrixCell = ({ cell, isQuestion, isSolved, correctAnswer }: { cell: MatrixCellSpec | null, isQuestion?: boolean, isSolved?: boolean, correctAnswer?: MatrixCellSpec }) => {
  const activeCell = isQuestion ? (isSolved ? correctAnswer : null) : cell;

  if (isQuestion && !isSolved) {
    return (
      <div className="flex items-center justify-center h-full w-full">
        <span className="text-amber-500 font-black text-3xl animate-pulse">❓</span>
      </div>
    );
  }

  if (!activeCell) return null;

  const count = activeCell.count;
  
  // Base sizing according to count
  let sizeClass = "w-10 h-10";
  let shapeSize = "w-9 h-9";
  let textSize = "text-3xl md:text-4xl";
  
  if (count >= 3) {
    sizeClass = "w-6.5 h-6.5";
    shapeSize = "w-5.5 h-5.5";
    textSize = "text-xl md:text-2xl";
  } else if (count === 2) {
    sizeClass = "w-8 h-8";
    shapeSize = "w-7 h-7";
    textSize = "text-2xl md:text-3xl";
  }

  // Size modifier (small/medium/large)
  let scaleClass = "";
  if (activeCell.size === 'small') scaleClass = "scale-[0.65] origin-center";
  else if (activeCell.size === 'medium') scaleClass = "scale-[1.0] origin-center";
  else if (activeCell.size === 'large') scaleClass = "scale-[1.35] origin-center";

  // Alignment classes mapping
  const alignMap = {
    'top-left': 'items-start justify-start p-1',
    'top-right': 'items-start justify-end p-1',
    'bottom-left': 'items-end justify-start p-1',
    'bottom-right': 'items-end justify-end p-1',
    'center': 'items-center justify-center p-1.5',
    'top': 'items-start justify-center p-1',
    'bottom': 'items-end justify-center p-1',
    'left': 'items-center justify-start p-1',
    'right': 'items-center justify-end p-1',
  };
  const alignmentClass = alignMap[activeCell.alignment || 'center'] || 'items-center justify-center p-1.5';

  const rotationStyle = activeCell.rotationAngle !== undefined ? { transform: `rotate(${activeCell.rotationAngle}deg)` } : {};

  return (
    <div 
      className={`flex flex-wrap gap-1 h-full w-full absolute inset-0 ${alignmentClass}`}
      style={rotationStyle}
    >
      <div className={`flex flex-wrap gap-1 items-center justify-center ${scaleClass}`}>
        {Array.from({ length: count }).map((_, i) => (
          <div key={i} className={`${sizeClass} flex items-center justify-center shrink-0`}>
            {activeCell.type === 'emoji' ? (
              <span className={`${textSize} select-none leading-none`}>{activeCell.emoji}</span>
            ) : (
              <RenderShapeOrEmoji item={activeCell.shape || null} className={`${shapeSize}`} />
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

// Generate dynamic patterns (emojis or geometric shapes) with a random missing index (start/middle/end)
function generateDynamicPattern(type: 'emoji' | 'geometric'): DynamicPatternItem {
  const structures = ['ABABAB', 'AABAAB', 'ABBABB', 'ABCABC'];
  const structure = structures[Math.floor(Math.random() * structures.length)];

  let elements: (string | GeometricShapeSpec)[] = [];
  if (type === 'emoji') {
    const shuffledEmojis = [...EMOJI_POOL].sort(() => Math.random() - 0.5);
    elements = [shuffledEmojis[0], shuffledEmojis[1], shuffledEmojis[2]];
  } else {
    const shapes = [...SHAPE_NAMES].sort(() => Math.random() - 0.5);
    const colors = [...COLOR_NAMES].sort(() => Math.random() - 0.5);
    elements = [
      { shape: shapes[0], color: colors[0] },
      { shape: shapes[1], color: colors[1] },
      { shape: shapes[2] || shapes[0], color: colors[2] || colors[0] }
    ];
  }

  const seq: (string | GeometricShapeSpec)[] = [];
  for (let i = 0; i < 6; i++) {
    if (structure === 'ABABAB') {
      seq.push(elements[i % 2]);
    } else if (structure === 'AABAAB') {
      seq.push(i % 3 === 2 ? elements[1] : elements[0]);
    } else if (structure === 'ABBABB') {
      seq.push(i % 3 === 0 ? elements[0] : elements[1]);
    } else {
      seq.push(elements[i % 3]);
    }
  }

  // Pick a missing index (0 to 5) - first (საწყისი), middle (შუა), last (ბოლო)
  const missingIndex = Math.floor(Math.random() * 6);
  const correctAnswer = seq[missingIndex];

  const sequenceWithNull = seq.map((item, idx) => idx === missingIndex ? null : item);

  const optionsSet = new Set<string>();
  const isEmoji = type === 'emoji';
  
  const getStrKey = (item: string | GeometricShapeSpec) => {
    if (typeof item === 'string') return item;
    return `${item.shape}_${item.color}`;
  };

  const parseStrKey = (key: string): string | GeometricShapeSpec => {
    if (!key.includes('_')) return key;
    const [shape, color] = key.split('_');
    return { shape: shape as any, color: color as any };
  };

  optionsSet.add(getStrKey(correctAnswer));

  elements.forEach(el => {
    optionsSet.add(getStrKey(el));
  });

  while (optionsSet.size < 3) {
    if (isEmoji) {
      const randEmoji = EMOJI_POOL[Math.floor(Math.random() * EMOJI_POOL.length)];
      optionsSet.add(randEmoji);
    } else {
      const randShape = SHAPE_NAMES[Math.floor(Math.random() * SHAPE_NAMES.length)];
      const randColor = COLOR_NAMES[Math.floor(Math.random() * COLOR_NAMES.length)];
      optionsSet.add(`${randShape}_${randColor}`);
    }
  }

  const optionsKeys = Array.from(optionsSet).slice(0, 3);
  optionsKeys.sort(() => Math.random() - 0.5);

  const options = optionsKeys.map(key => parseStrKey(key));
  const correctIndex = options.findIndex(opt => getStrKey(opt) === getStrKey(correctAnswer));

  return {
    id: `dynamic-pat-${Date.now()}-${Math.random()}`,
    type,
    sequence: sequenceWithNull,
    options,
    correctIndex,
    missingIndex
  };
}

// Generate IQ Matrix logic questions (Sudoku, count, size growth, rotation, position shifting)
function generateDynamicMatrix(): MatrixQuestion {
  const rules: ('count' | 'sudoku' | 'property' | 'rotation' | 'size_growth' | 'position_shift')[] = [
    'count', 'sudoku', 'property', 'rotation', 'size_growth', 'position_shift'
  ];
  const rule = rules[Math.floor(Math.random() * rules.length)];

  // Direction determines if the pattern runs row-by-row (horizontal) or column-by-column (vertical)
  const direction: 'horizontal' | 'vertical' = Math.random() < 0.5 ? 'horizontal' : 'vertical';

  const grid: (MatrixCellSpec | null)[][] = [
    [null, null, null],
    [null, null, null],
    [null, null, null]
  ];

  let correctAnswer: MatrixCellSpec;
  let options: MatrixCellSpec[] = [];

  const shapes = [...SHAPE_NAMES].sort(() => Math.random() - 0.5);
  const colors = [...COLOR_NAMES].sort(() => Math.random() - 0.5);
  const emojis = [...EMOJI_POOL].sort(() => Math.random() - 0.5);

  const targetRow = Math.floor(Math.random() * 3);
  const targetCol = Math.floor(Math.random() * 3);

  if (rule === 'count') {
    const useShape = Math.random() < 0.5;
    const baseItems: (string | GeometricShapeSpec)[] = useShape
      ? [
          { shape: shapes[0], color: colors[0] },
          { shape: shapes[1], color: colors[1] },
          { shape: shapes[2], color: colors[2] }
        ]
      : [emojis[0], emojis[1], emojis[2]];

    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        const item = direction === 'horizontal' ? baseItems[r] : baseItems[c];
        const count = direction === 'horizontal' ? c + 1 : r + 1;
        const isEmoji = typeof item === 'string';
        grid[r][c] = {
          type: isEmoji ? 'emoji' : 'shape',
          emoji: isEmoji ? (item as string) : undefined,
          shape: isEmoji ? undefined : (item as GeometricShapeSpec),
          count
        };
      }
    }

    correctAnswer = grid[targetRow][targetCol]!;

    const correctCount = correctAnswer.count;
    const correctBaseIdx = direction === 'horizontal' ? targetRow : targetCol;
    const otherBaseIdx = (correctBaseIdx + 1) % 3;
    const otherItem = baseItems[otherBaseIdx];
    const otherIsEmoji = typeof otherItem === 'string';

    options = [
      correctAnswer,
      { ...correctAnswer, count: correctCount === 3 ? 1 : correctCount + 1 },
      { ...correctAnswer, count: correctCount === 1 ? 3 : correctCount - 1 },
      {
        type: otherIsEmoji ? 'emoji' : 'shape',
        emoji: otherIsEmoji ? (otherItem as string) : undefined,
        shape: otherIsEmoji ? undefined : (otherItem as GeometricShapeSpec),
        count: correctCount
      }
    ];

  } else if (rule === 'size_growth') {
    const useShape = Math.random() < 0.5;
    const baseItems: (string | GeometricShapeSpec)[] = useShape
      ? [
          { shape: shapes[0], color: colors[0] },
          { shape: shapes[1], color: colors[1] },
          { shape: shapes[2], color: colors[2] }
        ]
      : [emojis[0], emojis[1], emojis[2]];

    const sizes: ('small' | 'medium' | 'large')[] = ['small', 'medium', 'large'];

    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        const item = direction === 'horizontal' ? baseItems[r] : baseItems[c];
        const size = direction === 'horizontal' ? sizes[c] : sizes[r];
        const isEmoji = typeof item === 'string';
        grid[r][c] = {
          type: isEmoji ? 'emoji' : 'shape',
          emoji: isEmoji ? (item as string) : undefined,
          shape: isEmoji ? undefined : (item as GeometricShapeSpec),
          count: 1,
          size
        };
      }
    }

    correctAnswer = grid[targetRow][targetCol]!;

    const correctSize = correctAnswer.size || 'medium';
    const correctBaseIdx = direction === 'horizontal' ? targetRow : targetCol;
    const otherBaseIdx = (correctBaseIdx + 1) % 3;
    const otherItem = baseItems[otherBaseIdx];
    const otherIsEmoji = typeof otherItem === 'string';

    options = [
      correctAnswer,
      { ...correctAnswer, size: correctSize === 'large' ? 'medium' : 'large' },
      { ...correctAnswer, size: correctSize === 'small' ? 'medium' : 'small' },
      {
        type: otherIsEmoji ? 'emoji' : 'shape',
        emoji: otherIsEmoji ? (otherItem as string) : undefined,
        shape: otherIsEmoji ? undefined : (otherItem as GeometricShapeSpec),
        count: 1,
        size: correctSize
      }
    ];

  } else if (rule === 'position_shift') {
    const useShape = Math.random() < 0.5;
    const baseItems: (string | GeometricShapeSpec)[] = useShape
      ? [
          { shape: shapes[0], color: colors[0] },
          { shape: shapes[1], color: colors[1] },
          { shape: shapes[2], color: colors[2] }
        ]
      : [emojis[0], emojis[1], emojis[2]];

    const alignments: ('left' | 'center' | 'right')[] = ['left', 'center', 'right'];

    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        const item = direction === 'horizontal' ? baseItems[r] : baseItems[c];
        const alignment = direction === 'horizontal' ? alignments[c] : alignments[r];
        const isEmoji = typeof item === 'string';
        grid[r][c] = {
          type: isEmoji ? 'emoji' : 'shape',
          emoji: isEmoji ? (item as string) : undefined,
          shape: isEmoji ? undefined : (item as GeometricShapeSpec),
          count: 1,
          alignment
        };
      }
    }

    correctAnswer = grid[targetRow][targetCol]!;

    const correctAlign = correctAnswer.alignment || 'center';
    const correctBaseIdx = direction === 'horizontal' ? targetRow : targetCol;
    const otherBaseIdx = (correctBaseIdx + 1) % 3;
    const otherItem = baseItems[otherBaseIdx];
    const otherIsEmoji = typeof otherItem === 'string';

    options = [
      correctAnswer,
      { ...correctAnswer, alignment: correctAlign === 'right' ? 'center' : 'right' },
      { ...correctAnswer, alignment: correctAlign === 'left' ? 'center' : 'left' },
      {
        type: otherIsEmoji ? 'emoji' : 'shape',
        emoji: otherIsEmoji ? (otherItem as string) : undefined,
        shape: otherIsEmoji ? undefined : (otherItem as GeometricShapeSpec),
        count: 1,
        alignment: correctAlign
      }
    ];

  } else if (rule === 'rotation') {
    const useShape = Math.random() < 0.5;
    const baseItems: (string | GeometricShapeSpec)[] = useShape
      ? [
          { shape: shapes[0], color: colors[0] },
          { shape: shapes[1], color: colors[1] },
          { shape: shapes[2], color: colors[2] }
        ]
      : [emojis[0], emojis[1], emojis[2]];

    const rotations = [0, 90, 180];

    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        const item = direction === 'horizontal' ? baseItems[r] : baseItems[c];
        const rotationAngle = direction === 'horizontal' ? rotations[c] : rotations[r];
        const isEmoji = typeof item === 'string';
        grid[r][c] = {
          type: isEmoji ? 'emoji' : 'shape',
          emoji: isEmoji ? (item as string) : undefined,
          shape: isEmoji ? undefined : (item as GeometricShapeSpec),
          count: 1,
          rotationAngle
        };
      }
    }

    correctAnswer = grid[targetRow][targetCol]!;

    const correctRotation = correctAnswer.rotationAngle || 0;
    const correctBaseIdx = direction === 'horizontal' ? targetRow : targetCol;
    const otherBaseIdx = (correctBaseIdx + 1) % 3;
    const otherItem = baseItems[otherBaseIdx];
    const otherIsEmoji = typeof otherItem === 'string';

    options = [
      correctAnswer,
      { ...correctAnswer, rotationAngle: correctRotation === 180 ? 90 : 180 },
      { ...correctAnswer, rotationAngle: correctRotation === 0 ? 90 : 0 },
      {
        type: otherIsEmoji ? 'emoji' : 'shape',
        emoji: otherIsEmoji ? (otherItem as string) : undefined,
        shape: otherIsEmoji ? undefined : (otherItem as GeometricShapeSpec),
        count: 1,
        rotationAngle: correctRotation
      }
    ];

  } else if (rule === 'sudoku') {
    const useShape = Math.random() < 0.5;
    const baseItems: (string | GeometricShapeSpec)[] = useShape
      ? [
          { shape: shapes[0], color: colors[0] },
          { shape: shapes[1], color: colors[1] },
          { shape: shapes[2], color: colors[2] }
        ]
      : [emojis[0], emojis[1], emojis[2]];

    const specs = baseItems.map(item => {
      const isEmoji = typeof item === 'string';
      return {
        type: isEmoji ? 'emoji' : 'shape',
        emoji: isEmoji ? (item as string) : undefined,
        shape: isEmoji ? undefined : (item as GeometricShapeSpec),
        count: 1
      } as MatrixCellSpec;
    });

    const latinPattern = [
      [0, 1, 2],
      [1, 2, 0],
      [2, 0, 1]
    ];

    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        grid[r][c] = specs[latinPattern[r][c]];
      }
    }

    correctAnswer = grid[targetRow][targetCol]!;

    let extraItemSpec: MatrixCellSpec;
    if (useShape) {
      const shapesDiff = [...SHAPE_NAMES].filter(s => !baseItems.some(bi => typeof bi !== 'string' && bi.shape === s));
      extraItemSpec = {
        type: 'shape',
        shape: { shape: shapesDiff[0] || 'circle', color: 'orange' },
        count: 1
      };
    } else {
      const emojisDiff = [...EMOJI_POOL].filter(e => !baseItems.includes(e));
      extraItemSpec = {
        type: 'emoji',
        emoji: emojisDiff[0] || '🎈',
        count: 1
      };
    }

    const cellIdx1 = latinPattern[targetRow][(targetCol + 1) % 3];
    const cellIdx2 = latinPattern[targetRow][(targetCol + 2) % 3];

    options = [
      correctAnswer,
      specs[cellIdx1],
      specs[cellIdx2],
      extraItemSpec
    ];

  } else {
    // property rule: shapes on rows, colors on columns
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        grid[r][c] = {
          type: 'shape',
          shape: { shape: shapes[r], color: colors[c] },
          count: 1
        };
      }
    }

    correctAnswer = grid[targetRow][targetCol]!;

    const otherRow = (targetRow + 1) % 3;
    const otherCol = (targetCol + 1) % 3;

    options = [
      correctAnswer,
      { type: 'shape', shape: { shape: shapes[targetRow], color: colors[otherCol] }, count: 1 },
      { type: 'shape', shape: { shape: shapes[otherRow], color: colors[targetCol] }, count: 1 },
      { type: 'shape', shape: { shape: shapes[otherRow], color: colors[otherCol] }, count: 1 }
    ];
  }

  // Nullify the chosen missing cell in the displayed grid
  grid[targetRow][targetCol] = null;

  // Deduplicate options list securely
  const optionsKeys = new Set<string>();
  const getCellKey = (spec: MatrixCellSpec) => {
    if (spec.type === 'emoji') {
      return `emoji_${spec.emoji}_${spec.count}_${spec.size || 'med'}_${spec.rotationAngle || 0}_${spec.alignment || 'ctr'}`;
    }
    return `shape_${spec.shape?.shape}_${spec.shape?.color}_${spec.count}_${spec.size || 'med'}_${spec.rotationAngle || 0}_${spec.alignment || 'ctr'}`;
  };

  const finalOptions: MatrixCellSpec[] = [];
  options.forEach(opt => {
    const key = getCellKey(opt);
    if (!optionsKeys.has(key)) {
      optionsKeys.add(key);
      finalOptions.push(opt);
    }
  });

  while (finalOptions.length < 4) {
    const randEmoji = EMOJI_POOL[Math.floor(Math.random() * EMOJI_POOL.length)];
    const fallback: MatrixCellSpec = { type: 'emoji', emoji: randEmoji, count: 1 };
    const key = getCellKey(fallback);
    if (!optionsKeys.has(key)) {
      optionsKeys.add(key);
      finalOptions.push(fallback);
    }
  }

  finalOptions.sort(() => Math.random() - 0.5);
  const correctIndex = finalOptions.findIndex(opt => getCellKey(opt) === getCellKey(correctAnswer));

  return {
    id: `dynamic-matrix-${Date.now()}-${Math.random()}`,
    type: rule,
    grid,
    correctAnswer,
    options: finalOptions,
    correctIndex,
    direction
  };
}

// Helper to generate dynamic, robust sequences for the train game
function generateDynamicSequence(range: 10 | 20, isAscending: boolean): SequenceItem {
  let step = 1;
  if (range === 20) {
    const rand = Math.random();
    if (rand < 0.45) step = 1;
    else if (rand < 0.85) step = 2;
    else step = 5;
  } else {
    step = Math.random() < 0.75 ? 1 : 2;
  }

  const length = 5;

  let startNum = 1;
  if (isAscending) {
    const maxStart = range - (length - 1) * step;
    startNum = Math.floor(Math.random() * maxStart) + 1;
  } else {
    const minStart = 1 + (length - 1) * step;
    startNum = Math.floor(Math.random() * (range - minStart + 1)) + minStart;
  }

  const numbersList: number[] = [];
  for (let i = 0; i < length; i++) {
    if (isAscending) {
      numbersList.push(startNum + i * step);
    } else {
      numbersList.push(startNum - i * step);
    }
  }

  // Select a random carriage to hide - start, middle, or end
  const nullIndex = Math.floor(Math.random() * length);
  const correctAnswer = numbersList[nullIndex];
  const numbersWithNull = numbersList.map((n, idx) => idx === nullIndex ? null : n);

  const optionsSet = new Set<number>();
  optionsSet.add(correctAnswer);

  while (optionsSet.size < 3) {
    const offset = Math.random() < 0.5 ? step : -step;
    const candidate = correctAnswer + offset;
    if (candidate >= 1 && candidate <= range && candidate !== correctAnswer) {
      optionsSet.add(candidate);
    } else {
      const randCandidate = Math.floor(Math.random() * range) + 1;
      if (randCandidate !== correctAnswer) {
        optionsSet.add(randCandidate);
      }
    }
  }

  const options = Array.from(optionsSet);
  options.sort(() => Math.random() - 0.5);

  return {
    id: `dynamic-seq-${Date.now()}-${Math.random()}`,
    numbers: numbersWithNull,
    options,
    correctAnswer
  };
}

export default function ActivityLogical({ onBackToMenu }: ActivityLogicalProps) {
  const [subMode, setSubMode] = useState<'patterns' | 'sequences' | 'geometric' | 'matrix'>('patterns');
  const [trainRange, setTrainRange] = useState<10 | 20>(10);
  const [sequenceDirection, setSequenceDirection] = useState<'ascending' | 'descending'>('ascending');

  // Active question states
  const [currentPattern, setCurrentPattern] = useState<DynamicPatternItem>(() => generateDynamicPattern('emoji'));
  const [currentSequence, setCurrentSequence] = useState<SequenceItem>(() => generateDynamicSequence(10, true));
  const [currentMatrix, setCurrentMatrix] = useState<MatrixQuestion>(() => generateDynamicMatrix());

  // Solver states
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [wrongSelections, setWrongSelections] = useState<number[]>([]);
  const [isSolved, setIsSolved] = useState<boolean>(false);
  const [celebrationEmoji, setCelebrationEmoji] = useState<string>('🏆');
  const [isDownloading, setIsDownloading] = useState<boolean>(false);

  useEffect(() => {
    generateNewQuestion();
  }, [subMode, trainRange, sequenceDirection]);

  // Auto-advance to next question after 2 seconds
  useEffect(() => {
    if (isSolved) {
      const timer = setTimeout(() => {
        generateNewQuestion();
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [isSolved]);

  const generateNewQuestion = (forceRange?: 10 | 20, forceDirection?: 'ascending' | 'descending') => {
    playPopSound();
    setSelectedIdx(null);
    setWrongSelections([]);
    setIsSolved(false);

    const activeRange = forceRange !== undefined ? forceRange : trainRange;
    const activeDirection = forceDirection !== undefined ? forceDirection : sequenceDirection;

    if (subMode === 'patterns') {
      setCurrentPattern(generateDynamicPattern('emoji'));
    } else if (subMode === 'geometric') {
      setCurrentPattern(generateDynamicPattern('geometric'));
    } else if (subMode === 'sequences') {
      const generated = generateDynamicSequence(activeRange, activeDirection === 'ascending');
      setCurrentSequence(generated);
    } else if (subMode === 'matrix') {
      setCurrentMatrix(generateDynamicMatrix());
    }
  };

  const handlePatternClick = (optionIndex: number) => {
    if (isSolved) return;

    if (optionIndex === currentPattern.correctIndex) {
      setSelectedIdx(optionIndex);
      const emojis = ['⭐', '🌟', '✨', '💫'];
      const randEmoji = emojis[Math.floor(Math.random() * emojis.length)];
      setCelebrationEmoji(randEmoji);
      setIsSolved(true);
      playSuccessSound();
    } else {
      if (!wrongSelections.includes(optionIndex)) {
        setWrongSelections(prev => [...prev, optionIndex]);
      }
      playFailSound();
    }
  };

  const handleSequenceClick = (numOption: number, optionIndex: number) => {
    if (isSolved) return;

    if (numOption === currentSequence.correctAnswer) {
      setSelectedIdx(optionIndex);
      const emojis = ['⭐', '🌟', '✨', '💫'];
      const randEmoji = emojis[Math.floor(Math.random() * emojis.length)];
      setCelebrationEmoji(randEmoji);
      setIsSolved(true);
      playSuccessSound();
    } else {
      if (!wrongSelections.includes(optionIndex)) {
        setWrongSelections(prev => [...prev, optionIndex]);
      }
      playFailSound();
    }
  };

  const handleMatrixClick = (optionIndex: number) => {
    if (isSolved) return;

    if (optionIndex === currentMatrix.correctIndex) {
      setSelectedIdx(optionIndex);
      const emojis = ['⭐', '🌟', '✨', '💫'];
      const randEmoji = emojis[Math.floor(Math.random() * emojis.length)];
      setCelebrationEmoji(randEmoji);
      setIsSolved(true);
      playSuccessSound();
    } else {
      if (!wrongSelections.includes(optionIndex)) {
        setWrongSelections(prev => [...prev, optionIndex]);
      }
      playFailSound();
    }
  };

  const handleDownloadJpg = async () => {
    const element = document.getElementById('logical-board-card');
    if (!element) return;
    try {
      playSuccessSound();
      setIsDownloading(true);
      // Give a brief delay to allow React to update the DOM
      await new Promise(resolve => setTimeout(resolve, 100));
      const dataUrl = await toJpeg(element, {
        backgroundColor: '#ffffff',
        quality: 0.95,
      });
      const link = document.createElement('a');
      link.download = `კანონზომიერება-${Date.now()}.jpg`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error('Error generating image:', err);
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto px-4 py-6 flex flex-col gap-6 select-none" id="activity4-container">
      {/* Top Header with Mode Selector */}
      <div className="flex flex-col sm:flex-row gap-4 items-center justify-center bg-white px-6 py-4 rounded-3xl shadow-sm border-2 border-slate-200">

        {/* Sub-modes selector icons - Responsive Wrap */}
        <div className="flex flex-wrap items-center gap-2 bg-slate-100 p-1.5 rounded-2xl border-2 border-slate-200 justify-center">
          <button
            onClick={() => { playPopSound(); setSubMode('patterns'); }}
            className={`px-4 py-2.5 rounded-xl font-black flex items-center gap-2 transition-all cursor-pointer text-sm md:text-base ${
              subMode === 'patterns'
                ? 'bg-sky-500 text-white border-b-4 border-sky-700'
                : 'text-slate-600 hover:bg-slate-200'
            }`}
            id="btn-submode-patterns"
          >
            🍎🧩 <span>კანონზომიერება</span>
          </button>
          <button
            onClick={() => { playPopSound(); setSubMode('sequences'); }}
            className={`px-4 py-2.5 rounded-xl font-black flex items-center gap-2 transition-all cursor-pointer text-sm md:text-base ${
              subMode === 'sequences'
                ? 'bg-sky-500 text-white border-b-4 border-sky-700'
                : 'text-slate-600 hover:bg-slate-200'
            }`}
            id="btn-submode-seqs"
          >
            🚂🔢 <span>მატარებელი</span>
          </button>
          <button
            onClick={() => { playPopSound(); setSubMode('geometric'); }}
            className={`px-4 py-2.5 rounded-xl font-black flex items-center gap-2 transition-all cursor-pointer text-sm md:text-base ${
              subMode === 'geometric'
                ? 'bg-sky-500 text-white border-b-4 border-sky-700'
                : 'text-slate-600 hover:bg-slate-200'
            }`}
            id="btn-submode-geometric"
          >
            📐🔺 <span>გეომეტრიული</span>
          </button>
          <button
            onClick={() => { playPopSound(); setSubMode('matrix'); }}
            className={`px-4 py-2.5 rounded-xl font-black flex items-center gap-2 transition-all cursor-pointer text-sm md:text-base ${
              subMode === 'matrix'
                ? 'bg-sky-500 text-white border-b-4 border-sky-700'
                : 'text-slate-600 hover:bg-slate-200'
            }`}
            id="btn-submode-matrix"
            title="3x3 მატრიცა"
          >
            🧠🧩 <span>3X3 მატრიცა</span>
          </button>
        </div>
      </div>

      {/* Main Board - Light sky themes, perfect for print/book illustration */}
      <div 
        id="logical-board-card" 
        className={`bg-white rounded-[32px] p-6 md:p-8 border-4 border-sky-300 relative min-h-[460px] flex flex-col justify-between overflow-hidden ${
          isDownloading ? 'shadow-none' : 'shadow-sm'
        }`}
      >
        {/* Celebration Overlay */}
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
                <span className="text-3xl font-black text-sky-600 mt-2 block">ძალიან კარგია!</span>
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

        {/* Question Area */}
        <div className="flex flex-col items-center gap-6 w-full">
          
          {/* Submodes 1 & 3: Visual Emojis / Geometric Patterns */}
          {(subMode === 'patterns' || subMode === 'geometric') && (
            <div className="flex flex-col items-center gap-6 w-full" id="visual-pattern-stage">
              {!isDownloading && (
                <div className="text-center animate-fadeIn">
                  <span className="text-4xl">
                    {subMode === 'patterns' ? '🧩 🍎 ➔ ❓' : '📐 🔺 ➔ ❓'}
                  </span>
                </div>
              )}

              {/* Pattern line block */}
              <div className="flex items-center gap-2 md:gap-4 bg-white p-6 md:p-8 rounded-[32px] border-2 border-sky-200 shadow-sm flex-wrap justify-center">
                {currentPattern.sequence.map((item, idx) => {
                  const isQuestion = item === null;
                  return (
                    <motion.div
                      key={idx}
                      initial={{ scale: 0.5, rotate: -10 }}
                      animate={{ scale: 1, rotate: 0 }}
                      transition={{ delay: idx * 0.1, type: "spring", stiffness: 200 }}
                      className={`w-14 h-14 md:w-20 md:h-20 flex items-center justify-center relative ${
                        isQuestion
                          ? isSolved
                            ? subMode === 'geometric'
                              ? 'scale-110'
                              : 'bg-emerald-500 border-emerald-500 border-4 rounded-2xl shadow-sm scale-110'
                            : 'bg-amber-50 border-amber-400 border-4 rounded-2xl shadow-sm animate-pulse'
                          : subMode === 'geometric'
                            ? ''
                            : 'bg-white border-sky-300 border-4 rounded-2xl shadow-sm'
                      }`}
                    >
                      {isQuestion ? (
                        isSolved ? (
                          <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} className="flex items-center justify-center w-full h-full">
                            <RenderShapeOrEmoji item={currentPattern.options[currentPattern.correctIndex]} className="w-10 h-10 md:w-14 md:h-14" />
                          </motion.span>
                        ) : (
                          <span className="text-amber-500 font-black animate-bounce text-2xl md:text-3xl">❓</span>
                        )
                      ) : (
                        <div className="flex items-center justify-center w-full h-full">
                          <RenderShapeOrEmoji item={item} className="w-10 h-10 md:w-14 md:h-14" />
                        </div>
                      )}
                    </motion.div>
                  );
                })}
              </div>

              {/* Options - Light clean circular outline style */}
              <div className="flex flex-col items-center gap-4 mt-6">
                <span className="text-slate-500 font-bold text-sm md:text-base flex items-center gap-1.5">
                  ✔️ მონიშნე სწორი პასუხი <MousePointer className="w-5 h-5 inline-block text-slate-700 fill-white" strokeWidth={2.5} />
                </span>
                <div className="flex gap-4 justify-center">
                  {currentPattern.options.map((option, idx) => {
                    const isWrong = wrongSelections.includes(idx);
                    const isCorrect = idx === currentPattern.correctIndex;

                    return (
                      <motion.button
                        key={idx}
                        whileHover={{ scale: isSolved ? 1 : 1.1 }}
                        whileTap={{ scale: isSolved ? 1 : 0.9 }}
                        disabled={isSolved || isWrong}
                        onClick={() => handlePatternClick(idx)}
                        className={`w-16 h-16 md:w-22 md:h-22 rounded-full flex items-center justify-center border-4 transition-all cursor-pointer relative ${
                          isDownloading ? 'shadow-none' : 'shadow-sm'
                        } ${
                          isSolved && isCorrect
                            ? `bg-emerald-500 text-white border-emerald-500 scale-105 ${
                                isDownloading ? 'shadow-none' : 'shadow-md'
                              }`
                            : isWrong
                              ? 'bg-rose-50/50 border-rose-200 opacity-40 scale-90 cursor-not-allowed'
                              : 'bg-white hover:bg-slate-50 text-slate-800 border-slate-200 hover:border-sky-400 active:translate-y-0.5'
                        }`}
                        animate={isWrong ? { x: [-5, 5, -5, 5, 0] } : {}}
                        transition={{ type: "tween", duration: 0.25 }}
                      >
                        <div className="flex items-center justify-center w-full h-full">
                          <RenderShapeOrEmoji item={option} className="w-10 h-10 md:w-14 md:h-14" />
                        </div>

                        {/* Red Cross-out visual mark over wrong selection */}
                        {isWrong && (
                          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                            <svg className="w-10 h-10 md:w-14 md:h-14 text-rose-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round">
                              <line x1="18" y1="6" x2="6" y2="18" />
                              <line x1="6" y1="6" x2="18" y2="18" />
                            </svg>
                          </div>
                        )}

                        {/* Mouse indicator for solved correct answer */}
                        {isSolved && isCorrect && (
                          <span className="absolute -top-1 -right-1 text-base bg-white rounded-full p-0.5 shadow-md border border-slate-200 z-10 animate-pulse">🖱️</span>
                        )}
                      </motion.button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* Submode 2: Number Sequences with Trains */}
          {subMode === 'sequences' && (
            <div className="flex flex-col items-center gap-6 w-full" id="train-sequence-stage">
              
              {/* Range & Direction Selection Controls for Train */}
              {!isDownloading && (
                <div className="flex flex-col items-center gap-3 w-full animate-fadeIn">
                  <div className="flex flex-wrap gap-4 items-center justify-center">
                    
                    {/* Range Buttons */}
                    <div className="flex gap-2 p-1.5 bg-slate-100 rounded-2xl border-2 border-slate-200">
                      <button
                        onClick={() => {
                          playPopSound();
                          setTrainRange(10);
                        }}
                        className={`px-4 py-2 rounded-xl font-black text-sm transition-all cursor-pointer ${
                          trainRange === 10
                            ? 'bg-sky-500 text-white shadow-sm'
                            : 'bg-white hover:bg-slate-50 text-slate-700'
                        }`}
                      >
                        🔢 1-10 რიცხვები
                      </button>
                      <button
                        onClick={() => {
                          playPopSound();
                          setTrainRange(20);
                        }}
                        className={`px-4 py-2 rounded-xl font-black text-sm transition-all cursor-pointer ${
                          trainRange === 20
                            ? 'bg-sky-500 text-white shadow-sm'
                            : 'bg-white hover:bg-slate-50 text-slate-700'
                        }`}
                      >
                        🔢 1-20 რიცხვები
                      </button>
                    </div>

                    {/* Direction Buttons */}
                    <div className="flex gap-2 p-1.5 bg-slate-100 rounded-2xl border-2 border-slate-200">
                      <button
                        onClick={() => {
                          playPopSound();
                          setSequenceDirection('ascending');
                        }}
                        className={`px-4 py-2 rounded-xl font-black text-sm transition-all cursor-pointer ${
                          sequenceDirection === 'ascending'
                            ? 'bg-sky-500 text-white shadow-sm'
                            : 'bg-white hover:bg-slate-50 text-slate-700'
                        }`}
                      >
                        📈 ზრდადობით
                      </button>
                      <button
                        onClick={() => {
                          playPopSound();
                          setSequenceDirection('descending');
                        }}
                        className={`px-4 py-2 rounded-xl font-black text-sm transition-all cursor-pointer ${
                          sequenceDirection === 'descending'
                            ? 'bg-sky-500 text-white shadow-sm'
                            : 'bg-white hover:bg-slate-50 text-slate-700'
                        }`}
                      >
                        📉 კლებადობით
                      </button>
                    </div>

                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-4xl">🚂 ➔ ❓</span>
                  </div>
                </div>
              )}

              {/* Train Container */}
              <div className="flex flex-wrap items-end justify-center gap-2 p-6 bg-white border-2 border-slate-200 shadow-sm rounded-[32px] w-full max-w-3xl overflow-x-auto min-h-[160px]">
                
                {/* Locomotive engine */}
                <div className="flex flex-col items-center">
                  <div className="text-5xl md:text-6xl animate-bounce mb-1">🚂</div>
                  <div className="w-10 h-3 bg-slate-400 rounded-t-lg"></div>
                </div>

                {/* Train Coupler line */}
                <div className="w-3 h-1 bg-slate-400 mb-2"></div>

                {/* Wagons */}
                {currentSequence.numbers.map((num, idx) => {
                  const isQuestion = num === null;
                  return (
                    <React.Fragment key={idx}>
                      <motion.div
                        initial={{ x: 30, opacity: 0 }}
                        animate={{ x: 0, opacity: 1 }}
                        transition={{ delay: idx * 0.08, type: "spring" }}
                        className={`flex flex-col items-center relative ${
                          isQuestion ? 'scale-105' : ''
                        }`}
                      >
                        {/* Carriage Cabin */}
                        <div className={`w-14 h-14 md:w-16 md:h-16 rounded-xl flex items-center justify-center font-black text-xl md:text-2xl border-4 relative ${
                          isQuestion
                            ? isSolved
                              ? 'bg-emerald-500 text-white border-emerald-500 shadow-md'
                              : 'bg-amber-50 text-amber-700 border-amber-400 border-dashed animate-pulse shadow-md'
                            : 'bg-sky-400 text-white border-sky-600 shadow-md'
                        }`}>
                          {isQuestion ? (
                            isSolved ? (
                              <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }}>
                                {currentSequence.correctAnswer}
                              </motion.span>
                            ) : (
                              <span className="animate-bounce text-xl text-amber-500">❓</span>
                            )
                          ) : (
                            num
                          )}
                        </div>

                        {/* Wheels */}
                        <div className="flex gap-4 mt-1">
                          <div className="w-4 h-4 rounded-full bg-slate-700 border border-white"></div>
                          <div className="w-4 h-4 rounded-full bg-slate-700 border border-white"></div>
                        </div>
                      </motion.div>

                      {/* Connect wagon to next */}
                      {idx < currentSequence.numbers.length - 1 && (
                        <div className="w-3 h-1 bg-slate-400 mb-5"></div>
                      )}
                    </React.Fragment>
                  );
                })}
              </div>

              {/* Multiple Choice Options - Circular style */}
              <div className="flex flex-col items-center gap-4 mt-6">
                <span className="text-slate-500 font-bold text-sm md:text-base flex items-center gap-1.5">
                  ✔️ მონიშნე სწორი პასუხი <MousePointer className="w-5 h-5 inline-block text-slate-700 fill-white" strokeWidth={2.5} />
                </span>
                <div className="flex gap-4 justify-center">
                  {currentSequence.options.map((option, idx) => {
                    const isWrong = wrongSelections.includes(idx);
                    const isCorrect = option === currentSequence.correctAnswer;

                    return (
                      <motion.button
                        key={idx}
                        whileHover={{ scale: isSolved ? 1 : 1.1 }}
                        whileTap={{ scale: isSolved ? 1 : 0.9 }}
                        disabled={isSolved || isWrong}
                        onClick={() => handleSequenceClick(option, idx)}
                        className={`w-14 h-14 md:w-18 md:h-18 rounded-full font-black text-xl md:text-2xl flex items-center justify-center border-4 transition-all cursor-pointer relative ${
                          isDownloading ? 'shadow-none' : 'shadow-sm'
                        } ${
                          isSolved && isCorrect
                            ? `bg-emerald-500 text-white border-emerald-500 scale-105 ${
                                isDownloading ? 'shadow-none' : 'shadow-md'
                              }`
                            : isWrong
                              ? 'bg-rose-50/50 border-rose-200 text-rose-300 scale-90'
                              : 'bg-white hover:bg-slate-50 text-slate-800 border-slate-200 hover:border-sky-400 active:translate-y-0.5'
                        }`}
                        animate={isWrong ? { x: [-5, 5, -5, 5, 0] } : {}}
                        transition={{ type: "tween", duration: 0.25 }}
                      >
                        {option}

                        {/* Red Cross-out visual mark over wrong selection */}
                        {isWrong && (
                          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                            <svg className="w-8 h-8 md:w-12 md:h-12 text-rose-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round">
                              <line x1="18" y1="6" x2="6" y2="18" />
                              <line x1="6" y1="6" x2="18" y2="18" />
                            </svg>
                          </div>
                        )}

                        {/* Mouse indicator for solved correct answer */}
                        {isSolved && isCorrect && (
                          <span className="absolute -top-1 -right-1 text-base bg-white rounded-full p-0.5 shadow-md border border-slate-200 z-10 animate-pulse">🖱️</span>
                        )}
                      </motion.button>
                    );
                  })}
                </div>
              </div>

            </div>
          )}

          {/* Submode 4: 3x3 IQ Matrix Logic Patterns */}
          {subMode === 'matrix' && currentMatrix && (
            <div className="flex flex-col items-center gap-6 w-full animate-fadeIn" id="iq-matrix-stage">
              {!isDownloading && (
                <div className="text-center flex flex-col items-center animate-fadeIn">
                  <span className="text-4xl">🧠 🧩 ➔ ❓</span>
                  <p className="text-slate-500 font-bold mt-1 text-sm md:text-base">
                    რა უნდა იყოს კითხვის ნიშნის ნაცვლად?
                  </p>
                </div>
              )}

              {/* 3x3 Grid Board */}
              <div className="grid grid-cols-3 gap-2.5 md:gap-4 max-w-[340px] md:max-w-[420px] w-full bg-slate-100 p-3.5 md:p-5 rounded-[32px] border-2 border-sky-100 shadow-inner">
                {currentMatrix.grid.map((row, rIdx) => (
                  <React.Fragment key={rIdx}>
                    {row.map((cell, cIdx) => {
                      const isQuestion = cell === null;
                      return (
                        <div
                          key={`${rIdx}-${cIdx}`}
                          className={`aspect-square rounded-2xl flex items-center justify-center bg-white border-2 relative overflow-hidden shadow-sm ${
                            isQuestion
                              ? isSolved
                                ? 'border-emerald-500 bg-emerald-50/30'
                                : 'border-amber-400 bg-amber-50/20 animate-pulse'
                              : 'border-slate-200'
                          }`}
                        >
                          <RenderMatrixCell
                            cell={cell}
                            isQuestion={isQuestion}
                            isSolved={isSolved}
                            correctAnswer={currentMatrix.correctAnswer}
                          />
                        </div>
                      );
                    })}
                  </React.Fragment>
                ))}
              </div>


              {/* Options selection for Matrix */}
              <div className="flex flex-col items-center gap-4 mt-4 w-full">
                <span className="text-slate-500 font-bold text-sm md:text-base flex items-center gap-1.5">
                  ✔️ მონიშნე სწორი პასუხი <MousePointer className="w-5 h-5 inline-block text-slate-700 fill-white" strokeWidth={2.5} />
                </span>
                
                <div className="grid grid-cols-2 sm:flex sm:flex-row gap-3 md:gap-4 justify-center w-full max-w-lg px-2">
                  {currentMatrix.options.map((option, idx) => {
                    const isWrong = wrongSelections.includes(idx);
                    const isCorrect = idx === currentMatrix.correctIndex;

                    return (
                      <motion.button
                        key={idx}
                        whileHover={{ scale: isSolved ? 1 : 1.08 }}
                        whileTap={{ scale: isSolved ? 1 : 0.95 }}
                        disabled={isSolved || isWrong}
                        onClick={() => handleMatrixClick(idx)}
                        className={`aspect-square w-full sm:w-20 sm:h-20 md:w-24 md:h-24 rounded-2xl flex items-center justify-center border-4 transition-all cursor-pointer relative overflow-hidden bg-white ${
                          isDownloading ? 'shadow-none' : 'shadow-sm'
                        } ${
                          isSolved && isCorrect
                            ? `border-emerald-500 bg-emerald-50/20 scale-105 ${
                                isDownloading ? 'shadow-none' : 'shadow-md'
                              }`
                            : isWrong
                              ? 'border-rose-200 bg-rose-50/10 opacity-40 scale-95'
                              : 'border-slate-200 hover:border-sky-400 active:translate-y-0.5 hover:bg-slate-50'
                        }`}
                        animate={isWrong ? { x: [-5, 5, -5, 5, 0] } : {}}
                        transition={{ type: "tween", duration: 0.25 }}
                      >
                        <RenderMatrixCell cell={option} />

                        {/* Red Cross-out visual mark over wrong selection */}
                        {isWrong && (
                          <div className="absolute inset-0 flex items-center justify-center pointer-events-none bg-rose-50/20">
                            <svg className="w-10 h-10 md:w-14 md:h-14 text-rose-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="4.5" strokeLinecap="round">
                              <line x1="18" y1="6" x2="6" y2="18" />
                              <line x1="6" y1="6" x2="18" y2="18" />
                            </svg>
                          </div>
                        )}

                        {/* Mouse indicator for solved correct answer */}
                        {isSolved && isCorrect && (
                          <span className="absolute -top-1 -right-1 text-base bg-white rounded-full p-0.5 shadow-md border border-slate-200 z-10 animate-pulse">🖱️</span>
                        )}
                      </motion.button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

        </div>

      </div>

      {/* External Hint Section for Matrix subMode */}
      {subMode === 'matrix' && (
        <div className="flex justify-center mt-3 mb-3">
          <div className="flex items-center gap-2 bg-[#FFF8E7] border-2 border-[#FFE8A3] px-6 py-3 rounded-2xl text-xs md:text-sm font-black text-[#D97706] shadow-sm animate-bounce">
            <span>💡 დააკვირდი ვერტიკალურად და ჰორიზონტალურად</span>
          </div>
        </div>
      )}

      {/* EXTERNAL BOTTOM PANEL: "Download" and "Next" Buttons Placed Outside the Card Boundary */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mt-2">
        {/* Left Control: High-Quality JPG Downloader */}
        <button
          onClick={handleDownloadJpg}
          className="bg-white hover:bg-slate-100 text-slate-700 font-black px-6 py-3.5 rounded-2xl flex items-center gap-2.5 border-2 border-slate-200 shadow-sm transition-all cursor-pointer text-sm"
          id="btn-download-logical-jpg"
        >
          <Download className="w-5 h-5 text-sky-500" />
          <span>📥 ფოტოს ჩამოტვირთვა (JPG)</span>
        </button>

        {/* Right Control: Next Question Button */}
        <button
          onClick={() => generateNewQuestion()}
          className={`px-8 py-3.5 rounded-2xl font-black text-lg flex items-center gap-2 border-4 transition-all select-none cursor-pointer ${
            isSolved
              ? 'bg-emerald-500 hover:bg-emerald-600 text-white border-emerald-700 shadow-md animate-bounce'
              : 'bg-white hover:bg-slate-100 text-sky-600 border-sky-300 shadow-sm'
          }`}
          id="btn-next-logical-question-outside"
        >
          <span>შემდეგი</span> <ArrowRight className="w-5 h-5" />
        </button>
      </div>

    </div>
  );
}
