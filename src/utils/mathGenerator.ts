import { DifficultyLevel, MathQuestion, OperationType } from '../types';

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function generateQuestion(operation: OperationType, difficulty: DifficultyLevel): MathQuestion {
  const ops: Exclude<OperationType, 'mixed'>[] = ['add', 'sub', 'mul', 'div'];
  const op: Exclude<OperationType, 'mixed'> =
    operation === 'mixed' ? ops[randInt(0, ops.length - 1)] : operation;

  if (op === 'add') {
    if (difficulty === 'easy') {
      const a = randInt(1, 10);
      const b = randInt(1, 10);
      return { text: `${a} + ${b} = ?`, answer: a + b, op };
    }
    if (difficulty === 'medium') {
      const a = randInt(6, 35);
      const b = randInt(5, 29);
      return { text: `${a} + ${b} = ?`, answer: a + b, op };
    }
    const a = randInt(25, 99);
    const b = randInt(18, 99);
    return { text: `${a} + ${b} = ?`, answer: a + b, op };
  }

  if (op === 'sub') {
    if (difficulty === 'easy') {
      const a = randInt(4, 15);
      const b = randInt(1, a);
      return { text: `${a} − ${b} = ?`, answer: a - b, op };
    }
    if (difficulty === 'medium') {
      const a = randInt(15, 50);
      const b = randInt(4, a - 1);
      return { text: `${a} − ${b} = ?`, answer: a - b, op };
    }
    const a = randInt(40, 120);
    const b = randInt(12, a - 5);
    return { text: `${a} − ${b} = ?`, answer: a - b, op };
  }

  if (op === 'mul') {
    if (difficulty === 'easy') {
      const a = randInt(1, 6);
      const b = randInt(2, 6);
      return { text: `${a} × ${b} = ?`, answer: a * b, op };
    }
    if (difficulty === 'medium') {
      const a = randInt(2, 10);
      const b = randInt(3, 10);
      return { text: `${a} × ${b} = ?`, answer: a * b, op };
    }
    const a = randInt(6, 15);
    const b = randInt(5, 12);
    return { text: `${a} × ${b} = ?`, answer: a * b, op };
  }

  // Division (always exact positive integer result)
  if (difficulty === 'easy') {
    const divisor = randInt(2, 5);
    const quotient = randInt(1, 6);
    const dividend = divisor * quotient;
    return { text: `${dividend} ÷ ${divisor} = ?`, answer: quotient, op };
  }
  if (difficulty === 'medium') {
    const divisor = randInt(2, 9);
    const quotient = randInt(2, 10);
    const dividend = divisor * quotient;
    return { text: `${dividend} ÷ ${divisor} = ?`, answer: quotient, op };
  }
  const divisor = randInt(3, 12);
  const quotient = randInt(4, 15);
  const dividend = divisor * quotient;
  return { text: `${dividend} ÷ ${divisor} = ?`, answer: quotient, op };
}

export function getMonsterSpeed(difficulty: DifficultyLevel, kills: number): number {
  // Progress fraction per second (from x=0.92 right side to hero at x=0.22 => distance ~0.64)
  const baseSpeed =
    difficulty === 'easy' ? 0.032 : difficulty === 'medium' ? 0.048 : 0.068;
  const escalation = Math.min(kills * 0.0018, 0.032);
  return baseSpeed + escalation;
}
