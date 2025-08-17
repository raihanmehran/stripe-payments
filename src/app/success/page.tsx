'use client';
import { useSearchParams } from 'next/navigation';
export default function Page() {
  const params = useSearchParams();
  const sessionId = params.get('session_id');
  return (
    <div className="card">
      <h1 className="text-xl font-semibold mb-2">Success</h1>
      <p>Your payment was successful. {sessionId ? `Session: ${sessionId}` : ''}</p>
    </div>
  );
}
