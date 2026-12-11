import AdminPagination from '../AdminPagination';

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
}) {
  return (
    <section className="admin-panel">
      <div className="admin-panel-head">
        <div>
          <h2>Loan Access</h2>
          <p>
            View users and block or unblock them from submitting new loan applications. Blocked users can still sign in to view or repay existing loans.
          </p>
        </div>
        <button
          type="button"
          className="admin-btn admin-btn--primary"
          onClick={handleDownloadAllUsers}
          disabled={isExportingUsers}
        >
          {isExportingUsers ? 'Downloading...' : 'Download All Users'}
        </button>
      </div>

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
