'use client';

import { AllyCard as AllyCardType } from '@/lib/store';

const TRIBE_ICONS: Record<string, string> = {
    CENTAUR: '🐴', DWARF: '⛏️', ELF: '🏹', GIANT: '🗿',
    HALFLING: '🍀', MERFOLK: '🧜', MINOTAUR: '🐂', ORC: '💀',
    SKELETON: '💀', TROLL: '🪨', WINGFOLK: '🦅', WIZARD: '🧙',
};

const COLOR_HEX: Record<string, string> = {
    RED: '#ef4444', BLUE: '#3b82f6', GREEN: '#22c55e',
    ORANGE: '#f97316', PURPLE: '#a855f7', GRAY: '#9ca3af',
};

interface AllyCardProps {
    card: AllyCardType;
    isSelected?: boolean;
    isLeader?: boolean;
    onClick?: () => void;
    size?: 'sm' | 'md';
}

export default function AllyCard({ card, isSelected, isLeader, onClick, size = 'md' }: AllyCardProps) {
    const w = size === 'sm' ? 60 : 80;
    const h = size === 'sm' ? 84 : 112;
    const iconSize = size === 'sm' ? 18 : 24;
    const textSize = size === 'sm' ? 9 : 11;

    return (
        <div
            onClick={onClick}
            className={`ally-card ${isSelected ? 'selected' : ''} ${isLeader ? 'leader' : ''}`}
            style={{
                width: w, height: h,
                borderColor: isLeader ? 'var(--warning)' : isSelected ? 'var(--accent)' : undefined,
                background: `linear-gradient(180deg, ${COLOR_HEX[card.color] || '#666'}22, var(--bg-card))`,
            }}
        >
            <div style={{
                width: size === 'sm' ? 10 : 14, height: size === 'sm' ? 10 : 14,
                borderRadius: '50%', background: COLOR_HEX[card.color] || '#666',
                boxShadow: `0 0 8px ${COLOR_HEX[card.color] || '#666'}88`,
            }} />
            <div style={{ fontSize: iconSize }}>{TRIBE_ICONS[card.tribe] || '?'}</div>
            <div style={{
                fontSize: textSize, fontWeight: 600, color: 'var(--text-secondary)',
                textTransform: 'capitalize',
            }}>
                {card.tribe?.toLowerCase()}
            </div>
        </div>
    );
}
