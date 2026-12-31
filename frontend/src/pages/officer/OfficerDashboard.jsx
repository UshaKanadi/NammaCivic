import { useNavigate } from "react-router-dom";

function OfficerDashboard() {
  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.removeItem("nammaCivicToken");
    localStorage.removeItem("nammaCivicUser");

    navigate("/login");
  };

  return (
    <div className="portal-page">
      <header className="portal-header">
        <h2>NammaCivic – Officer Portal</h2>

        <button onClick={handleLogout}>
          Logout
        </button>
      </header>

      <main className="portal-content">
        <h1>Department Officer Dashboard</h1>

        <p>
          Welcome to your NammaCivic officer workspace.
        </p>

        <div className="portal-grid">
          <div className="portal-card">
            <h3>Assigned Complaints</h3>
            <p>View complaints assigned to your locality.</p>
          </div>

          <div className="portal-card">
            <h3>In Progress</h3>
            <p>Manage complaints currently being addressed.</p>
          </div>

          <div className="portal-card">
            <h3>Resolved Complaints</h3>
            <p>View complaints marked as resolved.</p>
          </div>

          <div className="portal-card">
            <h3>Complaint History</h3>
            <p>Review your previous complaint work.</p>
          </div>
        </div>
      </main>
    </div>  
  );
}

export default OfficerDashboard;