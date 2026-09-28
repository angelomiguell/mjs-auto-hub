// Side-on car drawings, facing right, shown until a car has photos.
// hy/ty = headlight/taillight height, tx = taillight x.
type Shape = { w: [number, number]; r: number; hy: number; ty: number; tx: number; body: string; win: string[] };
const SHAPES: Record<string, Shape> = {
  Sedan: { w: [80, 244], r: 18, hy: 74, ty: 76, tx: 20, body: "M20 92 L22 74 Q24 66 40 64 L92 60 L128 38 Q136 34 150 34 L210 34 Q224 34 234 42 L262 62 L292 68 Q302 70 302 80 L302 92 Z", win: ["M100 60 L132 40 L176 40 L176 60 Z", "M184 40 L210 40 Q220 40 228 46 L246 60 L184 60 Z"] },
  SUV: { w: [78, 246], r: 20, hy: 64, ty: 64, tx: 20, body: "M18 94 L18 62 Q18 52 30 50 L60 48 L84 26 Q88 22 98 22 L240 22 Q252 22 258 30 L276 50 L296 56 Q304 58 304 68 L304 94 Z", win: ["M92 48 L108 30 L168 30 L168 48 Z", "M176 30 L236 30 Q244 30 248 36 L258 48 L176 48 Z"] },
  Ute: { w: [70, 250], r: 20, hy: 64, ty: 64, tx: 18, body: "M16 94 L16 56 L150 56 L150 30 Q150 22 160 22 L214 22 Q224 22 230 30 L246 52 L292 58 Q304 60 304 72 L304 94 Z", win: ["M160 30 L212 30 L232 52 L160 52 Z"] },
  Coupe: { w: [80, 246], r: 18, hy: 76, ty: 78, tx: 20, body: "M20 92 L22 76 Q24 68 40 66 L100 60 L140 40 Q148 36 160 36 L196 36 Q212 36 226 46 L256 64 L294 70 Q304 72 304 82 L304 92 Z", win: ["M112 60 L144 42 L196 42 Q206 42 216 48 L236 60 Z"] },
  Hatchback: { w: [76, 238], r: 18, hy: 72, ty: 62, tx: 24, body: "M24 92 L24 58 Q26 46 40 44 L60 30 Q66 26 76 26 L170 26 Q182 26 192 34 L226 58 L284 66 Q296 68 296 80 L296 92 Z", win: ["M66 44 L78 34 L124 34 L124 50 L62 50 Z", "M132 34 L168 34 Q178 34 186 40 L206 50 L132 50 Z"] },
  "Station Wagon": { w: [78, 246], r: 18, hy: 70, ty: 62, tx: 18, body: "M18 92 L18 56 Q18 44 30 42 L58 40 L90 28 Q96 26 104 26 L204 26 Q216 26 226 34 L256 58 L292 64 Q302 66 302 78 L302 92 Z", win: ["M36 52 L38 44 L62 42 L94 32 L128 32 L128 52 Z", "M136 32 L200 32 Q210 32 218 38 L236 52 L136 52 Z"] },
  "People Mover": { w: [70, 250], r: 20, hy: 66, ty: 58, tx: 16, body: "M16 94 L16 40 Q16 22 34 20 L218 20 Q232 20 242 30 L276 56 L296 62 Q304 64 304 76 L304 94 Z", win: ["M28 54 L30 30 L96 30 L96 54 Z", "M104 30 L170 30 L170 54 L104 54 Z", "M178 30 L220 30 Q228 30 234 36 L252 54 L178 54 Z"] },
};
SHAPES.Truck = SHAPES.Ute; // older listings

type Props = { body: string; color?: string; label?: string; uid: string };

export default function CarArt({ body, color = "#b8bcc2", label, uid }: Props) {
  const s = SHAPES[body] || SHAPES.Sedan;
  const gid = `shine-${uid.replace(/[^A-Za-z0-9-]/g, "")}`;
  const cy = s.r === 20 ? 96 : 94;
  const safeColor = /^#[0-9a-f]{6}$/i.test(color) || color.startsWith("var(") ? color : "#b8bcc2";
  return (
    <svg className="art" viewBox="0 0 320 124" role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity=".28" />
          <stop offset=".45" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity=".35" />
        </linearGradient>
      </defs>
      <ellipse cx="162" cy={cy + 18} rx="150" ry="7" fill="#000" opacity=".5" />
      <path d={s.body} style={{ fill: safeColor }} />
      <path d={s.body} fill={`url(#${gid})`} />
      {s.win.map(w => <path key={w} d={w} fill="#161a1f" opacity=".92" />)}
      <rect x="286" y={s.hy} width="14" height="5" rx="2" fill="#f4f2ef" opacity=".85" />
      <rect x={s.tx} y={s.ty} width="8" height="6" rx="1" fill="#d3302f" />
      {s.w.map(x => (
        <g key={x}>
          <circle cx={x} cy={cy} r={s.r} fill="#0b0b0b" stroke="#2c2828" strokeWidth="3" />
          <circle cx={x} cy={cy} r={s.r * 0.5} fill="#8c8784" />
          <circle cx={x} cy={cy} r={s.r * 0.18} fill="#2a2626" />
        </g>
      ))}
    </svg>
  );
}
