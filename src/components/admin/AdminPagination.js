function AdminPagination({ page, setPage, totalPages, shownCount, total, label }) {
  return (
    <div className="admin-pagination">
      <span>
        Showing {shownCount} of {total} {label}
      </span>
      <div className="admin-pagination-controls">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => setPage((current) => current - 1)}
        >
          ‹
        </button>
        <span>{page}</span>
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => setPage((current) => current + 1)}
        >
          ›
        </button>
      </div>
    </div>
  );
}

export default AdminPagination;
