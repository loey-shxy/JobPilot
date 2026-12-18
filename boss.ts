// Injected in the isolated world. Keep every runtime dependency inside this function.
export type Kind='jd'|'chat'
export type Snapshot={kind:Kind,target:string,job:string,text:string,latest:string,missing:string[],version:string}
export type Bound=Snapshot & {tab:number,doc:string}
export async function pageAction(kind:Kind,expected='',draft=''):Promise<{error:string}|Snapshot>{
 const fail=(error:string)=>({error})
 if(location.protocol!=='https:'||!/(^|\.)zhipin\.com$/i.test(location.hostname)||document.hidden)return fail('请切回 BOSS 直聘的当前页面')
 const visible=(el:HTMLElement)=>el.getClientRects().length>0&&getComputedStyle(el).visibility!=='hidden'&&!el.closest('[hidden],[aria-hidden="true"]')
 const all=(root:ParentNode,selector:string)=>Array.from(root.querySelectorAll<HTMLElement>(selector)).filter(visible)
 const value=(el?:HTMLElement)=>el?.innerText?.trim().replace(/[ \t]+/g,' ')||''
 const first=(root:ParentNode,...selectors:string[])=>{
  for(const sel of selectors){const text=value(all(root,sel).find(el=>!el.closest('.job-recommend,.recommend-list,.similar-job,.job-card-wrapper')));if(text)return text}
  return ''
 }
 const path=location.pathname
 const loading=(root:ParentNode)=>all(root,'[aria-busy=true],.loading-mask,.loading-wrap,.skeleton').length>0
 if(all(document,'.login-dialog,.login-register-card,.verify-dialog').length)return fail('请先完成登录或验证')
 if(kind==='jd'){
  const bodies=all(document,'.job-sec-text,.job-detail-section .job-detail-text,.job-sec .text,.job-detail-section .job-description-content,.job-detail-section .job-sec-content,.job-detail-section .job-desc,.job-detail .job-detail-text,.job-detail-body .job-detail-text,.job-description,.job-detail-content .job-detail-text,[data-job-description]')
   .filter(el=>!el.closest('.recommend-list,.job-recommend,.similar-job,.job-card-wrapper')&&value(el).length>=12)
  const described=bodies.filter(el=>/职位描述|岗位职责|职位详情|岗位要求/.test(first(el.closest('.job-sec,.job-detail-section')||el,'h3','h2','.title')))
  const unique=(described.length?described:bodies).filter(x=>!bodies.some(y=>x!==y&&x.contains(y)))
  if(unique.length!==1)return fail(unique.length?'存在多份职位正文，请打开独立详情':'未找到职位正文，请等待详情加载或使用选区')
  const body=unique[0]
  const standalone=path.includes('/job_detail/')
  let root:ParentNode|null=standalone?document:body.closest('.job-detail-box,.job-detail-container,.job-detail-panel,.job-detail-wrap,.job-detail-card,.job-detail-right,.job-detail-wrapper,.job-detail-box-wrap,.job-detail,.job-info-box,[data-job-detail]')
  if(!standalone){
   // The text and heading may be siblings in a split view. Never search the entire list.
   for(let e=body.parentElement;e&&e!==document.body;e=e.parentElement){
    if(e.querySelector('.job-card-wrapper,.job-list-box,.job-list'))break
    if(e.matches('.job-detail-box,.job-detail-container,.job-detail-panel,.job-detail-wrap,.job-detail-card,.job-detail-right,.job-detail-wrapper,.job-detail-box-wrap,.job-detail,.job-info-box,[data-job-detail]')&&first(e,'.job-name','.job-title','h1','.job-detail-header .name')){root=e;break}
   }
  }
  if(!root||loading(standalone?body.parentElement!:root))return fail('请等待当前职位详情加载完成')
  const title=first(root,'.job-banner h1','.job-detail-header .job-name','.job-header .job-name','.job-detail-header .name','.job-name','.job-title','h1').split('\n')[0]
  if(!title)return fail('无法确认职位名称，请打开独立详情或划选文本')
  const company=first(root,'.job-company-info .company-name','.company-info .company-name','.company-info .name','.company-info .company-text','.company-info a[title]','.company-info .company-logo a','.sider-company .company-info a','.company-name','.boss-info-attr .boss-company','.job-company-name')
  const salary=first(root,'.job-banner .salary','.job-salary','.salary','.salary-text')
  const meta=first(root,'.job-banner .text-city','.job-area','.job-location','.job-address','.job-city')
  const years=first(root,'.job-banner .text-experiece','.text-experience','.job-experience')
  const extra=first(root,'.job-banner .info-primary p','.job-detail-header .job-info','.job-require','.job-limit','.job-detail-header .job-label','.job-detail-header .job-tags','.job-tags','.job-info-primary','.job-header .job-info')
  const fields=[title,company,meta,years,salary,extra].filter(Boolean)
  const head=[...new Set(fields)].join(' · ')
  const text=(head+'\n'+value(body)).slice(0,12000)
  const missing=[!company&&'公司',!meta&&!/市|区|深圳|北京|上海|广州|杭州/.test(extra)&&'城市',!salary&&!/\d+k/i.test(head)&&'薪资',!years&&!/年|经验|应届/.test(head)&&'年限'].filter(Boolean) as string[]
  return {kind,target:[company,title].filter(Boolean).join(' · '),job:title,text,latest:'',missing,version:JSON.stringify([location.href,text])}
 }
 if(!/\/chat(?:\/|$)/.test(path))return fail('请打开 BOSS 直聘聊天页并选择一个会话')
 const read=()=>{
  const roots=all(document,'.chat-conversation,.conversation-container,.chat-conversation-box,.chat-window,[data-chat-conversation]')
  const panes=roots.filter(x=>!roots.some(y=>x!==y&&y.contains(x)))
  if(panes.length!==1||loading(panes[0]))return fail('无法确认唯一对话，请等待会话加载完成')
  const pane=panes[0]
  const header=all(pane,'.chat-conversation-header,.chat-user-info,.conversation-header,.chat-header,.chat-title,.chat-user,.chat-conversation-info,.chat-info-header,.chat-message-header,[data-chat-header]').find(e=>!e.closest('.message-item,.chat-list'))
  const active=all(document,'.chat-list .selected,.chat-list .active,.user-list .active,.chat-user-list .active,.user-item.selected,.user-item.active,.chat-list-item.selected')
  const name=header?first(header,'.user-name','.boss-name','.name','.nickname','[data-name]')||value(header).split('\n')[0]:''
  if(!name||name.length>100)return fail('无法核实招聘方，请使用选区生成草稿')
  const job=first(pane,'.chat-position .job-name','.job-info .job-name','.chat-job .job-name','.position-name','.job-title','.job-name','.chat-position')
  const company=first(header!,'.company-name','.company','.company-info')
  const target=[name,company,job].filter(Boolean).join(' · ')
  const selected=active[0]
  if(active.some(el=>!el.contains(selected)&&!selected.contains(el)))return fail('选中了多个会话，请核实当前对象')
  const selectedName=selected&&first(selected,'.user-name','.name','.boss-name')
  if(selectedName&&!name.includes(selectedName)&&!selectedName.includes(name))return fail('会话正在切换，请重新读取')
  const incoming='.item-friend,.message-received,.message-left,.message-item-left,.message-item.received,.message-item.left,[data-direction="incoming"],[data-role="recruiter"]'
  const outgoing='.item-myself,.item-me,.message-sent,.message-right,.message-item-right,.message-item.sent,.message-item.right,[data-direction="outgoing"],[data-role="self"]'
  const elements=all(pane,'.message-item,.chat-message-item,.message-row,'+incoming+','+outgoing)
  const elementSet=new Set(elements)
  const rows=elements.filter(x=>{
   for(let p=x.parentElement;p&&p!==pane;p=p.parentElement)if(elementSet.has(p))return false
   return true
  })
  const turns:string[]=[]
  let last='',lastId='',self=false,unknown=false
  for(const row of rows.slice(-20)){
   if(row.matches('.item-system,.message-system,.message-time,.system,.item-time')||row.querySelector('.system-msg,.message-system,.system-message,.message-time-only'))continue
   const has=(sel:string)=>row.matches(sel)||!!row.querySelector(sel)
   const me=has(outgoing),them=has(incoming)
   const text=first(row,'.message-content .text','.message-content .message-text','.message-content .message-content-text','.msg-content .text','.message-content-text','.message-text','.text-content','.message-content','.message-bubble','.bubble','.text')
   unknown=me===them||!text||has('.file-card,.image-message,.contact-card,.message-card,.job-card,.message-file,.message-image')||/交换微信|交换电话|发送了简历|已交换联系方式/.test(text)
   if(unknown)continue
   last=text.slice(-2000);self=me;lastId=row.getAttribute('data-id')||row.id||row.getAttribute('data-mid')||''
   turns.push((me?'我：':'招聘方：')+last)
  }
  if(unknown||!last)return fail('最新消息不是可确认的文本，请手动选择问题')
  if(self)return fail('最后一条消息由你发出，暂不生成重复回复')
  const text=turns.slice(-6).join('\n')
  const version=JSON.stringify([location.href,target,pane.getAttribute('data-conversation-id'),header?.getAttribute('data-uid'),selected?.getAttribute('data-id'),selected?.getAttribute('data-uid'),lastId,rows.length,text])
  return {pane,data:{kind,target,job,text,latest:last,missing:job?[]:['关联职位'],version} as Snapshot}
 }
 const current=read()
 if('error' in current)return current
 if(!draft)return current.data
 const editors=()=>all(current.pane,'textarea:not([disabled]):not([readonly]),[contenteditable="true"],[contenteditable="plaintext-only"]').filter(el=>!el.closest('.message-item,.chat-search,.search-box,[aria-disabled=true]'))
 const list=editors()
 if(list.length!==1||!list[0].closest('.chat-input,.chat-editor,.chat-input-box,.message-editor,.chat-footer,.chat-conversation-footer,.chat-input-area,.input-area,.editor-container,#chat-input,#chat-input-box,[role=textbox],[data-chat-input]'))return fail('未找到唯一聊天输入框，已保留草稿')
 const el=list[0]
 const content=()=>el instanceof HTMLTextAreaElement?el.value:el.innerText
 const valid=()=>!document.hidden&&editors().length===1&&editors()[0]===el&&(()=>{const v=read();return 'data' in v&&v.data.version===expected})()
 if(!valid())return fail('会话或消息已变化，请重新生成')
 if(!draft.trim()||draft.length>3000|| (el instanceof HTMLTextAreaElement&&el.maxLength>=0&&draft.length>el.maxLength))return fail('请检查草稿长度')
 const occupied=()=>content().trim()||el.textContent?.trim()&&!(el instanceof HTMLTextAreaElement)||el.querySelector('img,video,audio,[contenteditable=false],a')
 if(occupied())return fail('输入框已有内容，未覆盖。请先自行处理原文')
 // No clicks, keyboard events, clipboard or form submission.
 if(el instanceof HTMLTextAreaElement)Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value')!.set!.call(el,draft)
 else el.textContent=draft
 el.dispatchEvent(new InputEvent('input',{bubbles:true,inputType:'insertText',data:draft}))
 await new Promise(resolve=>setTimeout(resolve,250))
 if(!valid()||content().trim()!==draft.trim())return fail('网页未保持一致的草稿内容，请核对聊天框，勿重复填入')
 return current.data
}
