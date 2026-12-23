import { useId } from 'react';
import { motion, useReducedMotion, type HTMLMotionProps } from 'motion/react';
import clsx from 'clsx';

export interface LoaderGooeyBlobsProps
  extends Omit<HTMLMotionProps<'div'>, 'children'> {
  readonly size?: number;
  readonly color?: string;
  readonly duration?: number;
  readonly label?: string;
}

export function LoaderGooeyBlobs({
  className,
  size = 20,
  color = 'var(--game-loader-color, #B45309)',
  duration = 1.5,
  label = 'در حال بارگذاری',
  style,
  ...props
}: LoaderGooeyBlobsProps) {
  const rawId = useId();
  const filterId = `gooey-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const prefersReducedMotion = useReducedMotion();

  return (
    <motion.div
      role="progressbar"
      aria-label={label}
      dir="ltr"
      className={clsx('flex items-center justify-center gap-2', className)}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        ...style,
      }}
      {...props}
    >
      <svg
        width="0"
        height="0"
        aria-hidden="true"
        style={{ position: 'absolute', width: 0, height: 0, overflow: 'hidden' }}
      >
        <defs>
          <filter id={filterId}>
            <feGaussianBlur in="SourceGraphic" stdDeviation="3" result="blur" />
            <feColorMatrix
              in="blur"
              mode="matrix"
              values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 18 -7"
              result="gooey"
            />
            <feBlend in="SourceGraphic" in2="gooey" />
          </filter>
        </defs>
      </svg>
      <div
        aria-hidden="true"
        style={{
          filter: prefersReducedMotion ? undefined : `url(#${filterId})`,
          display: 'flex',
          alignItems: 'center',
          gap: '4px',
          padding: '6px 18px',
        }}
      >
        {[0, 1, 2].map((index) => (
          <motion.div
            key={index}
            className="rounded-full"
            style={{
              width: `${size}px`,
              height: `${size}px`,
              borderRadius: '9999px',
              backgroundColor: color,
            }}
            animate={
              prefersReducedMotion
                ? { opacity: [0.45, 1, 0.45] }
                : {
                    x: [0, 15, 0, -15, 0],
                    scale: [1, 1.2, 1, 1.2, 1],
                  }
            }
            transition={{
              duration,
              ease: 'easeInOut',
              repeat: Infinity,
              delay: index * 0.2,
            }}
          />
        ))}
      </div>
    </motion.div>
  );
}

export default LoaderGooeyBlobs;
