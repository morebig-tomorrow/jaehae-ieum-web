export function FigmaIcon({ name, darkName, size = 24 }: { name: string; darkName?: string; size?: number }) {
  return (
    <span aria-hidden="true" className="design-icon" style={{ width: size, height: size }}>
      {/* The exported SVG preserves the Figma vector's intrinsic dimensions. */}
      <img alt="" src={`/figma/${name}.svg`} className={darkName ? "light-icon" : undefined} />
      {darkName && <img alt="" src={`/figma/${darkName}.svg`} className="dark-icon" />}
    </span>
  );
}
