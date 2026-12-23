import {useEffect, useState} from 'react';
import {formatDateVN} from './utils/date.js';

const CURRENT_USER = 'Nam';

export default function MyBookingsView() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [confirmingId, setConfirmingId] = useState(null);
  const [cancellingId, setCancellingId] = useState(null);
  const [actionError, setActionError] = useState('');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');

    fetch(`/api/bookings?owner=${encodeURIComponent(CURRENT_USER)}`)
      .then((response) => {
        if (!response.ok) throw new Error('Không thể tải lịch của tôi');
        return response.json();
      })
      .then((data) => {
        if (!cancelled) setBookings(data);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || 'Đã xảy ra lỗi khi tải dữ liệu');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const confirmCancel = async (bookingId) => {
    setCancellingId(bookingId);
    setActionError('');
    try {
      const response = await fetch(`/api/bookings/${bookingId}/cancel`, {
        method: 'PATCH',
      });
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.error || 'Không thể hủy lịch');
      }
      setBookings((prev) =>
        prev.map((item) => (item.id === bookingId ? result.booking : item)),
      );
      setConfirmingId(null);
    } catch (err) {
      setActionError(err.message || 'Không thể hủy lịch');
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <section>
      <h1 className="page-title">Lịch của tôi</h1>

      {loading && <p className="status-text">Đang tải lịch đặt phòng...</p>}
      {error && <p className="error-text">{error}</p>}
      {actionError && <p className="error-text">{actionError}</p>}

      {!loading && !error && bookings.length === 0 && (
        <p className="status-text">Bạn chưa có lịch đặt phòng nào.</p>
      )}

      {!loading && !error && bookings.length > 0 && (
        <div className="card-grid">
          {bookings.map((booking) => {
            const isCancelled = booking.status === 'cancelled';
            const isConfirming = confirmingId === booking.id;
            const isBusy = cancellingId === booking.id;

            return (
              <article key={booking.id} className="card">
                <div className="card-body">
                  <h2 className="card-title">{booking.title}</h2>
                  <p className="card-meta">{booking.roomName}</p>
                  <p className="card-meta">
                    {formatDateVN(booking.date)} · {booking.startTime}–{booking.endTime}
                  </p>
                  <div className="badge-row">
                    <span className={isCancelled ? 'badge badge-cancelled' : 'badge badge-active'}>
                      {isCancelled ? 'Đã hủy' : 'Đã đặt'}
                    </span>
                  </div>
                </div>

                {!isCancelled && (
                  <div className="card-actions">
                    {isConfirming ? (
                      <div className="inline-confirm">
                        <p className="confirm-prompt">Xác nhận hủy lịch này?</p>
                        <div className="confirm-buttons">
                          <button
                            type="button"
                            className="btn-primary btn-sm"
                            disabled={isBusy}
                            onClick={() => confirmCancel(booking.id)}
                          >
                            {isBusy ? 'Đang hủy...' : 'Xác nhận hủy'}
                          </button>
                          <button
                            type="button"
                            className="btn-secondary btn-sm"
                            disabled={isBusy}
                            onClick={() => setConfirmingId(null)}
                          >
                            Giữ lại
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        className="btn-cancel-outline"
                        onClick={() => {
                          setActionError('');
                          setConfirmingId(booking.id);
                        }}
                      >
                        Hủy lịch
                      </button>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
