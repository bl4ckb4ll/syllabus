// Node.js, standard library. A curator assigns events before inspecting scores.
const fs = require("node:fs")
const path = require("node:path")
const assert = require("node:assert/strict")
function table(file) {
  const [head, ...lines] = fs.readFileSync(path.resolve(__dirname, file), "utf8")
    .trimEnd().split(/\r?\n/).map(line => line.split("\t"))
  const ids = new Set()
  return lines.map(cells => {
    assert.equal(cells.length, head.length, file)
    assert(cells.every(c => c.trim()), file)
    const row = Object.fromEntries(head.map((k,i) => [k,cells[i]]))
    if (row.id && file !== "accounts.tsv") {
      assert(!ids.has(row.id), "duplicate " + row.id)
      ids.add(row.id)
    }
    return row
  })
}
// New prompts and explanations also need a human overlap review.
for (const {file,sha256} of table("reviewed.tsv")) {
  const bytes = fs.readFileSync(path.resolve(__dirname,"..",file))
  assert.equal(require("node:crypto").createHash("sha256").update(bytes).digest("hex"),
    sha256,"review changed propositions in "+file)
}
const norm = s => s.normalize("NFKC").trim().toLowerCase().replace(/\s+/g," ")
const aliases = new Map([["u.s. congress","congress"],["cornell university","cornell"],
  ["university of north carolina","north carolina"],["the ithaca university","cornell"],
  ["johns hopkins university","johns hopkins"]])
const actor = s => aliases.get(norm(s)) || norm(s)
function compare(a,b) {
  // Neither a changed answer, name, wording, nor an alternate date proves novelty.
  if (norm(a.event) === norm(b.event)) {
    if (actor(a.participants) === actor(b.participants) && a.date === b.date) return "overlap"
    return "review"
  }
  return "distinct"
}
const index = new Map(table("events.tsv").map(r => [r.id,r]))
const known = new Map()
for (const file of ["facts.tsv","reserve.tsv","normal-schools.tsv"]) {
  for (const r of table("../"+file)) {
    assert(index.has(r.id) && !known.has(r.id), r.id)
    known.set(r.id,{...index.get(r.id),source:r.url,page:r.locator,claim:r.answer,
      question:r.q1 || r.question,split:file==="reserve.tsv" ? "reserve" : "development"})
  }
}
assert.equal(index.size,known.size)
assert.equal(known.size,101)
for (const file of ["transfer.tsv","controls.tsv","explain.tsv","general/lessons.tsv"]) {
  for (const r of table("../"+file)) {
    for (const id of (r.support || r.id).split(",")) {
      if (id !== "-") assert.equal(known.get(id)?.split,"development",file+" "+r.id)
    }
  }
}
const accounts = table("accounts.tsv")
assert.deepEqual(accounts.filter(r => r.id==="03e").map(r=>r.claim).sort(),["1797","1798"])
for (const a of accounts) assert(known.has(a.id))
const reserve = [...known.values()].filter(r => r.split==="reserve")
assert.equal(reserve.length,6)
function independent(rows,previous) {
  const seen = [...previous]
  assert(rows.length)
  for (const row of rows) {
    for (const old of seen) {
      const result = compare(old,row)
      assert(result==="distinct" && old.id!==row.id && norm(old.question)!==norm(row.question),
        old.id+" / "+row.id+" "+result)
    }
    seen.push(row)
  }
}
independent(reserve,[...known.values()].filter(r=>r.split==="development"))
const exam = table("exam.tsv")
assert.equal(exam.length,4)
independent(exam,known.values())
const cornell = known.get("08i")
const changed = {...cornell,id:"new",participants:"The Ithaca university",
  question:"Where did White permit choice of field while retaining a prescribed sequence?"}
assert.throws(()=>independent([changed],[cornell]),/overlap/)
assert.throws(()=>independent([{...changed,participants:"School X"}],[cornell]),/review/)
assert.equal(compare(known.get("08c"),known.get("08d")),"distinct")
assert.equal(compare(known.get("03c"),known.get("03d")),"review")
function score(rows,answers) {
  assert.equal(rows.length,answers.length)
  const byId = new Map(answers.map(r=>[r.id,r]))
  assert.equal(byId.size,answers.length)
  return rows.map(r=>{
    const a=byId.get(r.id)
    assert(a && ["0","1"].includes(a.explanation_credit) && a.explanation?.trim() && a.rationale?.trim() && a.reply?.trim(), r.id)
    return {id:r.id,recall:Number(norm(r.answer)===norm(a.reply)),explanation:Number(a.explanation_credit)}
  })
}
const sample = exam.slice(0,2)
assert.deepEqual(score(sample,sample.map((r,i)=>({id:r.id,reply:i?"wrong":r.answer,
  explanation_credit:String(i),explanation:"fixture",rationale:"fixture"}))).map(r=>[r.recall,r.explanation]),[[1,0],[0,1]])
if (process.argv[2]==="questions") {
  console.log("id\tquestion")
  for (const r of exam) console.log(r.id+"\t"+r.question)
} else if (process.argv[2]==="index") {
  console.log(JSON.stringify([...known.values()],null,2))
} else if (process.argv[2]) {
  console.log(JSON.stringify(score(exam,table(path.resolve(process.argv[2])))))
} else console.log("101 public events, 6 reserve, "+exam.length+" separate test items. Controls passed.")
