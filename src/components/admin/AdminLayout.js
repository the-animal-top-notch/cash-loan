function AdminLayout({
  children,
  modals,
  navItems,
  activeNav,
  setActiveNav,
  setPage,
  setSearch,
  search,
  searchPlaceholder,
  headerFilters,
  title,
  sidebarOpen,
  closeSidebar,
  toggleSidebar,
  adminName,
  adminRoleLabel,
  handleLogout,
}) {
  return (
    <div className={`admin-layout${sidebarOpen ? ' admin-layout--sidebar-open' : ''}`}>
      <button
        type="button"
        className="admin-sidebar-backdrop"
        onClick={closeSidebar}
        aria-label="Close menu"
        tabIndex={sidebarOpen ? 0 : -1}
      />

      <aside className="admin-sidebar">
        <div className="admin-sidebar-top">
          <div className="admin-brand">
            <span className="admin-brand-mark" aria-hidden="true">IP</span>
            <div className="admin-brand-copy">
              <strong>Instant Path</strong>
              <small>Admin Console</small>
            </div>
          </div>
          <button
            type="button"
            className="admin-sidebar-close"
            onClick={closeSidebar}
            aria-label="Close menu"
          >
            ×
          </button>
        </div>

        <div className="admin-profile">
          <div className="admin-profile-avatar" aria-hidden="true">
            {(adminName || 'A').charAt(0).toUpperCase()}
          </div>
          <div>
            <strong>{adminName}</strong>
            <span>{adminRoleLabel}</span>
          </div>
        </div>

        <nav className="admin-nav">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`admin-nav-item${activeNav === item.id ? ' is-active' : ''}`}
              onClick={() => {
                setActiveNav(item.id);
                setPage(1);
                setSearch('');
                closeSidebar();
              }}
            >
              <span aria-hidden="true">{item.icon}</span>
              {item.label}
            </button>
          ))}
        </nav>

        <button
          type="button"
          className="admin-logout"
          onClick={() => {
            closeSidebar();
            handleLogout();
          }}
        >
          Logout
        </button>
      </aside>

      <main className="admin-main">
        <header className="admin-header">
          <div className="admin-header-main">
            <button
              type="button"
              className="admin-menu-toggle"
              onClick={toggleSidebar}
              aria-label={sidebarOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={sidebarOpen}
            >
              <span aria-hidden="true">{sidebarOpen ? '×' : '☰'}</span>
            </button>
            <div className="admin-header-copy">
              <span>Workspace</span>
              <h1>{title}</h1>
            </div>
          </div>
          <div className="admin-header-actions">
            {searchPlaceholder && (
              <div className="admin-search">
                <input
                  type="search"
                  placeholder={searchPlaceholder}
                  value={search}
                  onChange={(event) => {
                    setSearch(event.target.value);
                    setPage(1);
                  }}
                />
                <span aria-hidden="true">🔍</span>
              </div>
            )}
            {headerFilters}
          </div>
        </header>

        <div className="admin-content">{children}</div>
      </main>

      {modals}
    </div>
  );
}

export default AdminLayout;
