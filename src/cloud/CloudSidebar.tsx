import { useEffect, useState } from 'react';
import { AdminSidebar } from '../admin-ui/navigation';
import type { CloudSection } from '../app/routes';
import { cloudSidebarGroups } from '../app/sidebar-models';
import { NavigationIcon, sidebarNavWithoutScrollbarSx } from '../app/sidebar-ui';
import { cloudSidebarIcons as icons } from './sidebar-icons';

type Props = {
  organizationName: string;
  activeSection?: CloudSection;
  onNavigate: (section: CloudSection) => void;
  onNotice: (label: string) => void;
  onAddEmployee: () => void;
};

export default function CloudSidebar({ organizationName, activeSection, onNavigate, onNotice, onAddEmployee }: Props) {
  const groups = cloudSidebarGroups(organizationName, section => ({ onNavigate: () => onNavigate(section) }), onNotice, { onClick: onAddEmployee });
  const activeBranch = groups.flatMap(group => group.items)
    .find(item => 'items' in item && item.items.some(child => child.id === activeSection))?.id;
  const [expandedIds, setExpanded] = useState<readonly string[]>(() => activeBranch ? [activeBranch] : []);
  useEffect(() => {
    if (activeBranch) setExpanded(current => current.includes(activeBranch) ? current : [...current, activeBranch]);
  }, [activeBranch]);

  return <AdminSidebar label="Разделы админ-панели" idPrefix="cloud-sidebar" width="cloud"
    groups={groups} activeId={activeSection} expandedIds={expandedIds}
    onToggle={(id, expanded) => setExpanded(current => expanded ? [...current, id] : current.filter(value => value !== id))}
    renderBranchIndicator={expanded => <NavigationIcon src={icons.chevron} size={24} expanded={expanded} />}
    sx={{ ...sidebarNavWithoutScrollbarSx, pt: 0, '& > section > .MuiDivider-root': { mb: .875 } }} />;
}
