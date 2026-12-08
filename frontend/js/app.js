'use strict';
(() => {
  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => [...document.querySelectorAll(selector)];
  const localDay = (delta = 0) => { const date = new Date(); date.setDate(date.getDate() + delta); const y=date.getFullYear(); const m=String(date.getMonth()+1).padStart(2,'0'); const d=String(date.getDate()).padStart(2,'0'); return `${y}-${m}-${d}`; };
  let tasks = [];
  const apiBase = (window.CAMPUSFLOW_API_BASE_URL || '').replace(/\/$/, '');
  let pending = 0;
  function setLoading(delta) {
    pending += delta;
    $('#networkLoader').hidden = pending === 0;
    $('#mainContent').setAttribute('aria-busy', String(pending > 0));
  }
  function networkError(message) {
    $('#networkMessage').textContent = message;
    $('#networkError').hidden = false;
    showToast(message, true);
  }
  async function api(path = '', options = {}) {
    setLoading(1);
    try {
    const response = await fetch(apiBase + '/api/tasks' + path, {
      ...options, headers: {'Content-Type': 'application/json', ...options.headers}
    });
    if (!response.ok) throw new Error('Ошибка сервера: ' + response.status);
    return response.status === 204 ? null : await response.json();
    } finally { setLoading(-1); }
  }
  async function loadTasks() {
    try { tasks = await api(); $('#networkError').hidden = true; render(); }
    catch (e) { networkError('Не удалось загрузить задачи. Проверьте подключение к интернету или серверу.'); }
  }
  const humanDate = (value) => { const d = new Date(`${value}T12:00:00`); return Number.isNaN(d.getTime()) ? value : new Intl.DateTimeFormat('ru-RU',{day:'numeric',month:'long'}).format(d); };
  const clear = (el) => { el.replaceChildren(); };
  const el = (tag,className,text) => {const node=document.createElement(tag);if(className)node.className=className;if(text!==undefined)node.textContent=text;return node;};
  const chipNames = {urgent:'Срочно',progress:'В работе',plan:'План',done:'Готово'};
  const makeCard = (task) => {
    const card=el('article',`task-card${task.done?' is-done':''}`);
    const check=el('input');check.type='checkbox';check.checked=task.done;check.setAttribute('aria-label',`Отметить выполнение: ${task.name}`);check.addEventListener('change',async()=>{
      check.disabled=true;
      try { const updated=await api('/'+task.id,{method:'PUT',body:JSON.stringify({...task,done:check.checked})}); tasks=tasks.map(t=>t.id===updated.id?updated:t);render();showToast(updated.done?'Задача выполнена':'Задача возвращена в работу'); }
      catch(e){check.checked=task.done;networkError('Не удалось обновить задачу. Проверьте подключение.');} finally{check.disabled=false;}
    });
    const info=el('div','task-text');info.append(el('strong','',task.name),el('small','',`${task.subject} • ${humanDate(task.date)}`));
    const kind=task.done?'done':task.priority;const chip=el('span',`chip ${kind}`,chipNames[kind]);
    const del=el('button','delete-task','×');del.type='button';del.title='Удалить задачу';del.setAttribute('aria-label','Удалить: '+task.name);
    del.addEventListener('click',async()=>{if(!confirm('Удалить задачу?'))return;del.disabled=true;try{await api('/'+task.id,{method:'DELETE'});tasks=tasks.filter(t=>t.id!==task.id);render();showToast('Задача удалена');}catch(e){networkError('Не удалось удалить задачу. Проверьте подключение.');del.disabled=false;}});
    card.append(check,info,chip,del);return card;
  };
  const populate = (selector,source,message='Задач пока нет') => {const container=$(selector);clear(container);if(!source.length){container.append(el('p','empty',message));return;}source.forEach(t=>container.append(makeCard(t)));};
  const render = () => {
    const active=tasks.filter(t=>!t.done).sort((a,b)=>a.date.localeCompare(b.date));
    const completed=tasks.filter(t=>t.done);
    $('#totalCount').textContent=tasks.length;$('#activeCount').textContent=active.length;$('#doneCount').textContent=completed.length;
    populate('#upcomingList',active.slice(0,3),'Все задания выполнены — отличный результат!');
    const query=$('#taskSearch').value.trim().toLocaleLowerCase('ru');
    const doneQuery=$('#doneSearch').value.trim().toLocaleLowerCase('ru');
    populate('#allTaskList',active.filter(t=>`${t.name} ${t.subject}`.toLocaleLowerCase('ru').includes(query)),'Ничего не найдено');
    populate('#completedList',completed.filter(t=>`${t.name} ${t.subject}`.toLocaleLowerCase('ru').includes(doneQuery)),'Выполненных задач пока нет');
    populate('#scheduleList',active,'Нет предстоящих задач');
    $('#taskCountHint').textContent=`${active.length} активных`;
  };
  const renderCalendar=()=>{
    const date=new Date(); const year=date.getFullYear(),month=date.getMonth();
    $('#calendarTitle').textContent=new Intl.DateTimeFormat('ru-RU',{month:'long',year:'numeric'}).format(date);
    const target=$('#calendar');clear(target);
    ['ПН','ВТ','СР','ЧТ','ПТ','СБ','ВС'].forEach(day=>target.append(el('span','day-name',day)));
    const first=(new Date(year,month,1).getDay()+6)%7;
    for(let i=0;i<first;i++)target.append(el('span'));
    const last=new Date(year,month+1,0).getDate();
    for(let day=1;day<=last;day++){target.append(el('span',`day${day===date.getDate()?' today':''}`,String(day)));}
  };
  const pages=['overview','tasks','schedule','completed','settings'];
  const navigate=(name)=>{const target=pages.includes(name)?name:'overview';pages.forEach(id=>{$(`#${id}`).hidden=id!==target;});$$('[data-nav]').forEach(link=>{const on=link.dataset.nav===target;link.classList.toggle('active',on);if(on)link.setAttribute('aria-current','page');else link.removeAttribute('aria-current');});$('#mobileHeading').textContent=({overview:'CampusFlow',tasks:'Мои задачи',schedule:'Расписание',completed:'Готово',settings:'Настройки'})[target];$('#fab').hidden=target==='settings';closeDrawer();window.scrollTo({top:0,behavior:'instant'});};
  $$('[data-nav]').forEach(link=>link.addEventListener('click',event=>{event.preventDefault();const page=link.dataset.nav;history.replaceState(null,'',`#${page}`);navigate(page);}));
  $$('[data-go]').forEach(button=>button.addEventListener('click',()=>{const page=button.dataset.go;history.replaceState(null,'',`#${page}`);navigate(page);}));
  window.addEventListener('hashchange',()=>navigate(location.hash.slice(1)));
  const drawer=$('#mobileDrawer'),overlay=$('#drawerOverlay'),toggle=$('#menuToggle');
  const openDrawer=()=>{overlay.hidden=false;drawer.classList.add('open');drawer.removeAttribute('inert');drawer.setAttribute('aria-hidden','false');toggle.setAttribute('aria-expanded','true');$('#closeDrawer').focus();};
  function closeDrawer(){drawer.classList.remove('open');drawer.setAttribute('aria-hidden','true');drawer.setAttribute('inert','');overlay.hidden=true;toggle.setAttribute('aria-expanded','false');}
  toggle.addEventListener('click',openDrawer);$('#closeDrawer').addEventListener('click',()=>{closeDrawer();toggle.focus();});overlay.addEventListener('click',closeDrawer);
  const dialog=$('#taskDialog'),form=$('#taskForm');
  const clearErrors=()=>{$$('.field-error').forEach(node=>node.textContent='');$$('[aria-invalid]').forEach(input=>input.removeAttribute('aria-invalid'));};
  const openForm=()=>{closeDrawer();clearErrors();form.reset();$('#taskDate').value=localDay(1);dialog.showModal();$('#taskName').focus();};
  $$('[data-open-form]').forEach(button=>button.addEventListener('click',openForm));
  const closeForm=()=>dialog.close();$('#closeDialog').addEventListener('click',closeForm);$('#cancelDialog').addEventListener('click',closeForm);
  dialog.addEventListener('click',event=>{if(event.target===dialog)closeForm();});
  const error=(id,message)=>{$(`#${id}`).setAttribute('aria-invalid','true');$(`#${({taskName:'name',taskSubject:'subject',taskDate:'date'})[id]}Error`).textContent=message;};
  form.addEventListener('submit',async event=>{
    event.preventDefault();clearErrors();let valid=true;
    const name=$('#taskName').value.trim(),subject=$('#taskSubject').value.trim(),date=$('#taskDate').value;
    if(name.length<3){error('taskName','Введите название минимум из 3 символов');valid=false;}
    if(subject.length<2){error('taskSubject','Укажите дисциплину');valid=false;}
    if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||Number.isNaN(new Date(`${date}T12:00:00`).getTime())){error('taskDate','Выберите корректную дату');valid=false;}
    if(!valid){form.querySelector('[aria-invalid="true"]').focus();return;}
    const submit=form.querySelector('[type=submit]');submit.disabled=true;
    try { const task=await api('',{method:'POST',body:JSON.stringify({name,subject,date,priority:$('#taskPriority').value,done:false})}); tasks.push(task);$('#networkError').hidden=true;render();closeForm();navigate('tasks');history.replaceState(null,'','#tasks');showToast('Задача сохранена в базе данных'); }
    catch(e){networkError('Не удалось сохранить задачу. Проверьте подключение и повторите отправку.');} finally{submit.disabled=false;}
  });
  $('#taskSearch').addEventListener('input',render);$('#doneSearch').addEventListener('input',render);
  $('#resetDemo').addEventListener('click',loadTasks);
  $('#retryLoad').addEventListener('click',loadTasks);
  window.addEventListener('online',loadTasks);
  let toastTimeout;
  function showToast(message,isError=false){const toast=$('#toast');toast.textContent=message;toast.classList.toggle('error-toast',isError);toast.classList.add('visible');window.clearTimeout(toastTimeout);toastTimeout=window.setTimeout(()=>toast.classList.remove('visible'),2600);}
  document.addEventListener('keydown',event=>{if(event.key==='Escape'&&drawer.classList.contains('open'))closeDrawer();});
  renderCalendar();render();navigate(location.hash.slice(1));loadTasks();
})();
