import { useState, useEffect } from 'react';

import {
  LayoutDashboard,
  Users,
  GraduationCap,
  Settings,
  Search,
  Plus,
  Pencil,
  Trash2,
  Menu,
  Download
} from 'lucide-react';

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from 'recharts';

import './App.css';

import {
  getStudents,
  addStudent,
  updateStudent,
  deleteStudent
} from './services/studentService';


function App() {

  // Student data
  const [students, setStudents] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const studentsPerPage = 5;

  // Search and filters
  const [search, setSearch] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('All');
  const [yearFilter, setYearFilter] = useState('All');

  // Student form
  const [form, setForm] = useState({
    name: '',
    reg: '',
    department: '',
    year: '',
    email: ''
  });

  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);

  // Loading and error states
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');


  // ==================================
  // FETCH STUDENTS FROM MONGODB
  // ==================================

  const fetchStudents = async () => {

    try {

      setError('');

      const data = await getStudents();

      setStudents(data);

      return true;

    } catch (err) {

      console.error('Error fetching students:', err);

      setError(
        err.response?.data?.message ||
        'Unable to load students. Please check your backend server.'
      );

      return false;

    } finally {

      setLoading(false);

    }

  };


  useEffect(() => {

    fetchStudents();

  }, []);


  // ==================================
  // DEPARTMENT AND YEAR DATA
  // ==================================

  const departments = [
    ...new Set(
      students.map(student => student.department)
    )
  ];

  const years = [
    ...new Set(
      students.map(student => student.year)
    )
  ];


  // ==================================
  // SEARCH AND FILTER STUDENTS
  // ==================================

  const filteredStudents = students.filter(student => {

    const searchMatch =
      `${student.name} ${student.reg} ${student.department} ${student.email}`
        .toLowerCase()
        .includes(search.toLowerCase());

    const departmentMatch =
      departmentFilter === 'All' ||
      student.department === departmentFilter;

    const yearMatch =
      yearFilter === 'All' ||
      student.year === yearFilter;

    return searchMatch && departmentMatch && yearMatch;

  });

  const indexOfLastStudent = currentPage * studentsPerPage;
const indexOfFirstStudent = indexOfLastStudent - studentsPerPage;

const currentStudents = filteredStudents.slice(
    indexOfFirstStudent,
    indexOfLastStudent
);

const totalPages = Math.ceil(
    filteredStudents.length / studentsPerPage
);


  // ==================================
  // DEPARTMENT ANALYTICS DATA
  // ==================================

  const departmentData = departments.map(department => ({

    department,

    students: students.filter(
      student => student.department === department
    ).length

  }));


  // ==================================
  // EXPORT STUDENTS TO CSV
  // ==================================

  const exportToCSV = () => {

    if (filteredStudents.length === 0) {

      alert('No student records available to export.');

      return;

    }

    const headers = [
      'Student Name',
      'Register Number',
      'Department',
      'Year',
      'Email'
    ];

    const rows = filteredStudents.map(student => [

      student.name,
      student.reg,
      student.department,
      student.year,
      student.email

    ]);

    const escapeCSV = value =>
      `"${String(value ?? '').replace(/"/g, '""')}"`;

    const csvContent = [

      headers.map(escapeCSV).join(','),

      ...rows.map(row =>
        row.map(escapeCSV).join(',')
      )

    ].join('\n');

    const blob = new Blob(

      ['\uFEFF' + csvContent],

      {
        type: 'text/csv;charset=utf-8;'
      }

    );

    const url = URL.createObjectURL(blob);

    const link = document.createElement('a');

    link.href = url;

    link.download = 'student_records.csv';

    document.body.appendChild(link);

    link.click();

    document.body.removeChild(link);

    URL.revokeObjectURL(url);

  };


  // ==================================
  // RESET STUDENT FORM
  // ==================================

  const resetForm = () => {

    setForm({

      name: '',
      reg: '',
      department: '',
      year: '',
      email: ''

    });

    setEditingId(null);

    setShowForm(false);

    setError('');

  };


  // ==================================
  // ADD OR UPDATE STUDENT
  // ==================================

  const handleSubmit = async (e) => {

    e.preventDefault();

    // Validate student name
if (form.name.trim().length < 3) {
  setError('Student name must contain at least 3 characters.');
  return;
}

// Validate register number
if (form.reg.trim().length < 3) {
  setError('Register number must contain at least 3 characters.');
  return;
}

// Validate department
if (form.department.trim() === '') {
  setError('Please enter the department.');
  return;
}

// Validate year
if (form.year.trim() === '') {
  setError('Please enter the student year.');
  return;
}

// Validate email
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

if (!emailPattern.test(form.email.trim())) {
  setError('Please enter a valid email address.');
  return;
}

    try {

      setSaving(true);

      setError('');

      if (editingId) {

        await updateStudent(editingId, form);

      } else {

        await addStudent(form);

      }

      const refreshed = await fetchStudents();

      if (refreshed) {

        resetForm();

      }

    } catch (err) {

      console.error('Error saving student:', err);

      setError(

        err.response?.data?.message ||
        'Unable to save student. Please try again.'

      );

    } finally {

      setSaving(false);

    }

  };


  // ==================================
  // EDIT STUDENT
  // ==================================

  const handleEdit = (student) => {

    setForm({

      name: student.name,
      reg: student.reg,
      department: student.department,
      year: student.year,
      email: student.email

    });

    setEditingId(student._id);

    setShowForm(true);

    setError('');

  };


  // ==================================
  // DELETE STUDENT
  // ==================================

  const handleDelete = async (id) => {

    const confirmDelete = window.confirm(
      'Are you sure you want to delete this student?'
    );

    if (!confirmDelete) return;

    try {

      setError('');

      await deleteStudent(id);

      await fetchStudents();

    } catch (err) {

      console.error('Error deleting student:', err);

      setError(

        err.response?.data?.message ||
        'Unable to delete student.'

      );

    }

  };


  // ==================================
  // CLEAR SEARCH AND FILTERS
  // ==================================

  const clearFilters = () => {

    setSearch('');

    setDepartmentFilter('All');

    setYearFilter('All');

  };


  // ==================================
  // DASHBOARD UI
  // ==================================

  return (

    <div className="app-container">

      {/* SIDEBAR */}

      <aside className="sidebar">

        <h2 className="logo">
          EduManage<span>.</span>
        </h2>

        <p className="menu-title">MENU</p>

        <div className="nav-item active">

          <LayoutDashboard size={20} />

          Dashboard

        </div>

        <div className="nav-item">

          <Users size={20} />

          Students

        </div>

        <div className="nav-item">

          <GraduationCap size={20} />

          Departments

        </div>

        <div className="nav-item">

          <Settings size={20} />

          Settings

        </div>

        <div className="sidebar-footer">

          <div className="profile-avatar">
            AD
          </div>

          <div>

            <strong>Admin User</strong>

            <small>Administrator</small>

          </div>

        </div>

      </aside>


      {/* MAIN CONTENT */}

      <main className="main-content">


        {/* TOP HEADER */}

        <header className="topbar">

          <div>

            <h1>Student Dashboard</h1>

            <p>
              Welcome back! Here's your student overview.
            </p>

          </div>

          <button className="menu-button" type="button">

            <Menu />

          </button>

        </header>


        {/* STATISTICS */}

        <section className="stats-container">


          {/* TOTAL STUDENTS */}

          <div className="stat-card">

            <div className="stat-icon blue">

              <Users />

            </div>

            <div>

              <p>Total Students</p>

              <h2>{students.length}</h2>

            </div>

          </div>


          {/* DEPARTMENTS */}

          <div className="stat-card">

            <div className="stat-icon purple">

              <GraduationCap />

            </div>

            <div>

              <p>Departments</p>

              <h2>
                {departments.length}
              </h2>

            </div>

          </div>


          {/* STUDENT RECORDS */}

          <div className="stat-card">

            <div className="stat-icon green">

              <Users />

            </div>

            <div>

              <p>Student Records</p>

              <h2>{students.length}</h2>

            </div>

          </div>


        </section>


        {/* ==================================
            DEPARTMENT ANALYTICS
        ================================== */}

        <section className="analytics-section">

          <div className="section-header">

            <div>

              <h2>Department Analytics</h2>

              <p>
                Student distribution across departments.
              </p>

            </div>

          </div>


          {loading ? (

            <p>Loading department analytics...</p>

          ) : departmentData.length > 0 ? (

            <div className="chart-container">

              <ResponsiveContainer
                width="100%"
                height={300}
              >

                <BarChart data={departmentData}>

                  <CartesianGrid
                    strokeDasharray="3 3"
                  />

                  <XAxis dataKey="department" />

                  <YAxis allowDecimals={false} />

                  <Tooltip />

                  <Bar
                    dataKey="students"
                    fill="#6366f1"
                    radius={[6, 6, 0, 0]}
                  />

                </BarChart>

              </ResponsiveContainer>

            </div>

          ) : (

            <p>No department data available.</p>

          )}

        </section>


        {/* ==================================
            STUDENT RECORDS
        ================================== */}

        <section className="student-section">


          {/* STUDENT HEADER AND BUTTONS */}

          <div className="section-header">

            <div>

              <h2>Student Records</h2>

              <p>
                Manage and monitor student information.
              </p>

            </div>


            {/* HEADER ACTION BUTTONS */}

            <div className="header-actions">


              {/* EXPORT CSV */}

              <button
                className="export-button"
                onClick={exportToCSV}
                type="button"
              >

                <Download size={18} />

                Export CSV

              </button>


              {/* ADD STUDENT */}

              <button
                className="add-button"
                onClick={() => {
                  setEditingId(null);

                  setForm({
                    name: '',
                    reg: '',
                    department: '',
                    year: '',
                    email: ''
                  });

                  setError('');

                  setShowForm(true);
                }}
                type="button"
              >

                <Plus size={18} />

                Add Student

              </button>


            </div>

          </div>


          {/* ERROR MESSAGE */}

          {error && (

            <p
              role="alert"
              style={{
                color: 'red',
                margin: '12px 0'
              }}
            >

              {error}

            </p>

          )}


          {/* ==================================
              SEARCH AND FILTERS
          ================================== */}

          <div className="search-filter-container">


            {/* SEARCH */}

            <div className="search-box">

              <Search size={19} />

              <input

                type="text"

                placeholder="Search name, register number, department or email..."

                value={search}

                onChange={e => setSearch(e.target.value)}

              />

            </div>


            {/* DEPARTMENT FILTER */}

            <select

              value={departmentFilter}

              onChange={e =>
                setDepartmentFilter(e.target.value)
              }

              className="filter-select"

            >

              <option value="All">
                All Departments
              </option>

              {departments.map(department => (

                <option
                  key={department}
                  value={department}
                >

                  {department}

                </option>

              ))}

            </select>


            {/* YEAR FILTER */}

            <select

              value={yearFilter}

              onChange={e =>
                setYearFilter(e.target.value)
              }

              className="filter-select"

            >

              <option value="All">
                All Years
              </option>

              {years.map(year => (

                <option
                  key={year}
                  value={year}
                >

                  {year}

                </option>

              ))}

            </select>


            {/* CLEAR FILTERS */}

            <button

              className="clear-filter-button"

              onClick={clearFilters}

              type="button"

            >

              Clear Filters

            </button>


          </div>


          {/* ==================================
              ADD / EDIT STUDENT FORM
          ================================== */}

          {showForm && (

            <form
              className="student-form"
              onSubmit={handleSubmit}
            >

              <h3>

                {editingId
                  ? 'Edit Student'
                  : 'Add New Student'}

              </h3>


              {/* STUDENT NAME */}

              <input

                type="text"

                placeholder="Student Name"

                value={form.name}

                onChange={e =>
                  setForm({
                    ...form,
                    name: e.target.value
                  })
                }

                required

              />


              {/* REGISTER NUMBER */}

              <input

                type="text"

                placeholder="Register Number"

                value={form.reg}

                onChange={e =>
                  setForm({
                    ...form,
                    reg: e.target.value
                  })
                }

                required

              />


              {/* DEPARTMENT */}

              <input

                type="text"

                placeholder="Department"

                value={form.department}

                onChange={e =>
                  setForm({
                    ...form,
                    department: e.target.value
                  })
                }

                required

              />


              {/* YEAR */}

              <input

                type="text"

                placeholder="Year"

                value={form.year}

                onChange={e =>
                  setForm({
                    ...form,
                    year: e.target.value
                  })
                }

                required

              />


              {/* EMAIL */}

              <input

                type="email"

                placeholder="Email Address"

                value={form.email}

                onChange={e =>
                  setForm({
                    ...form,
                    email: e.target.value
                  })
                }

                required

              />


              {/* FORM BUTTONS */}

              <div className="form-actions">


                {/* SAVE / UPDATE */}

                <button

                  type="submit"

                  className="add-button"

                  disabled={saving}

                >

                  {saving

                    ? 'Please wait...'

                    : editingId

                      ? 'Update Student'

                      : 'Save Student'

                  }

                </button>


                {/* CANCEL */}

                <button

                  type="button"

                  onClick={resetForm}

                  disabled={saving}

                >

                  Cancel

                </button>


              </div>

            </form>

          )}


          {/* ==================================
              STUDENT TABLE
          ================================== */}

          <div className="table-container">

            <table>


              {/* TABLE HEADER */}

              <thead>

                <tr>

                  <th>STUDENT NAME</th>

                  <th>REGISTER NO.</th>

                  <th>DEPARTMENT</th>

                  <th>YEAR</th>

                  <th>EMAIL</th>

                  <th>ACTIONS</th>

                </tr>

              </thead>


              {/* TABLE BODY */}

              <tbody>


                {/* LOADING */}

                {loading ? (

                  <tr>

                    <td
                      colSpan="6"
                      className="empty-message"
                    >

                      Loading students...

                    </td>

                  </tr>

                ) : filteredStudents.length > 0 ? (


                  // DISPLAY STUDENTS

                  currentStudents.map((student) => (

                    <tr key={student._id}>


                      <td>

                        <strong>
                          {student.name}
                        </strong>

                      </td>


                      <td>
                        {student.reg}
                      </td>


                      <td>
                        {student.department}
                      </td>


                      <td>
                        {student.year}
                      </td>


                      <td>
                        {student.email}
                      </td>


                      {/* ACTION BUTTONS */}

                      <td>


                        {/* EDIT */}

                        <button

                          className="action-btn edit"

                          onClick={() =>
                            handleEdit(student)
                          }

                          type="button"

                          aria-label={`Edit ${student.name}`}

                        >

                          <Pencil size={16} />

                        </button>


                        {/* DELETE */}

                        <button

                          className="action-btn delete"

                          onClick={() =>
                            handleDelete(student._id)
                          }

                          type="button"

                          aria-label={`Delete ${student.name}`}

                        >

                          <Trash2 size={16} />

                        </button>


                      </td>


                    </tr>

                  ))


                ) : (


                  // NO STUDENTS FOUND

                  <tr>

                    <td
                      colSpan="6"
                      className="empty-message"
                    >

                      No students found.

                    </td>

                  </tr>

                )}


              </tbody>

            </table>

          </div>


        </section>


      </main>

    </div>

  );

  <div className="pagination">
    <button
        onClick={() => setCurrentPage((page) => Math.max(page - 1, 1))}
        disabled={currentPage === 1}
    >
        Previous
    </button>

    <span>
        Page {currentPage} of {Math.max(totalPages, 1)}
    </span>

    <button
        onClick={() =>
            setCurrentPage((page) => Math.min(page + 1, totalPages))
        }
        disabled={currentPage >= totalPages || totalPages === 0}
    >
        Next
    </button>
</div>

}


export default App;