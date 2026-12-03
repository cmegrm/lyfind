const fs = require('fs'), vm = require('vm'), assert = require('assert');
const source = fs.readFileSync('static/app.js', 'utf8');
const summary = {dataset: {validationSummary: 'true'}, hidden: true, innerHTML: ''};
let invalid = [{id:'email-field',name:'email'}, {id:'password-field',name:'password'}];
const messages = {email:'Enter your email address.', password:'Enter your password.'};
const root = {
  dataset: {form:'switch-account'},
  querySelectorAll: () => invalid,
  querySelector: selector => selector === '.form-error' ? summary : {textContent: messages[selector.includes('email') ? 'email' : 'password']},
  elements: {namedItem: () => ({value:''})}
};
const context = vm.createContext({root, CSS:{escape:s=>s}, svg:()=>'', esc:s=>String(s).replaceAll('<','&lt;')});
vm.runInContext(source.slice(source.indexOf('function syncValidationSummary('), source.indexOf('function showFieldErrors(')), context);
vm.runInContext('syncValidationSummary(root)', context);
assert(!summary.hidden);
assert(summary.innerHTML.includes('href="#email-field"'));
assert(summary.innerHTML.includes('href="#password-field"'));
assert(summary.innerHTML.includes(messages.email));
assert(!summary.innerHTML.includes('saved in this form'));
root.dataset.form='register'; invalid=[invalid[0]];
vm.runInContext('syncValidationSummary(root)', context);
assert(summary.innerHTML.includes('Enter your email to continue'));
assert(!summary.innerHTML.includes('No verification code has been sent'));
// Changing a conditional choice must remove errors for its disabled field.
const disabledField = {id:'brand-field', name:'brand', disabled:true,
  removeAttribute: name => { disabledField.removed = name; }};
invalid = [disabledField];
vm.runInContext('syncValidationSummary(root)', context);
assert(summary.hidden);
assert.strictEqual(disabledField.removed, 'aria-invalid');
invalid=[];
vm.runInContext('syncValidationSummary(root)', context);
assert(summary.hidden);
// Hidden wizard pages still need validation at final submit; conditional
// sections remain excluded. Validation must never change required flags.
const wizard = {hidden:true, classList:{contains:n=>n==='wizard-step'}, parentElement:null};
const conditional = {hidden:true, classList:{contains:()=>false}, parentElement:wizard};
const category = {name:'category',type:'select-one',tagName:'SELECT',required:true,
  value:'',hidden:false,parentElement:wizard,validity:{valid:true},
  closest:()=>null,matches:()=>false};
const other = {...category,name:'place_other',parentElement:conditional};
const wizardRoot = {parentElement:null,querySelectorAll:()=>[category,other]};
const wizardContext = vm.createContext({wizardRoot, CSS:{escape:s=>s}});
vm.runInContext(source.slice(source.indexOf('function formProblems('), source.indexOf('function prepareForms(')), wizardContext);
assert.deepStrictEqual(JSON.parse(vm.runInContext('JSON.stringify(formProblems(wizardRoot))', wizardContext)), {});
const problems = JSON.parse(vm.runInContext('JSON.stringify(formProblems(wizardRoot, true))', wizardContext));
assert.strictEqual(problems.category,'Choose the kind of item.');
assert(!problems.place_other);
assert.strictEqual(category.required,true);
console.log('Feedback summary links, context, and clearing passed.');
