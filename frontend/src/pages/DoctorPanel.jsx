import { useEffect, useState } from 'react';
import { ClipboardList, ArrowRight, CalendarDays, Phone, Mail } from 'lucide-react';
import { useAuth } from '../AuthContext';
import { api } from '../api';

const progression = ['booked', 'checked-in', 'in-consultation', 'completed'];
const statuses = ['All', ...progression, 'cancelled'];

export default function DoctorPanel() {
  const { token, user, logout } = useAuth();
  const [doctor, setDoctor] = useState(null);
  const [appointments, setAppointments] = useState([]);
  const [status, setStatus] = useState('All');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updating, setUpdating] = useState(null);

  async function loadAppointments(signal) {
    try {
      const data = await api('/appointments/doctor', { token, signal });
      setDoctor(data.doctor);
      setAppointments(data.appointments);
    } catch (failure) {
      if (failure.status === 401) logout();
      else if (failure.name !== 'AbortError') setError(failure.message);
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    loadAppointments(controller.signal);
    return () => controller.abort();
  }, [token, logout]);

  async function advance(appointment) {
    const index = progression.indexOf(appointment.status);
    if (index < 0 || index === progression.length - 1) return;
    setUpdating(appointment._id);
    setError('');
    try {
      const data = await api('/appointments/' + appointment._id + '/status', {
        token,
        method: 'PATCH',
        body: { status: progression[index + 1] }
      });
      setAppointments(items => items.map(item => item._id === appointment._id ? { ...item, status: data.appointment.status } : item));
    } catch (failure) {
      if (failure.status === 401) logout();
      else setError(failure.message);
    } finally {
      setUpdating(null);
    }
  }

  const filtered = appointments.filter(item => status === 'All' || item.status === status);

  return <main className="shell workspace">
    <div className="heading">
      <div className="eyebrow"><ClipboardList size={17} /> Clinic staff</div>
      <h1>Doctor panel</h1>
      <p>{doctor ? `${doctor.name} · ${doctor.specialization}` : user.name}</p>
    </div>

    <section className="journey" aria-label="Visit workflow">
      {['Booked', 'Checked in', 'In consultation', 'Completed'].map((step, index) => <div key={step}><span>{index + 1}</span>{step}{index < 3 && <ArrowRight size={18} />}</div>)}
    </section>

    <div className="filters">
      <label>Status<select value={status} onChange={event => setStatus(event.target.value)}>{statuses.map(value => <option key={value}>{value}</option>)}</select></label>
    </div>

    {loading && <p role="status">Loading your appointments…</p>}
    {error && <p className="message error" role="alert">{error}</p>}

    {!loading && !error && <div className="tickets">
      {filtered.length === 0 && <p className="empty">No appointments match this filter.</p>}
      {filtered.map(item => {
        const date = new Date(item.date);
        const nextIndex = progression.indexOf(item.status) + 1;
        const nextStatus = nextIndex > 0 && nextIndex < progression.length ? progression[nextIndex] : null;
        return <article className="ticket" key={item._id}>
          <div className="ticket-date"><strong>{date.toLocaleDateString(undefined, { day: '2-digit' })}</strong><span>{date.toLocaleDateString(undefined, { month: 'short', year: 'numeric' })}</span></div>
          <div className="ticket-body">
            <div className="ticket-top">
              <div><strong>{item.patientId?.name || 'Patient unavailable'}</strong><div className="ticket-meta"><CalendarDays size={15} /> {date.toLocaleDateString()} · {item.timeSlot} · {item.visitType}</div></div>
              <span className="pill blue">{item.status}</span>
            </div>
            <div className="ticket-meta"><Mail size={15} /> {item.patientId?.email || '—'} <Phone size={15} /> {item.patientId?.phone || '—'}</div>
            <div className="ticket-end">
              <small>{item.appointmentNo} · ₹{item.fee}</small>
              {nextStatus && <button className="primary" type="button" disabled={updating === item._id} onClick={() => advance(item)}>
                {updating === item._id ? 'Updating…' : 'Move to ' + nextStatus}
              </button>}
            </div>
          </div>
        </article>;
      })}
    </div>}
  </main>;
}
