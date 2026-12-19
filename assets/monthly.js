// Monthly planning mode. The daily uploader and monthly data never share totals.
let pack = null,
  original,
  bundled,
  period = 12;
const names = [
  "Sales.csv",
  "Products.csv",
  "Fabrics.csv",
  "Assumed_arrivals.csv",
  "first_12_months.csv",
  "hm_2019_monthly.csv",
];
const unique = (a) => [...new Set(a)],
  days = (m) => new Date(Date.UTC(+m.slice(0, 4), +m.slice(5), 0)).getUTCDate();
const shift = (m, i) =>
  new Date(Date.UTC(+m.slice(0, 4), +m.slice(5) - 1 + i, 1))
    .toISOString()
    .slice(0, 7);
function check(ok, msg) {
  if (!ok) throw Error(msg);
}
function parsePack(files) {
  function read(i, cols, nums, fn) {
    let lines = files[names[i]].trim().split(/\r?\n/),
      split = (l) => l.split(",").map((v) => v.trim().replace(/^"|"$/g, ""));
    let header = split(lines.shift()),
      keys = cols.split(" "),
      index = keys.map((k) => header.indexOf(k));
    check(
      lines.length &&
        index.every((v) => v >= 0) &&
        unique(header).length === header.length,
      "Check columns in " + downloadName(i),
    );
    lines.forEach((line, j) => {
      if (!line.trim()) return;
      let a = split(line),
        r = {};
      check(
        a.length === header.length,
        downloadName(i) + " column count on row " + (j + 2),
      );
      keys.forEach((k, t) => {
        let v = a[index[t]];
        check(
          v && v.length < 100,
          downloadName(i) + " missing or invalid " + k + " on row " + (j + 2),
        );
        if (nums instanceof Set ? nums.has(k) : nums.includes(k)) {
          v = Number(v);
          check(
            Number.isFinite(v) && v >= 0 && v <= 1e9,
            downloadName(i) + " invalid " + k + " on row " + (j + 2),
          );
        }
        r[k] = v;
      });
      if (r.month)
        check(
          /^20\d\d-(0[1-9]|1[012])$/.test(r.month),
          "Expected YYYY-MM in " + downloadName(i),
        );
      fn(r);
    });
  }
  let fabrics = new Map(),
    items = new Map(),
    sales = [],
    arrivals = [],
    refs = [[], []],
    seen = new Set();
  read(
    2,
    "fabric_id family colour vendor inr_per_m minimum_m roll_m free_m",
    ["inr_per_m", "minimum_m", "roll_m", "free_m"],
    (r) => {
      check(
        !fabrics.has(r.fabric_id) && r.roll_m > 0,
        "Check fabric codes and roll lengths",
      );
      fabrics.set(r.fabric_id, r);
    },
  );
  read(
    1,
    "sku style_id fabric_id family colour fit waist_in price_inr net_m cutting_loss_fraction",
    ["waist_in", "price_inr", "net_m", "cutting_loss_fraction"],
    (r) => {
      let f = fabrics.get(r.fabric_id);
      check(
        !items.has(r.sku) &&
          f &&
          f.family === r.family &&
          f.colour === r.colour &&
          r.cutting_loss_fraction < 1 &&
          r.net_m > 0,
        "Check product and fabric mapping for " + r.sku,
      );
      items.set(r.sku, { ...r, hist: new Map(), stock: 0 });
    },
  );
  let counts = [
    "opening",
    "closing",
    "received",
    "sold",
    "returns",
    "requested",
  ];
  read(0, "month city channel sku " + counts.join(" "), counts, (r) => {
    let id = JSON.stringify([r.month, r.city, r.channel, r.sku]),
      p = items.get(r.sku);
    check(
      p &&
        !seen.has(id) &&
        counts.every((k) => Number.isInteger(r[k])) &&
        r.opening + r.received - r.sold === r.closing &&
        r.sold <= r.requested &&
        r.returns <= r.sold,
      "Check SKU, stock balance, duplicate rows or counts at " + id,
    );
    seen.add(id);
    p.hist.set(r.month, (p.hist.get(r.month) || 0) + r.sold);
    sales.push(r);
  });
  let dates = unique(sales.map((r) => r.month)).sort(),
    last = dates.at(-1);
  check(
    dates.length >= 6 && dates.every((m, i) => m === shift(dates[0], i)),
    "Provide at least six consecutive sales months.",
  );
  for (let r of sales)
    if (r.month === last) items.get(r.sku).stock += r.closing;
  let skus = [...items.keys()];
  check(
    skus.every((k) => items.get(k).hist.size === dates.length),
    "Include each SKU in every sales month. Use zero for months without sales.",
  );
  check(
    skus.every(
      (s) =>
        /^[a-zA-Z0-9_-]+$/.test(s) &&
        !Object.hasOwn(Object.prototype, s) &&
        s !== "month",
    ),
    "Use plain SKU codes.",
  );
  read(3, "month " + skus.join(" "), new Set(skus), (r) => arrivals.push(r));
  arrivals.sort((a, b) => a.month.localeCompare(b.month));
  check(
    arrivals.length === 6 &&
      arrivals.every(
        (r, i) =>
          r.month === shift(arrivals[0].month, i) &&
          r.month > last &&
          r.month <= shift(last, 7) &&
          dates.includes(shift(r.month, -12)) &&
          skus.every((s) => Number.isInteger(r[s])),
      ),
    "Use six consecutive future arrival months with sales for the same months last year.",
  );
  if (files[names[4]])
    read(
      4,
      "date fabric_id sold returns sales_equivalent_m",
      ["sold", "returns", "sales_equivalent_m"],
      (r) => refs[0].push(r),
    );
  if (files[names[5]])
    read(
      5,
      "month lines distinct_articles dates channel_1 channel_2",
      ["lines", "distinct_articles", "dates", "channel_1", "channel_2"],
      (r) => refs[1].push(r),
    );
  return { sales, items, fabrics, arrivals, refs, dates, last };
}
function setPack(v) {
  pack = v;
  period = Math.min(12, v.dates.length);
  for (let id of ["city", "channel", "fit", "waist_in"]) {
    let rows = ["city", "channel"].includes(id)
      ? v.sales
      : [...v.items.values()];
    $(id).innerHTML =
      '<option value="">All ' +
      { city: "cities", channel: "channels", fit: "fits", waist_in: "sizes" }[
        id
      ] +
      "</option>" +
      unique(rows.map((r) => r[id]))
        .sort()
        .map((k) => "<option>" + esc(String(k)) + "</option>")
        .join("");
  }
  $("controls").hidden = false;
  baseline = plan(0, 0);
  pack.downside = plan(0, 20);
  portfolio = unique([...v.items.values()].map((x) => x.family));
  aggregate();
  setupView();
}
function aggregate() {
  let { items, sales, dates, last } = pack,
    group = new Map();
  for (let r of sales) {
    let p = items.get(r.sku);
    if (
      ["city", "channel"].some((k) => $(k).value && $(k).value !== r[k]) ||
      ["fit", "waist_in"].some((k) => $(k).value && $(k).value != p[k])
    )
      continue;
    let k = p.family;
    if (!group.has(k))
      group.set(k, {
        name: k,
        stock: 0,
        units: dates.map(() => 0),
        money: dates.map(() => 0),
        req: dates.map(() => 0),
        ret: dates.map(() => 0),
        prices: [],
      });
    let g = group.get(k),
      i = dates.indexOf(r.month);
    g.units[i] += r.sold;
    g.money[i] += r.sold * p.price_inr;
    g.req[i] += r.requested;
    g.ret[i] += r.returns;
    if (!g.prices.includes(p.price_inr)) g.prices.push(p.price_inr);
    if (r.month === last) g.stock += r.closing;
  }
  if (!group.size) {
    alert("No records for this combination. Showing all locations and sizes.");
    setPack(pack);
    return;
  }
  data = [...group.values()];
  n = period;
  span = dates.length;
  init();
}
const elapsed = () => (pack ? sum(pack.dates.slice(-n).map(days)) : n);
function table(headers, rows) {
  return (
    '<div style="overflow:auto"><table><thead><tr>' +
    headers.map((h) => "<th>" + esc(h) + "</th>").join("") +
    "</tr></thead><tbody>" +
    rows
      .map(
        (row) =>
          "<tr>" +
          row.map((x) => "<td>" + esc(String(x)) + "</td>").join("") +
          "</tr>",
      )
      .join("") +
    "</tbody></table></div>"
  );
}
function reference() {
  const [a, b] = pack.refs;
  let html =
    "<p>These datasets cover separate periods. Neither contributes to the sales dashboard or buying plan.</p>";
  if (a.length)
    html +=
      "<h3>Fabric history · " +
      esc(a[0].date) +
      " to " +
      esc(a.at(-1).date) +
      "</h3>" +
      table(
        ["Fabric", "Sold", "Returns", "Equivalent m"],
        unique(a.map((r) => r.fabric_id)).map((id) => {
          let z = a.filter((r) => r.fabric_id === id);
          return [
            id,
            ...["sold", "returns", "sales_equivalent_m"].map((k) =>
              fmt(sum(z.map((r) => r[k]))),
            ),
          ];
        }),
      );
  if (b.length)
    html +=
      "<h3>H&M monthly reference</h3>" +
      table(
        ["Month", "Lines", "Articles", "Days", "Channel 1", "Channel 2"],
        b.map((r) => Object.values(r)),
      );
  openBox(
    "Reference data",
    html +
      (!a.length && !b.length
        ? "<p>No optional reference files uploaded.</p>"
        : ""),
  );
}
// Round ties to even at both stages, matching the planning notebook.
function even(x) {
  return x % 1 === 0.5 ? 2 * Math.round(x / 2) : Math.round(x);
}
function plan(growth, shortfall) {
  const { items, dates, fabrics, arrivals } = pack;
  let stock = new Map(),
    fabric = new Map(),
    rows = [],
    details = [];
  for (let [k, p] of items) stock.set(k, p.stock);
  for (let [k, f] of fabrics)
    fabric.set(k, { ...f, free: f.free_m, total: 0, cost: 0 });
  for (let a of arrivals) {
    let demand = 0,
      incoming = 0,
      make = 0,
      buy = 0,
      cost = 0;
    for (let f of fabric.values()) f.used = 0;
    for (let [k, p] of items) {
      let rate =
        sum(dates.slice(-6).map((m) => (p.hist.get(m) || 0) / days(m))) / 6;
      let prior = p.hist.get(shift(a.month, -12)) || 0;
      let base = even((80 * prior + 20 * even(rate * days(a.month))) / 100);
      let need = even((base * (100 + growth)) / 100),
        received = even((a[k] * (100 - shortfall)) / 100);
      let avail = stock.get(k) + received,
        newPairs = Math.max(0, need - avail);
      stock.set(k, avail + newPairs - need);
      fabric.get(p.fabric_id).used +=
        (newPairs * p.net_m) / (1 - p.cutting_loss_fraction);
      demand += need;
      incoming += received;
      make += newPairs;
      details.push([
        a.month,
        k,
        p.fabric_id,
        need,
        received,
        newPairs,
        stock.get(k),
      ]);
    }
    for (let f of fabric.values()) {
      let deficit = f.used - f.free;
      let m =
        deficit > 1e-8
          ? Math.ceil(Math.max(deficit, f.minimum_m) / f.roll_m) * f.roll_m
          : 0;
      f.free += m - f.used;
      f.total += m;
      f.cost += m * f.inr_per_m;
      buy += m;
      cost += m * f.inr_per_m;
    }
    rows.push([a.month, demand, incoming, make, buy, cost]);
  }
  return {
    rows,
    fabric: [...fabric.values()].sort((a, b) => b.total - a.total),
    details,
  };
}
function buying(shortfall=0) {
  openBox(
    "Six-month buying plan",
    "<p>All products and locations · " +
      pack.arrivals[0].month +
      " to " +
      pack.arrivals.at(-1).month +
      ". Opening stock equals the " +
      pack.last +
      ' closing balance. Gap-month deliveries offset sales. Check supplier dates before buying.</p><div class="scenarios"><button class=pill onclick="preset(0,0)">Base plan</button><button class=pill onclick="preset(0,20)">20% fewer arrivals</button><button class=pill onclick="preset(0,100)">No arrivals</button><button class=pill onclick="preset(20,0)">Optimistic (+20%)</button><button class=pill onclick="preset(-30,0)">Pessimistic (−30%)</button></div><div class="row sliders"><label>Demand change <output id=g></output><br><input type=range id=growth min=-30 max=50 value=0 oninput="replan()"></label><label>Arrival shortfall <output id=s></output><br><input type=range id=short min=0 max=100 value=0 oninput="replan()"></label></div><div id=plan></div>',
  );
  preset(0,shortfall);
}
function replan() {
  let g = +$("growth").value,
    s = +$("short").value;
  document.querySelectorAll('.scenarios button').forEach((b,i)=>{
    const [x,y]=[[0,0],[0,20],[0,100],[20,0],[-30,0]][i];
    b.classList.toggle('active',x===g&&y===s);
    b.setAttribute('aria-pressed',String(x===g&&y===s));
  });
  $("g").textContent = g + "%";
  $("s").textContent = s + "%";
  let { rows, fabric, details } = plan(g, s),
    totals = [1, 2, 3, 4, 5].map((i) => sum(rows.map((r) => r[i])));
  let view = rows
    .concat([["Total", ...totals]])
    .map(([m, d, a, q, b, c]) => [m, fmt(d), fmt(a), fmt(q), fmt(b), money(c)]);
  const dm=totals[3]-sum(baseline.rows.map(r=>r[4])), dc=totals[4]-sum(baseline.rows.map(r=>r[5]));
  const delta=(n,f)=>(n<0?"−":n>0?"+":"")+f(Math.abs(n));
  $("plan").innerHTML =
    "<h3>" +
    fmt(totals[3]) +
    " m of new fabric · " +
    money(totals[4]) +
    "</h3><p class=delta>" + (g||s?delta(dm,fmt)+" m and "+delta(dc,money)+" versus the base plan.":"Base plan with all scheduled pairs included.") + "</p>" +
    table(
      [
        "Month",
        "Forecast",
        "Planned arrivals",
        "Make",
        "Buy (m)",
        "Fabric cost",
      ],
      view,
    ) +
    "<p>Quantities are pairs unless marked in metres. Each SKU gets 80% of last year’s matching month and 20% of the last six months’ average daily rate scaled to the target month. Confirm incoming pairs with the supplier.</p><h3>Fabric by colour</h3>" +
    table(
      ["Code", "Family", "Colour", "Vendor", "Buy (m)", "Cost"],
      fabric.map((f) => [
        f.fabric_id,
        f.family,
        f.colour,
        f.vendor,
        fmt(f.total),
        money(f.cost),
      ]),
    ) +
    '<p>Cloth remaining after cutting carries forward. Orders include cutting loss, minimum quantities and full rolls.</p><button class="primary pill" id=export>Download SKU plan</button> <button class=pill id=orderfile>Download fabric order</button>';
  $("orderfile").onclick=()=>downloadRolls(fabric);
  $("export").onclick = () =>
    download(
      "sku_plan.csv",
      "month,sku,fabric_id,forecast,arrivals,make,closing\n" +
        details
          .map((row) =>
            row
              .map(
                (v) =>
                  '"' +
                  String(v)
                    .replace(/^[=+@-]/, "'" + "$&")
                    .replaceAll('"', '""') +
                  '"',
              )
              .join(","),
          )
          .join("\n"),
    );
}
function download(name, text) {
  let a = document.createElement("a"),
    url = URL.createObjectURL(new Blob([text], { type: "text/csv" }));
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
function downloadName(i) {return i===3?"Planned_arrivals.csv":names[i];}
function uploads() {
  openBox(
    "Choose your data",
    "<h3>Monthly planning files</h3><p>Select the first four CSVs together. The last two reference files are optional. Click a name to download a sample.</p>" +
      names
        .map(
          (k, i) =>
            '<button class="file" onclick="download(downloadName(' +
            i +
            "),bundled[names[" +
            i +
            ']])">↓ ' +
            downloadName(i) +
            "</button>",
        )
        .join("") +
      '<p><input aria-label="Monthly CSVs" type=file accept=".csv" multiple onchange="readPack(this.files)"></p><div id=msg class=negative></div><hr><h3>Single daily sales file</h3><p>Use the original format with date, product, price, units and stock. This mode uses a simple sales projection.</p><button class=pill onclick="upload()">Daily CSV</button> <button class="pill primary" onclick="setPack(original);document.querySelector(&quot;dialog&quot;).close()">Restore demo</button><p>Files are processed in this tab. Refreshing restores the monthly demo.</p>',
  );
}
async function readPack(list) {
  let msg = $("msg");
  try {
    let files = {};
    for (let f of list) {
      let name = f.name.toLowerCase()==="planned_arrivals.csv" ? names[3] : names.find((k) => k.toLowerCase() === f.name.toLowerCase());
      check(name && !files[name], "Use the exact sample filenames, once each.");
      check(f.size < 25000000, "Keep each file below 25 MB.");
      files[name] = await f.text();
    }
    for (let k of names.slice(0,4)) check(files[k],"Missing "+downloadName(names.indexOf(k)));
    let next = parsePack(files);
    setPack(next);
    $("modal").close();
  } catch (e) {
    msg.textContent = e.message;
  }
}
async function start() {
  try {
    let zipped = Uint8Array.from(atob("__PACK__"), (c) => c.charCodeAt(0));
    bundled = await new Response(
      new Blob([zipped]).stream().pipeThrough(new DecompressionStream("gzip")),
    ).json();
    original = parsePack(bundled);
    setPack(original);
  } catch (e) {
    $("summary").textContent = "Could not load the monthly demo. " + e.message;
  }
}
start();
