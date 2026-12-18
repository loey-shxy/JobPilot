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
