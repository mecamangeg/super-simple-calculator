// Tests for calc.js, with Node's built-in runner and no dependencies: node --test tests/
const { test } = require('node:test');
const assert = require('node:assert/strict');
const calc = require('../calc.js');

// Press keys as the page does: each key's kind follows its class in index.html.
function press(keys, state = calc.initialState()) {
  const kind = (key) => (['+', '-', '*', '/'].includes(key) ? 'operator'
    : key === '.' ? 'decimal' : key === 'all-clear' ? 'all-clear' : key === '=' ? 'equal-sign' : 'digit');
  return keys.reduce((s, key) => calc.pressKey(s, kind(key), key), state);
}
const screen = (keys) => press(keys).displayValue;

test('initialState: the screen shows 0 and nothing is pending', () => {
  assert.deepEqual(calc.initialState(),
    { displayValue: '0', firstOperand: null, waitingForSecondOperand: false, operator: null });
});

test('calculate: the four operations', () => {
  assert.equal(calc.calculate(12, 7, '+'), 19);
  assert.equal(calc.calculate(9, 4, '-'), 5);
  assert.equal(calc.calculate(1.5, 2, '*'), 3);
  assert.equal(calc.calculate(15, 3, '/'), 5);
});

test('calculate: dividing by zero gives Infinity; an unknown operator returns the second operand', () => {
  assert.equal(calc.calculate(8, 0, '/'), Infinity);
  assert.equal(calc.calculate(8, 2, '='), 2);
});

test('formatResult: at most 7 decimals, no trailing zeros', () => {
  assert.equal(calc.formatResult(0.1 + 0.2), '0.3');
  assert.equal(calc.formatResult(2 / 3), '0.6666667');
  assert.equal(calc.formatResult(10), '10');
  assert.equal(calc.formatResult(Infinity), 'Infinity');
});

test('inputDigit: replaces a lone 0, appends otherwise', () => {
  assert.equal(calc.inputDigit(calc.initialState(), '7').displayValue, '7');
  assert.equal(calc.inputDigit({ ...calc.initialState(), displayValue: '12' }, '3').displayValue, '123');
});

test('inputDigit: after an operator, starts the second number', () => {
  const s = calc.inputDigit({ ...calc.initialState(), displayValue: '5', firstOperand: 5, waitingForSecondOperand: true, operator: '+' }, '2');
  assert.equal(s.displayValue, '2');
  assert.equal(s.waitingForSecondOperand, false);
});

test('inputDecimal: adds one dot only', () => {
  const once = calc.inputDecimal(calc.initialState(), '.');
  assert.equal(once.displayValue, '0.');
  assert.equal(calc.inputDecimal(once, '.').displayValue, '0.');
});

test('inputDecimal: ignored while the second number has not started', () => {
  const waiting = { ...calc.initialState(), displayValue: '4', firstOperand: 4, waitingForSecondOperand: true, operator: '+' };
  assert.equal(calc.inputDecimal(waiting, '.'), waiting);
});

test('handleOperator: the first operator keeps the number and waits', () => {
  const s = calc.handleOperator({ ...calc.initialState(), displayValue: '12' }, '+');
  assert.deepEqual(s, { displayValue: '12', firstOperand: 12, waitingForSecondOperand: true, operator: '+' });
});

test('handleOperator: a second operator computes the pending one', () => {
  const s = calc.handleOperator({ displayValue: '7', firstOperand: 12, waitingForSecondOperand: false, operator: '+' }, '*');
  assert.deepEqual(s, { displayValue: '19', firstOperand: 19, waitingForSecondOperand: true, operator: '*' });
});

test('handleOperator: two operators in a row, the last one wins', () => {
  const s = calc.handleOperator({ displayValue: '5', firstOperand: 5, waitingForSecondOperand: true, operator: '+' }, '-');
  assert.equal(s.operator, '-');
  assert.equal(s.firstOperand, 5);
});

test('handleOperator: never changes the state it was given', () => {
  const before = { displayValue: '7', firstOperand: 12, waitingForSecondOperand: false, operator: '+' };
  const copy = { ...before };
  calc.handleOperator(before, '+');
  assert.deepEqual(before, copy);
});

// The same key sequences as the page was checked with in a browser before and after this change.
test('keys: chains of operations', () => {
  assert.equal(screen(['1', '2', '+', '7', '+']), '19');
  assert.equal(screen(['9', '-', '4']), '4');
  assert.equal(screen(['9', '-', '4', '*']), '5');
  assert.equal(screen(['9', '-', '4', '*', '3', '/']), '15');
  assert.equal(screen(['1', '.', '5', '*', '2', '+']), '3');
  assert.equal(screen(['5', '+', '-', '2', '+']), '3');
});

test('keys: division by zero and float rounding', () => {
  assert.equal(screen(['8', '/', '0', '+']), 'Infinity');
  assert.equal(screen(['0', '.', '1', '+', '0', '.', '2', '+']), '0.3');
});

test('keys: dots and leading zeros', () => {
  assert.equal(screen(['.', '.', '5']), '0.5');
  assert.equal(screen(['4', '+', '.', '5']), '5');
  assert.equal(screen(['0', '0', '7']), '7');
});

test('keys: AC clears everything', () => {
  assert.deepEqual(press(['9', '*', '9', 'all-clear']), calc.initialState());
});

test('keys: = shows the result of the pending operation', () => {
  assert.equal(screen(['7', '+', '3', '=']), '10');
  assert.equal(screen(['9', '/', '3', '=']), '3');
  assert.equal(screen(['2', '*', '3', '.', '5', '=']), '7');
  assert.equal(screen(['5', '-', '8', '=']), '-3');
});

test('keys: after a result, an operator continues from it', () => {
  assert.equal(screen(['7', '+', '3', '=', '+', '2', '=']), '12');
});

test('keys: after a result, a digit starts a new number', () => {
  assert.equal(screen(['7', '+', '3', '=', '4']), '4');
});

test('keys: = with no pending operation leaves the screen unchanged', () => {
  assert.equal(screen(['5', '=']), '5');
  assert.equal(screen(['=']), '0');
  assert.equal(screen(['7', '+', '=']), '7');
});
