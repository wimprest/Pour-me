import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Heart, ArrowLeft, Wine } from 'lucide-react';
import { api, resolveImageUrl } from '../lib/api';
import { useUserStore } from '../store/userStore';

export default function RecipeDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { currentUser } = useUserStore();
  const queryClient = useQueryClient();

  const { data: recipe, isLoading } = useQuery({
    queryKey: ['recipe', id, currentUser?.id],
    queryFn: () => api.getRecipe(id!),
    enabled: !!id && !!currentUser,
  });

  const { data: inventory } = useQuery({
    queryKey: ['inventory', currentUser?.id],
    queryFn: () => api.getInventory(currentUser!.id),
    enabled: !!currentUser,
  });

  const addFavoriteMutation = useMutation({
    mutationFn: () =>
      api.addFavorite({
        recipeId: id!,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['recipe', id] });
      queryClient.invalidateQueries({ queryKey: ['favorites'] });
    },
  });

  const removeFavoriteMutation = useMutation({
    mutationFn: () => api.removeFavorite(currentUser!.id, id!),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['recipe', id] });
      queryClient.invalidateQueries({ queryKey: ['favorites'] });
    },
  });

  // Personal notes on a favorited recipe ("use less lime next time")
  const favorite = recipe?.favorites?.[0];
  const [noteDraft, setNoteDraft] = useState('');
  useEffect(() => {
    setNoteDraft(favorite?.notes || '');
  }, [favorite?.id, favorite?.notes]);

  const updateNotesMutation = useMutation({
    mutationFn: () => api.updateFavorite(favorite.id, noteDraft),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['recipe', id] });
      queryClient.invalidateQueries({ queryKey: ['favorites'] });
    },
  });

  if (isLoading) {
    return <div className="text-center py-8">Loading recipe...</div>;
  }

  if (!recipe) {
    return (
      <div className="text-center py-8">
        <p className="text-gray-600 mb-4">Recipe not found</p>
        <button onClick={() => navigate('/recipes')} className="btn btn-primary">
          Back to Recipes
        </button>
      </div>
    );
  }

  const isFavorited = recipe.favorites && recipe.favorites.length > 0;
  const inventoryIds = inventory?.map((item: any) => item.ingredientId) || [];

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Back Button */}
      <button
        onClick={() => navigate(-1)}
        className="flex items-center space-x-2 text-gray-600 hover:text-gray-800"
      >
        <ArrowLeft size={20} />
        <span>Back</span>
      </button>

      {/* Recipe Header */}
      <div className="card overflow-hidden">
        {recipe.imageUrl && (
          <img
            src={resolveImageUrl(recipe.imageUrl)}
            alt={recipe.name}
            className="w-full h-64 md:h-96 object-cover"
          />
        )}
        <div className="p-6">
          <div className="flex justify-between items-start mb-4">
            <div className="flex-1">
              <h1 className="text-3xl font-bold text-gray-800 mb-2">
                {recipe.name}
              </h1>
              <div className="flex flex-wrap gap-2 text-sm text-gray-600">
                {recipe.category && (
                  <span className="px-3 py-1 bg-gray-100 rounded">
                    {recipe.category}
                  </span>
                )}
                {recipe.alcoholic && (
                  <span className="px-3 py-1 bg-gray-100 rounded">
                    {recipe.alcoholic}
                  </span>
                )}
                {recipe.glass && (
                  <span className="flex items-center px-3 py-1 bg-gray-100 rounded">
                    <Wine size={16} className="mr-1" />
                    {recipe.glass}
                  </span>
                )}
              </div>
            </div>
            <button
              onClick={() =>
                isFavorited
                  ? removeFavoriteMutation.mutate()
                  : addFavoriteMutation.mutate()
              }
              className={`p-3 rounded-full transition-colors ${
                isFavorited
                  ? 'bg-red-100 text-red-600'
                  : 'bg-gray-100 text-gray-600 hover:bg-red-50 hover:text-red-600'
              }`}
            >
              <Heart size={24} fill={isFavorited ? 'currentColor' : 'none'} />
            </button>
          </div>

          {/* Tags */}
          <div className="flex flex-wrap gap-2 mb-6">
            {recipe.moods?.map((m: any) => (
              <span
                key={m.mood.id}
                className="px-3 py-1 bg-purple-100 text-purple-700 rounded text-sm"
              >
                {m.mood.icon} {m.mood.name}
              </span>
            ))}
            {recipe.flavors?.map((f: any) => (
              <span
                key={f.flavorProfile.id}
                className="px-3 py-1 bg-green-100 text-green-700 rounded text-sm"
              >
                {f.flavorProfile.name}
              </span>
            ))}
          </div>

          {/* Personal notes (only when favorited) */}
          {isFavorited && (
            <div className="mb-6 bg-red-50 rounded-lg p-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                My Notes
              </label>
              <textarea
                value={noteDraft}
                onChange={(e) => setNoteDraft(e.target.value)}
                className="input"
                rows={2}
                placeholder="e.g. Go easy on the simple syrup, add extra lime"
              />
              {noteDraft !== (favorite?.notes || '') && (
                <button
                  onClick={() => updateNotesMutation.mutate()}
                  disabled={updateNotesMutation.isPending}
                  className="btn btn-primary mt-2"
                >
                  {updateNotesMutation.isPending ? 'Saving...' : 'Save Notes'}
                </button>
              )}
            </div>
          )}

          {/* Ingredients */}
          <div className="mb-6">
            <h2 className="text-xl font-bold text-gray-800 mb-3">Ingredients</h2>
            <ul className="space-y-2">
              {recipe.ingredients?.map((ri: any) => {
                const hasIngredient = inventoryIds.includes(ri.ingredientId);
                return (
                  <li
                    key={ri.id}
                    className={`flex items-start space-x-3 ${
                      !hasIngredient ? 'opacity-60' : ''
                    }`}
                  >
                    <span
                      className={`mt-1 w-4 h-4 rounded-full border-2 flex-shrink-0 ${
                        hasIngredient
                          ? 'bg-green-500 border-green-500'
                          : 'border-gray-300'
                      }`}
                    />
                    <div className="flex-1">
                      <span className="font-medium">{ri.ingredient.name}</span>
                      {ri.measure && (
                        <span className="text-gray-600"> - {ri.measure}</span>
                      )}
                      {ri.optional && (
                        <span className="text-sm text-gray-500 italic">
                          {' '}
                          (optional)
                        </span>
                      )}
                      {!hasIngredient && (
                        <p className="text-xs text-red-600 mt-1">
                          Not in your inventory
                        </p>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Instructions */}
          <div>
            <h2 className="text-xl font-bold text-gray-800 mb-3">Instructions</h2>
            <p className="text-gray-700 whitespace-pre-line leading-relaxed">
              {recipe.instructions}
            </p>
          </div>

          {/* Video Link */}
          {recipe.videoUrl && (
            <div className="mt-6">
              <a
                href={recipe.videoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-secondary"
              >
                Watch Video Tutorial
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
