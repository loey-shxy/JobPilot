chrome.sidePanel.setPanelBehavior({openPanelOnActionClick:true})
chrome.runtime.onInstalled.addListener(()=>{
 for(const [id,title] of [['jd','分析选中职位'],['chat','回复选中消息']])
 chrome.contextMenus.create({id,title,contexts:['selection'],documentUrlPatterns:['https://*.zhipin.com/*']})
})
chrome.contextMenus.onClicked.addListener((info,tab)=>{
 if(!tab || !info.selectionText)return
 chrome.sidePanel.open({windowId:tab.windowId})
 chrome.storage.session.set({['pick'+tab.windowId]:{tabId:tab.id,url:tab.url,time:Date.now(),kind:info.menuItemId,text:info.selectionText.slice(0,12000)}})
})
