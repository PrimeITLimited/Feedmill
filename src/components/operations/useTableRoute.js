'use client';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
export default function useTableRoute(prefix = '', { legacyBalanceFilter = false } = {}) {
  const router=useRouter(), pathname=usePathname(), params=useSearchParams();
  const key=name=>prefix?`${prefix}_${name}`:name;
  const rawPage=params.get(key('page')), rawLimit=params.get(key('limit'));
  const page=/^[1-9]\d*$/.test(rawPage||'')&&Number.isSafeInteger(Number(rawPage))?Number(rawPage):1;
  const limit=Number(rawLimit)>=5&&Number(rawLimit)<=100&&Number(rawLimit)%5===0?Number(rawLimit):5;
  const legacyFilter=params.get('filter');
  const status=params.get(key('filter'))||(legacyBalanceFilter&&['due','unadjusted'].includes(legacyFilter)?legacyFilter:'all');
  const sortBy=params.get(key('sort'))||'newest';
  function change(next, replace=false, size=limit, filter=status, sort=sortBy){
    const p=new URLSearchParams(window.location.search);
    p.set(key('page'),String(next));p.set(key('limit'),String(size));p.set(key('filter'),filter);p.set(key('sort'),sort);
    router[replace?'replace':'push'](`${pathname}?${p}`,{scroll:false});
  }
  function search(next) {
    const p=new URLSearchParams(window.location.search);
    p.set(key('search'),next); p.set(key('page'),'1');
    router.push(`${pathname}?${p}`,{scroll:false});
  }
  return {search,page,limit,status,sortBy,change,rawPage,rawLimit,customer:params.get('customer')||'',query:params.get(key('search'))||''};
}
