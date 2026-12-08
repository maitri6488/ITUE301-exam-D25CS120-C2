import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, CalendarDays } from 'lucide-react';
import AppointmentCard from '../components/AppointmentCard';
import { useAuth } from '../AuthContext';
import { api } from '../api';

const states = ['booked', 'checked-in', 'in-consultation', 'completed', 'cancelled'];

export default function MyAppointmentsPage() {
  const { token, user, logout } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [status, setStatus] = useState('All');
  const [visitType, setVisitType] = useState('All');
  const [cancelling, setCancelling] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    api('/appointments/my', { token, signal: controller.signal })
      .then(data => setAppointments(data.appointments))
      .catch(failure => {
        if (failure.status === 401) logout();
        else if (failure.name !== 'AbortError') setError('Unable to load your appointments. Please try again.');
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [token, logout]);

  async function cancel(appointmentNo) {
    const current = appointments.find(item => item.appointmentNo === appointmentNo);
    setCancelling(appointmentNo);
    setActionError('');
    try {
      const data = await api('/appointments/' + current._id + '/cancel', { method: 'PATCH', token });
      setAppointments(items => items.map(item => item._id === current._id ? data.appointment : item));
    } catch (failure) {
      if (failure.status === 401) logout();
      else setActionError(failure.message);
    } finally { setCancelling(null); }
  }

  const filtered = appointments.filter(item => (status === 'All' || item.status === status) && (visitType === 'All' || item.visitType === visitType));
  return <main className="shell workspace">
    <div className="heading with-action"><div><div className="eyebrow"><CalendarDays size={17} /> {user.name}</div><h1>My appointments</h1><p>View your bookings and follow each visit’s progress.</p></div><Link className="primary" to="/book">Book a visit <ArrowUpRight size={18} /></Link></div>
    <div className="filters"><label>Status<select value={status} onChange={event => setStatus(event.target.value)}>{['All', ...states].map(value => <option key={value}>{value}</option>)}</select></label>
      <label>Visit type<select value={visitType} onChange={event => setVisitType(event.target.value)}>{['All', 'in-person', 'video'].map(value => <option key={value}>{value}</option>)}</select></label></div>
    {loading && <p role="status">Loading appointments…</p>}
    {error && <p className="message error" role="alert">{error}</p>}
    {actionError && <p className="message error" role="alert">{actionError}</p>}
    {!loading && !error && <div className="tickets">
      {filtered.length === 0 && <p className="empty">{appointments.length ? 'No appointments match these filters.' : 'You don’t have any appointments yet.'}</p>}
      {filtered.map(item => <AppointmentCard key={item._id} {...item} doctorName={item.doctorId?.name || 'Doctor unavailable'} onCancel={cancel} cancelling={cancelling === item.appointmentNo} />)}
    </div>}
  </main>;
}
