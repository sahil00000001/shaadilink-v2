/** A decorative stage for one ambient 3D scene (three/ambient.ts); placed and sized by `.v3d--<kind>`. */
export default function V3D({ kind }: { kind: string }) {
  return <div className={`v3d v3d--${kind}`} data-v3d={kind} aria-hidden="true" />;
}
