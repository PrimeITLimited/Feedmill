import { redirect } from 'next/navigation';
export default async function LegacyERP({params}) { const {section}=await params; redirect(({ledger:'ledger',invoices:'invoices',inventory:'inventory',reports:'reports'})[section] ? '/'+section : '/dashboard'); }
