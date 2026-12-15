'use client';

import { Pencil, UserRound } from 'lucide-react';

import { dateTime, money } from '../ui/UI';

import { Card } from './DashboardPrimitives';
export function DealerAccountSummary({ user, stats, onEdit }) {
  const details = [
    [
      'Customer ID',
      user.dealer_code || user.mill_code || user.party_code || '—',
    ],
    [
      'Account type',
      user.role === 'mill'
        ? 'Mill'
        : user.role === 'dealer'
          ? 'Dealer'
          : user.role,
    ],
    ['Username', user.username],
    ['Email', user.email],
    ['Phone', user.phone],
    ['Address', user.address],
    ['Member since', dateTime(user.created_at)],
    ['Account status', user.status === 'active' ? 'Active' : user.status],
  ];
  return (
    <Card className="p-5 sm:p-6 mb-5">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div className="flex items-center gap-3 min-w-0">
          <span className="h-12 w-12 shrink-0 rounded-full bg-primary/15 dark:bg-primary/20 text-primary-text dark:text-primary-text flex items-center justify-center">
            <UserRound size={23} />
          </span>
          <div className="min-w-0">
            <h2 className="font-display text-lg font-semibold break-words">
              {user.name || 'Customer'}
            </h2>
            <p className="text-xs text-secondary dark:text-muted">
              Account information
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onEdit}
          className="text-xs font-semibold text-primary-text dark:text-primary-text flex items-center gap-1"
        >
          <Pencil size={14} /> Edit profile
        </button>
      </div>
      <dl className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-x-6 gap-y-4">
        {details.map(([label, value]) => (
          <div key={label} className="min-w-0">
            <dt className="text-xs text-secondary dark:text-muted">
              {label}
            </dt>
            <dd className="text-sm font-medium mt-1 break-words">
              {value || '—'}
            </dd>
          </div>
        ))}
      </dl>
      <dl className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-5 pt-4 border-t border-border/60 dark:border-white/10">
        {[
          ['Total invoiced', stats.sales],
          ['Available credit balance', stats.advance],
          ['Outstanding due', stats.due],
        ].map(([label, amount]) => (
          <div key={label} className="min-w-0">
            <dt className="text-xs text-secondary dark:text-muted">
              {label}
            </dt>
            <dd className="text-base font-semibold mt-1 break-words tabular-nums">
              {money(amount)}
            </dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}
