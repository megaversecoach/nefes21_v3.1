import { useState } from 'react';
import { ChevronDown, Globe } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useLanguage } from '@/contexts/LanguageContext';
import { cn } from '@/lib/utils';

interface LanguageSelectorProps {
  variant?: 'default' | 'compact';
  className?: string;
  showFlag?: boolean;
  showName?: boolean;
}

export function LanguageSelector({ 
  variant = 'default', 
  className,
  showFlag = true,
  showName = true
}: LanguageSelectorProps) {
  const { selectedLanguage, setSelectedLanguage, supportedLanguages } = useLanguage();
  const [open, setOpen] = useState(false);

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size={variant === 'compact' ? 'sm' : 'default'}
          className={cn(
            "flex items-center gap-2 text-white hover:text-gray-200",
            variant === 'compact' && "px-2 py-1",
            className
          )}
        >
          {variant === 'compact' ? (
            <>
              <Globe className="h-4 w-4" />
              {showFlag && <span>{selectedLanguage.flag}</span>}
              {showName && <span className="hidden sm:inline">{selectedLanguage.code.toUpperCase()}</span>}
            </>
          ) : (
            <>
              {showFlag && <span className="text-lg">{selectedLanguage.flag}</span>}
              {showName && <span>{selectedLanguage.nativeName}</span>}
              <ChevronDown className="h-4 w-4 opacity-50" />
            </>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent 
        align="end" 
        className="w-56 max-h-[400px] overflow-y-auto bg-gray-900 border-gray-700"
      >
        {supportedLanguages.map((language) => (
          <DropdownMenuItem
            key={language.code}
            onClick={() => {
              setSelectedLanguage(language);
              setOpen(false);
            }}
            className={cn(
              "flex items-center gap-3 cursor-pointer",
              selectedLanguage.code === language.code && "bg-gray-800"
            )}
          >
            <span className="text-lg">{language.flag}</span>
            <div className="flex-1">
              <div className="font-medium">{language.nativeName}</div>
              <div className="text-xs text-gray-400">{language.name}</div>
            </div>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}