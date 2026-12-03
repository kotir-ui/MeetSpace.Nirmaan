import db from '../models/index.js';
import { Op } from 'sequelize';
import ActivityLog from '../../../models/ActivityLog.js';
import { hasPermission } from '../../../middleware/authorization.js';
import {
  sendBookingRequestMail,
  sendBookingSubmittedConfirmationMail,
  sendBookingCancelledMail,
} from '../../../services/emailService.js';
import { isRoomInMaintenanceWindow } from './roomController.js';

const { MeetingBooking, MeetingRoom, User, Department, BookingParticipant, ApprovalRequest, Notification, BookingStatusHistory } = db;

// Helper: Convert 12-hour time to 24-hour time
const convertTo24Hour = (timeStr) => {
  if (!timeStr) return null;
  const match = String(timeStr).trim().match(/^(\d{1,2}):(\d{2})\s?(AM|PM)?$/i);
  if (!match) return timeStr; // Already in 24-hour format or invalid
  let [ , hours, minutes, modifier ] = match;
  hours = parseInt(hours, 10);
  if (modifier) {
    if (modifier.toUpperCase() === 'PM' && hours < 12) hours += 12;
    if (modifier.toUpperCase() === 'AM' && hours === 12) hours = 0;
  }
  return `${String(hours).padStart(2, '0')}:${minutes}:00`;
};

// Helper: Generate unique booking number
const generateBookingNumber = async () => {
  const count = await MeetingBooking.count();
  const date = new Date();
  const year = date.getFullYear();
  return `BK-${year}-${String(count + 1).padStart(6, '0')}`;
};

// Helper: Check if time slots conflict
const checkTimeConflict = (start1, end1, start2, end2) => {
  return start1 < end2 && end1 > start2;
};

// Helper: Create notification
const createNotification = async (userId, title, message, type, bookingId = null) => {
  try {
    await Notification.create({
      user_id: userId,
      title,
      message,
      type,
      related_booking_id: bookingId,
    });
  } catch (error) {
    console.error('Failed to create notification:', error);
  }
};

// Helper: Log status change
const logStatusChange = async (bookingId, previousStatus, newStatus, changedById, reason = null) => {
  try {
    await BookingStatusHistory.create({
      meeting_booking_id: bookingId,
      previous_status: previousStatus,
      new_status: newStatus,
      changed_by_id: changedById,
      reason,
    });
  } catch (error) {
    console.error('Failed to log status change:', error);
  }
};

// Get all bookings (with role-based filtering)
export const getBookings = async (req, res) => {
  try {
    const userId = req.user.id;
    const userRole = req.user.role?.name || req.user.role;
    const { status, roomId, dateFrom, dateTo, departmentId, myBookings, my_bookings, myBookingsOnly } = req.query;

    // Auto-complete expired/past bookings to free up rooms automatically
    const now = new Date();
    const todayStr = now.toISOString().split('T')[0];
    const currentTimeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:00`;

    try {
      await MeetingBooking.update(
        { status: 'completed' },
        {
          where: {
            status: 'confirmed',
            [Op.or]: [
              { meeting_date: { [Op.lt]: todayStr } },
              {
                meeting_date: todayStr,
                end_time: { [Op.lte]: currentTimeStr },
              },
            ],
          },
        }
      );
    } catch (completeErr) {
      console.warn('Auto-complete past bookings warning:', completeErr.message);
    }

    let where = {};
    if (status) where.status = status;
    if (roomId) where.meeting_room_id = roomId;
    if (departmentId) where.department_id = departmentId;
    if (dateFrom || dateTo) {
      where.meeting_date = {};
      if (dateFrom) where.meeting_date[Op.gte] = dateFrom;
      if (dateTo) where.meeting_date[Op.lte] = dateTo;
    }

    // Filter by organizer only when explicitly requested (e.g., My Bookings tab)
    const filterMyBookingsOnly = myBookings === 'true' || my_bookings === 'true' || req.query.myBookingsOnly === 'true';
    if (filterMyBookingsOnly) {
      where.organizer_id = userId;
    }

    const bookings = await MeetingBooking.findAll({
      where,
      include: [
        { model: User, as: 'organizer', attributes: ['id', 'name', 'email'] },
        { model: MeetingRoom, as: 'room', attributes: ['id', 'name', 'capacity', 'location'] },
        { model: Department, as: 'department', attributes: ['id', 'name'] },
        {
          model: BookingParticipant,
          as: 'participants',
          include: [{ model: User, as: 'participant', attributes: ['id', 'name', 'email'] }],
        },
        {
          model: ApprovalRequest,
          as: 'approvals',
          include: [
            { model: User, as: 'approver', attributes: ['id', 'name', 'email'] },
          ],
        },
      ],
      order: [['meeting_date', 'ASC'], ['start_time', 'ASC']],
    });

    res.json({ success: true, data: bookings });
  } catch (error) {
    console.error('Error fetching bookings:', error);
    res.status(500).json({ success: false, error: error.message });
  }
};

// Extend meeting booking duration
export const extendBooking = async (req, res) => {
  try {
    const { id } = req.params;
    const { extensionMinutes } = req.body;
    const booking = await MeetingBooking.findByPk(id, {
      include: [
        { model: MeetingRoom, as: 'room' },
        { model: User, as: 'organizer' },
      ],
    });

    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    const minutesToAdd = parseInt(extensionMinutes, 10) || 30;
    const parts = (booking.end_time || '10:00:00').split(':').map(Number);
    let totalMinutes = parts[0] * 60 + parts[1] + minutesToAdd;
    const newEndH = String(Math.floor(totalMinutes / 60)).padStart(2, '0');
    const newEndM = String(totalMinutes % 60).padStart(2, '0');
    const newEndTime = `${newEndH}:${newEndM}:00`;

    // Check conflict for the requested extension window
    const conflict = await MeetingBooking.findOne({
      where: {
        meeting_room_id: booking.meeting_room_id,
        meeting_date: booking.meeting_date,
        id: { [Op.ne]: booking.id },
        status: { [Op.notIn]: ['cancelled', 'rejected', 'completed'] },
        start_time: { [Op.lt]: newEndTime },
        end_time: { [Op.gt]: booking.end_time },
      },
    });

    if (conflict) {
      return res.status(409).json({
        success: false,
        conflict: true,
        message: `Cannot extend room. Another reservation starts at ${conflict.start_time.slice(0, 5)}.`,
      });
    }

    const previousEndTime = booking.end_time;
    booking.end_time = newEndTime;
    booking.status = 'confirmed';
    await booking.save();

    await logStatusChange(
      booking.id,
      booking.status,
      booking.status,
      req.user.id,
      `Time extended by ${minutesToAdd} mins from ${previousEndTime} to ${newEndTime}`
    );

    await createNotification(
      booking.organizer_id,
      '⏰ Meeting Time Extended',
      `Your booking in "${booking.room?.name}" has been extended until ${newEndTime.slice(0, 5)}.`,
      'success',
      booking.id
    );

    res.json({
      success: true,
      message: `Meeting successfully extended by ${minutesToAdd} minutes until ${newEndTime.slice(0, 5)}!`,
      data: booking,
    });
  } catch (error) {
    console.error('Error extending booking:', error);
    res.status(500).json({ success: false, error: error.message });
  }
};

// Get single booking details
export const getBookingDetails = async (req, res) => {
  try {
    const { id } = req.params;

    const booking = await MeetingBooking.findByPk(id, {
      include: [
        { model: User, as: 'organizer', attributes: ['id', 'name', 'email'] },
        { model: MeetingRoom, as: 'room', attributes: ['id', 'name', 'capacity', 'location', 'floor'] },
        { model: Department, as: 'department', attributes: ['id', 'name'] },
        {
          model: BookingParticipant,
          as: 'participants',
          include: [{ model: User, as: 'participant', attributes: ['id', 'name', 'email'] }],
        },
        {
          model: ApprovalRequest,
          as: 'approvals',
          include: [
            { model: User, as: 'approver', attributes: ['id', 'name', 'email'] },
          ],
        },
        {
          model: BookingStatusHistory,
          as: 'statusHistory',
          include: [{ model: User, as: 'changedBy', attributes: ['id', 'name'] }],
          order: [['created_at', 'DESC']],
        },
      ],
    });

    if (!booking) {
      return res.status(404).json({ success: false, error: 'Booking not found' });
    }

    res.json({ success: true, data: booking });
  } catch (error) {
    console.error('Error fetching booking details:', error);
    res.status(500).json({ success: false, error: error.message });
  }
};

// Check room availability
export const checkAvailability = async (req, res) => {
  try {
    const { roomId, date, startTime, endTime } = req.query;

    const parsedStartTime = convertTo24Hour(startTime);
    const parsedEndTime = convertTo24Hour(endTime);

    // Validate inputs
    if (!roomId || !date || !startTime || !endTime) {
      return res.status(400).json({ success: false, error: 'Missing required parameters' });
    }

    // Check if room exists
    const room = await MeetingRoom.findByPk(roomId);
    if (!room) {
      return res.status(404).json({ success: false, error: 'Room not found' });
    }

    const maintBlock = isRoomInMaintenanceWindow(room, date, parsedStartTime, parsedEndTime);
    if (maintBlock) {
      return res.json({ success: true, available: false, conflicts: 1, reason: maintBlock });
    }

    // Check for conflicts (excluding rejected/cancelled bookings)
    const conflicts = await MeetingBooking.findAll({
      where: {
        meeting_room_id: roomId,
        meeting_date: date,
        status: { [Op.notIn]: ['rejected', 'cancelled', 'completed'] },
        [Op.or]: [
          { start_time: { [Op.lt]: parsedEndTime }, end_time: { [Op.gt]: parsedStartTime } },
        ],
      },
    });

    const isAvailable = conflicts.length === 0;
    res.json({ success: true, available: isAvailable, conflicts: conflicts.length });
  } catch (error) {
    console.error('Error checking availability:', error);
    res.status(500).json({ success: false, error: error.message });
  }
};

// Create booking
export const createBooking = async (req, res) => {
  try {
    const userId = req.user.id;
    const {
      title: reqTitle,
      purpose: reqPurpose,
      meetingDate: reqDate,
      meeting_date,
      startTime: reqStart,
      start_time,
      endTime: reqEnd,
      end_time,
      roomId: reqRoom,
      room_id,
      departmentId: reqDept,
      department_id,
      meetingType,
      meeting_type,
      participantsCount,
      participants_count,
      number_of_participants,
      externalParticipantsCount,
      isExternalMeeting,
      requiredFacilities,
      additionalNotes,
      participant_names,
      participants,
      recurrence_type,
      recurrenceType: reqRecurrenceType,
      recurrence_end_date,
      recurrenceEndDate: reqRecurrenceEndDate,
      custom_slots,
      customSlots: reqCustomSlots,
    } = req.body;

    const ALLOWED_MEETING_TYPES = [
      'internal_meeting',
      'client_meeting',
      'team_meeting',
      'board_meeting',
      'training',
      'presentation',
      'interview',
      'other',
    ];
    const title = reqTitle || reqPurpose || 'Meeting';
    const purpose = reqPurpose || title;
    const meetingDate = reqDate || meeting_date;
    const startTime = convertTo24Hour(reqStart || start_time);
    const endTime = convertTo24Hour(reqEnd || end_time);
    const roomId = reqRoom || room_id;
    const departmentId = reqDept || department_id || req.user.department_id;
    const rawMeetingType = meetingType || meeting_type;
    const finalMeetingType = ALLOWED_MEETING_TYPES.includes(rawMeetingType) ? rawMeetingType : 'internal_meeting';
    const finalParticipantsCount = participantsCount || participants_count || number_of_participants || 1;
    const notes = additionalNotes || participant_names || '';
    const recurrenceType = recurrence_type || reqRecurrenceType || null;
    const recurrenceEndDate = recurrence_end_date || reqRecurrenceEndDate || null;
    const customSlots = Array.isArray(custom_slots) ? custom_slots : (Array.isArray(reqCustomSlots) ? reqCustomSlots : null);

    // Validate required fields
    if (!title || !meetingDate || !startTime || !endTime || !roomId) {
      return res.status(400).json({ success: false, error: 'Missing required fields: title, meetingDate, startTime, endTime, roomId' });
    }

    // Check room exists
    const room = await MeetingRoom.findByPk(roomId);
    if (!room) {
      return res.status(404).json({ success: false, error: 'Room not found' });
    }

    if (room.status === 'inactive' || room.status === 'under_maintenance') {
      return res.status(400).json({ success: false, error: 'Room is not available' });
    }

    // Check room capacity limit
    if (room.capacity && finalParticipantsCount > room.capacity) {
      return res.status(400).json({
        success: false,
        error: `This room (${room.name}) allows maximum ${room.capacity} members only. You requested for ${finalParticipantsCount} members. In case you need to add more people, please choose another room with larger capacity.`,
      });
    }

    // Build target slots (single, recurring pattern, or custom dates & times)
    let targetSlots = [{ date: meetingDate, startTime, endTime }];
    if (recurrenceType === 'custom') {
      if (!customSlots || customSlots.length === 0) {
        return res.status(400).json({ success: false, error: 'Please add at least one Custom Date & Time slot.' });
      }
      targetSlots = customSlots.slice(0, 60).map((s) => ({
        date: s.date || s.meeting_date || meetingDate,
        startTime: convertTo24Hour(s.startTime || s.start_time || startTime),
        endTime: convertTo24Hour(s.endTime || s.end_time || endTime),
      }));
    } else if (recurrenceType) {
      if (!recurrenceEndDate) {
        return res.status(400).json({ success: false, error: 'Please select a Recurrence End Date.' });
      }
      if (recurrenceEndDate < meetingDate) {
        return res.status(400).json({ success: false, error: 'Recurrence End Date must be on or after the start date.' });
      }

      const generated = [];
      const cur = new Date(`${meetingDate}T00:00:00`);
      const end = new Date(`${recurrenceEndDate}T00:00:00`);
      while (cur <= end && generated.length < 60) {
        const day = cur.getDay();
        if (recurrenceType !== 'weekdays' || (day !== 0 && day !== 6)) {
          const y = cur.getFullYear();
          const m = String(cur.getMonth() + 1).padStart(2, '0');
          const d = String(cur.getDate()).padStart(2, '0');
          generated.push({ date: `${y}-${m}-${d}`, startTime, endTime });
        }
        if (recurrenceType === 'alternate_days') cur.setDate(cur.getDate() + 2);
        else if (recurrenceType === 'weekly') cur.setDate(cur.getDate() + 7);
        else if (recurrenceType === 'monthly') cur.setMonth(cur.getMonth() + 1);
        else cur.setDate(cur.getDate() + 1);
      }

      if (generated.length === 0) {
        return res.status(400).json({ success: false, error: 'No matching dates found in the selected recurrence range.' });
      }
      targetSlots = generated;
    }

    const targetDates = Array.from(new Set(targetSlots.map((s) => s.date)));

    // Check maintenance / pause-booking windows and conflicts across all target slots
    for (const slot of targetSlots) {
      const maintReason = isRoomInMaintenanceWindow(room, slot.date, slot.startTime, slot.endTime);
      if (maintReason) {
        return res.status(409).json({
          success: false,
          error: `Booking paused on ${slot.date}: ${maintReason}`,
        });
      }

      const slotConflict = await MeetingBooking.findOne({
        where: {
          meeting_room_id: roomId,
          meeting_date: slot.date,
          status: { [Op.notIn]: ['rejected', 'cancelled', 'completed'] },
          start_time: { [Op.lt]: slot.endTime },
          end_time: { [Op.gt]: slot.startTime },
        },
      });
      if (slotConflict) {
        return res.status(409).json({
          success: false,
          error: `Room is already booked on ${slot.date} (${slot.startTime.slice(0, 5)} - ${slot.endTime.slice(0, 5)})`,
        });
      }
    }

    // Create booking(s)
    const createdBookings = [];
    for (const slot of targetSlots) {
      const bookingNumber = await generateBookingNumber();
      const b = await MeetingBooking.create({
        booking_number: bookingNumber,
        title,
        purpose,
        meeting_date: slot.date,
        start_time: slot.startTime,
        end_time: slot.endTime,
        meeting_room_id: roomId,
        organizer_id: userId,
        department_id: departmentId || null,
        meeting_type: finalMeetingType,
        participants_count: finalParticipantsCount,
        external_participants_count: externalParticipantsCount || 0,
        is_external_meeting: isExternalMeeting || false,
        required_facilities: requiredFacilities,
        additional_notes: notes,
        status: 'pending_department_head',
      });

      if (participants && participants.length > 0) {
        const participantRecords = participants.map(p => ({
          meeting_booking_id: b.id,
          participant_id: p.id,
          is_required: p.isRequired !== false,
        }));
        await BookingParticipant.bulkCreate(participantRecords);
      }
      createdBookings.push(b);
    }

    const booking = createdBookings[0];
    const bookingNumber = booking.booking_number;

    // Fetch detailed requester info
    const requester = await User.findByPk(userId, {
      include: [
        { model: db.Role, as: 'role', attributes: ['name'] },
        { model: db.Department, as: 'departmentGroup', attributes: ['id', 'name', 'department_head_id'] },
      ],
    });

    const requesterName = requester?.name || 'Employee';
    const deptName = requester?.departmentGroup?.name || 'General';
    const roomName = room.name || 'Meeting Room';

    // 1. Resolve active Manager for requester's department
    const targetDeptId = departmentId || requester?.department_id;
    let managerUser = null;
    if (targetDeptId) {
      managerUser = await User.findOne({
        where: { department_id: targetDeptId, status: 'active', id: { [Op.ne]: userId } },
        include: [{
          association: 'role',
          where: { name: { [Op.in]: ['Manager', 'Department Head', 'Department Manager'] } },
        }],
      });
    }
    if (!managerUser && requester?.departmentGroup?.department_head_id) {
      managerUser = await User.findByPk(requester.departmentGroup.department_head_id);
    }
    if (!managerUser && targetDeptId) {
      const dept = await Department.findByPk(targetDeptId);
      if (dept?.department_head_id) {
        managerUser = await User.findByPk(dept.department_head_id);
      }
    }
    if (!managerUser && requester?.department_head_id) {
      managerUser = await User.findByPk(requester.department_head_id);
    }
    if (!managerUser && requester?.manager_id) {
      managerUser = await User.findByPk(requester.manager_id);
    }

    // 2. Resolve Room Handler (room_manager_id) and Admins / Super Admins
    let roomHandler = null;
    if (room.room_manager_id) {
      roomHandler = await User.findByPk(room.room_manager_id);
    }

    const adminUsers = await User.findAll({
      where: { status: 'active' },
      include: [{
        association: 'role',
        where: { name: { [Op.in]: ['Super Admin', 'Admin', 'Portal Admin'] } },
      }],
    });

    const handlerUsers = [...adminUsers];
    if (roomHandler && !handlerUsers.some((u) => u.id === roomHandler.id)) {
      handlerUsers.push(roomHandler);
    }

    // 3. Create Approval Requests & Status History for every created booking
    for (const b of createdBookings) {
      if (managerUser && managerUser.id !== userId) {
        await ApprovalRequest.create({
          meeting_booking_id: b.id,
          approver_id: managerUser.id,
          approver_type: 'department_head',
          status: 'pending',
        });
      }

      for (const handler of handlerUsers) {
        if (handler.id !== userId && (!managerUser || handler.id !== managerUser.id)) {
          try {
            await ApprovalRequest.create({
              meeting_booking_id: b.id,
              approver_id: handler.id,
              approver_type: 'hr',
              status: 'pending',
            });
          } catch (e) {
            // ignore duplicate entry if any
          }
        }
      }

      await logStatusChange(b.id, null, 'pending_department_head', userId, 'Initial booking creation');
    }

    const seriesLabel = createdBookings.length > 1
      ? `${createdBookings.length} recurring dates (${targetDates[0]} to ${targetDates[targetDates.length - 1]})`
      : `${meetingDate}`;

    if (managerUser && managerUser.id !== userId) {
      await createNotification(
        managerUser.id,
        '📋 New Booking Request - Department Head Approval Required',
        `Your team member ${requesterName} has requested ${roomName} on ${seriesLabel} from ${startTime} to ${endTime}. Please review and approve.`,
        'booking_request',
        booking.id
      );
    }

    for (const handler of handlerUsers) {
      if (handler.id !== userId) {
        await createNotification(
          handler.id,
          `🔔 New Room Booking Request (#${bookingNumber})`,
          `New request for "${roomName}" on ${seriesLabel} (${startTime} - ${endTime}) by ${requesterName} (${deptName}). Awaiting Manager & Admin review.`,
          'booking_request',
          booking.id
        );
      }
    }

    // 5. Notify organizer
    await createNotification(
      userId,
      '✅ Booking Request Submitted',
      `Your booking #${bookingNumber} for "${roomName}" on ${seriesLabel} (${startTime} - ${endTime}) has been submitted and alerted to your Manager and Room Handler for approval.`,
      'success',
      booking.id
    );

    // 6. Send Email confirmation to Employee & alert to Department Head, Room Handler, and Admins
    try {
      sendBookingSubmittedConfirmationMail({
        userEmail: requester?.email,
        userName: requesterName,
        bookingId: booking.id,
        bookingNumber: booking.booking_number,
        roomName,
        roomCode: room.room_number,
        title,
        meetingDate: seriesLabel,
        startTime,
        endTime,
      }).catch(mailErr => console.warn('Failed to send employee confirmation email:', mailErr.message));
    } catch (err) {
      console.warn('Unexpected error starting employee confirmation email:', err.message);
    }

    try {
      const handlerEmails = Array.from(
        new Set(handlerUsers.map((u) => u?.email).filter(Boolean))
      );
      sendBookingRequestMail({
        managerEmail: managerUser?.email,
        managerName: managerUser?.name || 'Department Head',
        adminEmails: handlerEmails,
        requesterName,
        requesterEmail: requester?.email,
        requesterDept: deptName,
        roomName,
        roomCode: room.room_number,
        bookingNumber: booking.booking_number,
        title,
        purpose: purpose || notes,
        meetingDate: seriesLabel,
        startTime,
        endTime,
      }).catch(mailErr => console.warn('Failed to send booking request email:', mailErr.message));
    } catch (err) {
      console.warn('Unexpected error starting email task:', err.message);
    }

    const msg = createdBookings.length > 1
      ? `${createdBookings.length} recurring bookings created successfully (${targetDates[0]} to ${targetDates[targetDates.length - 1]}).`
      : 'Booking created successfully';

    res.status(201).json({ success: true, data: booking, count: createdBookings.length, message: msg });
  } catch (error) {
    console.error('Error creating booking:', error);
    res.status(500).json({ success: false, error: error.message });
  }
};

// Update booking (if still pending)
export const updateBooking = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    const { title, purpose, startTime, endTime, roomId, participantsCount, additionalNotes, participants } = req.body;

    const parsedStartTime = convertTo24Hour(startTime);
    const parsedEndTime = convertTo24Hour(endTime);

    const booking = await MeetingBooking.findByPk(id);
    if (!booking) {
      return res.status(404).json({ success: false, error: 'Booking not found' });
    }

    // Only organizer can update
    if (booking.organizer_id !== userId) {
      return res.status(403).json({ success: false, error: 'Not authorized' });
    }

    // Can only update if pending
    if (!['pending_department_head', 'pending_hr'].includes(booking.status)) {
      return res.status(400).json({ success: false, error: 'Cannot update booking at this stage' });
    }

    // If room or time changed, check for conflicts
    if (roomId !== booking.meeting_room_id || startTime !== booking.start_time || endTime !== booking.end_time) {
      const newRoomId = roomId || booking.meeting_room_id;
      const newStartTime = parsedStartTime || booking.start_time;
      const newEndTime = parsedEndTime || booking.end_time;

      const conflicts = await MeetingBooking.findAll({
        where: {
          id: { [Op.ne]: id },
          meeting_room_id: newRoomId,
          meeting_date: booking.meeting_date,
          status: { [Op.notIn]: ['rejected', 'cancelled', 'completed'] },
          [Op.or]: [{ start_time: { [Op.lt]: newEndTime }, end_time: { [Op.gt]: newStartTime } }],
        },
      });

      if (conflicts.length > 0) {
        return res.status(409).json({ success: false, error: 'Room is already booked for this time slot' });
      }
    }

    // Update booking
    await booking.update({
      title: title || booking.title,
      purpose: purpose || booking.purpose,
      start_time: parsedStartTime || booking.start_time,
      end_time: parsedEndTime || booking.end_time,
      meeting_room_id: roomId || booking.meeting_room_id,
      participants_count: participantsCount || booking.participants_count,
      additional_notes: additionalNotes !== undefined ? additionalNotes : booking.additional_notes,
    });

    // Update participants if provided
    if (participants) {
      await BookingParticipant.destroy({ where: { meeting_booking_id: id } });
      const participantRecords = participants.map(p => ({
        meeting_booking_id: id,
        participant_id: p.id,
        is_required: p.isRequired !== false,
      }));
      await BookingParticipant.bulkCreate(participantRecords);
    }

    // Log modification
    await logStatusChange(id, booking.status, booking.status, userId, 'Booking updated');

    await createNotification(
      userId,
      'Booking Updated',
      `Your booking has been updated`,
      'modification',
      id
    );

    res.json({ success: true, data: booking, message: 'Booking updated successfully' });
  } catch (error) {
    console.error('Error updating booking:', error);
    res.status(500).json({ success: false, error: error.message });
  }
};

// Cancel booking
export const cancelBooking = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    const userRole = req.user?.role?.name || '';
    const reason = req.body?.reason || req.body?.cancellation_reason || 'Cancelled by user';

    const booking = await MeetingBooking.findByPk(id, {
      include: [
        { model: User, as: 'organizer', attributes: ['id', 'name', 'email', 'department_id'] },
        { model: MeetingRoom, as: 'room', attributes: ['id', 'name', 'room_number'] },
      ],
    });
    if (!booking) {
      return res.status(404).json({ success: false, error: 'Booking not found' });
    }

    if (!['pending_department_head', 'pending_hr', 'confirmed'].includes(booking.status)) {
      return res.status(409).json({
        success: false,
        error: `Cannot cancel a booking with status "${booking.status}"`,
      });
    }

    const canCancelPerm = await hasPermission(userId, 'Bookings', 'Cancel');
    if (!canCancelPerm) {
      return res.status(403).json({
        success: false,
        error: 'Forbidden: Your Bookings:Cancel permission has been revoked.',
      });
    }

    const bookingDeptId = booking.department_id || booking.organizer?.department_id;
    const isOrganizer = Number(booking.organizer_id) === Number(userId);
    const isAdmin = ['Super Admin', 'Admin', 'Portal Admin'].includes(userRole);
    const isDeptHead =
      ['Manager', 'Department Head', 'Department Manager'].includes(userRole) &&
      bookingDeptId &&
      Number(bookingDeptId) === Number(req.user.department_id);

    if (!isOrganizer && !isDeptHead && !isAdmin) {
      return res.status(403).json({
        success: false,
        error: 'Forbidden: Only the booking organizer, their Manager, or Portal Admin / Admin can cancel this booking.',
      });
    }

    const previousStatus = booking.status;
    await booking.update({
      status: 'cancelled',
      cancellation_reason: reason,
      cancelled_by_id: userId,
      cancelled_at: new Date(),
    });

    // Log status change & activity audit
    await logStatusChange(id, previousStatus, 'cancelled', userId, reason);
    try {
      await ActivityLog.create({
        user_id: userId,
        action: 'BOOKING_CANCELLED',
        entity_type: 'MeetingBooking',
        entity_id: booking.id,
        description: `Cancelled booking #${booking.booking_number} (${booking.title}). Reason: ${reason}`,
        ip_address: req.ip,
        user_agent: req.get('User-Agent'),
      });
    } catch (logErr) {
      console.warn('ActivityLog warning:', logErr.message);
    }

    // Notify participants
    const participants = await BookingParticipant.findAll({
      where: { meeting_booking_id: id },
      attributes: ['participant_id'],
    });

    for (const p of participants) {
      await createNotification(
        p.participant_id,
        'Booking Cancelled',
        `${booking.title} scheduled for ${booking.meeting_date} has been cancelled`,
        'cancellation',
        id
      );
    }

    // Send cancellation emails to Organizer, Department Head, and Admins
    try {
      let deptHead = null;
      if (bookingDeptId) {
        deptHead = await User.findOne({
          where: { department_id: bookingDeptId, status: 'active' },
          include: [{
            association: 'role',
            where: { name: { [Op.in]: ['Manager', 'Department Head', 'Department Manager'] } },
          }],
        });
      }
      const adminUsers = await User.findAll({
        where: { status: 'active' },
        include: [{ association: 'role', where: { name: { [Op.in]: ['Super Admin', 'Admin', 'Portal Admin'] } } }],
      });
      const adminEmails = adminUsers.map((u) => u.email).filter(Boolean);

      sendBookingCancelledMail({
        userEmail: booking.organizer?.email,
        userName: booking.organizer?.name || 'Employee',
        managerEmail: deptHead?.email,
        adminEmails,
        cancellerName: req.user?.name || userRole || 'User',
        replyTo: req.user?.email,
        roomName: booking.room?.name || 'Meeting Room',
        bookingNumber: booking.booking_number,
        title: booking.title,
        meetingDate: booking.meeting_date,
        startTime: booking.start_time,
        endTime: booking.end_time,
        reason,
      }).catch((mailErr) => console.warn('Failed to send cancellation email:', mailErr.message));
    } catch (mailErr) {
      console.warn('Unexpected cancellation email error:', mailErr.message);
    }

    res.json({ success: true, message: 'Booking cancelled successfully', data: booking });
  } catch (error) {
    console.error('Error cancelling booking:', error);
    res.status(500).json({ success: false, error: error.message });
  }
};

// Get dashboard summary
export const getDashboardSummary = async (req, res) => {
  try {
    const userId = req.user?.id;
    const today = new Date();
    const todayStr = today.toISOString().split('T')[0];

    // Total rooms
    const totalRooms = await MeetingRoom.count({
      where: { status: { [Op.ne]: 'inactive' } },
    });

    // Available rooms now (no bookings at current time)
    const currentTime = today.toTimeString().slice(0, 8); // HH:MM:SS
    const bookedNow = await MeetingBooking.count({
      where: {
        meeting_date: todayStr,
        start_time: { [Op.lte]: currentTime },
        end_time: { [Op.gt]: currentTime },
        status: { [Op.in]: ['confirmed', 'pending_department_head', 'pending_hr'] },
      },
    });
    const availableNow = totalRooms - bookedNow;

    // Pending approvals
    const pendingApprovals = await ApprovalRequest.count({
      where: {
        status: 'pending',
      },
    });

    // My bookings (current user)
    const myBookings = await MeetingBooking.count({
      where: {
        organizer_id: userId,
        status: { [Op.in]: ['confirmed', 'pending_department_head', 'pending_hr'] },
      },
    });

    res.json({
      success: true,
      data: {
        totalRooms,
        availableNow: Math.max(0, availableNow),
        pendingApprovals,
        myBookings,
      },
    });
  } catch (error) {
    console.error('Error fetching dashboard summary:', error);
    res.status(500).json({ success: false, error: error.message });
  }
};

export default { getBookings, getBookingDetails, checkAvailability, createBooking, updateBooking, cancelBooking, getDashboardSummary };
