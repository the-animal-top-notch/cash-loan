import AdminPagination from '../AdminPagination';

function UsersSection({
  isLoading,
  users,
  pagination,
  page,
  setPage,
  openUserReview,
  isExportingUsers,
  handleDownloadAllUsers,
}) {
  return (
    <section className="admin-panel">
      <div className="admin-panel-head">
        <div>
          <h2>User Management</h2>
          <p>Review user statistics and payment behaviour before changing account access.</p>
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
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.length === 0 ? (
                <tr>
                  <td colSpan="5">No users found.</td>
                </tr>
              ) : (
                users.map((userRecord) => (
                  <tr key={userRecord.id}>
                    <td data-label="Name">{userRecord.name}</td>
                    <td data-label="Phone">{userRecord.phone}</td>
                    <td data-label="Region">{userRecord.region || '—'}</td>
                    <td data-label="Status">
                      <span className={userRecord.isActive ? 'admin-status admin-status--approved' : 'admin-status admin-status--danger'}>
                        {userRecord.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td data-label="Actions">
                      <button
                        type="button"
                        className="admin-action-link"
                        onClick={() => openUserReview(userRecord)}
                      >
                        Review
                      </button>
                    </td>
                  </tr>
                ))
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

export default UsersSection;
