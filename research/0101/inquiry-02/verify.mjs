// Independent checks for these synthetic exports. Run with Node 24.
// Deliberately narrow CSV reader. The supplied numeric tables have no quoting.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {inquire} from '../../../control/lib/world/inquiry.js'

export function readDelivery(folder) {
  const file = name => readFileSync(new URL(folder+'/'+name+'.csv',import.meta.url),'utf8')
  function rows(name) {
    const [head,...lines]=file(name).trim().split(/\r?\n/)
    const keys=head.split(',')
    return lines.map(line=>{
      assert(!line.includes('"'))
      const values=line.split(',')
      assert.equal(values.length,keys.length)
      return Object.fromEntries(keys.map((k,i)=>{
        if(k==='month'||k==='order_type')return [k,values[i]]
        assert.match(values[i],/^\d+$/)
        return [k,Number(values[i])]
      }))
    })
  }
  const accounts=rows('accounts')
  const one=(table,month,type)=>{
    const items=table.filter(r=>r.month===month&&r.order_type===type)
    assert.equal(items.length,1,month+' missing or duplicated')
    return items[0]
  }
  const [sales,dispatch,payroll,service]=['sales','dispatch','payroll','service'].map(rows)
  assert.equal(sales.length,2*accounts.length)
  for(const t of [dispatch,payroll,service])assert.equal(t.length,accounts.length)
  return accounts.map((a,i)=>{
    const m=a.month
    assert.equal(m,'2026-'+String(i+1).padStart(2,'0'))
    const s=one(sales,m,'Single'),b=one(sales,m,'Bundle'),d=one(dispatch,m),p=one(payroll,m),c=one(service,m)
    const n=s.shipped+b.shipped
    assert.equal(n,d.orders_shipped)
    assert(d.dispatched_late<=n)
    assert.equal(d.outbound_freight,7*n)
    assert.equal(d.outbound_freight,a.outbound_freight)
    assert.equal(c.hardware_credits+c.late_dispatch_credits+c.other_credits,c.credits_issued)
    assert.equal(c.credits_issued,a.customer_credits)
    assert.equal(s.gross_sales+b.gross_sales,a.gross_sales)
    assert.equal(s.product_cost+b.product_cost,a.product_cost)
    assert.equal(d.handling_hours*60,s.shipped*8+b.shipped*32)
    assert.equal(p.regular_capacity_hours,1300)
    assert.equal(p.overtime_hours,Math.max(0,d.handling_hours-p.regular_capacity_hours))
    assert.equal(p.overtime_hours*42,p.overtime_cost)
    assert.equal(p.overtime_cost,a.overtime)
    const net=line=>line.gross_sales-line.product_cost-line.shipped*7
    assert.equal(net(s)+net(b)-c.credits_issued-p.overtime_cost,a.contribution)
    assert.equal(s.gross_sales,70*s.shipped)
    assert.equal(b.gross_sales,115*b.shipped)
    assert.equal(s.product_cost,42*s.shipped)
    assert.equal(b.product_cost,82*b.shipped)
    const source={...a,...p,...d,...c,singles:s.shipped,bundles:b.shipped,share:b.shipped/n}
    return { ...a, source, singles:s.shipped,bundles:b.shipped, singleNet:net(s),bundleNet:net(b),
      orders:n, late:d.dispatched_late,hours:d.handling_hours,otHours:p.overtime_hours,
      hardware:c.hardware_credits,delay:c.late_dispatch_credits,other:c.other_credits }
  })
}

export function comparison(prev,now) {
  // Independently reproduce the aggregate bridge, then calculate the labour
  // quotes using the shipped inquiry runtime and a second, direct calculation.
  const pair=(key,source)=>[prev[key],now[key],source]
  const study={
    synthetic:true,metric:'contribution',unit:'CAD',reported:pair('contribution','accounts'),
    inputs:{
      sales:pair('gross_sales','sales'),cost:pair('product_cost','sales'),
      freight:pair('outbound_freight','dispatch'),credits:pair('customer_credits','service'),
      hours:pair('hours','dispatch'),bundles:pair('bundles','sales'),
    },
    model:{initial:{savedMinutes:0,coverage:0,fee:0,overtime:0,contribution:0},steps:2,next:{
      overtime:['max',0,['-', ['-', 'hours', ['/', ['*','bundles','savedMinutes'],60]], ['+',1300,'coverage']]],
      contribution:['-', ['-', ['-', ['-', ['-', 'sales','cost'],'freight'],'credits'],['*','overtime',42]],'fee'],
    }},
    actions:{station:{savedMinutes:6,fee:5400},coverage:{coverage:240,fee:7200},both:{coverage:240,savedMinutes:6,fee:12600}},
  }
  const summary=inquire({study})
  assert.deepEqual(summary.reportedMinusModel,[0,0])
  const effects=inquire({study,view:'actions'}).effects
  assert.deepEqual(effects.map(r=>r.delta),[
    Math.min(now.otHours,now.bundles/10)*42-5400, Math.min(now.otHours,240)*42-7200,
    Math.min(now.otHours,now.bundles/10+240)*42-12600,
  ])
  const components=[now.singleNet-prev.singleNet,now.bundleNet-prev.bundleNet,
    prev.overtime-now.overtime,prev.customer_credits-now.customer_credits]
  assert.equal(components.reduce((s,x)=>s+x,0),summary.change)
  return {month:now.month,change:summary.change,components,effects}
}

if (import.meta.main) {
  const first=readDelivery('june'),next=readDelivery('july')
  assert.equal(first.length,6)
  assert.equal(next.length,7)
  assert.deepEqual(first,next.slice(0,6))
  const comparisons=next.slice(1).map((r,i)=>comparison(next[i],r))
  assert.deepEqual(comparisons.slice(-2).map(c=>[c.change,...c.effects.map(e=>e.delta)]),
    [[-8940,7200,2880,10080],[-25320,900,360,-5040]])
  if(process.argv.includes('--json'))console.log(JSON.stringify({months:next,comparisons}))
  else console.log('Both deliveries agree. Six monthly reconciliations and eighteen scenario checks passed.',comparisons.slice(-2))
}
