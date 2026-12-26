/** Keeps a canvas sharp at its shown size, and tells `onSize` when it changes. The size is 0 while its section is hidden. */
export function fitCanvas(
  canvas: HTMLCanvasElement,
  context: CanvasRenderingContext2D,
  onSize: (width: number, height: number) => void,
) {
  const watcher = new ResizeObserver(() => {
    const { clientWidth: width, clientHeight: height } = canvas;
    const ratio = Math.min(devicePixelRatio, 2);
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    onSize(width, height);
  });
  watcher.observe(canvas);
  return () => watcher.disconnect();
}
