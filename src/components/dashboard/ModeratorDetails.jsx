'use client';
import {ListSkeleton} from '../ui/Loading';
import {useEffect,useState} from 'react';
import {getModeratorProfile} from '../../app/actions';
import {ProfileAvatar} from '../forms/ModeratorPhoto';
import {date,Status} from '../ui/UI';
export default function ModeratorDetails({id}) {
 const [profile,setProfile]=useState(null),[error,setError]=useState('');
 useEffect(()=>{let active=true;setProfile(null);setError('');getModeratorProfile(id).then(p=>{if(active)setProfile(p)}).catch(e=>{if(active)setError(e.message||'Unable to load moderator')});return()=>{active=false}},[id]);
 if(error)return <p role="alert" className="text-danger">{error}</p>;
 if(!profile||profile.id!==id)return <ListSkeleton rows={3} label="Loading moderator profile…"/>;
 return <div className="space-y-6"><div className="flex items-center gap-4 rounded-card border border-border bg-surface p-5 sm:p-7"><ProfileAvatar value={profile.photo}/><div><h3 className="text-lg font-semibold">{profile.name||'Moderator'}</h3><p className="text-secondary">{profile.designation||'Moderator'}</p><Status value={profile.status}/></div></div>{[['Personal Info',[['Full name',profile.name],['Email',profile.email],['Phone',profile.phone],['Address',profile.address]]],['Employment Info',[['Employee ID',profile.employee_id],['Designation',profile.designation]]],['Account Info',[['Username',profile.username],['Role','Moderator'],['Joined',profile.created_at?date(profile.created_at):'']]]].map(([title,fields])=><section key={title} className="rounded-xl bg-canvas p-5 sm:p-7 space-y-5"><h4 className="font-semibold">{title}</h4><dl className="grid sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-6">{fields.map(([label,value])=><div key={label} className="min-w-0"><dt className="text-xs text-secondary">{label}</dt><dd className="break-words">{value||'—'}</dd></div>)}</dl></section>)}</div>;
}
