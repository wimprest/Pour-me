import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useEffect } from 'react';
import Layout from './components/Layout';
import Home from './pages/Home';
import Inventory from './pages/Inventory';
import Recipes from './pages/Recipes';
import RecipeDetail from './pages/RecipeDetail';
import Favorites from './pages/Favorites';
import CustomRecipes from './pages/CustomRecipes';
import Settings from './pages/Settings';
import Login from './pages/Login';
import { useUserStore } from './store/userStore';

function App() {
  const { currentUser, initialized, initUser } = useUserStore();

  useEffect(() => {
    // Check for an existing session
    initUser();
  }, [initUser]);

  if (!initialized) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary-50 to-primary-100">
        <div className="text-center">
          <h1 className="text-4xl font-bold text-primary-900 mb-4">🍸 Pour Me</h1>
          <p className="text-gray-600 mb-8">Loading your bar...</p>
        </div>
      </div>
    );
  }

  if (!currentUser) {
    return <Login />;
  }

  return (
    <Router>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="inventory" element={<Inventory />} />
          <Route path="recipes" element={<Recipes />} />
          <Route path="recipes/:id" element={<RecipeDetail />} />
          <Route path="favorites" element={<Favorites />} />
          <Route path="custom-recipes" element={<CustomRecipes />} />
          <Route path="settings" element={<Settings />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </Router>
  );
}

export default App;
