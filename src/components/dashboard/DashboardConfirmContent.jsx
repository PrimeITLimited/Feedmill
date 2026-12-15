'use client';

import { Check as ActionCheck, ArrowLeft as ActionArrowLeft } from 'lucide-react';
import { Primary } from '../ui/UI';

export default function DashboardConfirmContent({ busy, modal, perform, setModal }) {
  return ((
            <div className="space-y-5">
              <p className="text-sm text-secondary dark:text-foreground/75">
                {modal.message}
              </p>
              <div className="flex gap-3">
                <Primary
                  type="button"
                  disabled={busy}
                  onClick={() => perform(modal.action)}
                ><ActionCheck size={16}/>
                  {busy ? 'Working...' : 'Confirm'}
                </Primary>
                <button
                  disabled={busy}
                  onClick={() => setModal(modal.back || null)}
                  className="btn-secondary"
                ><ActionArrowLeft size={16}/>
                  Go back
                </button>
              </div>
            </div>
          ));
}
