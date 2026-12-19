/* ==========================================================================
   ObsidianCalc — Safe Expression Parser & Calculator Controller
   Vanilla JavaScript (ES6+) | Zero eval() | Shunting-Yard Algorithm
   ========================================================================== */

(() => {
  "use strict";

  const HISTORY_KEY = "obsidiancalc_history_v1";
  const THEME_KEY = "obsidiancalc_theme_v1";
  const MAX_HISTORY = 25;

  const FUNCTIONS = new Set(["sin", "cos", "tan", "sqrt", "log"]);
  const OPERATORS = {
    "+": { prec: 2, assoc: "L" },
    "-": { prec: 2, assoc: "L" },
    "*": { prec: 3, assoc: "L" },
    "/": { prec: 3, assoc: "L" },
    "%": { prec: 3, assoc: "L" },
    "^": { prec: 4, assoc: "R" }
  };

  /* 1. Safe Math Expression Parser (Tokenizer -> Shunting-Yard -> RPN Eval)
     -------------------------------------------------------------------------- */
  function normalizeExpression(raw) {
    return raw
      .replaceAll("×", "*")
      .replaceAll("÷", "/")
      .replaceAll("−", "-")
      .replaceAll("π", `(${Math.PI})`)
      .replaceAll("√", "sqrt")
      .replace(/\s+/g, "");
  }

  function tokenize(rawExpression) {
    const expr = normalizeExpression(rawExpression);
    if (!expr) {
      return [];
    }

    const rawTokens = [];
    let i = 0;

    while (i < expr.length) {
      const ch = expr[i];

      // Number literal (digits and optional decimal)
      if (/[0-9.]/.test(ch)) {
        let numStr = "";
        let dotCount = 0;
        while (i < expr.length && /[0-9.]/.test(expr[i])) {
          if (expr[i] === ".") {
            dotCount += 1;
            if (dotCount > 1) {
              throw new Error("Invalid number format");
            }
          }
          numStr += expr[i];
          i += 1;
        }
        if (numStr === ".") {
          throw new Error("Invalid number format");
        }
        rawTokens.push({ type: "number", value: Number(numStr) });
        continue;
      }

      // Named scientific function (sin, cos, tan, sqrt, log)
      if (/[a-z]/i.test(ch)) {
        let fn = "";
        while (i < expr.length && /[a-z]/i.test(expr[i])) {
          fn += expr[i].toLowerCase();
          i += 1;
        }
        if (!FUNCTIONS.has(fn)) {
          throw new Error(`Unknown function: ${fn}`);
        }
        rawTokens.push({ type: "fn", value: fn });
        continue;
      }

      if (ch === "(") {
        rawTokens.push({ type: "lparen", value: ch });
        i += 1;
        continue;
      }

      if (ch === ")") {
        rawTokens.push({ type: "rparen", value: ch });
        i += 1;
        continue;
      }

      if (ch in OPERATORS) {
        const prev = rawTokens[rawTokens.length - 1];
        const isUnary =
          (ch === "-" || ch === "+") &&
          (!prev || prev.type === "op" || prev.type === "lparen" || prev.type === "fn");

        if (isUnary) {
          if (ch === "-") {
            // Represent unary minus as 0 - <term> using a dedicated marker
            rawTokens.push({ type: "u_minus", value: "neg" });
          }
          // Unary plus is a no-op
        } else {
          rawTokens.push({ type: "op", value: ch });
        }
        i += 1;
        continue;
      }

      throw new Error(`Unexpected symbol: ${ch}`);
    }

    // Insert implicit multiplication (e.g., 2(3), (2)(3), 2sin(30), )2)
    const tokens = [];
    for (let j = 0; j < rawTokens.length; j += 1) {
      const curr = rawTokens[j];
      const prev = tokens[tokens.length - 1];

      if (prev) {
        const prevEndsValue = prev.type === "number" || prev.type === "rparen";
        const currStartsValue =
          curr.type === "number" || curr.type === "lparen" || curr.type === "fn";
        if (prevEndsValue && currStartsValue) {
          tokens.push({ type: "op", value: "*" });
        }
      }
      tokens.push(curr);
    }

    return tokens;
  }

  function toRPN(tokens) {
    const output = [];
    const stack = [];

    for (const token of tokens) {
      if (token.type === "number") {
        output.push(token);
      } else if (token.type === "fn" || token.type === "u_minus") {
        stack.push(token);
      } else if (token.type === "op") {
        const currOp = OPERATORS[token.value];
        while (stack.length > 0) {
          const top = stack[stack.length - 1];
          if (top.type === "u_minus") {
            if (currOp.assoc === "L" && currOp.prec <= 4) {
              output.push(stack.pop());
              continue;
            }
            break;
          }
          if (top.type === "fn") {
            output.push(stack.pop());
            continue;
          }
          if (top.type === "op") {
            const topOp = OPERATORS[top.value];
            const shouldPop =
              (currOp.assoc === "L" && currOp.prec <= topOp.prec) ||
              (currOp.assoc === "R" && currOp.prec < topOp.prec);
            if (shouldPop) {
              output.push(stack.pop());
              continue;
            }
          }
          break;
        }
        stack.push(token);
      } else if (token.type === "lparen") {
        stack.push(token);
      } else if (token.type === "rparen") {
        let foundLeft = false;
        while (stack.length > 0) {
          const top = stack.pop();
          if (top.type === "lparen") {
            foundLeft = true;
            break;
          }
          output.push(top);
        }
        if (!foundLeft) {
          throw new Error("Check parentheses");
        }
        if (stack.length > 0 && stack[stack.length - 1].type === "fn") {
          output.push(stack.pop());
        }
      }
    }

    while (stack.length > 0) {
      const top = stack.pop();
      if (top.type === "lparen" || top.type === "rparen") {
        throw new Error("Check parentheses");
      }
      output.push(top);
    }

    return output;
  }

  function applyTrig(fn, value, angleMode) {
    const rad = angleMode === "DEG" ? (value * Math.PI) / 180 : value;
    if (fn === "sin") {
      return Math.sin(rad);
    }
    if (fn === "cos") {
      return Math.cos(rad);
    }
    if (fn === "tan") {
      const cosVal = Math.cos(rad);
      if (Math.abs(cosVal) < 1e-12) {
        throw new Error("Undefined");
      }
      return Math.tan(rad);
    }
    return value;
  }

  function evaluateRPN(rpn, angleMode) {
    const stack = [];

    for (const token of rpn) {
      if (token.type === "number") {
        stack.push(token.value);
      } else if (token.type === "u_minus") {
        if (stack.length < 1) {
          throw new Error("Incomplete expression");
        }
        stack.push(-stack.pop());
      } else if (token.type === "fn") {
        if (stack.length < 1) {
          throw new Error("Incomplete expression");
        }
        const arg = stack.pop();
        let res;
        if (token.value === "sqrt") {
          if (arg < 0) {
            throw new Error("Invalid root");
          }
          res = Math.sqrt(arg);
        } else if (token.value === "log") {
          if (arg <= 0) {
            throw new Error("Invalid logarithm");
          }
          res = Math.log10(arg);
        } else {
          res = applyTrig(token.value, arg, angleMode);
        }
        stack.push(res);
      } else if (token.type === "op") {
        if (stack.length < 2) {
          throw new Error("Incomplete expression");
        }
        const b = stack.pop();
        const a = stack.pop();
        let res;
        switch (token.value) {
          case "+":
            res = a + b;
            break;
          case "-":
            res = a - b;
            break;
          case "*":
            res = a * b;
            break;
          case "/":
            if (b === 0) {
              throw new Error("Cannot divide by zero");
            }
            res = a / b;
            break;
          case "%":
            if (b === 0) {
              throw new Error("Cannot divide by zero");
            }
            res = a % b;
            break;
          case "^":
            res = Math.pow(a, b);
            break;
          default:
            throw new Error("Unsupported operator");
        }
        stack.push(res);
      }
    }

    if (stack.length !== 1 || !Number.isFinite(stack[0])) {
      throw new Error("Invalid expression");
    }

    return stack[0];
  }

  function safeEvaluate(rawExpression, angleMode = "DEG") {
    const tokens = tokenize(rawExpression);
    if (tokens.length === 0) {
      return null;
    }
    const rpn = toRPN(tokens);
    return evaluateRPN(rpn, angleMode);
  }

  function formatNumber(num) {
    if (!Number.isFinite(num)) {
      return "Error";
    }
    // Snap near-zero floating noise (e.g., sin(180°) -> 0)
    if (Math.abs(num) < 1e-12) {
      return "0";
    }
    const abs = Math.abs(num);
    if (abs >= 1e12 || abs < 1e-9) {
      return num
        .toExponential(8)
        .replace(/\.?0+e/, "e");
    }
    // Eliminate classic IEEE-754 artifacts like 0.1 + 0.2 = 0.30000000000000004
    const rounded = Number(num.toPrecision(12));
    return String(rounded);
  }

  /* 2. State & Local Storage
     -------------------------------------------------------------------------- */
  function loadHistory() {
    try {
      const raw = window.localStorage.getItem(HISTORY_KEY);
      if (!raw) {
        return [];
      }
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed)
        ? parsed.filter(
            (item) => item && typeof item.expr === "string" && typeof item.result === "string"
          )
        : [];
    } catch {
      return [];
    }
  }

  function saveHistory(items) {
    try {
      window.localStorage.setItem(HISTORY_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage quota / privacy mode errors
    }
  }

  function loadTheme() {
    try {
      const stored = window.localStorage.getItem(THEME_KEY);
      return stored === "light" ? "light" : "dark";
    } catch {
      return "dark";
    }
  }

  function saveTheme(theme) {
    try {
      window.localStorage.setItem(THEME_KEY, theme);
    } catch {
      // Ignore storage errors
    }
  }

  const state = {
    expression: "",
    lastResult: "0",
    justEvaluated: false,
    errorMessage: "",
    scientificOpen: false,
    angleMode: "DEG",
    theme: loadTheme(),
    history: loadHistory(),
    toastTimer: null
  };

  /* 3. Cached DOM References
     -------------------------------------------------------------------------- */
  const dom = {
    html: document.documentElement,
    calcCard: document.getElementById("calc-card"),
    expressionDisplay: document.getElementById("expression-display"),
    resultDisplay: document.getElementById("result-display"),
    previewDisplay: document.getElementById("preview-display"),
    modeIndicator: document.getElementById("mode-indicator"),
    scientificToggle: document.getElementById("scientific-toggle"),
    scientificPad: document.getElementById("scientific-pad"),
    angleToggle: document.getElementById("angle-toggle"),
    historyToggle: document.getElementById("history-toggle"),
    historyBadge: document.getElementById("history-count-badge"),
    historyPanel: document.getElementById("history-panel"),
    historyList: document.getElementById("history-list"),
    historyEmpty: document.getElementById("history-empty"),
    clearHistoryBtn: document.getElementById("clear-history"),
    themeToggle: document.getElementById("theme-toggle"),
    copyBtn: document.getElementById("copy-btn"),
    toast: document.getElementById("toast")
  };

  /* 4. UI Helpers
     -------------------------------------------------------------------------- */
  function showToast(message) {
    if (state.toastTimer) {
      window.clearTimeout(state.toastTimer);
    }
    dom.toast.textContent = message;
    dom.toast.hidden = false;
    window.requestAnimationFrame(() => {
      dom.toast.classList.add("is-visible");
    });

    state.toastTimer = window.setTimeout(() => {
      dom.toast.classList.remove("is-visible");
      window.setTimeout(() => {
        if (!dom.toast.classList.contains("is-visible")) {
          dom.toast.hidden = true;
        }
      }, 180);
    }, 1800);
  }

  function applyTheme(theme) {
    state.theme = theme;
    dom.html.setAttribute("data-theme", theme);
    dom.themeToggle.setAttribute(
      "aria-label",
      theme === "dark" ? "Switch to light theme" : "Switch to dark theme"
    );
    saveTheme(theme);
  }

  function applyResultSizeClass(text) {
    dom.resultDisplay.classList.remove("is-long", "is-xlong", "is-error");
    if (state.errorMessage) {
      dom.resultDisplay.classList.add("is-error");
      return;
    }
    if (text.length > 15) {
      dom.resultDisplay.classList.add("is-xlong");
    } else if (text.length > 10) {
      dom.resultDisplay.classList.add("is-long");
    }
  }

  function computeLivePreview(expr) {
    if (!expr) {
      return "";
    }
    // Only show preview when expression contains an operator or function call
    if (!/[+\-−×÷*/%^()]|sin|cos|tan|sqrt|log|π/.test(expr)) {
      return "";
    }
    try {
      const value = safeEvaluate(expr, state.angleMode);
      if (value === null) {
        return "";
      }
      const formatted = formatNumber(value);
      return formatted === expr ? "" : `= ${formatted}`;
    } catch {
      return "";
    }
  }

  function updateDisplay() {
    if (state.errorMessage) {
      dom.expressionDisplay.textContent = state.expression;
      dom.resultDisplay.textContent = state.errorMessage;
      dom.previewDisplay.textContent = "";
      applyResultSizeClass(state.errorMessage);
      return;
    }

    if (state.justEvaluated) {
      dom.expressionDisplay.textContent = `${state.expression} =`;
      dom.resultDisplay.textContent = state.lastResult;
      dom.previewDisplay.textContent = "";
      applyResultSizeClass(state.lastResult);
    } else {
      dom.expressionDisplay.textContent = "";
      const mainText = state.expression || "0";
      dom.resultDisplay.textContent = mainText;
      dom.previewDisplay.textContent = computeLivePreview(state.expression);
      applyResultSizeClass(mainText);
    }

    // Keep right edge visible on very long inputs
    dom.resultDisplay.scrollLeft = dom.resultDisplay.scrollWidth;
    dom.expressionDisplay.scrollLeft = dom.expressionDisplay.scrollWidth;
  }

  function renderHistory() {
    const hasItems = state.history.length > 0;
    dom.historyEmpty.hidden = hasItems;
    dom.historyList.hidden = !hasItems;
    dom.clearHistoryBtn.disabled = !hasItems;

    dom.historyBadge.textContent = String(state.history.length);
    dom.historyBadge.hidden = !hasItems;

    const fragment = document.createDocumentFragment();
    state.history.forEach((entry, index) => {
      const li = document.createElement("li");
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "history-item-btn";
      btn.dataset.historyIndex = String(index);
      btn.setAttribute("aria-label", `Reuse result ${entry.result} from ${entry.expr}`);

      const exprSpan = document.createElement("span");
      exprSpan.className = "history-expr";
      exprSpan.textContent = `${entry.expr} =`;

      const resSpan = document.createElement("span");
      resSpan.className = "history-res";
      resSpan.textContent = entry.result;

      btn.append(exprSpan, resSpan);
      li.appendChild(btn);
      fragment.appendChild(li);
    });

    dom.historyList.replaceChildren(fragment);
  }

  function addHistoryEntry(expr, result) {
    const next = [{ expr, result }, ...state.history.filter((h) => !(h.expr === expr && h.result === result))];
    state.history = next.slice(0, MAX_HISTORY);
    saveHistory(state.history);
    renderHistory();
  }

  /* 5. Calculator Input Actions
     -------------------------------------------------------------------------- */
  const DISPLAY_OPS = new Set(["+", "−", "×", "÷", "^"]);

  function clearErrorIfNeeded() {
    if (state.errorMessage) {
      state.errorMessage = "";
      state.expression = "";
    }
  }

  function appendValue(value) {
    clearErrorIfNeeded();
    if (state.justEvaluated) {
      state.expression = "";
      state.justEvaluated = false;
    }
    state.expression += value;
    updateDisplay();
  }

  function appendOperator(op) {
    clearErrorIfNeeded();
    if (state.justEvaluated) {
      state.expression = state.lastResult;
      state.justEvaluated = false;
    }
    if (!state.expression) {
      if (op === "−") {
        state.expression = "−";
        updateDisplay();
      }
      return;
    }
    const lastChar = state.expression[state.expression.length - 1];
    if (DISPLAY_OPS.has(lastChar)) {
      state.expression = state.expression.slice(0, -1) + op;
    } else if (lastChar !== "(" || op === "−") {
      state.expression += op;
    }
    updateDisplay();
  }

  function appendDecimal() {
    clearErrorIfNeeded();
    if (state.justEvaluated) {
      state.expression = "0.";
      state.justEvaluated = false;
      updateDisplay();
      return;
    }
    // Check only the current number chunk after the last operator/paren
    const parts = state.expression.split(/[+−×÷^()%]/);
    const currentNum = parts[parts.length - 1];
    if (currentNum.includes(".")) {
      return;
    }
    state.expression += currentNum === "" ? "0." : ".";
    updateDisplay();
  }

  function appendFunction(fnToken) {
    clearErrorIfNeeded();
    if (state.justEvaluated) {
      state.expression = `${fnToken}${state.lastResult})`;
      state.justEvaluated = false;
      updateDisplay();
      return;
    }
    state.expression += fnToken;
    updateDisplay();
  }

  function squareCurrent() {
    clearErrorIfNeeded();
    if (state.justEvaluated) {
      state.expression = `(${state.lastResult})^2`;
      state.justEvaluated = false;
    } else if (state.expression) {
      state.expression += "^2";
    } else {
      return;
    }
    updateDisplay();
  }

  function applyPercent() {
    clearErrorIfNeeded();
    const target = state.justEvaluated ? state.lastResult : state.expression;
    if (!target) {
      return;
    }
    // Convert trailing number into percentage (divided by 100)
    const match = target.match(/^(.*?)(\d*\.?\d+)$/);
    if (!match) {
      return;
    }
    const prefix = match[1];
    const num = Number(match[2]);
    if (!Number.isFinite(num)) {
      return;
    }
    state.expression = `${prefix}${formatNumber(num / 100)}`;
    state.justEvaluated = false;
    updateDisplay();
  }

  function toggleNegate() {
    clearErrorIfNeeded();
    if (state.justEvaluated) {
      if (state.lastResult === "0") {
        return;
      }
      state.expression = state.lastResult.startsWith("-")
        ? state.lastResult.slice(1)
        : `−${state.lastResult}`;
      state.justEvaluated = false;
      updateDisplay();
      return;
    }
    if (!state.expression) {
      state.expression = "−";
      updateDisplay();
      return;
    }
    // Flip sign on the whole expression if it's a single number, else wrap
    if (/^−?\d*\.?\d+$/.test(state.expression)) {
      state.expression = state.expression.startsWith("−")
        ? state.expression.slice(1)
        : `−${state.expression}`;
    } else if (state.expression.startsWith("−(") && state.expression.endsWith(")")) {
      state.expression = state.expression.slice(2, -1);
    } else {
      state.expression = `−(${state.expression})`;
    }
    updateDisplay();
  }

  function clearAll() {
    state.expression = "";
    state.lastResult = "0";
    state.justEvaluated = false;
    state.errorMessage = "";
    updateDisplay();
  }

  function backspace() {
    if (state.errorMessage || state.justEvaluated) {
      clearAll();
      return;
    }
    if (!state.expression) {
      return;
    }
    // Delete entire function token cleanly (e.g., "sin(" -> "")
    const fnMatch = state.expression.match(/(sin|cos|tan|sqrt|log)\($/);
    if (fnMatch) {
      state.expression = state.expression.slice(0, -fnMatch[0].length);
    } else {
      state.expression = state.expression.slice(0, -1);
    }
    updateDisplay();
  }

  function evaluateNow() {
    if (state.errorMessage) {
      clearAll();
      return;
    }
    if (!state.expression) {
      return;
    }
    try {
      const value = safeEvaluate(state.expression, state.angleMode);
      if (value === null) {
        return;
      }
      const formatted = formatNumber(value);
      const originalExpr = state.expression;
      state.lastResult = formatted;
      state.justEvaluated = true;
      state.errorMessage = "";
      addHistoryEntry(originalExpr, formatted);
      updateDisplay();
    } catch (error) {
      state.errorMessage = error instanceof Error ? error.message : "Invalid expression";
      state.justEvaluated = false;
      updateDisplay();
    }
  }

  function handleAction(action, value) {
    switch (action) {
      case "input":
        appendValue(value);
        break;
      case "const":
        appendValue(value);
        break;
      case "operator":
        appendOperator(value);
        break;
      case "decimal":
        appendDecimal();
        break;
      case "fn":
        appendFunction(value);
        break;
      case "square":
        squareCurrent();
        break;
      case "percent":
        applyPercent();
        break;
      case "negate":
        toggleNegate();
        break;
      case "clear":
        clearAll();
        break;
      case "backspace":
        backspace();
        break;
      case "equals":
        evaluateNow();
        break;
      default:
        break;
    }
  }

  function flashKeyVisual(dataKey) {
    const btn = dom.calcCard.querySelector(`[data-key="${CSS.escape(dataKey)}"]`);
    if (!btn) {
      return;
    }
    btn.classList.add("is-pressed");
    window.setTimeout(() => {
      btn.classList.remove("is-pressed");
    }, 120);
  }

  /* 6. Event Binding (Event Delegation)
     -------------------------------------------------------------------------- */
  function bindEvents() {
    // Delegate all keypad clicks (basic + scientific)
    dom.calcCard.addEventListener("click", (event) => {
      const key = event.target.closest("[data-action]");
      if (!key) {
        return;
      }
      handleAction(key.dataset.action, key.dataset.value || "");
      // Release focus after pointer clicks so a subsequent Enter/Space doesn't re-fire that button
      if (event.detail > 0) {
        key.blur();
      }
    });

    // Scientific toggle
    dom.scientificToggle.addEventListener("click", () => {
      state.scientificOpen = !state.scientificOpen;
      dom.scientificPad.hidden = !state.scientificOpen;
      dom.angleToggle.hidden = !state.scientificOpen;
      dom.scientificToggle.setAttribute("aria-pressed", String(state.scientificOpen));
      dom.modeIndicator.textContent = state.scientificOpen
        ? `SCIENTIFIC \u00B7 ${state.angleMode}`
        : "BASIC";
    });

    // DEG / RAD toggle
    dom.angleToggle.addEventListener("click", () => {
      state.angleMode = state.angleMode === "DEG" ? "RAD" : "DEG";
      dom.angleToggle.textContent = state.angleMode;
      dom.modeIndicator.textContent = `SCIENTIFIC \u00B7 ${state.angleMode}`;
      updateDisplay();
      showToast(`Angle mode: ${state.angleMode}`);
    });

    // Theme toggle
    dom.themeToggle.addEventListener("click", () => {
      const next = state.theme === "dark" ? "light" : "dark";
      applyTheme(next);
      showToast(next === "light" ? "Light theme enabled" : "Dark theme enabled");
    });

    // Mobile history drawer toggle
    dom.historyToggle.addEventListener("click", () => {
      const isOpen = dom.historyPanel.classList.toggle("is-open");
      dom.historyToggle.setAttribute("aria-expanded", String(isOpen));
    });

    // Reuse history item (event delegation)
    dom.historyList.addEventListener("click", (event) => {
      const btn = event.target.closest("[data-history-index]");
      if (!btn) {
        return;
      }
      const entry = state.history[Number(btn.dataset.historyIndex)];
      if (!entry) {
        return;
      }
      state.errorMessage = "";
      state.expression = entry.result;
      state.lastResult = entry.result;
      state.justEvaluated = false;
      updateDisplay();
      showToast(`Loaded ${entry.result}`);
    });

    // Clear history
    dom.clearHistoryBtn.addEventListener("click", () => {
      state.history = [];
      saveHistory(state.history);
      renderHistory();
      showToast("History cleared");
    });

    // Copy result to clipboard
    dom.copyBtn.addEventListener("click", async () => {
      const textToCopy = dom.resultDisplay.textContent || "0";
      if (state.errorMessage) {
        return;
      }
      try {
        await navigator.clipboard.writeText(textToCopy);
        showToast(`Copied "${textToCopy}"`);
      } catch {
        showToast("Clipboard unavailable");
      }
    });

    // Full Keyboard Support
    document.addEventListener("keydown", (event) => {
      if (event.ctrlKey || event.metaKey || event.altKey) {
        return;
      }

      const key = event.key;

      if (/^[0-9]$/.test(key)) {
        event.preventDefault();
        appendValue(key);
        flashKeyVisual(key);
      } else if (key === ".") {
        event.preventDefault();
        appendDecimal();
        flashKeyVisual(".");
      } else if (key === "+") {
        event.preventDefault();
        appendOperator("+");
        flashKeyVisual("+");
      } else if (key === "-") {
        event.preventDefault();
        appendOperator("−");
        flashKeyVisual("-");
      } else if (key === "*") {
        event.preventDefault();
        appendOperator("×");
        flashKeyVisual("*");
      } else if (key === "/") {
        event.preventDefault();
        appendOperator("÷");
        flashKeyVisual("/");
      } else if (key === "^") {
        event.preventDefault();
        appendOperator("^");
        flashKeyVisual("^");
      } else if (key === "%") {
        event.preventDefault();
        applyPercent();
        flashKeyVisual("%");
      } else if (key === "(" || key === ")") {
        event.preventDefault();
        appendValue(key);
        flashKeyVisual(key);
      } else if (key === "Enter" || key === "=") {
        const activeEl = document.activeElement;
        const isOutsideControl =
          key === "Enter" &&
          activeEl &&
          activeEl !== document.body &&
          activeEl !== document.documentElement &&
          !dom.calcCard.contains(activeEl);
        if (isOutsideControl) {
          return;
        }
        event.preventDefault();
        evaluateNow();
        flashKeyVisual("Enter");
      } else if (key === "Backspace") {
        event.preventDefault();
        backspace();
        flashKeyVisual("Backspace");
      } else if (key === "Escape") {
        event.preventDefault();
        clearAll();
        flashKeyVisual("Escape");
      }
    });
  }

  /* 7. Initialization
     -------------------------------------------------------------------------- */
  function init() {
    applyTheme(state.theme);
    renderHistory();
    updateDisplay();
    bindEvents();
  }

  init();
})();
