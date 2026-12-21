import { useContext, type ReactNode } from 'react';
import { Tabs, type TabsProps } from '@mui/material';
import AdminPageLayout, { type AdminPageLayoutProps } from '../shared/AdminPageLayout';
import { LabSessionContext } from './lab/session';
import { PageHeading } from './shared';

type Props = Pick<AdminPageLayoutProps, 'title' | 'actions' | 'tabs' | 'children'> & {
  caption?: string;
  notices?: ReactNode;
  legacyTabs?: Pick<TabsProps, 'variant' | 'scrollButtons' | 'sx'>;
};

export default function ServerPageLayout({ title, caption, actions, tabs, notices, legacyTabs, children }: Props) {
  const labSession = useContext(LabSessionContext);
  if (!labSession) return <>
    <PageHeading title={title} subtitle={caption} action={actions} />
    {notices}
    {tabs && <Tabs {...tabs} {...legacyTabs} />}
    {children}
  </>;
  return <AdminPageLayout title={title} caption={caption} actions={actions} tabs={tabs}>
    {notices}
    {children}
  </AdminPageLayout>;
}
