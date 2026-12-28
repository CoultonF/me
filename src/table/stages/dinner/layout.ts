// The place setting and the controls over the painted plate.
export type Layout = ReturnType<typeof layout>;

export function layout(root: HTMLElement) {
  const width = root.clientWidth,
    height = root.clientHeight;
  const mobile = width / height < 0.84;
  const sideCard = !mobile && height < 495 && width / height > 1.55;
  const size = mobile
    ? Math.min(width * 0.944, (height - 124) * 0.8)
    : sideCard
      ? Math.min(height * 0.88, width * 0.44)
      : Math.min(width * 0.68, (height - 95) * 0.84);
  const cx = width * (sideCard ? 0.43 : 0.5);
  const space = mobile ? Math.min(width - 132, Math.max(220, size * 0.658)) : Math.min(346, Math.max(234, size * 0.54));
  const clearance = (space * 304) / 600;
  const cy = sideCard
    ? height * 0.515
    : mobile
      ? Math.min(height * 0.489, height - size * 0.5 - clearance * 0.78 - 18)
      : (height - clearance * 0.695) * 0.5;
  const distance = size * (mobile ? 1.17 : 1.563);
  const cardWidth = sideCard ? Math.min(144, width * 0.22, height * 0.4) : Math.min(196, Math.max(132, space * 0.57));
  const cardHeight = (cardWidth * 136) / 276;
  const cardX = sideCard ? size * 0.48 + cardWidth * 0.49 : 0;
  const cardY = sideCard ? size * 0.31 : size * 0.49 + cardHeight * 0.275;
  const offset = sideCard ? 33 : cardWidth / 2 + (mobile ? 36 : 50);
  const arrowsY = cy + cardY + cardHeight * (sideCard ? -1 : 0.15);
  return {
    width,
    height,
    mobile,
    sideCard,
    size,
    cx,
    cy,
    distance,
    cardWidth,
    cardHeight,
    cardX,
    cardY,
    offset,
    arrowsY,
  };
}

export function place(element: HTMLElement, x: number, y: number, size: number) {
  element.style.left = x - size / 2 + 'px';
  element.style.top = y - size / 2 + 'px';
  element.style.width = size + 'px';
  element.style.height = size + 'px';
}
