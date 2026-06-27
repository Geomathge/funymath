/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type ScreenType = 'menu' | 'activity1' | 'activity2' | 'activity3' | 'activity4';

// Activity 1: Numbers up to 20
export type Activity1Mode = 'counting' | 'partitioning' | 'numberline';

// Activity 2: Addition and Subtraction
export type Activity2Range = 'range10' | 'range20';
export type Activity2Model = 'fiveframes' | 'tenframes' | 'abacus';

// Activity 4: Critical & Logical Thinking
export type Activity4Mode = 'patterns' | 'sequences';

export interface PatternItem {
  id: string;
  sequence: string[]; // array of emoji / shape strings
  options: string[];  // 3 choices
  correctIndex: number;
}

export interface SequenceItem {
  id: string;
  numbers: (number | null)[]; // e.g., [2, 4, 6, null, 10]
  options: number[];          // 3 choices
  correctAnswer: number;
}
