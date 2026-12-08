import { Clock3, Video } from 'lucide-react';

const colors = { booked: 'blue', 'checked-in': 'teal', 'in-consultation': 'orange', completed: 'green', cancelled: 'gray' };
const statusLabel = { booked: 'Booked', 'checked-in': 'Checked in', 'in-consultation': 'In consultation', completed: 'Completed', cancelled: 'Cancelled' };

export default function AppointmentCard({ appointmentNo, doctorName, date, timeSlot, visitType, status, fee, onCancel, cancelling }) {
  const [year, month, day] = date.slice(0, 10).split('-');
  return <article className="ticket">
    <div className="ticket-date"><strong>{day}</strong><span>{month}/{year}</span></div>
    <div className="ticket-body">
      <div className="ticket-top"><h2>{doctorName}</h2><span className={'pill ' + colors[status]}>{statusLabel[status]}</span></div>
      <p className="ticket-meta"><Clock3 size={16} /> {day}/{month}/{year} · {timeSlot} · {visitType === 'video' ? 'Video consultation' : 'In-person visit'}
      {visitType === 'video' && <span className="video"><Video size={13} /> VIDEO</span>}</p>
      <div className="ticket-end"><small>{appointmentNo}</small><strong>₹{fee}</strong>{status === 'booked' && <button className="quiet cancel" disabled={cancelling} onClick={() => onCancel(appointmentNo)}>{cancelling ? 'Cancelling…' : 'Cancel'}</button>}</div>
    </div>
  </article>;
}
