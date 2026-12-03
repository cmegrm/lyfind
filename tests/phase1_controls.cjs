const fs = require('fs'), vm = require('vm'), assert = require('assert');
const source = fs.readFileSync('static/app.js', 'utf8');
let now = 10000000;
const storage = {};
const sessionStorage = {
  getItem: key => storage[key] || null,
  setItem: (key, value) => { storage[key] = value; sessionStorage[key] = value; },
  removeItem: key => { delete storage[key]; delete sessionStorage[key]; }
};
const context = vm.createContext({state:{user:{id:1}},sessionStorage,
  Date:{now:()=>now}, document:{addEventListener:()=>{}},window:{addEventListener:()=>{}},
  esc:String,toast:()=>{},clearFieldErrors:()=>{},Event:class {},
});
vm.runInContext(source.slice(source.indexOf('const draftFiles ='),source.indexOf('const esc =')),context);
vm.runInContext('draftNotice = () => {};',context);
const inputs = [
  {name:'description',value:'Blue bag',type:'text'},
  {name:'password',value:'never store me',type:'password'},
  {name:'private_details',value:'private ownership detail',type:'textarea'},
  {name:'photo_id',type:'file',files:[{name:'bag.jpg'}]},
  {name:'consent',type:'checkbox',checked:true},
  {name:'brand',value:'hidden brand',disabled:true,type:'text'}
];
const form = {dataset:{form:'lost',draftDirty:'true'},querySelectorAll:()=>inputs,
  querySelector:()=>null,elements:{namedItem:name=>inputs.find(i=>i.name===name)}};
context.form = form;
const run = code => vm.runInContext(code,context);
run('saveDraft(form)');
const key = run('draftKey(form)');
const stored = JSON.parse(storage[key]);
assert.equal(stored.values.description,'Blue bag');
assert(!stored.values.password && !stored.values.brand && !stored.values.consent);
assert(!storage[key].includes('private ownership detail'));
assert(!storage[key].includes('never store me'));
assert.deepEqual(stored.photoNames,['bag.jpg']);
assert.equal(run('readDraft(draftKey(form)).privateValues.private_details'),'private ownership detail');
run('state.user.id = 2');
assert.equal(run('readDraft(draftKey(form))'),null,'drafts cannot cross accounts');
run('state.user.id = 1; draftMemory.clear(); draftFiles.clear();');
assert.equal(run('readDraft(draftKey(form)).values.description'),'Blue bag');
assert.equal(run('readDraft(draftKey(form)).privateValues'),undefined);
now += 2*60*60*1000+1;
assert.equal(run('readDraft(draftKey(form))'),null,'expired drafts must be removed');
assert(!storage[key]);
run('saveDraft(form); discardDraft(form); saveDraft(form);');
assert(!storage[key],'discarded drafts must not reappear when closing');
form.dataset.draftDirty='true';
run('saveDraft(form); clearSessionDrafts();');
assert(!storage[key],'sign-out must clear persistent and in-memory drafts');
form.dataset.form='set-password';
assert.equal(run('draftKey(form)'),'', 'credential forms cannot create drafts');

// Upload progress uses actual transfer events and cleans up abort listeners.
let xhr, abortListener;
class FakeXHR {
  constructor(){xhr=this;this.upload={};}
  open(method,path){this.method=method;this.path=path;}
  setRequestHeader(){}
  send(body){this.body=body;}
  abort(){this.onabort();}
}
context.XMLHttpRequest=FakeXHR;
context.Response=class {constructor(text,{status}){this.text=text;this.status=status;}};
context.options={method:'POST',headers:{},body:'{}',signal:{
  aborted:false,addEventListener:(name,fn)=>{abortListener=fn;},
  removeEventListener:()=>{abortListener=null;}
}};
const progress=[];context.onProgress=n=>progress.push(n);
run(source.slice(source.indexOf('function sendUploadRequest('),source.indexOf('async function api(')));
(async()=>{
  const pending=run('sendUploadRequest("/api/uploads", options, onProgress)');
  xhr.upload.onprogress({lengthComputable:true,loaded:25,total:100});
  assert.deepEqual(progress,[25]);
  xhr.status=200;xhr.responseText='{"ok":true}';xhr.onload();
  assert.equal((await pending).status,200);assert.equal(abortListener,null);
  const failed=run('sendUploadRequest("/api/uploads", options, onProgress)');
  xhr.onerror();await assert.rejects(failed,/interrupted/);assert.equal(abortListener,null);
  const cancelled=run('sendUploadRequest("/api/uploads", options, onProgress)');
  abortListener();await assert.rejects(cancelled,/cancelled/);assert.equal(abortListener,null);
  console.log('Draft privacy, isolation, expiry, discard, and upload progress/retry checks passed.');
})().catch(error=>{console.error(error);process.exitCode=1;});
