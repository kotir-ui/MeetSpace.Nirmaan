import db from '../models/index.js';
import { Op } from 'sequelize';

const { MeetingRoom, RoomFacility, MeetingBooking } = db;

export const getPublicRoomCount = async (req, res) => {
  try {
    const count = await MeetingRoom.count();
    return res.json({ count });
  } catch (error) {
    return res.status(500).json({ count: 0 });
  }
};

export const getPublicRooms = async (req, res) => {
  try {
    const rooms = await MeetingRoom.findAll({
      include: [{ model: RoomFacility, as: 'facilities', attributes: ['facility_type'] }],
      attributes: ['id', 'name', 'room_number', 'capacity', 'floor'],
      order: [['floor', 'ASC'], ['room_number', 'ASC']],
    });
    return res.json({ data: rooms });
  } catch (error) {
    return res.status(500).json({ data: [], message: error.message });
  }
};

const convertTo24Hour = (timeStr) => {
  if (!timeStr) return null;
  const match = String(timeStr).trim().match(/^(\d{1,2}):(\d{2})\s?(AM|PM)?$/i);
  if (!match) return timeStr;
  let [, hours, minutes, modifier] = match;
  hours = parseInt(hours, 10);
  if (modifier) {
    if (modifier.toUpperCase() === 'PM' && hours < 12) hours += 12;
    if (modifier.toUpperCase() === 'AM' && hours === 12) hours = 0;
  }
  return `${String(hours).padStart(2, '0')}:${minutes}:00`;
};

export const isRoomInMaintenanceWindow = (room, dateStr, startTime, endTime) => {
  if (!room) return null;
  if (room.status && room.status !== 'available') {
    const reason = room.booking_availability?.maintenance_reason;
    return reason
      ? `Room is under maintenance: ${reason}`
      : `Room is currently ${room.status.replace(/_/g, ' ')}`;
  }
  const windows = room.booking_availability?.maintenance_windows;
  if (!Array.isArray(windows) || windows.length === 0 || !dateStr) return null;

  const parsedStart = convertTo24Hour(startTime) || '00:00:00';
  const parsedEnd = convertTo24Hour(endTime) || '23:59:59';

  for (const w of windows) {
    const startDate = w.start_date;
    const endDate = w.end_date || w.start_date;
    if (!startDate || dateStr < startDate || dateStr > endDate) continue;

    const wStart = convertTo24Hour(w.start_time) || '00:00:00';
    const wEnd = convertTo24Hour(w.end_time) || '23:59:59';
    if (parsedStart < wEnd && parsedEnd > wStart) {
      return w.reason || `Room bookings are paused for maintenance (${startDate} ${wStart.slice(0, 5)} - ${endDate} ${wEnd.slice(0, 5)})`;
    }
  }
  return null;
};

// Get all meeting rooms
export const getAllRooms = async (req, res) => {
  try {
    const { status, capacity, date, startTime, endTime, building } = req.query;

    let where = {};
    if (status) where.status = status;
    else if (date && startTime && endTime) where.status = 'available';
    if (capacity) where.capacity = { [Op.gte]: parseInt(capacity, 10) || capacity };
    if (building && String(building).trim()) {
      const b = String(building).trim();
      where[Op.or] = [
        { building: { [Op.like]: `%${b}%` } },
        { location: { [Op.like]: `%${b}%` } },
      ];
    }

    // Exclude rooms already booked for the requested date & time slot
    if (date && startTime && endTime) {
      const parsedStart = convertTo24Hour(startTime);
      const parsedEnd = convertTo24Hour(endTime);
      if (parsedStart && parsedEnd) {
        const conflictingBookings = await MeetingBooking.findAll({
          attributes: ['meeting_room_id'],
          where: {
            meeting_date: date,
            status: { [Op.notIn]: ['rejected', 'cancelled', 'completed'] },
            start_time: { [Op.lt]: parsedEnd },
            end_time: { [Op.gt]: parsedStart },
          },
          raw: true,
        });
        const bookedRoomIds = Array.from(new Set(conflictingBookings.map((b) => b.meeting_room_id).filter(Boolean)));
        if (bookedRoomIds.length > 0) {
          where.id = { [Op.notIn]: bookedRoomIds };
        }
      }
    }

    let rooms = await MeetingRoom.findAll({
      where,
      include: [{ model: RoomFacility, as: 'facilities', attributes: ['id', 'facility_type'] }],
      order: [['floor', 'ASC'], ['room_number', 'ASC']],
    });

    if (date && startTime && endTime) {
      const parsedStart = convertTo24Hour(startTime);
      const parsedEnd = convertTo24Hour(endTime);
      rooms = rooms.filter((r) => !isRoomInMaintenanceWindow(r, date, parsedStart, parsedEnd));
    }

    if (rooms.length === 0 && !status && !capacity && !(date && startTime && endTime)) {
      const defaultRooms = [
        {
          name: 'Sarvepalli Radhakrishnan Hall',
          room_number: 'CR-101',
          building: 'Main Block',
          floor: 1,
          location: '1st Floor - East Wing',
          room_type: 'conference_room',
          capacity: 18,
          status: 'available',
          description: 'Executive conference hall with video conferencing and smart board.',
        },
        {
          name: 'APJ Abdul Kalam Board Room',
          room_number: 'BR-201',
          building: 'Main Block',
          floor: 2,
          location: '2nd Floor - Executive Suite',
          room_type: 'board_room',
          capacity: 24,
          status: 'available',
          description: 'Board room for leadership sessions and strategic reviews.',
        },
        {
          name: 'Swami Vivekananda Meeting Room',
          room_number: 'MR-102',
          building: 'Main Block',
          floor: 1,
          location: '1st Floor - West Wing',
          room_type: 'meeting_room',
          capacity: 10,
          status: 'available',
          description: 'Medium team collaboration and meeting room.',
        },
        {
          name: 'Aryabhata Discussion Suite',
          room_number: 'DR-301',
          building: 'Innovation Block',
          floor: 3,
          location: '3rd Floor - Tech Wing',
          room_type: 'discussion_room',
          capacity: 8,
          status: 'available',
          description: 'Rapid discussion and agile breakout room.',
        },
        {
          name: 'Sir CV Raman Innovation Lab',
          room_number: 'TR-302',
          building: 'Innovation Block',
          floor: 3,
          location: '3rd Floor - South Wing',
          room_type: 'training_room',
          capacity: 30,
          status: 'available',
          description: 'Spacious training and interactive presentation hall.',
        },
        {
          name: 'Chanakya Strategy Room',
          room_number: 'MR-202',
          building: 'Main Block',
          floor: 2,
          location: '2nd Floor - North Wing',
          room_type: 'meeting_room',
          capacity: 12,
          status: 'available',
          description: 'Client meetings and department strategy room.',
        },
      ];

      try {
        await MeetingRoom.bulkCreate(defaultRooms, { ignoreDuplicates: true });
        rooms = await MeetingRoom.findAll({
          include: [{ model: RoomFacility, as: 'facilities', attributes: ['id', 'facility_type'] }],
          order: [['floor', 'ASC'], ['room_number', 'ASC']],
        });
      } catch (seedErr) {
        console.warn('Could not auto-seed rooms:', seedErr.message);
      }
    }

    res.json({ success: true, data: rooms });
  } catch (error) {
    console.error('Error fetching rooms:', error);
    res.status(500).json({ success: false, error: error.message });
  }
};

// Get available alternate rooms for date and time slot
export const getAvailableAlternates = async (req, res) => {
  try {
    const { date, startTime, endTime, excludeRoomId, minCapacity } = req.query;

    if (!date || !startTime || !endTime) {
      return res.status(400).json({ success: false, error: 'Missing date, startTime, or endTime' });
    }

    const where = {
      status: { [Op.in]: ['active', 'available'] },
    };
    if (excludeRoomId) {
      where.id = { [Op.ne]: excludeRoomId };
    }
    if (minCapacity) {
      where.capacity = { [Op.gte]: parseInt(minCapacity, 10) };
    }

    const allRooms = await MeetingRoom.findAll({
      where,
      include: [{ model: RoomFacility, as: 'facilities', attributes: ['id', 'facility_type'] }],
      order: [['capacity', 'ASC']],
    });

    const busyBookings = await MeetingBooking.findAll({
      where: {
        meeting_date: date,
        status: 'confirmed',
        [Op.or]: [
          {
            start_time: { [Op.lt]: endTime },
            end_time: { [Op.gt]: startTime },
          },
        ],
      },
      attributes: ['meeting_room_id'],
    });

    const busyRoomIds = new Set(busyBookings.map((b) => b.meeting_room_id));
    const availableRooms = allRooms.filter((r) => !busyRoomIds.has(r.id));

    res.json({ success: true, data: availableRooms });
  } catch (error) {
    console.error('Error fetching available alternate rooms:', error);
    res.status(500).json({ success: false, error: error.message });
  }
};

// Get room details
export const getRoomDetails = async (req, res) => {
  try {
    const { id } = req.params;

    const room = await MeetingRoom.findByPk(id, {
      include: [{ model: RoomFacility, as: 'facilities', attributes: ['id', 'facility_type'] }],
    });

    if (!room) {
      return res.status(404).json({ success: false, error: 'Room not found' });
    }

    res.json({ success: true, data: room });
  } catch (error) {
    console.error('Error fetching room details:', error);
    res.status(500).json({ success: false, error: error.message });
  }
};

const normalizeRoomType = (type) => {
  if (!type) return 'meeting_room';
  const t = String(type).toLowerCase().trim().replace(/[\s_-]+/g, '');
  if (t.includes('conf')) return 'conference_room';
  if (t.includes('board')) return 'board_room';
  if (t.includes('train')) return 'training_room';
  if (t.includes('interv')) return 'interview_room';
  if (t.includes('hud') || t.includes('disc')) return 'discussion_room';
  if (['conference_room', 'board_room', 'training_room', 'interview_room', 'meeting_room', 'discussion_room'].includes(type)) {
    return type;
  }
  return 'meeting_room';
};

// Create meeting room
export const createRoom = async (req, res) => {
  try {
    const name = req.body.name?.trim();
    const roomNumber = (req.body.room_number || req.body.roomNumber || '').trim();
    const building = (req.body.building || req.body.location || 'Main Building').trim();
    const location = (req.body.location || req.body.building || `${building} Floor ${req.body.floor || 1}`).trim();
    const capacity = req.body.capacity ? parseInt(req.body.capacity, 10) : null;
    const floor = req.body.floor !== undefined && req.body.floor !== '' ? parseInt(req.body.floor, 10) : 1;
    const description = req.body.description || '';
    const roomType = normalizeRoomType(req.body.room_type || req.body.roomType);
    const roomManagerId = req.body.room_manager_id || req.body.roomManagerId || null;
    const facilities = req.body.facilities;

    // Validate required fields
    if (!name || !roomNumber || !capacity || isNaN(capacity) || isNaN(floor)) {
      return res.status(400).json({ success: false, error: 'Missing required fields: Name, Room Number, and Capacity are required' });
    }

    // Check if room number already exists
    const existingRoom = await MeetingRoom.findOne({ where: { room_number: roomNumber } });
    if (existingRoom) {
      return res.status(409).json({ success: false, error: 'Room number already exists' });
    }

    // Create room
    const room = await MeetingRoom.create({
      name,
      room_number: roomNumber,
      building,
      location,
      capacity,
      floor,
      room_type: roomType,
      room_manager_id: roomManagerId,
      description,
      status: 'available',
    });

    // Add facilities if provided
    if (facilities && facilities.length > 0) {
      const facilityRecords = facilities.map(f => ({
        meeting_room_id: room.id,
        facility_type: f,
      }));
      await RoomFacility.bulkCreate(facilityRecords);

      // Reload with facilities
      await room.reload({ include: [{ model: RoomFacility, as: 'facilities' }] });
    }

    res.status(201).json({ success: true, data: room, message: 'Room created successfully' });
  } catch (error) {
    console.error('Error creating room:', error);
    res.status(500).json({ success: false, error: error.message });
  }
};

// Update meeting room
export const updateRoom = async (req, res) => {
  try {
    const { id } = req.params;
    const room = await MeetingRoom.findByPk(id);
    if (!room) {
      return res.status(404).json({ success: false, error: 'Room not found' });
    }

    const {
      name,
      roomNumber,
      room_number,
      building,
      location,
      capacity,
      floor,
      description,
      room_type,
      roomType,
      status,
      roomStatus,
      room_manager_id,
      roomManagerId,
      facilities,
    } = req.body;

    const updateData = {};
    if (name !== undefined) updateData.name = name.trim();
    if (roomNumber || room_number) updateData.room_number = (roomNumber || room_number).trim();
    if (building !== undefined) updateData.building = building.trim();
    if (location !== undefined) updateData.location = location.trim();
    if (capacity !== undefined) updateData.capacity = parseInt(capacity, 10);
    if (floor !== undefined) updateData.floor = parseInt(floor, 10);
    if (description !== undefined) updateData.description = description;
    if (room_type || roomType) updateData.room_type = normalizeRoomType(room_type || roomType);
    if (room_manager_id !== undefined || roomManagerId !== undefined) {
      updateData.room_manager_id = room_manager_id || roomManagerId || null;
    }
    if (status !== undefined || roomStatus !== undefined) {
      const s = status || roomStatus;
      updateData.status = s === 'active' ? 'available' : s;
    }

    // Update room details
    await room.update(updateData);

    // Update facilities if provided
    if (facilities) {
      await RoomFacility.destroy({ where: { meeting_room_id: id } });
      if (facilities.length > 0) {
        const facilityRecords = facilities.map(f => ({
          meeting_room_id: id,
          facility_type: f,
        }));
        await RoomFacility.bulkCreate(facilityRecords);
      }
    }

    // Reload with facilities
    await room.reload({ include: [{ model: RoomFacility, as: 'facilities' }] });

    res.json({ success: true, data: room, message: 'Room updated successfully' });
  } catch (error) {
    console.error('Error updating room:', error);
    res.status(500).json({ success: false, error: error.message });
  }
};

// Delete meeting room
export const deleteRoom = async (req, res) => {
  try {
    const { id } = req.params;

    const room = await MeetingRoom.findByPk(id);
    if (!room) {
      return res.status(404).json({ success: false, error: 'Room not found' });
    }

    // Check if room has active bookings
    const activeBookings = await MeetingBooking.count({
      where: {
        meeting_room_id: id,
        status: { [Op.notIn]: ['cancelled', 'rejected'] },
      },
    });

    if (activeBookings > 0) {
      return res.status(400).json({ success: false, error: 'Cannot delete room with active bookings' });
    }

    await room.destroy();
    res.json({ success: true, message: 'Room deleted successfully' });
  } catch (error) {
    console.error('Error deleting room:', error);
    res.status(500).json({ success: false, error: error.message });
  }
};

// Get room schedule for a date range
export const getRoomSchedule = async (req, res) => {
  try {
    const { id } = req.params;
    const { dateFrom, dateTo } = req.query;

    const room = await MeetingRoom.findByPk(id, {
      include: [{ model: RoomFacility, as: 'facilities' }],
    });

    if (!room) {
      return res.status(404).json({ success: false, error: 'Room not found' });
    }

    // Get bookings for this room in the date range
    const bookings = await MeetingBooking.findAll({
      where: {
        meeting_room_id: id,
        meeting_date: { [Op.between]: [dateFrom, dateTo] },
        status: { [Op.notIn]: ['cancelled', 'rejected'] },
      },
      order: [['meeting_date', 'ASC'], ['start_time', 'ASC']],
    });

    res.json({ success: true, data: { room, bookings } });
  } catch (error) {
    console.error('Error fetching room schedule:', error);
    res.status(500).json({ success: false, error: error.message });
  }
};

// Get room statistics
export const getRoomStats = async (req, res) => {
  try {
    const totalRooms = await MeetingRoom.count();
    const activeRooms = await MeetingRoom.count({ where: { status: 'available' } });
    const maintenanceRooms = await MeetingRoom.count({ where: { status: 'under_maintenance' } });
    const disabledRooms = await MeetingRoom.count({ where: { status: 'inactive' } });

    const totalCapacity = await MeetingRoom.sum('capacity');
    const averageCapacity = Math.ceil(totalCapacity / totalRooms) || 0;

    res.json({
      success: true,
      data: {
        totalRooms,
        activeRooms,
        maintenanceRooms,
        disabledRooms,
        totalCapacity: totalCapacity || 0,
        averageCapacity,
      },
    });
  } catch (error) {
    console.error('Error fetching room stats:', error);
    res.status(500).json({ success: false, error: error.message });
  }
};

// Update room maintenance status and/or schedule a pause-booking time window
export const updateRoomMaintenance = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, maintenanceReason, maintenanceWindow } = req.body;

    const room = await MeetingRoom.findByPk(id);
    if (!room) {
      return res.status(404).json({ success: false, error: 'Room not found' });
    }

    const updates = {};
    const existingAvail = room.booking_availability && typeof room.booking_availability === 'object'
      ? { ...room.booking_availability }
      : {};

    if (status && ['available', 'under_maintenance', 'inactive'].includes(status)) {
      updates.status = status;
      if (status === 'under_maintenance') {
        existingAvail.maintenance_reason = maintenanceReason || 'General Maintenance';
        existingAvail.maintenance_updated_by = req.user?.name || 'Admin';
        existingAvail.maintenance_updated_at = new Date().toISOString();
      } else if (status === 'available') {
        delete existingAvail.maintenance_reason;
        delete existingAvail.maintenance_updated_by;
        delete existingAvail.maintenance_updated_at;
      }
      updates.booking_availability = existingAvail;
    }

    if (maintenanceWindow) {
      const { start_date, end_date, start_time, end_time, reason } = maintenanceWindow;
      if (!start_date) {
        return res.status(400).json({ success: false, error: 'Start date is required for maintenance window' });
      }
      const existingWindows = Array.isArray(existingAvail.maintenance_windows)
        ? [...existingAvail.maintenance_windows]
        : [];

      existingWindows.push({
        id: `mw-${Date.now()}`,
        start_date,
        end_date: end_date || start_date,
        start_time: start_time || '09:00',
        end_time: end_time || '18:00',
        reason: reason || 'Scheduled Maintenance / Booking Paused',
        paused_by: req.user?.name || 'Admin',
        created_at: new Date().toISOString(),
      });

      existingAvail.maintenance_windows = existingWindows;
      updates.booking_availability = existingAvail;
    }

    await room.update(updates);
    const updated = await MeetingRoom.findByPk(id, {
      include: [{ model: RoomFacility, as: 'facilities', attributes: ['id', 'facility_type'] }],
    });

    res.json({ success: true, message: 'Room maintenance settings updated', data: updated });
  } catch (error) {
    console.error('Error updating room maintenance:', error);
    res.status(500).json({ success: false, error: error.message });
  }
};

// Remove a scheduled maintenance / pause-booking window
export const removeMaintenanceWindow = async (req, res) => {
  try {
    const { id, windowId } = req.params;
    const room = await MeetingRoom.findByPk(id);
    if (!room) {
      return res.status(404).json({ success: false, error: 'Room not found' });
    }

    const existingAvail = room.booking_availability && typeof room.booking_availability === 'object'
      ? { ...room.booking_availability }
      : {};
    const existingWindows = Array.isArray(existingAvail.maintenance_windows)
      ? existingAvail.maintenance_windows
      : [];

    existingAvail.maintenance_windows = existingWindows.filter((w) => w.id !== windowId);
    await room.update({ booking_availability: existingAvail });

    const updated = await MeetingRoom.findByPk(id, {
      include: [{ model: RoomFacility, as: 'facilities', attributes: ['id', 'facility_type'] }],
    });

    res.json({ success: true, message: 'Maintenance pause window removed', data: updated });
  } catch (error) {
    console.error('Error removing maintenance window:', error);
    res.status(500).json({ success: false, error: error.message });
  }
};

export default {
  getAllRooms,
  getRoomDetails,
  createRoom,
  updateRoom,
  deleteRoom,
  getRoomSchedule,
  getRoomStats,
  updateRoomMaintenance,
  removeMaintenanceWindow,
};
