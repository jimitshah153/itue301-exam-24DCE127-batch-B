import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../utils/api';

export default function DoctorPanel() {
  const { user, token } = useAuth();
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusNote, setStatusNote] = useState('');

  useEffect(() => {
    let ignore = false;

    async function fetchDoctors() {
      try {
        const data = await apiRequest('/api/v1/doctors');
        if (!ignore) {
          setDoctors(data.doctors || []);
        }
      } catch {
        // Keep panel usable even if doctor list fails
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }

    fetchDoctors();
    return () => {
      ignore = true;
    };
  }, []);

  const handleToggleAvailability = async (doctorId) => {
    setStatusNote('');
    try {
      const data = await apiRequest(`/api/v1/doctors/${doctorId}`, {
        method: 'PATCH',
        token,
      });
      setDoctors((prev) =>
        prev.map((doc) => (doc._id === doctorId ? data.doctor : doc))
      );
      setStatusNote(data.message || 'Availability updated and cache invalidated.');
    } catch (err) {
      setStatusNote(err.message || 'Failed to update availability.');
    }
  };

  return (
    <section className="page-container">
      <div className="card">
        <h1>Doctor Panel</h1>
        <p className="subtitle">
          Welcome, {user?.name || 'Doctor'}. Manage clinic visit statuses and doctor availability.
        </p>

        <div className="placeholder-box">
          <h2>Patient Visit Status Updates</h2>
          <p>
            Placeholder for doctor queue and appointment status progression (
            <code>booked → checked-in → in-consultation → completed</code>).
          </p>
        </div>

        {statusNote && <div className="alert alert-success">{statusNote}</div>}

        <div className="doctor-availability-section">
          <h3>Quick Availability Toggle</h3>
          {loading ? (
            <p className="loading-state">Loading doctors…</p>
          ) : (
            <div className="doctor-list">
              {doctors.map((doc) => (
                <div key={doc._id} className="doctor-row">
                  <div>
                    <strong>{doc.name}</strong> ({doc.specialization}) — ₹
                    {doc.consultationFee}
                  </div>
                  <button
                    type="button"
                    className={doc.isAvailable ? 'btn-secondary btn-sm' : 'btn-primary btn-sm'}
                    onClick={() => handleToggleAvailability(doc._id)}
                  >
                    {doc.isAvailable ? 'Available (Set Unavailable)' : 'Unavailable (Set Available)'}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
