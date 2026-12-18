import { chromium } from 'playwright'
import path from 'node:path'
import assert from 'node:assert/strict'
const dir=path.resolve('dist')
const ctx=await chromium.launchPersistentContext('',{channel:'chromium',headless:true,viewport:{width:390,height:830},args:['--disable-extensions-except='+dir,'--load-extension='+dir]})
try{
const sw=ctx.serviceWorkers()[0]||await ctx.waitForEvent('serviceworker',{timeout:5000})
const page=await ctx.newPage()
page.setDefaultTimeout(3500)
page.on('pageerror',e=>console.error(e.message))
await page.goto(new URL(sw.url()).origin.replace('null','chrome-extension://'+new URL(sw.url()).host)+'/index.html')
const click=text=>page.getByText(text,{exact:true}).click()
await click('试用示例')
await page.getByText('87 / 100').waitFor()
await page.screenshot({path:'preview.png',fullPage:true})
await click('聊天回复')
await page.locator('textarea').fill('有做过大模型流式响应吗？')
await click('生成回复建议 →')
assert.match(await page.locator('textarea').last().inputValue(),/星屿/)
await click('简历与设置')
await page.locator('input[type=number]').last().fill('22')
await click('保存设置')
await page.reload()
await page.getByText('深圳 · 22K 起').waitFor()
await click('简历与设置')
await page.locator('select').selectOption({label:'Ollama'})
await page.getByPlaceholder('填写服务中可用的模型名称').fill('test')
await click('保存设置')
await click('试用示例')
await page.route('http://127.0.0.1:11434/**',route=>route.fulfill({json:{choices:[{message:{content:'示例分析\n---\n您好，欢迎沟通。'}}]}}))
await click('AI 深度分析')
await page.evaluate(()=>{chrome.permissions.request=async()=>true})
await click('确认发送给模型')
await page.getByText('示例分析',{exact:true}).waitFor().catch(async e=>{console.log((await page.locator('body').innerText()).slice(-200));throw e})
assert.equal(await page.locator('textarea').last().inputValue(),'您好，欢迎沟通。')
console.log('Extension smoke passed')
}finally{await ctx.close()}



