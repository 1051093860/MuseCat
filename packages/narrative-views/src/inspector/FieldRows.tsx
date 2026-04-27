"use client";
export function TextFieldRow({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return <label className="nv-field"><span>{label}</span><input className="nv-input" value={value} onChange={(e) => onChange(e.target.value)} /></label>;
}
export function TextareaRow({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return <label className="nv-field"><span>{label}</span><textarea className="nv-textarea" value={value} onChange={(e) => onChange(e.target.value)} /></label>;
}
export function SelectRow({ label, value, options, onChange }: { label: string; value: string; options: string[]; onChange: (value: string) => void }) {
  return <label className="nv-field"><span>{label}</span><select className="nv-select" value={value} onChange={(e) => onChange(e.target.value)}>{options.map((o) => <option key={o}>{o}</option>)}</select></label>;
}
export function SelectFieldRow({ label, value, options, onChange }: { label: string; value: string; options: Array<{ value: string; label: string }>; onChange: (value: string) => void }) {
  return <label className="nv-field"><span>{label}</span><select className="nv-select" value={value} onChange={(e) => onChange(e.target.value)}>{options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select></label>;
}
