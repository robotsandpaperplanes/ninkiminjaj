import { useLayoutEffect, useRef, useState } from 'react';
import { AdminSidebar } from '../admin-ui/navigation';
import type { OnPremSection } from '../app/routes';
import { onPremSidebarGroups, onPremSidebarItemId, type SidebarAddAction } from '../app/sidebar-models';
import { NavigationIcon, sidebarNavSx, sidebarNavWithoutScrollbarSx } from '../app/sidebar-ui';
import { navigationChevron, onPremNavigation } from './navigation';
import { useProductInstallation } from './ProductInstallation';

type Props = {
  lab?: boolean;
  organizationName: string;
  activeSection: OnPremSection;
  onNavigate: (section: OnPremSection) => void;
  addAccount: SidebarAddAction;
};

export default function OnPremSidebar({ organizationName, activeSection, onNavigate, lab = false, addAccount }: Props) {
  const prefix = lab ? 'mts-link-on-prem-lab-sidebar-' : 'mts-link-on-prem-sidebar-';
  const { scenario } = useProductInstallation();
  const [expanded, setExpanded] = useState<Record<string, boolean>>(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(prefix + 'expanded-v1') || 'null');
      if (saved && typeof saved === 'object' && Object.values(saved).every(value => typeof value === 'boolean')) return saved;
    } catch { /* Keep navigation usable without browser storage. */ }
    return Object.fromEntries(onPremNavigation.flatMap(group => group.items).filter(item => item.children)
      .map(item => [item.id, item.children!.some(child => child.section === activeSection)]));
  });
  const scrollRef = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    try { if (scrollRef.current) scrollRef.current.scrollTop = Number(sessionStorage.getItem(prefix + 'scroll-v1') || 0); } catch { /* Storage is optional. */ }
  }, []);

  function toggle(id: string, open: boolean) {
    setExpanded(previous => {
      const next = { ...previous, [id]: open };
      try { sessionStorage.setItem(prefix + 'expanded-v1', JSON.stringify(next)); } catch { /* Storage is optional. */ }
      return next;
    });
  }

  const groups = onPremSidebarGroups({ organizationName, lab, scenario, addAccount,
    target: section => ({ onNavigate: () => onNavigate(section) }) });
  return <AdminSidebar label="Разделы админ-панели" idPrefix="on-prem" width={lab ? 'lab' : 'standard'}
    groups={groups} activeId={onPremSidebarItemId(activeSection)} expandedIds={Object.keys(expanded).filter(id => expanded[id])}
    onToggle={toggle} highlightCollapsedBranch={false}
    renderBranchIndicator={open => <NavigationIcon src={navigationChevron} expanded={open} />}
    ref={scrollRef} onScroll={event => {
      try { sessionStorage.setItem(prefix + 'scroll-v1', String(event.currentTarget.scrollTop)); } catch { /* Storage is optional. */ }
    }} sx={lab ? sidebarNavWithoutScrollbarSx : sidebarNavSx} />;
}
