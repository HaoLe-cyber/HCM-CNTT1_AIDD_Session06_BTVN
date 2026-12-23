import {createServer} from 'node:http';
import {db} from './db.js';

const send = (response, status, body) => {
  response.writeHead(status, {'content-type': 'application/json; charset=utf-8'});
  response.end(JSON.stringify(body));
};

const ACTIVE_BOOKING_CONDITION = "COALESCE(b.status, 'active') != 'cancelled' AND b.cancelled_at IS NULL";

const mapBooking = (row) => ({
  id: row.id,
  roomId: row.room_id,
  roomName: row.room_name,
  owner: row.owner,
  title: row.title,
  date: row.date,
  startTime: row.start_time,
  endTime: row.end_time,
  status: row.status === 'cancelled' || row.cancelled_at ? 'cancelled' : 'active',
  cancelledAt: row.cancelled_at ?? null,
});

createServer(async (request, response) => {
  const url = new URL(request.url, 'http://localhost');

  if (request.method === 'GET' && url.pathname === '/api/rooms') {
    const rooms = db.prepare('SELECT id, name, capacity FROM rooms ORDER BY id ASC').all();
    const date = url.searchParams.get('date');
    if (!date) {
      return send(response, 200, rooms);
    }

    const bookings = db
      .prepare(
        `SELECT b.id, b.room_id, r.name AS room_name, b.owner, b.title, b.date, b.start_time, b.end_time, b.status, b.cancelled_at
         FROM bookings b
         JOIN rooms r ON r.id = b.room_id
         WHERE b.date = ? AND ${ACTIVE_BOOKING_CONDITION}
         ORDER BY b.start_time ASC, b.id ASC`,
      )
      .all(date);

    const byRoom = new Map();
    for (const row of bookings) {
      const list = byRoom.get(row.room_id) ?? [];
      list.push(mapBooking(row));
      byRoom.set(row.room_id, list);
    }

    return send(
      response,
      200,
      rooms.map((room) => ({...room, bookings: byRoom.get(room.id) ?? []})),
    );
  }

  if (request.method === 'GET' && url.pathname === '/api/bookings') {
    const owner = url.searchParams.get('owner');
    const date = url.searchParams.get('date');

    if (owner) {
      const rows = db
        .prepare(
          `SELECT b.id, b.room_id, r.name AS room_name, b.owner, b.title, b.date, b.start_time, b.end_time, b.status, b.cancelled_at
           FROM bookings b
           JOIN rooms r ON r.id = b.room_id
           WHERE b.owner = ?
           ORDER BY CASE WHEN COALESCE(b.status, 'active') = 'cancelled' OR b.cancelled_at IS NOT NULL THEN 1 ELSE 0 END,
                    b.date ASC, b.start_time ASC, b.id ASC`,
        )
        .all(owner);
      return send(response, 200, rows.map(mapBooking));
    }

    if (date) {
      const rows = db
        .prepare(
          `SELECT b.id, b.room_id, r.name AS room_name, b.owner, b.title, b.date, b.start_time, b.end_time, b.status, b.cancelled_at
           FROM bookings b
           JOIN rooms r ON r.id = b.room_id
           WHERE b.date = ? AND ${ACTIVE_BOOKING_CONDITION}
           ORDER BY b.start_time ASC, b.id ASC`,
        )
        .all(date);
      return send(response, 200, rows.map(mapBooking));
    }

    const rows = db
      .prepare(
        `SELECT b.id, b.room_id, r.name AS room_name, b.owner, b.title, b.date, b.start_time, b.end_time, b.status, b.cancelled_at
         FROM bookings b
         JOIN rooms r ON r.id = b.room_id
         ORDER BY b.date ASC, b.start_time ASC, b.id ASC`,
      )
      .all();
    return send(response, 200, rows.map(mapBooking));
  }

  if (request.method === 'POST' && url.pathname === '/api/bookings') {
    let raw = '';
    for await (const chunk of request) raw += chunk;
    let payload;
    try {
      payload = JSON.parse(raw || '{}');
    } catch {
      return send(response, 400, {error: 'Thông tin chưa hợp lệ'});
    }
    const {roomId, owner, title, date, startTime, endTime} = payload;
    const cleanTitle = typeof title === 'string' ? title.trim() : '';
    const cleanOwner = typeof owner === 'string' ? owner.trim() : '';
    const numericRoomId = Number(roomId);
    if (
      !Number.isInteger(numericRoomId) ||
      numericRoomId <= 0 ||
      !cleanOwner ||
      !cleanTitle ||
      !date ||
      !startTime ||
      !endTime ||
      endTime <= startTime
    ) {
      return send(response, 400, {error: 'Thông tin chưa hợp lệ'});
    }
    const room = db.prepare('SELECT id FROM rooms WHERE id = ?').get(numericRoomId);
    if (!room) {
      return send(response, 404, {error: 'Không tìm thấy phòng họp'});
    }
    const clash = db
      .prepare(
        `SELECT b.id FROM bookings b
         WHERE b.room_id = ? AND b.date = ? AND b.start_time < ? AND b.end_time > ?
           AND ${ACTIVE_BOOKING_CONDITION}`,
      )
      .get(numericRoomId, date, endTime, startTime);
    if (clash) return send(response, 409, {error: 'Phòng đã có người đặt trong giờ này'});
    const result = db
      .prepare(
        "INSERT INTO bookings (room_id, owner, title, date, start_time, end_time, status) VALUES (?, ?, ?, ?, ?, ?, 'active')",
      )
      .run(numericRoomId, cleanOwner, cleanTitle, date, startTime, endTime);
    return send(response, 201, {ok: true, id: Number(result.lastInsertRowid)});
  }

  const cancelMatch = url.pathname.match(/^\/api\/bookings\/(\d+)\/cancel$/);
  if (cancelMatch && (request.method === 'PATCH' || request.method === 'POST')) {
    const bookingId = Number(cancelMatch[1]);
    const existing = db.prepare('SELECT id, status, cancelled_at FROM bookings WHERE id = ?').get(bookingId);
    if (!existing) {
      return send(response, 404, {error: 'Không tìm thấy lịch đặt phòng'});
    }
    if (existing.status !== 'cancelled' && !existing.cancelled_at) {
      db.prepare("UPDATE bookings SET status = 'cancelled', cancelled_at = ? WHERE id = ?").run(
        new Date().toISOString(),
        bookingId,
      );
    }
    const updated = db
      .prepare(
        `SELECT b.id, b.room_id, r.name AS room_name, b.owner, b.title, b.date, b.start_time, b.end_time, b.status, b.cancelled_at
         FROM bookings b
         JOIN rooms r ON r.id = b.room_id
         WHERE b.id = ?`,
      )
      .get(bookingId);
    return send(response, 200, {ok: true, booking: mapBooking(updated)});
  }

  return send(response, 404, {error: 'Không tìm thấy'});
}).listen(5191, () => console.log('API: http://localhost:5191'));
