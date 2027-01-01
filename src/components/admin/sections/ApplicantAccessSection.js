import AdminPagination from '../AdminPagination';
import { NAMIBIAN_REGIONS, REGION_TOWNS } from '../../../content/regions';

function ApplicantAccessSection({
  isLoading,
  users,
  pagination,
  page,
  setPage,
  updatingLoanBlockUserId,
  handleToggleUserLoanBlock,
  isExportingUsers,
  handleDownloadAllUsers,
  showClientForm,
  clientForm,
  isCreatingClient,
  handleToggleClientForm,
  handleClientFormChange,
  handleCreateClient,
}) {
  const towns = clientForm.region ? REGION_TOWNS[clientForm.region] || [] : [];

  return (
    <section className="admin-panel">
      <div className="admin-panel-head">
        <div>
          <h2>Loan Access</h2>
          <p>
            View users and block or unblock them from submitting new loan applications. Blocked users can still sign in to view or repay existing loans.
          </p>
        </div>
        <div className="admin-panel-actions">
          <button
            type="button"
            className="admin-btn"
            onClick={handleDownloadAllUsers}
            disabled={isExportingUsers}
          >
            {isExportingUsers ? 'Downloading...' : 'Download All Users'}
          </button>
          <button
            type="button"
            className="admin-btn admin-btn--primary"
            onClick={handleToggleClientForm}
            disabled={isCreatingClient}
          >
            {showClientForm ? 'Cancel' : '+ Add Client'}
          </button>
        </div>
      </div>

      {showClientForm && (
        <form className="admin-form" onSubmit={handleCreateClient}>
          <p className="admin-review-note admin-client-form-note">
            Create an account for a client who cannot register online. Share the phone number and
            temporary password with the client, and ask them to change the password after signing in.
          </p>
          <div className="admin-form-grid">
            <label>
              First name
              <input
                name="firstName"
                value={clientForm.firstName}
                onChange={handleClientFormChange}
                disabled={isCreatingClient}
                required
              />
            </label>
            <label>
              Last name
              <input
                name="lastName"
                value={clientForm.lastName}
                onChange={handleClientFormChange}
                disabled={isCreatingClient}
                required
              />
            </label>
            <label>
              Phone
              <input
                name="phone"
                type="tel"
                value={clientForm.phone}
                onChange={handleClientFormChange}
                placeholder="0812345678, 264812345678 or +264812345678"
                disabled={isCreatingClient}
                required
              />
            </label>
            <label>
              Age
              <input
                name="age"
                type="number"
                min="18"
                max="120"
                value={clientForm.age}
                onChange={handleClientFormChange}
                disabled={isCreatingClient}
                required
              />
            </label>
            <label>
              Region
              <select
                name="region"
                value={clientForm.region}
                onChange={handleClientFormChange}
                disabled={isCreatingClient}
                required
              >
                <option value="">Select region</option>
                {NAMIBIAN_REGIONS.map((region) => (
                  <option key={region} value={region}>
                    {region}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Town
              <select
                name="town"
                value={clientForm.town}
                onChange={handleClientFormChange}
                disabled={isCreatingClient || !clientForm.region}
                required
              >
                <option value="">
                  {clientForm.region ? 'Select town' : 'Select a region first'}
                </option>
                {towns.map((town) => (
                  <option key={town} value={town}>
                    {town}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Temporary password
              <input
                name="password"
                type="text"
                value={clientForm.password}
                onChange={handleClientFormChange}
                autoComplete="off"
                disabled={isCreatingClient}
                required
              />
              <small className="admin-field-hint">
                At least 8 characters, with an uppercase letter, a lowercase letter and a number.
              </small>
            </label>
          </div>
          <button
            type="submit"
            className="admin-btn admin-btn--primary"
            disabled={isCreatingClient}
          >
            {isCreatingClient ? 'Creating...' : 'Create Client'}
          </button>
        </form>
      )}

      {isLoading ? (
        <p className="admin-message">Loading users...</p>
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Phone</th>
                <th>Region</th>
                <th>Loan Access</th>
                <th>Reason</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.length === 0 ? (
                <tr>
                  <td colSpan="6">No users found.</td>
                </tr>
              ) : (
                users.map((userRecord) => {
                  const isUpdating = updatingLoanBlockUserId === userRecord.id;
                  return (
                    <tr key={userRecord.id}>
                      <td data-label="Name">{userRecord.name}</td>
                      <td data-label="Phone">{userRecord.phone}</td>
                      <td data-label="Region">{userRecord.region || '—'}</td>
                      <td data-label="Loan Access">
                        <span
                          className={
                            userRecord.isLoanBlocked
                              ? 'admin-status admin-status--danger'
                              : 'admin-status admin-status--approved'
                          }
                        >
                          {userRecord.isLoanBlocked ? 'Blocked' : 'Allowed'}
                        </span>
                      </td>
                      <td data-label="Reason">{userRecord.loanBlockReason || '—'}</td>
                      <td data-label="Actions">
                        <button
                          type="button"
                          className={`admin-btn ${
                            userRecord.isLoanBlocked ? 'admin-btn--primary' : 'admin-btn--danger'
                          }`}
                          disabled={isUpdating}
                          onClick={() => handleToggleUserLoanBlock(userRecord)}
                        >
                          {isUpdating
                            ? 'Updating...'
                            : userRecord.isLoanBlocked
                              ? 'Unblock'
                              : 'Block from Applying'}
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      )}

      {!isLoading && pagination.total > 0 && (
        <AdminPagination
          page={page}
          setPage={setPage}
          totalPages={pagination.totalPages}
          shownCount={users.length}
          total={pagination.total}
          label="users"
        />
      )}
    </section>
  );
}

export default ApplicantAccessSection;
