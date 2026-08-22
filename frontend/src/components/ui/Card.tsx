/**
 * 卡片组件 —— 极简健身风卡片容器
 */
import { forwardRef, type HTMLAttributes } from 'react';
import clsx from 'clsx';

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  hover?: boolean;
  padding?: 'none' | 'sm' | 'md' | 'lg';
  children: React.ReactNode;
}

const Card = forwardRef<HTMLDivElement, CardProps>(
  ({ className, hover = false, padding = 'md', children, ...props }, ref) => {
    const paddingClass = {
      none: '',
      sm: 'p-3',
      md: 'p-5',
      lg: 'p-7',
    }[padding];

    return (
      <div
        ref={ref}
        className={clsx('card', paddingClass, hover && 'card-hover', className)}
        {...props}
      >
        {children}
      </div>
    );
  }
);

Card.displayName = 'Card';
export default Card;
