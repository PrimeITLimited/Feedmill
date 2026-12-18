'use client';
import { useState, useId } from 'react';
import { money } from '../ui/UI';

import { useEffect } from 'react';
import { dailyFinancialRows } from '../../app/erp/daily-financials';
const todayKey=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Dhaka',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
export function BalanceChart({ admin, headline = 0, revision }) {
  const [period,setPeriod]=useState(7),[end,setEnd]=useState(todayKey),[active,setActive]=useState(null),[rows,setRows]=useState([]),[error,setError]=useState(''),[loading,setLoading]=useState(true);
  useEffect(()=>{let live=true;setLoading(true);setError('');setRows([]);dailyFinancialRows(end,period).then(r=>{if(live){if(r===null)setError('Financial reporting is not initialized. Run the daily financial seed script.');else setRows(r);}}).catch(()=>{if(live)setError('Financial reporting unavailable. Please try again or contact the administrator.');}).finally(()=>{if(live)setLoading(false);});return()=>{live=false;};},[end,period,headline,revision]);
  return <BalanceBarView
    headline={headline}
    headlineLabel={admin ? 'Sales revenue' : 'Credit'}
    controls={<><input type="date" aria-label="Ending date" max={todayKey()} value={end} onChange={e=>{if(e.target.value){setEnd(e.target.value);setActive(null);}}} className="rounded-lg border border-border bg-surface px-2 py-1.5 text-xs"/><select aria-label="Chart period" value={period} onChange={e => { setPeriod(Number(e.target.value)); setActive(null); }} className="rounded-lg border border-border bg-surface px-2 py-1.5 text-xs"><option value={7}>7d</option><option value={14}>14d</option></select></>}
    segments={financialSegments}
    rows={rows}
    active={active}
    setActive={setActive}
    minWidth={period===14?490:220}
    loading={loading}
    error={error}
    footnote="Relative to the largest daily combined value in this period. Receipts are daily; due and credit are closing balances (Bangladesh time). Credit means available global credit."
  />;
}

const financialSegments = [['advance', 'Credit', 'var(--color-highlight)'], ['paid', 'Recorded payments', 'var(--color-primary)'], ['due', 'Due', 'var(--color-chart)']];

// The same renderer is used by staff, customer and marketer overviews.
export function BalanceBarView({
  headline, headlineLabel, controls, segments, rows, active, setActive,
  minWidth, loading=false, error='', footnote, tickLabel=(row)=>[
    new Date(row.day+'T12:00:00Z').toLocaleDateString('en',{weekday:'short',timeZone:'Asia/Dhaka'}),
    row.day.slice(8)+'/'+row.day.slice(5,7)
  ],
}) {
  const chartId = useId();
  const selected = active ?? rows.length - 1;
  const maximum = Math.max(0, ...rows.map(row => row.total));
  const stripe = color => ({ backgroundColor: color, backgroundImage: 'repeating-linear-gradient(135deg, rgba(255,255,255,.25) 0 2px, transparent 2px 6px)' });
  return <div>
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0"><p className="text-3xl sm:text-4xl font-semibold tracking-tight break-words">{money(headline)}</p><p className="text-xs text-muted mt-1">{headlineLabel}</p></div>
      <div className="flex flex-wrap justify-end gap-2">{controls}</div>
    </div>
    <div className="flex flex-wrap justify-end gap-3 text-xs mt-4">{segments.map(([key,label,color]) => <span key={key} className="flex items-center gap-1"><span className="w-3 h-3 rounded-sm" style={stripe(color)}/>{label}</span>)}</div>
    {loading || error ? <p className="py-12 text-center text-sm text-muted">{loading?'Loading financial history…':error}</p> : <div className="flex gap-2 mt-5 overflow-x-auto">
      <div style={{height: 256}} className="relative w-10 shrink-0 text-right text-[10px] text-muted">{[100,75,50,25,0].map((v,i)=><span key={v} className="absolute right-0 -translate-y-1/2" style={{top:`${i*25}%`}}>{v}%</span>)}</div>
      <div className="flex-1" style={{minWidth}}>
        <div style={{height: 256, containerType: 'inline-size'}} className="relative flex gap-1 sm:gap-2">
          {[0,25,50,75,100].map(v=><div key={v} className="absolute inset-x-0 border-t border-border/70 pointer-events-none" style={{top:`${v}%`}}/>)}
          {rows.map((row,i)=>{
            const tooltipOnRight = i < rows.length / 2;
            const tooltipSpace = tooltipOnRight ? rows.length - i - 1 : i;
            const visible = segments.filter(([key]) => row[key] > 0);
            const plotHeight = 256;
            const height = maximum ? row.total / maximum * plotHeight : 0;
            const gap = visible.length > 1 ? Math.min(3, height / (visible.length * 3)) : 0;
            const usable = Math.max(0, height - gap * (visible.length - 1));
            return <button key={row.day} type="button" aria-label={[row.day,...segments.map(([key,label])=>label+" "+money(row[key]))].join(", ")} onMouseEnter={()=>setActive(i)} onMouseLeave={()=>setActive(null)} onFocus={()=>setActive(i)} onBlur={()=>setActive(null)} onClick={()=>setActive(i)} style={{height: 256, padding: 0, display: 'block'}} className="relative flex-1 min-w-0 h-full group focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary">
              <svg aria-hidden="true" width="100%" height="256" viewBox="0 0 64 256" preserveAspectRatio="none" style={{display: 'block', width: '100%', maxWidth: 64, height: 256, margin: '0 auto', overflow: 'hidden'}}>
                {visible.map(([key, label, color], index) => {
                  const h = usable * row[key] / row.total;
                  const y = plotHeight - height + visible.slice(0, index).reduce((sum, [previous]) => sum + usable * row[previous] / row.total + gap, 0);
                  return <g key={key}>
                    <defs><pattern id={`${chartId}-stripe-${i}-${key}`} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill={color}/><rect width="2" height="6" fill="white" opacity=".25"/></pattern></defs>
                    <rect x="0" y={y} width="64" height={h} rx={Math.min(5, h / 2)} fill={`url(#${chartId}-stripe-${i}-${key})`} opacity={selected===i?1:.42}/>
                  </g>;
                })}
              </svg>
              {active===i && <span role="tooltip" className={`absolute z-20 top-2 ${rows.length===1 ? 'left-1/2 -translate-x-1/2' : tooltipOnRight ? 'left-full ml-2' : 'right-full mr-2'} bg-surface shadow-float border border-border rounded-xl p-2 sm:p-3.5 text-xs text-left pointer-events-none`} style={{width: 'max-content', maxWidth: rows.length===1 ? "calc(100cqw - 8px)" : `calc(${tooltipSpace / rows.length * 100}cqw - 8px)`, overflowWrap: 'anywhere'}}><span className="block text-muted mb-2">{row.day} · Bangladesh</span>{segments.map(([key,label,color])=><span key={key} className="flex flex-wrap justify-between gap-x-3 gap-y-0.5 py-0.5"><span><span className="inline-block w-2 h-2 rounded-sm mr-1" style={{backgroundColor:color}}/>{label}</span><strong>{money(row[key])}</strong></span>)}</span>}
            </button>;
          })}
        </div>
        <div className="flex gap-1 sm:gap-2 mt-2">{rows.map((row,i)=><span key={row.day} className="flex-1 min-w-0 text-center text-[10px] text-muted"><span className="block">{tickLabel(row)[0]}</span><span className="block">{tickLabel(row)[1]}</span></span>)}</div>
      </div>
    </div>}
    <p className="text-[10px] text-muted mt-3">{footnote}</p>
  </div>;
}
