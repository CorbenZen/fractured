import React from 'react';
import {THEME} from '../constants';
import {ArcadeIcon, type ArcadeIconName} from './ArcadeIcons';

export interface WardenCompassProps {
  objectiveLabel: string;
  objectiveAngleDeg: number | null;
  objectiveDistM: number;
  objectiveIcon: ArcadeIconName;
  instruction: string;
  alignRight?: boolean;
}

/**
 * Celestial Modern Warden Compass — Route-aware objective direction, icon,
 * accurate distance, and concise instruction tucked cleanly under the Top-Right Minimap.
 */
export const WardenCompass = React.memo(function WardenCompass({
  objectiveLabel,
  objectiveAngleDeg,
  objectiveDistM,
  objectiveIcon,
  instruction,
  alignRight = true,
}: WardenCompassProps) {
  return (
    <div
      data-ui-interactive="true"
      className={`flex flex-col ${alignRight ? 'items-end' : 'items-start'} max-w-[210px] sm:max-w-[236px] pointer-events-none`}>
      <div
        style={{
          backgroundColor: 'rgba(17, 24, 39, 0.9)',
          borderColor: 'rgba(180, 192, 210, 0.24)',
        }}
        className="rounded-md w-full flex items-center gap-2 px-2.5 py-1.5 border shadow-lg">
        <div
          style={{
            backgroundColor: '#1C2438',
            borderColor: 'rgba(240, 197, 116, 0.72)',
          }}
          className="w-7 h-7 rounded border flex items-center justify-center shrink-0 relative">
          <span style={{color: THEME.convergenceGold}}>
            <ArcadeIcon name={objectiveIcon} size={15} />
          </span>
          {objectiveAngleDeg !== null && (
            <span
              className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-[#111827] border border-[#62CADF] flex items-center justify-center text-[9px] text-[#62CADF] leading-none transition-transform duration-100"
              style={{transform: `rotate(${objectiveAngleDeg}deg)`}}>
              ▲
            </span>
          )}
        </div>
        <div className="min-w-0 flex-1 leading-tight">
          <div className="flex items-center justify-between gap-1.5">
            <span className="text-[11px] font-black tracking-wide text-[#F7F0E4] uppercase truncate">
              {objectiveLabel || 'OBJECTIVE'}
            </span>
            {objectiveDistM > 0 && (
              <span
                style={{
                  fontFamily: THEME.monoFont,
                  color: THEME.sorrowPrimary,
                }}
                className="text-[11px] font-bold shrink-0">
                {objectiveDistM}m
              </span>
            )}
          </div>
          {instruction && (
            <div
              className={`text-[11px] truncate ${
                instruction.startsWith('Cross ')
                  ? 'text-[#F0C574] font-bold'
                  : 'text-[#B4C0D2]'
              }`}>
              {instruction}
            </div>
          )}
        </div>
      </div>
    </div>
  );
});
