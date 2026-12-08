import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, CalendarDays, Stethoscope, Video } from 'lucide-react';
import { api } from '../api';
import { useAuth } from '../AuthContext';

const times = ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '12:00', '12:30'];
const today = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Kolkata' }).format();

export default function BookAppointmentPage() {
  const { token, logout } = useAuth();
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [doctorId, setDoctorId] = useState('');
  const [date, setDate] = useState(today);
  const [timeSlot, setTimeSlot] = useState('');
  const [visitType, setVisitType] = useState('in-person');
  const [loadError, setLoadError] = useState('');
  const [error, setError] = useState('');
  const [receipt, setReceipt] = useState('');
  const [busy, setBusy] = useState(false);
  const selected = doctors.find(doctor => doctor._id === doctorId);
  const fee = selected && (visitType === 'video' ? Math.round(selected.consultationFee * 0.8) : selected.consultationFee);

  useEffect(() => {
    const controller = new AbortController();
    api('/doctors', { signal: controller.signal })
      .then(data => setDoctors(data.doctors))
      .catch(failure => { if (failure.name !== 'AbortError') setLoadError('Unable to load doctors. Please refresh and try again.'); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, []);

  async function submit(event) {
    event.preventDefault();
    setError('');
    setReceipt('');
    setBusy(true);
    try {
      const data = await api('/appointments', { method: 'POST', token, body: { doctorId, date, timeSlot, visitType } });
      setReceipt(data.appointmentNo);
      setTimeSlot('');
    } catch (failure) {
      if (failure.status === 401) logout();
      else setError(failure.message);
    } finally { setBusy(false); }
  }

  return <main className="shell workspace"><div className="heading"><div className="eyebrow"><CalendarDays size={17} /> Scheduling</div><h1>Book a visit</h1><p>Choose your doctor and a time that works for you.</p></div>
    {loading && <p role="status">Loading doctors…</p>}
    {loadError && <p className="message error" role="alert">{loadError}</p>}
    {!loading && !loadError && <form className="booking" onSubmit={submit}>
      <fieldset className="booking-fields" disabled={busy}>
        <label>Doctor<select required value={doctorId} onChange={event => setDoctorId(event.target.value)}><option value="">Choose a doctor</option>{doctors.map(doctor => <option key={doctor._id} value={doctor._id} disabled={!doctor.isAvailable}>{doctor.name} · {doctor.specialization}{doctor.isAvailable ? '' : ' (unavailable)'}</option>)}</select></label>
        <label>Visit date<input type="date" required min={today()} value={date} onChange={event => setDate(event.target.value)} /></label>
        <fieldset><legend>Visit type</legend><div className="visit-options">{[['in-person', 'In person', Stethoscope], ['video', 'Video', Video]].map(([value, label, Icon]) => <label className="choice" key={value}><input type="radio" name="type" checked={visitType === value} onChange={() => setVisitType(value)} /><span><Icon size={18} />{label}</span></label>)}</div></fieldset>
        <fieldset><legend>Time slot</legend><div className="slots">{times.map(time => <label className="choice" key={time}><input type="radio" name="time" checked={timeSlot === time} onChange={() => setTimeSlot(time)} required /><span>{time}</span></label>)}</div></fieldset>
      </fieldset>
      <aside className="summary"><h2>Visit summary</h2><p>{selected ? selected.name : 'Choose a doctor'}</p><p>{date && date.split('-').reverse().join('/')}{timeSlot && ' · ' + timeSlot}</p>
        <div className="fee" aria-live="polite">Payable fee: <strong>{fee == null ? '—' : '₹' + fee}</strong></div>
        <button className="primary" disabled={busy}>{busy ? 'Booking…' : 'Confirm booking'}<ArrowUpRight size={18} /></button>
        {error && <p className="message error" role="alert">{error}</p>}
        {receipt && <div className="message success" role="status">Booking confirmed.<small>{receipt}</small><Link to="/my-appointments">View my appointments</Link></div>}
      </aside>
    </form>}
  </main>;
}
