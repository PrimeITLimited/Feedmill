'use client';
import { useRef } from 'react';
import { UserRound, Upload } from 'lucide-react';
import { Spinner } from '../ui/Loading';
export function ProfileAvatar({ value, label='Profile picture' }) {
  return <div className="h-20 w-20 shrink-0 rounded-full bg-canvas border border-border flex items-center justify-center overflow-hidden">{value?<img src={value} alt={label} className="h-full w-full object-cover"/>:<UserRound size={32} className="text-secondary" aria-hidden="true"/>}</div>;
}
export default function ModeratorPhoto({ value, onChange, onError, busy, onReading, reading=false, persisted=false, label='Profile picture' }) {
  const input=useRef(null);
  return <div className="flex flex-wrap items-center gap-4 py-2"><ProfileAvatar value={value} label={label}/><div className="min-w-0 space-y-2"><p className="font-semibold">{label}</p><p className="text-xs text-secondary">JPEG, PNG or WebP · Max 250 KB{!persisted && ' · Preview only'}</p><div className="flex flex-wrap gap-2"><button type="button" className="btn-primary" disabled={busy} onClick={()=>input.current?.click()}>{reading?<Spinner/>:<Upload size={16}/>} {reading?'Reading photo…':'Upload photo'}</button>{value&&<button type="button" className="btn-secondary" disabled={busy} onClick={()=>onChange('')}>{persisted?'Remove photo':'Remove preview'}</button>}</div><input ref={input} className="hidden" type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={e=>{const f=e.target.files?.[0];e.target.value='';if(!f)return;if(f.size>250000||!['image/jpeg','image/png','image/webp'].includes(f.type)){onError('Select a JPEG, PNG or WebP under 250 KB');return;}const reader=new FileReader();onReading(true);reader.onload=()=>{onChange(reader.result);onError('');onReading(false)};reader.onerror=()=>{onError('Unable to read photo');onReading(false)};reader.readAsDataURL(f)}}/></div></div>;
}
