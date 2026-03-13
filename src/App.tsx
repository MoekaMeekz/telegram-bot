import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import Dashboard from './components/Dashboard';
import Logs from './components/Logs';
import Settings from './components/Settings';

import { AuthProvider, LoginGate } from './components/Auth';

export default function App() {
  return (
    <AuthProvider>
      <LoginGate>
        <Router>
          <Layout>
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/logs" element={<Logs />} />
              <Route path="/settings" element={<Settings />} />
            </Routes>
          </Layout>
        </Router>
      </LoginGate>
    </AuthProvider>
  );
}
