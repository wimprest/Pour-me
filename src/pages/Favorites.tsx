import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { Heart } from 'lucide-react';
import { api, resolveImageUrl } from '../lib/api';
import { useUserStore } from '../store/userStore';

export default function Favorites() {
  const navigate = useNavigate();
  const { currentUser } = useUserStore();

  const { data: favorites, isLoading } = useQuery({
    queryKey: ['favorites', currentUser?.id],
    queryFn: () => api.getFavorites(currentUser!.id),
    enabled: !!currentUser,
  });

  if (isLoading) {
    return <div className="text-center py-8">Loading favorites...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold text-gray-800 flex items-center space-x-2">
          <Heart className="text-red-600" fill="currentColor" />
          <span>My Favorites</span>
        </h2>
        <p className="text-gray-600">Your favorite cocktails, all in one place</p>
      </div>

      {/* Favorites Grid */}
      {favorites && favorites.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {favorites.map((favorite: any) => (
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
                <h3 className="font-bold text-gray-800 mb-2">
                  {favorite.recipe.name}
                </h3>
                <div className="flex items-center justify-between text-sm text-gray-600 mb-2">
                  <span>{favorite.recipe.category}</span>
                  <span>{favorite.recipe.alcoholic}</span>
                </div>
                {favorite.notes && (
                  <p className="text-sm text-gray-500 italic mt-2">
                    "{favorite.notes}"
                  </p>
                )}
                <div className="mt-3 flex flex-wrap gap-1">
                  {favorite.recipe.moods?.slice(0, 2).map((m: any) => (
                    <span
                      key={m.mood.id}
                      className="text-xs px-2 py-1 bg-purple-100 text-purple-700 rounded"
                    >
                      {m.mood.icon} {m.mood.name}
                    </span>
                  ))}
                  {favorite.recipe.flavors?.slice(0, 2).map((f: any) => (
                    <span
                      key={f.flavorProfile.id}
                      className="text-xs px-2 py-1 bg-green-100 text-green-700 rounded"
                    >
                      {f.flavorProfile.name}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-12 bg-white rounded-lg">
          <Heart size={48} className="mx-auto text-gray-300 mb-4" />
          <p className="text-gray-600 mb-4">No favorites yet</p>
          <p className="text-gray-500 mb-6">
            Start exploring recipes and add your favorites!
          </p>
          <button
            onClick={() => navigate('/recipes')}
            className="btn btn-primary"
          >
            Browse Recipes
          </button>
        </div>
      )}
    </div>
  );
}
