// Question generator shared by the Quiz and Math Rush tabs.
// The correct answer never leaves the server until the learner has answered.
const BARANGAYS = require('./barangays');

const R = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;
const pick = arr => arr[R(0, arr.length - 1)];
const shuffle = arr => {
  const r = [...arr];
  for (let i = r.length - 1; i > 0; i--) { const j = R(0, i); [r[i], r[j]] = [r[j], r[i]]; }
  return r;
};
const place = () => pick(BARANGAYS);

const GENERATORS = {
  1: () => { const a = R(3, 12), b = R(2, 20 - a);
    return { text: `Aling Nena sold ${a} pandesal in the morning and ${b} more in the afternoon. How many did she sell?`, answer: a + b }; },
  2: () => { const a = R(30, 60), b = R(11, 29);
    return { text: `A jeepney had ${a} passengers. ${b} got off at Brgy. ${place()}. How many are still riding?`, answer: a - b }; },
  3: () => { const a = R(3, 9), b = R(3, 9);
    return { text: `Each box has ${a} buko tarts. How many tarts are in ${b} boxes?`, answer: a * b }; },
  4: () => { const d = pick([2, 4, 5, 10]), n = R(1, d - 1), N = d * R(2, 8);
    return { text: `Mang Ben has ₱${N}. He spends ${n}/${d} of it. How many pesos did he spend?`, answer: (N / d) * n }; },
  5: () => { const a = R(500, 4000) / 100, b = R(100, 3000) / 100;
    return { text: `A notebook costs ₱${a.toFixed(2)} and a pencil costs ₱${b.toFixed(2)}. What is the total?`, answer: +(a + b).toFixed(2), money: true }; },
  6: () => { const p = pick([10, 20, 25, 50]), N = 20 * R(2, 10);
    return { text: `A barangay class has ${N} students. ${p}% joined the math challenge. How many joined?`, answer: (N * p) / 100 }; }
};

function makeOptions(answer, money) {
  const step = money ? 0.25 : 1;
  const set = new Set([answer]);
  while (set.size < 4) {
    const c = +(answer + pick([1, -1, 2, -2, 3, -3, 10, -10]) * step).toFixed(2);
    if (c >= 0) set.add(c);
  }
  return shuffle([...set]);
}

function makeQuestion(grade) {
  const q = GENERATORS[grade]();
  return { ...q, money: !!q.money, options: makeOptions(q.answer, q.money) };
}

const publicQuestion = q => ({ text: q.text, options: q.options, money: q.money });
const isCorrect = (q, value) => Number.isFinite(Number(value)) && Math.abs(Number(value) - q.answer) < 0.005;

module.exports = { makeQuestion, publicQuestion, isCorrect };