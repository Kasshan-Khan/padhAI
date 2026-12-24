// AI answers often contain LaTeX even when asked not to. This turns the common parts into
// readable text such as (a + b)/2 or x_{1}, which mathText then draws as real scripts.
const SYMBOLS = {
  alpha: 'α', beta: 'β', gamma: 'γ', delta: 'δ', epsilon: 'ε', varepsilon: 'ε', zeta: 'ζ', eta: 'η', theta: 'θ', kappa: 'κ', lambda: 'λ', mu: 'μ',
  nu: 'ν', xi: 'ξ', pi: 'π', rho: 'ρ', sigma: 'σ', tau: 'τ', phi: 'φ', varphi: 'φ', chi: 'χ', psi: 'ψ', omega: 'ω',
  Gamma: 'Γ', Delta: 'Δ', Theta: 'Θ', Lambda: 'Λ', Pi: 'Π', Sigma: 'Σ', Phi: 'Φ', Psi: 'Ψ', Omega: 'Ω',
  times: '×', cdot: '·', div: '÷', pm: '±', mp: '∓', leq: '≤', le: '≤', geq: '≥', ge: '≥', neq: '≠', ne: '≠', approx: '≈', equiv: '≡', sim: '∼',
  propto: '∝', infty: '∞', partial: '∂', nabla: '∇', sum: 'Σ', prod: 'Π', int: '∫', oint: '∮', to: '→', rightarrow: '→', leftarrow: '←',
  Rightarrow: '⇒', implies: '⇒', iff: '⇔', rightleftharpoons: '⇌', leftrightarrow: '↔', in: '∈', notin: '∉', subset: '⊂', cup: '∪', cap: '∩',
  forall: '∀', exists: '∃', angle: '∠', perp: '⊥', parallel: '∥', circ: '°', degree: '°', ldots: '…', dots: '…', cdots: '…', therefore: '∴', because: '∵',
  quad: ' ', qquad: '  ', hbar: 'ħ', ell: 'ℓ', prime: '′', mid: '|', vert: '|',
};

const simple = (part) => /^[\w.°′αβγδεθλμνπρστφωΔΩ²³]+(?:[_^](?:⟦[^⟦⟧]*⟧|\w))*$/.test(part.trim());
const group = (part) => (simple(part) ? part.trim() : `(${part.trim()})`);

// ⟦ ⟧ stand in for the braces of a finished script, so later steps leave them alone
const convert = (math) => {
  let s = math.trim();
  s = s.replace(/\\(?:left|right|big|Big|displaystyle|textstyle|limits|,|;|!|:)(?![a-zA-Z])/g, (m) => (/[,;:]$/.test(m) ? ' ' : ''));
  s = s.replace(/\\(?:text|mathrm|mathbf|mathit|operatorname|textbf|ce|vec|hat|bar|overline)\s*\{([^{}]*)\}/g, '$1');
  // Inside out, so nested fractions and roots work too
  for (let i = 0; i < 6; i += 1) {
    const before = s;
    s = s
      .replace(/([_^])\{([^{}]*)\}/g, (_, mark, body) => `${mark}⟦${body}⟧`)
      .replace(/\\[dt]?frac\s*\{([^{}]*)\}\s*\{([^{}]*)\}/g, (_, a, b) => `${group(a)}/${group(b)}`)
      .replace(/\\sqrt\s*\[([^\]]*)\]\s*\{([^{}]*)\}/g, (_, n, a) => `^⟦${n}⟧√${group(a)}`)
      .replace(/\\sqrt\s*\{([^{}]*)\}/g, (_, a) => `√${group(a)}`);
    if (s === before) break;
  }
  s = s.replace(/\^\s*\\circ/g, '°').replace(/\^⟦\s*\\circ\s*⟧/g, '°');
  s = s.replace(/\\([a-zA-Z]+)/g, (_, name) => SYMBOLS[name] ?? name);
  s = s.replace(/\\([{}%$#&_])/g, '$1').replace(/\\\\/g, ' ');
  s = s.replace(/([_^])([^\s⟦{}_^])/g, '$1⟦$2⟧');
  return s.replace(/⟦/g, '{').replace(/⟧/g, '}').replace(/Δ (?=\w)/g, 'Δ').replace(/ {2,}/g, ' ');
};

const looksLikeMath = (body) => /[\\^_=]/.test(body) || /^[a-zA-Z]$/.test(body.trim()) || /^[\w\s+\-*/().]+$/.test(body) && /[a-zA-Z]\s*[+\-*/]|[+\-*/]\s*[a-zA-Z]/.test(body);

const soften = (text) =>
  text
    .replace(/\$\$([\s\S]+?)\$\$/g, (_, body) => `\n\n${convert(body.replace(/\s*\n\s*/g, ' '))}\n\n`)
    .replace(/\\\[([\s\S]+?)\\\]/g, (_, body) => `\n\n${convert(body.replace(/\s*\n\s*/g, ' '))}\n\n`)
    .replace(/\\\((.+?)\\\)/g, (_, body) => convert(body))
    // A dollar sign before a digit or after a space is money, not maths
    .replace(/\$(?!\s)([^$\n]+?)(?<!\s)\$(?!\d)/g, (whole, body) => (looksLikeMath(body) ? convert(body) : whole));

// Code keeps its dollar signs and backslashes
export const softenLatex = (text = '') =>
  /[$\\]/.test(text)
    ? text.split(/(```[\s\S]*?(?:```|$)|`[^`\n]+`)/).map((part, i) => (i % 2 ? part : soften(part))).join('')
    : text;
