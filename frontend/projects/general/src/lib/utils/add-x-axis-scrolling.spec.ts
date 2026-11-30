import { vi } from 'vitest';
import { addXAxisScrolling } from './add-x-axis-scrolling';

describe('addXAxisScrolling', () => {
  const createScrollableElement = (opts: {
    scrollWidth: number;
    clientWidth: number;
    scrollLeft?: number;
  }) => {
    const el = document.createElement('div');
    Object.defineProperty(el, 'scrollWidth', {
      value: opts.scrollWidth,
      configurable: true,
    });
    Object.defineProperty(el, 'clientWidth', {
      value: opts.clientWidth,
      configurable: true,
    });
    Object.defineProperty(el, 'scrollLeft', {
      value: opts.scrollLeft ?? 0,
      writable: true,
      configurable: true,
    });
    el.scrollBy = vi.fn();
    return el;
  };

  it('scrolls horizontally and prevents default when overflowing within bounds', () => {
    const el = createScrollableElement({
      scrollWidth: 600,
      clientWidth: 200,
      scrollLeft: 50,
    });
    addXAxisScrolling(el);

    const event = new WheelEvent('wheel', {
      deltaY: 100,
      deltaX: 0,
      cancelable: true,
    });
    el.dispatchEvent(event);

    expect(el.scrollBy).toHaveBeenCalledWith({ left: 45 });
    expect(event.defaultPrevented).toBe(true);
  });

  it('passes through without preventDefault when content does not overflow', () => {
    const el = createScrollableElement({
      scrollWidth: 200,
      clientWidth: 200,
    });
    addXAxisScrolling(el);

    const event = new WheelEvent('wheel', {
      deltaY: 100,
      cancelable: true,
    });
    el.dispatchEvent(event);

    expect(el.scrollBy).not.toHaveBeenCalled();
    expect(event.defaultPrevented).toBe(false);
  });

  it('passes through native horizontal deltaX events', () => {
    const el = createScrollableElement({
      scrollWidth: 600,
      clientWidth: 200,
      scrollLeft: 50,
    });
    addXAxisScrolling(el);

    const event = new WheelEvent('wheel', {
      deltaX: 80,
      deltaY: 10,
      cancelable: true,
    });
    el.dispatchEvent(event);

    expect(el.scrollBy).not.toHaveBeenCalled();
    expect(event.defaultPrevented).toBe(false);
  });

  it('lets vertical scroll pass through at left and right boundaries', () => {
    const el = createScrollableElement({
      scrollWidth: 600,
      clientWidth: 200,
      scrollLeft: 0,
    });
    addXAxisScrolling(el);

    const leftEvent = new WheelEvent('wheel', {
      deltaY: -100,
      cancelable: true,
    });
    el.dispatchEvent(leftEvent);
    expect(el.scrollBy).not.toHaveBeenCalled();
    expect(leftEvent.defaultPrevented).toBe(false);

    (el as any).scrollLeft = 400;
    const rightEvent = new WheelEvent('wheel', {
      deltaY: 100,
      cancelable: true,
    });
    el.dispatchEvent(rightEvent);
    expect(el.scrollBy).not.toHaveBeenCalled();
    expect(rightEvent.defaultPrevented).toBe(false);
  });

  it('removes the wheel listener when cleanup function is called', () => {
    const el = createScrollableElement({
      scrollWidth: 600,
      clientWidth: 200,
      scrollLeft: 50,
    });
    const cleanup = addXAxisScrolling(el);
    cleanup();

    const event = new WheelEvent('wheel', {
      deltaY: 100,
      cancelable: true,
    });
    el.dispatchEvent(event);

    expect(el.scrollBy).not.toHaveBeenCalled();
    expect(event.defaultPrevented).toBe(false);
  });
});
