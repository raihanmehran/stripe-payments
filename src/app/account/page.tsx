'use client';
export default function Page() {
  const openPortal = async () => {
    const res = await fetch('/api/customer-portal', { method: 'POST' });
    const d = await res.json();
    if (d.url) window.location.href = d.url;
  };
  return (
    <div className="card">
      <h1 className="text-xl font-semibold mb-4">Account</h1>
      <button className="btn" onClick={openPortal}>Manage billing</button>
    </div>
  );
}
