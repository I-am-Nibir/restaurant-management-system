export function Loading() { return <p className="state">Loading…</p>; }
export function ErrorBox({ error }) { return error ? <p className="state error">{error}</p> : null; }
export function Empty({ text }) { return <p className="state">{text}</p>; }
