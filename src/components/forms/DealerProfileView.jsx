'use client';
import {useState} from 'react';
import {organizationFields,personFields,bankFields} from '../../lib/dealer-profile';
import {ProfileAvatar} from './ModeratorPhoto';
import {FormSection} from '../ui/ModalForm';
export default function DealerProfileView({profile}) {
 const [tab,setTab]=useState('organization');
 const p=profile||{}; const person=p[tab]||{};
 const details=(data,fields)=><dl className="grid sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-6">{fields.map(([k,label])=><div key={k} className="min-w-0"><dt className="text-xs text-secondary">{label}</dt><dd className="mt-1 font-medium break-words">{data?.[k]||'—'}</dd></div>)}</dl>;
 return <FormSection title="Customer profile" description="Registered organization and personal information"><div className="flex gap-2 overflow-x-auto">{['organization','owner','nominee','banking'].map(t=><button key={t} type="button" onClick={()=>setTab(t)} className={`rounded-lg px-4 py-2 capitalize whitespace-nowrap ${tab===t?'bg-primary text-on-primary':'bg-canvas'}`}>{t}</button>)}</div>{tab==='organization'?<section className="rounded-xl bg-canvas p-5 sm:p-7">{details(p.organization,organizationFields)}</section>:tab==='banking'?<div className="grid lg:grid-cols-2 gap-5">{['organization','owner','nominee'].map(k=><section key={k} className="bg-canvas rounded-xl p-5 space-y-4"><h4 className="capitalize font-semibold">{{organization:'Company Bank Information',owner:"Company Owner’s Bank Information",nominee:'Nominee Bank Information'}[k]}</h4>{details(p[k]?.bank,bankFields)}</section>)}</div>:<div className="rounded-xl bg-canvas p-5 sm:p-7 space-y-6"><div className="flex items-center gap-4"><ProfileAvatar value={person.photo}/><div><h4 className="text-lg font-semibold break-words">{person.name|| (tab==='owner'?'Company owner':'Nominee')}</h4><p className="text-secondary capitalize">{tab}</p></div></div>{details(person,[...personFields,...(tab==='nominee'?[['relationship','Relationship']]:[])])}</div>}</FormSection>;
}
