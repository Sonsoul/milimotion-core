export function worldView(
  scene,
  viewportWidth,
  viewportHeight,
  camera = scene.framing || {},
  overview = false,
) {
  if (![viewportWidth, viewportHeight].every((v) => Number.isFinite(v) && v >= 1))
    throw new RangeError('Invalid viewport size');
  const wide = scene.world?.width ?? 1,
    tall = scene.world?.height ?? 1;
  if (
    !Number.isFinite(wide) ||
    !Number.isFinite(tall) ||
    wide < 1 ||
    tall < 1 ||
    wide > 3 ||
    tall > 3 ||
    wide * tall > 3
  )
    throw Error('Invalid world size');
  const width = Math.round(viewportWidth * wide),
    height = Math.round(viewportHeight * tall);
  if (overview) {
    const zoom = Math.min(viewportWidth / width, viewportHeight / height);
    return {
      width,
      height,
      zoom,
      left: (viewportWidth - width * zoom) / 2,
      top: (viewportHeight - height * zoom) / 2,
    };
  }
  const x = camera?.x ?? 0.5,
    y = camera?.y ?? 0.5,
    z = camera?.zoom ?? 1;
  if (![x, y, z].every(Number.isFinite)) throw Error('Invalid camera');
  const zoom = Math.max(
    viewportWidth / width,
    viewportHeight / height,
    Math.min(4, Math.max(0.5, z)),
  );
  const halfW = viewportWidth / (2 * zoom),
    halfH = viewportHeight / (2 * zoom);
  const cx = Math.max(halfW, Math.min(width - halfW, x * width)),
    cy = Math.max(halfH, Math.min(height - halfH, y * height));
  return {
    width,
    height,
    zoom,
    left: viewportWidth / 2 - cx * zoom,
    top: viewportHeight / 2 - cy * zoom,
  };
}
