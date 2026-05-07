import { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import api from '../services/api';

const Dashboard = () => {
  const { user } = useContext(AuthContext);
  const [stats, setStats] = useState({
    totalTasks: 0,
    completedTasks: 0,
    pendingTasks: 0,
    overdueTasks: 0
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const { data } = await api.get('/tasks/stats');
        setStats(data);
      } catch (error) {
        console.error('Error fetching stats:', error);
      } finally {
        setLoading(false);
      }
    };

    // Only fetch if user is defined
    if (user) {
      fetchStats();
    }
  }, [user]);

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Dashboard</h1>
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
        <h2 className="text-lg font-semibold text-gray-800 mb-2">Welcome , {user?.name}!</h2>
        <p className="text-gray-600">Here is an overview of your workspace.</p>

        {loading ? (
          <div className="mt-8 text-gray-500 animate-pulse flex space-x-4">
            Loading stats...
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mt-8">
            <div className="bg-blue-50 p-6 rounded-xl border border-blue-100 transition-transform hover:scale-105">
              <h3 className="text-blue-800 font-medium mb-1">Total Tasks</h3>
              <p className="text-3xl font-bold text-blue-600">{stats.totalTasks}</p>
            </div>
            <div className="bg-green-50 p-6 rounded-xl border border-green-100 transition-transform hover:scale-105">
              <h3 className="text-green-800 font-medium mb-1">Completed</h3>
              <p className="text-3xl font-bold text-green-600">{stats.completedTasks}</p>
            </div>
            <div className="bg-orange-50 p-6 rounded-xl border border-orange-100 transition-transform hover:scale-105">
              <h3 className="text-orange-800 font-medium mb-1">Pending</h3>
              <p className="text-3xl font-bold text-orange-600">{stats.pendingTasks}</p>
            </div>
            <div className="bg-red-50 p-6 rounded-xl border border-red-100 transition-transform hover:scale-105">
              <h3 className="text-red-800 font-medium mb-1">Overdue</h3>
              <p className="text-3xl font-bold text-red-600">{stats.overdueTasks}</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;
