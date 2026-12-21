import {test} from 'node:test'
import assert from 'node:assert/strict'
import {analyze,reply,redact} from './engine.ts'
import cv from './profile.json' with {type:'json'}
const run=s=>analyze(s,cv,9,'深圳',20)
test('匹配与缺口',()=>{const a=run('深圳 25-35K 5年以上 Vue3、TypeScript、ECharts、组件库、微前端');assert.deepEqual(a.missing,['微前端']);assert.equal(a.score,87);assert.match(a.hello,/29个/);assert.ok(!a.hello.includes('微前端'))})
test('不足信息',()=>assert.equal(run('待遇面议').score,null))
test('AI 对话',()=>assert.match(run('LLM 大模型 流式响应').hello,/星屿/))
test('薪资及到岗不承诺',()=>assert.match(reply('薪资和到岗？',run('薪资和到岗？')),/需要进一步确认/))
test('无联系资料',()=>{assert.equal(cv,redact(cv));assert.doesNotMatch(cv,/石茜|万图|铭德|美匣/);assert.doesNotMatch(redact('13800000000 test@example.com'),/138|@/)})
test('自定义简历不沿用旧事实',()=>assert.doesNotMatch(analyze('Vue 组件库','参与Vue组件库开发与维护',3,'北京',10).hello,/29个/))
import {highlights,classify,compose} from './engine.ts'
test('主要要求、优先项与无需项分别处理',()=>{
 const a=run('必须掌握 Vue，React 优先，无需掌握 Python。加分项：Docker、Redis')
 assert.deepEqual(a.required,['Vue'])
 assert.deepEqual(a.bonus,['React','Docker','Redis'])
 assert.deepEqual(a.excluded,['Python'])
 assert.equal(a.score,60)
 assert.ok(!a.missing.includes('Python'))
 assert.deepEqual(classify('加分项：React\n必须掌握Vue').required,['Vue'])
})
test('高亮不改变简历正文',()=>{
 const parts=highlights('使用 Vue3 和 TS',['Vue','TypeScript'])
 assert.deepEqual(parts.filter(x=>x.lit).map(x=>x.text),['Vue3','TS'])
 assert.equal(parts.map(x=>x.text).join(''),'使用 Vue3 和 TS')
})
test('语气不引入到岗承诺',()=>{
 const text=reply('到岗时间',run('到岗时间'))
 for(const tone of ['专业','简洁','自然'])assert.match(compose(tone,text,'',false),/需要进一步确认/)
})
