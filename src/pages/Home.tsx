import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { Dices, Sparkles, Wine, TrendingUp } from 'lucide-react';
import { api, resolveImageUrl } from '../lib/api';
import { useUserStore } from '../store/userStore';

export default function Home() {
  const navigate = useNavigate();
  const { currentUser } = useUserStore();

  const { data: inventory } = useQuery({
    queryKey: ['inventory', currentUser?.id],
    queryFn: () => api.getInventory(currentUser!.id),
    enabled: !!currentUser,
  });

  const { data: favorites } = useQuery({
    queryKey: ['favorites', currentUser?.id],
    queryFn: () => api.getFavorites(currentUser!.id),
    enabled: !!currentUser,
  });

  const { data: makeableRecipes } = useQuery({
    queryKey: ['makeable-recipes', currentUser?.id],
    queryFn: () => api.getMakeableRecipes(currentUser!.id),
    enabled: !!currentUser,
  });

  const { data: moods } = useQuery({
    queryKey: ['moods'],
    queryFn: api.getMoods,
  });

  const handleRandomDrink = async () => {
    try {
      const randomRecipe = await api.getRandomRecipe();
      if (randomRecipe) {
        navigate(`/recipes/${randomRecipe.id}`);
      }
    } catch (error) {
      console.error('Failed to get random drink:', error);
    }
  };

  const quickActions = [
    {
      title: 'Roll the Dice',
      description: 'Get a random drink suggestion',
      icon: Dices,
      color: 'bg-purple-500',
      onClick: handleRandomDrink,
    },
    {
      title: 'What Can I Make?',
      description: 'Recipes from your inventory',
      icon: Sparkles,
      color: 'bg-blue-500',
      onClick: () => navigate('/recipes?filter=makeable'),
    },
    {
      title: 'Browse All Recipes',
      description: 'Explore the full collection',
      icon: Wine,
      color: 'bg-primary-500',
      onClick: () => navigate('/recipes'),
    },
    {
      title: 'Drinks by Mood',
      description: 'Jump into a random vibe',
      icon: TrendingUp,
      color: 'bg-green-500',
      onClick: () => {
        const mood = moods?.length
          ? moods[Math.floor(Math.random() * moods.length)]
          : null;
        navigate(mood ? `/recipes?mood=${encodeURIComponent(mood.name)}` : '/recipes');
      },
    },
  ];

  return (
    <div className="space-y-8">
      {/* Welcome Section */}
      <div className="bg-gradient-to-r from-primary-500 to-primary-600 rounded-lg p-6 text-white shadow-lg">
        <h2 className="text-2xl font-bold mb-2">
          Welcome back, {currentUser?.username}!
        </h2>
        <p className="text-primary-100">
          Ready to mix something amazing?
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        <div className="card p-4 text-center">
          <div className="text-3xl font-bold text-primary-600">
            {inventory?.length || 0}
          </div>
          <div className="text-sm text-gray-600 mt-1">Ingredients</div>
        </div>
        <div className="card p-4 text-center">
          <div className="text-3xl font-bold text-primary-600">
            {makeableRecipes?.length || 0}
          </div>
          <div className="text-sm text-gray-600 mt-1">Can Make</div>
        </div>
        <div className="card p-4 text-center">
          <div className="text-3xl font-bold text-primary-600">
            {favorites?.length || 0}
          </div>
          <div className="text-sm text-gray-600 mt-1">Favorites</div>
        </div>
      </div>

      {/* Quick Actions */}
      <div>
        <h3 className="text-xl font-bold mb-4 text-gray-800">Quick Actions</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {quickActions.map((action) => (
            <button
              key={action.title}
              onClick={action.onClick}
              className="card p-6 hover:shadow-xl transition-shadow cursor-pointer text-left"
            >
              <div className="flex items-start space-x-4">
                <div className={`${action.color} p-3 rounded-lg text-white`}>
                  <action.icon size={24} />
                </div>
                <div className="flex-1">
                  <h4 className="font-bold text-gray-800 mb-1">{action.title}</h4>
                  <p className="text-sm text-gray-600">{action.description}</p>
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Recent Favorites */}
      {favorites && favorites.length > 0 && (
        <div>
          <h3 className="text-xl font-bold mb-4 text-gray-800">Recent Favorites</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {favorites.slice(0, 3).map((favorite: any) => (
              <div
                key={favorite.id}
                onClick={() => navigate(`/recipes/${favorite.recipe.id}`)}
                className="card cursor-pointer hover:shadow-xl transition-shadow"
              >
                {favorite.recipe.imageUrl && (
                  <img
                    src={resolveImageUrl(favorite.recipe.imageUrl)}
                    alt={favorite.recipe.name}
                    className="w-full h-48 object-cover"
                  />
                )}
                <div className="p-4">
                  <h4 className="font-bold text-gray-800">{favorite.recipe.name}</h4>
                  <p className="text-sm text-gray-600 mt-1">
                    {favorite.recipe.category}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
