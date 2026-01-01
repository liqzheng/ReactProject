import React, { useState, useEffect } from 'react';
import Plot from 'react-plotly.js';
import './Dashboard.css';

const API_BASE_URL = 'http://localhost:3080';

let cachedDashboardData = null;

function Dashboard() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [students, setStudents] = useState([]);
  const [institutions, setInstitutions] = useState([]);
  const [grades, setGrades] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [attendanceEnumMapping, setAttendanceEnumMapping] = useState([]);

  useEffect(() => {
    // Use cache if available
    if (cachedDashboardData) {
      setStudents(cachedDashboardData.students);
      setInstitutions(cachedDashboardData.institutions);
      setGrades(cachedDashboardData.grades);
      setAttendance(cachedDashboardData.attendance);
      setAttendanceEnumMapping(cachedDashboardData.attendanceEnumMapping);
      setLoading(false);
      return;
    }

    // Fetch all data from APIs
    const loadData = async () => {
      try {
        const [studentsRes, institutionsRes, gradesRes, attendanceRes, enumRes] = await Promise.all([
          fetch(`${API_BASE_URL}/api/students`),
          fetch(`${API_BASE_URL}/api/institutions`),
          fetch(`${API_BASE_URL}/api/dashboard/grades`),
          fetch(`${API_BASE_URL}/api/dashboard/attendance`),
          fetch(`${API_BASE_URL}/api/dashboard/attendance-enum`)
        ]);

        const [studentsData, institutionsData, gradesData, attendanceData, enumData] = await Promise.all([
          studentsRes.json(),
          institutionsRes.json(),
          gradesRes.json(),
          attendanceRes.json(),
          enumRes.json()
        ]);

        // Cache the data
        cachedDashboardData = {
          students: studentsData,
          institutions: institutionsData,
          grades: gradesData,
          attendance: attendanceData,
          attendanceEnumMapping: enumData
        };

        setStudents(studentsData);
        setInstitutions(institutionsData);
        setGrades(gradesData);
        setAttendance(attendanceData);
        setAttendanceEnumMapping(enumData);
        setError(null);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, []);

  // Calculate student count per institution
  const getStudentCountByInstitution = () => {
    const counts = {};
    students.forEach(student => {
      const inst = student.institution;
      counts[inst] = (counts[inst] || 0) + 1;
    });
    return counts;
  };

  // Calculate attendance rate trend
  const getAttendanceTrend = () => {
    const byDate = {};
    attendance.forEach(record => {
      const date = record.date;
      if (!byDate[date]) {
        byDate[date] = { present: 0, total: 0 };
      }
      byDate[date].total++;
      if (record.status === 1) { // Present
        byDate[date].present++;
      }
    });

    const dates = Object.keys(byDate).sort();
    const rates = dates.map(date => {
      const data = byDate[date];
      return (data.present / data.total) * 100;
    });

    return { dates, rates };
  };

  // Calculate grade distribution
  const getGradeDistribution = () => {
    const distribution = {};
    grades.forEach(grade => {
      Object.keys(grade).forEach(key => {
        if (key !== 'id' && key !== 'school_year' && key !== 'grading_quarter') {
          const value = grade[key];
          if (!distribution[key]) {
            distribution[key] = {};
          }
          distribution[key][value] = (distribution[key][value] || 0) + 1;
        }
      });
    });

    // Use early_literacy as example
    const earlyLiteracy = distribution.early_literacy || {};
    return {
      labels: Object.keys(earlyLiteracy),
      values: Object.values(earlyLiteracy)
    };
  };

  if (loading) {
    return <div className="dashboard loading">Loading dashboard data...</div>;
  }

  if (error) {
    return <div className="dashboard error">Error: {error}</div>;
  }

  const studentCounts = getStudentCountByInstitution();
  const attendanceTrend = getAttendanceTrend();
  const gradeDistribution = getGradeDistribution();

  const institutionNames = Object.keys(studentCounts);
  const studentCountsData = Object.values(studentCounts);

  return (
    <div className="dashboard">
      <h1>Admin Dashboard</h1>
      
      <div className="charts-container">
        {/* Chart 1: Student Count by Institution (Bar Chart) */}
        <div className="chart-card">
          <h2>Student Count by Institution</h2>
          <Plot
            data={[
              {
                x: institutionNames,
                y: studentCountsData,
                type: 'bar',
                marker: {
                  color: ['#1f77b4', '#ff7f0e', '#2ca02c', '#d62728', '#9467bd', '#8c564b', '#e377c2']
                }
              }
            ]}
            layout={{
              width: 700,
              height: 400,
              title: 'Number of Students per Institution',
              xaxis: { title: 'Institution' },
              yaxis: { title: 'Number of Students' },
              margin: { l: 50, r: 50, t: 50, b: 50 }
            }}
            config={{ responsive: true }}
          />
        </div>

        {/* Chart 2: Attendance Rate Trend (Line Chart) */}
        <div className="chart-card">
          <h2>Attendance Rate Trend</h2>
          <Plot
            data={[
              {
                x: attendanceTrend.dates,
                y: attendanceTrend.rates,
                type: 'scatter',
                mode: 'lines+markers',
                name: 'Attendance Rate',
                line: { color: '#2ca02c', width: 2 },
                marker: { size: 4 }
              }
            ]}
            layout={{
              width: 700,
              height: 400,
              title: 'Daily Attendance Rate (%)',
              xaxis: { title: 'Date' },
              yaxis: { title: 'Attendance Rate (%)', range: [0, 100] },
              margin: { l: 50, r: 50, t: 50, b: 100 }
            }}
            config={{ responsive: true }}
          />
        </div>

        {/* Chart 3: Grade Distribution (Pie Chart) */}
        <div className="chart-card">
          <h2>Grade Distribution (Early Literacy)</h2>
          <Plot
            data={[
              {
                labels: gradeDistribution.labels,
                values: gradeDistribution.values,
                type: 'pie',
                marker: {
                  colors: ['#ff9999', '#66b3ff', '#99ff99', '#ffcc99', '#ff99cc']
                }
              }
            ]}
            layout={{
              width: 500,
              height: 400,
              title: 'Distribution of Early Literacy Grades',
              margin: { l: 50, r: 50, t: 50, b: 50 }
            }}
            config={{ responsive: true }}
          />
        </div>
      </div>
    </div>
  );
}

export default Dashboard;
