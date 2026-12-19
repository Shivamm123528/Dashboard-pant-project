// The sales filters affect fill and stock. The supply test always covers all SKUs.
function serviceMetrics(v, selected, monthsBack, filters) {
  const recent = v.dates.slice(-3), windowDays = sum(recent.map(days));
  const byLocation = new Map(), lost=new Map(), start=v.dates.at(-monthsBack);
  for (const row of v.sales) {
    if (row.month < start && !recent.includes(row.month)) continue;
    const product = v.items.get(row.sku);
    if (!selected.has(product.family) ||
        Object.entries(filters).some(([key,val])=>val && String(row[key] ?? product[key])!==val)) continue;
    if (row.month>=start && row.requested>row.sold)
      lost.set(row.sku,(lost.get(row.sku)||0)+row.requested-row.sold);
    if (!recent.includes(row.month)) continue;
    const key=JSON.stringify([row.city,row.channel,row.sku]);
    let units=byLocation.get(key);
    if (!units) byLocation.set(key,units={units:0,stock:0});
    units.units+=row.sold;
    if (row.month===v.last) units.stock=row.closing;
  }
  let stock=0, excess=0;
  for(const row of byLocation.values()){
    stock+=row.stock;
    excess+=Math.max(0,row.stock-30*row.units/windowDays);
  }
  const sold=sum([...selected.values()].map(m=>sum(m.units.slice(-monthsBack))));
  const requested=sum([...selected.values()].map(m=>sum(m.req.slice(-monthsBack))));
  const need=Math.ceil(requested*98/100);
  return {sold, requested, stock, excess, need, lost, gap:Math.max(0,need-sold),
          rate:requested?100*sold/requested:null, counter:stock?100*excess/stock:null};
}
function showTargets(range) {
  $('targets').hidden=!pack;
  $('caseName').textContent=pack===original?'The Pant Project  /  Simulated data':'Your data';
  if(!pack) return;
  let selected=new Map(active.map(r=>[data[r.i].name,r]));
  const filters=Object.fromEntries(['city','channel','fit','waist_in'].map(k=>[k,$(k).value]));
  const m=serviceMetrics(pack,selected,n,filters);
  const pt=x=>x==null?'—':x.toFixed(2)+'%';
  const value = m.rate==null?'No requests in this period':m.gap?fmt(m.gap)+' more immediate fills needed':'Target reached for this period';
  const extra=m.counter==null?'No closing stock':fmt(m.excess)+' of '+fmt(m.stock)+' pairs above 30 days of sales';
  const sumMetres=p=>sum(p.rows.map(r=>r[4]));
  const diff=sumMetres(pack.downside)-sumMetres(baseline);
  const choice=pack===original?'Pilot':'Reference';
  $('targets').innerHTML=
   '<button class="kpi" onclick="whyMetrics()"><span class="tagline">North Star · Immediate fill rate</span><div class="actual">'+pt(m.rate)+' <small>'+choice+' target ≥ 98%</small></div><span class="context">'+value+'</span></button>'+
   '<button class="kpi" onclick="whyMetrics()"><span class="tagline">Counter metric · Excess stock</span><div class="actual">'+pt(m.counter)+' <small>'+choice+' limit ≤ 17.18%</small></div><span class="context">'+extra+'</span></button>'+
   '<button class="kpi test" onclick="buying(20)"><span class="tagline">If 20% fewer pairs arrive <span aria-hidden="true">↗</span></span><div class="actual">'+(diff>=0?'+':'')+fmt(diff)+' m <small>All products</small></div><span class="context">Test the impact on fabric cost →</span></button>';
  pack.view={...m,range};
}
function whyMetrics(){
  const m=pack.view;
  const missed=[...m.lost].sort((a,b)=>b[1]-a[1]).slice(0,5).map(([sku,n])=>{
    let p=pack.items.get(sku);
    return [sku,p.family,p.colour,p.fit,p.waist_in,fmt(n)];
  });
  openBox('Availability and excess stock',
    '<h3>Immediate fill rate</h3><p>'+m.range+' · '+fmt(m.sold)+' pairs sold out of '+fmt(m.requested)+' requested. The 98% target requires '+fmt(m.need)+' immediate fills at this volume. The gap measures missed service, not extra production.</p>'+
    (missed.length ? '<h3>Where to check availability first</h3><p>Top variants by missed requests in this selection. Check local stock and transfer times before cutting more pairs.</p>'+table(['SKU','Family','Colour','Fit','Waist','Missed'],missed):'')+
    '<h3>Excess stock share</h3><p>At '+periodLabel(pack.last)+', '+fmt(m.excess)+' of '+fmt(m.stock)+' pairs exceed 30 days of recent sales. I calculate the excess for each SKU, city and channel before adding them up. The last three months set the daily rate, independent of the period selection.</p>'+
    '<p>The pilot proposes a 98% fill rate and a 17.18% excess stock limit. These are reference points for your own files. The sales filters apply to both metrics. The delivery test covers the whole business.</p>');
}
function preset(g,s){
  $('growth').value=g; $('short').value=s; replan();
}
function downloadRolls(fabric){
 const values=[['code','family','colour','vendor','order_m','cost_inr'],...fabric.map(f=>[f.fabric_id,f.family,f.colour,f.vendor,f.total,f.cost])];
 const csv=values.map(row=>row.map(x=>'"'+String(x).replace(/^[=+@-]/,"'$&").replaceAll('"','""')+'"').join(',')).join('\n');
 download('fabric_orders.csv',csv);
}
