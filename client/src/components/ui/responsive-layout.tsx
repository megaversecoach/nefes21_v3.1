import { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface ResponsiveLayoutProps {
  children: ReactNode;
  className?: string;
  maxWidth?: 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '7xl' | 'full';
  padding?: 'none' | 'sm' | 'md' | 'lg' | 'xl';
}

const maxWidthClasses = {
  sm: 'max-w-sm',
  md: 'max-w-md', 
  lg: 'max-w-lg',
  xl: 'max-w-xl',
  '2xl': 'max-w-2xl',
  '7xl': 'max-w-7xl',
  full: 'max-w-full'
};

const paddingClasses = {
  none: '',
  sm: 'px-2 py-1',
  md: 'px-4 py-2',
  lg: 'px-6 py-4',
  xl: 'px-8 py-6'
};

export function ResponsiveLayout({ 
  children, 
  className,
  maxWidth = '7xl',
  padding = 'md'
}: ResponsiveLayoutProps) {
  return (
    <div className={cn(
      'mx-auto w-full',
      maxWidthClasses[maxWidth],
      paddingClasses[padding],
      className
    )}>
      {children}
    </div>
  );
}

// Grid system for responsive layouts
interface ResponsiveGridProps {
  children: ReactNode;
  cols?: {
    default?: number;
    sm?: number;
    md?: number;
    lg?: number;
    xl?: number;
  };
  gap?: 'none' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const gapClasses = {
  none: 'gap-0',
  sm: 'gap-2',
  md: 'gap-4', 
  lg: 'gap-6',
  xl: 'gap-8'
};

export function ResponsiveGrid({ 
  children, 
  cols = { default: 1, md: 2, lg: 3 },
  gap = 'md',
  className 
}: ResponsiveGridProps) {
  const gridCols = [
    cols.default && `grid-cols-${cols.default}`,
    cols.sm && `sm:grid-cols-${cols.sm}`,
    cols.md && `md:grid-cols-${cols.md}`,
    cols.lg && `lg:grid-cols-${cols.lg}`,
    cols.xl && `xl:grid-cols-${cols.xl}`
  ].filter(Boolean).join(' ');

  return (
    <div className={cn(
      'grid',
      gridCols,
      gapClasses[gap],
      className
    )}>
      {children}
    </div>
  );
}

// Responsive text component
interface ResponsiveTextProps {
  children: ReactNode;
  size?: {
    default?: 'xs' | 'sm' | 'base' | 'lg' | 'xl' | '2xl' | '3xl' | '4xl';
    sm?: 'xs' | 'sm' | 'base' | 'lg' | 'xl' | '2xl' | '3xl' | '4xl';
    md?: 'xs' | 'sm' | 'base' | 'lg' | 'xl' | '2xl' | '3xl' | '4xl';
    lg?: 'xs' | 'sm' | 'base' | 'lg' | 'xl' | '2xl' | '3xl' | '4xl';
  };
  weight?: 'normal' | 'medium' | 'semibold' | 'bold';
  color?: 'default' | 'muted' | 'primary' | 'secondary';
  className?: string;
}

const sizeClasses = {
  xs: 'text-xs',
  sm: 'text-sm', 
  base: 'text-base',
  lg: 'text-lg',
  xl: 'text-xl',
  '2xl': 'text-2xl',
  '3xl': 'text-3xl',
  '4xl': 'text-4xl'
};

const weightClasses = {
  normal: 'font-normal',
  medium: 'font-medium',
  semibold: 'font-semibold',
  bold: 'font-bold'
};

const colorClasses = {
  default: 'text-foreground',
  muted: 'text-muted-foreground',
  primary: 'text-primary',
  secondary: 'text-secondary-foreground'
};

export function ResponsiveText({ 
  children, 
  size = { default: 'base' },
  weight = 'normal',
  color = 'default',
  className 
}: ResponsiveTextProps) {
  const responsiveSizes = [
    size.default && sizeClasses[size.default],
    size.sm && `sm:${sizeClasses[size.sm]}`,
    size.md && `md:${sizeClasses[size.md]}`,
    size.lg && `lg:${sizeClasses[size.lg]}`
  ].filter(Boolean).join(' ');

  return (
    <span className={cn(
      responsiveSizes,
      weightClasses[weight],
      colorClasses[color],
      className
    )}>
      {children}
    </span>
  );
}

// Mobile/Desktop visibility utilities
export function MobileOnly({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn('block md:hidden', className)}>
      {children}
    </div>
  );
}

export function DesktopOnly({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn('hidden md:block', className)}>
      {children}
    </div>
  );
}

// Responsive spacing component
interface ResponsiveSpaceProps {
  size?: {
    default?: 'none' | 'xs' | 'sm' | 'md' | 'lg' | 'xl';
    sm?: 'none' | 'xs' | 'sm' | 'md' | 'lg' | 'xl';
    md?: 'none' | 'xs' | 'sm' | 'md' | 'lg' | 'xl';
    lg?: 'none' | 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  };
  direction?: 'top' | 'bottom' | 'both';
  className?: string;
}

const spaceClasses = {
  none: '0',
  xs: '1',
  sm: '2',
  md: '4',
  lg: '6',
  xl: '8'
};

export function ResponsiveSpace({ 
  size = { default: 'md' },
  direction = 'both',
  className 
}: ResponsiveSpaceProps) {
  const getSpaceClass = (space: string, prefix: string) => {
    return direction === 'both' 
      ? `${prefix}y-${space}` 
      : direction === 'top' 
        ? `${prefix}t-${space}`
        : `${prefix}b-${space}`;
  };

  const responsiveSpaces = [
    size.default && getSpaceClass(spaceClasses[size.default], 'my-'),
    size.sm && getSpaceClass(spaceClasses[size.sm], 'sm:my-'),
    size.md && getSpaceClass(spaceClasses[size.md], 'md:my-'),
    size.lg && getSpaceClass(spaceClasses[size.lg], 'lg:my-')
  ].filter(Boolean).join(' ');

  return <div className={cn(responsiveSpaces, className)} />;
}