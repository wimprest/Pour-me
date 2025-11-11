import { Outlet, NavLink } from 'react-router-dom';
import {
  Home,
  Package,
  BookOpen,
  Heart,
  PlusCircle,
  Settings as SettingsIcon,
} from 'lucide-react';

export default function Layout() {
  const navItems = [
    { to: '/', icon: Home, label: 'Home' },
    { to: '/inventory', icon: Package, label: 'Inventory' },
    { to: '/recipes', icon: BookOpen, label: 'Recipes' },
    { to: '/favorites', icon: Heart, label: 'Favorites' },
    { to: '/custom-recipes', icon: PlusCircle, label: 'Custom' },
    { to: '/settings', icon: SettingsIcon, label: 'Settings' },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-gradient-to-r from-primary-600 to-primary-700 text-white shadow-lg">
        <div className="container mx-auto px-4 py-4">
          <h1 className="text-3xl font-bold">🍸 Pour Me</h1>
          <p className="text-primary-100 text-sm">Your personal cocktail companion</p>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8 pb-24">
        <Outlet />
      </main>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 shadow-lg">
        <div className="container mx-auto px-4">
          <div className="flex justify-around">
            {navItems.map(({ to, icon: Icon, label }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  `flex flex-col items-center py-3 px-4 transition-colors ${
                    isActive
                      ? 'text-primary-600'
                      : 'text-gray-600 hover:text-primary-500'
                  }`
                }
              >
                <Icon size={24} />
                <span className="text-xs mt-1">{label}</span>
              </NavLink>
            ))}
          </div>
        </div>
      </nav>
    </div>
  );
}
