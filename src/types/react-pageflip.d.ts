declare module 'react-pageflip' {
  import * as React from 'react';

  export interface PageFlipEvent {
    data: number | string;
    object?: unknown;
  }

  export interface HTMLFlipBookProps {
    width: number;
    height: number;
    size?: 'fixed' | 'stretch';
    minWidth?: number;
    maxWidth?: number;
    minHeight?: number;
    maxHeight?: number;
    drawShadow?: boolean;
    flippingTime?: number;
    usePortrait?: boolean;
    startZIndex?: number;
    autoSize?: boolean;
    maxShadowOpacity?: number;
    showCover?: boolean;
    mobileScrollSupport?: boolean;
    swipeDistance?: number;
    clickEventForward?: boolean;
    useMouseEvents?: boolean;
    renderOnlyPageLengthChange?: boolean;
    startPage?: number;
    className?: string;
    style?: React.CSSProperties;
    onFlip?: (e: PageFlipEvent) => void;
    onChangeOrientation?: (e: PageFlipEvent) => void;
    onChangeState?: (e: PageFlipEvent) => void;
    onInit?: (e: PageFlipEvent) => void;
    children?: React.ReactNode;
  }

  export interface PageFlipInstance {
    flipNext: (corner?: 'top' | 'bottom') => void;
    flipPrev: (corner?: 'top' | 'bottom') => void;
    flip: (page: number, corner?: 'top' | 'bottom') => void;
    turnToPage: (page: number) => void;
    getCurrentPageIndex: () => number;
    getPageCount: () => number;
    getOrientation?: () => 'portrait' | 'landscape';
    destroy?: () => void;
  }

  export interface HTMLFlipBookHandle {
    pageFlip: () => PageFlipInstance | undefined;
  }

  const HTMLFlipBook: React.ForwardRefExoticComponent<
    HTMLFlipBookProps & React.RefAttributes<HTMLFlipBookHandle>
  >;

  export default HTMLFlipBook;
}
