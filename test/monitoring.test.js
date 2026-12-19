import {test} from 'node:test'
import assert from 'node:assert/strict'
import {connection,duration,issue,summaryFaults,localTime} from '../src/ui/format.js'

test('an online machine can require investigation',()=>{
 const unit={is_online:true, run_status:'RUNNING',active_breakdown_count:1}
 assert.equal(connection(unit),'Online')
 assert.equal(issue(unit),true)
 assert.equal(summaryFaults([unit,{active_breakdown_count:2}]),3)
})
test('stale telemetry takes precedence over an offline flag',()=>{
 const unit={is_online:false, connectivity_status:'STALE'}
 assert.equal(connection(unit),'Stale')
 assert.equal(issue(unit),true)
 assert.equal(connection({}),'Unknown')
 assert.equal(localTime(null),'Unknown')
 assert.equal(issue({sync_status:'FAILED'}),true)
})
test('readable durations distinguish zero and unavailable data',()=>{
 assert.equal(duration(null),'—')
 assert.equal(duration(0),'0 sec')
 assert.equal(duration(1080),'18 min')
 assert.equal(duration(3607),'1 hr 7 sec')
})
