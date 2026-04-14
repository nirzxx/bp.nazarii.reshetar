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
  };
}