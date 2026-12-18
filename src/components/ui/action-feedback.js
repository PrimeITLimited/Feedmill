'use client';
import {toast} from 'sonner';
export async function actionFeedback(fn,{loading='Saving…',success='Saved successfully',failure='Action could not be completed',reload=false}={}){
 const id=toast.loading(loading);
 try{
  const result=await fn();
  if(result?.error){toast.error(result.error,{id});return result;}
  toast.success(success,{id});
  if(reload)try{sessionStorage.setItem('feedmill-feedback',success)}catch{}
  return result;
 }catch(e){toast.error(failure,{id});return {error:failure};}
}
