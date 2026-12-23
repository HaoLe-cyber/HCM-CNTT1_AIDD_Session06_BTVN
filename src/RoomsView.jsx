import {useEffect, useState} from 'react';
import {formatDateVN} from './utils/date.js';

const DEFAULT_DATE = '2026-12-14';

export default function RoomsView({onBookRoom}) {
  const [selectedDate, setSelectedDate] = useState(DEFAULT_DATE);
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');

    fetch(`/api/rooms?date=${encodeURIComponent(selectedDate)}`)
      .then((response) => {
        if (!response.ok) throw new Error('Không thể tải danh sách phòng họp');
        return response.json();
      })
      .then((data) => {
        if (!cancelled) setRooms(data);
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
  }, [selectedDate]);

  return (
    <section>
      <h1 className="page-title">Phòng họp</h1>

      <div className="date-filter-wrap">
        <label className="date-filter-box">
          <span>Ngày: {formatDateVN(selectedDate)}</span>
          <input
            type="date"
            aria-label="Chọn ngày xem lịch"
            className="date-filter-input"
            value={selectedDate}
            onChange={(event) => {
              if (event.target.value) setSelectedDate(event.target.value);
            }}
            onClick={(event) => {
              try {
                event.currentTarget.showPicker?.();
              } catch {
                // Ignore if browser does not allow programmatic showPicker
              }
            }}
          />
        </label>
      </div>

      {loading && <p className="status-text">Đang tải danh sách phòng họp...</p>}
      {error && <p className="error-text">{error}</p>}

      {!loading && !error && (
        <div className="card-grid">
          {rooms.map((room) => (
            <article key={room.id} className="card">
              <div className="card-body">
                <h2 className="card-title">{room.name}</h2>
                <p className="card-meta">Sức chứa: {room.capacity} người</p>
                {room.bookings && room.bookings.length > 0 ? (
                  <div className="slot-list">
                    {room.bookings.map((slot) => (
                      <p key={slot.id} className="card-meta">
                        {slot.startTime}–{slot.endTime} đã đặt
                      </p>
                    ))}
                  </div>
                ) : (
                  <p className="card-meta">Còn trống cả ngày</p>
                )}
              </div>
              <div className="card-actions">
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => onBookRoom(String(room.id))}
                >
                  Đặt phòng này
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
