'use client';

import { Modal } from '../ui/UI';
import FinancePaymentContent from './FinancePaymentContent';
import FinanceDispatchContent from './FinanceDispatchContent';
import FinanceCancelContent from './FinanceCancelContent';

export default function FinanceModal({ amount, balances, busy, detail, error, method, modal, parties, partyName, quantities, reason, reference, refundMode, run, setAmount, setMethod, setModal, setQuantities, setReason, setReference, setRefundMode }) {
  return (<Modal title={{payment:'Record verified payment',dispatch:'Create dispatch invoice',cancel:'Cancel undelivered goods'}[modal.type]} onClose={()=>setModal(null)} wide={modal.type==='dispatch'}>
      {error&&<p role="alert" className="text-danger text-sm mb-3">{error}</p>}
      {modal.type==='payment'&&<FinancePaymentContent amount={amount} balances={balances} busy={busy} method={method} modal={modal} partyName={partyName} reason={reason} reference={reference} refundMode={refundMode} run={run} setAmount={setAmount} setMethod={setMethod} setReason={setReason} setReference={setReference} setRefundMode={setRefundMode} />}
      {modal.type==='dispatch'&&<FinanceDispatchContent busy={busy} detail={detail} modal={modal} quantities={quantities} run={run} setQuantities={setQuantities} />}
      {modal.type==='cancel'&&<FinanceCancelContent busy={busy} modal={modal} reason={reason} run={run} setReason={setReason} />}
    </Modal>);
}
