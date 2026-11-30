import { createElement } from 'react';
import { resolveDepartmentIcon } from './departmentIcons';

interface DepartmentIconProps {
  name: string;
  className?: string;
}

/** Renders a department icon; empty or unknown ids fall back to the default icon. */
const DepartmentIcon = ({ name, className = 'h-5 w-5' }: DepartmentIconProps) =>
  createElement(resolveDepartmentIcon(name), { className, 'aria-hidden': true });

export default DepartmentIcon;
