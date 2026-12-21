import base from './profile.json' with { type:'json' }
const terms: Record<string, RegExp>={
 Vue:/\bvue(?:\s*[23])?\b/i,React:/\breact\b(?!\s*native)/i,TypeScript:/\b(?:typescript|ts)\b/i,JavaScript:/\b(?:javascript|(?<!\.)js|es6)\b/i,
 'React Native':/react\s*native/i,'Node.js':/node\.?js/i,AI应用:/大模型|LLM|AI\s*(?:应用|开发|桌面|对话|产品|交互|助手|智能体)/i,流式响应:/流式|streaming|ndjson/i,
 组件库:/组件库|组件封装|组件化|封装组件/,工程化:/工程化|前端架构|工程架构/,可视化:/可视化|大屏/,性能优化:/性能优化|渲染优化|优化.{0,16}渲染|虚拟滚动/,跨端:/跨端|跨平台/,小程序:/小程序/,地图:/地图|GIS|地理信息/i,微前端:/微前端|qiankun/i,
 'Next.js':/next\.?js/i,'C++':/c\+\+/i,'Java':/\bjava\b/i,'Go':/\bgo(?:lang)?\b/i,'CSS':/css|样式/i,HTML:/html5?/i,
}
for(const k of 'Vite Pinia ECharts Canvas Electron MCP Cesium Mapbox WebSocket MQTT Expo SQLite RAG Agent Python Spring Docker Webpack Angular Flutter Three.js WebGL LangChain Nuxt Tailwind Redux GraphQL Unity Figma SSE Rust MySQL Redis Kotlin Swift TensorFlow PyTorch Kubernetes'.split(' '))terms[k]=new RegExp('\\b'+k.replace('.','\\.')+'(?:s)?\\b','i')
export const redact=(s:string)=>s.replace(/[\w.+-]+@[\w.-]+\.\w+|1[3-9]\d{9}|\d{17}[\dXx]|(?:微信号?|手机号|电话|姓名|地址)[:：]\s*\S+/g,'[已隐藏]')
// Explicit requirement labels take precedence over inherited section labels.
export function classify(text:string){
 const rank=new Map<string,number>()
 let section=2
 for(const line of text.split(/[\n。；;]/)){
  let level=section
  for(const piece of line.split(/[，,]|(?=但需|必须|无需|不要求|必备项)/)){
   if(/^(?:\s*[-*#\d.、]*\s*)(加分项|优先条件|优先考虑|bonus|nice to have)/i.test(piece))section=level=1
   if(/任职要求|岗位要求|必备项|硬性要求|基本要求|required skills/i.test(piece))section=level=2
   if(/必须|必需|要求掌握|需熟练|但需|精通/.test(piece))level=2
   const excluded=/无须掌握|可以不懂|无.{0,12}经验也可|无需|无须|不要求|不涉及|不需要|非必[需须]|不是必[需须]|不作要求|不做要求|不强制|无要求|不限制|not required/i.test(piece)
   const n=excluded?0:/优先|加分|更佳|为佳|可选|preferred/i.test(piece)?1:level
   for(const [k,re] of Object.entries(terms))if(re.test(piece))rank.set(k,Math.max(n,rank.get(k)??0))
  }
 }
 const keys=(n:number)=>Object.keys(terms).filter(k=>rank.get(k)===n)
 return {required:keys(2),bonus:keys(1),excluded:keys(0)}
}
export function highlights(line:string,keys:string[]){
 const lit=new Set<number>()
 for(const key of keys)for(const m of line.matchAll(new RegExp(terms[key].source,'gi'))){
  for(let i=m.index!;i<m.index!+m[0].length;i++)lit.add(i)
 }
 const chunks:{lit:boolean,text:string}[]=[]
 for(let i=0;i<line.length;i++){
  const flag=lit.has(i)
  if(chunks.at(-1)?.lit!==flag)chunks.push({lit:flag,text:''})
  chunks.at(-1)!.text+=line[i]
 }
 return chunks
}
export function compose(tone:string,base:string,experience:string,job:boolean){
 if(tone==='简洁')return job?'您好，'+experience+'方便聊聊岗位吗？':base.replace('我可以进一步介绍相关项目的具体实现。','').replace('我想结合职责综合考虑。','')
 if(tone==='自然')return base.replace(/^您好，/,'你好！').replace('对这个岗位很感兴趣，方便聊聊团队当前的重点项目和技术要求吗？','很想了解一下团队最近在做什么项目，方便聊聊吗？')
 return base
}
export function analyze(jd:string,cv:string,years:number,city:string,min:number){
 const {required,bonus,excluded}=classify(jd)
 const requested=[...required,...bonus]
 const points=(skills:string[])=>skills.reduce((total,k)=>total+(bonus.includes(k)?1:2),0)
 const rows=cv.split('\n').map(x=>x.replace(/[*#]/g,'').trim()).filter(x=>x.length>8&&!/构想阶段|计划学习|未掌握|不熟悉|未使用|没有使用|不会使用/.test(x))
 const hits=requested.filter(k=>rows.some(x=>terms[k].test(x))),missing=requested.filter(k=>!hits.includes(k))
 const evidence=[...new Set(hits.flatMap(k=>rows.filter(x=>terms[k].test(x)).sort((a,b)=>weight(b)-weight(a)).slice(0,3)))].sort((a,b)=>weight(b)-weight(a)).slice(0,3)
 function weight(x:string){return hits.filter(k=>terms[k].test(x)).length+Number(/实现|开发|负责|封装|实现|优化/.test(x))*1.5}
 const yr=jd.replace(/(?:无需|不要求|不限)[^，。；\n]{0,15}年(?:以上)?/g,'').match(/(\d{1,2})\s*(?:[-~至–]\s*\d{1,2})?\s*年(?:以上|及以上|经验|工作|开发|及|起|$|\s)/m)
 const pay=jd.match(/(\d{1,3})\s*k?\s*[-~至–]\s*(\d{1,3})\s*k/i)
 const loc=jd.match(/深圳|广州|北京|上海|杭州|成都|重庆|东莞|武汉|南京|苏州|西安|珠海|厦门|长沙|佛山|合肥|天津|青岛|大连|郑州|济南/)?.[0]
 const dims:[string,number,number][]=[]
 if(requested.length)dims.push(['技能 '+hits.length+'/'+requested.length,65,points(hits)/points(requested)])
 if(yr)dims.push(['年限 ≥'+yr[1]+' 年',15,Number(years>=+yr[1])])
 if(pay&&min)dims.push([pay[1]+'–'+pay[2]+'K',10,+pay[2]<min?0:+pay[1]>=min?1:.7])
 if(loc&&city)dims.push([loc,10,Number(city.includes(loc))])
 const score=requested.length?Math.round(100*dims.reduce((a,x)=>a+x[1]*x[2],0)/dims.reduce((a,x)=>a+x[1],0)):null
 let spec=hits.slice(0,4).join('、')
 const examples=[
 [/流式|AI应用|Electron/,/星屿/, '开发过星屿 AI 桌面应用，实现流式对话与中断内容保留'],
 [/ECharts|组件库|工程化/,/29 个自研组件/,'参与建设包含29个自研组件的UI库，负责构建与私有npm发布'],
 [/Canvas|性能优化|可视化/,/3,000\+ 条/,'用Canvas和虚拟滚动优化过3,000多条任务的甘特图'],
 [/地图|Mapbox|Cesium/,/3D Tiles/,'开发过地图轨迹回放和BIM模型定位功能']
 ] as const
 const example=cv===base?examples.find(([r,check])=>r.test(hits.join(' '))&&check.test(cv)):null
 const exp=example?'我有'+years+'年前端经验，'+example[2]+'。':spec?'我有'+years+'年前端经验，简历中有'+spec+'相关实践。':'我有'+years+'年前端开发经验。'
 const hello='您好，'+exp+'对这个岗位很感兴趣，方便聊聊团队当前的重点项目和技术要求吗？'
 return {required,bonus,excluded,hits,missing,evidence,dims,score,hello,exp}
}
export function reply(msg:string,a:ReturnType<typeof analyze>){
 let parts=[]
 if(/薪|待遇|预算|月收入/.test(msg))parts.push('方便介绍一下岗位的薪资结构、预算和绩效比例吗？我想结合职责综合考虑。')
 if(/到岗|在职|离职|入职/.test(msg))parts.push('具体到岗时间需要进一步确认，请问团队希望什么时候到岗？')
 if(/面试|约个|什么时候方便|明天|周[一二三四五六日]/.test(msg))parts.push('感谢邀请！请发一下可选时间、面试方式和预计时长，我核对后回复您。')
 if(/简历/.test(msg))parts.push('请问您希望重点了解哪一段项目经历？')
 if(a.hits.length)parts.push(a.exp+'我可以进一步介绍相关项目的具体实现。')
 if(a.missing.length)parts.push('关于'+a.missing.slice(0,3).join('、')+'，想先了解一下岗位需要的实践深度。')
 return '您好，'+(parts.join('')||'谢谢您的消息！方便介绍一下当前项目的主要业务、技术栈和岗位职责吗？')
}

