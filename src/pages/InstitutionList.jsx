import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import './InstitutionList.css';

// Cache institutions data outside component
let cachedInstitutions = null;

function InstitutionList() {
  const [institutions, setInstitutions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    // Use cache if available
    if (cachedInstitutions) {
      setInstitutions(cachedInstitutions);
      setLoading(false);
      return;
    }
    
    // Fetch from API
    fetch('http://localhost:3080/api/institutions')
      .then(res => {
        if (!res.ok) throw new Error('Failed to fetch institutions');
        return res.json();
      })
      .then(data => {
        cachedInstitutions = data;
        setInstitutions(data);
        setLoading(false);
      })
      .catch(err => {
        setError(err.message);
        setLoading(false);
      });
  }, []);

  const handleInstitutionClick = (institutionId) => {
    navigate(`/institution/${institutionId}/students`);
  };

  if (loading) {
    return <div className="institution-list loading">Loading institutions...</div>;
  }

  if (error) {
    return <div className="institution-list error">Error: {error}</div>;
  }

  if (!institutions || institutions.length === 0) {
    return <div className="institution-list">No institutions found.</div>;
  }

  return (
    <div className="institution-list">
      <h1>Institutions</h1>
      <div className="table-container">
        <table>
          <thead>
            <tr>
              <th>Institution</th>
              <th>School</th>
              <th>Principal</th>
              <th>Phone</th>
              <th>District</th>
              <th>Address</th>
              <th>City</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {institutions.map((inst, index) => (
              <tr key={inst.institution || index}>
                <td>{inst.institution}</td>
                <td>{inst.school}</td>
                <td>{inst.principal}</td>
                <td>{inst.phone}</td>
                <td>{inst.district}</td>
                <td>{inst.address}</td>
                <td>{inst.city}</td>
                <td>
                  <button
                    className="view-students-btn"
                    onClick={() => handleInstitutionClick(inst.institution)}
                  >
                    View Students
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="table-info">
        Total: {institutions.length} institutions
      </div>
    </div>
  );
}

export default InstitutionList;
