'use client';

import DealerProfileView from '../forms/DealerProfileView';
import { Moon, Sun } from 'lucide-react';

import { ProfileForm } from '../forms/Forms';

import { Card, SectionHeader } from './DashboardPrimitives';

export default function ProfileSection({ dark, data, done, theme }) {
  if(['dealer','mill'].includes(data.user.role))return <div className="space-y-5"><Card className="p-5"><SectionHeader title="My profile" subtitle="Your registered details are read-only. Contact administration for corrections."/><p className="font-semibold">{data.user.name} · {data.user.dealer_code}</p></Card><DealerProfileView profile={data.user.dealer_profile}/></div>;
  return ((
            <Card className="p-5 sm:p-8 max-w-2xl">
              <SectionHeader
                title="Edit profile"
                subtitle="Update your contact information and password. Your account ID cannot be changed."
              />
              <button
                type="button"
                onClick={theme}
                className="mb-5 flex items-center gap-2 text-xs font-semibold text-primary-text"
              >
                {dark ? <Sun size={16} /> : <Moon size={16} />} Switch to
                {dark ? 'light' : 'dark'} mode
              </button>
              <ProfileForm user={data.user} onDone={done} />
            </Card>
          ));
}
