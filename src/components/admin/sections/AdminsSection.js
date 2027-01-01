function AdminsSection({
  isLoading,
  adminStats,
  admins,
  currentUser,
  adminForm,
  showAdminForm,
  editingAdminId,
  isSavingAdmin,
  handleToggleAdminForm,
  handleAdminFormChange,
  handleSaveAdmin,
  handleEditAdmin,
  handleDeleteAdmin,
  maintenanceMode,
  isSavingMaintenance,
  handleToggleMaintenance,
}) {
  return (
    <>
      <section className="admin-panel">
        <div className="admin-panel-head">
          <div>
            <h2>Site Maintenance</h2>
            <p>
              Turn this on to stop clients from registering, resetting a password, or applying for a loan.
            </p>
          </div>
        </div>
        <label className="admin-maintenance-toggle">
          <input
            type="checkbox"
            checked={Boolean(maintenanceMode)}
            onChange={handleToggleMaintenance}
            disabled={isSavingMaintenance}
          />
          <span>
            {maintenanceMode
              ? "On. The site is under maintenance. Please contact us on What's App."
              : 'Off. Clients can register, reset a password, and apply for a loan.'}
          </span>
        </label>
      </section>

      {!isLoading && (
        <section className="admin-metrics admin-metrics--duo">
          <article className="admin-metric-card">
            <div className="admin-metric-head">
              <span>Total Admins</span>
              <span className="admin-metric-icon">👤</span>
            </div>
            <strong>{adminStats.totalAdmins}</strong>
            <p>Standard admin accounts.</p>
          </article>

          <article className="admin-metric-card">
            <div className="admin-metric-head">
              <span>Total Super Admins</span>
              <span className="admin-metric-icon">🛡</span>
            </div>
            <strong>{adminStats.totalSuperAdmins}</strong>
            <p>Accounts with admin management access.</p>
          </article>
        </section>
      )}

      <section className="admin-panel">
        <div className="admin-panel-head">
          <div>
            <h2>Admin Management</h2>
            <p>
              {editingAdminId
                ? 'Update an existing admin account.'
                : 'Create admin accounts. A temporary password is emailed to each new admin.'}
            </p>
          </div>
          <div className="admin-panel-actions">
            <button
              type="button"
              className="admin-btn admin-btn--primary"
              onClick={handleToggleAdminForm}
            >
              {showAdminForm ? 'Cancel' : '+ Add Admin'}
            </button>
          </div>
        </div>

        {showAdminForm && (
          <form className="admin-form" onSubmit={handleSaveAdmin}>
            <div className="admin-form-grid">
              <label>
                First name
                <input
                  name="firstName"
                  value={adminForm.firstName}
                  onChange={handleAdminFormChange}
                  disabled={isSavingAdmin}
                  required
                />
              </label>
              <label>
                Last name
                <input
                  name="lastName"
                  value={adminForm.lastName}
                  onChange={handleAdminFormChange}
                  disabled={isSavingAdmin}
                  required
                />
              </label>
              <label>
                Email
                <input
                  type="email"
                  name="email"
                  value={adminForm.email}
                  onChange={handleAdminFormChange}
                  disabled={isSavingAdmin}
                  required
                />
              </label>
              <label>
                Phone
                <input
                  name="phone"
                  value={adminForm.phone}
                  onChange={handleAdminFormChange}
                  placeholder="0812345678, 264812345678 or +264812345678"
                  disabled={isSavingAdmin}
                  required
                />
              </label>
              <label>
                Role
                <select
                  name="role"
                  value={adminForm.role}
                  onChange={handleAdminFormChange}
                  disabled={isSavingAdmin}
                >
                  <option value="admin">Admin</option>
                  <option value="super_admin">Super Admin</option>
                </select>
              </label>
              {editingAdminId && (
                <label className="admin-checkbox-field">
                  <span>Active</span>
                  <input
                    type="checkbox"
                    name="isActive"
                    checked={adminForm.isActive}
                    onChange={handleAdminFormChange}
                    disabled={isSavingAdmin || Number(editingAdminId) === Number(currentUser.id)}
                  />
                </label>
              )}
            </div>
            <button
              type="submit"
              className="admin-btn admin-btn--primary"
              disabled={isSavingAdmin}
            >
              {isSavingAdmin ? (
                <>
                  <span className="admin-btn-spinner" aria-hidden="true" />
                  {editingAdminId ? 'Updating...' : 'Creating...'}
                </>
              ) : editingAdminId ? (
                'Update Admin'
              ) : (
                'Create Admin'
              )}
            </button>
          </form>
        )}

        {isLoading ? (
          <p className="admin-message">Loading admins...</p>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Phone</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {admins.length === 0 ? (
                  <tr>
                    <td colSpan="6">No admin accounts found.</td>
                  </tr>
                ) : (
                  admins.map((adminRecord) => (
                    <tr key={adminRecord.id}>
                      <td data-label="Name">{adminRecord.name}</td>
                      <td data-label="Email">{adminRecord.email}</td>
                      <td data-label="Phone">{adminRecord.phone}</td>
                      <td data-label="Role">
                        <span
                          className={`admin-role-badge${
                            adminRecord.role === 'super_admin' ? ' admin-role-badge--super' : ''
                          }`}
                        >
                          {adminRecord.roleLabel}
                        </span>
                      </td>
                      <td data-label="Status">
                        <span
                          className={
                            adminRecord.isActive
                              ? 'admin-status admin-status--approved'
                              : 'admin-status admin-status--danger'
                          }
                        >
                          {adminRecord.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td data-label="Actions">
                        <div className="admin-table-actions">
                          <button
                            type="button"
                            className="admin-action-link"
                            onClick={() => handleEditAdmin(adminRecord)}
                          >
                            Update
                          </button>
                          {adminRecord.id === currentUser.id ? (
                            <span className="admin-action-muted">Current account</span>
                          ) : (
                            <button
                              type="button"
                              className="admin-action-link admin-action-link--danger"
                              onClick={() => handleDeleteAdmin(adminRecord)}
                            >
                              Delete
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}

export default AdminsSection;
