import React from 'react';
import { Type, Plus, Minus, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useFontSize } from '@/contexts/FontSizeContext';

interface FontSizeControlsProps {
  variant?: 'full' | 'compact';
  className?: string;
}

export const FontSizeControls: React.FC<FontSizeControlsProps> = ({ 
  variant = 'full', 
  className = '' 
}) => {
  const { fontSize, increaseFontSize, decreaseFontSize, resetFontSize } = useFontSize();

  const getFontSizeLabel = () => {
    switch (fontSize) {
      case 'small': return 'Küçük';
      case 'medium': return 'Normal';
      case 'large': return 'Büyük';
      case 'xlarge': return 'Çok Büyük';
      default: return 'Normal';
    }
  };

  if (variant === 'compact') {
    return (
      <div className={`flex items-center gap-1 sm:gap-2 ${className}`}>
        <Button
          variant="outline"
          size="sm"
          onClick={decreaseFontSize}
          disabled={fontSize === 'small'}
          className="h-10 w-10 sm:h-8 sm:w-8 p-0 bg-gray-800 border-gray-500 hover:bg-gray-700 hover:border-gray-400 text-white touch-manipulation disabled:bg-gray-900 disabled:border-gray-600 disabled:text-gray-500"
          title="Yazı boyutunu küçült"
        >
          <Minus className="h-4 w-4 sm:h-3 sm:w-3" />
        </Button>
        
        <span className="text-sm sm:text-xs text-white bg-gray-800 rounded px-2 py-1 min-w-[24px] sm:min-w-[20px] text-center font-medium border border-gray-500">
          aA
        </span>
        
        <Button
          variant="outline"
          size="sm"
          onClick={increaseFontSize}
          disabled={fontSize === 'xlarge'}
          className="h-10 w-10 sm:h-8 sm:w-8 p-0 bg-gray-800 border-gray-500 hover:bg-gray-700 hover:border-gray-400 text-white touch-manipulation disabled:bg-gray-900 disabled:border-gray-600 disabled:text-gray-500"
          title="Yazı boyutunu büyüt"
        >
          <Plus className="h-4 w-4 sm:h-3 sm:w-3" />
        </Button>
      </div>
    );
  }

  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <div className="flex items-center gap-1 bg-gray-800 rounded-lg p-1">
        <Button
          variant="ghost"
          size="sm"
          onClick={decreaseFontSize}
          disabled={fontSize === 'small'}
          className="h-8 px-2 text-gray-300 hover:text-white hover:bg-gray-700"
          title="Yazı boyutunu küçült"
        >
          <Minus className="h-4 w-4" />
          <span className="ml-1 text-xs">A</span>
        </Button>
        
        <div className="px-2 py-1 text-xs font-medium text-gray-300 min-w-[70px] text-center">
          {getFontSizeLabel()}
        </div>
        
        <Button
          variant="ghost"
          size="sm"
          onClick={increaseFontSize}
          disabled={fontSize === 'xlarge'}
          className="h-8 px-2 text-gray-300 hover:text-white hover:bg-gray-700"
          title="Yazı boyutunu büyüt"
        >
          <span className="mr-1 text-xs">A</span>
          <Plus className="h-4 w-4" />
        </Button>
      </div>
      
      <Button
        variant="outline"
        size="sm"
        onClick={resetFontSize}
        className="h-8 px-2 border-gray-600 hover:border-gray-500 text-gray-300"
        title="Varsayılan boyuta döndür"
      >
        <RotateCcw className="h-3 w-3" />
      </Button>
    </div>
  );
};