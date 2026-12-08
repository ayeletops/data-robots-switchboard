/** Frame-free select menus; native selects retain form state and change events. */
export function enhanceSetupSelects(form){
 const controls=[];let opened=null;
 function close(restoreFocus=false){if(!opened)return;const current=opened;opened=null;current.list.hidden=true;current.button.setAttribute('aria-expanded','false');current.button.removeAttribute('aria-activedescendant');if(restoreFocus)current.button.focus();}
 for(const select of form.querySelectorAll('select')){
  const label=select.closest('label'),name=label.firstChild.textContent.trim(),wrap=document.createElement('div'),button=document.createElement('button'),list=document.createElement('div');
  wrap.className='setup-select';button.type='button';button.className='setup-select-trigger';button.setAttribute('role','combobox');button.setAttribute('aria-label',name);button.setAttribute('aria-haspopup','listbox');button.setAttribute('aria-expanded','false');button.setAttribute('aria-controls',select.id+'-options');
  list.className='setup-select-options';list.id=select.id+'-options';list.setAttribute('role','listbox');list.setAttribute('aria-label',name);list.hidden=true;
  select.hidden=true;select.tabIndex=-1;select.setAttribute('aria-hidden','true');select.after(wrap);wrap.append(button,list);
  const control={select,button,list,wrap,index:0};controls.push(control);
  function highlight(index){const options=[...select.options];if(!options.length)return;control.index=index;for(const [i,row] of [...list.children].entries())row.classList.toggle('is-active',i===index);button.setAttribute('aria-activedescendant',list.children[index].id);list.children[index].scrollIntoView({block:'nearest'});}
  function move(direction){const options=[...select.options];for(let offset=1;offset<=options.length;offset++){const index=(control.index+direction*offset+options.length)%options.length;if(!options[index].disabled){highlight(index);return;}}}
  function choose(index){const option=select.options[index];if(!option||option.disabled)return;select.value=option.value;select.dispatchEvent(new Event('change',{bubbles:true}));refresh();close(true);}
  function open(){close();opened=control;list.replaceChildren();for(const [index,option] of [...select.options].entries()){const row=document.createElement('div');row.id=`${list.id}-${index}`;row.setAttribute('role','option');row.setAttribute('aria-selected',String(option.selected));row.setAttribute('aria-disabled',String(option.disabled));row.textContent=option.textContent;row.addEventListener('click',()=>choose(index));list.append(row);}list.hidden=false;button.setAttribute('aria-expanded','true');const index=select.selectedIndex;highlight(index>=0?index:0);}
  button.addEventListener('click',()=>opened===control?close():open());
  button.addEventListener('keydown',event=>{
   if(event.key==='Tab'){close();return;}
   if(event.key==='Escape'&&opened===control){event.preventDefault();event.stopPropagation();close(true);return;}
   if(['ArrowDown','ArrowUp','Home','End','Enter',' '].includes(event.key)){event.preventDefault();if(opened!==control){open();return;}if(event.key==='ArrowDown')move(1);else if(event.key==='ArrowUp')move(-1);else if(event.key==='Enter'||event.key===' ')choose(control.index);else{const options=[...select.options],indexes=options.map((_,i)=>i).filter(i=>!options[i].disabled);if(indexes.length)highlight(event.key==='Home'?indexes[0]:indexes.at(-1));}return;}
   if(event.key.length===1&&!event.ctrlKey&&!event.metaKey){if(opened!==control)open();const index=[...select.options].findIndex(o=>!o.disabled&&o.textContent.toLocaleLowerCase().startsWith(event.key.toLocaleLowerCase()));if(index>=0)highlight(index);}
  });
  select.addEventListener('change',refresh);
 }
 function refresh(){for(const {select,button} of controls){const value=select.selectedOptions[0]?.textContent||'';if(button.textContent!==value)button.textContent=value;button.disabled=select.disabled;}}
 form.addEventListener('pointerdown',event=>{if(opened&&!opened.wrap.contains(event.target))close();});
 const dialog=form.closest('dialog');dialog.addEventListener('close',()=>close());dialog.addEventListener('cancel',event=>{if(opened){event.preventDefault();close(true);}});
 new MutationObserver(refresh).observe(form,{childList:true,subtree:true,attributes:true,attributeFilter:['disabled']});
 refresh();return {refresh,close};
}
