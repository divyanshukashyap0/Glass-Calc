let displayValue = '';

// Load history on start
document.addEventListener('DOMContentLoaded', () => {
    fetchHistory();
});

window.onload = function () {
    const loader = document.getElementById('loader');
    setTimeout(() => {
        loader.classList.add('hidden');
    }, 1500); // 1.5s delay for effect
};

function appendNumber(num) {
    // Prevent multiple decimals
    if (num === '.' && displayValue.includes('.')) {
        // Only prevent if the LAST number segment already has a decimal
        const parts = displayValue.split(/[\+\-\*\/\%]/);
        const lastPart = parts[parts.length - 1];
        if (lastPart.includes('.')) return;
    }

    if (displayValue === '0' && num !== '.') displayValue = num;
    else displayValue += num;
    updateDisplay();
}

function appendOperator(op) {
    if (displayValue === '') return;
    const lastChar = displayValue.slice(-1);
    if (['+', '-', '*', '/', '%'].includes(lastChar)) {
        displayValue = displayValue.slice(0, -1) + op;
    } else {
        displayValue += op;
    }
    updateDisplay();
}

function clearDisplay() {
    displayValue = '';
    updateDisplay();
}

function deleteChar() {
    displayValue = displayValue.slice(0, -1);
    updateDisplay();
}

function updateDisplay() {
    const display = document.getElementById('display');
    // Format visual display with commas, but keep operators clean
    display.value = formatExpression(displayValue) || '0';
}

function formatExpression(expr) {
    // Split by operators and format individual numbers
    return expr.replace(/([0-9\.]+)/g, (match) => {
        // If it's a dotted number, don't mess up the decimal part while typing
        if (match.endsWith('.')) {
            return parseFloat(match.slice(0, -1)).toLocaleString() + '.';
        }
        if (match.includes('.')) {
            const [int, dec] = match.split('.');
            return parseFloat(int || '0').toLocaleString() + '.' + dec;
        }
        return parseFloat(match).toLocaleString();
    });
}

// Clean commas for calculation
function cleanExpression(expr) {
    return expr.replace(/,/g, '');
}

async function calculate() {
    if (!displayValue) return;

    try {
        // Send to backend for calculation (or do local for simple stuff, but let's use the backend as requested for "productive" features)
        // Actually, for immediate response, local is better. But let's use backend to store history.
        // We will calculate locally for speed, then sync with backend.
        // Security: simplified eval for local prototype.

        // Prepare for eval
        let expressionToEval = cleanExpression(displayValue);

        let result = eval(expressionToEval);

        // Handle floating point errors
        result = Math.round(result * 100000000) / 100000000;

        const expression = displayValue;
        displayValue = result.toString();
        updateDisplay();

        // Sync with backend
        await saveHistory(expression, result);

    } catch (e) {
        // Show error but recover quickly
        const display = document.getElementById('display');
        display.value = 'Error';
        setTimeout(() => updateDisplay(), 1000);
    }
}

async function saveHistory(expression, result) {
    try {
        const response = await fetch('/api/history', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ expression, result })
        });
        const data = await response.json();
        if (data.status === 'success') {
            renderHistory(data.history);
        }
    } catch (error) {
        console.error('Error saving history:', error);
    }
}

async function fetchHistory() {
    try {
        const response = await fetch('/api/history');
        const history = await response.json();
        renderHistory(history);
    } catch (error) {
        console.error('Error fetching history:', error);
    }
}

function renderHistory(history) {
    const historyList = document.getElementById('history-list');
    historyList.innerHTML = '';
    history.forEach(item => {
        const li = document.createElement('li');
        // Format history numbers too
        const safeExpr = formatExpression(item.expression.toString());
        const safeRes = item.result.toLocaleString();

        li.innerHTML = `${safeExpr} = <strong>${safeRes}</strong>`;
        li.addEventListener('click', () => {
            displayValue = item.result.toString();
            updateDisplay();
        });
        historyList.appendChild(li);
    });
}

function clearHistory() {
    // In a real app, we'd call an API to clear backend history too.
    // implementing only UI clear for now or simple reset
    document.getElementById('history-list').innerHTML = '';
}

// Keyboard support
document.addEventListener('keydown', (event) => {
    const key = event.key;
    if (/[0-9]/.test(key)) appendNumber(key);
    if (['+', '-', '*', '/', '%'].includes(key)) appendOperator(key);
    if (key === 'Enter') calculate();
    if (key === 'Backspace') deleteChar();
    if (key === 'Escape') clearDisplay();
    if (key === '.') appendNumber('.');
});
