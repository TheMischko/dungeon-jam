export const addXAxisScrolling = (
  element: HTMLElement | null | undefined
): (() => void) => {
  if (!element) {
    return () => {};
  }

  const onWheel = (event: WheelEvent) => {
    if (
      event.deltaY === 0 ||
      Math.abs(event.deltaX) > Math.abs(event.deltaY)
    ) {
      return;
    }

    if (element.scrollWidth <= element.clientWidth) {
      return;
    }

    const atLeftBoundary = event.deltaY < 0 && element.scrollLeft <= 0;
    const atRightBoundary =
      event.deltaY > 0 &&
      element.scrollLeft + element.clientWidth >= element.scrollWidth - 1;

    if (atLeftBoundary || atRightBoundary) {
      return;
    }

    element.scrollBy({
      left: event.deltaY < 0 ? -45 : 45,
    });
    event.preventDefault();
  };

  element.addEventListener('wheel', onWheel, { passive: false });
  return () => {
    element.removeEventListener('wheel', onWheel);
  };
};
