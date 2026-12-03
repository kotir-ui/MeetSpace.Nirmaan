/**
 * Seed script to insert 200 dummy bookings across all rooms and users
 * spanning the past 3 months (90 days) up to today.
 * Run: node src/seeders/seedBookingsDummy.js
 */

import db from '../models/index.js';

const { sequelize, MeetingBooking, MeetingRoom, User, Department } = db;

const TOTAL_BOOKINGS = 200;

const TITLES = [
  'Weekly Team Standup',
  'Donor Impact Review',
  'Tech Sprint Planning',
  'Skill Development Workshop',
  'HR Onboarding Session',
  'Operations Sync-Up',
  'Quarterly Program Review',
  'Partner Alignment Call',
  'Curriculum Design Discussion',
  'Frontend Architecture Review',
  'Training Facilitator Briefing',
  'Volunteer Coordination Meet',
  'Budget & Grants Planning',
  'Candidate Technical Interview',
  'Leadership Strategy Huddle',
];

const MEETING_TYPES = [
  'internal_meeting',
  'team_meeting',
  'client_meeting',
  'board_meeting',
  'training',
  'presentation',
  'interview',
];

const FACILITIES_POOL = [
  ['projector', 'air_conditioning'],
  ['video_conference', 'whiteboard'],
  ['tv', 'air_conditioning'],
  ['projector', 'video_conference'],
  ['whiteboard'],
];

const TIME_SLOTS = [
  ['09:00:00', '10:00:00'],
  ['10:00:00', '11:00:00'],
  ['11:00:00', '12:30:00'],
  ['12:30:00', '13:30:00'],
  ['14:00:00', '15:00:00'],
  ['15:00:00', '16:30:00'],
  ['16:30:00', '17:30:00'],
  ['17:30:00', '18:00:00'],
];

function formatDate(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

async function seedDummyBookings() {
  try {
    await sequelize.authenticate();
    console.log('✅ Connected to database');

    const rooms = await MeetingRoom.findAll({ where: { status: 'available' } });
    const users = await User.findAll();
    const departments = await Department.findAll();

    if (!rooms.length || !users.length || !departments.length) {
      throw new Error('Rooms, users, and departments must exist before seeding bookings.');
    }

    const today = new Date();
    const todayStr = formatDate(today);

    // Track used (room_id, date, slotIndex) to avoid double-booking active slots
    const usedSlots = new Set();
    const batchTag = Date.now().toString().slice(-4);
    const records = [];

    let created = 0;
    let attempts = 0;

    while (created < TOTAL_BOOKINGS && attempts < 5000) {
      attempts++;

      // Bias slightly toward recent 30 days & today while covering full 90 days
      let daysAgo;
      if (created < 12) {
        daysAgo = 0; // Ensure today has bookings across rooms/users
      } else if (created < 45) {
        daysAgo = Math.floor(Math.random() * 7); // Last 7 days
      } else if (created < 110) {
        daysAgo = Math.floor(Math.random() * 30); // Last 30 days
      } else {
        daysAgo = Math.floor(Math.random() * 90); // Full past 3 months (90 days)
      }

      const d = new Date(today);
      d.setDate(d.getDate() - daysAgo);
      const dateStr = formatDate(d);

      const room = rooms[created % rooms.length];
      const slotIdx = Math.floor(Math.random() * TIME_SLOTS.length);
      const slotKey = `${room.id}|${dateStr}|${slotIdx}`;

      if (usedSlots.has(slotKey)) continue;
      usedSlots.add(slotKey);

      const user = users[(created + attempts) % users.length];
      const deptId = user.department_id || departments[created % departments.length].id;
      const [startTime, endTime] = TIME_SLOTS[slotIdx];

      let status;
      if (dateStr === todayStr) {
        const todayStatuses = ['confirmed', 'confirmed', 'pending_department_head', 'pending_hr', 'completed'];
        status = todayStatuses[created % todayStatuses.length];
      } else {
        const r = Math.random();
        if (r < 0.78) status = 'completed';
        else if (r < 0.9) status = 'cancelled';
        else status = 'rejected';
      }

      const maxCap = Math.max(1, room.capacity || 4);
      const participantsCount = Math.floor(Math.random() * maxCap) + 1;
      const isExternal = Math.random() < 0.2;

      records.push({
        booking_number: `BK-2026-D${batchTag}${String(created + 1).padStart(3, '0')}`,
        title: TITLES[(created + slotIdx) % TITLES.length],
        purpose: 'Scheduled workspace collaboration session.',
        meeting_date: dateStr,
        start_time: startTime,
        end_time: endTime,
        meeting_room_id: room.id,
        building: room.building || 'Building A',
        floor: room.floor || 1,
        organizer_id: user.id,
        department_id: deptId,
        meeting_type: MEETING_TYPES[created % MEETING_TYPES.length],
        participants_count: participantsCount,
        external_participants_count: isExternal ? 1 : 0,
        is_external_meeting: isExternal,
        required_facilities: FACILITIES_POOL[created % FACILITIES_POOL.length],
        additional_notes: 'Seeded dummy booking for 3-month utilization data.',
        status,
        cancellation_reason: status === 'cancelled' ? 'Schedule adjusted by organizer' : null,
        cancelled_by_id: status === 'cancelled' ? user.id : null,
        cancelled_at: status === 'cancelled' ? d : null,
      });

      created++;
    }

    await MeetingBooking.bulkCreate(records);
    const totalCount = await MeetingBooking.count();

    console.log(`✅ Inserted ${records.length} dummy bookings across ${rooms.length} rooms and ${users.length} users (past 90 days).`);
    console.log(`📊 Total bookings in database: ${totalCount}`);
    process.exit(0);
  } catch (err) {
    console.error('❌ Failed to seed dummy bookings:', err.message);
    process.exit(1);
  }
}

seedDummyBookings();
