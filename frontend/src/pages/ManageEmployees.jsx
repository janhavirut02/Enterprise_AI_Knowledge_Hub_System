import { useEffect, useState } from "react";

function ManageEmployees() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [employees, setEmployees] = useState([]);

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [loading, setLoading] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);

  // =================================================
  // LOAD EMPLOYEES
  // =================================================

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

  // Load employees when page opens
  useEffect(() => {
    loadEmployees();
  }, []);

  // =================================================
  // ADD EMPLOYEE
  // =================================================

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

        // Refresh employee list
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

  // =================================================
  // DELETE EMPLOYEE
  // =================================================

  const deleteEmployee = async (
    employeeId,
    employeeName
  ) => {
    setMessage("");
    setError("");

    // Confirmation message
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

        // Refresh employee list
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

  // =================================================
  // PAGE
  // =================================================

  return (
    <div style={{ padding: "30px" }}>

      <h1>Manage Employees</h1>

      <p>
        Admin can add and manage employees in the
        Enterprise AI Knowledge Hub.
      </p>

      {/* =========================================
          ADD EMPLOYEE FORM
      ========================================= */}

      <form
        onSubmit={addEmployee}
        style={{
          width: "400px",
          border: "1px solid #ccc",
          padding: "25px",
          borderRadius: "8px",
          marginBottom: "40px",
        }}
      >

        <h2>Add New Employee</h2>

        <label>
          Employee Name
        </label>

        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Enter employee name"
          style={{
            width: "100%",
            padding: "10px",
            marginTop: "5px",
            marginBottom: "15px",
            boxSizing: "border-box",
          }}
        />

        <label>
          Email
        </label>

        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Enter employee email"
          style={{
            width: "100%",
            padding: "10px",
            marginTop: "5px",
            marginBottom: "15px",
            boxSizing: "border-box",
          }}
        />

        <label>
          Password
        </label>

        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Enter temporary password"
          style={{
            width: "100%",
            padding: "10px",
            marginTop: "5px",
            marginBottom: "20px",
            boxSizing: "border-box",
          }}
        />

        <button
          type="submit"
          disabled={loading}
          style={{
            padding: "10px 20px",
            cursor: loading
              ? "not-allowed"
              : "pointer",
          }}
        >
          {loading
            ? "Adding..."
            : "Add Employee"}
        </button>

        {message && (
          <p style={{ marginTop: "15px" }}>
            <strong>{message}</strong>
          </p>
        )}

        {error && (
          <p style={{ marginTop: "15px" }}>
            <strong>{error}</strong>
          </p>
        )}

      </form>

      {/* =========================================
          EMPLOYEE LIST
      ========================================= */}

      <div>

        <h2>Employee List</h2>

        {employees.length === 0 ? (
          <p>
            No employees found.
          </p>
        ) : (
          <table
            style={{
              borderCollapse: "collapse",
              width: "100%",
              maxWidth: "900px",
            }}
          >

            <thead>
              <tr>

                <th
                  style={{
                    border: "1px solid #ccc",
                    padding: "12px",
                    textAlign: "left",
                  }}
                >
                  ID
                </th>

                <th
                  style={{
                    border: "1px solid #ccc",
                    padding: "12px",
                    textAlign: "left",
                  }}
                >
                  Name
                </th>

                <th
                  style={{
                    border: "1px solid #ccc",
                    padding: "12px",
                    textAlign: "left",
                  }}
                >
                  Email
                </th>

                <th
                  style={{
                    border: "1px solid #ccc",
                    padding: "12px",
                    textAlign: "left",
                  }}
                >
                  Role
                </th>

                <th
                  style={{
                    border: "1px solid #ccc",
                    padding: "12px",
                    textAlign: "center",
                  }}
                >
                  Action
                </th>

              </tr>
            </thead>

            <tbody>

              {employees.map((employee,index) => (
                

                <tr key={employee.id}>

                  <td
                    style={{
                      border: "1px solid #ccc",
                      padding: "12px",
                    }}
                  >
                    {index + 1}
                  </td>

                  <td
                    style={{
                      border: "1px solid #ccc",
                      padding: "12px",
                    }}
                  >
                    {employee.name}
                  </td>

                  <td
                    style={{
                      border: "1px solid #ccc",
                      padding: "12px",
                    }}
                  >
                    {employee.email}
                  </td>

                  <td
                    style={{
                      border: "1px solid #ccc",
                      padding: "12px",
                    }}
                  >
                    {employee.role}
                  </td>

                  <td
                    style={{
                      border: "1px solid #ccc",
                      padding: "12px",
                      textAlign: "center",
                    }}
                  >

                    {employee.role !== "admin" && (

                      <button
                        onClick={() =>
                          deleteEmployee(
                            employee.id,
                            employee.name
                          )
                        }
                        disabled={deleteLoading}
                        style={{
                          padding: "8px 15px",
                          cursor: deleteLoading
                            ? "not-allowed"
                            : "pointer",
                        }}
                      >
                        {deleteLoading
                          ? "Deleting..."
                          : "Delete"}
                      </button>

                    )}

                  </td>

                </tr>

              ))}

            </tbody>

          </table>
        )}

      </div>

    </div>
  );
}

export default ManageEmployees;