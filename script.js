// The page's wiring. The logic is in calc.js, loaded first.
let calculator = initialState();

function updateDisplay() {
  const display = document.querySelector('.calculator-screen');
  display.value = calculator.displayValue;
}

updateDisplay();

const keys = document.querySelector('.calculator-keys');
keys.addEventListener('click', (event) => {
  const { target } = event;
  if (!target.matches('button')) {
    return;
  }

  const kind = ['operator', 'decimal', 'equal-sign', 'all-clear'].find((name) => target.classList.contains(name)) || 'digit';
  calculator = pressKey(calculator, kind, target.value);
  updateDisplay();
});
