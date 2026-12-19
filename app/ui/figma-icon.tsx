export function FigmaIcon({ name, size = 24 }: { name: string; size?: number }) {
  return (
    <span aria-hidden="true" className="design-icon" style={{ width: size, height: size }}>
      <img alt="" src={`/figma/${name}.svg`} />
    </span>
  );
}
