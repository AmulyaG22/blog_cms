import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../utils/api.js';
import { useAuth } from '../state/AuthContext.jsx';

export default function Register() {
  const [form, setForm] = useState({ username: '', email: '', password: '', firstName: '', lastName: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { login } = useAuth();

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await api.post('/auth/register', form);
      login(res.data.data.token, res.data.data.user);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto">
      <h1 className="text-2xl font-semibold mb-4">Register</h1>
      {error && <div className="mb-3 text-sm text-red-600">{error}</div>}
      <form onSubmit={handleSubmit} className="space-y-4">
        <input name="username" value={form.username} onChange={handleChange} placeholder="Username" className="w-full border rounded p-2" required />
        <input name="email" type="email" value={form.email} onChange={handleChange} placeholder="Email" className="w-full border rounded p-2" required />
        <input name="password" type="password" value={form.password} onChange={handleChange} placeholder="Password" className="w-full border rounded p-2" required />
        <div className="grid grid-cols-2 gap-2">
          <input name="firstName" value={form.firstName} onChange={handleChange} placeholder="First name" className="border rounded p-2" required />
          <input name="lastName" value={form.lastName} onChange={handleChange} placeholder="Last name" className="border rounded p-2" required />
        </div>
        <button disabled={loading} className="w-full px-4 py-2 rounded bg-primary text-white hover:bg-green-600 disabled:opacity-50">
          {loading ? 'Registering...' : 'Register'}
        </button>
      </form>
      <p className="mt-3 text-sm">Have an account? <Link to="/login" className="text-primary">Login</Link></p>
    </div>
  );
}
