'use server';
import {requireUser} from '../../lib/auth';
import {database} from '../../lib/db';
import {partyForUser} from '../../lib/erp-db';
import {readDailyFinancials} from '../../lib/daily-financial-report';
export async function dailyFinancialRows(end,period){
 const actor=await requireUser(['admin','moderator','dealer','mill']),db=await database();
 const partyId=['admin','moderator'].includes(actor.role)?null:(await partyForUser(actor)).id;
 try { return await readDailyFinancials(db,partyId,end,period); } catch (error) {
  if (error.message === 'Financial reporting has not been initialized.') return null;
  throw error;
 }
}
