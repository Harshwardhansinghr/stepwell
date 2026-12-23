const $ = s => document.querySelector(s);
const blank = {tasks: [], subs: [], grades: [], target: 75, focus: {}, dark: false};
let data = {...blank};
try { data = {...blank, ...JSON.parse(localStorage.getItem('semdesk'))}; } catch {}

const today = () => new Date().toLocaleDateString('en-CA');
const esc = t => t.replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const btn = (act, i, text) => `<button data-act="${act}" data-i="${i}">${text}</button>`;

function advice(s) {
  const t = data.target / 100;
  if (!s.total) return 'No classes marked yet';
  if (s.present / s.total < t) {
    const need = Math.ceil((t * s.total - s.present) / (1 - t) - 1e-9);
    return `Attend the next ${need} to recover`;
  }
  return `You can miss ${Math.floor(s.present / t - s.total + 1e-9)}`;
}
const isLow = s => s.total > 0 && s.present / s.total < data.target / 100;

function render() {
  data.tasks.sort((a, b) => a.done - b.done || a.due.localeCompare(b.due));
  $('#taskList').innerHTML = data.tasks.map((t, i) =>
    `<li class="${t.done ? 'done' : ''}"><span>${esc(t.title)}<br><small>Due ${t.due}${!t.done && t.due < today() ? ' (overdue)' : ''}</small></span>${btn('done', i, t.done ? 'Undo' : 'Done')}${btn('delTask', i, 'Delete')}</li>`).join('') || '<li>No tasks yet. Add your first one.</li>';
  $('#subList').innerHTML = data.subs.map((s, i) =>
    `<li class="${isLow(s) ? 'low' : ''}"><span><b>${esc(s.name)}</b> ${s.present}/${s.total} (${s.total ? Math.round(100 * s.present / s.total) : 0}%)<br><small>${advice(s)}</small></span>${btn('present', i, 'Present')}${btn('absent', i, 'Absent')}${btn('delSub', i, 'Delete')}</li>`).join('');
  $('#gradeList').innerHTML = data.grades.map((g, i) =>
    `<li><span>${esc(g.name)}: ${g.credits} credits, grade point ${g.point}</span>${btn('delGrade', i, 'Delete')}</li>`).join('');

  const pending = data.tasks.filter(t => !t.done);
  const credits = data.grades.reduce((n, g) => n + g.credits, 0);
  $('#sTasks').textContent = pending.length;
  $('#sLow').textContent = data.subs.filter(isLow).length;
  $('#sSgpa').textContent = credits ? (data.grades.reduce((n, g) => n + g.credits * g.point, 0) / credits).toFixed(2) : '–';
  $('#sFocus').textContent = data.focus[today()] || 0;
  $('#next').innerHTML = pending.slice(0, 3).map(t => `<li><span>${esc(t.title)}</span>${t.due}</li>`).join('') || '<li>Nothing pending.</li>';
  $('#target').value = data.target;
  document.body.classList.toggle('dark', data.dark);
  try { localStorage.setItem('semdesk', JSON.stringify(data)); } catch {}
}

function onSubmit(id, add) {
  $(id).onsubmit = e => {
    e.preventDefault();
    add(Object.fromEntries(new FormData(e.target)));
    e.target.reset();
    render();
  };
}
onSubmit('#taskForm', f => data.tasks.push({title: f.title, due: f.due, done: false}));
onSubmit('#subForm', f => data.subs.push({name: f.name, present: 0, total: 0}));
onSubmit('#gradeForm', f => data.grades.push({name: f.name, credits: +f.credits, point: +f.point}));

const actions = {
  done: i => data.tasks[i].done = !data.tasks[i].done,
  delTask: i => data.tasks.splice(i, 1),
  present: i => { data.subs[i].present++; data.subs[i].total++; },
  absent: i => data.subs[i].total++,
  delSub: i => data.subs.splice(i, 1),
  delGrade: i => data.grades.splice(i, 1)
};
document.addEventListener('click', e => {
  const {act, i} = e.target.dataset;
  if (act) { actions[act](+i); render(); }
});
$('#target').onchange = e => { data.target = Math.min(99, Math.max(1, +e.target.value || 75)); render(); };
$('#theme').onclick = () => { data.dark = !data.dark; render(); };

let timer, end, left = 1500;
const show = () => $('#clock').textContent = `${String(Math.floor(left / 60)).padStart(2, '0')}:${String(left % 60).padStart(2, '0')}`;
const stop = () => { clearInterval(timer); timer = null; $('#start').textContent = 'Start'; };
const reset = () => { stop(); left = Math.round(Math.min(180, Math.max(1, +$('#mins').value || 25)) * 60); show(); };
$('#reset').onclick = $('#mins').onchange = reset;
$('#start').onclick = () => {
  if (timer) return stop();
  if (!left) reset();
  end = Date.now() + left * 1000;
  $('#start').textContent = 'Pause';
  timer = setInterval(() => {
    left = Math.max(0, Math.round((end - Date.now()) / 1000));
    show();
    if (!left) { stop(); data.focus[today()] = (data.focus[today()] || 0) + 1; render(); $('#clock').textContent = 'Done!'; }
  }, 250);
};

function route() {
  const id = document.getElementById(location.hash.slice(1)) ? location.hash.slice(1) : 'home';
  document.querySelectorAll('section').forEach(s => s.classList.toggle('show', s.id === id));
  document.querySelectorAll('nav a').forEach(a => a.classList.toggle('on', a.hash === '#' + id));
}
addEventListener('hashchange', route);
route(); render();
