// Testes do ARA 427 — sem dependências: node tests/run-tests.js
// Carrega app.js de verdade num contexto vm com stub mínimo de DOM e
// localStorage em memória; exercita plano inicial, ordenação/recomendação,
// escape de HTML, criação de tarefa e o cronômetro de foco.
'use strict';
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
let passed = 0;
function ok(cond, msg) { assert.ok(cond, msg); passed++; console.log('ok -', msg); }
function eq(a, b, msg) { assert.strictEqual(String(a), String(b), `${msg} (esperado ${b}, veio ${a})`); passed++; console.log('ok -', msg); }

class El {
  constructor(name) {
    this.name = name; this.children = []; this.dataset = {}; this.style = {};
    this.innerHTML = ''; this.textContent = ''; this.value = '';
    this.hidden = false; this.checked = false; this._handlers = {};
    const classes = new Set();
    this.classList = {
      add: c => classes.add(c), remove: c => classes.delete(c),
      contains: c => classes.has(c),
      toggle: (c, force) => { if (force === undefined) force = !classes.has(c); force ? classes.add(c) : classes.delete(c); }
    };
  }
  appendChild(c) { this.children.push(c); return c; }
  addEventListener(ev, fn) { this._handlers[ev] = fn; }
  focus() {} reset() { this.resetCalled = true; }
  showModal() { this.open = true; } close() { this.open = false; }
  scrollIntoView() {}
  click() { if (this.onclick) this.onclick(); }
}

function loadApp(seed) {
  const store = new Map(Object.entries(seed || {}));
  const bySel = {};
  const filters = ['all', 'open', 'done'].map(f => { const e = new El('filter'); e.dataset.filter = f; return e; });
  const presets = [25, 15, 5].map(m => { const e = new El('preset'); e.dataset.minutes = String(m); return e; });
  let intervalCb = null;
  const documentStub = {
    querySelector: sel => bySel[sel] || (bySel[sel] = new El(sel)),
    querySelectorAll: sel => sel === '.filter' ? filters : sel === '.preset' ? presets : []
  };
  const sandbox = {
    document: documentStub, console, crypto: globalThis.crypto,
    localStorage: {
      getItem: k => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => store.set(k, String(v)),
      removeItem: k => store.delete(k)
    },
    confirm: () => true,
    setInterval: cb => { intervalCb = cb; return 1; },
    clearInterval: () => {}, setTimeout: () => 0, clearTimeout: () => {}
  };
  sandbox.window = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(fs.readFileSync(path.join(root, 'app.js'), 'utf8'), sandbox, { filename: 'app.js' });
  return { $: sel => documentStub.querySelector(sel), store, filters, presets, tick: () => intervalCb && intervalCb() };
}
const isoOffset = n => { const d = new Date(); d.setDate(d.getDate() + n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

// ---------- arquivos e privacidade ----------
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const js = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
for (const ref of ['styles.css', 'app.js', 'assets/ara427.webp'])
  ok(html.includes(ref) && fs.existsSync(path.join(root, ref)), `index.html referencia ${ref} existente`);
ok(!/(src|href)="https?:\/\//.test(html), 'nenhum recurso externo carregado pelo HTML');
ok(!/\bfetch\s*\(|XMLHttpRequest|WebSocket/.test(js), 'app.js não faz requisições de rede (plano 100% local)');
ok(js.includes("ara427.v1.tasks"), 'tarefas persistem na chave ara427.v1.tasks do localStorage');
const lic = fs.readFileSync(path.join(root, 'LICENSE'));
eq(lic.length, 1064, 'LICENSE MIT com 1064 bytes');
ok(lic.toString().includes('Copyright (c) 2026 allyxzs'), 'LICENSE em nome de allyxzs');
const readme = fs.readFileSync(path.join(root, 'README.md'), 'utf8');
ok(readme.indexOf('ara427-demo.gif') > -1 && readme.indexOf('ara427-demo.gif') < readme.indexOf('\n## '),
  'GIF de demonstração no topo do README');
const svg = fs.readFileSync(path.join(root, 'assets/grafico.svg'), 'utf8').trim();
ok((svg.startsWith('<svg') || svg.startsWith('<?xml')) && svg.endsWith('</svg>'), 'assets/grafico.svg é um SVG completo');

// ---------- plano inicial (sem dados salvos) ----------
{
  const { $, store } = loadApp();
  eq($('#open-count').textContent, 4, 'inicial: 4 tarefas abertas');
  eq($('#done-count').textContent, 1, 'inicial: 1 concluída hoje');
  eq($('#task-total').textContent, 5, 'inicial: 5 tarefas no plano');
  eq($('#progress-percent').textContent, '20%', 'inicial: progresso de 20%');
  eq($('#recommend-title').textContent, 'Comece pelo que mais importa.',
    'inicial: recomenda a tarefa alta de hoje');
  ok($('#task-list').innerHTML.includes('Revisar proposta do projeto'), 'inicial: lista renderiza as tarefas');
  eq(JSON.parse(store.get('ara427.v1.tasks')).length, 5, 'inicial: plano salvo no localStorage');
  eq($('#timer-display').innerHTML.replace(/<[^>]+>/g, ''), '25:00', 'inicial: cronômetro em 25:00');
}

// ---------- ordenação, recomendação e escape ----------
{
  const tasks = [
    { id: '1', title: 'Amanhã normal', category: 'Pessoal', priority: 'medium', due: isoOffset(1), done: false, created: 3 },
    { id: '2', title: 'Atrasada leve', category: 'Trabalho', priority: 'low', due: isoOffset(-2), done: false, created: 2 },
    { id: '3', title: '<script>alert(1)</script>', category: 'Estudo', priority: 'high', due: isoOffset(0), done: false, created: 1 },
    { id: '4', title: 'Já feita', category: 'Saúde', priority: 'low', due: isoOffset(0), done: true, created: 0, completed: isoOffset(0) }
  ];
  const { $ } = loadApp({ 'ara427.v1.tasks': JSON.stringify(tasks) });
  const list = $('#task-list').innerHTML;
  ok(list.indexOf('Atrasada leve') < list.indexOf('Amanhã normal'), 'ordenação: atrasada vem antes da de amanhã');
  ok(list.indexOf('Já feita') > list.indexOf('Amanhã normal'), 'ordenação: concluída vai para o fim');
  ok(list.includes('&lt;script&gt;') && !list.includes('<script>alert'), 'título com HTML é escapado (sem injeção)');
  eq($('#open-count').textContent, 3, 'semeado: 3 abertas');
  eq($('#progress-percent').textContent, '25%', 'semeado: progresso de 25%');
  eq($('#recommend-title').textContent, 'Vamos cuidar do que ficou pendente.',
    'semeado: recomendação prioriza a atrasada');
  ok($('#recommend-task').textContent.includes('Atrasada leve'), 'semeado: cartão mostra a tarefa recomendada');
}

// ---------- criar tarefa pelo formulário ----------
{
  const { $, store } = loadApp();
  $('#task-title').value = 'Ligar para o banco';
  $('#task-category').value = 'Pessoal';
  $('#task-priority').value = 'high';
  $('#task-due').value = isoOffset(0);
  $('#task-form')._handlers.submit({ preventDefault() {} });
  const saved = JSON.parse(store.get('ara427.v1.tasks'));
  eq(saved.length, 6, 'formulário: nova tarefa entra no plano salvo');
  ok(saved.some(t => t.title === 'Ligar para o banco' && t.priority === 'high'),
    'formulário: título e prioridade preservados');
  eq($('#open-count').textContent, 5, 'formulário: contador de abertas sobe para 5');
  ok($('#task-form').resetCalled, 'formulário: campos limpos após adicionar');
}

// ---------- cronômetro de foco ----------
{
  const { $, store, presets, tick } = loadApp();
  presets.find(p => p.dataset.minutes === '5').onclick();
  eq($('#timer-display').innerHTML.replace(/<[^>]+>/g, ''), '05:00', 'foco: preset de 5 min ajusta o relógio');
  $('#timer-start').onclick();
  for (let i = 0; i < 300; i++) tick();
  eq(store.get('ara427.focusMinutes'), '5', 'foco: sessão completa soma 5 minutos');
  eq(store.get('ara427.focusSessions'), '1', 'foco: sessão completa é contabilizada');
  eq($('#timer-display').innerHTML.replace(/<[^>]+>/g, ''), '05:00', 'foco: relógio reinicia após a sessão');
  eq($('#focus-minutes').textContent, 5, 'foco: painel mostra os minutos acumulados');
}

// ---------- plano vazio ----------
{
  const { $ } = loadApp({ 'ara427.v1.tasks': '[]' });
  eq($('#progress-percent').textContent, '0%', 'vazio: progresso 0%');
  eq($('#recommend-title').textContent, 'Seu próximo passo está esperando.', 'vazio: convite para começar');
  eq($('#empty-state').hidden, false, 'vazio: estado vazio visível');
}

console.log(`\nARA 427: ${passed} verificações passaram.`);
