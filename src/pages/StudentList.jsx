import React, { useState, useEffect } from 'react';
import './StudentList.css';

// Cache students data outside component
let cachedStudents = null;

function StudentList() {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    // Use cache if available
    if (cachedStudents) {
      setStudents(cachedStudents);
      setLoading(false);
      return;
    }
    
    // Fetch from API
    fetch('http://localhost:3080/api/students')
      .then(res => {
        if (!res.ok) throw new Error('Failed to fetch students');
        return res.json();
      })
      .then(data => {
        cachedStudents = data;
        setStudents(data);
        setLoading(false);
      })
      .catch(err => {
        setError(err.message);
        setLoading(false);
      });
  }, []);

  if (loading) {
    return <div className="student-list loading">Loading students...</div>;
  }

  if (error) {
    return <div className="student-list error">Error: {error}</div>;
  }

  if (!students || students.length === 0) {
    return <div className="student-list">No students found.</div>;
  }

  return (
    <div className="student-list">
      <h1>All Students</h1>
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
              <th>Institution</th>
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
                <td>{s.institution}</td>
                <td>{s.grade}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="table-info">
        Total: {students.length} students
      </div>
    </div>
  );
}

export default StudentList;
