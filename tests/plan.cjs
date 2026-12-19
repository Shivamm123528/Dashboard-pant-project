// Run from the repository root with Node 18+.
const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const source = fs.readFileSync('assets/monthly.js','utf8').replace(/start\(\);\s*$/, '');
const services = fs.readFileSync('assets/service.js','utf8');
const files = Object.fromEntries(fs.readdirSync('data').filter(n=>n.endsWith('.csv')).map(n=>[n,fs.readFileSync('data/'+n,'utf8')]));
const context = {files, assert, sum: xs=>xs.reduce((a,b)=>a+b,0)};
vm.runInNewContext(source+'\n'+services+`
pack=parsePack(files);
for(const [drop, qty, metres, spend] of [[0,36023,48150,16494000],[20,65064,91550,31549500],[100,184804,271000,93914000]]) {
  const result=plan(0,drop), total=i=>sum(result.rows.map(r=>r[i]));
  assert.equal(total(1),214449);
  assert.equal(total(3),qty);
  assert.equal(total(4),metres);
  assert.equal(total(5),spend);
  assert.equal(result.details.length,1512);
}
for(const [change,target,make,metres,cost] of [[20,257351,77825,110600,38151500],[-30,150101,22,0,0]]){
 const result = plan(change,0);
 for(const [index,value] of [[1,target],[3,make],[4,metres],[5,cost]])assert.equal(sum(result.rows.map(r=>r[index])),value);
}
assert.equal(plan(0,0).rows.map(r=>r[1]).join(','),'37229,35137,35348,35697,36716,34322');
const totals=new Map();
for(const r of pack.sales) {
  const f=pack.items.get(r.sku).family;
  if(!totals.has(f))totals.set(f,{units:Array(12).fill(0),req:Array(12).fill(0)});
  const i=pack.dates.indexOf(r.month);
  totals.get(f).units[i]+=r.sold;
  totals.get(f).req[i]+=r.requested;
}
const m=serviceMetrics(pack,totals,12,{});
assert.equal(m.rate.toFixed(2),'97.10');
assert.equal(m.counter.toFixed(2),'17.18');
assert.equal(m.gap,4163);
assert.equal(sum([...m.lost.values()]),13378);
`,context);
console.log('Forecast, delivery scenarios, fill rate, excess stock and missed requests passed.');
