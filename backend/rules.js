const slots = Array.from({ length: 8 }, (_, i) => (9 + Math.floor(i / 2)).toString().padStart(2, '0') + (i % 2 ? ':30' : ':00'));
const progression = ['booked', 'checked-in', 'in-consultation', 'completed'];
const statuses = [...progression, 'cancelled'];
const visitTypes = ['in-person', 'video'];
const roles = ['patient', 'doctor', 'admin'];

module.exports = { slots, progression, statuses, visitTypes, roles };
