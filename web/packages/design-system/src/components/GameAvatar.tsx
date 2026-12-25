import { useEffect, useState, type CSSProperties } from 'react';
import { GameText } from './GameText.js';

export interface GameAvatarProps {
  readonly name: string;
  readonly imageUrl?: string | null;
  readonly size?: number;
  readonly ringColor?: string;
  readonly className?: string;
  readonly style?: CSSProperties;
}

function getInitial(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter((part) => part.length > 0);
  const lastPart = parts[parts.length - 1];
  return lastPart ? lastPart.charAt(0).toUpperCase() : 'A';
}

export function GameAvatar({
  name,
  imageUrl,
  size = 40,
  ringColor = 'var(--game-stroke-strong)',
  className,
  style,
}: GameAvatarProps) {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [imageUrl]);

  const showImage = Boolean(imageUrl && imageUrl.trim().length > 0 && !imgError);

  return (
    <div
      className={className}
      style={{
        position: 'relative',
        width: `${size}px`,
        height: `${size}px`,
        borderRadius: '9999px',
        overflow: 'hidden',
        background: 'linear-gradient(135deg, var(--game-violet) 0%, var(--game-violet-deep) 100%)',
        border: `1.5px solid ${ringColor}`,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
        boxSizing: 'border-box',
        ...style,
      }}
    >
      <GameText size={Math.round(size * 0.42)} bold latin color="#FFFFFF">
        {getInitial(name)}
      </GameText>
      {showImage ? (
        <img
          src={imageUrl ?? undefined}
          alt={name}
          decoding="async"
          onError={() => setImgError(true)}
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
          }}
        />
      ) : null}
    </div>
  );
}
