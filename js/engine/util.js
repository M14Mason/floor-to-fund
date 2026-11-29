export const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export function fmt(n, opts = {}) {
  if (n == null || isNaN(n)) return "$0";
  const neg = n < 0; n = Math.abs(n);
  let s;
  if (opts.full || n < 10000) s = "$" + Math.round(n).toLocaleString("en-US");
  else if (n < 1e6) s = "$" + (n / 1e3).toFixed(n < 1e5 ? 1 : 0) + "k";
  else if (n < 1e9) s = "$" + (n / 1e6).toFixed(n < 1e7 ? 2 : 1) + "M";
  else s = "$" + (n / 1e9).toFixed(2) + "B";
  return (neg ? "-" : "") + s;
}
export const pct = (x, d = 1) => (x >= 0 ? "+" : "") + (x * 100).toFixed(d) + "%";
export const pctPlain = (x, d = 1) => x.toFixed(d) + "%";
export function fill(text, ctx) {
  return text.replace(/\{(\w+)\}/g, (m, k) => (ctx[k] != null ? ctx[k] : m));
}
export const roundTo = (x, step) => Math.round(x / step) * step;
