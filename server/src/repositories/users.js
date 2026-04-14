export function createUserRepository(pool) {
  return {
    async createUser(password, email, fullName, role = 'student') {
      const normalizedEmail = String(email || '').trim().toLowerCase();

      const existing = await this.getUserByEmailAndRole(email, role);
      if (existing) return null;

      const { rows } = await pool.query(
        'INSERT INTO users(password, email, full_name, role) VALUES($1,$2,$3,$4) RETURNING *',
        [password, normalizedEmail, fullName, role]
      );
      return rows[0];
    },

    async getUserById(id) {
      const { rows } = await pool.query('SELECT * FROM users WHERE id=$1 LIMIT 1', [id]);
      return rows[0];
    },

    async getUserByEmail(email) {
      const normalizedEmail = String(email || '').trim().toLowerCase();
      const { rows } = await pool.query('SELECT * FROM users WHERE LOWER(email)=LOWER($1) LIMIT 1', [normalizedEmail]);
      return rows[0];
    },

    async getUsersByEmail(email) {
      const normalizedEmail = String(email || '').trim().toLowerCase();
      const { rows } = await pool.query('SELECT * FROM users WHERE LOWER(email)=LOWER($1) ORDER BY id ASC', [normalizedEmail]);
      return rows;
    },

    async getUserByEmailAndRole(email, role) {
      const normalizedEmail = String(email || '').trim().toLowerCase();
      const normalizedRole = String(role || '').trim().toLowerCase();
      const { rows } = await pool.query(
        'SELECT * FROM users WHERE LOWER(email)=LOWER($1) AND LOWER(role)=LOWER($2) LIMIT 1',
        [normalizedEmail, normalizedRole]
      );
      return rows[0];
    },

    async getAllUsers() {
      const { rows } = await pool.query('SELECT id, email, full_name, role, created_at FROM users');
      return rows;
    },

    async updateUserPasswordById(userId, newPassword) {
      const { rows } = await pool.query(
        'UPDATE users SET password=$1 WHERE id=$2 RETURNING *',
        [newPassword, userId]
      );
      return rows[0];
    },

    async updateUserFullNameById(userId, fullName) {
      const normalizedFullName = String(fullName || '').trim().replace(/\s+/g, ' ');
      const { rows } = await pool.query(
        'UPDATE users SET full_name=$1 WHERE id=$2 RETURNING *',
        [normalizedFullName, userId]
      );
      return rows[0];
    },

    async createRefreshSession({ userId, tokenJti, tokenHash, expiresAt }) {
      const { rows } = await pool.query(
        `INSERT INTO refresh_sessions(user_id, token_jti, token_hash, expires_at)
         VALUES($1, $2, $3, $4)
         ON CONFLICT (token_jti) DO UPDATE
         SET token_hash = EXCLUDED.token_hash,
             expires_at = EXCLUDED.expires_at,
             revoked_at = NULL,
             replaced_by_jti = NULL
         RETURNING *`,
        [userId, tokenJti, tokenHash, expiresAt]
      );
      return rows[0];
    },

    async getActiveRefreshSessionByTokenHash(tokenHash) {
      const { rows } = await pool.query(
        `SELECT *
         FROM refresh_sessions
         WHERE token_hash=$1
           AND revoked_at IS NULL
           AND expires_at > NOW()
         LIMIT 1`,
        [tokenHash]
      );
      return rows[0];
    },

    async revokeRefreshSessionByTokenHash(tokenHash) {
      const { rows } = await pool.query(
        `UPDATE refresh_sessions
         SET revoked_at = NOW()
         WHERE token_hash=$1 AND revoked_at IS NULL
         RETURNING *`,
        [tokenHash]
      );
      return rows[0] || null;
    },

    async rotateRefreshSession({ oldTokenHash, newTokenJti, newTokenHash, newExpiresAt }) {
      const revoked = await this.revokeRefreshSessionByTokenHash(oldTokenHash);
      if (!revoked) return null;
      return this.createRefreshSession({
        userId: revoked.user_id,
        tokenJti: newTokenJti,
        tokenHash: newTokenHash,
        expiresAt: newExpiresAt,
      });
    },
  };
}