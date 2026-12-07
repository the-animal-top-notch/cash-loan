function SettingsSection({
  adminName,
  adminRoleLabel,
  currentUser,
  profilePhone,
  setProfilePhone,
  isUpdatingPhone,
  handleUpdatePhone,
  passwordForm,
  handlePasswordFormChange,
  isChangingPassword,
  handleChangePassword,
}) {
  return (
    <section className="admin-panel">
      <div className="admin-panel-head">
        <div>
          <h2>Settings</h2>
          <p>View your account details and update your phone or password.</p>
        </div>
      </div>

      <div className="admin-settings-grid">
        <div className="admin-settings-card">
          <h3>Account details</h3>
          <p className="admin-settings-copy">Only your phone number can be updated here.</p>
          <form className="admin-form admin-form--settings" onSubmit={handleUpdatePhone}>
            <dl className="admin-details-list">
              <div>
                <dt>Full name</dt>
                <dd>{adminName}</dd>
              </div>
              <div>
                <dt>Email</dt>
                <dd>{currentUser.email || '—'}</dd>
              </div>
              <div>
                <dt>Role</dt>
                <dd>
                  <span
                    className={`admin-role-badge${
                      currentUser.role === 'super_admin' ? ' admin-role-badge--super' : ''
                    }`}
                  >
                    {adminRoleLabel}
                  </span>
                </dd>
              </div>
              <div>
                <dt>Account ID</dt>
                <dd>#{currentUser.id}</dd>
              </div>
            </dl>

            <label className="admin-phone-field">
              Phone
              <input
                type="tel"
                name="phone"
                value={profilePhone}
                onChange={(event) => setProfilePhone(event.target.value)}
                placeholder="0812345678, 264812345678 or +264812345678"
                disabled={isUpdatingPhone}
                required
              />
            </label>

            <button
              type="submit"
              className="admin-btn admin-btn--primary"
              disabled={isUpdatingPhone}
            >
              {isUpdatingPhone ? (
                <>
                  <span className="admin-btn-spinner" aria-hidden="true" />
                  Saving...
                </>
              ) : (
                'Save phone number'
              )}
            </button>
          </form>
        </div>

        <div className="admin-settings-card">
          <h3>Change password</h3>
          <p className="admin-settings-copy">
            Enter your current password, then choose a new one with at least 8 characters.
          </p>
          <form className="admin-form admin-form--settings" onSubmit={handleChangePassword}>
            <div className="admin-form-grid admin-form-grid--single">
              <label>
                Current password
                <input
                  type="password"
                  name="currentPassword"
                  value={passwordForm.currentPassword}
                  onChange={handlePasswordFormChange}
                  disabled={isChangingPassword}
                  autoComplete="current-password"
                  required
                />
              </label>
              <label>
                New password
                <input
                  type="password"
                  name="newPassword"
                  value={passwordForm.newPassword}
                  onChange={handlePasswordFormChange}
                  disabled={isChangingPassword}
                  minLength={8}
                  autoComplete="new-password"
                  required
                />
              </label>
              <label>
                Confirm new password
                <input
                  type="password"
                  name="confirmPassword"
                  value={passwordForm.confirmPassword}
                  onChange={handlePasswordFormChange}
                  disabled={isChangingPassword}
                  minLength={8}
                  autoComplete="new-password"
                  required
                />
              </label>
            </div>
            <button
              type="submit"
              className="admin-btn admin-btn--primary"
              disabled={isChangingPassword}
            >
              {isChangingPassword ? (
                <>
                  <span className="admin-btn-spinner" aria-hidden="true" />
                  Updating...
                </>
              ) : (
                'Update password'
              )}
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}

export default SettingsSection;
