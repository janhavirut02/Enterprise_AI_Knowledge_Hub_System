import { useEffect, useState } from "react";
import "./ManageEmployees.css";

function ManageEmployees() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [employees, setEmployees] = useState([]);

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [loading, setLoading] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);

  // LOAD EMPLOYEES
  const loadEmployees = async () => {
    try {
      const response = await fetch(
        "http://127.0.0.1:5000/employees"
      );

      const data = await response.json();

      if (data.status === "success") {
        setEmployees(data.employees);
      } else {
        setError(
          data.message || "Unable to load employees."
        );
      }
    } catch (err) {
      console.error("Load employees error:", err);
      setError("Unable to connect to backend.");
    }
  };

  useEffect(() => {
    loadEmployees();
  }, []);

  // ADD EMPLOYEE
  const addEmployee = async (event) => {
    event.preventDefault();

    setMessage("");
    setError("");

    if (
      !name.trim() ||
      !email.trim() ||
      !password.trim()
    ) {
      setError("Please fill all fields.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(
        "http://127.0.0.1:5000/add-employee",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            name: name.trim(),
            email: email.trim(),
            password: password.trim(),
          }),
        }
      );

      const data = await response.json();

      if (data.status === "success") {
        setMessage("Employee added successfully.");

        setName("");
        setEmail("");
        setPassword("");

        loadEmployees();
      } else {
        setError(
          data.message || "Unable to add employee."
        );
      }
    } catch (err) {
      console.error("Add employee error:", err);

      setError("Unable to connect to backend.");
    }

    setLoading(false);
  };

  // DELETE EMPLOYEE
  const deleteEmployee = async (
    employeeId,
    employeeName
  ) => {
    setMessage("");
    setError("");

    const confirmed = window.confirm(
      `Are you sure you want to delete ${employeeName}?`
    );

    if (!confirmed) {
      return;
    }

    setDeleteLoading(true);

    try {
      const response = await fetch(
        `http://127.0.0.1:5000/delete-employee/${employeeId}`,
        {
          method: "DELETE",
        }
      );

      const data = await response.json();

      if (data.status === "success") {
        setMessage("Employee deleted successfully.");

        loadEmployees();
      } else {
        setError(
          data.message || "Unable to delete employee."
        );
      }
    } catch (err) {
      console.error("Delete employee error:", err);

      setError("Unable to connect to backend.");
    }

    setDeleteLoading(false);
  };

  return (
    <div className="employees-page">

      {/* HEADER */}

      <div className="employees-header">

        <div className="employees-badge">
          👥 ADMIN MANAGEMENT
        </div>

        <h1>Manage Employees</h1>

        <p>
          Add and manage employees in the
          Enterprise AI Knowledge Hub.
        </p>

      </div>


      {/* ADD EMPLOYEE CARD */}

      <div className="employee-form-card">

        <div className="form-card-heading">

          <div className="form-icon">
            👤
          </div>

          <div>
            <h2>Add New Employee</h2>

            <p>
              Create an employee account for
              Knowledge Hub access.
            </p>
          </div>

        </div>


        <form onSubmit={addEmployee}>

          <div className="form-grid">

            <div className="form-field">

              <label>
                Employee Name
              </label>

              <input
                type="text"
                value={name}
                onChange={(e) =>
                  setName(e.target.value)
                }
                placeholder="Enter employee name"
              />

            </div>


            <div className="form-field">

              <label>
                Email Address
              </label>

              <input
                type="email"
                value={email}
                onChange={(e) =>
                  setEmail(e.target.value)
                }
                placeholder="Enter employee email"
              />

            </div>

          </div>


          <div className="form-field password-field">

            <label>
               Password
            </label>

            <input
              type="password"
              value={password}
              onChange={(e) =>
                setPassword(e.target.value)
              }
              placeholder="Enter temporary password"
            />

          </div>


          <button
            type="submit"
            disabled={loading}
            className={
              loading
                ? "add-employee-button disabled"
                : "add-employee-button"
            }
          >
            {loading
              ? "Adding..."
              : "Add Employee"}
          </button>

        </form>


        {/* MESSAGE */}

        {message && (
          <div className="employee-success">
            {message}
          </div>
        )}

        {error && (
          <div className="employee-error">
            {error}
          </div>
        )}

      </div>


      {/* EMPLOYEE LIST */}

      <div className="employee-list-card">

        <div className="list-header">

          <div>
            <h2>Employee List</h2>

            <p>
              Employees currently registered
              in the system.
            </p>
          </div>

          <span className="employee-count">
            {employees.length} Employees
          </span>

        </div>


        {employees.length === 0 ? (

          <div className="empty-employees">

            <div className="empty-employee-icon">
              👥
            </div>

            <h3>No employees found</h3>

            <p>
              Add an employee to see them
              listed here.
            </p>

          </div>

        ) : (

          <div className="employee-table-wrapper">

            <table className="employee-table">

              <thead>

                <tr>
                  <th>#</th>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Action</th>
                </tr>

              </thead>

              <tbody>

                {employees.map(
                  (employee, index) => (

                    <tr key={employee.id}>

                      <td>
                        {index + 1}
                      </td>

                      <td>
                        <div className="employee-name">

                          <div className="employee-avatar">
                            {employee.name
                              ?.charAt(0)
                              ?.toUpperCase()}
                          </div>

                          <strong>
                            {employee.name}
                          </strong>

                        </div>
                      </td>

                      <td>
                        <span className="employee-email">
                          {employee.email}
                        </span>
                      </td>

                      <td>
                        <span
                          className={
                            employee.role?.toLowerCase() ===
                            "admin"
                              ? "role-badge admin-role"
                              : "role-badge employee-role"
                          }
                        >
                          {employee.role}
                        </span>
                      </td>

                      <td>

                        {employee.role !== "admin" && (

                          <button
                            onClick={() =>
                              deleteEmployee(
                                employee.id,
                                employee.name
                              )
                            }
                            disabled={deleteLoading}
                            className="delete-button"
                          >
                            {deleteLoading
                              ? "Deleting..."
                              : "Delete"}
                          </button>

                        )}

                      </td>

                    </tr>

                  )
                )}

              </tbody>

            </table>

          </div>

        )}

      </div>

    </div>
  );
}

export default ManageEmployees;