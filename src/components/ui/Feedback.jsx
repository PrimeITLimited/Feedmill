'use client';
import {Toaster,toast} from 'sonner';
import {useEffect,useState} from 'react';
export default function Feedback(){
 const [theme,setTheme]=useState('light');
 useEffect(()=>{const root=document.documentElement;const update=()=>setTheme(root.classList.contains('dark')?'dark':'light');update();const observer=new MutationObserver(update);observer.observe(root,{attributes:true,attributeFilter:['class']});return()=>observer.disconnect()},[]);
 useEffect(()=>{try{const text=sessionStorage.getItem('feedmill-feedback');if(text){sessionStorage.removeItem('feedmill-feedback');toast.success(text)}}catch{}},[]);
 return <Toaster theme={theme} richColors position="bottom-right" closeButton toastOptions={{style:{fontFamily:'inherit'}}}/>;
}
