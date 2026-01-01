const API_BASE_URL = 'http://localhost:3080';

export const fetchStudents = async () => {
  const response = await fetch(`${API_BASE_URL}/api/students`);
  if (!response.ok) {
    throw new Error('Failed to fetch students');
  }
  return await response.json();
};

export const fetchInstitutionList = async () => {
  const response = await fetch(`${API_BASE_URL}/api/institutions`);
  if (!response.ok) {
    throw new Error('Failed to fetch institutions');
  }
  return await response.json();
};

export const fetchInstitutionStudents = async (institutionId) => {
  const response = await fetch(`${API_BASE_URL}/api/institution/studentRoster`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ institution_id: institutionId })
  });
  if (!response.ok) {
    throw new Error('Failed to fetch institution students');
  }
  return await response.json();
};

export const fetchStudentData = async (studentName) => {
  const response = await fetch(`${API_BASE_URL}/api/studentRoster`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ student_name: studentName })
  });
  if (!response.ok) {
    throw new Error('Failed to fetch student data');
  }
  return await response.json();
};