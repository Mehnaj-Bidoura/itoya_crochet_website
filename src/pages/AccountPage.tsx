import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { LogOut, ShieldCheck } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { formatBdt } from '../lib/pricing';
import { useStore } from '../store/useStore';

export function AccountPage() {
  const { firebaseUser, profile, loading, signInWithGoogle, logout, getFreshToken } =
    useAuth();
  const lang = useStore((s) => s.lang);
  const [orders, setOrders] = useState<any[]>([]);
  const [fetching, setFetching] = useState(false);

  useEffect(() => {
    if (!firebaseUser) {
      setOrders([]);
      return;
    }
    let mounted = true;
    (async () => {
      setFetching(true);
      try {
        const token = await getFreshToken();
        if (!token) return;
        const res = await fetch('/api/account/orders', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok && mounted) {
          const data = await res.json();
          setOrders(data.orders || []);
        }
      } finally {
        if (mounted) setFetching(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [firebaseUser, getFreshToken]);

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16 text-center text-sm text-[#6F5A52]">
        Loading account...
      </div>
    );
  }

  if (!firebaseUser) {
    return (
      <div className="max-w-lg mx-auto px-4 sm:px-6 py-16">
        <div className="rounded-[24px] bg-[#FFF9F0] border border-[#DCC1B8] p-8 sm:p-10 text-center space-y-5">
          <h1 className="font-display text-4xl font-semibold text-[#604C45]">
            {lang === 'bn' ? 'আপনার ইতোয়া অ্যাকাউন্ট' : 'Your itoya account'}
          </h1>
          <p className="text-sm text-[#6F5A52] leading-relaxed">
            {lang === 'bn'
              ? 'আপনার পূর্বের অর্ডার দেখতে বা স্টুডিও অ্যাডমিনে প্রবেশ করতে গুগল দিয়ে সাইন ইন করুন।'
              : 'Sign in with Google to view your past handmade parcels—or to open Studio Admin if you are the boutique owner.'}
          </p>
          <button
            type="button"
            onClick={() => signInWithGoogle()}
            className="itoya-btn-primary px-7 py-3 text-sm cursor-pointer"
          >
            {lang === 'bn' ? 'গুগল দিয়ে সাইন ইন' : 'Sign in with Google'}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="rounded-[24px] bg-[#F6DFE8]/60 border border-[#DCC1B8] p-6 sm:p-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#604C45]">
            {profile?.name || firebaseUser.displayName || 'Welcome'}
          </h1>
          <p className="text-sm text-[#6F5A52]">{firebaseUser.email}</p>
        </div>

        <div className="flex items-center gap-3">
          {profile?.role === 'owner' && (
            <Link
              to="/admin"
              className="itoya-btn-primary px-5 py-2.5 text-sm inline-flex items-center gap-2"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>Studio Admin</span>
            </Link>
          )}
          <button
            type="button"
            onClick={() => logout()}
            className="itoya-btn-secondary px-4 py-2.5 text-sm inline-flex items-center gap-1.5 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign out</span>
          </button>
        </div>
      </div>

      <div className="space-y-4">
        <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#604C45]">
          {lang === 'bn' ? 'আপনার অর্ডারসমূহ' : 'Your parcels'}
        </h2>
        {fetching ? (
          <p className="text-sm text-[#6F5A52]">Loading orders...</p>
        ) : orders.length === 0 ? (
          <div className="rounded-[20px] border border-dashed border-[#DCC1B8] p-8 text-center space-y-3">
            <p className="text-sm text-[#6F5A52]">
              No signed-in orders recorded yet. You can always track guest
              orders by phone number on Track Order.
            </p>
            <Link
              to="/track-order"
              className="itoya-btn-secondary inline-block px-5 py-2 text-sm"
            >
              Track an order
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {orders.map((order) => (
              <div
                key={order.id}
                className="rounded-[20px] bg-[#FFF9F0] border border-[#DCC1B8] p-5 flex flex-wrap items-center justify-between gap-4"
              >
                <div>
                  <p className="text-xs font-bold text-[#70886F]">
                    {order.orderStatus} · {order.paymentStatus}
                  </p>
                  <p className="font-display text-2xl font-semibold tabular-nums">
                    {order.orderNumber}
                  </p>
                  <p className="text-xs text-[#6F5A52]">
                    {order.items?.length || 0} item(s) ·{' '}
                    {new Date(order.createdAt).toLocaleDateString()}
                  </p>
                </div>
                <div className="text-right space-y-2">
                  <p className="font-bold tabular-nums">
                    {formatBdt(order.totalBdt, lang)}
                  </p>
                  <Link
                    to={`/track-order?order=${encodeURIComponent(order.orderNumber)}`}
                    className="text-xs font-bold text-[#70886F] hover:underline"
                  >
                    View tracking →
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
