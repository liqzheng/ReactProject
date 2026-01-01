import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import './InstitutionDetail.css';

// Cache institution students data outside component (keyed by institution_id)
let cachedInstitutionStudents = {};
let cachedInstitutions = null;

function InstitutionDetail() {
  const { institutionId } = useParams();
  const navigate = useNavigate();
  const [students, setStudents] = useState([]);
  const [institution, setInstitution] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    // Load institution info
    const loadInstitution = async () => {
      if (cachedInstitutions) {
        const inst = cachedInstitutions.find(i => i.institution === institutionId);
        setInstitution(inst);
      } else {
        try {
          const res = await fetch('http://localhost:3080/api/institutions');
          const data = await res.json();
          cachedInstitutions = data;
          const inst = data.find(i => i.institution === institutionId);
          setInstitution(inst);
        } catch (err) {
          console.error('Failed to load institution:', err);
        }
      }
    };

    // Check cache for this institution's students
    if (cachedInstitutionStudents[institutionId]) {
      setStudents(cachedInstitutionStudents[institutionId]);
      setLoading(false);
      loadInstitution();
      return;
    }

    // Fetch students from API
    const loadStudents = async () => {
      try {
        const res = await fetch('http://localhost:3080/api/institution/studentRoster', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ institution_id: institutionId })
        });

        if (!res.ok) throw new Error('Failed to fetch students');
        
        const data = await res.json();
        cachedInstitutionStudents[institutionId] = data;
        setStudents(data);
        setError(null);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    loadStudents();
    loadInstitution();
  }, [institutionId]);

  if (loading) {
    return <div className="institution-detail loading">Loading students...</div>;
  }

  if (error) {
    return <div className="institution-detail error">Error: {error}</div>;
  }

  return (
    <div className="institution-detail">
      <div className="header-section">
        <button className="back-btn" onClick={() => navigate('/institutions')}>
          ← Back to Institutions
        </button>
        <h1>Students at {institution?.institution || institutionId}</h1>
        {institution && (
          <div className="institution-info">
            <p><strong>School:</strong> {institution.school}</p>
            <p><strong>Principal:</strong> {institution.principal}</p>
            <p><strong>City:</strong> {institution.city}</p>
          </div>
        )}
      </div>

      {students && students.length > 0 ? (
        <>
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>First Name</th>
                  <th>Last Name</th>
                  <th>Email</th>
                  <th>Gender</th>
                  <th>Date of Birth</th>
                  <th>Grade</th>
                </tr>
              </thead>
              <tbody>
                {students.map((s) => (
                  <tr key={s.id || s.uuid}>
                    <td>{s.id}</td>
                    <td>{s.first_name}</td>
                    <td>{s.last_name}</td>
                    <td>{s.primary_guardian_email}</td>
                    <td>{s.gender}</td>
                    <td>{s.dob}</td>
                    <td>{s.grade}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="table-info">
            Total: {students.length} students
          </div>
        </>
      ) : (
        <div className="no-students">No students found for this institution.</div>
      )}
    </div>
  );
}

export default InstitutionDetail;
