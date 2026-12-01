// The calculator's logic, with no page: each function takes the state and returns a new one.
// Loaded by index.html as a plain script (before script.js), and by the tests through module.exports.

function initialState() {
  return {
    displayValue: '0',
    firstOperand: null,
    waitingForSecondOperand: false,
    operator: null,
  };
}

function inputDigit(state, digit) {
  const { displayValue, waitingForSecondOperand } = state;

  if (waitingForSecondOperand === true) {
    return { ...state, displayValue: digit, waitingForSecondOperand: false };
  }
  return { ...state, displayValue: displayValue === '0' ? digit : displayValue + digit };
}

function inputDecimal(state, dot) {
  if (state.waitingForSecondOperand === true) return state;

  if (!state.displayValue.includes(dot)) {
    return { ...state, displayValue: state.displayValue + dot };
  }
  return state;
}

function calculate(firstOperand, secondOperand, operator) {
  if (operator === '+') {
    return firstOperand + secondOperand;
  } else if (operator === '-') {
    return firstOperand - secondOperand;
  } else if (operator === '*') {
    return firstOperand * secondOperand;
  } else if (operator === '/') {
    return firstOperand / secondOperand;
  }

  return secondOperand;
}

// A result as the screen shows it: at most 7 decimals, without trailing zeros.
function formatResult(result) {
  return `${parseFloat(result.toFixed(7))}`;
}

function handleOperator(state, nextOperator) {
  const { firstOperand, displayValue, operator } = state;
  const inputValue = parseFloat(displayValue);

  if (operator && state.waitingForSecondOperand) {
    return { ...state, operator: nextOperator };
  }

  const next = { ...state };
  if (firstOperand == null && !isNaN(inputValue)) {
    next.firstOperand = inputValue;
  } else if (operator) {
    const result = calculate(firstOperand, inputValue, operator);

    next.displayValue = formatResult(result);
    next.firstOperand = result;
  }

  next.waitingForSecondOperand = true;
  next.operator = nextOperator;
  return next;
}

// The = key: finish the pending operation and show its result. With nothing pending (or no second number yet), nothing changes.
// The result is left on screen as a finished number: an operator continues from it, a digit starts a new number.
function handleEquals(state) {
  const { firstOperand, displayValue, operator, waitingForSecondOperand } = state;
  if (!operator || waitingForSecondOperand) return state;

  const result = calculate(firstOperand, parseFloat(displayValue), operator);
  return { displayValue: formatResult(result), firstOperand: null, waitingForSecondOperand: true, operator: null };
}

// One key press. kind is the key's class on the page: 'operator', 'decimal', 'equal-sign', 'all-clear', or 'digit' for the rest.
function pressKey(state, kind, value) {
  if (kind === 'equal-sign') return handleEquals(state);
  if (kind === 'operator') return handleOperator(state, value);
  if (kind === 'decimal') return inputDecimal(state, value);
  if (kind === 'all-clear') return initialState();
  return inputDigit(state, value);
}

if (typeof module !== 'undefined') {
  module.exports = { initialState, inputDigit, inputDecimal, calculate, formatResult, handleOperator, handleEquals, pressKey };
}
